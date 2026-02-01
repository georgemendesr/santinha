import React, { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Database, CreditCard, XCircle, CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { isDevToolsEnabled } from "@/utils/flags";
import { createCheckout } from "@/utils/checkoutV2";
import { testDatabaseInfrastructure } from "@/utils/testDatabase";
import { isOffline, issueTicketsOffline } from "@/lib/localDatabase";

const DEV_TOOLS_HEADER = "X-Dev-Tools-Key";
const DEV_TOOLS_KEY = import.meta.env.VITE_DEV_TOOLS_KEY as string | undefined;

async function callDevOrderAction(action: "mark-paid" | "cancel-order", orderId: string) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };

  if (DEV_TOOLS_KEY) {
    headers[DEV_TOOLS_HEADER] = DEV_TOOLS_KEY;
  }

  const response = await fetch("/api/dev-orders", {
    method: "POST",
    headers,
    body: JSON.stringify({ action, order_id: orderId })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Erro ao executar ${action} (${response.status})`);
  }

  return data;
}

const DevTools = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);

  const [eventId, setEventId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [quantity, setQuantity] = useState(1);

  const [orderIdToPay, setOrderIdToPay] = useState("");
  const [orderIdToCancel, setOrderIdToCancel] = useState("");

  const showDevTools = isDevToolsEnabled();

  const runInfrastructureTest = async () => {
    setIsLoading(true);
    try {
      const results = await testDatabaseInfrastructure();
      setTestResults(results);

      if (results.tablesExist && results.rlsWorking) {
        toast.success("Infraestrutura OK");
      } else {
        toast.error("Problemas encontrados na infraestrutura");
      }
    } catch (error: any) {
      toast.error(`Erro no teste: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const createFakeOrder = async () => {
    if (!session?.user?.id) {
      toast.error("Faça login para usar as Dev Tools");
      return;
    }

    if (!eventId || !batchId) {
      toast.error("Informe event_id e batch_id");
      return;
    }

    if (quantity <= 0) {
      toast.error("Quantidade deve ser maior que zero");
      return;
    }

    setIsLoading(true);
    toast.loading("Criando pedido de teste...");

    try {
      const result = await createCheckout({
        eventId,
        batchId,
        quantity,
        session,
        mode: "dry-run"
      });

      toast.dismiss();

      if (!result.success || !result.orderId) {
        throw new Error(result.error || "Resposta inválida");
      }

      toast.success(`Pedido ${result.orderId.slice(0, 8)} criado (modo teste)`);
      setOrderIdToPay(result.orderId);
      setOrderIdToCancel(result.orderId);
    } catch (error: any) {
      toast.dismiss();
      toast.error(error.message || "Erro ao criar pedido fake");
    } finally {
      setIsLoading(false);
    }
  };

  const markAsPaid = async () => {
    if (!orderIdToPay) {
      toast.error("Informe o order_id");
      return;
    }

    setIsLoading(true);
    toast.loading("Marcando pedido como pago...");

    try {
      await callDevOrderAction("mark-paid", orderIdToPay);
      toast.dismiss();
      toast.success("Pedido marcado como pago e tickets gerados");
    } catch (error: any) {
      toast.dismiss();
      toast.error(error.message || "Erro ao marcar pedido");
    } finally {
      setIsLoading(false);
    }
  };

  const cancelOrder = async () => {
    if (!orderIdToCancel) {
      toast.error("Informe o order_id");
      return;
    }

    setIsLoading(true);
    toast.loading("Cancelando pedido...");

    try {
      await callDevOrderAction("cancel-order", orderIdToCancel);
      toast.dismiss();
      toast.success("Pedido cancelado e estoque restaurado");
    } catch (error: any) {
      toast.dismiss();
      toast.error(error.message || "Erro ao cancelar pedido");
    } finally {
      setIsLoading(false);
    }
  };

  if (!showDevTools) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-16 text-center">
          <XCircle className="mx-auto h-16 w-16 text-red-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Acesso Negado</h1>
          <p className="text-muted-foreground">
            Dev Tools disponíveis apenas em ambiente de desenvolvimento.
          </p>
          <Button onClick={() => navigate("/")} className="mt-4">
            Voltar ao início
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
          <div className="flex-1">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CheckCircle className="h-6 w-6" />
              Dev Tools
              <Badge variant="destructive">DESENVOLVIMENTO</Badge>
            </h1>
            <p className="text-muted-foreground">
              Utilitários rápidos para testar pedidos, pagamentos e infraestrutura.
            </p>
          </div>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Diagnóstico da Infraestrutura
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button onClick={runInfrastructureTest} disabled={isLoading}>
                Executar Diagnóstico
              </Button>
              {testResults && (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant={testResults.tablesExist ? "default" : "destructive"}>
                      Tabelas
                    </Badge>
                    <span>{testResults.tablesExist ? "orders/order_items encontrados" : "Tabelas não localizadas"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={testResults.rlsWorking ? "default" : "destructive"}>
                      RLS
                    </Badge>
                    <span>{testResults.rlsWorking ? "Políticas ativas" : "Falha ao verificar"}</span>
                  </div>
                  {testResults.errors?.length > 0 && (
                    <ul className="list-disc list-inside text-red-600">
                      {testResults.errors.map((error: string, index: number) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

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
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  />
                </div>
              </div>
              <Button onClick={createFakeOrder} disabled={isLoading} className="w-full">
                Criar Pedido Pending (modo teste)
              </Button>
            </CardContent>
          </Card>

          {isOffline() && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Gerar Vouchers Offline (sem Supabase)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Emite vouchers diretamente no banco local. Ideal para testes completos enquanto o Supabase está indisponível.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="eventIdOffline">Event ID</Label>
                    <Input
                      id="eventIdOffline"
                      value={eventId}
                      onChange={(e) => setEventId(e.target.value)}
                      placeholder="UUID do evento"
                    />
                  </div>
                  <div>
                    <Label htmlFor="batchIdOffline">Batch ID</Label>
                    <Input
                      id="batchIdOffline"
                      value={batchId}
                      onChange={(e) => setBatchId(e.target.value)}
                      placeholder="UUID do lote"
                    />
                  </div>
                  <div>
                    <Label htmlFor="quantityOffline">Quantidade</Label>
                    <Input
                      id="quantityOffline"
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                    />
                  </div>
                </div>
                <Button
                  disabled={isLoading || !session?.user?.id}
                  className="w-full"
                  onClick={async () => {
                    if (!session?.user?.id) {
                      toast.error("Faça login para emitir vouchers");
                      return;
                    }
                    if (quantity <= 0) {
                      toast.error("Quantidade deve ser maior que zero");
                      return;
                    }
                    setIsLoading(true);
                    toast.loading("Emitindo vouchers offline...");
                    try {
                      // Se não informado, escolhe automaticamente o primeiro evento/lote disponíveis
                      let chosenEventId = eventId;
                      let chosenBatchId = batchId;
                      if (!chosenEventId || !chosenBatchId) {
                        const { data: evts } = await (await import("@/lib/localDatabase")).localDB.events.select("*");
                        const eventList = (evts as any[]) || [];
                        if (!chosenEventId) chosenEventId = eventList[0]?.id;
                        if (!chosenEventId) throw new Error("Nenhum evento local disponível");
                        const { data: bts } = await (await import("@/lib/localDatabase")).localDB.batches.select("*");
                        const batchList = ((bts as any[]) || []).filter((b: any) => b.event_id === chosenEventId && b.available_tickets > 0);
                        if (!chosenBatchId) chosenBatchId = batchList[0]?.id;
                        if (!chosenBatchId) throw new Error("Nenhum lote disponível para este evento");
                      }
                      const { data, error } = await issueTicketsOffline({
                        userId: session.user.id,
                        eventId: chosenEventId,
                        batchId: chosenBatchId,
                        quantity,
                      });
                      toast.dismiss();
                      if (error) throw new Error(error);
                      toast.success(`${data?.tickets?.length || quantity} ${quantity > 1 ? "vouchers" : "voucher"} gerado(s) com sucesso`);
                      navigate("/meus-vouchers");
                    } catch (err: any) {
                      toast.dismiss();
                      toast.error(err.message || "Erro ao emitir vouchers offline");
                    } finally {
                      setIsLoading(false);
                    }
                  }}
                >
                  Gerar vouchers offline agora
                </Button>
              </CardContent>
            </Card>
          )}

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
              <Button onClick={markAsPaid} disabled={isLoading} className="w-full">
                Marcar como Pago
              </Button>
            </CardContent>
          </Card>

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
              <Button onClick={cancelOrder} disabled={isLoading} className="w-full" variant="destructive">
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
