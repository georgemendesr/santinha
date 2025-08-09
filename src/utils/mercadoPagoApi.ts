// src/utils/mercadoPagoApi.ts
// Interface com as APIs do Mercado Pago

import { isCheckoutV2Enabled } from "@/utils/flags";

interface CheckoutItem {
  batch_id: string;
  qty: number;
}

interface CreateCheckoutRequest {
  event_id: string;
  items: CheckoutItem[];
  buyer: {
    name: string;
    email: string;
  };
  referral_code?: string;
}

interface CreateCheckoutResponse {
  order_id: string;
  init_point: string;
}

/**
 * Cria um checkout no Mercado Pago via API serverless
 */
export async function createMercadoPagoCheckout(
  eventId: string,
  batchId: string,
  quantity: number,
  buyer: { name: string; email: string },
  referralCode?: string
): Promise<CreateCheckoutResponse> {
  // Verificar se MP está habilitado
  if (!isCheckoutV2Enabled()) {
    throw new Error("Checkout V2/Mercado Pago não está habilitado");
  }

  const requestData: CreateCheckoutRequest = {
    event_id: eventId,
    items: [
      {
        batch_id: batchId,
        qty: quantity
      }
    ],
    buyer,
    referral_code: referralCode
  };

  console.log('🛒 [MP] criando checkout:', { eventId, batchId, quantity, buyer: buyer.email });

  const response = await fetch('/api/create-checkout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Erro de comunicação' }));
    throw new Error(errorData.error || `Erro HTTP ${response.status}`);
  }

  const data = await response.json();
  
  console.log('✅ [MP] checkout criado:', { order_id: data.order_id });
  
  return data;
}

/**
 * Redireciona para o Mercado Pago
 */
export function redirectToMercadoPago(initPoint: string) {
  console.log('🔗 [MP] redirecionando para:', initPoint);
  window.location.href = initPoint;
}
