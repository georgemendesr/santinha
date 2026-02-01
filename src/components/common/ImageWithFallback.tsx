import React, { useState, useRef } from 'react';
import { getEventImageUrl, getImageUrlVariations } from '@/utils/imageUtils';

interface ImageWithFallbackProps {
  src?: string | null;
  alt: string;
  className?: string;
  eventTitle?: string;
  onError?: () => void;
  onLoad?: () => void;
  style?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
}

/**
 * Componente de imagem com sistema robusto de fallbacks
 * Tenta múltiplas URLs antes de usar a imagem padrão
 */
export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  className = '',
  eventTitle,
  onError,
  onLoad,
  style,
  loading = 'lazy',
  ...props
}) => {
  const [currentSrc, setCurrentSrc] = useState<string>(() => getEventImageUrl(src, eventTitle));
  const [hasError, setHasError] = useState(false);
  const triedUrls = useRef<Set<string>>(new Set());

  const handleError = () => {
    console.log(`[ImageWithFallback] Erro ao carregar: ${currentSrc}`);
    
    // Marca esta URL como tentada
    triedUrls.current.add(currentSrc);
    
    // Se já era o fallback final, não tenta mais
    if (currentSrc === '/placeholder.svg') {
      console.log(`[ImageWithFallback] Fallback final falhou para "${eventTitle || alt}"`);
      setHasError(true);
      onError?.();
      return;
    }

    // Busca próxima URL não tentada
    const variations = getImageUrlVariations(src || '');
    const nextUrl = variations.find(url => !triedUrls.current.has(url));
    
    if (nextUrl) {
      console.log(`[ImageWithFallback] Tentando próxima URL: ${nextUrl}`);
      setCurrentSrc(nextUrl);
    } else {
      console.log(`[ImageWithFallback] Todas as variações falharam para "${eventTitle || alt}"`);
      setHasError(true);
      onError?.();
    }
  };

  const handleLoad = () => {
    console.log(`[ImageWithFallback] Sucesso ao carregar: ${currentSrc}`);
    setHasError(false);
    onLoad?.();
  };

  // Componente de fallback para quando todas as tentativas falharam
  if (hasError) {
    return (
      <div 
        className={`bg-gray-200 flex items-center justify-center text-gray-500 text-sm ${className}`}
        style={style}
        {...props}
      >
        <div className="text-center p-4">
          <div className="text-2xl mb-2">🖼️</div>
          <div>Imagem não disponível</div>
          {eventTitle && <div className="text-xs mt-1">{eventTitle}</div>}
        </div>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      style={style}
      loading={loading}
      onError={handleError}
      onLoad={handleLoad}
      {...props}
    />
  );
};
