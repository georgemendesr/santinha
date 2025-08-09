import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { isCheckoutV2Enabled } from "@/utils/flags";
import { Order, OrderStatus } from "@/types/orders";
import { dbHas } from "@/utils/dbHas";

export { isCheckoutV2Enabled };

interface CreateCheckoutParams {
  eventId: string;
  batchId: string;
  quantity: number;
  session: Session;
}

interface CheckoutResult {
  success: boolean;
  orderId?: string;
  redirectUrl?: string;
  error?: string;
}

/**
 * Cria um checkout V2 com sistema de orders
 */
export async function createCheckout({
  eventId,
  batchId,
  quantity,
  session
}: CreateCheckoutParams): Promise<CheckoutResult> {
  try {
    // 1. Validar disponibilidade do lote
    const { data: batch, error: batchError } = await supabase
      .from("batches")
      .select("*")
      .eq("id", batchId)
      .single();

    if (batchError || !batch) {
      return { success: false, error: "Lote não encontrado" };
    }

    if (batch.available_tickets < quantity) {
      return { success: false, error: "Ingressos insuficientes disponíveis" };
    }

    // 2. Verificar se o lote está ativo
    const now = new Date();
    const startDate = new Date(batch.start_date);
    const endDate = batch.end_date ? new Date(batch.end_date) : null;

    if (batch.status !== 'active' && batch.status !== 'published') {
      return { success: false, error: "Lote não está ativo para venda" };
    }

    if (now < startDate) {
      return { success: false, error: "Venda deste lote ainda não iniciou" };
    }

    if (endDate && now > endDate) {
      return { success: false, error: "Prazo de venda deste lote expirou" };
    }

    // 3. Verificar se já existe um pedido pending recente para este usuário/evento
    const { data: existingOrder } = await supabase
      .from("payment_preferences")
      .select("id, status, created_at")
      .eq("user_id", session.user.id)
      .eq("event_id", eventId)
      .eq("status", "pending")
      .gte("created_at", new Date(Date.now() - 5 * 60 * 1000).toISOString()) // últimos 5 minutos
      .limit(1);

    if (existingOrder && existingOrder.length > 0) {
      console.info('[idem] ignorado: já processado - pedido pending recente encontrado');
      return { 
        success: true, 
        orderId: existingOrder[0].id,
        redirectUrl: `/payment-status?order_id=${existingOrder[0].id}`
      };
    }

    // 4. Calcular total
    const totalAmount = batch.price * quantity;

    // 5. Tentar reservar os ingressos (update condicional para prevenir overselling)
    const { data: updatedBatch, error: reserveError } = await supabase
      .from("batches")
      .update({
        available_tickets: batch.available_tickets - quantity
      })
      .eq("id", batchId)
      .gte("available_tickets", quantity) // Condição crítica: só atualiza se ainda há estoque
      .select("available_tickets")
      .single();

    if (reserveError || !updatedBatch) {
      return { 
        success: false, 
        error: "Ingressos esgotados durante a reserva (concorrência)" 
      };
    }

    // 6. Criar order (usando SQL direto por enquanto devido aos tipos)
    const orderInsertResponse = await supabase
      .from("payment_preferences")
      .insert({
        init_point: `temp_order_${Date.now()}`,
        external_id: `temp_${Date.now()}`,
        event_id: eventId,
        user_id: session.user.id,
        ticket_quantity: quantity,
        total_amount: totalAmount,
        status: "pending"
      })
      .select()
      .single();

    if (orderInsertResponse.error || !orderInsertResponse.data) {
      console.error("Error creating temporary order:", orderInsertResponse.error);
      
      // Restaurar estoque em caso de erro
      await supabase
        .from("batches")
        .update({
          available_tickets: batch.available_tickets
        })
        .eq("id", batchId);
        
      return { success: false, error: "Erro ao criar pedido" };
    }

    const tempOrderId = orderInsertResponse.data.id;

    // 7. Atualizar init_point com o ID real
    await supabase
      .from("payment_preferences")
      .update({
        init_point: `/payment-status?order_id=${tempOrderId}`,
        external_id: `order_${tempOrderId}`
      })
      .eq("id", tempOrderId);

    // 8. Retornar sucesso com URL de redirecionamento
    return {
      success: true,
      orderId: tempOrderId,
      redirectUrl: `/payment-status?order_id=${tempOrderId}`
    };

  } catch (error) {
    console.error("Error in createCheckout:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Erro interno do servidor" 
    };
  }
}
