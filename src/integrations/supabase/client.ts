import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Lê variáveis definidas em .env (prefixo VITE_) fornecidas pelo Vite.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
	// Mensagem clara para quem rodar local sem configurar .env
	console.error('[Supabase] Variáveis de ambiente ausentes. Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env');
	throw new Error('Supabase não configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY');
}

// Exporte o client para uso em toda a aplicação
export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY);

// Como usar:
// import { supabase } from "@/integrations/supabase/client";
// const { data, error } = await supabase.from('events').select('*');