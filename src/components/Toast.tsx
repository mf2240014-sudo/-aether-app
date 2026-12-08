import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
  offsetForDock?: boolean;
}

export function Toast({
  message,
  actionLabel,
  onAction,
  offsetForDock = false,
}: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`aether-glass-strong fixed bottom-[82px] md:bottom-20 left-1/2 z-50 -translate-x-1/2 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border border-white/[0.14] px-3.5 sm:px-4 py-2 text-xs font-medium text-zinc-100 shadow-2xl transition-[left] duration-300 ${
        offsetForDock ? 'xl:left-[calc(50%-184px)]' : ''
      }`}
    >
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
      <span className="truncate">{message}</span>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="ml-0.5 shrink-0 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-400/30 transition-colors whitespace-nowrap cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
