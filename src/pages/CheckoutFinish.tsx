
import { useSearchParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useCheckoutQueries } from "@/hooks/useCheckoutQueries";
import { CheckoutLayout } from "@/components/checkout/CheckoutLayout";
import { CheckoutContent } from "@/components/checkout/CheckoutContent";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Wifi } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const CheckoutFinish = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session } = useAuth();
  const eventId = searchParams.get("event");
  const batchId = searchParams.get("batch");
  const quantity = Number(searchParams.get("quantity")) || 1;

  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [pixData, setPixData] = useState<{ payload: string; image?: string; expiration?: string } | null>(null);

  const { event, batch, isLoading: isLoadingData, error } = useCheckoutQueries(eventId, batchId);

  // Retry logic for failed requests
  useEffect(() => {
    if (error) {
      const retryTimer = setTimeout(() => {
        window.location.reload();
      }, 5000);

      return () => clearTimeout(retryTimer);
    }
  }, [error]);

  // Load user profile data if logged in
  useEffect(() => {
    const loadUserProfile = async () => {
      if (!session?.user?.id) return;

      try {
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();

        if (profile) {
          setName(profile.name || "");
          setEmail(profile.email || session.user.email || "");
          setCpf(profile.cpf || "");
          setPhone(profile.phone || "");
        }
      } catch (error) {
        console.error("Error loading profile:", error);
      }
    };

    loadUserProfile();
  }, [session]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Por favor, preencha seu nome completo");
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      toast.error("Por favor, preencha um email válido");
      return;
    }
    if (!cpf.trim()) {
      toast.error("Por favor, preencha seu CPF");
      return;
    }
    if (!phone.trim()) {
      toast.error("Por favor, preencha seu telefone");
      return;
    }

    setIsLoading(true);

    try {
      // Update or create user profile
      if (session?.user?.id) {
        const { error: profileError } = await supabase
          .from("user_profiles")
          .upsert({
            id: session.user.id,
            name: name.trim(),
            email: email.trim(),
            cpf: cpf.trim(),
            phone: phone.trim(),
          });

        if (profileError) throw profileError;
      }

      setShowPaymentForm(true);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Erro ao salvar perfil. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePaymentSubmit = async () => {
    if (!session) {
      toast.error("Faça login para continuar", { action: { label: "Login", onClick: () => navigate("/auth") } });
      navigate("/auth", { state: { redirect: window.location.pathname + window.location.search } });
      return;
    }

    if (!event || !batch) return;

    setIsLoading(true);

    try {
      // Call our own Node.js API (running in Contabo/Docker)
      const res = await fetch('/api/create-pix-charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          batchId: batch.id,
          quantity,
          userId: session.user.id,
          customer: { name, email, cpf, phone }
        })
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Erro ao criar cobrança');

      if (data.pix) {
        setPixData({
          payload: data.pix.payload,
          image: data.pix.encodedImage,
          expiration: data.pix.expirationDate
        });
        toast.success("QR Code gerado com sucesso!");
      } else {
        throw new Error("Dados do Pix não retornados");
      }

    } catch (error: any) {
      console.error("Error creating payment:", error);
      toast.error(error.message || "Erro ao gerar Pix. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshStatus = async () => {
    // Poll status...
    toast.info("Verificando pagamento...");
    try {
      // TODO: Implement polling endpoint
      // const res = await fetch(`/api/orders/${orderId}/status`);
      // const data = await res.json();
      // if (data.status === 'paid') navigate('/payment-success');
      toast.dismiss();
      toast.info("Ainda aguardando confirmação do banco...");
    } catch (e) {
      console.error(e);
    }
  }

  if (isLoadingData) {
    return (
      <CheckoutLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-3/4" />
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </CheckoutLayout>
    );
  }

  if (error) {
    return (
      <CheckoutLayout>
        <Alert variant="destructive">
          <Wifi className="h-4 w-4" />
          <AlertDescription className="space-y-2">
            <p>Erro ao carregar informações do checkout. Verifique sua conexão.</p>
            <p className="text-xs">A página será recarregada automaticamente em 5 segundos...</p>
          </AlertDescription>
        </Alert>
      </CheckoutLayout>
    );
  }

  if (!event || !batch) {
    return (
      <CheckoutLayout onBackClick={() => navigate("/")}>
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Informações do evento ou lote não encontradas. Verifique o link e tente novamente.
          </AlertDescription>
        </Alert>
      </CheckoutLayout>
    );
  }

  return (
    <CheckoutLayout>
      <CheckoutContent
        event={event}
        batch={batch}
        quantity={quantity}
        name={name}
        cpf={cpf}
        phone={phone}
        email={email}
        isLoading={isLoading}
        showPaymentForm={showPaymentForm}
        pixData={pixData}
        onNameChange={setName}
        onCpfChange={setCpf}
        onPhoneChange={setPhone}
        onEmailChange={setEmail}
        onSubmitProfile={handleProfileSubmit}
        onSubmitPayment={handlePaymentSubmit}
        onRefreshStatus={handleRefreshStatus}
      />
    </CheckoutLayout>
  );
};

export default CheckoutFinish;
