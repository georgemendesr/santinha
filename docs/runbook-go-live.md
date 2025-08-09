# 🚀 Go-Live Runbook - Mercado Pago + RLS

## 1. PRÉ-CHECKS

### ✅ Testes Automatizados
```bash
# Acessar smoke test
https://seu-dominio.com/admin/smoke

# Verificar que todos os 6 testes passam (PASS)
- Lista pública filtra eventos draft ✅
- Lista pública mostra published/active ✅  
- Detalhe não exibe lotes fora da janela ✅
- Checkout V2 redireciona corretamente ✅
- Idempotência de pedidos funciona ✅
- Anti-overselling com concorrência ✅
```

### ✅ RLS Aplicadas
```sql
-- Rodar no Supabase SQL Editor
\i supabase/policies/20250109-rls-hardening.sql

-- Verificar se políticas foram criadas
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public' 
ORDER BY tablename, policyname;
```

### ✅ Variáveis de Ambiente
```env
# Confirmar configuração de produção
VITE_DEV_TOOLS=false                    # ❗ CRÍTICO
VITE_CHECKOUT_V2_ENABLED=false          # Iniciar desabilitado
SUPABASE_SERVICE_ROLE_KEY=sk-xxx        # Apenas no backend
MP_ACCESS_TOKEN=APP_USR-xxx             # Token de produção
```

## 2. ATIVAÇÃO

### 🔧 Passo 1: Configurar Webhook no Mercado Pago
1. Acessar: https://www.mercadopago.com.br/developers/panel
2. Ir em "Suas integrações" → "Webhooks"
3. Adicionar URL: `https://seu-dominio.com/api/mp-webhook`
4. Eventos: Marcar apenas **"Payments"**
5. Salvar e anotar o webhook ID

### 🎯 Passo 2: Ativar Mercado Pago
```env
# Alterar apenas esta variável:
VITE_CHECKOUT_V2_ENABLED=true
```

### 📱 Passo 3: Deploy
```bash
# Deploy da aplicação com novas env vars
# (processo específico da sua infraestrutura)
```

## 3. TESTE SANDBOX

### 💳 Pagamento de Teste
1. Acessar um evento público
2. Escolher lote disponível  
3. Clique em "Comprar" → deve redirecionar para MP
4. Usar dados de teste:
   - **Cartão**: `4509 9535 6623 3704`
   - **CVV**: `123`
   - **Vencimento**: Qualquer data futura
   - **Titular**: João Silva
   - **CPF**: `11111111111`

### ✅ Verificações
```bash
# 1. Verificar order criada
SELECT id, status, total_amount FROM orders ORDER BY created_at DESC LIMIT 5;

# 2. Verificar webhook recebido (logs da aplicação)
# Buscar por: [mp-webhook] processamento concluído

# 3. Verificar tickets gerados
SELECT id, qr_code, used FROM tickets WHERE order_id = 'UUID_DO_PEDIDO';

# 4. Verificar no frontend
https://seu-dominio.com/my-tickets
```

## 4. ROLLBACK

### 🚨 Em Caso de Problema
```env
# Desativar imediatamente:
VITE_CHECKOUT_V2_ENABLED=false
```

**Efeito**: Sistema volta para o fluxo antigo automaticamente. Nenhuma migration necessária.

### 🔄 Restaurar Estoque (se necessário)
```sql
-- Se houver pedidos "travados", restaurar estoque manualmente:
UPDATE batches 
SET available_tickets = available_tickets + (
  SELECT SUM(oi.quantity) 
  FROM order_items oi 
  JOIN orders o ON o.id = oi.order_id 
  WHERE o.status = 'pending' 
  AND o.created_at < NOW() - INTERVAL '1 hour'
  AND oi.batch_id = batches.id
)
WHERE id IN (
  SELECT DISTINCT oi.batch_id 
  FROM order_items oi 
  JOIN orders o ON o.id = oi.order_id 
  WHERE o.status = 'pending' 
  AND o.created_at < NOW() - INTERVAL '1 hour'
);
```

## 5. OBSERVABILIDADE

### 📊 Logs das Funções
```bash
# API create-checkout
grep "[create-checkout]" /var/log/api.log | tail -50

# Webhook MP
grep "[mp-webhook]" /var/log/api.log | tail -50

# Buscar por padrões:
# ✅ = sucesso
# ❌ = erro
# 🔄 = idempotência (normal)
```

### 🔍 Sinais de Idempotência (Normal)
```
🔄 [create-checkout] preference existente encontrada (idempotente)
🔄 [mp-webhook] status já processado (idempotente)
🔄 [mp-webhook] tickets já criados (idempotente)
```

### 📈 Métricas de Sucesso
```sql
-- Orders por status (últimas 24h)
SELECT status, COUNT(*) 
FROM orders 
WHERE created_at > NOW() - INTERVAL '24 hours' 
GROUP BY status;

-- Taxa de conversão de checkout
SELECT 
  COUNT(CASE WHEN status = 'paid' THEN 1 END) as pagos,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pendentes,
  COUNT(CASE WHEN status IN ('failed', 'cancelled') THEN 1 END) as falharam,
  ROUND(
    COUNT(CASE WHEN status = 'paid' THEN 1 END) * 100.0 / COUNT(*), 2
  ) as taxa_conversao_pct
FROM orders 
WHERE created_at > NOW() - INTERVAL '24 hours';
```

### 🚨 Alertas para Monitorar
- **Taxa de erro > 5%** nos últimos 15 min
- **Webhook sem receber notificações** por > 10 min  
- **Orders pendentes** por > 30 min
- **Estoque negativo** em qualquer lote

---

## 📞 Contatos de Emergência
- **Dev Team**: [seu-contato]
- **Supabase Support**: https://supabase.com/support  
- **Mercado Pago**: https://www.mercadopago.com.br/developers/support

---

✅ **Sistema pronto para produção** com rollback instantâneo disponível!
