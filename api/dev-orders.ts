// api/dev-orders.ts
// Utilitários para Dev Tools manipular pedidos usando service role

import { createClient } from "@supabase/supabase-js";
import {
  processApprovedPayment,
  processCancelledPayment
} from "./_shared/order-processing";

interface DevOrderRequest {
  action: "mark-paid" | "cancel-order";
  order_id?: string;
}

function isAuthorized(req: any): boolean {
  const isDevEnvironment = process.env.NODE_ENV !== "production";
  if (isDevEnvironment) {
    return true;
  }

  const configuredKey = process.env.DEV_TOOLS_KEY;
  if (!configuredKey) {
    return false;
  }

  const headerKey = req.headers?.["x-dev-tools-key"];
  const normalizedHeader = Array.isArray(headerKey) ? headerKey[0] : headerKey;
  return normalizedHeader === configuredKey;
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!isAuthorized(req)) {
    return res.status(403).json({ error: "Dev Tools não autorizado" });
  }

  const supabaseUrl = (process as any).env.SUPABASE_URL!;
  const supabaseServiceKey = (process as any).env.SUPABASE_SERVICE_ROLE_KEY!;

  if (!supabaseUrl || !supabaseServiceKey) {
    return res.status(500).json({ error: "Supabase não configurado" });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    const { action, order_id }: DevOrderRequest = req.body || {};

    if (!action) {
      return res.status(400).json({ error: "Ação não informada" });
    }

    if (!order_id) {
      return res.status(400).json({ error: "order_id obrigatório" });
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", order_id)
      .single();

    if (orderError || !order) {
      return res.status(404).json({ error: "Pedido não encontrado" });
    }

    if (action === "mark-paid") {
      if (order.status === "paid") {
        return res.status(200).json({ status: "already_paid" });
      }

      const { error: updateError } = await supabase
        .from("orders")
        .update({
          status: "paid",
          updated_at: new Date().toISOString()
        })
        .eq("id", order_id);

      if (updateError) {
        console.error("[dev-orders] erro ao marcar como pago", updateError);
        return res.status(500).json({ error: "Erro ao atualizar pedido" });
      }

      await processApprovedPayment(supabase, order);

      await supabase
        .from("payment_preferences")
        .update({ status: "paid", updated_at: new Date().toISOString() })
        .eq("order_id", order_id);

      return res.status(200).json({ status: "paid" });
    }

    if (action === "cancel-order") {
      if (order.status === "cancelled") {
        return res.status(200).json({ status: "already_cancelled" });
      }

      const { error: updateError } = await supabase
        .from("orders")
        .update({
          status: "cancelled",
          updated_at: new Date().toISOString()
        })
        .eq("id", order_id);

      if (updateError) {
        console.error("[dev-orders] erro ao cancelar pedido", updateError);
        return res.status(500).json({ error: "Erro ao atualizar pedido" });
      }

      await processCancelledPayment(supabase, order);

      await supabase
        .from("payment_preferences")
        .update({ status: "cancelled", updated_at: new Date().toISOString() })
        .eq("order_id", order_id);

      return res.status(200).json({ status: "cancelled" });
    }

    return res.status(400).json({ error: "Ação inválida" });
  } catch (error) {
    console.error("[dev-orders] erro interno", error);
    return res.status(500).json({
      error: "Erro interno do servidor",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}
