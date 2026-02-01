import { SupabaseClient } from "@supabase/supabase-js";

const MISSING_TABLE_CODES = new Set(["42P01", "PGRST302"]);

export async function dbHas(client: SupabaseClient, table: string): Promise<boolean> {
  const { error } = await client
    .from(table)
    .select("id", { head: true, count: "exact" });

  if (!error) {
    return true;
  }

  const code = (error as any)?.code as string | undefined;
  const message = (error as any)?.message as string | undefined;

  if (code && MISSING_TABLE_CODES.has(code)) {
    return false;
  }

  if (message?.toLowerCase().includes("does not exist")) {
    return false;
  }

  console.warn(`[dbHas] Ignorando erro ao verificar tabela ${table}:`, {
    code,
    message
  });

  return true;
}
