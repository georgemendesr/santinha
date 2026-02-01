const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const { store } = require('./data');

// CORS simples para ambiente de desenvolvimento (Vite em outra porta)
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

const app = express();
app.use(bodyParser.json());

// API base
const api = express.Router();

// Utils
const findEvent = (idOrSlug) => store.events.find(e => e.id === idOrSlug || e.slug === idOrSlug);

// Eventos
api.get('/events', (req, res) => {
  const { status, futureOnly } = req.query;
  let list = [...store.events];
  if (status) {
    const statuses = Array.isArray(status) ? status : String(status).split(',');
    list = list.filter(e => statuses.includes(e.status));
  }
  if (futureOnly === 'true') {
    const today = new Date().toISOString().split('T')[0];
    list = list.filter(e => e.date >= today);
  }
  list.sort((a,b) => a.date.localeCompare(b.date));
  res.json(list);
});

api.get('/events/:idOrSlug', (req, res) => {
  const ev = findEvent(req.params.idOrSlug);
  if (!ev) return res.status(404).json({ error: 'Evento não encontrado' });
  res.json(ev);
});

// Lotes
api.get('/batches', (req, res) => {
  const { event_id } = req.query;
  let list = [...store.batches];
  if (event_id) list = list.filter(b => b.event_id === event_id);
  list.sort((a,b) => a.order_number - b.order_number);
  res.json(list);
});

// Tickets
api.get('/tickets', (req, res) => {
  const { user_id } = req.query;
  if (!user_id) return res.json([]);
  const list = store.tickets.filter(t => t.user_id === user_id);
  res.json(list);
});

api.post('/tickets/validate', (req, res) => {
  const { qr_code, validator_user_id } = req.body;
  const t = store.tickets.find(t => t.qr_code === qr_code);
  if (!t) return res.status(404).json({ error: 'Voucher não encontrado' });
  if (t.check_in_time) return res.status(400).json({ error: 'Voucher já utilizado' });
  t.check_in_time = new Date().toISOString();
  t.validator_user_id = validator_user_id || null;
  res.json({ ok: true, ticket: t });
});

// Orders
api.post('/orders', (req, res) => {
  const { eventId, batchId, quantity, userId } = req.body || {};
  if (!eventId || !batchId || !quantity || !userId) return res.status(400).json({ error: 'Campos obrigatórios ausentes' });
  const event = store.events.find(e => e.id === eventId);
  const batch = store.batches.find(b => b.id === batchId && b.event_id === eventId);
  if (!event) return res.status(404).json({ error: 'Evento não encontrado' });
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado' });
  if (batch.available_tickets < quantity) return res.status(400).json({ error: 'Estoque insuficiente' });

  const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  const order = {
    id: orderId,
    user_id: userId,
    event_id: eventId,
    status: 'pending',
    total_amount: batch.price * quantity,
    created_at: new Date().toISOString(),
    items: [{ batch_id: batchId, quantity }]
  };
  store.orders.push(order);
  res.json({ ok: true, orderId });
});

api.post('/orders/:id/pay', (req, res) => {
  const { id } = req.params;
  const order = store.orders.find(o => o.id === id);
  if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });
  if (order.status === 'paid') return res.json({ ok: true, alreadyPaid: true });
  const item = order.items[0];
  const batch = store.batches.find(b => b.id === item.batch_id && b.event_id === order.event_id);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado' });
  if (batch.available_tickets < item.quantity) return res.status(400).json({ error: 'Estoque insuficiente' });
  batch.available_tickets -= item.quantity;
  order.status = 'paid';
  // gerar tickets
  for (let i = 0; i < item.quantity; i++) {
    const t = {
      id: `tkt-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
      event_id: order.event_id,
      user_id: order.user_id,
      order_id: order.id,
      batch_id: item.batch_id,
      participant_name: `Convidado ${i+1}`,
      participant_email: `convidado${i+1}@exemplo.com`,
      qr_code: `${order.event_id}-${order.id}-${i+1}-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    store.tickets.push(t);
  }
  res.json({ ok: true, order });
});

api.post('/orders/:id/cancel', (req, res) => {
  const { id } = req.params;
  const order = store.orders.find(o => o.id === id);
  if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });
  if (order.status === 'cancelled') return res.json({ ok: true, alreadyCancelled: true });
  const item = order.items[0];
  const batch = store.batches.find(b => b.id === item.batch_id && b.event_id === order.event_id);
  if (batch) batch.available_tickets += item.quantity;
  // Remover tickets desse pedido
  for (let i = store.tickets.length - 1; i >= 0; i--) {
    if (store.tickets[i].order_id === id) store.tickets.splice(i, 1);
  }
  order.status = 'cancelled';
  res.json({ ok: true, order });
});

api.get('/orders/:id', (req, res) => {
  const order = store.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });
  res.json(order);
});

app.use('/api', api);

// Servir o build do frontend em produção
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
