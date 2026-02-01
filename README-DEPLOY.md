# Deploy no Render (Frontend + API juntos)

Este projeto agora possui um servidor Node/Express que expõe a API e serve o build do frontend no mesmo processo (ideal para Render).

## Estrutura
- `server/index.js`: servidor Express
- `server/data.js`: dados em memória (eventos, lotes, pedidos, tickets)
- `src/lib/apiClient.ts`: cliente HTTP utilizado pelo frontend
- `src/lib/runtimeFlags.ts`: flags/variáveis de ambiente do runtime
- `render.yaml`: configuração do serviço Render

## Variáveis de Ambiente
- `VITE_DATA_PROVIDER=http` — habilita o adapter HTTP no frontend
- `VITE_API_BASE` — base da API (string vazia usa o mesmo host)

## Scripts
- `npm run build`: gera o build do frontend (`dist`)
- `npm run start:prod`: inicia o servidor Express para servir o build + API

## Deploy no Render
1. Conecte o repositório ao Render.
2. Render detecta `render.yaml` e cria o serviço.
3. Build Command: `npm install && npm run build`
4. Start Command: `npm run start:prod`

Observações:
- O servidor usa dados em memória. Em produção real, troque por Postgres (Render tem banco gerenciado). Sugestão: Prisma + Render Postgres.
- Para persistir dados entre deploys, implemente o repositório de dados no servidor (DAO) usando Postgres e troque as operações do `server/data.js` por consultas ao DB.

## Roadmap (opcional)
- [ ] Implementar Postgres (Prisma) no `server/`
- [ ] Validar vouchers via endpoint com RLS/ACL mínima
- [ ] Adaptar todas as páginas para usar `apiClient` (parte já pronta: Events, Checkout, MyTickets, PaymentStatus)
