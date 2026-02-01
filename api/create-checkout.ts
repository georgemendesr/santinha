// api/create-checkout.ts
// Função serverless para criar checkout do Mercado Pago com controle de estoque atômico

import { createClient } from "@supabase/supabase-js";

interface CheckoutItem {
  batch_id: string;
  qty: number;
}

interface ValidatedItem {
  batch_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  batch: any;
}

interface CheckoutRequest {
  event_id: string;
  items: CheckoutItem[];
  buyer: {
    name: string;
    email: string;
  };
  referral_code?: string;
}

interface CheckoutResponse {
  order_id: string;
  init_point: string;
  mode: "live" | "dry-run";
}

const CHECKOUT_MODE_HEADER = "x-checkout-mode";
const DRY_RUN_MODE = "dry-run";
const LIVE_MODE = "live";

function resolveCheckoutMode(req: any) {
  const headerValue = req.headers?.[CHECKOUT_MODE_HEADER];
  const sanitizedHeader = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const bodyMode = typeof req.body?.mode === "string" ? req.body.mode : undefined;
  const queryMode = typeof req.query?.mode === "string" ? req.query.mode : undefined;
  const booleanDryRun = req.body?.dry_run === true;
  const rawMode = (sanitizedHeader || bodyMode || queryMode || "") as string;

  if (booleanDryRun) {
    return DRY_RUN_MODE;
  }

  return rawMode.toLowerCase() === DRY_RUN_MODE ? DRY_RUN_MODE : LIVE_MODE;
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const checkoutMode = resolveCheckoutMode(req);
  const allowDryRun = process.env.NODE_ENV !== "production";
  const isDryRun = checkoutMode === DRY_RUN_MODE && allowDryRun;

  if (checkoutMode === DRY_RUN_MODE && !allowDryRun) {
    return res.status(400).json({ error: "Dry-run indisponível em produção" });
  }

  // Variáveis de ambiente
  const supabaseUrl = (process as any).env.SUPABASE_URL!;
  const supabaseServiceKey = (process as any).env.SUPABASE_SERVICE_ROLE_KEY!;
  const mpAccessToken = (process as any).env.MP_ACCESS_TOKEN;
  const frontendUrl = (process as any).env.FRONTEND_URL || "http://localhost:8080";

  if (!supabaseUrl || !supabaseServiceKey) {
    return res.status(500).json({ error: "Supabase não configurado" });
  }

  if (!isDryRun && !mpAccessToken) {
    return res.status(500).json({ error: "MP_ACCESS_TOKEN não configurado" });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    const { event_id, items, buyer, referral_code }: CheckoutRequest = req.body;

    console.log("[create-checkout] iniciando", {
      event_id,
      items: items?.length,
      buyer: buyer?.email,
      mode: isDryRun ? DRY_RUN_MODE : LIVE_MODE
    });

    if (!event_id || !items?.length || !buyer?.email) {
      return res.status(400).json({ error: "Payload inválido" });
    }

    // 1. Validar evento público
    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("*")
      .eq("id", event_id)
      .eq("status", "published")
      .single();

    if (eventError || !event) {
      console.error("[create-checkout] evento não encontrado ou não público", eventError);
      return res.status(404).json({ error: "Evento não encontrado ou indisponível" });
    }

    // 2. Validar lotes e fazer decremento atômico
    const validatedItems: ValidatedItem[] = [];
    let totalAmount = 0;

    for (const item of items) {
      const { data: batch, error: batchError } = await supabase
        .from("batches")
        .select("*")
        .eq("id", item.batch_id)
        .eq("event_id", event_id)
        .single();

      if (batchError || !batch) {
        console.error("[create-checkout] lote não encontrado", item.batch_id);
        return res.status(404).json({ error: `Lote ${item.batch_id} não encontrado` });
      }

      const now = new Date();
      const startDate = new Date(batch.start_date);
      const endDate = batch.end_date ? new Date(batch.end_date) : null;

      if (now < startDate || (endDate && now > endDate)) {
        console.error("[create-checkout] lote fora da janela de venda", batch.title);
        return res.status(400).json({ error: `Lote "${batch.title}" não está disponível para venda` });
      }

      const { data: updatedBatch, error: updateError } = await supabase
        .from("batches")
        .update({
          available_tickets: batch.available_tickets - item.qty,
          updated_at: new Date().toISOString()
        })
        .eq("id", item.batch_id)
        .eq("available_tickets", batch.available_tickets)
        .gte("available_tickets", item.qty)
        .select()
        .single();

      if (updateError || !updatedBatch) {
        console.error("[create-checkout] falha no decremento atômico", {
          batch_id: item.batch_id,
          requested: item.qty,
          available: batch.available_tickets,
          error: updateError
        });

        for (const validatedItem of validatedItems) {
          await supabase
            .from("batches")
            .update({
              available_tickets: validatedItem.batch.available_tickets,
              updated_at: new Date().toISOString()
            })
            .eq("id", validatedItem.batch.id);
        }

        return res.status(409).json({
          error: `Estoque insuficiente para o lote "${batch.title}". Disponível: ${batch.available_tickets}, Solicitado: ${item.qty}`
        });
      }

      validatedItems.push({
        batch_id: item.batch_id,
        quantity: item.qty,
        unit_price: batch.price,
        total_price: batch.price * item.qty,
        batch
      });

      totalAmount += batch.price * item.qty;
      console.log("[create-checkout] lote reservado", batch.title, `${item.qty}x R$${batch.price}`);
    }

    // 3. Buscar ou criar usuário temporário
    const { data: existingUser } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("email", buyer.email)
      .maybeSingle();

    let userId = existingUser?.id;

    if (!existingUser) {
      const { data: newUser, error: createUserError } = await supabase
        .from("user_profiles")
        .insert({
          name: buyer.name,
          email: buyer.email,
          loyalty_points: 0
        })
        .select()
        .single();

      if (createUserError || !newUser) {
        console.error("[create-checkout] falha ao criar usuário", createUserError);
        return res.status(500).json({ error: "Erro ao criar perfil do usuário" });
      }

      userId = newUser.id;
      console.log("[create-checkout] usuário criado", buyer.email);
    } else {
      console.log("[create-checkout] usuário existente", buyer.email);
    }

    if (!userId) {
      return res.status(500).json({ error: "Usuário inválido" });
    }

    // 4. Criar order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: userId,
        event_id: event_id,
        status: "pending",
        total_amount: totalAmount,
        payment_method: "mercadopago"
      })
      .select()
      .single();

    if (orderError || !order) {
      console.error("[create-checkout] falha ao criar order", orderError);
      return res.status(500).json({ error: "Erro ao criar pedido" });
    }

    // 5. Criar order_items
    const orderItems = validatedItems.map(item => ({
      order_id: order.id,
      batch_id: item.batch_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total_price: item.total_price
    }));

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItems);

    if (itemsError) {
      console.error("[create-checkout] falha ao criar order_items", itemsError);
      return res.status(500).json({ error: "Erro ao criar itens do pedido" });
    }

    // 6. Idempotência - verificar preference existente
    const { data: existingPreference } = await supabase
      .from("payment_preferences")
      .select("*")
      .eq("event_id", event_id)
      .eq("user_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .maybeSingle();

    if (existingPreference?.init_point && existingPreference.init_point.startsWith("http")) {
      console.log("[create-checkout] preference existente encontrada (idempotente)");
      return res.status(200).json({
        order_id: order.id,
        init_point: existingPreference.init_point,
        mode: isDryRun ? DRY_RUN_MODE : LIVE_MODE
      } satisfies CheckoutResponse);
    }

    // 7. Criar preference (real ou simulada)
    let initPoint: string;
    let externalId: string;

    if (isDryRun) {
      initPoint = `${frontendUrl}/payment-status?order_id=${order.id}&status=pending&mode=${DRY_RUN_MODE}`;
      externalId = `dry_run_${order.id}`;
    } else {
      const mpItems = validatedItems.map(item => ({
        title: `${event.title} - ${item.batch.title}`,
        description: `Ingresso para ${event.title}`,
        quantity: item.quantity,
        unit_price: item.unit_price,
        currency_id: "BRL"
      }));

      const preferenceData = {
        items: mpItems,
        payer: {
          name: buyer.name,
          email: buyer.email
        },
        payment_methods: {
          excluded_payment_types: [],
          installments: 12
        },
        back_urls: {
          success: `${frontendUrl}/payment-status?order_id=${order.id}&status=approved`,
          failure: `${frontendUrl}/payment-status?order_id=${order.id}&status=rejected`,
          pending: `${frontendUrl}/payment-status?order_id=${order.id}&status=pending`
        },
        auto_return: "approved",
        external_reference: order.id,
        metadata: {
          order_id: order.id,
          event_id: event_id,
          referral_code: referral_code || null
        }
      };

      const mpResponse = await fetch("https://api.mercadopago.com/checkout/preferences", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${mpAccessToken}`
        },
        body: JSON.stringify(preferenceData)
      });

      if (!mpResponse.ok) {
        const mpError = await mpResponse.text();
        console.error("[create-checkout] erro no Mercado Pago", mpError);
        return res.status(500).json({ error: "Erro ao criar preference no Mercado Pago" });
      }

      const mpPreference = await mpResponse.json();
      initPoint = mpPreference.init_point;
      externalId = mpPreference.id;
    }

    // 8. Salvar payment_preference
    const { error: prefError } = await supabase
      .from("payment_preferences")
      .insert({
        order_id: order.id,
        user_id: userId,
        event_id: event_id,
        batch_id: validatedItems[0]?.batch_id,
        ticket_quantity: validatedItems.reduce((sum, item) => sum + item.quantity, 0),
        total_amount: totalAmount,
        init_point: initPoint,
        external_id: externalId,
        status: "pending"
      });

    if (prefError) {
      console.error("[create-checkout] falha ao salvar preference", prefError);
      return res.status(500).json({ error: "Erro ao salvar preference" });
    }

    console.log("[create-checkout] concluído", {
      order_id: order.id,
      preference_id: externalId,
      total: totalAmount,
      mode: isDryRun ? DRY_RUN_MODE : LIVE_MODE
    });

    const response: CheckoutResponse = {
      order_id: order.id,
      init_point: initPoint,
      mode: isDryRun ? DRY_RUN_MODE : LIVE_MODE
    };

    return res.status(200).json(response);
  } catch (error) {
    console.error("[create-checkout] erro interno", error);
    return res.status(500).json({
      error: "Erro interno do servidor",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}
