import { Session } from "@supabase/supabase-js";

interface CreateCheckoutParams {
  eventId: string;
  batchId: string;
  quantity: number;
  session: Session;
  mode?: CheckoutMode;
}

interface CheckoutResult {
  success: boolean;
  orderId?: string;
  redirectUrl?: string;
  error?: string;
}

export type CheckoutMode = "dry-run" | "live";

const CHECKOUT_ENDPOINT = "/api/create-checkout";
const CHECKOUT_MODE_HEADER = "X-Checkout-Mode";
const DRY_RUN_MODE: CheckoutMode = "dry-run";
const LIVE_MODE: CheckoutMode = "live";

function buildBuyer(session: Session) {
  const email = session.user.email || session.user.user_metadata?.email;
  const name =
    session.user.user_metadata?.full_name ||
    session.user.user_metadata?.name ||
    session.user.user_metadata?.first_name ||
    email ||
    "Cliente";

  return { name, email: email ?? "" };
}

function resolveMode(explicitMode: CheckoutMode | undefined): CheckoutMode {
  if (explicitMode) {
    return explicitMode;
  }

  return import.meta.env.DEV ? DRY_RUN_MODE : LIVE_MODE;
}

export async function createCheckout({
  eventId,
  batchId,
  quantity,
  session,
  mode
}: CreateCheckoutParams): Promise<CheckoutResult> {
  if (!session?.user) {
    return { success: false, error: "Sessão inválida" };
  }

  const buyer = buildBuyer(session);

  if (!buyer.email) {
    return { success: false, error: "Usuário sem e-mail cadastrado" };
  }

  const payload = {
    event_id: eventId,
    items: [
      {
        batch_id: batchId,
        qty: quantity
      }
    ],
    buyer
  };

  const checkoutMode = resolveMode(mode);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    [CHECKOUT_MODE_HEADER]: checkoutMode
  };

  try {
    const response = await fetch(CHECKOUT_ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      return {
        success: false,
        error: errorData?.error || `Erro ao criar checkout (${response.status})`
      };
    }

    const data = await response.json();
    const orderId = data.order_id as string | undefined;
    const initPoint = data.init_point as string | undefined;

    if (!orderId) {
      return {
        success: false,
        error: "Resposta inválida do servidor (order_id ausente)"
      };
    }

    return {
      success: true,
      orderId,
      redirectUrl: initPoint || `/payment-status?order_id=${orderId}`
    };
  } catch (error) {
    console.error("Error in createCheckout:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro interno do servidor"
    };
  }
}
