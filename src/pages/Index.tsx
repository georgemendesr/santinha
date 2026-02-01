
import { useQuery } from "@tanstack/react-query";
import { Event } from "@/types";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { EventHeader } from "@/components/home/EventHeader";
import { EventCard } from "@/components/home/EventCard";
import { BenefitsSection } from "@/components/home/BenefitsSection";
import { MainLayout } from "@/components/layout/MainLayout";
import { isPublicStatus } from "@/utils/eventStatus";
import { createResilientQuery, localDB } from "@/lib/localDatabase";
import { OfflineIndicator } from "@/components/common/OfflineIndicator";
import { isHttpEnabled } from "@/lib/runtimeFlags";
import { apiGetBatches, apiGetEvents } from "@/lib/apiClient";

export default function Index() {
  const navigate = useNavigate();

  const { data: events, isLoading, error } = useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      
      // Tenta Supabase primeiro, faz fallback para dados locais se falhar
      const result = await createResilientQuery(
        async () => {
          if (isHttpEnabled()) {
            const list = await apiGetEvents({ statuses: ["published","active"], futureOnly: true });
            return { data: (list as Event[]) || [], error: null };
          } else {
            const { data, error } = await supabase
              .from("events")
              .select("*")
              .in("status", ["published", "active"])
              .gte("date", today)
              .order("date", { ascending: true });

            if (error) return { data: null, error };
            return { data: data as Event[], error: null };
          }
        },
        async () => {
          const { data } = await localDB.events.select("*");
          const filtered = data
            .filter((e: any) => ["published", "active"].includes(e.status))
            .filter((e: any) => e.date >= today)
            .sort((a: any, b: any) => a.date.localeCompare(b.date));
          return { data: filtered as Event[], error: null };
        },
        "events"
      );

      if (result.error) throw result.error;
      return result.data || [];
    },
  });

  const currentEvent = events?.[0];

  const handlePurchase = () => {
    if (currentEvent) {
      const handle = (currentEvent as any).slug || currentEvent.id;
      navigate(`/evento/${handle}`);
    } else {
      toast.error("Evento não encontrado");
    }
  };

  const { data: allBatches } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      // Tenta Supabase primeiro, faz fallback para dados locais se falhar
      const result = await createResilientQuery(
        async () => {
          if (isHttpEnabled()) {
            const list = await apiGetBatches();
            const sorted = (list || []).sort((a: any, b: any) => a.order_number - b.order_number);
            return { data: sorted, error: null };
          } else {
            const { data, error } = await supabase
              .from("batches")
              .select("*")
              .order("order_number", { ascending: true });

            if (error) return { data: null, error };
            return { data, error: null };
          }
        },
        async () => {
          const { data } = await localDB.batches.select("*");
          const sorted = data.sort((a: any, b: any) => a.order_number - b.order_number);
          return { data: sorted, error: null };
        },
        "batches"
      );

      if (result.error) throw result.error;
      return result.data || [];
    },
  });

  const getBatchInfo = (event: Event) => {
    if (!allBatches) return { name: "Carregando...", class: "text-gray-600" };
    
    const eventBatches = allBatches
      .filter(batch => batch.event_id === event.id)
      .filter(batch => {
        const now = new Date();
        const startDate = new Date(batch.start_date);
        const endDate = batch.end_date ? new Date(batch.end_date) : null;
        
        return batch.status === 'active' && 
               batch.available_tickets > 0 &&
               now >= startDate && 
               (!endDate || now <= endDate);
      })
      .sort((a, b) => a.order_number - b.order_number);

    if (eventBatches.length === 0) {
      return { name: "Esgotado", class: "text-red-600" };
    }

    const currentBatch = eventBatches[0];
    return { 
      name: currentBatch.title || `${currentBatch.order_number}º Lote`, 
      class: currentBatch.order_number === 1 ? "text-green-600" : 
             currentBatch.order_number === 2 ? "text-yellow-600" : "text-red-600"
    };
  };

  if (error) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-white">
          <EventHeader />
          
          <div className="relative bg-gradient-to-b from-white via-gray-50 to-white py-24">
            <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-4xl mx-auto text-center">
                <div className="bg-white rounded-3xl p-8 shadow-xl border border-red-200">
                  <div className="text-6xl mb-4">⚠️</div>
                  <h3 className="font-display text-2xl font-bold text-gray-900 mb-4">Ops, algo deu errado!</h3>
                  <p className="text-gray-600 mb-6 font-body">
                    Erro ao carregar eventos. Por favor, tente novamente mais tarde.
                  </p>
                  <button 
                    onClick={() => window.location.reload()} 
                    className="bg-gradient-to-r from-orange-500 to-red-600 text-white font-bold px-6 py-3 rounded-xl hover:from-orange-600 hover:to-red-700 transition-all font-body"
                  >
                    Tentar Novamente
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (isLoading) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-white">
          <EventHeader />
          
          <div className="relative bg-gradient-to-b from-white via-gray-50 to-white py-24">
            <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-4xl mx-auto text-center">
                <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100">
                  <div className="text-6xl mb-4">⏳</div>
                  <h3 className="font-display text-2xl font-bold text-gray-900 mb-4">Carregando eventos...</h3>
                  <p className="text-gray-600 font-body">
                    Aguarde enquanto buscamos os melhores eventos para você.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!currentEvent) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-white">
          <EventHeader />
          
          {/* Seção de sem eventos com background claro */}
          <div className="relative bg-gradient-to-b from-white via-gray-50 to-white py-24">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:100px_100px]" />
            
            <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-4xl mx-auto text-center">
                <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold mb-6 text-gray-900">
                  EM BREVE
                </h2>
                <div className="w-32 h-1 bg-gradient-to-r from-orange-500 to-red-500 mx-auto rounded-full mb-8" />
                <p className="text-xl text-gray-600 mb-12 font-body">
                  Novos eventos incríveis estão sendo preparados para você!
                </p>
                
                {/* Card de "em breve" */}
                <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100">
                  <div className="text-6xl mb-4">🎉</div>
                  <h3 className="font-display text-2xl font-bold text-gray-900 mb-4">Fique ligado!</h3>
                  <p className="text-gray-600 font-body">
                    Acompanhe nossas redes sociais para ser o primeiro a saber dos próximos eventos da Santa Hora.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  const batchInfo = getBatchInfo(currentEvent);

  return (
    <MainLayout>
      <OfflineIndicator />
      <div className="min-h-screen bg-white">
        <EventHeader event={currentEvent} />

        {/* Seção dos eventos com background claro */}
        <div className="relative bg-gradient-to-b from-white via-gray-50 to-white py-24">
          {/* Pattern de fundo sutil */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:100px_100px]" />
          
          <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-20">
              
              {/* Título da seção */}
              <div className="text-center">
                <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold mb-6 text-gray-900">
                  PRÓXIMOS EVENTOS
                </h2>
                <div className="w-32 h-1 bg-gradient-to-r from-orange-500 to-red-500 mx-auto rounded-full" />
              </div>

              {/* Card do evento */}
              <EventCard 
                event={currentEvent} 
                batchInfo={batchInfo}
                onPurchase={handlePurchase}
                isPending={false}
              />
              
              {/* Seção de benefícios */}
              <BenefitsSection />
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
