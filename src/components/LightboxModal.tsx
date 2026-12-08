import { useEffect } from 'react';
import { X } from 'lucide-react';

export interface LightboxData {
  src: string;
  alt: string;
  caption?: string;
  authorName?: string;
}

interface LightboxModalProps {
  data: LightboxData | null;
  onClose: () => void;
}

export function LightboxModal({ data, onClose }: LightboxModalProps) {
  useEffect(() => {
    if (!data) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [data, onClose]);

  if (!data) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={data.alt}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image preview"
        className="fixed right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      <figure
        className="flex max-h-[90vh] max-w-5xl flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={data.src}
          alt={data.alt}
          referrerPolicy="no-referrer"
          className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
        />
        {(data.authorName || data.caption) && (
          <figcaption className="mt-4 max-w-2xl text-center text-sm text-white/85">
            {data.authorName && (
              <span className="font-display font-semibold text-white">
                {data.authorName}
              </span>
            )}
            {data.authorName && data.caption && (
              <span aria-hidden="true" className="mx-2 text-white/40">
                ·
              </span>
            )}
            {data.caption && (
              <span className="line-clamp-2 text-white/75">{data.caption}</span>
            )}
          </figcaption>
        )}
      </figure>
    </div>
  );
}
