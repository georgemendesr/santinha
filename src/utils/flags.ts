/**
 * Flags centralizadas para controle de features
 */

/**
 * Verifica se está em modo de desenvolvimento
 */
export function isDev(): boolean {
  return import.meta.env.DEV;
}

/**
 * Verifica se as ferramentas de desenvolvimento estão habilitadas
 * Ativado quando:
 * - Está em modo DEV (desenvolvimento), OU
 * - VITE_DEV_TOOLS está explicitamente definido como 'true'
 */
export function isDevToolsEnabled(): boolean {
  return isDev() || import.meta.env.VITE_DEV_TOOLS === 'true';
}

/**
 * Verifica se o Checkout V2 está habilitado
 * Controlado pela variável VITE_CHECKOUT_V2_ENABLED
 */
export function isCheckoutV2Enabled(): boolean {
  return import.meta.env.VITE_CHECKOUT_V2_ENABLED === 'true';
}
