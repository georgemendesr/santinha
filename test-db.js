#!/usr/bin/env node

// Script para testar a infraestrutura do Supabase
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://uyyvncbfqvhoevpgtugp.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV5eXZuY2JmcXZob2V2cGd0dWdwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzk4MzcwMjgsImV4cCI6MjA1NTQxMzAyOH0.mDNUOQq-ZRIoobY4XfLwXwNF8XoszbB9Ymj4cxHkWPk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testDatabase() {
  console.log('🔍 Testando infraestrutura do banco...\n');

  // 1. Testar tabela orders
  try {
    const { data, error } = await supabase.from('orders').select('id').limit(1);
    if (error) {
      console.log('❌ Tabela orders:', error.message);
    } else {
      console.log('✅ Tabela orders: acessível');
    }
  } catch (err) {
    console.log('❌ Tabela orders: erro na conexão');
  }

  // 2. Testar tabela order_items  
  try {
    const { data, error } = await supabase.from('order_items').select('id').limit(1);
    if (error) {
      console.log('❌ Tabela order_items:', error.message);
    } else {
      console.log('✅ Tabela order_items: acessível');
    }
  } catch (err) {
    console.log('❌ Tabela order_items: erro na conexão');
  }

  // 3. Testar coluna tickets.order_id
  try {
    const { data, error } = await supabase.from('tickets').select('id, order_id').limit(1);
    if (error) {
      console.log('❌ tickets.order_id:', error.message);
    } else {
      console.log('✅ tickets.order_id: existe');
    }
  } catch (err) {
    console.log('❌ tickets.order_id: erro na verificação');
  }

  // 4. Testar função RPC
  try {
    const { data, error } = await supabase.rpc('current_user_has_role', { required_role: 'admin' });
    if (error) {
      console.log('❌ Função current_user_has_role:', error.message);
    } else {
      console.log('✅ Função current_user_has_role: existe');
    }
  } catch (err) {
    console.log('❌ Função current_user_has_role: erro na verificação');
  }

  console.log('\n🏁 Teste concluído!');
}

testDatabase().catch(console.error);
