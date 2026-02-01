
import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { createResilientQuery, localDB, isOffline } from "@/lib/localDatabase";
import { isHttpEnabled } from "@/lib/runtimeFlags";
import { apiGetBatches } from "@/lib/apiClient";
import { EventLayout } from "@/components/event-details/EventLayout";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useRole } from "@/hooks/useRole";
import { EventReferralCard } from "@/components/event-details/EventReferralCard";
import { ReferralBanner } from "@/components/event-details/ReferralBanner";
import { EventDetailsHeader } from "@/components/event-details/EventDetailsHeader";
import { EventPoster } from "@/components/event-details/EventPoster";
import { EventDescription } from "@/components/event-details/EventDescription";
import { VoucherAvailability } from "@/components/event-details/VoucherAvailability";
import { EventActions } from "@/components/event-details/EventActions";
import { LoyaltyCard } from "@/components/event-details/LoyaltyCard";
import { SalesSimulationWrapper } from "@/components/event-details/SalesSimulationWrapper";
import { Participant } from "@/components/checkout/ParticipantForm";
import { Event, Batch } from "@/types/event.types";
import { Card, CardContent } from "@/components/ui/card";
import { isBatchAvailable, sortBatchesByOrder } from "@/utils/eventStatus";
import { isCheckoutV2Enabled } from "@/utils/flags";
import { createMercadoPagoCheckout, redirectToMercadoPago } from "@/utils/mercadoPagoApi";
import { toast } from "sonner";
import { pageTexts } from "@/copy";
import { fetchEventByHandle } from "@/utils/eventFetch";

