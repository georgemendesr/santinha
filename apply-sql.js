import { supabase } from "./src/integrations/supabase/client.js";

// Script para aplicar o SQL completo via API
async function applySQL() {
  console.log('🚀 Aplicando SQL via API...\n');

  // 1. Criar tabela orders
  try {
    console.log('📋 Criando tabela orders...');
    
    // Como não podemos executar DDL via API client normal, vamos usar uma abordagem diferente
    // Primeiro vamos verificar se conseguimos usar RPC para executar SQL
    
    const createOrdersSQL = `
      CREATE TABLE IF NOT EXISTS public.orders (
        id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
        user_id UUID NOT NULL,
        event_id UUID NOT NULL REFERENCES public.events(id),
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'cancelled')),
        total_amount DECIMAL NOT NULL,
        payment_method TEXT,
        external_payment_id TEXT,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
      );
    `;

    // Tentar via função RPC se existir uma função para executar SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql: createOrdersSQL });
    
    if (error) {
      console.log('❌ Erro ao criar orders:', error.message);
    } else {
      console.log('✅ Tabela orders criada com sucesso');
    }
    
  } catch (err) {
    console.log('❌ Erro na criação da tabela orders:', err.message);
  }

  console.log('\n🏁 Processo concluído!');
  console.log('\n💡 ALTERNATIVA: Use o Supabase Dashboard');
  console.log('1. Acesse https://supabase.com');
  console.log('2. Entre no seu projeto');
  console.log('3. Vá em SQL Editor');
  console.log('4. Cole o conteúdo do arquivo sql_consolidado_supabase.sql');
  console.log('5. Clique em RUN');
}

applySQL().catch(console.error);
