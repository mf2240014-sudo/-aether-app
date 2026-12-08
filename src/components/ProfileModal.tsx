import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Bookmark,
  Film,
  LogIn,
  LogOut,
  MessageSquare,
  RotateCcw,
  X,
  Zap,
} from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import type { CanvasItem, RadarPerson } from '../types/aether';
import { formatCount, formatRelativeTime } from '../utils/url';
import { OrbAvatar } from './OrbAvatar';

interface ProfileModalProps {
  person: RadarPerson | null;
  isSelf: boolean;
  isAuthenticated?: boolean;
  items: CanvasItem[];
  savedCount: number;
  onClose: () => void;
  onMessageInWarp: (personId: string) => void;
  onOpenSavedFilter: () => void;
  onSelectItem: (item: CanvasItem) => void;
  onResetDemo?: () => void;
  onSignOut?: () => void;
  onOpenAuth?: () => void;
}

export function ProfileModal({
  person,
  isSelf,
  isAuthenticated = false,
  items,
  savedCount,
  onClose,
  onMessageInWarp,
  onOpenSavedFilter,
  onSelectItem,
  onResetDemo,
  onSignOut,
  onOpenAuth,
}: ProfileModalProps) {
  useEffect(() => {
    if (!person) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [person, onClose]);

  const totalSparks = items.reduce((acc, it) => acc + it.sparks, 0);
  const style = person ? RING_STYLES[person.ringTone] : RING_STYLES.emerald;

  return (
    <AnimatePresence>
      {person && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`${person.name} profile`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-md"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="aether-glass-strong relative z-10 flex max-h-[86vh] w-full max-w-lg flex-col overflow-hidden rounded-[28px] border border-white/[0.14]"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b ${style.softWash}`}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              className="absolute right-4 top-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="aether-scroll relative z-10 overflow-y-auto p-6">
              {/* Identity Header */}
              <div className="flex items-start gap-4 pr-8">
                <OrbAvatar
                  name={person.name}
                  src={person.avatarUrl}
                  tone={person.ringTone}
                  size="xl"
                  orbit
                  orbitFast={Boolean(person.isLiveAudio)}
                  glow
                />
                <div className="min-w-0 pt-0.5">
                  <h2 className="truncate font-display text-xl font-semibold tracking-tight text-white">
                    {person.name}
                  </h2>
                  <p className="truncate text-xs text-zinc-400">
                    @{person.handle} · {person.role} · {person.city}
                  </p>
                  {isSelf && (
                    <p className="mt-0.5 truncate font-mono text-[10.5px] text-zinc-500">
                      {isAuthenticated && person.email
                        ? person.email
                        : 'Guest Demo Mode · Local preview'}
                    </p>
                  )}
                  <p className="mt-2 flex items-center gap-1.5 text-xs">
                    {person.isLiveAudio && (
                      <span
                        aria-hidden="true"
                        className="inline-flex h-2.5 items-end gap-[1.5px] shrink-0"
                      >
                        <span className={`eq-bar h-full w-[1.5px] rounded-full ${style.dot}`} />
                        <span
                          className={`eq-bar h-full w-[1.5px] rounded-full ${style.dot}`}
                          style={{ animationDelay: '160ms' }}
                        />
                        <span
                          className={`eq-bar h-full w-[1.5px] rounded-full ${style.dot}`}
                          style={{ animationDelay: '320ms' }}
                        />
                      </span>
                    )}
                    <span className={`font-medium ${style.text}`}>{person.statusLabel}</span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className="truncate text-zinc-300">{person.statusDetail}</span>
                  </p>
                </div>
              </div>

              <p className="mt-4 text-[13.5px] leading-relaxed text-zinc-300">
                {person.bio}
              </p>

              {/* Inline Stats + Action Row */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-white/[0.08] py-3.5">
                <div className="flex items-center gap-5 text-xs">
                  <div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-white">
                      {items.length}
                    </span>{' '}
                    <span className="text-zinc-400">
                      {items.length === 1 ? 'card' : 'cards'}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-white">
                      {formatCount(totalSparks)}
                    </span>{' '}
                    <span className="text-zinc-400">sparks</span>
                  </div>
                  {isSelf && (
                    <div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-white">
                        {savedCount}
                      </span>{' '}
                      <span className="text-zinc-400">saved</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {isSelf ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenSavedFilter();
                          onClose();
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 text-xs font-medium text-white hover:bg-white/[0.12] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Bookmark className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                        <span>View Saved</span>
                      </button>
                      {isAuthenticated && onSignOut ? (
                        <button
                          type="button"
                          onClick={() => {
                            onSignOut();
                            onClose();
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/12 px-3 text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Log Out</span>
                        </button>
                      ) : (
                        <>
                          {onOpenAuth && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenAuth();
                              }}
                              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-emerald-400 px-3 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Sign In</span>
                            </button>
                          )}
                          {onResetDemo && (
                            <button
                              type="button"
                              onClick={() => {
                                onResetDemo();
                                onClose();
                              }}
                              title="Restore sample canvas data"
                              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/[0.08] px-2.5 text-[11px] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              <span>Reset</span>
                            </button>
                          )}
                        </>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onMessageInWarp(person.id);
                        onClose();
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Warp Message</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Published Cards */}
              <div className="mt-5">
                <h3 className="mb-3 font-display text-xs font-semibold tracking-wide text-zinc-400">
                  Recent on Smart Canvas
                </h3>
                {items.length === 0 ? (
                  <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 text-center text-xs text-zinc-400">
                    No cards published yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {items.map((it) => {
                      const itTone = RING_STYLES[it.vibeTone];
                      return (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => {
                            onSelectItem(it);
                            onClose();
                          }}
                          className="group flex w-full items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-2.5 text-left hover:border-white/[0.16] hover:bg-white/[0.05] transition-colors cursor-pointer"
                        >
                          {it.mediaUrl && (
                            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                              <img
                                src={it.mediaUrl}
                                alt={it.mediaAlt || it.title || 'Card preview'}
                                referrerPolicy="no-referrer"
                                className={`h-full w-full object-cover ${
                                  it.cropEdge ? 'scale-[1.08]' : ''
                                }`}
                              />
                              {it.kind === 'video' && (
                                <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                                  <Film className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                                </span>
                              )}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[10.5px] text-zinc-400">
                              <span className="capitalize">{it.kind}</span> ·{' '}
                              <span className={itTone.text}>{it.vibeLabel}</span> ·{' '}
                              <span className="font-mono tabular-nums">
                                {formatRelativeTime(it.createdAt)}
                              </span>
                            </p>
                            <p className="mt-0.5 truncate font-display text-sm font-semibold text-white">
                              {it.title || it.body}
                            </p>
                            {it.title && (
                              <p className="truncate text-xs text-zinc-400">{it.body}</p>
                            )}
                          </div>

                          <div className="flex shrink-0 flex-col items-end gap-1 pl-1">
                            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] tabular-nums text-zinc-400">
                              <Zap className="h-3 w-3 text-amber-300" aria-hidden="true" />
                              {formatCount(it.sparks)}
                            </span>
                            <ArrowUpRight
                              className="h-3.5 w-3.5 text-zinc-500 group-hover:text-white transition-colors"
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
