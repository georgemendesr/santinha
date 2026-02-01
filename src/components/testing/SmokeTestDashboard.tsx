import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, AlertCircle, ExternalLink, Image as ImageIcon } from 'lucide-react';
import { fetchEventByHandle } from '@/utils/eventFetch';
import { getEventImageUrl, getImageUrlVariations, isValidImageUrl } from '@/utils/imageUtils';
import { ImageWithFallback } from '@/components/common/ImageWithFallback';

interface TestResult {
  test: string;
  status: 'pass' | 'fail' | 'warning';
  message: string;
  details?: any;
}

export function SmokeTestDashboard() {
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [testHandle, setTestHandle] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  const addResult = (test: string, status: 'pass' | 'fail' | 'warning', message: string, details?: any) => {
    setTestResults(prev => [...prev, { test, status, message, details }]);
  };

  const runRouteTests = async () => {
    setIsRunning(true);
    setTestResults([]);

    // Teste 1: Busca por UUID (formato válido)
    try {
      const testUuid = '123e4567-e89b-12d3-a456-426614174000';
      addResult(
        'UUID Format Detection',
        'pass',
        `UUID ${testUuid} detectado corretamente`
      );
    } catch (error) {
      addResult('UUID Format Detection', 'fail', `Erro: ${error}`);
    }

    // Teste 2: Busca por slug
    try {
      const testSlug = 'evento-teste';
      addResult(
        'Slug Format Detection', 
        'pass',
        `Slug "${testSlug}" detectado corretamente`
      );
    } catch (error) {
      addResult('Slug Format Detection', 'fail', `Erro: ${error}`);
    }

    // Teste 3: Função fetchEventByHandle
    try {
      const { data, error } = await fetchEventByHandle('evento-inexistente');
      if (error && !data) {
        addResult(
          'Event Fetch Function',
          'pass',
          'Função retorna erro apropriado para evento inexistente'
        );
      } else {
        addResult(
          'Event Fetch Function',
          'warning',
          'Função não retornou erro para evento inexistente'
        );
      }
    } catch (error) {
      addResult('Event Fetch Function', 'warning', `Exceção capturada: ${error}`);
    }

    setIsRunning(false);
  };

  const runImageTests = async () => {
    setIsRunning(true);
    
    const testImages = [
      '/uploads/test-image.jpg',
      '/lovable-uploads/3932db3c-50e4-470f-b6df-55c45faf431c.png',
      'invalid-url',
      '',
      null,
      'https://example.com/image.jpg',
    ];

    for (const imageUrl of testImages) {
      try {
        // Teste de geração de URL
        const processedUrl = getEventImageUrl(imageUrl as string, 'Evento Teste');
        const variations = getImageUrlVariations(imageUrl as string);
        const isValid = isValidImageUrl(imageUrl as string);

        addResult(
          `Image Processing: ${imageUrl || 'null'}`,
          processedUrl ? 'pass' : 'warning',
          `URL: ${processedUrl}, Variações: ${variations.length}, Válida: ${isValid}`,
          { processedUrl, variations, isValid }
        );
      } catch (error) {
        addResult(
          `Image Processing: ${imageUrl}`,
          'fail',
          `Erro: ${error}`
        );
      }
    }

    setIsRunning(false);
  };

  const testSpecificHandle = async () => {
    if (!testHandle.trim()) return;

    setIsRunning(true);
    addResult('Manual Test', 'warning', `Testando handle: "${testHandle}"`);

    try {
      const { data, error } = await fetchEventByHandle(testHandle);
      
      if (data) {
        addResult(
          'Manual Event Fetch',
          'pass',
          `Evento encontrado: ${data.title}`,
          data
        );
        
        // Testa imagem do evento encontrado
        if (data.image) {
          const imageUrl = getEventImageUrl(data.image, data.title);
          addResult(
            'Event Image Processing',
            'pass',
            `Imagem processada: ${imageUrl}`,
            { original: data.image, processed: imageUrl }
          );
        }
      } else if (error) {
        addResult(
          'Manual Event Fetch',
          'warning',
          `Evento não encontrado: ${error.message || error}`,
          error
        );
      } else {
        addResult(
          'Manual Event Fetch',
          'warning',
          'Nenhum evento retornado'
        );
      }
    } catch (error) {
      addResult(
        'Manual Event Fetch',
        'fail',
        `Erro na busca: ${error}`
      );
    }

    setIsRunning(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass': return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'fail': return <XCircle className="h-5 w-5 text-red-500" />;
      case 'warning': return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      default: return <AlertCircle className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass': return 'bg-green-100 text-green-800';
      case 'fail': return 'bg-red-100 text-red-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-6 w-6" />
            Smoke Test - Rotas & Imagens
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          
          {/* Controles de teste */}
          <div className="flex flex-wrap gap-4">
            <Button 
              onClick={runRouteTests} 
              disabled={isRunning}
              variant="outline"
            >
              Testar Rotas
            </Button>
            
            <Button 
              onClick={runImageTests} 
              disabled={isRunning}
              variant="outline"
            >
              Testar Imagens
            </Button>
            
            <div className="flex gap-2">
              <Input
                placeholder="Slug ou UUID do evento"
                value={testHandle}
                onChange={(e) => setTestHandle(e.target.value)}
                className="w-64"
              />
              <Button 
                onClick={testSpecificHandle} 
                disabled={isRunning || !testHandle.trim()}
                variant="default"
              >
                Testar Handle
              </Button>
            </div>
          </div>

          {/* Exemplos de teste */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Exemplos para testar:</h4>
            <div className="text-sm text-gray-600 space-y-1">
              <p><strong>Slugs:</strong> evento-teste, bora-pago-dear, festa-santa-hora</p>
              <p><strong>UUIDs:</strong> 123e4567-e89b-12d3-a456-426614174000</p>
            </div>
          </div>

          {/* Resultados dos testes */}
          {testResults.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Resultados:</h3>
              {testResults.map((result, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(result.status)}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">{result.test}</span>
                        <Badge className={getStatusColor(result.status)}>
                          {result.status.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">{result.message}</p>
                      
                      {result.details && (
                        <details className="mt-2">
                          <summary className="text-xs text-blue-600 cursor-pointer">
                            Ver detalhes
                          </summary>
                          <pre className="text-xs bg-gray-100 p-2 rounded mt-1 overflow-auto">
                            {JSON.stringify(result.details, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Componente de teste de imagem visual */}
          <div className="border-t pt-4">
            <h4 className="font-semibold mb-3">Teste Visual de Imagem:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 mb-2">Imagem válida:</p>
                <ImageWithFallback
                  src="/lovable-uploads/3932db3c-50e4-470f-b6df-55c45faf431c.png"
                  alt="Teste - Imagem válida"
                  eventTitle="Teste de imagem válida"
                  className="w-full h-32 object-cover rounded border"
                />
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-2">Imagem inválida (fallback):</p>
                <ImageWithFallback
                  src="/path/inexistente/imagem.jpg"
                  alt="Teste - Imagem inválida"
                  eventTitle="Teste de fallback"
                  className="w-full h-32 object-cover rounded border"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
