import { SupabaseClient } from "@supabase/supabase-js";

export async function dbHas(client: SupabaseClient, table: string): Promise<boolean> {
  try {
    await client.from(table).select('id', { count: 'exact', head: true });
    return true;
  } catch {
    return false;
  }
}
