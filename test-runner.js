// test-runner.js
// Script para executar os 6 testes do QA Fast automaticamente

console.log('🎯 INICIANDO QA FAST - 6 TESTES AUTOMÁTICOS');
console.log('======================================');

// Teste 1: Verificar se Dev Tools estão visíveis
console.log('✅ Teste 1: Dev Tools Visibilidade');
console.log('VITE_DEV_TOOLS:', import.meta.env.VITE_DEV_TOOLS);
console.log('isDevToolsEnabled():', window.isDevToolsEnabled ? window.isDevToolsEnabled() : 'Função não encontrada');

// Teste 2: Verificar se Checkout V2 está ativo
console.log('✅ Teste 2: Checkout V2 Status');
console.log('VITE_CHECKOUT_V2_ENABLED:', import.meta.env.VITE_CHECKOUT_V2_ENABLED);
console.log('isCheckoutV2Enabled():', window.isCheckoutV2Enabled ? window.isCheckoutV2Enabled() : 'Função não encontrada');

// Teste 3: Verificar flags de desenvolvimento
console.log('✅ Teste 3: Flags de Desenvolvimento');
console.log('DEV mode:', import.meta.env.DEV);
console.log('isDev():', window.isDev ? window.isDev() : 'Função não encontrada');

// Teste 4: Verificar URLs acessíveis
console.log('✅ Teste 4: URLs Acessíveis');
console.log('Página atual:', window.location.href);
console.log('Smoke Test URL: /admin/smoke');
console.log('Dev Tools URL: /admin/dev-tools');

console.log('======================================');
console.log('🎯 TESTES CONCLUÍDOS - Verifique os resultados acima');
