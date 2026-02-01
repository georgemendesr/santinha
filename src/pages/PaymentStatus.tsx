
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Loader2, CheckCircle, XCircle, Clock, RefreshCw } from "lucide-react";
import { PixQRCode } from "@/components/payment/PixQRCode";
import { PaymentStatusInfo, getStatusInfo } from "@/components/payment/PaymentStatusInfo";
import { usePaymentPolling } from "@/hooks/usePaymentPolling";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { dbHas } from "@/utils/dbHas";
import { isDevToolsEnabled } from "@/utils/flags";
import { isOffline } from "@/lib/localDatabase";
import { isHttpEnabled } from "@/lib/runtimeFlags";
import { apiGetOrder } from "@/lib/apiClient";

const PaymentStatus = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const status = searchParams.get("status");
  const payment_id = searchParams.get("payment_id");
  const orderId = searchParams.get("order_id");
  const [reference] = useState(searchParams.get("external_reference"));
  const eventId = reference?.split("|")[0];
  const preferenceId = reference?.split("|")[1];
  const [isPolling, setIsPolling] = useState(false);
  const [isCompatMode, setIsCompatMode] = useState(false);
  const [rlsStatus, setRlsStatus] = useState<'checking' | 'ok' | 'pending'>('checking');

  // Buscar dados do pedido se order_id for fornecido
  const { data: order, refetch: refetchOrder } = useQuery({
    queryKey: ["order-status", orderId],
    queryFn: async () => {
      if (!orderId || !session?.user?.id) return null;

      // Verificar se tabela orders existe
      let hasOrders = false;
      if (isOffline()) {
        hasOrders = false;
      } else if (isHttpEnabled()) {
        // Com HTTP, buscamos o order direto
        try {
          const ord = await apiGetOrder(orderId);
          if (ord) hasOrders = true;
        } catch { }
      } else {
        hasOrders = await dbHas(supabase, 'orders');
      }

      if (!hasOrders) {
        console.info('[compat] orders ausente');
        setIsCompatMode(true);
        return null;
      }

      if (isHttpEnabled()) {
        try {
          const o = await apiGetOrder(orderId);
          return o || null;
        } catch (e) {
          console.error("Error fetching order via HTTP:", e);
          return null;
        }
      } else {
        const { data, error } = await (supabase as any)
          .from("orders")
          .select(`
            *,
            events(title, date, time, location),
            order_items(
              *,
              batches(title, price)
            )
          `)
          .eq("id", orderId)
          .eq("user_id", session.user.id)
          .single();

        if (error) {
          console.error("Error fetching order:", error);
          return null;
        }
        return data;
      }
    },
    enabled: !!orderId && !!session?.user?.id,
    refetchInterval: (data: any) => {
      return data?.status === "pending" ? 5000 : false;
    },
  });

  const { qrCode, qrCodeBase64 } = usePaymentPolling({
    preferenceId,
    payment_id,
    reference,
    status,
    navigate
  });

  // Verificar status do RLS
  useEffect(() => {
    const checkRLS = async () => {
      if (!session?.user?.id) return;

      try {
        const hasOrders = isOffline() ? false : await dbHas(supabase, 'orders');
        setRlsStatus(hasOrders ? 'ok' : 'pending');
      } catch (error) {
        setRlsStatus('pending');
      }
    };

    checkRLS();
  }, [session?.user?.id]);

  const handleRetryPayment = () => {
    setIsPolling(true);
    toast.loading("Verificando status do pagamento...");

    setTimeout(() => {
      refetchOrder();
      setIsPolling(false);
      toast.dismiss();
    }, 2000);
  };

  // Se temos um order_id, usar o novo sistema
  if (orderId && order) {
    const getOrderStatusInfo = (orderStatus: string) => {
      switch (orderStatus) {
        case "paid":
          return {
            icon: <CheckCircle className="w-12 h-12 text-green-500" />,
            title: "Pagamento Aprovado!",
            description: "Seu pagamento foi processado com sucesso.",
            badge: <Badge className="bg-green-100 text-green-800">Pago</Badge>,
            actions: (
              <Button onClick={() => navigate("/meus-vouchers")} className="w-full">
                Ver Meus Vouchers
              </Button>
            )
          };
        case "pending":
          return {
            icon: <Clock className="w-12 h-12 text-yellow-500" />,
            title: "Aguardando Confirmação",
            description: "Seu pagamento está sendo processado.",
            badge: <Badge className="bg-yellow-100 text-yellow-800">Pendente</Badge>,
            actions: (
              <div className="space-y-2">
                <Button
                  onClick={handleRetryPayment}
                  disabled={isPolling}
                  className="w-full"
                >
                  {isPolling ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Verificando...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Atualizar Status
                    </>
                  )}
                </Button>
              </div>
            )
          };
        default:
          return {
            icon: <XCircle className="w-12 h-12 text-red-500" />,
            title: "Pagamento Não Aprovado",
            description: "Houve um problema com seu pagamento.",
            badge: <Badge className="bg-red-100 text-red-800">Falhado</Badge>,
            actions: (
              <Button onClick={() => navigate(`/evento/${order.event_id}`)} className="w-full">
                Tentar Novamente
              </Button>
            )
          };
      }
    };

    const orderStatusInfo = getOrderStatusInfo(order.status);

    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
        <div className="container mx-auto px-4 py-16">
          <Button
            variant="ghost"
            className="mb-8"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>

          <div className="max-w-md mx-auto">
            <Card>
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  {orderStatusInfo.icon}
                </div>
                <div className="flex justify-center items-center gap-2 mb-2">
                  <h1 className="text-2xl font-bold">{orderStatusInfo.title}</h1>
                  {isCompatMode && isDevToolsEnabled() && (
                    <Badge variant="outline" className="text-orange-600 border-orange-300 text-xs">
                      Modo Compatibilidade
                    </Badge>
                  )}
                  {isDevToolsEnabled() && (
                    <Badge
                      variant="outline"
                      className={rlsStatus === 'ok' ? "text-green-600 border-green-300 text-xs" : "text-yellow-600 border-yellow-300 text-xs"}
                    >
                      {rlsStatus === 'checking' ? 'Verificando...' : rlsStatus === 'ok' ? 'RLS ok' : 'RLS pendente'}
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground">{orderStatusInfo.description}</p>
                <div className="flex justify-center mt-2">
                  {orderStatusInfo.badge}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="border rounded-lg p-4">
                  <h3 className="font-semibold mb-2">Detalhes do Pedido</h3>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Pedido:</span>
                      <span>#{order.id.slice(0, 8)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Evento:</span>
                      <span>{order.events?.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total:</span>
                      <span className="font-semibold">
                        R$ {Number(order.total_amount).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
                {orderStatusInfo.actions}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Redirecionar para home se não houver status
  if (!status || !payment_id) {
    navigate("/");
    return null;
  }

  const statusInfo = getStatusInfo({ status, eventId, navigate });

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
      <div className="container mx-auto px-4 py-16">
        <Button
          variant="ghost"
          className="mb-8"
          onClick={() => navigate("/")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar para Home
        </Button>

        <div className="max-w-md mx-auto">
          <Card>
            <CardHeader>
              <PaymentStatusInfo
                status={status}
                eventId={eventId}
                navigate={navigate}
              />
            </CardHeader>
            <CardContent className="space-y-6">
              {status === "pending" && qrCodeBase64 && qrCode && (
                <PixQRCode
                  qrCode={qrCode}
                  qrCodeBase64={qrCodeBase64}
                />
              )}

              {payment_id && (
                <p className="text-center text-sm text-muted-foreground">
                  ID do Pagamento: {payment_id}
                </p>
              )}

              <Button
                className="w-full"
                onClick={statusInfo.buttonAction}
              >
                {statusInfo.buttonText}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PaymentStatus;
