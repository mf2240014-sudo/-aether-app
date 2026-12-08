import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  cropEdge?: boolean;
  onClick?: () => void;
  onLoadStatusChange?: (status: 'loading' | 'loaded' | 'error') => void;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  wrapperClassName = '',
  cropEdge = false,
  onClick,
  onLoadStatusChange,
  fallbackLabel = 'Image unavailable',
}: ResilientImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  useEffect(() => {
    setStatus('loading');
    onLoadStatusChange?.('loading');
  }, [src, onLoadStatusChange]);

  const handleLoad = () => {
    setStatus('loaded');
    onLoadStatusChange?.('loaded');
  };

  const handleError = () => {
    setStatus('error');
    onLoadStatusChange?.('error');
  };

  if (status === 'error') {
    return (
      <div
        className={`flex min-h-[200px] w-full flex-col items-center justify-center gap-2 bg-zinc-900 px-6 py-10 text-center text-zinc-400 ${wrapperClassName}`}
        role="img"
        aria-label={alt || fallbackLabel}
      >
        <ImageOff className="h-5 w-5 opacity-70" aria-hidden="true" />
        <p className="font-display text-sm font-medium text-zinc-200">
          {fallbackLabel}
        </p>
        <p className="max-w-xs truncate font-mono text-[11px] opacity-70">{src}</p>
      </div>
    );
  }

  const content = (
    <div
      className={`relative overflow-hidden bg-zinc-900 ${wrapperClassName}`}
    >
      {status === 'loading' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-zinc-900/90 transition-opacity duration-200"
        />
      )}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={handleError}
        className={`block w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          cropEdge ? 'scale-[1.06]' : ''
        } ${
          onClick
            ? cropEdge
              ? 'group-hover:scale-[1.095]'
              : 'group-hover:scale-[1.03]'
            : ''
        } ${status === 'loaded' ? 'opacity-100' : 'opacity-0'} ${className}`}
      />
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group block h-full w-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
        aria-label={`View full image: ${alt}`}
      >
        {content}
      </button>
    );
  }

  return content;
}
