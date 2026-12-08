import { useEffect, useRef, useState } from 'react';
import { ImageOff, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { SoundscapeKind } from '../types/aether';
import { startAmbientPad } from '../utils/audio';

function formatTimecode(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

interface VideoLoopPlayerProps {
  src: string;
  alt: string;
  durationSec?: number;
  driftVariant?: 'a' | 'b' | 'c';
  soundscape?: SoundscapeKind;
  audioLabel?: string;
  autoPlay?: boolean;
  className?: string;
  showTimecode?: boolean;
  controlsPosition?: 'top-right' | 'top-left';
  onTapSurface?: () => void;
}

export function VideoLoopPlayer({
  src,
  alt,
  durationSec = 16,
  driftVariant = 'a',
  soundscape = 'rain',
  audioLabel,
  autoPlay = true,
  className = '',
  showTimecode = true,
  controlsPosition = 'top-right',
  onTapSurface,
}: VideoLoopPlayerProps) {
  const [playing, setPlaying] = useState(autoPlay);
  const [muted, setMuted] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [failed, setFailed] = useState(false);
  const stopAudioRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setFailed(false);
    setElapsed(0);
  }, [src]);

  useEffect(() => {
    setPlaying(autoPlay);
  }, [autoPlay]);

  // Progress timer for smooth seamless loop
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 0.1;
        return next >= durationSec ? 0 : next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, durationSec]);

  // Ambient Web Audio soundscape while unmuted + playing
  useEffect(() => {
    if (!muted && playing) {
      stopAudioRef.current?.();
      stopAudioRef.current = startAmbientPad(soundscape);
    } else {
      stopAudioRef.current?.();
      stopAudioRef.current = null;
    }
    return () => {
      stopAudioRef.current?.();
      stopAudioRef.current = null;
    };
  }, [muted, playing, soundscape]);

  const driftClass =
    driftVariant === 'b'
      ? 'cinema-drift-b'
      : driftVariant === 'c'
        ? 'cinema-drift-c'
        : 'cinema-drift-a';

  const progressPct = Math.min(100, (elapsed / durationSec) * 100);

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setElapsed(ratio * durationSec);
  };

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-zinc-950 select-none ${className}`}
      onClick={() => {
        if (onTapSurface) onTapSurface();
        else setPlaying((p) => !p);
      }}
    >
      {failed ? (
        <div className="flex h-full min-h-[280px] w-full flex-col items-center justify-center gap-2 bg-zinc-900 p-6 text-center text-zinc-400">
          <ImageOff className="h-6 w-6 opacity-60" aria-hidden="true" />
          <p className="text-xs font-medium text-zinc-200">Loop preview unavailable</p>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${driftClass} ${
            playing ? '' : 'cinema-paused'
          }`}
        />
      )}

      {/* Subtle atmospheric diagonal light sweep */}
      {playing && !failed && (
        <div
          aria-hidden="true"
          className="animate-light-sweep pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
      )}

      {/* Crisp cinematic edge scrims for text legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/82"
      />

      {/* Minimal Transport Controls */}
      <div
        className={`absolute top-3.5 z-20 flex items-center gap-1.5 ${
          controlsPosition === 'top-left' ? 'left-3.5' : 'right-3.5'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {showTimecode && (
          <span className="font-mono text-[10px] tabular-nums text-white/80 drop-shadow-sm mr-1">
            {formatTimecode(elapsed)} / {formatTimecode(durationSec)}
          </span>
        )}
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause loop' : 'Play loop'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md hover:bg-black/65 transition-colors cursor-pointer"
        >
          {playing ? (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5 translate-x-[1px]" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Enable ambient sound' : 'Mute ambient sound'}
          title={audioLabel ? `${muted ? 'Unmute' : 'Mute'}: ${audioLabel}` : 'Ambient sound'}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-colors cursor-pointer ${
            !muted
              ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200'
              : 'border-white/15 bg-black/45 text-white/85 hover:bg-black/65'
          }`}
        >
          {muted ? (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Interactive Hairline Progress Scrubber at very bottom edge */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Loop progress"
        aria-valuemin={0}
        aria-valuemax={durationSec}
        aria-valuenow={Math.round(elapsed)}
        onClick={handleScrub}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setElapsed((v) => Math.min(durationSec, v + 2));
          if (e.key === 'ArrowLeft') setElapsed((v) => Math.max(0, v - 2));
        }}
        className="group/scrub absolute inset-x-0 bottom-0 z-30 flex h-3 cursor-pointer items-end"
      >
        <div className="h-[2.5px] w-full bg-white/18 transition-[height] group-hover/scrub:h-1">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-[width] duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
