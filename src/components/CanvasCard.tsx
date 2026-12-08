import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  Check,
  Clock,
  Lock,
  Maximize2,
  MessageSquare,
  Music2,
  Send,
  Trash2,
  Unlock,
} from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import type { CanvasItem, RadarPerson } from '../types/aether';
import { playChime } from '../utils/audio';
import { formatCount, formatRelativeTime } from '../utils/url';
import { OrbAvatar } from './OrbAvatar';
import { ResilientImage } from './ResilientImage';
import { SparkButton } from './SparkButton';
import { VideoLoopPlayer } from './VideoLoopPlayer';

function formatCountdownParts(remainingMs: number) {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
    secs: String(secs).padStart(2, '0'),
  };
}

interface CanvasCardProps {
  item: CanvasItem;
  author: RadarPerson;
  isOwn: boolean;
  activeChatName: string;
  className?: string;
  imageHeightClass?: string;
  highlighted?: boolean;
  onSpark: (itemId: string) => void;
  onOpenComments: (item: CanvasItem) => void;
  onBeamToChat: (item: CanvasItem) => void;
  onToggleSave: (itemId: string) => void;
  onDelete: (itemId: string) => void;
  onOpenCinema: (itemId: string) => void;
  onOpenLightbox: (item: CanvasItem, authorName: string) => void;
  onOpenProfile: (personId: string) => void;
  onUnlockCapsule?: (itemId: string) => void;
  onVotePoll?: (itemId: string, optionId: string) => void;
}

