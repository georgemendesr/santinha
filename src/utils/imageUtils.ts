/**
 * Utilities para gerenciamento de imagens de eventos
 * Suporta múltiplos diretórios e URLs com fallbacks
 */

// URLs base para diferentes tipos de imagem
const IMAGE_BASES = {
  uploads: '/uploads/',
  lovableUploads: '/lovable-uploads/',
  supabaseStorage: import.meta.env.VITE_SUPABASE_URL + '/storage/v1/object/public/',
} as const;

// Imagem padrão de fallback
const DEFAULT_EVENT_IMAGE = '/placeholder.svg';

/**
 * Gera URL completa da imagem do evento com fallbacks
 * @param imageUrl - URL ou caminho da imagem do evento
 * @param eventTitle - Título do evento (para logging/debug)
 * @returns URL completa da imagem ou fallback
 */
export function getEventImageUrl(imageUrl?: string | null, eventTitle?: string): string {
  // Se não há URL, retorna fallback
  if (!imageUrl || imageUrl.trim() === '') {
    console.log(`[getEventImageUrl] Sem imagem para evento "${eventTitle || 'desconhecido'}", usando fallback`);
    return DEFAULT_EVENT_IMAGE;
  }

  // Se já é uma URL completa (http/https), retorna direto
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  // Se já tem barra inicial, assume que é caminho relativo correto
  if (imageUrl.startsWith('/')) {
    return imageUrl;
  }

  // Tenta identificar o diretório base pela estrutura do nome
  if (imageUrl.includes('lovable-uploads/') || imageUrl.includes('lovable_uploads/')) {
    return IMAGE_BASES.lovableUploads + imageUrl.replace(/^.*?lovable[-_]uploads\//, '');
  }

  if (imageUrl.includes('uploads/')) {
    return IMAGE_BASES.uploads + imageUrl.replace(/^.*?uploads\//, '');
  }

  // Para caminhos sem prefixo, assume /uploads/ como padrão
  return IMAGE_BASES.uploads + imageUrl.replace(/^\/+/, '');
}

/**
 * Lista de extensões de imagem válidas
 */
const VALID_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];

/**
 * Verifica se a URL é de uma imagem válida
 * @param url - URL para verificar
 * @returns true se for uma imagem válida
 */
export function isValidImageUrl(url: string): boolean {
  if (!url) return false;
  
  const lowercaseUrl = url.toLowerCase();
  return VALID_IMAGE_EXTENSIONS.some(ext => lowercaseUrl.includes(ext));
}

/**
 * Gera múltiplas opções de URL para uma imagem (com diferentes bases)
 * @param imageUrl - URL/caminho base da imagem
 * @returns Array de URLs para testar
 */
export function getImageUrlVariations(imageUrl: string): string[] {
  const variations: string[] = [];
  
  if (!imageUrl) return [DEFAULT_EVENT_IMAGE];

  // URL original
  variations.push(getEventImageUrl(imageUrl));

  // Se não começar com /, tenta com diferentes bases
  if (!imageUrl.startsWith('/') && !imageUrl.startsWith('http')) {
    variations.push(IMAGE_BASES.uploads + imageUrl);
    variations.push(IMAGE_BASES.lovableUploads + imageUrl);
  }

  // Adiciona fallback no final
  variations.push(DEFAULT_EVENT_IMAGE);

  // Remove duplicatas
  return [...new Set(variations)];
}
