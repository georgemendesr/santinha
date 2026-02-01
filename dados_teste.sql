-- Script para criar dados de teste
-- Execute no Supabase SQL Editor se quiser ter dados para testar

-- Inserir um evento de teste
INSERT INTO public.events (
  id,
  title,
  description,
  date,
  time,
  location,
  image_url,
  status,
  created_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655440001',
  'Evento de Teste - Santa Hora',
  'Evento criado para testar o sistema de vouchers',
  '2025-12-31',
  '20:00',
  'Local de Teste - São Paulo, SP',
  '/placeholder.svg',
  'published',
  NOW()
) ON CONFLICT (id) DO NOTHING;

-- Inserir um lote de teste
INSERT INTO public.batches (
  id,
  event_id,
  title,
  description,
  price,
  available_tickets,
  max_purchase,
  start_date,
  end_date,
  is_visible,
  created_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655440002',
  '550e8400-e29b-41d4-a716-446655440001',
  'Voucher Teste',
  'Lote de teste para validação do sistema',
  50.00,
  100,
  5,
  '2025-08-09',
  '2025-12-31',
  true,
  NOW()
) ON CONFLICT (id) DO NOTHING;

-- Exibir os IDs para usar no Dev Tools
SELECT 
  'DADOS DE TESTE CRIADOS:' as info,
  '' as valor
UNION ALL
SELECT 
  'Event ID:' as info,
  '550e8400-e29b-41d4-a716-446655440001' as valor
UNION ALL
SELECT 
  'Batch ID:' as info,
  '550e8400-e29b-41d4-a716-446655440002' as valor;
