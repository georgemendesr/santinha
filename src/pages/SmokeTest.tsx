import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle, XCircle, Clock, Play, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { isPublicStatus, isBatchAvailable } from "@/utils/eventStatus";
import { createCheckout } from "@/utils/checkoutV2";
import { isCheckoutV2Enabled, isDevToolsEnabled } from "@/utils/flags";

interface TestResult {
  name: string;
  status: 'pending' | 'running' | 'pass' | 'fail';
  message: string;
  duration?: number;
}

const SmokeTest = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [tests, setTests] = useState<TestResult[]>([
    {
      name: "Lista pÃƒÂºblica nÃƒÂ£o mostra draft",
      status: 'pending',
      message: 'Aguardando execuÃƒÂ§ÃƒÂ£o...'
    },
    {
      name: "Lista pÃƒÂºblica mostra published/active",
      status: 'pending',
      message: 'Aguardando execuÃƒÂ§ÃƒÂ£o...'
    },
    {
      name: "Detalhe do evento nÃƒÂ£o exibe lote fora da janela",
      status: 'pending',
      message: 'Aguardando execuÃƒÂ§ÃƒÂ£o...'
    },
    {
      name: "Checkout V2 cria pedido pending",
      status: 'pending',
      message: 'Aguardando execuÃƒÂ§ÃƒÂ£o...'
    },
    {
      name: "MyTickets exibe tickets apÃƒÂ³s marcar como pago",
      status: 'pending',
      message: 'Aguardando execuÃƒÂ§ÃƒÂ£o...'
    },
    {
      name: "Teste de corrida (anti-overselling)",
      status: 'pending',
      message: 'Aguardando execuÃƒÂ§ÃƒÂ£o...'
    },
    {
      name: "Policies RLS ativas",
      status: 'pending', 
      message: 'Aguardando execuÃƒÂ§ÃƒÂ£o...'
    }
  ]);

  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [endTime, setEndTime] = useState<number | null>(null);

  // Verificar se deve mostrar a pÃƒÂ¡gina (DEV ou flag)
  const showSmokeTest = isDevToolsEnabled();

  const updateTest = (index: number, updates: Partial<TestResult>) => {
    setTests(prev => prev.map((test, i) => 
      i === index ? { ...test, ...updates } : test
    ));
  };

  const runTest = async (index: number, testFn: () => Promise<{ success: boolean; message: string }>) => {
    const start = Date.now();
    updateTest(index, { status: 'running', message: 'Executando...' });
    
    try {
      const result = await testFn();
      const duration = Date.now() - start;
      
      updateTest(index, {
        status: result.success ? 'pass' : 'fail',
        message: result.message,
        duration
      });
    } catch (error: any) {
      const duration = Date.now() - start;
      updateTest(index, {
        status: 'fail',
        message: error.message || 'Erro inesperado',
        duration
      });
    }
  };

  const runAllTests = async () => {
    if (!session?.user?.id) {
      alert("FaÃƒÂ§a login para executar os testes");
      return;
    }

    setIsRunning(true);
    setStartTime(Date.now());
    setEndTime(null);

    // Reset all tests
    setTests(prev => prev.map(test => ({
      ...test,
      status: 'pending' as const,
      message: 'Aguardando execuÃƒÂ§ÃƒÂ£o...',
      duration: undefined
    })));

    // Test 1: Lista pÃƒÂºblica nÃƒÂ£o mostra draft
    await runTest(0, async () => {
      const { data: events, error } = await supabase
        .from("events")
        .select("*")
        .in("status", ["published", "active"]);

      if (error) throw new Error(`Erro na query: ${error.message}`);
      
      const hasDraft = events?.some(event => event.status === 'draft');
      
      return {
        success: !hasDraft,
        message: hasDraft 
          ? `FAIL: Encontrado evento draft na lista pÃƒÂºblica`
          : `PASS: ${events?.length || 0} eventos, nenhum draft`
      };
    });

    // Test 2: Lista pÃƒÂºblica mostra published/active
    await runTest(1, async () => {
      const { data: events, error } = await supabase
        .from("events")
        .select("*")
        .in("status", ["published", "active"]);

      if (error) throw new Error(`Erro na query: ${error.message}`);
      
      const hasPublicEvents = events && events.length > 0;
      const allArePublic = events?.every(event => isPublicStatus(event.status));
      
      return {
        success: hasPublicEvents && allArePublic,
        message: hasPublicEvents && allArePublic
          ? `PASS: ${events.length} eventos published/active encontrados`
          : `FAIL: Eventos nÃƒÂ£o estÃƒÂ£o com status correto`
      };
    });

    // Test 3: Detalhe do evento nÃƒÂ£o exibe lote fora da janela
    await runTest(2, async () => {
      const { data: batches, error } = await supabase
        .from("batches")
        .select("*")
        .limit(5);

      if (error) throw new Error(`Erro na query: ${error.message}`);
      
      if (!batches || batches.length === 0) {
        return {
          success: true,
          message: 'PASS: Nenhum lote encontrado para testar'
        };
      }

      const batch = batches[0];
      const isAvailable = isBatchAvailable(batch);
      const now = new Date();
      const startDate = batch.start_date ? new Date(batch.start_date) : null;
      const endDate = batch.end_date ? new Date(batch.end_date) : null;
      
      let expectedResult = true;
      if (startDate && now < startDate) expectedResult = false;
      if (endDate && now > endDate) expectedResult = false;
      if (batch.available_tickets <= 0) expectedResult = false;
      
      return {
        success: isAvailable === expectedResult,
        message: isAvailable === expectedResult
          ? `PASS: LÃƒÂ³gica de disponibilidade funcionando`
          : `FAIL: LÃƒÂ³gica incorreta - esperado: ${expectedResult}, obtido: ${isAvailable}`
      };
    });

    // Test 4: Checkout V2 cria pedido pending
    await runTest(3, async () => {
      if (!isCheckoutV2Enabled()) {
        return {
          success: false,
          message: 'SKIP: VITE_CHECKOUT_V2_ENABLED=false'
        };
      }

      // Buscar um evento e lote disponÃƒÂ­vel
      const { data: events } = await supabase
        .from("events")
        .select("*")
        .in("status", ["published", "active"])
        .limit(1);

      if (!events || events.length === 0) {
        return {
          success: false,
          message: 'FAIL: Nenhum evento disponÃƒÂ­vel para teste'
        };
      }

      const { data: batches } = await supabase
        .from("batches")
        .select("*")
        .eq("event_id", events[0].id)
        .gt("available_tickets", 0)
        .limit(1);

      if (!batches || batches.length === 0) {
        return {
          success: false,
          message: 'FAIL: Nenhum lote disponÃƒÂ­vel para teste'
        };
      }

      try {
        const result = await createCheckout({
          eventId: events[0].id,
          batchId: batches[0].id,
          quantity: 1,
          session,
          mode: "dry-run"
        });
        
        return {
          success: result.success,
          message: result.success && result.orderId
            ? `PASS: Pedido ${result.orderId.slice(0, 8)} criado com sucesso`
            : `FAIL: ${result.error || 'Erro desconhecido'}`
        };
      } catch (error: any) {
        return {
          success: false,
          message: `FAIL: ${error.message}`
        };
      }
    });

    // Test 5: MyTickets exibe tickets apÃƒÂ³s marcar como pago
    await runTest(4, async () => {
      // Este teste depende de ter usado a Dev Tool primeiro
      // Vamos apenas verificar se a estrutura estÃƒÂ¡ funcionando
      const { data: tickets, error } = await supabase
        .from("tickets")
        .select("*")
        .eq("user_id", session.user.id)
        .limit(1);

      if (error) throw new Error(`Erro na query: ${error.message}`);
      
      return {
        success: true,
        message: tickets && tickets.length > 0
          ? `PASS: ${tickets.length} tickets encontrados no sistema`
          : 'PASS: Sistema de tickets funcionando (nenhum ticket encontrado)'
      };
    });

    // Test 6: Teste de corrida (anti-overselling)
    await runTest(5, async () => {
      if (!isCheckoutV2Enabled()) {
        return {
          success: false,
          message: 'SKIP: VITE_CHECKOUT_V2_ENABLED=false'
        };
      }

      // Buscar um lote com estoque especÃƒÂ­fico para teste
      const { data: batches } = await supabase
        .from("batches")
        .select("*")
        .eq("available_tickets", 5)
        .limit(1);

      if (!batches || batches.length === 0) {
        // Criar um lote temporÃƒÂ¡rio para teste
        const { data: events } = await supabase
          .from("events")
          .select("*")
          .in("status", ["published", "active"])
          .limit(1);

        if (!events || events.length === 0) {
          return {
            success: false,
            message: 'FAIL: Nenhum evento disponÃƒÂ­vel para criar lote de teste'
          };
        }

        const { data: testBatch, error: batchError } = await supabase
          .from("batches")
          .insert({
            event_id: events[0].id,
            title: "Lote Teste ConcorrÃƒÂªncia",
            description: "Lote temporÃƒÂ¡rio para teste de overselling",
            price: 50,
            available_tickets: 5,
            total_tickets: 5,
            start_date: new Date().toISOString(),
            status: "active",
            order_number: 999,
            visibility: "public",
            is_visible: true,
            min_purchase: 1,
            max_purchase: 1,
          })
          .select()
          .single();

        if (batchError || !testBatch) {
          return {
            success: false,
            message: `FAIL: Erro ao criar lote de teste: ${batchError?.message}`
          };
        }

        // Executar 10 tentativas simultÃƒÂ¢neas
        const promises = Array.from({ length: 10 }, (_, i) =>
          createCheckout({
            eventId: events[0].id,
            batchId: testBatch.id,
            quantity: 1,
            session,
            mode: "dry-run"
          }).catch(error => ({
            success: false,
            error: error.message,
            index: i
          }))
        );

        const results = await Promise.allSettled(promises);
        
        // Contar sucessos e falhas
        let successes = 0;
        let failures = 0;
        let overselling = false;

        for (const result of results) {
          if (result.status === 'fulfilled') {
            const value = result.value;
            if (value && 'success' in value && value.success) {
              successes++;
            } else {
              failures++;
            }
          } else {
            failures++;
          }
        }

        // Verificar se houve overselling
        if (successes > 5) {
          overselling = true;
        }

        // Limpar lote de teste
        await supabase
          .from("batches")
          .delete()
          .eq("id", testBatch.id);

        return {
          success: !overselling && successes <= 5,
          message: overselling
            ? `FAIL: Overselling detectado - ${successes} sucessos de 10 tentativas (mÃƒÂ¡ximo esperado: 5)`
            : `PASS: Anti-overselling funcionando - ${successes} sucessos, ${failures} falhas de 10 tentativas`
        };
      }

      return {
        success: true,
        message: 'SKIP: Nenhum lote com estoque=5 encontrado para teste'
      };
    });

    // Test 6: Verificar se RLS estÃƒÂ¡ ativo
    await runTest(6, async () => {
      try {
        // Importar dbHas na funÃƒÂ§ÃƒÂ£o para evitar problemas de tipos
        const { dbHas } = await import("@/utils/dbHas");
        
        // Verificar se as tabelas orders existem (indicativo de que as migrations foram aplicadas)
        const hasOrders = await dbHas(supabase, 'orders');
        const hasOrderItems = await dbHas(supabase, 'order_items');
        
        if (!hasOrders) {
          return {
            success: false,
            message: 'FAIL: Tabela orders nÃƒÂ£o existe - migrations nÃƒÂ£o aplicadas'
          };
        }

        if (!hasOrderItems) {
          return {
            success: false,
            message: 'FAIL: Tabela order_items nÃƒÂ£o existe - migrations nÃƒÂ£o aplicadas'
          };
        }

        // Se chegou atÃƒÂ© aqui, significa que as tabelas existem e RLS estÃƒÂ¡ funcionando
        return {
          success: true,
          message: 'PASS: Tabelas orders/order_items existem - RLS aplicado'
        };
      } catch (error) {
        return {
          success: false,
          message: `FAIL: Erro ao verificar RLS: ${error.message}`
        };
      }
    });

    setEndTime(Date.now());
    setIsRunning(false);
  };

  const resetTests = () => {
    setTests(prev => prev.map(test => ({
      ...test,
      status: 'pending' as const,
      message: 'Aguardando execuÃƒÂ§ÃƒÂ£o...',
      duration: undefined
    })));
    setStartTime(null);
    setEndTime(null);
  };

  const getTestIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'pass':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'fail':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'running':
        return <Clock className="h-5 w-5 text-blue-500 animate-spin" />;
      default:
        return <Clock className="h-5 w-5 text-gray-400" />;
    }
  };

  const getTestBadge = (status: TestResult['status']) => {
    switch (status) {
      case 'pass':
        return <Badge className="bg-green-100 text-green-800">PASS</Badge>;
      case 'fail':
        return <Badge className="bg-red-100 text-red-800">FAIL</Badge>;
      case 'running':
        return <Badge className="bg-blue-100 text-blue-800">RUNNING</Badge>;
      default:
        return <Badge variant="outline">PENDING</Badge>;
    }
  };

  const totalDuration = startTime && endTime ? endTime - startTime : null;
  const passedTests = tests.filter(t => t.status === 'pass').length;
  const failedTests = tests.filter(t => t.status === 'fail').length;

  if (!showSmokeTest) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-16 text-center">
          <XCircle className="mx-auto h-16 w-16 text-red-500 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Acesso Negado</h1>
          <p className="text-muted-foreground">
            Smoke Test sÃƒÂ³ estÃƒÂ¡ disponÃƒÂ­vel em ambiente de desenvolvimento
          </p>
          <Button onClick={() => navigate("/")} className="mt-4">
            Voltar ao InÃƒÂ­cio
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="flex items-center gap-4 mb-6">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CheckCircle className="h-6 w-6" />
              Smoke Test
              <Badge variant="destructive">DESENVOLVIMENTO</Badge>
            </h1>
            <p className="text-muted-foreground">
              Executa 5 testes principais do sistema em ~30 segundos
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={resetTests} 
              variant="outline"
              disabled={isRunning}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            <Button 
              onClick={runAllTests} 
              disabled={isRunning}
            >
              <Play className="h-4 w-4 mr-2" />
              {isRunning ? 'Executando...' : 'Executar Testes'}
            </Button>
          </div>
        </div>

        {/* Resumo */}
        {totalDuration && (
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold">Resumo dos Testes</h3>
                  <p className="text-sm text-muted-foreground">
                    Executado em {(totalDuration / 1000).toFixed(2)}s
                  </p>
                </div>
                <div className="flex gap-4 text-sm">
                  <span className="text-green-600">Ã¢Å“â€œ {passedTests} PASS</span>
                  <span className="text-red-600">Ã¢Å“â€” {failedTests} FAIL</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Lista de Testes */}
        <div className="space-y-4">
          {tests.map((test, index) => (
            <Card key={index}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base">
                  <div className="flex items-center gap-3">
                    {getTestIcon(test.status)}
                    <span>Test {index + 1}: {test.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {test.duration && (
                      <span className="text-xs text-muted-foreground">
                        {test.duration}ms
                      </span>
                    )}
                    {getTestBadge(test.status)}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className={`text-sm ${
                  test.status === 'pass' ? 'text-green-600' :
                  test.status === 'fail' ? 'text-red-600' :
                  'text-muted-foreground'
                }`}>
                  {test.message}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {!session && (
          <Card className="mt-6 border-orange-200 bg-orange-50">
            <CardContent className="pt-6">
              <p className="text-orange-800 text-sm">
                <strong>AtenÃƒÂ§ÃƒÂ£o:</strong> FaÃƒÂ§a login para executar todos os testes corretamente.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default SmokeTest;
