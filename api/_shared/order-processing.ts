import type { SupabaseClient } from "@supabase/supabase-js";

export function mapPaymentStatusToOrderStatus(mpStatus: string): string {
  switch (mpStatus) {
    case "approved":
      return "paid";
    case "cancelled":
      return "cancelled";
    case "rejected":
      return "failed";
    case "expired":
      return "cancelled";
    case "pending":
    case "in_process":
    case "in_mediation":
      return "pending";
    default:
      return "pending";
  }
}

export async function processApprovedPayment(supabase: SupabaseClient, order: any) {
  console.log("[order-processing] processando pagamento aprovado", order.id);

  const { data: existingTickets, error: existingTicketsError } = await supabase
    .from("tickets")
    .select("id, batch_id")
    .eq("order_id", order.id);

  if (existingTicketsError) {
    throw existingTicketsError;
  }

  const totalTicketsNeeded = order.order_items?.reduce(
    (sum: number, item: any) => sum + (item.quantity ?? 0),
    0
  ) ?? 0;

  if (existingTickets && existingTickets.length >= totalTicketsNeeded) {
    console.log("[order-processing] tickets já criados (idempotente)");
    return;
  }

  for (const item of order.order_items ?? []) {
    const existingForItem = existingTickets?.filter(t => t.batch_id === item.batch_id)?.length || 0;
    const ticketsToCreate = (item.quantity ?? 0) - existingForItem;

    for (let i = 0; i < ticketsToCreate; i++) {
      const qrCode = `${order.id}-${item.batch_id}-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

      const { error: ticketError } = await supabase
        .from("tickets")
        .insert({
          user_id: order.user_id,
          event_id: order.event_id,
          batch_id: item.batch_id,
          order_id: order.id,
          qr_code: qrCode,
          used: false,
          purchase_date: new Date().toISOString()
        });

      if (ticketError) {
        console.error("[order-processing] erro ao criar ticket", ticketError);
        throw new Error("Erro ao criar tickets");
      }
    }

    console.log(
      "[order-processing] tickets criados",
      `${ticketsToCreate} para lote ${item.batch_id}`
    );
  }

  console.log("[order-processing] todos os tickets criados");
}

export async function processCancelledPayment(supabase: SupabaseClient, order: any) {
  console.log("[order-processing] processando pagamento cancelado/rejeitado", order.id);

  for (const item of order.order_items ?? []) {
    const { error: restoreError } = await supabase
      .from("batches")
      .update({
        available_tickets: (supabase as any).sql`available_tickets + ${item.quantity}`,
        updated_at: new Date().toISOString()
      })
      .eq("id", item.batch_id);

    if (restoreError) {
      console.error("[order-processing] erro ao restaurar estoque", restoreError);
    } else {
      console.log(
        "[order-processing] estoque restaurado",
        `+${item.quantity} para lote ${item.batch_id}`
      );
    }
  }

  console.log("[order-processing] estoque restaurado");
}
