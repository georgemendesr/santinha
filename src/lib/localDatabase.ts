// Sistema de banco de dados local temporário
// Usado quando Supabase não está disponível

import { mockEvents, mockBatches } from "@/data/mockEvents";

// Flag para modo offline - INICIA EM OFFLINE por padrão
let isOfflineMode = true;

export const enableOfflineMode = () => {
  isOfflineMode = true;
  console.log("🔄 Modo offline ativado - usando dados mock");
};

export const disableOfflineMode = () => {
  isOfflineMode = false;
  console.log("✅ Modo online ativado - usando Supabase");
};

export const isOffline = () => isOfflineMode;

// Storage local para simular banco de dados
const localStorage = {
  events: [...mockEvents],
  batches: [...mockBatches],
  tickets: [] as any[],
  profiles: [] as any[],
  orders: [] as any[],
  referrals: [] as any[],
};

// Simulação de queries do Supabase
export const localDB = {
  events: {
    async select(query: string = "*") {
      return {
        data: localStorage.events,
        error: null,
        in: (field: string, values: string[]) => ({
          data: localStorage.events.filter(e => values.includes(e.status)),
          error: null,
          gte: (field: string, value: string) => ({
            data: localStorage.events.filter(e => e.date >= value && values.includes(e.status)),
            error: null,
            order: (field: string, opts: any) => ({
              data: localStorage.events
                .filter(e => e.date >= value && values.includes(e.status))
                .sort((a, b) => opts.ascending ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)),
              error: null
            })
          })
        }),
        eq: (field: string, value: string) => ({
          data: localStorage.events.find(e => (e as any)[field] === value),
          error: null,
          single: () => ({
            data: localStorage.events.find(e => (e as any)[field] === value),
            error: null
          })
        }),
        single: () => ({
          data: localStorage.events[0],
          error: null
        })
      };
    }
  },
  
  batches: {
    async select(query: string = "*") {
      return {
        data: localStorage.batches,
        error: null,
        eq: (field: string, value: any) => ({
          data: localStorage.batches.filter(b => (b as any)[field] === value),
          error: null,
          order: (field: string, opts: any) => ({
            data: localStorage.batches
              .filter(b => (b as any)[field] === value)
              .sort((a, b) => opts.ascending ? a.order_number - b.order_number : b.order_number - a.order_number),
            error: null
          })
        })
      };
    }
  },

  orders: {
    async insert(order: any) {
      const id = order.id ?? `order-${Date.now()}-${Math.random()}`;
      const newOrder = { id, status: "paid", created_at: new Date().toISOString(), ...order };
      localStorage.orders.push(newOrder);
      return { data: newOrder, error: null };
    },
  },
  
  tickets: {
    async select(query: string = "*") {
      return {
        data: localStorage.tickets,
        error: null,
        eq: (field: string, value: any) => ({
          data: localStorage.tickets.filter(t => (t as any)[field] === value),
          error: null
        })
      };
    },
    
    async insert(tickets: any[]) {
      const newTickets = tickets.map(t => ({
        ...t,
        id: `ticket-${Date.now()}-${Math.random()}`,
        created_at: new Date().toISOString()
      }));
      localStorage.tickets.push(...newTickets);
      return {
        data: newTickets,
        error: null
      };
    }
  },
  
  profiles: {
    async select(query: string = "*") {
      return {
        data: localStorage.profiles,
        error: null,
        eq: (field: string, value: any) => ({
          data: localStorage.profiles.find(p => (p as any)[field] === value),
          error: null,
          single: () => ({
            data: localStorage.profiles.find(p => (p as any)[field] === value),
            error: null
          })
        })
      };
    },
    
    async insert(profiles: any[]) {
      const newProfiles = profiles.map(p => ({
        ...p,
        id: `profile-${Date.now()}-${Math.random()}`,
        created_at: new Date().toISOString()
      }));
      localStorage.profiles.push(...newProfiles);
      return {
        data: newProfiles,
        error: null
      };
    }
  }
  ,
  referrals: {
    async select(query: string = "*") {
      return {
        data: localStorage.referrals,
        error: null,
        eq: (field: string, value: any) => ({
          data: localStorage.referrals.filter(r => (r as any)[field] === value),
          error: null,
          order: (field: string, opts: any) => ({
            data: localStorage.referrals
              .filter(r => (r as any)[field] === value)
              .sort((a, b) => {
                const av = (a as any)[field];
                const bv = (b as any)[field];
                if (field === 'created_at') {
                  return opts.ascending ? av.localeCompare(bv) : bv.localeCompare(av);
                }
                return 0;
              }),
            error: null
          })
        })
      };
    },
    async insert(referral: any) {
      const newRef = {
        id: referral.id ?? `ref-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
        created_at: new Date().toISOString(),
        used_count: 0,
        ...referral,
      };
      localStorage.referrals.push(newRef);
      return { data: newRef, error: null };
    },
    async update(id: string, patch: any) {
      const idx = localStorage.referrals.findIndex((r: any) => r.id === id);
      if (idx === -1) return { data: null, error: 'not_found' } as any;
      localStorage.referrals[idx] = { ...localStorage.referrals[idx], ...patch };
      return { data: localStorage.referrals[idx], error: null };
    }
  }
};

// Função auxiliar para tentar Supabase e fazer fallback para local
export const createResilientQuery = async <T>(
  supabaseQuery: () => Promise<{ data: T | null; error: any }>,
  localQuery: () => Promise<{ data: T | null; error: any }>,
  queryName: string
): Promise<{ data: T | null; error: any }> => {
  // SEMPRE usa offline por enquanto (até Supabase ser restaurado)
  console.log(`📦 [${queryName}] Usando dados locais (modo offline forçado)`);
  return await localQuery();
  
  /* Código original (reabilitar quando Supabase voltar):
  if (isOfflineMode) {
    console.log(`📦 [${queryName}] Usando dados locais (modo offline)`);
    return await localQuery();
  }
  
  try {
    const result = await supabaseQuery();
    
    // Se houver erro de conexão, ativa modo offline
    if (result.error) {
      console.warn(`⚠️ [${queryName}] Erro no Supabase, alternando para modo offline:`, result.error.message);
      enableOfflineMode();
      return await localQuery();
    }
    
    return result;
  } catch (error: any) {
    console.error(`❌ [${queryName}] Erro ao conectar com Supabase:`, error.message);
    enableOfflineMode();
    return await localQuery();
  }
  */
};

// ==============
// Emissor Offline
// ==============
export async function issueTicketsOffline(params: {
  userId: string;
  eventId: string;
  batchId: string;
  quantity: number;
}) {
  const { userId, eventId, batchId, quantity } = params;

  // validações básicas
  const batch = localStorage.batches.find(b => b.id === batchId && b.event_id === eventId);
  const event = localStorage.events.find(e => e.id === eventId);
  if (!event) return { error: "Evento não encontrado" };
  if (!batch) return { error: "Lote não encontrado" };
  if (quantity <= 0) return { error: "Quantidade inválida" };
  if (batch.available_tickets < quantity) return { error: "Estoque insuficiente" };

  // cria order fake
  const orderId = `offline-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  localStorage.orders.push({
    id: orderId,
    user_id: userId,
    event_id: eventId,
    status: "paid",
    total_amount: batch.price * quantity,
    created_at: new Date().toISOString(),
  });

  // cria tickets
  const ticketsPayload = Array.from({ length: quantity }).map((_, idx) => ({
    event_id: eventId,
    user_id: userId,
    order_id: orderId,
    batch_id: batchId,
    participant_name: `Convidado ${idx + 1}`,
    participant_email: `convidado${idx + 1}@exemplo.com`,
    qr_code: `${eventId}-${orderId}-${idx + 1}-${Date.now()}`,
  }));

  const { data: newTickets } = await localDB.tickets.insert(ticketsPayload);

  // atualiza estoque do lote
  batch.available_tickets -= quantity;

  return { data: { orderId, tickets: newTickets, event, batch }, error: null };
}