const EventDetails = () => {
  const { id } = useParams(); // agora aceita slug ou id
  const navigate = useNavigate();
  const { session } = useAuth();
  const { isAdmin } = useRole(session);

  const { data: event, isLoading: eventLoading, error: eventError } = useQuery({
    queryKey: ["event", id],
    queryFn: async () => {
      if (!id) throw new Error("Handle do evento não fornecido");

      const { data } = await fetchEventByHandle(id);
      if (data) return data as Event;

      // Fallback local: procurar por id ou slug
      const local = await localDB.events.select("*");
      const found = (local.data as any[]).find((e) => e.id === id || e.slug === id) || null;
      if (!found) throw new Error("Evento não encontrado");
      return found as Event;
    },
    enabled: !!id,
  });

  const { data: batches = [], isLoading: batchesLoading } = useQuery({
    queryKey: ["batches", id],
    queryFn: async () => {
      if (!id) return [] as Batch[];

      const eventId = (event as Event | undefined)?.id || id;

      const result = await createResilientQuery(
        async () => {
          if (isHttpEnabled()) {
            const list = await apiGetBatches(eventId as string);
            const filtered = (list || []).filter((b: any) => b.is_visible).sort((a:any,b:any)=>a.order_number-b.order_number);
            return { data: filtered as Batch[], error: null };
          } else {
            const { data, error } = await supabase
              .from("batches")
              .select("*")
              .eq("event_id", eventId)
              .eq("is_visible", true)
              .order("order_number");
            if (error) return { data: null, error };
            return { data: data as Batch[], error: null };
          }
        },
        async () => {
          const { data } = await localDB.batches.select("*");
          const filtered = (data as any[])
            .filter((b) => b.event_id === eventId && b.is_visible)
            .sort((a, b) => a.order_number - b.order_number);
          return { data: filtered as Batch[], error: null };
        },
        "batches"
      );

      const available = (result.data || []).filter(isBatchAvailable);
      return sortBatchesByOrder(available);
    },
    enabled: !!id,
  });

  const { data: profile } = useQuery({
    queryKey: ["profile", session?.user?.id],
    queryFn: async () => {
      if (!session?.user?.id) return null;

      if (isOffline()) {
        // Sem perfil quando offline (não bloqueia fluxo de compra via V2)
        return null;
      }

      const { data, error } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();

      if (error) return null;
      return data;
    },
    enabled: !!session?.user?.id,
  });

  const handleBack = () => {
    navigate('/eventos');
  };

  const handlePurchase = async (batchId: string, quantity: number, participants: Participant[]) => {
    if (!session) {
      navigate("/auth");
      return;
    }

  // Verificar se Checkout V2/Mercado Pago está habilitado
    if (isCheckoutV2Enabled()) {
      try {
  // Usar dados do perfil do usuário para o buyer
        if (!profile) {
          toast.error("Perfil não encontrado. Complete seu cadastro primeiro.");
          return;
        }

        toast.loading("Criando checkout no Mercado Pago...");

        const checkoutResponse = await createMercadoPagoCheckout(
          id!,
          batchId,
          quantity,
          {
            name: profile.name || session.user.email || "Usuário",
            email: profile.email || session.user.email || ""
          }
        );

        toast.dismiss();
        toast.success("Redirecionando para o Mercado Pago...");
        
        // Redirecionar para o Mercado Pago
        redirectToMercadoPago(checkoutResponse.init_point);
        
      } catch (error) {
        toast.dismiss();
        console.error("Error in Mercado Pago checkout:", error);
        toast.error(error instanceof Error ? error.message : "Erro ao processar pedido");
      }
      return;
    }

    // Fluxo original (Checkout V1) como fallback
    const searchParams = new URLSearchParams({
      batch: batchId,
      quantity: quantity.toString(),
    });

  // Adicionar dados dos participantes aos searchParams se necessário
    participants.forEach((participant, index) => {
      searchParams.append(`participant_${index}_name`, participant.name);
      if (participant.email) {
        searchParams.append(`participant_${index}_email`, participant.email);
      }
      if (participant.phone) {
        searchParams.append(`participant_${index}_phone`, participant.phone);
      }
    });

  navigate(`/checkout/${id}?${searchParams.toString()}`);
  };

  const handleShare = () => {
  const url = `${window.location.origin}/evento/${id}`;
    if (navigator.share) {
      navigator.share({
        title: event?.title,
        text: event?.description,
        url: url,
      });
    } else {
      navigator.clipboard.writeText(url);
  console.log('Link copiado para a área de transferência');
    }
  };

  const handleEdit = () => {
    navigate(`/eventos/${id}/editar`);
  };

  useEffect(() => {
    if (eventError) {
      console.error("Erro ao carregar evento:", eventError);
    }
  }, [eventError]);

  const isLoading = eventLoading || batchesLoading;

  if (isLoading) {
    return (
      <EventLayout onBack={handleBack}>
        <div className="max-w-6xl mx-auto space-y-8">
          <Skeleton className="h-12 w-3/4 mx-auto" />
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Skeleton className="h-[400px] w-full rounded-xl" />
            
            <div className="space-y-6">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </EventLayout>
    );
  }

  if (!event) {
    return (
      <EventLayout onBack={handleBack}>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Evento não encontrado
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-400">
            O evento que você está procurando não existe ou foi removido.
          </p>
        </div>
      </EventLayout>
    );
  }

  return (
    <EventLayout onBack={handleBack}>
      <SalesSimulationWrapper event={event}>
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Banner de referral se houver cÃ³digo na URL */}
          <ReferralBanner eventId={id!} />
          
          {/* Event Header */}
          <EventDetailsHeader event={event} />

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Event Poster */}
            <div>
              <EventPoster imageUrl={event.image} title={event.title} />
            </div>

            {/* Right Column - Voucher Information */}
            <div className="space-y-6">
              <VoucherAvailability 
                batches={batches}
                onPurchase={handlePurchase}
              />

              {/* Admin Actions */}
              {isAdmin && (
                <Card>
                  <CardContent className="p-6">
                    <EventActions
                      event={event}
                      isAdmin={isAdmin}
                      onPurchase={() => {}} // Admin nÃ£o compra pelo frontend pÃºblico
                      onShare={handleShare}
                      onEdit={handleEdit}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Loyalty Card */}
              {profile && <LoyaltyCard points={profile.loyalty_points} />}
            </div>
          </div>

          {/* Bottom Section - Event Details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <EventDescription event={event} />
            
            {/* Referral Card */}
            <div>
              {session && event && (
                <EventReferralCard 
                  eventId={event.id} 
                  eventTitle={event.title} 
                />
              )}
            </div>
          </div>
        </div>
      </SalesSimulationWrapper>
    </EventLayout>
  );
};

export default EventDetails;
