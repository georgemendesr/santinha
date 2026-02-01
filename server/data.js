// Dados em memória para o servidor (pode evoluir para Postgres depois)
// Obs: Render pode resetar o FS; para persistência real, usar Postgres.

const nowIso = () => new Date().toISOString();

// Eventos mock (id/slug devem casar com o frontend para navegação funcionar)
const events = [
  {
    id: "evt-1",
    slug: "show-santa-hora",
    title: "Show Santa Hora",
    description: "Uma noite inesquecível.",
    date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    time: "20:00",
    location: "Teatro Central",
    status: "published",
    image: "/lovable-uploads/0791f14f-3770-44d6-8ff3-1e714a1d1243.png",
    created_at: nowIso(),
  },
  {
    id: "evt-2",
    slug: "festival-primavera",
    title: "Festival de Primavera",
    description: "Música, arte e cultura.",
    date: new Date(Date.now() + 7*86400000).toISOString().split("T")[0],
    time: "18:00",
    location: "Parque das Flores",
    status: "active",
    image: "/lovable-uploads/84e088a9-3b7b-41d9-9ef3-dd2894f717cf.png",
    created_at: nowIso(),
  }
];

// Lotes
const batches = [
  { id: "b1", event_id: "evt-1", title: "Lote 1", price: 50, status: "published", available_tickets: 50, order_number: 1 },
  { id: "b2", event_id: "evt-1", title: "Lote 2", price: 70, status: "published", available_tickets: 30, order_number: 2 },
  { id: "b3", event_id: "evt-2", title: "Promo", price: 40, status: "active", available_tickets: 100, order_number: 1 },
];

// Pedidos e Tickets
const orders = [];
const tickets = [];

module.exports = {
  store: {
    events,
    batches,
    orders,
    tickets,
  },
};
