
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Event, Batch } from "@/types";
import { OrderSummary } from "./OrderSummary";
import { CustomerForm } from "./CustomerForm";
import { AsaasPixForm } from "./payment/AsaasPixForm";
import { Button } from "@/components/ui/button";
import { QrCode } from "lucide-react";

interface CheckoutContentProps {
  event: Event;
  batch: Batch;
  quantity: number;
  name: string;
  cpf: string;
  phone: string;
  email: string;
  isLoading: boolean;
  showPaymentForm: boolean;
  pixData?: { payload: string; image?: string; expiration?: string } | null;
  onNameChange: (value: string) => void;
  onCpfChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onSubmitProfile: (e: React.FormEvent) => void;
  onSubmitPayment: () => void;
  onRefreshStatus?: () => void;
}

export function CheckoutContent({
  event,
  batch,
  quantity,
  name,
  cpf,
  phone,
  email,
  isLoading,
  showPaymentForm,
  pixData,
  onNameChange,
  onCpfChange,
  onPhoneChange,
  onEmailChange,
  onSubmitProfile,
  onSubmitPayment,
  onRefreshStatus,
}: CheckoutContentProps) {

  return (
    <Card className="glass-card shadow-2xl">
      <CardHeader className="border-b border-border/50 pb-6">
        <CardTitle className="text-2xl md:text-3xl font-medium tracking-tight">
          Finalizar Compra - {event.title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-8 py-4">
          <OrderSummary
            event={event}
            batch={batch}
            quantity={quantity}
          />

          {!showPaymentForm ? (
            <CustomerForm
              name={name}
              cpf={cpf}
              phone={phone}
              email={email}
              isLoading={isLoading}
              onNameChange={onNameChange}
              onCpfChange={onCpfChange}
              onPhoneChange={onPhoneChange}
              onEmailChange={onEmailChange}
              onSubmit={onSubmitProfile}
            />
          ) : (
            <div className="pt-6 border-t border-border/50 space-y-6">
              {pixData ? (
                <AsaasPixForm
                  pixPayload={pixData.payload}
                  pixImageBase64={pixData.image}
                  expirationDate={pixData.expiration}
                  onRefreshStatus={onRefreshStatus}
                />
              ) : (
                <div className="flex flex-col items-center space-y-4">
                  <div className="bg-primary/10 p-4 rounded-full">
                    <QrCode className="w-12 h-12 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold">Pagamento via Pix</h3>
                  <p className="text-center text-muted-foreground max-w-md">
                    Clique abaixo para gerar o QR Code do Pix. O pagamento é processado instantaneamente via Asaas (Taxa Fixa).
                  </p>
                  <Button
                    size="lg"
                    className="w-full max-w-sm"
                    onClick={onSubmitPayment}
                    disabled={isLoading}
                  >
                    {isLoading ? "Gerando Pix..." : "Gerar Pix para Pagamento"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
