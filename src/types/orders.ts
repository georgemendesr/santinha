/**
 * Tipos TypeScript para o sistema de orders
 */

export type OrderStatus = 'pending' | 'paid' | 'expired' | 'cancelled';

export interface Order {
  id: string;
  user_id: string;
  event_id: string;
  status: OrderStatus;
  total_amount: number; // em centavos para precisão
  currency?: string;
  payment_method?: string;
  created_at: string;
  updated_at?: string;
  paid_at?: string;
  cancelled_at?: string;
  expired_at?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  batch_id: string;
  quantity: number;
  unit_price: number; // em centavos
  total_price: number; // em centavos
  created_at?: string;
}

export interface OrderWithItems extends Order {
  order_items: OrderItem[];
  events?: {
    id: string;
    title: string;
    date: string;
    time: string;
    location: string;
  };
}

export interface OrderWithDetails extends OrderWithItems {
  order_items: (OrderItem & {
    batches?: {
      id: string;
      title: string;
      price: number;
    };
  })[];
}