export function CanvasCard({
  item,
  author,
  isOwn,
  activeChatName,
  className = '',
  imageHeightClass = 'h-60 sm:h-64',
  highlighted = false,
  onSpark,
  onOpenComments,
  onBeamToChat,
  onToggleSave,
  onDelete,
  onOpenCinema,
  onOpenLightbox,
  onOpenProfile,
  onUnlockCapsule,
  onVotePoll,
}: CanvasCardProps) {
  const [justBeamed, setJustBeamed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const tone = RING_STYLES[item.vibeTone];

  const isLocked =
    Boolean(item.unlockAt) && !item.capsuleUnlocked && now < (item.unlockAt ?? 0);

  useEffect(() => {
    if (!item.unlockAt || item.capsuleUnlocked) return;
    const remaining = item.unlockAt - Date.now();
    if (remaining <= 0) return;

    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (item.unlockAt && current >= item.unlockAt) {
        window.clearInterval(id);
        playChime('unlock');
        onUnlockCapsule?.(item.id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [item.id, item.unlockAt, item.capsuleUnlocked, onUnlockCapsule]);

  const handleBeam = (e: React.MouseEvent) => {
    e.stopPropagation();
    onBeamToChat(item);
    setJustBeamed(true);
    window.setTimeout(() => setJustBeamed(false), 1200);
  };

  /* 0. LOCKED TIME-CAPSULE COUNTDOWN CARD */
  if (isLocked && item.unlockAt) {
    const parts = formatCountdownParts(item.unlockAt - now);
    const unlockDateLabel = new Date(item.unlockAt).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

    return (
      <motion.article
        layout="position"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        id={`canvas-${item.id}`}
        className={`aether-glass group relative flex flex-col justify-between overflow-hidden rounded-[26px] border transition-colors duration-200 ${
          highlighted
            ? 'border-amber-300/75 shadow-[0_0_32px_-8px_rgba(245,158,11,0.55)]'
            : 'border-amber-400/25 hover:border-amber-400/45'
        } ${className}`}
      >
        {/* Blurred background preview veil */}
        {item.mediaUrl && (
          <img
            src={item.mediaUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-500/[0.12] via-[#09090B]/75 to-emerald-500/[0.08] backdrop-blur-xl"
        />

        {/* Author Row */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-5 pt-4 pb-2">
          <button
            type="button"
            onClick={() => onOpenProfile(author.id)}
            className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer group/auth"
          >
            <OrbAvatar
              name={author.name}
              src={author.avatarUrl}
              tone="amber"
              size="sm"
              orbit
            />
            <div className="min-w-0">
              <p className="truncate font-display text-[13px] font-semibold text-zinc-100 group-hover/auth:underline">
                {author.name}
              </p>
              <p className="flex items-center gap-1.5 truncate text-[11px] text-zinc-400">
                <span className="font-mono text-amber-300">Time Capsule</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{item.kind}</span>
              </p>
            </div>
          </button>

          {isOwn && (
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              aria-label="Delete time capsule"
              title="Delete post"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Frosted Vault Countdown Core */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-7 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/35 bg-amber-400/15 text-amber-200 shadow-[0_0_28px_-6px_rgba(245,158,11,0.55)]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>

          <h3 className="mt-3.5 font-display text-lg font-semibold tracking-tight text-white [text-wrap:balance]">
            Sealed until {unlockDateLabel}
          </h3>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-zinc-300/85">
            {item.capsuleHint || 'This frame is locked inside an AETHER Time Capsule until its reveal window opens.'}
          </p>

          {/* Ticking Monospace Countdown Digits */}
          <div
            aria-label="Countdown until unlock"
            className="mt-4 grid grid-cols-4 gap-2 w-full max-w-[290px]"
          >
            {[
              { label: 'DAYS', val: parts.days },
              { label: 'HRS', val: parts.hours },
              { label: 'MIN', val: parts.mins },
              { label: 'SEC', val: parts.secs },
            ].map((cell) => (
              <div
                key={cell.label}
                className="rounded-xl border border-white/[0.12] bg-black/45 px-2 py-2 backdrop-blur-md"
              >
                <p className="font-mono text-base sm:text-lg font-semibold tabular-nums text-white">
                  {cell.val}
                </p>
                <p className="font-mono text-[9px] tracking-[0.12em] text-amber-300/85">
                  {cell.label}
                </p>
              </div>
            ))}
          </div>

          {isOwn && onUnlockCapsule && (
            <button
              type="button"
              onClick={() => {
                playChime('unlock');
                onUnlockCapsule(item.id);
              }}
              className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/12 px-3.5 text-[11px] font-medium text-amber-100 hover:bg-amber-400/22 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Unlock className="h-3 w-3" aria-hidden="true" />
              <span>Unlock early</span>
            </button>
          )}
        </div>

        {/* Bottom Actions Bar */}
        <div className="relative z-10 mx-5 flex items-center justify-between gap-2 border-t border-white/[0.09] py-2.5">
          <div className="flex items-center gap-0.5">
            <SparkButton
              count={item.sparks}
              active={item.sparkedByMe}
              onToggle={() => onSpark(item.id)}
              tone="amber"
            />
            <button
              type="button"
              onClick={() => onOpenComments(item)}
              aria-label={`Open comments (${item.comments.length})`}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-zinc-300 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            >
              <MessageSquare className="h-[14px] w-[14px]" aria-hidden="true" />
              <span className="font-mono text-[11px] tabular-nums">
                {formatCount(item.comments.length)}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleBeam}
              title={`Beam teaser to ${activeChatName} in Warp Chat`}
              className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                justBeamed
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/[0.11] bg-white/[0.05] text-zinc-100 hover:border-emerald-400/45 hover:bg-emerald-500/15 hover:text-emerald-200'
              }`}
            >
              {justBeamed ? (
                <>
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>Beamed</span>
                </>
              ) : (
                <>
                  <Clock className="h-3 w-3 text-amber-300" aria-hidden="true" />
                  <span>Beam Teaser</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(item.id)}
              aria-label={item.saved ? 'Remove bookmark' : 'Bookmark'}
              aria-pressed={item.saved}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                item.saved
                  ? 'text-amber-300 hover:bg-amber-400/10'
                  : 'text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200'
              }`}
            >
              <Bookmark
                className="h-3.5 w-3.5"
                fill={item.saved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </motion.article>
    );
  }

  /* 1. AUTO-PLAYING VERTICAL VIDEO LOOP CARD */
  if (item.kind === 'video' && item.mediaUrl) {
    return (
      <motion.article
        layout="position"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        id={`canvas-${item.id}`}
        className={`group relative flex min-h-[450px] flex-col overflow-hidden rounded-[26px] border bg-zinc-950 transition-colors duration-200 ${
          highlighted
            ? 'border-emerald-400/70 shadow-[0_0_32px_-8px_rgba(16,185,129,0.55)]'
            : 'border-white/[0.1] hover:border-white/[0.2]'
        } ${className}`}
      >
        <div className="absolute inset-0">
          <VideoLoopPlayer
            src={item.mediaUrl}
            alt={item.mediaAlt || item.title || 'Vertical cinema loop'}
            durationSec={item.durationSec}
            driftVariant={item.driftVariant}
            soundscape={item.soundscape}
            audioLabel={item.audioLabel}
            showTimecode={false}
          />
        </div>

        {/* Top Left Author Overlay */}
        <div className="relative z-20 flex items-center justify-between gap-2 p-3.5 pr-24 pointer-events-none">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenProfile(author.id);
            }}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full pr-2 text-left transition-opacity hover:opacity-90 cursor-pointer"
          >
            <OrbAvatar
              name={author.name}
              src={author.avatarUrl}
              tone={author.ringTone}
              size="sm"
              orbit
            />
            <span className="min-w-0 drop-shadow-sm">
              <span className="block truncate font-display text-xs font-semibold text-white">
                {author.name}
              </span>
              <span className="block truncate font-mono text-[10px] text-white/75">
                {formatRelativeTime(item.createdAt)} · {item.vibeLabel}
              </span>
            </span>
          </button>
        </div>

        {/* Spacer opens Cinema theater on double/single click */}
        <button
          type="button"
          onClick={() => onOpenCinema(item.id)}
          aria-label={`Open ${item.title || 'video'} in Cinema mode`}
          className="relative z-10 flex-1 w-full cursor-pointer flex items-center justify-center group/expand"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-[11px] font-medium text-white opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover/expand:opacity-100">
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            <span>Open in Cinema</span>
          </span>
        </button>

        {/* Bottom Caption + Actions over scrim */}
        <div className="relative z-20 p-4 pt-6 space-y-3">
          <div>
            {item.title && (
              <h3 className="font-display text-lg font-semibold leading-snug tracking-tight text-white drop-shadow-sm [text-wrap:balance]">
                {item.title}
              </h3>
            )}
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-200/90">
              {item.body}
            </p>
            {item.audioLabel && (
              <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[10.5px] text-emerald-300/95">
                <Music2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.audioLabel}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-1 border-t border-white/12 pt-2.5">
            <div className="flex items-center gap-0.5">
              <SparkButton
                count={item.sparks}
                active={item.sparkedByMe}
                onToggle={() => onSpark(item.id)}
                tone="amber"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenComments(item);
                }}
                aria-label={`Comments (${item.comments.length})`}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl px-2 text-zinc-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <MessageSquare className="h-[14px] w-[14px]" aria-hidden="true" />
                <span className="font-mono text-[11px] tabular-nums">
                  {formatCount(item.comments.length)}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleBeam}
                title={`Beam to ${activeChatName} in Warp Chat`}
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-medium backdrop-blur-md transition-all whitespace-nowrap cursor-pointer ${
                  justBeamed
                    ? 'border-emerald-400/70 bg-emerald-500/30 text-emerald-100'
                    : 'border-white/18 bg-white/10 text-white hover:border-emerald-400/50 hover:bg-emerald-500/20 hover:text-emerald-200'
                }`}
              >
                {justBeamed ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Beamed</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3 w-3" aria-hidden="true" />
                    <span>Beam</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(item.id);
                }}
                aria-label={item.saved ? 'Remove bookmark' : 'Bookmark'}
                aria-pressed={item.saved}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  item.saved
                    ? 'text-amber-300 bg-amber-400/15'
                    : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Bookmark
                  className="h-3.5 w-3.5"
                  fill={item.saved ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </motion.article>
    );
  }

  /* 2. IMMERSIVE PHOTO CARD & 3. PURE THOUGHT CARD */
  const isThought = item.kind === 'thought';

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      id={`canvas-${item.id}`}
      className={`aether-glass group relative flex flex-col justify-between overflow-hidden rounded-[26px] border transition-colors duration-200 ${
        highlighted
          ? 'border-emerald-400/70 shadow-[0_0_32px_-8px_rgba(16,185,129,0.5)]'
          : 'border-white/[0.08] hover:border-white/[0.17]'
      } ${className}`}
    >
      {/* Restrained directional ambient wash on Short Thought & Poll cards */}
      {(isThought || item.kind === 'poll') && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tone.softWash}`}
        />
      )}

      <div className="relative z-10 flex flex-1 flex-col">
        {/* Photo Media Slot */}
        {item.mediaUrl && (
          <div className="p-2 pb-0">
            <div className="overflow-hidden rounded-[19px]">
              <ResilientImage
                src={item.mediaUrl}
                alt={item.mediaAlt || item.title || `Photo by ${author.name}`}
                cropEdge={item.cropEdge}
                className={`w-full object-cover ${imageHeightClass}`}
                onClick={() => onOpenLightbox(item, author.name)}
              />
            </div>
          </div>
        )}

        {/* Unboxed Author + Inline Vibe Metadata */}
        <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-2">
          <button
            type="button"
            onClick={() => onOpenProfile(author.id)}
            className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer group/auth"
          >
            <OrbAvatar
              name={author.name}
              src={author.avatarUrl}
              tone={author.ringTone}
              size="sm"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-[13px] font-semibold text-zinc-100 group-hover/auth:underline">
                {author.name}
              </p>
              <p className="flex items-center gap-1.5 truncate text-[11px] text-zinc-400">
                <span className="font-mono tabular-nums">
                  {formatRelativeTime(item.createdAt)}
                </span>
                {item.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{item.location}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className={tone.text}>{item.vibeLabel}</span>
              </p>
            </div>
          </button>

          {isOwn && (
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              aria-label="Delete post"
              title="Delete post"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Title & Body Copy */}
        <div
          className={`flex-1 px-5 pb-4 ${
            isThought ? 'flex flex-col justify-center py-4' : 'pt-1'
          }`}
        >
          {item.title && (
            <h3
              className={`font-display font-semibold tracking-tight text-white [text-wrap:balance] ${
                isThought
                  ? 'text-xl sm:text-[22px] leading-snug'
                  : 'text-[17px] sm:text-[18px] leading-snug'
              }`}
            >
              {item.title}
            </h3>
          )}
          {item.body && (!item.poll || item.body !== item.title) && (
            <p
              className={`whitespace-pre-line leading-relaxed text-zinc-300/90 ${
                item.title ? 'mt-2' : ''
              } ${isThought ? 'text-[15px] leading-[1.68]' : 'text-[13.5px]'}`}
            >
              {item.body}
            </p>
          )}

          {/* Interactive Live Poll Bars */}
          {item.poll && (
            <div className="mt-3.5 space-y-2">
              {(() => {
                const totalVotes = item.poll.options.reduce(
                  (sum, o) => sum + o.votes,
                  0,
                );
                const hasVoted = Boolean(item.poll.votedOptionId);
                return (
                  <>
                    {item.poll.options.map((opt) => {
                      const selected = item.poll?.votedOptionId === opt.id;
                      const pct =
                        totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playChime('spark');
                            onVotePoll?.(item.id, opt.id);
                          }}
                          className={`relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer ${
                            selected
                              ? 'border-emerald-400/55 bg-emerald-500/[0.12] text-white'
                              : 'border-white/[0.09] bg-white/[0.03] text-zinc-200 hover:border-white/[0.18] hover:bg-white/[0.06]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            style={{ width: hasVoted ? `${Math.max(4, pct)}%` : '0%' }}
                            className={`pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-500 ${
                              selected ? 'bg-emerald-400/20' : 'bg-white/[0.06]'
                            }`}
                          />
                          <span className="relative z-10 flex min-w-0 items-center gap-2 font-medium">
                            {selected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                            )}
                            <span className="truncate">{opt.label}</span>
                          </span>
                          <span className="relative z-10 shrink-0 font-mono text-[10.5px] tabular-nums text-zinc-300">
                            {hasVoted ? `${pct}%` : `${opt.votes}`}
                          </span>
                        </button>
                      );
                    })}
                    <p className="pt-0.5 font-mono text-[10px] tabular-nums text-zinc-500">
                      {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'} · {item.poll.closesLabel}
                    </p>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Interactive Bar */}
      <div className="relative z-10 mx-5 flex items-center justify-between gap-2 border-t border-white/[0.07] py-2.5">
        <div className="flex items-center gap-0.5">
          <SparkButton
            count={item.sparks}
            active={item.sparkedByMe}
            onToggle={() => onSpark(item.id)}
            tone={isThought ? 'emerald' : 'amber'}
          />

          <button
            type="button"
            onClick={() => onOpenComments(item)}
            aria-label={`Open comments (${item.comments.length})`}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-zinc-400 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
          >
            <MessageSquare className="h-[14px] w-[14px]" aria-hidden="true" />
            <span className="font-mono text-[11px] tabular-nums">
              {formatCount(item.comments.length)}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleBeam}
            title={`Beam to ${activeChatName} in Warp Chat`}
            className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
              justBeamed
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-white/[0.09] bg-white/[0.04] text-zinc-200 hover:border-emerald-400/45 hover:bg-emerald-500/15 hover:text-emerald-200'
            }`}
          >
            {justBeamed ? (
              <>
                <Check className="h-3 w-3" aria-hidden="true" />
                <span>Beamed</span>
              </>
            ) : (
              <>
                <Send className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                <span>Beam to Chat</span>
                {item.beams > 0 && (
                  <span className="hidden sm:inline font-mono text-[10px] tabular-nums text-zinc-400">
                    {formatCount(item.beams)}
                  </span>
                )}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(item.id)}
            aria-label={item.saved ? 'Remove bookmark' : 'Bookmark'}
            aria-pressed={item.saved}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors cursor-pointer ${
              item.saved
                ? 'text-amber-300 hover:bg-amber-400/10'
                : 'text-zinc-500 hover:bg-white/[0.07] hover:text-zinc-200'
            }`}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={item.saved ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
