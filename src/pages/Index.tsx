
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

export default function Index() {
  const navigate = useNavigate();

  const { data: events, isLoading, error } = useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        
        const { data, error } = await supabase
          .from("events")
          .select("*")
          .in("status", ["published", "active"])
          .gte("date", today)
          .order("date", { ascending: true });

        if (error) throw error;
        return data as Event[];
      } catch (error) {
        console.error("Erro ao carregar eventos:", error);
        throw error;
      }
    },
  });

  const currentEvent = events?.[0];

  const handlePurchase = () => {
    if (currentEvent) {
      navigate(`/evento/${currentEvent.id}`);
    } else {
      toast.error("Evento não encontrado");
    }
  };

  const { data: allBatches } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("batches")
        .select("*")
        .order("order_number", { ascending: true });

      if (error) throw error;
      return data;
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
        <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
          <div className="container mx-auto px-4 py-16">
            <div className="text-center">
              <p className="text-lg text-red-600">Erro ao carregar eventos. Por favor, tente novamente mais tarde.</p>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (isLoading) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
          <div className="container mx-auto px-4 py-16">
            <div className="text-center">
              <p className="text-lg">Carregando evento...</p>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!currentEvent) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
          <div className="container mx-auto px-4 py-16">
            <div className="text-center">
              <p className="text-lg text-muted-foreground">
                Nenhum evento disponível no momento.
              </p>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  const batchInfo = getBatchInfo(currentEvent);

  return (
    <MainLayout>
      <div className="min-h-screen">
        <EventHeader />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-5xl mx-auto space-y-16">
            <EventCard 
              event={currentEvent} 
              batchInfo={batchInfo}
              onPurchase={handlePurchase}
              isPending={false}
            />
            <BenefitsSection />
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
