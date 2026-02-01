import { apiBase } from './runtimeFlags';

const base = apiBase();

async function http<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { const j = await res.json(); msg = j.error || msg; } catch {}
    throw new Error(msg);
  }
  return res.json();
}

// Events
export const apiGetEvents = (params?: { statuses?: string[]; futureOnly?: boolean; }) => {
  const qs = new URLSearchParams();
  if (params?.statuses?.length) qs.set('status', params.statuses.join(','));
  if (params?.futureOnly) qs.set('futureOnly', 'true');
  return http<any[]>(`/api/events${qs.toString() ? `?${qs.toString()}` : ''}`);
};

export const apiGetEventByIdOrSlug = (idOrSlug: string) => http<any>(`/api/events/${idOrSlug}`);

// Batches
export const apiGetBatches = (eventId?: string) => {
  const qs = new URLSearchParams();
  if (eventId) qs.set('event_id', eventId);
  return http<any[]>(`/api/batches${qs.toString() ? `?${qs.toString()}` : ''}`);
};

// Orders
export const apiCreateOrder = (payload: { eventId: string; batchId: string; quantity: number; userId: string; }) =>
  http<{ ok: boolean; orderId: string }>(`/api/orders`, { method: 'POST', body: JSON.stringify(payload) });

export const apiMarkOrderPaid = (orderId: string) => http<{ ok: boolean }>(`/api/orders/${orderId}/pay`, { method: 'POST' });
export const apiCancelOrder = (orderId: string) => http<{ ok: boolean }>(`/api/orders/${orderId}/cancel`, { method: 'POST' });
export const apiGetOrder = (orderId: string) => http<any>(`/api/orders/${orderId}`);

// Tickets
export const apiGetTickets = (userId: string) => http<any[]>(`/api/tickets?user_id=${encodeURIComponent(userId)}`);
export const apiValidateTicket = (qr_code: string, validator_user_id?: string) =>
  http<{ ok: boolean }>(`/api/tickets/validate`, { method: 'POST', body: JSON.stringify({ qr_code, validator_user_id }) });
