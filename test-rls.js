// test-rls.js
// Teste das políticas RLS do Supabase

import { createClient } from '@supabase/supabase-js';

console.log('🔒 TESTANDO POLÍTICAS RLS');
console.log('========================');

// Configurar cliente Supabase com chave pública (simulando usuário)
const supabaseUrl = 'https://uyyvncbfqvhoevpgtugp.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV5eXZuY2JmcXZob2V2cGd0dWdwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzk4MzcwMjgsImV4cCI6MjA1NTQxMzAyOH0.mDNUOQq-ZRIoobY4XfLwXwNF8XoszbB9Ymj4cxHkWPk';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testRLS() {
  try {
    console.log('✅ Teste 1: Conexão com Supabase');
    
    // Teste de acesso sem autenticação (deve falhar ou retornar vazio)
    console.log('\n🔒 Teste 2: Acesso não autenticado');
    const { data: events, error: eventsError } = await supabase
      .from('events')
      .select('*')
      .limit(1);
    
    if (eventsError) {
      console.log('  ❌ Erro esperado (RLS funcionando):', eventsError.message);
    } else {
      console.log('  ⚠️ Dados retornados sem autenticação:', events?.length || 0, 'registros');
    }
    
    // Teste de acesso a tabela de usuários
    console.log('\n🔒 Teste 3: Acesso à tabela users');
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('*')
      .limit(1);
    
    if (usersError) {
      console.log('  ❌ Erro esperado (RLS funcionando):', usersError.message);
    } else {
      console.log('  ⚠️ Dados retornados sem autenticação:', users?.length || 0, 'registros');
    }
    
    // Teste de acesso a orders
    console.log('\n🔒 Teste 4: Acesso à tabela orders');
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('*')
      .limit(1);
    
    if (ordersError) {
      console.log('  ❌ Erro esperado (RLS funcionando):', ordersError.message);
    } else {
      console.log('  ⚠️ Dados retornados sem autenticação:', orders?.length || 0, 'registros');
    }
    
    console.log('\n========================');
    console.log('🎯 TESTE RLS CONCLUÍDO');
    
  } catch (error) {
    console.error('❌ Erro no teste:', error.message);
  }
}

testRLS();
