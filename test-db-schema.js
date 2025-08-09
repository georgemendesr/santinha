// test-db-schema.js
// Verificar esquema do banco de dados

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://uyyvncbfqvhoevpgtugp.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV5eXZuY2JmcXZob2V2cGd0dWdwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzk4MzcwMjgsImV4cCI6MjA1NTQxMzAyOH0.mDNUOQq-ZRIoobY4XfLwXwNF8XoszbB9Ymj4cxHkWPk';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkSchema() {
  console.log('📊 VERIFICANDO ESQUEMA DO BANCO');
  console.log('==============================');
  
  // Lista de tabelas para testar
  const tables = [
    'events',
    'event_batches', 
    'tickets',
    'orders',
    'order_items',
    'users',
    'fidelity_points',
    'fidelity_rewards',
    'referrals',
    'vouchers'
  ];
  
  for (const table of tables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);
      
      if (error) {
        console.log(`❌ ${table}: ${error.message}`);
      } else {
        console.log(`✅ ${table}: Acessível (${data?.length || 0} registros)`);
      }
    } catch (e) {
      console.log(`❌ ${table}: ${e.message}`);
    }
  }
  
  console.log('\n==============================');
  console.log('🎯 VERIFICAÇÃO CONCLUÍDA');
}

checkSchema();
