/**
 * Utilitário para verificar se um status de evento é público
 * @param status - Status do evento
 * @returns true se o status for público ('published' ou 'active')
 */
export function isPublicStatus(status: string | undefined | null): boolean {
  if (!status) return false;
  return status === 'published' || status === 'active';
}

/**
 * Verifica se um lote está ativo/disponível
 * @param batch - Objeto do lote
 * @returns true se o lote estiver disponível para compra
 */
export function isBatchAvailable(batch: any): boolean {
  if (!batch) return false;
  
  const now = new Date();
  
  // Verifica se tem ingressos disponíveis
  if (batch.available_tickets <= 0) return false;
  
  // Verifica status do lote
  if (batch.status !== 'active' && batch.status !== 'published') return false;
  
  // Verifica datas de início e fim
  if (batch.start_date) {
    const startDate = new Date(batch.start_date);
    if (now < startDate) return false;
  }
  
  if (batch.end_date) {
    const endDate = new Date(batch.end_date);
    if (now > endDate) return false;
  }
  
  return true;
}

/**
 * Ordena lotes por order_number
 * @param batches - Array de lotes
 * @returns Array ordenado por order_number
 */
export function sortBatchesByOrder(batches: any[]): any[] {
  return [...batches].sort((a, b) => (a.order_number || 0) - (b.order_number || 0));
}
