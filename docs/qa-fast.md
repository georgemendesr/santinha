# ⚡ QA Fast - Checklist de 6 Pontos

## 🎯 Como Usar
Execute estes 6 testes no navegador antes de qualquer deploy. Cada teste deve levar 1-2 minutos.

---

## ✅ Teste 1: Lista Pública - Eventos Draft Ocultos

**Objetivo**: Garantir que eventos `draft` não aparecem na listagem pública

**Passos**:
1. Abrir: `https://seu-dominio.com/eventos` (sem estar logado)
2. Verificar lista de eventos exibida
3. ✅ **PASS**: Não deve mostrar nenhum evento com status `draft`
4. ❌ **FAIL**: Se aparecer evento draft na lista pública

**SQL para verificar**:
```sql
SELECT title, status FROM events WHERE status = 'draft';
-- Se retornar linhas, elas NÃO devem aparecer na lista pública
```

---

## ✅ Teste 2: Lista Pública - Eventos Published/Active Visíveis

**Objetivo**: Garantir que eventos `published` e `active` aparecem corretamente

**Passos**:
1. Abrir: `https://seu-dominio.com/eventos`
2. Verificar se eventos publicados estão visíveis
3. ✅ **PASS**: Eventos com status `published` ou `active` aparecem
4. ❌ **FAIL**: Se não mostrar eventos que deveriam estar públicos

**SQL para criar evento de teste**:
```sql
INSERT INTO events (title, status, date, time, location, description, price, available_tickets, image)
VALUES ('Teste QA', 'published', '2025-12-31', '20:00', 'Local Teste', 'Evento para QA', 50.00, 100, 'https://via.placeholder.com/400');
```

---

## ✅ Teste 3: Detalhe do Evento - Lotes Fora da Janela Ocultos

**Objetivo**: Lotes fora do período de venda não devem aparecer

**Passos**:
1. Acessar qualquer evento: `https://seu-dominio.com/eventos/[ID]`
2. Verificar seção "Ingressos Disponíveis"
3. ✅ **PASS**: Apenas lotes dentro da janela de venda aparecem
4. ❌ **FAIL**: Se mostrar lote com `start_date` futuro ou `end_date` passado

**SQL para verificar**:
```sql
SELECT title, start_date, end_date, NOW() as agora
FROM batches 
WHERE event_id = '[ID_DO_EVENTO]'
AND (start_date > NOW() OR end_date < NOW());
-- Estes lotes NÃO devem aparecer no frontend
```

---

## ✅ Teste 4: Checkout V2 - Redirecionamento para Payment Status

**Objetivo**: Com `VITE_CHECKOUT_V2_ENABLED=true`, deve usar fluxo novo

**Passos**:
1. Certificar que `VITE_CHECKOUT_V2_ENABLED=true` no ambiente
2. Fazer login em qualquer conta
3. Ir em evento → escolher lote → clicar "Comprar"
4. Preencher dados de participante → confirmar
5. ✅ **PASS**: Deve redirecionar para Mercado Pago (`init_point`)
6. ❌ **FAIL**: Se ir para `/checkout` (fluxo antigo)

**Validação extra**:
- Verificar se order foi criada na tabela `orders`
- Status deve ser `pending`

---

## ✅ Teste 5: Dev Tools - Marcar como Pago

**Objetivo**: Simular pagamento aprovado e geração de tickets

**Passos**:
1. Acessar: `https://seu-dominio.com/admin/dev-tools`
2. Criar pedido fake ou usar order_id existente
3. Na seção "Marcar como Pago", inserir order_id
4. Clicar "Marcar como Pago"
5. ✅ **PASS**: Status muda para `paid` + tickets são criados
6. Verificar em `https://seu-dominio.com/my-tickets`
7. ❌ **FAIL**: Se não criar tickets ou dar erro

**SQL para verificar**:
```sql
SELECT o.id, o.status, COUNT(t.id) as tickets_gerados
FROM orders o 
LEFT JOIN tickets t ON t.order_id = o.id 
WHERE o.id = '[ORDER_ID]'
GROUP BY o.id, o.status;
```

---

## ✅ Teste 6: Fluxo Antigo - Compatibilidade com V2 Desabilitado

**Objetivo**: Com `VITE_CHECKOUT_V2_ENABLED=false`, usar fluxo original

**Passos**:
1. Temporariamente setar `VITE_CHECKOUT_V2_ENABLED=false`
2. Fazer login e tentar comprar ingresso
3. ✅ **PASS**: Deve ir para `/checkout` (fluxo antigo)
4. ❌ **FAIL**: Se tentar usar Mercado Pago ou dar erro
5. Reverter `VITE_CHECKOUT_V2_ENABLED=true` após teste

**Validação**:
- URL deve ser `/checkout?event=...&batch=...`
- Interface antiga de pagamento deve aparecer

---

## 🔧 Comandos Úteis para QA

### Reset Ambiente de Teste
```sql
-- Limpar orders de teste
DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE total_amount = 1.00);
DELETE FROM orders WHERE total_amount = 1.00;

-- Restaurar estoque se necessário
UPDATE batches SET available_tickets = total_tickets WHERE available_tickets < 10;
```

### Verificar Logs
```bash
# Verificar se flags estão corretas
console.log('VITE_CHECKOUT_V2_ENABLED:', import.meta.env.VITE_CHECKOUT_V2_ENABLED);
console.log('VITE_DEV_TOOLS:', import.meta.env.VITE_DEV_TOOLS);
```

### Debug de Problemas Comuns
- **Erro 404 em API**: Verificar se functions estão deployadas
- **RLS blocking**: Verificar se service role está configurado corretamente  
- **Redirect loop**: Verificar configuração de URLs no MP
- **Estoque negativo**: Rodar script de restauração

---

## ⏱️ Tempo Estimado
- **Total**: 6-10 minutos
- **Por teste**: 1-2 minutos cada
- **Automação futura**: Integrar com smoke test em `/admin/smoke`

---

✅ **Todos os 6 testes PASS = Sistema seguro para deploy**
