import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Film,
  MessageSquare,
  Music2,
  Send,
} from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import type { CanvasItem, RadarPerson } from '../types/aether';
import { formatCount, formatRelativeTime } from '../utils/url';
import { OrbAvatar } from './OrbAvatar';
import { SparkButton } from './SparkButton';
import { VideoLoopPlayer } from './VideoLoopPlayer';

interface CinemaModeProps {
  videos: CanvasItem[];
  activeVideoId: string | null;
  peopleById: Record<string, RadarPerson>;
  activeChatName: string;
  onSelectVideo: (id: string) => void;
  onSpark: (itemId: string) => void;
  onOpenComments: (item: CanvasItem) => void;
  onBeamToChat: (item: CanvasItem) => void;
  onToggleSave: (itemId: string) => void;
  onOpenProfile: (personId: string) => void;
  onCreateVideo: () => void;
}

export function CinemaMode({
  videos,
  activeVideoId,
  peopleById,
  activeChatName,
  onSelectVideo,
  onSpark,
  onOpenComments,
  onBeamToChat,
  onToggleSave,
  onOpenProfile,
  onCreateVideo,
}: CinemaModeProps) {
  const [justBeamed, setJustBeamed] = useState(false);

  const currentIdx = Math.max(
    0,
    videos.findIndex((v) => v.id === activeVideoId),
  );
  const current = videos[currentIdx] ?? null;

  const goPrev = () => {
    if (videos.length === 0) return;
    const prev = (currentIdx - 1 + videos.length) % videos.length;
    onSelectVideo(videos[prev].id);
  };

  const goNext = () => {
    if (videos.length === 0) return;
    const next = (currentIdx + 1) % videos.length;
    onSelectVideo(videos[next].id);
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  if (!current) {
    return (
      <div className="aether-glass flex min-h-[520px] flex-col items-center justify-center rounded-[28px] border border-white/[0.08] p-8 text-center">
        <Film className="h-8 w-8 text-zinc-500" aria-hidden="true" />
        <p className="mt-3 font-display text-lg font-semibold text-white">
          No Cinema loops match your filter
        </p>
        <button
          type="button"
          onClick={onCreateVideo}
          className="mt-4 h-10 rounded-xl bg-emerald-500 px-5 text-xs font-semibold text-[#06130E] cursor-pointer"
        >
          Create a loop
        </button>
      </div>
    );
  }

  const author = peopleById[current.authorId];
  const tone = RING_STYLES[current.vibeTone];

  const handleBeam = () => {
    onBeamToChat(current);
    setJustBeamed(true);
    window.setTimeout(() => setJustBeamed(false), 1200);
  };

  return (
    <section
      aria-label="Cinema vertical video theater"
      className="flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-5"
    >
      {/* Left Queue Strip (Desktop) */}
      <div className="hidden lg:flex w-44 shrink-0 flex-col justify-between py-2">
        <div>
          <p className="font-display text-xs font-semibold text-zinc-300">
            Cinema Queue
          </p>
          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-zinc-500">
            {String(currentIdx + 1).padStart(2, '0')} /{' '}
            {String(videos.length).padStart(2, '0')}
          </p>

          <div className="mt-4 space-y-2.5">
            {videos.map((vid, idx) => {
              const selected = vid.id === current.id;
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => onSelectVideo(vid.id)}
                  className={`group flex w-full items-center gap-2.5 rounded-2xl border p-1.5 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-emerald-400/50 bg-white/[0.08]'
                      : 'border-white/[0.06] bg-white/[0.02] opacity-65 hover:opacity-100 hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                    {vid.mediaUrl && (
                      <img
                        src={vid.mediaUrl}
                        alt={vid.title || 'Loop thumbnail'}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[11.5px] font-medium text-white">
                      {vid.title || `Loop ${idx + 1}`}
                    </p>
                    <p className="font-mono text-[10px] tabular-nums text-zinc-400">
                      00:{String(vid.durationSec ?? 16).padStart(2, '0')}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <p className="font-mono text-[10px] text-zinc-500">
          Use ↑ / ↓ keys to switch
        </p>
      </div>

      {/* Main 9:16 Immersive Vertical Stage */}
      <div className="relative flex items-center gap-3.5">
        <div className="relative h-[min(74vh,670px)] w-[min(92vw,395px)] overflow-hidden rounded-[30px] border border-white/[0.14] bg-zinc-950 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.95)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -24, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative h-full w-full"
            >
              {current.mediaUrl && (
                <VideoLoopPlayer
                  src={current.mediaUrl}
                  alt={current.mediaAlt || current.title || 'Cinema loop'}
                  durationSec={current.durationSec}
                  driftVariant={current.driftVariant}
                  soundscape={current.soundscape}
                  audioLabel={current.audioLabel}
                  showTimecode
                />
              )}

              {/* Bottom editorial caption overlay */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-5 pr-16">
                {author && (
                  <button
                    type="button"
                    onClick={() => onOpenProfile(author.id)}
                    className="pointer-events-auto mb-2.5 inline-flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <OrbAvatar
                      name={author.name}
                      src={author.avatarUrl}
                      tone={author.ringTone}
                      size="sm"
                      orbit
                      glow
                    />
                    <div>
                      <p className="font-display text-sm font-semibold text-white">
                        {author.name}
                      </p>
                      <p className="font-mono text-[10.5px] text-white/75">
                        {formatRelativeTime(current.createdAt)}
                        {current.location ? ` · ${current.location}` : ''} ·{' '}
                        <span className={tone.text}>{current.vibeLabel}</span>
                      </p>
                    </div>
                  </button>
                )}

                {current.title && (
                  <h2 className="font-display text-xl font-semibold leading-snug tracking-tight text-white [text-wrap:balance]">
                    {current.title}
                  </h2>
                )}
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-200/90">
                  {current.body}
                </p>

                {current.audioLabel && (
                  <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10.5px] text-emerald-300">
                    <Music2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{current.audioLabel}</span>
                  </p>
                )}
              </div>

              {/* Right floating vertical interaction rail inside reel */}
              <div className="absolute bottom-6 right-3 z-30 flex flex-col items-center gap-2.5">
                <SparkButton
                  vertical
                  count={current.sparks}
                  active={current.sparkedByMe}
                  onToggle={() => onSpark(current.id)}
                  tone="amber"
                />

                <button
                  type="button"
                  onClick={() => onOpenComments(current)}
                  aria-label={`Open comments (${current.comments.length})`}
                  className="flex h-12 w-12 flex-col items-center justify-center gap-1 rounded-xl border border-white/12 bg-black/40 text-zinc-200 backdrop-blur-md hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                >
                  <MessageSquare className="h-[15px] w-[15px]" aria-hidden="true" />
                  <span className="font-mono text-[10px] tabular-nums">
                    {formatCount(current.comments.length)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleBeam}
                  title={`Beam to ${activeChatName}`}
                  aria-label="Beam video to Warp Chat"
                  className={`flex h-12 w-12 flex-col items-center justify-center gap-1 rounded-xl border backdrop-blur-md transition-all cursor-pointer ${
                    justBeamed
                      ? 'border-emerald-400/70 bg-emerald-500/35 text-emerald-100'
                      : 'border-white/12 bg-black/40 text-emerald-300 hover:bg-emerald-500/25'
                  }`}
                >
                  {justBeamed ? (
                    <Check className="h-[15px] w-[15px]" aria-hidden="true" />
                  ) : (
                    <Send className="h-[15px] w-[15px]" aria-hidden="true" />
                  )}
                  <span className="font-mono text-[9.5px] tabular-nums">
                    {justBeamed ? 'Sent' : formatCount(current.beams)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSave(current.id)}
                  aria-label={current.saved ? 'Remove bookmark' : 'Bookmark loop'}
                  aria-pressed={current.saved}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
                    current.saved
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                      : 'border-white/12 bg-black/40 text-zinc-200 hover:bg-white/15'
                  }`}
                >
                  <Bookmark
                    className="h-4 w-4"
                    fill={current.saved ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Vertical Step Buttons beside stage */}
        {videos.length > 1 && (
          <div className="hidden sm:flex flex-col gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous video"
              className="aether-glass inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 text-zinc-200 hover:bg-white/12 hover:text-white transition-colors cursor-pointer"
            >
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next video"
              className="aether-glass inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 text-zinc-200 hover:bg-white/12 hover:text-white transition-colors cursor-pointer"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Mobile Reel Switcher Dots */}
      {videos.length > 1 && (
        <div className="flex items-center gap-2 lg:hidden">
          {videos.map((vid, idx) => (
            <button
              key={vid.id}
              type="button"
              onClick={() => onSelectVideo(vid.id)}
              className={`h-8 rounded-lg border px-2.5 font-mono text-[11px] transition-colors cursor-pointer ${
                vid.id === current.id
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/[0.04] text-zinc-400'
              }`}
            >
              {String(idx + 1).padStart(2, '0')}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
