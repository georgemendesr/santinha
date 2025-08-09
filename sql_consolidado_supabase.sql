-- ============================================================================
-- SCRIPT SQL CONSOLIDADO - SYSTEM ORDERS + RLS HARDENING
-- ============================================================================
-- Este script pode ser executado múltiplas vezes (idempotente)
-- Para aplicar no Supabase SQL Editor

-- 1. CRIAR TABELAS DO SISTEMA DE ORDERS
-- ============================================================================

-- Tabela de pedidos (orders)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  event_id UUID NOT NULL REFERENCES public.events(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'cancelled')),
  total_amount DECIMAL NOT NULL,
  payment_method TEXT,
  external_payment_id TEXT, -- ID do pagamento no Mercado Pago
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Tabela de itens do pedido (order_items)
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  batch_id UUID NOT NULL REFERENCES public.batches(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL NOT NULL,
  total_price DECIMAL NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. ATUALIZAR TABELA TICKETS
-- ============================================================================

-- Adicionar campo order_id à tabela tickets (se não existir)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'tickets' 
        AND column_name = 'order_id'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.tickets ADD COLUMN order_id UUID REFERENCES public.orders(id);
    END IF;
END $$;

-- 3. CRIAR ÍNDICES DE PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_orders_user_id_created_at ON public.orders(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_tickets_order_id ON public.tickets(order_id);
CREATE INDEX IF NOT EXISTS idx_tickets_user_id_created_at ON public.tickets(user_id, created_at);

-- 4. HABILITAR RLS EM TODAS AS TABELAS
-- ============================================================================

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_preferences ENABLE ROW LEVEL SECURITY;

-- 5. FUNÇÃO AUXILIAR PARA VERIFICAR ROLES
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_has_role(required_role text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role = required_role
  );
END;
$$;

-- 6. POLICIES PARA EVENTS (PÚBLICAS COM RESTRIÇÕES)
-- ============================================================================

DROP POLICY IF EXISTS "Events are viewable by everyone" ON public.events;
DROP POLICY IF EXISTS "Public can view published events" ON public.events;

-- Eventos públicos: apenas status 'published' ou 'active'
CREATE POLICY "Public can view published events" 
ON public.events FOR SELECT 
TO authenticated, anon
USING (status IN ('published', 'active'));

-- Admins podem ver todos os eventos
CREATE POLICY "Admins can view all events" 
ON public.events FOR SELECT 
TO authenticated 
USING (public.current_user_has_role('admin') OR public.current_user_has_role('staff'));

-- Apenas admins/staff podem modificar eventos
CREATE POLICY "Only admins can manage events" 
ON public.events FOR ALL 
TO authenticated 
USING (public.current_user_has_role('admin') OR public.current_user_has_role('staff'))
WITH CHECK (public.current_user_has_role('admin') OR public.current_user_has_role('staff'));

-- 7. POLICIES PARA ORDERS
-- ============================================================================

DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can create their own orders" ON public.orders;
DROP POLICY IF EXISTS "System can update orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;

-- Usuários veem apenas seus próprios pedidos
CREATE POLICY "Users can view their own orders" 
ON public.orders FOR SELECT 
TO authenticated 
USING (user_id = auth.uid());

-- Admins/staff podem ver todos os pedidos
CREATE POLICY "Admins can view all orders" 
ON public.orders FOR SELECT 
TO authenticated 
USING (public.current_user_has_role('admin') OR public.current_user_has_role('staff'));

-- Apenas sistema (service_role) pode criar/modificar pedidos
CREATE POLICY "Service role can manage orders" 
ON public.orders FOR ALL 
TO service_role 
USING (true)
WITH CHECK (true);

-- 8. POLICIES PARA ORDER_ITEMS
-- ============================================================================

DROP POLICY IF EXISTS "Users can view their order items" ON public.order_items;
DROP POLICY IF EXISTS "Users can create their order items" ON public.order_items;
DROP POLICY IF EXISTS "Admins can view all order items" ON public.order_items;

-- Usuários veem itens de seus próprios pedidos
CREATE POLICY "Users can view their order items" 
ON public.order_items FOR SELECT 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.orders 
    WHERE orders.id = order_items.order_id 
    AND orders.user_id = auth.uid()
  )
);

-- Admins/staff podem ver todos os itens
CREATE POLICY "Admins can view all order items" 
ON public.order_items FOR SELECT 
TO authenticated 
USING (public.current_user_has_role('admin') OR public.current_user_has_role('staff'));

