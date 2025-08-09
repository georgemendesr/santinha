// api/mp-webhook.ts
// Webhook do Mercado Pago para processar notificações de pagamento

import { createClient } from '@supabase/supabase-js';

interface WebhookData {
  id: number;
  live_mode: boolean;
  type: string;
  date_created: string;
  application_id: number;
  user_id: number;
  version: number;
  api_version: string;
  action: string;
  data: {
    id: string;
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Variáveis de ambiente
  const supabaseUrl = (process as any).env.SUPABASE_URL!;
  const supabaseServiceKey = (process as any).env.SUPABASE_SERVICE_ROLE_KEY!;
  const mpAccessToken = (process as any).env.MP_ACCESS_TOKEN!;

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    const webhookData: WebhookData = req.body;
    
    console.log('🔔 [mp-webhook] notificação recebida:', {
      type: webhookData.type,
      action: webhookData.action,
      payment_id: webhookData.data?.id
    });

    // Processar apenas notificações de pagamento
    if (webhookData.type !== 'payment') {
      console.log('ℹ️ [mp-webhook] tipo ignorado:', webhookData.type);
      return res.status(200).json({ status: 'ignored' });
    }

    const paymentId = webhookData.data?.id;
    if (!paymentId) {
      console.error('❌ [mp-webhook] payment_id não encontrado');
      return res.status(400).json({ error: 'Payment ID não encontrado' });
    }

    // Buscar dados do pagamento no Mercado Pago
    const mpResponse = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${mpAccessToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!mpResponse.ok) {
      console.error('❌ [mp-webhook] erro ao buscar pagamento no MP:', mpResponse.status);
      return res.status(400).json({ error: 'Erro ao buscar pagamento no Mercado Pago' });
    }

    const payment = await mpResponse.json();
    const orderId = payment.external_reference;

    if (!orderId) {
      console.error('❌ [mp-webhook] order_id não encontrado no external_reference');
      return res.status(400).json({ error: 'Order ID não encontrado' });
    }

    console.log('💳 [mp-webhook] processando pagamento:', {
      payment_id: paymentId,
      order_id: orderId,
      status: payment.status,
      amount: payment.transaction_amount
    });

    // Buscar order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error('❌ [mp-webhook] order não encontrada:', orderId);
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }

    const newStatus = mapMpStatusToOrderStatus(payment.status);
    
    // Verificar se já foi processado (idempotência)
    if (order.status === newStatus) {
      console.log('🔄 [mp-webhook] status já processado (idempotente):', newStatus);
      return res.status(200).json({ status: 'already_processed' });
    }

    // Atualizar status do pedido
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        status: newStatus,
        external_payment_id: paymentId,
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId);

    if (updateError) {
      console.error('❌ [mp-webhook] erro ao atualizar order:', updateError);
      return res.status(500).json({ error: 'Erro ao atualizar pedido' });
    }

    // Processar conforme o status
    if (payment.status === 'approved') {
      await processApprovedPayment(supabase, order);
    } else if (['cancelled', 'rejected', 'expired'].includes(payment.status)) {
      await processCancelledPayment(supabase, order);
    }

    console.log('✅ [mp-webhook] processamento concluído:', { 
      order_id: orderId, 
      old_status: order.status,
      new_status: newStatus 
    });

    return res.status(200).json({ 
      status: 'processed',
      order_id: orderId,
      payment_status: payment.status
    });

  } catch (error) {
    console.error('💥 [mp-webhook] erro interno:', error);
    return res.status(500).json({ 
      error: 'Erro interno do servidor',
      details: error instanceof Error ? error.message : 'Erro desconhecido'
    });
  }
}

function mapMpStatusToOrderStatus(mpStatus: string): string {
  switch (mpStatus) {
    case 'approved':
      return 'paid';
    case 'cancelled':
      return 'cancelled';
    case 'rejected':
      return 'failed';
    case 'expired':
      return 'cancelled';
    case 'pending':
    case 'in_process':
    case 'in_mediation':
      return 'pending';
    default:
      return 'pending';
  }
}

async function processApprovedPayment(supabase: any, order: any) {
  console.log('💰 [mp-webhook] processando pagamento aprovado:', order.id);

  // Verificar se tickets já existem (idempotência)
  const { data: existingTickets } = await supabase
    .from('tickets')
    .select('id')
    .eq('order_id', order.id);

  const totalTicketsNeeded = order.order_items.reduce((sum: number, item: any) => sum + item.quantity, 0);

  if (existingTickets && existingTickets.length >= totalTicketsNeeded) {
    console.log('🔄 [mp-webhook] tickets já criados (idempotente)');
    return;
  }

  // Criar tickets para cada item do pedido
  for (const item of order.order_items) {
    const existingForItem = existingTickets?.filter(t => t.batch_id === item.batch_id)?.length || 0;
    const ticketsToCreate = item.quantity - existingForItem;

    for (let i = 0; i < ticketsToCreate; i++) {
      const qrCode = `${order.id}-${item.batch_id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const { error: ticketError } = await supabase
        .from('tickets')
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
        console.error('❌ [mp-webhook] erro ao criar ticket:', ticketError);
        throw new Error('Erro ao criar tickets');
      }
    }

    console.log(`🎫 [mp-webhook] tickets criados: ${ticketsToCreate} para lote ${item.batch_id}`);
  }

  console.log('✅ [mp-webhook] todos os tickets criados');
}

async function processCancelledPayment(supabase: any, order: any) {
  console.log('❌ [mp-webhook] processando pagamento cancelado/rejeitado:', order.id);

  // Restaurar estoque dos lotes
  for (const item of order.order_items) {
    const { error: restoreError } = await supabase
      .from('batches')
      .update({
        available_tickets: supabase.sql`available_tickets + ${item.quantity}`,
        updated_at: new Date().toISOString()
      })
      .eq('id', item.batch_id);

    if (restoreError) {
      console.error('❌ [mp-webhook] erro ao restaurar estoque:', restoreError);
    } else {
      console.log(`🔄 [mp-webhook] estoque restaurado: +${item.quantity} para lote ${item.batch_id}`);
    }
  }

  console.log('✅ [mp-webhook] estoque restaurado');
}
