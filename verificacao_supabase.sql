-- ============================================================================
-- SCRIPT DE VERIFICAÇÃO - PARA EXECUTAR APÓS O SCRIPT PRINCIPAL
-- ============================================================================
-- Execute este script no Supabase SQL Editor para verificar se tudo foi aplicado corretamente

-- 1. VERIFICAR EXISTÊNCIA DAS TABELAS
-- ============================================================================
SELECT 'TABELAS' as categoria, 
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'orders' AND table_schema = 'public') 
            THEN '✅ orders existe' 
            ELSE '❌ orders NÃO existe' END as status
UNION ALL
SELECT 'TABELAS' as categoria,
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'order_items' AND table_schema = 'public') 
            THEN '✅ order_items existe' 
            ELSE '❌ order_items NÃO existe' END as status
UNION ALL

-- 2. VERIFICAR COLUNA order_id EM TICKETS
-- ============================================================================
SELECT 'COLUNAS' as categoria,
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tickets' AND column_name = 'order_id' AND table_schema = 'public') 
            THEN '✅ tickets.order_id existe' 
            ELSE '❌ tickets.order_id NÃO existe' END as status
UNION ALL

-- 3. VERIFICAR RLS HABILITADO
-- ============================================================================
SELECT 'RLS' as categoria,
       CASE WHEN relrowsecurity = true 
            THEN '✅ ' || relname || ' tem RLS habilitado' 
            ELSE '❌ ' || relname || ' sem RLS' END as status
FROM pg_class 
WHERE relname IN ('orders', 'order_items', 'tickets', 'events', 'batches', 'payment_preferences')
  AND relkind = 'r'

UNION ALL

-- 4. VERIFICAR ÍNDICES CRIADOS
-- ============================================================================
SELECT 'ÍNDICES' as categoria,
       CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_orders_user_id_created_at') 
            THEN '✅ idx_orders_user_id_created_at existe' 
            ELSE '❌ idx_orders_user_id_created_at NÃO existe' END as status
UNION ALL
SELECT 'ÍNDICES' as categoria,
       CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_tickets_user_id_created_at') 
            THEN '✅ idx_tickets_user_id_created_at existe' 
            ELSE '❌ idx_tickets_user_id_created_at NÃO existe' END as status
UNION ALL

-- 5. VERIFICAR FUNÇÃO AUXILIAR
-- ============================================================================
SELECT 'FUNÇÕES' as categoria,
       CASE WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'current_user_has_role') 
            THEN '✅ current_user_has_role existe' 
            ELSE '❌ current_user_has_role NÃO existe' END as status
UNION ALL
SELECT 'FUNÇÕES' as categoria,
       CASE WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'create_order_v2') 
            THEN '✅ create_order_v2 existe' 
            ELSE '❌ create_order_v2 NÃO existe' END as status
UNION ALL

-- 6. CONTAR POLICIES POR TABELA
-- ============================================================================
SELECT 'POLICIES' as categoria,
       tablename || ': ' || count(*) || ' policies' as status
FROM pg_policies 
WHERE tablename IN ('orders', 'order_items', 'tickets', 'events', 'batches', 'payment_preferences')
GROUP BY tablename

ORDER BY categoria, status;
