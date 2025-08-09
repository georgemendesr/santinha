import React, { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Database, CreditCard, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { isDevToolsEnabled } from "@/utils/flags";
import { Order, OrderWithItems, OrderStatus } from "@/types/orders";
import { dbHas } from "@/utils/dbHas";

const DevTools = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  // States for creating fake order
  const [eventId, setEventId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [quantity, setQuantity] = useState(1);

  // States for marking as paid
  const [orderIdToPay, setOrderIdToPay] = useState("");

  // States for canceling/expiring
  const [orderIdToCancel, setOrderIdToCancel] = useState("");

  const createFakeOrder = async () => {
    if (!eventId || !batchId || !session?.user?.id) {
      toast.error("Preencha todos os campos");
      return;
    }

    setIsLoading(true);
    try {
      // Buscar dados do evento e lote
      const { data: event, error: eventError } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .single();

      if (eventError || !event) {
        throw new Error("Evento não encontrado");
      }

      const { data: batch, error: batchError } = await supabase
        .from("batches")
        .select("*")
        .eq("id", batchId)
        .single();

      if (batchError || !batch) {
        throw new Error("Lote não encontrado");
      }

      const totalAmount = batch.price * quantity;

      // Verificar se tabela orders existe antes de usar
      const hasOrders = await dbHas(supabase, 'orders');
      
      if (!hasOrders) {
        // Fallback para payment_preferences se orders não existir
        const { data: order, error: orderError } = await supabase
          .from("payment_preferences")
          .insert({
            init_point: `fake_order_${Date.now()}`,
            external_id: `fake_${Date.now()}`,
            event_id: eventId,
            user_id: session.user.id,
            ticket_quantity: quantity,
            total_amount: totalAmount,
            status: "pending" as const,
            created_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (orderError) {
          throw new Error("Erro ao criar order fallback: " + orderError.message);
        }

        toast.success(`Pedido fake criado (fallback)! ID: ${order.id}`);
      } else {
        // Usar tabela orders se disponível
        const orderData = {
          user_id: session.user.id,
          event_id: eventId,
          status: "pending" as OrderStatus,
          total_amount: totalAmount,
          currency: "BRL",
          payment_method: "fake",
          created_at: new Date().toISOString(),
        };

        const { data: order, error: orderError } = await (supabase as any)
          .from("orders")
          .insert(orderData)
          .select()
          .single();

        if (orderError) {
          throw new Error("Erro ao criar order: " + orderError.message);
        }

        // Criar order_items
        const { error: itemError } = await (supabase as any)
          .from("order_items")
          .insert({
            order_id: order.id,
            batch_id: batchId,
            quantity: quantity,
            unit_price: batch.price,
            total_price: batch.price * quantity,
          });

        if (itemError) {
          throw new Error("Erro ao criar order_items: " + itemError.message);
        }

        toast.success(`Pedido fake criado! ID: ${order.id}`);
      }
      
      setEventId("");
      setBatchId("");
      setQuantity(1);

    } catch (error: any) {
      console.error("Error creating fake order:", error);
      toast.error(error.message || "Erro ao criar pedido fake");
    } finally {
      setIsLoading(false);
    }
  };

  const markAsPaid = async () => {
    if (!orderIdToPay || !session?.user?.id) {
      toast.error("Preencha o ID do pedido");
      return;
    }

    setIsLoading(true);
    try {
      // Buscar o pedido
      const { data: order, error: orderError } = await (supabase as any)
        .from("orders")
        .select(`
          *,
          order_items(*)
        `)
        .eq("id", orderIdToPay)
        .eq("user_id", session.user.id)
        .single();

      if (orderError || !order) {
        throw new Error("Pedido não encontrado");
      }

      if (order.status === "paid") {
        console.info('[idem] ignorado: já processado - pedido já está pago');
        toast.info("Pedido já está pago - operação ignorada");
        return;
      }

      // Atualizar status para paid
      const { error: updateError } = await (supabase as any)
        .from("orders")
        .update({ 
          status: "paid",
          paid_at: new Date().toISOString(),
        })
        .eq("id", orderIdToPay);

      if (updateError) {
        throw new Error("Erro ao atualizar pedido: " + updateError.message);
      }

      // Gerar tickets (idempotente - não duplicar)
      for (const item of order.order_items) {
        // Verificar se já existem tickets para este item
        const { data: existingTickets } = await supabase
          .from("tickets")
          .select("id")
          .eq("order_id", orderIdToPay)
          .eq("batch_id", item.batch_id);

        if (existingTickets && existingTickets.length >= item.quantity) {
          console.info('[idem] ignorado: já processado - tickets já existem para este item');
          continue; // Já tem tickets suficientes
        }

        const ticketsToCreate = item.quantity - (existingTickets?.length || 0);

        for (let i = 0; i < ticketsToCreate; i++) {
          const qrCode = `${orderIdToPay}-${item.batch_id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          
          const { error: ticketError } = await supabase
            .from("tickets")
            .insert({
              user_id: session.user.id,
              event_id: order.event_id,
              batch_id: item.batch_id,
              order_id: orderIdToPay,
              qr_code: qrCode,
              used: false,
              purchase_date: new Date().toISOString(),
            });

          if (ticketError) {
            console.error("Error creating ticket:", ticketError);
          }
        }
      }

      toast.success("Pedido marcado como pago e tickets gerados!");
      setOrderIdToPay("");

    } catch (error: any) {
      console.error("Error marking as paid:", error);
      toast.error(error.message || "Erro ao marcar como pago");
    } finally {
      setIsLoading(false);
    }
  };

  const cancelOrder = async () => {
    if (!orderIdToCancel || !session?.user?.id) {
      toast.error("Preencha o ID do pedido");
      return;
    }

    setIsLoading(true);
    try {
      // Buscar o pedido
      const { data: order, error: orderError } = await (supabase as any)
        .from("orders")
        .select(`
          *,
          order_items(*)
        `)
        .eq("id", orderIdToCancel)
        .eq("user_id", session.user.id)
        .single();

      if (orderError || !order) {
        throw new Error("Pedido não encontrado");
      }

      // Restaurar estoque dos lotes
      for (const item of order.order_items) {
        // Buscar o estoque atual
        const { data: currentBatch } = await supabase
          .from("batches")
          .select("available_tickets")
          .eq("id", item.batch_id)
          .single();

        if (currentBatch) {
          const { error: batchError } = await supabase
            .from("batches")
            .update({
              available_tickets: currentBatch.available_tickets + item.quantity
            })
            .eq("id", item.batch_id);

          if (batchError) {
            console.error("Error restoring batch stock:", batchError);
          }
        }
      }

      // Atualizar status para cancelled
      const { error: updateError } = await (supabase as any)
        .from("orders")
        .update({ 
          status: "cancelled",
          cancelled_at: new Date().toISOString(),
        })
        .eq("id", orderIdToCancel);

      if (updateError) {
        throw new Error("Erro ao cancelar pedido: " + updateError.message);
      }

      toast.success("Pedido cancelado e estoque restaurado!");
      setOrderIdToCancel("");

    } catch (error: any) {
      console.error("Error canceling order:", error);
      toast.error(error.message || "Erro ao cancelar pedido");
    } finally {
      setIsLoading(false);
    }
  };

  // Verificar se deve mostrar a página (DEV ou flag)
  const showDevTools = isDevToolsEnabled();

  if (!showDevTools) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-16 text-center">
          <XCircle className="mx-auto h-16 w-16 text-red-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Acesso Negado</h1>
          <p className="text-muted-foreground">
            Dev Tools só estão disponíveis em ambiente de desenvolvimento
          </p>
          <Button onClick={() => navigate("/")} className="mt-4">
            Voltar ao Início
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="flex items-center gap-4 mb-6">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Database className="h-6 w-6" />
              Dev Tools
              <Badge variant="destructive">DESENVOLVIMENTO</Badge>
            </h1>
            <p className="text-muted-foreground">
              Ferramentas para simular pagamentos e testar fluxos
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-1">
          {/* Criar Pedido Fake */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Criar Pedido Fake
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="eventId">Event ID</Label>
                  <Input
                    id="eventId"
                    value={eventId}
                    onChange={(e) => setEventId(e.target.value)}
                    placeholder="UUID do evento"
                  />
                </div>
                <div>
                  <Label htmlFor="batchId">Batch ID</Label>
                  <Input
                    id="batchId"
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                    placeholder="UUID do lote"
                  />
                </div>
                <div>
                  <Label htmlFor="quantity">Quantidade</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                  />
                </div>
              </div>
              <Button 
                onClick={createFakeOrder} 
                disabled={isLoading}
                className="w-full"
              >
                Criar Pedido Pending
              </Button>
            </CardContent>
          </Card>

          {/* Marcar como Pago */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Marcar como Pago + Gerar Tickets
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="orderIdToPay">Order ID</Label>
                <Input
                  id="orderIdToPay"
                  value={orderIdToPay}
                  onChange={(e) => setOrderIdToPay(e.target.value)}
                  placeholder="UUID do pedido"
                />
              </div>
              <Button 
                onClick={markAsPaid} 
                disabled={isLoading}
                className="w-full"
                variant="default"
              >
                Marcar como Pago
              </Button>
            </CardContent>
          </Card>

          {/* Cancelar/Expirar */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <XCircle className="h-5 w-5" />
                Cancelar/Expirar Pedido
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="orderIdToCancel">Order ID</Label>
                <Input
                  id="orderIdToCancel"
                  value={orderIdToCancel}
                  onChange={(e) => setOrderIdToCancel(e.target.value)}
                  placeholder="UUID do pedido"
                />
              </div>
              <Button 
                onClick={cancelOrder} 
                disabled={isLoading}
                className="w-full"
                variant="destructive"
              >
                Cancelar e Restaurar Estoque
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default DevTools;