-- Apenas sistema pode criar/modificar itens
CREATE POLICY "Service role can manage order items" 
ON public.order_items FOR ALL 
TO service_role 
USING (true)
WITH CHECK (true);

-- 9. POLICIES PARA TICKETS
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own tickets" ON public.tickets;
DROP POLICY IF EXISTS "Admins can view all tickets" ON public.tickets;

-- Usuários veem apenas seus próprios tickets
CREATE POLICY "Users can view own tickets" 
ON public.tickets FOR SELECT 
TO authenticated 
USING (user_id = auth.uid());

-- Admins/staff podem ver todos os tickets
CREATE POLICY "Admins can view all tickets" 
ON public.tickets FOR SELECT 
TO authenticated 
USING (public.current_user_has_role('admin') OR public.current_user_has_role('staff'));

-- Apenas sistema pode criar/modificar tickets
CREATE POLICY "Service role can manage tickets" 
ON public.tickets FOR ALL 
TO service_role 
USING (true)
WITH CHECK (true);

-- 10. POLICIES PARA BATCHES
-- ============================================================================

DROP POLICY IF EXISTS "Batches are viewable by everyone" ON public.batches;

-- Batches são públicos (necessário para exibir preços)
CREATE POLICY "Batches are viewable by everyone" 
ON public.batches FOR SELECT 
TO authenticated, anon
USING (true);

-- Apenas admins/staff podem modificar batches
CREATE POLICY "Only admins can manage batches" 
ON public.batches FOR ALL 
TO authenticated 
USING (public.current_user_has_role('admin') OR public.current_user_has_role('staff'))
WITH CHECK (public.current_user_has_role('admin') OR public.current_user_has_role('staff'));

-- 11. POLICIES PARA PAYMENT_PREFERENCES
-- ============================================================================

DROP POLICY IF EXISTS "Users can view own payment preferences" ON public.payment_preferences;

-- Usuários veem apenas suas próprias preferências de pagamento
CREATE POLICY "Users can view own payment preferences" 
ON public.payment_preferences FOR SELECT 
TO authenticated 
USING (user_id = auth.uid());

-- Admins podem ver todas
CREATE POLICY "Admins can view all payment preferences" 
ON public.payment_preferences FOR SELECT 
TO authenticated 
USING (public.current_user_has_role('admin') OR public.current_user_has_role('staff'));

-- Apenas sistema pode criar/modificar preferências
CREATE POLICY "Service role can manage payment preferences" 
ON public.payment_preferences FOR ALL 
TO service_role 
USING (true)
WITH CHECK (true);

-- 12. FUNÇÃO PARA CRIAR ORDERS (CHECKOUT V2)
-- ============================================================================

CREATE OR REPLACE FUNCTION create_order_v2(
  p_user_id UUID,
  p_event_id UUID,
  p_batch_id UUID,
  p_quantity INTEGER,
  p_total_amount DECIMAL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order_id UUID;
  v_batch_price DECIMAL;
BEGIN
  -- Buscar preço do lote
  SELECT price INTO v_batch_price
  FROM public.batches
  WHERE id = p_batch_id;

  IF v_batch_price IS NULL THEN
    RAISE EXCEPTION 'Lote não encontrado';
  END IF;

  -- Criar order
  INSERT INTO public.orders (
    user_id,
    event_id,
    status,
    total_amount,
    created_at,
    updated_at
  ) VALUES (
    p_user_id,
    p_event_id,
    'pending',
    p_total_amount,
    NOW(),
    NOW()
  )
  RETURNING id INTO v_order_id;

  -- Criar order_item
  INSERT INTO public.order_items (
    order_id,
    batch_id,
    quantity,
    unit_price,
    total_price,
    created_at
  ) VALUES (
    v_order_id,
    p_batch_id,
    p_quantity,
    v_batch_price,
    v_batch_price * p_quantity,
    NOW()
  );

  RETURN v_order_id;
END;
$$;

-- 13. TRIGGER PARA UPDATED_AT EM ORDERS
-- ============================================================================

CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS orders_updated_at_trigger ON public.orders;
CREATE TRIGGER orders_updated_at_trigger
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION update_orders_updated_at();

-- ============================================================================
-- FIM DO SCRIPT
-- ============================================================================
