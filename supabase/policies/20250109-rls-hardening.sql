-- supabase/policies/20250109-rls-hardening.sql
-- Políticas de RLS para produção (idempotente)

BEGIN;

-- ================================================
-- FUNÇÃO AUXILIAR PARA VERIFICAR ADMIN (idempotente)
-- ================================================
CREATE OR REPLACE FUNCTION public.current_user_has_role(role_name text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN auth.users u ON u.id = ur.user_id::uuid
    WHERE u.id = auth.uid()
    AND ur.role = role_name
  );
END;
$$;

-- ================================================
-- POLÍTICAS PARA EVENTS
-- ================================================

-- Permitir SELECT público apenas para eventos published/active
DROP POLICY IF EXISTS "Public can view published events" ON public.events;
CREATE POLICY "Public can view published events"
  ON public.events
  FOR SELECT
  TO anon, authenticated
  USING (status IN ('published', 'active'));

-- Admins podem ver todos os eventos
DROP POLICY IF EXISTS "Admins can view all events" ON public.events;
CREATE POLICY "Admins can view all events"
  ON public.events
  FOR SELECT
  TO authenticated
  USING (public.current_user_has_role('admin'));

-- Apenas admins podem modificar eventos
DROP POLICY IF EXISTS "Admins can manage events" ON public.events;
CREATE POLICY "Admins can manage events"
  ON public.events
  FOR ALL
  TO authenticated
  USING (public.current_user_has_role('admin'))
  WITH CHECK (public.current_user_has_role('admin'));

-- ================================================
-- POLÍTICAS PARA BATCHES
-- ================================================

-- Público pode ver lotes de eventos publicados
DROP POLICY IF EXISTS "Public can view published event batches" ON public.batches;
CREATE POLICY "Public can view published event batches"
  ON public.batches
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events 
      WHERE events.id = batches.event_id 
      AND events.status IN ('published', 'active')
    )
  );

-- Admins podem gerenciar todos os lotes
DROP POLICY IF EXISTS "Admins can manage all batches" ON public.batches;
CREATE POLICY "Admins can manage all batches"
  ON public.batches
  FOR ALL
  TO authenticated
  USING (public.current_user_has_role('admin'))
  WITH CHECK (public.current_user_has_role('admin'));

-- ================================================
-- POLÍTICAS PARA ORDERS
-- ================================================

-- Usuários veem apenas seus próprios pedidos
DROP POLICY IF EXISTS "Users can view own orders" ON public.orders;
CREATE POLICY "Users can view own orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (user_id::uuid = auth.uid());

-- Admins veem todos os pedidos
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
CREATE POLICY "Admins can view all orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (public.current_user_has_role('admin'));

-- Apenas service role pode inserir/atualizar/deletar orders
DROP POLICY IF EXISTS "Service role can manage orders" ON public.orders;
CREATE POLICY "Service role can manage orders"
  ON public.orders
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ================================================
-- POLÍTICAS PARA ORDER_ITEMS
-- ================================================

-- Usuários veem apenas itens de seus próprios pedidos
DROP POLICY IF EXISTS "Users can view own order items" ON public.order_items;
CREATE POLICY "Users can view own order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders 
      WHERE orders.id = order_items.order_id 
      AND orders.user_id::uuid = auth.uid()
    )
  );

-- Admins veem todos os itens
DROP POLICY IF EXISTS "Admins can view all order items" ON public.order_items;
CREATE POLICY "Admins can view all order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (public.current_user_has_role('admin'));

-- Apenas service role pode inserir/atualizar/deletar order_items
DROP POLICY IF EXISTS "Service role can manage order items" ON public.order_items;
CREATE POLICY "Service role can manage order items"
  ON public.order_items
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ================================================
-- POLÍTICAS PARA TICKETS
-- ================================================

-- Usuários veem apenas seus próprios tickets
DROP POLICY IF EXISTS "Users can view own tickets" ON public.tickets;
CREATE POLICY "Users can view own tickets"
  ON public.tickets
  FOR SELECT
  TO authenticated
  USING (user_id::uuid = auth.uid());

