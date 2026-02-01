import { supabase } from "../integrations/supabase/client";
import { dbHas } from "../utils/dbHas";

// Função para testar a infraestrutura do banco
export async function testDatabaseInfrastructure() {
  const results = {
    tablesExist: false,
    rlsWorking: false,
    ticketsHasOrderId: false,
    canAccessWithAuth: false,
    errors: [] as string[]
  };

  try {
    // 1. Verificar se tabela orders existe
    const hasOrders = await dbHas(supabase, 'orders');
    const hasOrderItems = await dbHas(supabase, 'order_items');
    results.tablesExist = hasOrders && hasOrderItems;

    if (!hasOrders) {
      results.errors.push("Tabela 'orders' não encontrada");
    }
    if (!hasOrderItems) {
      results.errors.push("Tabela 'order_items' não encontrada");
    }

    // 2. Verificar se RLS está funcionando 
    if (hasOrders) {
      try {
        // Usar cast para any para bypass de tipos temporário
        const { error } = await (supabase as any).from('orders').select('id').limit(1);
        results.rlsWorking = !error;
        if (error) {
          results.errors.push(`RLS test failed: ${error.message}`);
        }
      } catch (error: any) {
        results.errors.push(`RLS test failed: ${error.message}`);
      }
    }

    // 3. Verificar se tickets tem order_id
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select('id, order_id')
        .limit(1);
      
      if (!error) {
        results.ticketsHasOrderId = true;
      } else {
        results.errors.push(`Tickets order_id check failed: ${error.message}`);
      }
    } catch (error: any) {
      results.errors.push(`Tickets structure check failed: ${error.message}`);
    }

    // 4. Verificar autenticação
    const { data: { user } } = await supabase.auth.getUser();
    results.canAccessWithAuth = !!user;

  } catch (error: any) {
    results.errors.push(`General error: ${error.message}`);
  }

  return results;
}

// Para usar no Dev Tools ou console
if (typeof window !== 'undefined') {
  (window as any).testDB = testDatabaseInfrastructure;
}
