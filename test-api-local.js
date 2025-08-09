// test-api-local.js
// Teste local das APIs serverless

import fs from 'fs';
import path from 'path';

console.log('🧪 TESTANDO APIS SERVERLESS LOCALMENTE');
console.log('=====================================');

// Simular ambiente de API
process.env.NODE_ENV = 'test';

// Teste 1: Verificar se os arquivos da API existem
const apiFiles = [
  'api/create-checkout.ts',
  'api/mp-webhook.ts',
  'api/package.json'
];

console.log('✅ Teste 1: Verificação de arquivos da API');
apiFiles.forEach(file => {
  const exists = fs.existsSync(file);
  console.log(`  ${exists ? '✅' : '❌'} ${file}: ${exists ? 'EXISTS' : 'NOT FOUND'}`);
});

// Teste 2: Verificar configuração do environment
console.log('\n✅ Teste 2: Variáveis de ambiente');
const requiredEnvs = [
  'VITE_MERCADOPAGO_PUBLIC_KEY',
  'VITE_SUPABASE_URL', 
  'VITE_SUPABASE_ANON_KEY',
  'VITE_CHECKOUT_V2_ENABLED',
  'VITE_DEV_TOOLS'
];

// Simular leitura do .env
const envContent = fs.readFileSync('.env', 'utf8');
requiredEnvs.forEach(env => {
  const hasEnv = envContent.includes(env);
  console.log(`  ${hasEnv ? '✅' : '❌'} ${env}: ${hasEnv ? 'CONFIGURED' : 'MISSING'}`);
});

// Teste 3: Verificar estrutura do código
console.log('\n✅ Teste 3: Estrutura do código da API');

try {
  const checkoutContent = fs.readFileSync('api/create-checkout.ts', 'utf8');
  const webhookContent = fs.readFileSync('api/mp-webhook.ts', 'utf8');
  
  const checkoutChecks = [
    { name: 'Export default handler', pattern: /export default.*handler|export.*=.*handler/ },
    { name: 'Supabase import', pattern: /from.*supabase/ },
    { name: 'Error handling', pattern: /try.*catch|\.catch/ },
    { name: 'MP API integration', pattern: /mercadopago|preference/ }
  ];
  
  const webhookChecks = [
    { name: 'Export default handler', pattern: /export default.*handler|export.*=.*handler/ },
    { name: 'Payment processing', pattern: /payment.*status|order.*update/ },
    { name: 'Webhook validation', pattern: /webhook.*id|notification/ }
  ];
  
  console.log('  CREATE-CHECKOUT.TS:');
  checkoutChecks.forEach(check => {
    const found = check.pattern.test(checkoutContent);
    console.log(`    ${found ? '✅' : '❌'} ${check.name}: ${found ? 'FOUND' : 'MISSING'}`);
  });
  
  console.log('  MP-WEBHOOK.TS:');
  webhookChecks.forEach(check => {
    const found = check.pattern.test(webhookContent);
    console.log(`    ${found ? '✅' : '❌'} ${check.name}: ${found ? 'FOUND' : 'MISSING'}`);
  });
  
} catch (error) {
  console.log(`  ❌ Erro ao ler arquivos: ${error.message}`);
}

console.log('\n=====================================');
console.log('🎯 TESTE LOCAL CONCLUÍDO');
console.log('💡 As APIs são serverless - precisam ser deployadas para teste completo');
