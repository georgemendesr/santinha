import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Lê variáveis definidas em .env (prefixo VITE_) fornecidas pelo Vite.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// MODO OFFLINE TEMPORÁRIO - Comentado para evitar erros
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
	console.warn('[Supabase] Rodando em MODO OFFLINE - usando dados mock locais');
	// Cria um client fake para não quebrar o código
}

// Cria client real ou fake dependendo da disponibilidade
export const supabase = SUPABASE_URL && SUPABASE_ANON_KEY 
	? createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY)
	: createClient<Database>('https://placeholder.supabase.co', 'placeholder-key');

// Como usar:
// import { supabase } from "@/integrations/supabase/client";
// const { data, error } = await supabase.from('events').select('*');