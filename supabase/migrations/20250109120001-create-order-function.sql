-- Função para criar order com order_items (Checkout V2)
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
    p_total_amount,
    NOW()
  );

  RETURN v_order_id;
END;
$$;
