
import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import { isOffline } from "@/lib/localDatabase";

// Utilitário para construir uma sessão mock compatível com Supabase
function buildMockSession(id: string, email: string): Session {
  const nowSec = Math.floor(Date.now() / 1000);
  return {
    access_token: "dev-access-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: nowSec + 3600,
    refresh_token: "dev-refresh-token",
    provider_token: null,
    provider_refresh_token: null,
    user: {
      id,
      app_metadata: {},
      user_metadata: {},
      aud: "authenticated",
      created_at: new Date().toISOString(),
      email,
      phone: "",
      role: "authenticated",
      confirmed_at: new Date().toISOString(),
      email_confirmed_at: new Date().toISOString(),
      phone_confirmed_at: null,
      last_sign_in_at: new Date().toISOString(),
      identities: [],
      factors: null
    } as any,
  } as any;
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Quando offline, usar sessão mock do localStorage, se existir
    if (isOffline()) {
      const devUserRaw = localStorage.getItem("dev_user");
      if (devUserRaw) {
        try {
          const devUser = JSON.parse(devUserRaw);
          setSession(buildMockSession(devUser.id, devUser.email));
        } catch {}
      }
      setLoading(false);
      return;
    }

    // Obter a sessão atual (online)
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Configurar listener para mudanças na autenticação
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isOffline()) return; // ignora quando offline
      console.log("Auth state changed:", { event: _event, hasSession: !!session });
      setSession(session);
      setLoading(false);
    });

    // Cleanup: remover listener quando o componente for desmontado
    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      if (isOffline()) {
        localStorage.removeItem("dev_user");
        localStorage.removeItem("dev_role");
        setSession(null);
        return;
      }
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  // Login de desenvolvimento (offline)
  const devSignIn = (role: "admin" | "user") => {
    const user = role === "admin"
      ? { id: "dev-admin", email: "admin@local" }
      : { id: "dev-user", email: "user@local" };
    localStorage.setItem("dev_user", JSON.stringify(user));
    localStorage.setItem("dev_role", role);
    setSession(buildMockSession(user.id, user.email));
  };

  return {
    session,
    loading,
    signOut,
    devSignIn
  };
}