-- Admins veem todos os tickets
DROP POLICY IF EXISTS "Admins can view all tickets" ON public.tickets;
CREATE POLICY "Admins can view all tickets"
  ON public.tickets
  FOR SELECT
  TO authenticated
  USING (public.current_user_has_role('admin'));

-- Apenas service role pode inserir/atualizar tickets
DROP POLICY IF EXISTS "Service role can manage tickets" ON public.tickets;
CREATE POLICY "Service role can manage tickets"
  ON public.tickets
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Admins podem atualizar status de check-in de tickets
DROP POLICY IF EXISTS "Admins can update ticket checkin" ON public.tickets;
CREATE POLICY "Admins can update ticket checkin"
  ON public.tickets
  FOR UPDATE
  TO authenticated
  USING (public.current_user_has_role('admin'))
  WITH CHECK (public.current_user_has_role('admin'));

-- ================================================
-- POLÍTICAS PARA PAYMENT_PREFERENCES
-- ================================================

-- Usuários veem apenas suas próprias preferências
DROP POLICY IF EXISTS "Users can view own payment preferences" ON public.payment_preferences;
CREATE POLICY "Users can view own payment preferences"
  ON public.payment_preferences
  FOR SELECT
  TO authenticated
  USING (user_id::uuid = auth.uid());

-- Admins veem todas as preferências
DROP POLICY IF EXISTS "Admins can view all payment preferences" ON public.payment_preferences;
CREATE POLICY "Admins can view all payment preferences"
  ON public.payment_preferences
  FOR SELECT
  TO authenticated
  USING (public.current_user_has_role('admin'));

-- Apenas service role pode inserir/atualizar payment_preferences
DROP POLICY IF EXISTS "Service role can manage payment preferences" ON public.payment_preferences;
CREATE POLICY "Service role can manage payment preferences"
  ON public.payment_preferences
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ================================================
-- ÍNDICES PARA PERFORMANCE (idempotente)
-- ================================================

-- Índices para orders
CREATE INDEX IF NOT EXISTS idx_orders_user_id_created_at ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_event_id ON public.orders(event_id);

-- Índices para tickets
CREATE INDEX IF NOT EXISTS idx_tickets_user_id_created_at ON public.tickets(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_order_id ON public.tickets(order_id);
CREATE INDEX IF NOT EXISTS idx_tickets_event_id ON public.tickets(event_id);
CREATE INDEX IF NOT EXISTS idx_tickets_qr_code ON public.tickets(qr_code);
CREATE INDEX IF NOT EXISTS idx_tickets_used ON public.tickets(used);

-- Índices para order_items
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_batch_id ON public.order_items(batch_id);

-- Índices para payment_preferences
CREATE INDEX IF NOT EXISTS idx_payment_preferences_user_id ON public.payment_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_preferences_order_id ON public.payment_preferences(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_preferences_status ON public.payment_preferences(status);

-- Índices para events
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);
CREATE INDEX IF NOT EXISTS idx_events_date ON public.events(date);

-- Índices para batches
CREATE INDEX IF NOT EXISTS idx_batches_event_id ON public.batches(event_id);
CREATE INDEX IF NOT EXISTS idx_batches_available_tickets ON public.batches(available_tickets);

-- ================================================
-- HABILITAR RLS EM TODAS AS TABELAS (idempotente)
-- ================================================

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_preferences ENABLE ROW LEVEL SECURITY;

-- ================================================
-- COMENTÁRIOS PARA DOCUMENTAÇÃO
-- ================================================

COMMENT ON FUNCTION public.current_user_has_role(text) IS 'Verifica se o usuário atual possui uma role específica';

COMMENT ON POLICY "Public can view published events" ON public.events IS 'Permite que anônimos vejam apenas eventos publicados/ativos';
COMMENT ON POLICY "Service role can manage orders" ON public.orders IS 'Apenas functions serverless podem criar/atualizar pedidos';
COMMENT ON POLICY "Service role can manage tickets" ON public.tickets IS 'Apenas functions serverless podem criar tickets';

COMMIT;
