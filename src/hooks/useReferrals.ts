
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./useAuth";
import { toast } from "sonner";
import { Referral, ReferralStats } from "@/types/referral.types";
import { localDB } from "@/lib/localDatabase";
import { isHttpEnabled } from "@/lib/runtimeFlags";

export function useReferrals() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  const { data: referrals, isLoading } = useQuery({
    queryKey: ["user-referrals", session?.user.id],
    queryFn: async (): Promise<Referral[]> => {
      if (!session?.user.id) return [];
      // Preferimos local por enquanto (sem endpoints HTTP prontos)
      const { data } = await localDB.referrals.select('*');
      return (data || [])
        .filter((r: any) => r.referrer_id === session.user.id)
        .sort((a: any, b: any) => b.created_at.localeCompare(a.created_at));
    },
    enabled: !!session?.user.id,
  });

  const { data: stats } = useQuery({
    queryKey: ["referral-stats", session?.user.id],
    queryFn: async (): Promise<ReferralStats> => {
      if (!session?.user.id) return {
        totalReferrals: 0,
        completedReferrals: 0,
        pendingReferrals: 0,
        totalPointsEarned: 0
      };
      const { data } = await localDB.referrals.select('*');
      const list = (data || []).filter((r: any) => r.referrer_id === session.user.id);
      const totalReferrals = list.length;
      const completedReferrals = list.filter((r: any) => (r.used_count || 0) > 0).length;
      const pendingReferrals = list.filter((r: any) => (r.used_count || 0) === 0).length;
      const totalPointsEarned = list.reduce((sum: number, r: any) => sum + (r.used_count || 0) * 100, 0);
      return { totalReferrals, completedReferrals, pendingReferrals, totalPointsEarned };
    },
    enabled: !!session?.user.id,
  });

  function generateCode(): string {
    const part = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `REF-${part}`;
  }

  const createReferralMutation = useMutation({
    mutationFn: async (eventId?: string): Promise<Referral> => {
      if (!session?.user.id) {
        throw new Error("Usuário não autenticado");
      }
      // Gera código único localmente
      const { data: existing } = await localDB.referrals.select('*');
      let code = generateCode();
      const existingCodes = new Set((existing || []).map((r: any) => r.code));
      while (existingCodes.has(code)) code = generateCode();
      const { data } = await localDB.referrals.insert({
        referrer_id: session.user.id,
        code,
        event_id: eventId || 'global',
        used_count: 0,
      });
      return data as Referral;
    },
    onSuccess: () => {
      toast.success("Código de indicação criado com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["user-referrals"] });
      queryClient.invalidateQueries({ queryKey: ["referral-stats"] });
    },
    onError: (error: any) => {
      console.error("Error creating referral:", error);
      toast.error("Erro ao criar código de indicação");
    },
  });

  const registerReferralUseMutation = useMutation({
    mutationFn: async ({ inviteCode }: { inviteCode: string }) => {
      if (!session?.user.id) {
        throw new Error("Usuário não autenticado");
      }
      const { data } = await localDB.referrals.select('*');
      const referral = (data || []).find((r: any) => r.code === inviteCode);
      if (!referral) throw new Error("Código de convite inválido");
      if (referral.referrer_id === session.user.id) throw new Error("Você não pode usar seu próprio código de convite");
      const updated = await localDB.referrals.update(referral.id, { used_count: (referral.used_count || 0) + 1 });
      return updated.data;
    },
    onSuccess: () => {
      toast.success("Indicação registrada com sucesso!");
    },
    onError: (error: any) => {
      console.error("Error registering referral:", error);
      toast.error(error.message || "Erro ao registrar indicação");
    },
  });

  return {
    referrals: referrals || [],
    stats,
    isLoading,
    createReferral: createReferralMutation.mutate,
    isCreatingReferral: createReferralMutation.isPending,
    registerReferralUse: registerReferralUseMutation.mutate,
    isRegisteringReferral: registerReferralUseMutation.isPending,
  };
}
