 # Plataforma de Ingressos (React + Supabase)

Aplicação web para criação de eventos, gestão de lotes, venda de ingressos, validação por QR Code, sistema de fidelidade (pontos e recompensas) e indicações.

## Tecnologias Principais
- React 18 + Vite + TypeScript
- Supabase (Auth, Banco Postgres, Row Level Security, Edge Functions)
- Tailwind CSS + shadcn-ui
- React Query (cache e estado de dados)
- Recharts (gráficos administrativos)

## Funcionalidades
- Cadastro e listagem de eventos e lotes
- Compra de ingressos (estruturação inicial – precisa integrar pagamento real)
- Geração de tickets com QR Code
- Validação de ingressos (scanner ou código manual) via Edge Function
- Sistema de fidelidade: pontos, recompensas e resgates
- Indicações (referral codes)
- Painel administrativo com métricas

## Estrutura de Pastas (resumido)
```
src/
	pages/           # Páginas (Admin, Checkout, Fidelidade, etc.)
	hooks/           # Lógica reutilizável (auth, eventos, pagamentos, etc.)
	components/      # Componentes UI e específicos de domínio
	integrations/    # Client Supabase
	types/           # Tipos TypeScript (domínio)
supabase/
	functions/       # Edge Functions (validate-ticket, fidelity, pagamentos...)
	migrations/      # SQL de schema, RLS e policies
```

## Configuração Local
1. Instale Node.js (18+ recomendado)
2. Clone o repositório:
```sh
git clone <URL_DO_SEU_REPO>
cd <PASTA>
```
3. Copie `.env.example` para `.env` e preencha:
```sh
cp .env.example .env
```
4. Instale dependências:
```sh
npm install
```
5. Rode em desenvolvimento:
```sh
npm run dev
```
6. Acesse: http://localhost:5173

## Variáveis de Ambiente
Definidas no `.env` (usadas pelo Vite – precisam do prefixo `VITE_`):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_MERCADOPAGO_PUBLIC_KEY` (se usar integração Mercado Pago)

### Flags de Feature
- `VITE_CHECKOUT_V2_ENABLED=true` - Habilita sistema de orders V2 (padrão: false)
- `VITE_DEV_TOOLS=true` - Habilita Dev Tools em produção (padrão: false, sempre true em DEV)

### Funcionalidades de Desenvolvimento
- **Dev Tools**: `/admin/dev-tools` - Simular pagamentos e gerenciar pedidos
- **Smoke Test**: `/admin/smoke` - Testes automatizados de 30s
- **Modo Compatibilidade**: Fallback automático quando tabela `orders` não existe
- **Anti-overselling**: Proteção contra venda dupla com updates condicionais

## Mercado Pago Integration

### Variáveis de Ambiente

**Frontend (Públicas)**
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_CHECKOUT_V2_ENABLED=true  # Ativa o Mercado Pago
VITE_DEV_TOOLS=false          # false em produção
```

**Backend/API (Privadas - NUNCA EXPOR NO FRONTEND)**
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
MP_ACCESS_TOKEN=your-mercadopago-access-token
MP_WEBHOOK_SECRET=your-webhook-secret  # opcional
FRONTEND_URL=https://your-domain.com
```

### Fluxo do Mercado Pago

1. **Create Checkout** (`POST /api/create-checkout`)
   - Validar evento público e lotes válidos
   - Decremento ATÔMICO de estoque
   - Criar `order` + `order_items`
   - Criar **preference** no Mercado Pago
   - Salvar `payment_preferences`
   - Retorna `{ order_id, init_point }`

2. **Usuário paga** → Redirecionamento para Mercado Pago

3. **Webhook** (`POST /api/mp-webhook`)
   - Recebe notificação do MP
   - Busca dados do pagamento
   - Atualiza `orders.status`
   - **Se aprovado**: Gera tickets
   - **Se cancelado**: Restaura estoque

### Configuração do Webhook

No painel do Mercado Pago:
1. Vá em "Suas integrações" → "Configurações"
2. Configure webhook para: `https://seu-dominio.com/api/mp-webhook`
3. Eventos: `payment`

### Teste no Sandbox

1. Configure `MP_ACCESS_TOKEN` com token de teste
2. Use cartão de teste: `4509 9535 6623 3704` (CVV: 123)
3. Criar pedido de R$1,00 → verificar status `paid` + tickets em `MyTickets`

## Supabase
As migrations em `supabase/migrations` definem tabelas, policies (RLS) e funções auxiliares. Para aplicar localmente (opcional):
1. Instale a CLI Supabase: https://supabase.com/docs/guides/cli
2. Faça login: `supabase login`
3. Inicialize (se quiser ambiente local): `supabase start`
4. Aplique migrations: `supabase migration up`

## Fluxos Principais (Resumo)
1. Usuário cria conta / faz login (Supabase Auth)
2. Seleciona evento e lote → inicia compra
3. (Pendência) Criar preferência de pagamento real → confirmar pagamento
4. Tickets gerados e visíveis em “Meus Ingressos”
5. Validação no ponto de acesso via scanner (Edge Function)
6. Pontos & recompensas atualizados (fidelidade)

## Próximas Melhorias Sugeridas
- Unificar status de evento (published vs active)
- Fluxo de pagamento transacional (reservar antes de emitir tickets)
- Logs/auditoria de validação
- Ajustar referrals para evento específico
- Testes automatizados de hooks e funções

## Scripts Disponíveis
- `npm run dev` – desenvolvimento
- `npm run build` – build produção
- `npm run preview` – servidor local do build
- `npm run lint` – lint do código

## Aviso
Removidas referências ao Lovable. Agora o projeto é mantido diretamente via GitHub.

## Licença
Defina uma licença (MIT, etc.) conforme sua necessidade.
