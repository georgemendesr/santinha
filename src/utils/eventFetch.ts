// Função simples para buscar evento por slug ou ID
// Com fallback para modo offline (dados locais)
import { localDB, isOffline } from "@/lib/localDatabase";
import { isHttpEnabled } from "@/lib/runtimeFlags";
import { apiGetEventByIdOrSlug } from "@/lib/apiClient";

const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);

export async function fetchEventByHandle(handle: string) {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  // Consulta local (offline)
  const localLookup = async () => {
    const { data } = await localDB.events.select("*");
    const event = (data as any[]).find((e) => e.id === handle || e.slug === handle) || null;
    return { data: event, error: null };
  };

  // Se está offline, usa local imediatamente
  if (isOffline()) {
    console.log("[fetchEventByHandle] Usando dados locais (offline)");
    return await localLookup();
  }

  // Se HTTP está habilitado, consulta API própria
  if (isHttpEnabled()) {
    try {
      const data = await apiGetEventByIdOrSlug(handle);
      return { data, error: null };
    } catch (e) {
      console.warn("[fetchEventByHandle] Erro na API HTTP, fallback local:", e);
      return await localLookup();
    }
  }

  try {
  const column = isUuid(handle) ? "id" : "slug";
    const query = `${url}/rest/v1/events?${column}=eq.${handle}&status=in.(published,active)&select=*`;

    const response = await fetch(query, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      // Fallback local em caso de erro HTTP
      console.warn("[fetchEventByHandle] Erro HTTP, fallback para local:", response.status);
      return await localLookup();
    }

    const data = await response.json();
    const first = data[0] || null;
    return { data: first, error: null };
  } catch (error) {
    console.error("Erro ao buscar evento (rede):", error);
    // Fallback local em caso de exceção de rede
    return await localLookup();
  }
}
