import { useState } from 'react';
import { RING_STYLES } from '../data/aetherData';
import type { RingTone } from '../types/aether';
import { getInitials } from '../utils/url';

const SIZES = {
  xs: { outer: 'h-6 w-6', text: 'text-[10px]', pad: 'p-[1.5px]' },
  sm: { outer: 'h-8 w-8', text: 'text-[11px]', pad: 'p-[2px]' },
  md: { outer: 'h-10 w-10', text: 'text-xs', pad: 'p-[2px]' },
  lg: { outer: 'h-14 w-14', text: 'text-sm', pad: 'p-[2.5px]' },
  xl: { outer: 'h-[68px] w-[68px]', text: 'text-base', pad: 'p-[2.5px]' },
} as const;

interface OrbAvatarProps {
  name: string;
  src?: string;
  tone?: RingTone;
  size?: keyof typeof SIZES;
  orbit?: boolean;
  orbitFast?: boolean;
  glow?: boolean;
  className?: string;
}

export function OrbAvatar({
  name,
  src,
  tone = 'emerald',
  size = 'md',
  orbit = false,
  orbitFast = false,
  glow = false,
  className = '',
}: OrbAvatarProps) {
  const [failed, setFailed] = useState(false);
  const style = RING_STYLES[tone];
  const dim = SIZES[size];
  const showImg = Boolean(src && !failed);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full select-none ${dim.outer} ${
        glow && orbitFast ? style.glow : ''
      } ${className}`}
    >
      {/* Clean hairline orbital ring — only spins during active live audio */}
      {orbit && (
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full transition-opacity duration-200 ${
            orbitFast ? 'animate-orbit-slow opacity-95' : 'opacity-70'
          }`}
          style={{ background: style.conic }}
        />
      )}

      {/* Inner avatar face */}
      <span
        className={`relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-full ${
          orbit ? 'scale-[0.90] border-2 border-[#09090B]' : 'border border-white/10'
        } ${showImg ? 'bg-zinc-900' : `${style.avatarBg} font-display font-semibold tracking-tight ${dim.text}`}`}
      >
        {showImg ? (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{getInitials(name)}</span>
        )}
      </span>
    </span>
  );
}
