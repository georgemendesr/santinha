import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

// Rota de compatibilidade para URLs antigas no formato /checkout?event=...&batch=...
// Redireciona para /checkout/:eventId preservando os demais parâmetros
export default function CheckoutLegacyRedirect() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const eventId = searchParams.get("event") || searchParams.get("eventId");
    if (!eventId) {
      // Sem eventId não conseguimos montar a rota nova
      navigate("/eventos", { replace: true });
      return;
    }

    // Preserva todos os params, exceto o 'event'/'eventId' legado
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("event");
    nextParams.delete("eventId");

    const suffix = nextParams.toString() ? `?${nextParams.toString()}` : "";
    navigate(`/checkout/${encodeURIComponent(eventId)}${suffix}`, { replace: true });
  }, [navigate, searchParams]);

  return null;
}
