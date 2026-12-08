import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Zap } from 'lucide-react';
import { formatCount } from '../utils/url';
import { playChime } from '../utils/audio';

const RAY_ANGLES = [0, 51, 102, 154, 205, 257, 308];

interface SparkButtonProps {
  count: number;
  active: boolean;
  onToggle: () => void;
  vertical?: boolean;
  tone?: 'emerald' | 'amber';
  className?: string;
}

export function SparkButton({
  count,
  active,
  onToggle,
  vertical = false,
  tone = 'amber',
  className = '',
}: SparkButtonProps) {
  const [burstKey, setBurstKey] = useState(0);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!active) {
      setBurstKey((k) => k + 1);
      playChime('spark');
    }
    onToggle();
  };

  const activeColor =
    tone === 'emerald'
      ? 'text-emerald-300'
      : 'text-amber-300';
  const rayColor =
    tone === 'emerald' ? 'bg-emerald-400' : 'bg-amber-300';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? `Remove spark (${count})` : `Spark (${count})`}
      className={`relative inline-flex items-center justify-center rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
        vertical
          ? 'flex-col gap-1 h-12 w-12 bg-black/40 border border-white/12 backdrop-blur-md hover:bg-white/15'
          : 'gap-1.5 h-8 px-2.5 hover:bg-white/[0.08]'
      } ${active ? activeColor : 'text-zinc-300 hover:text-white'} ${className}`}
    >
      <span className="relative inline-flex items-center justify-center">
        {/* Radial spark burst particles */}
        <AnimatePresence>
          {burstKey > 0 && active && (
            <span
              key={burstKey}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              {RAY_ANGLES.map((angle) => {
                const rad = (angle * Math.PI) / 180;
                const tx = Math.cos(rad) * 18;
                const ty = Math.sin(rad) * 18;
                return (
                  <motion.span
                    key={angle}
                    initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                    animate={{ x: tx, y: ty, scale: 0, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                    className={`absolute h-1.5 w-1.5 rounded-full ${rayColor}`}
                  />
                );
              })}
              <motion.span
                initial={{ scale: 0.4, opacity: 0.75 }}
                animate={{ scale: 2.2, opacity: 0 }}
                transition={{ duration: 0.38, ease: 'easeOut' }}
                className={`absolute h-5 w-5 rounded-full border ${
                  tone === 'emerald' ? 'border-emerald-400/70' : 'border-amber-300/70'
                }`}
              />
            </span>
          )}
        </AnimatePresence>

        <motion.span
          animate={active ? { scale: [1, 1.32, 1] } : { scale: 1 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex"
        >
          <Zap
            className="h-[15px] w-[15px]"
            fill={active ? 'currentColor' : 'none'}
            strokeWidth={2}
            aria-hidden="true"
          />
        </motion.span>
      </span>
      <span className="font-mono text-[11px] tabular-nums">{formatCount(count)}</span>
    </button>
  );
}
