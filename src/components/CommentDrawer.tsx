import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Film, MessageSquare, Send, Trash2, X, Zap } from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import type { CanvasItem, RadarPerson } from '../types/aether';
import { playChime } from '../utils/audio';
import { formatCount, formatRelativeTime } from '../utils/url';
import { OrbAvatar } from './OrbAvatar';

interface CommentDrawerProps {
  item: CanvasItem | null;
  peopleById: Record<string, RadarPerson>;
  selfId: string;
  activeChatName: string;
  onClose: () => void;
  onAddComment: (itemId: string, text: string) => void;
  onSparkComment: (itemId: string, commentId: string) => void;
  onDeleteComment: (itemId: string, commentId: string) => void;
  onBeamToChat: (item: CanvasItem) => void;
  onOpenProfile: (personId: string) => void;
}

export function CommentDrawer({
  item,
  peopleById,
  selfId,
  activeChatName,
  onClose,
  onAddComment,
  onSparkComment,
  onDeleteComment,
  onBeamToChat,
  onOpenProfile,
}: CommentDrawerProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!item) return;
    setDraft('');
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 140);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [item?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (listRef.current && item) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [item?.comments.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    const trimmed = draft.trim();
    if (!trimmed) return;
    playChime('send');
    onAddComment(item.id, trimmed);
    setDraft('');
  };

  const author = item ? peopleById[item.authorId] : undefined;
  const self = peopleById[selfId];
  const vibeStyle = item ? RING_STYLES[item.vibeTone] : RING_STYLES.emerald;

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch"
          role="dialog"
          aria-modal="true"
          aria-label={`Comments on ${item.title || 'post'}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ opacity: 0, x: 40, y: 24 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 40, y: 24 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="aether-glass-strong relative z-10 flex max-h-[86vh] w-full flex-col overflow-hidden rounded-t-[28px] border border-white/[0.12] sm:h-full sm:max-h-none sm:w-[420px] sm:rounded-l-[28px] sm:rounded-tr-none sm:border-r-0"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-baseline gap-2.5 min-w-0">
                <h2 className="font-display text-base font-semibold tracking-tight text-white">
                  Responses
                </h2>
                <span className="font-mono text-xs tabular-nums text-zinc-400">
                  {formatCount(item.comments.length)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onBeamToChat(item)}
                  title={`Beam to ${activeChatName} in Warp Chat`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 text-[11px] font-medium text-zinc-200 hover:border-emerald-400/50 hover:bg-emerald-500/15 hover:text-emerald-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                  <span>Beam</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close responses drawer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Compact Post Context Preview */}
            <div className="flex items-start gap-3 border-b border-white/[0.07] bg-white/[0.025] px-5 py-3.5">
              {item.mediaUrl && (
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-zinc-900">
                  <img
                    src={item.mediaUrl}
                    alt={item.mediaAlt || item.title || 'Post preview'}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover ${
                      item.cropEdge ? 'scale-[1.08]' : ''
                    }`}
                  />
                  {item.kind === 'video' && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <Film className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    </span>
                  )}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] text-zinc-400">
                  <span className="font-medium text-zinc-200">
                    {author?.name || 'Member'}
                  </span>{' '}
                  · <span className={vibeStyle.text}>{item.vibeLabel}</span> ·{' '}
                  <span className="font-mono tabular-nums">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </p>
                {item.title && (
                  <p className="mt-0.5 line-clamp-1 font-display text-sm font-semibold text-white">
                    {item.title}
                  </p>
                )}
                <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-zinc-300/90">
                  {item.body}
                </p>
              </div>
            </div>

            {/* Comments List */}
            <div
              ref={listRef}
              className="aether-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4"
            >
              {item.comments.length === 0 ? (
                <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center px-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-zinc-400">
                    <MessageSquare className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-3 font-display text-sm font-semibold text-white">
                    Start the conversation
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Drop a thoughtful note below or beam this card straight into Warp Chat.
                  </p>
                </div>
              ) : (
                item.comments.map((cm) => {
                  const cmAuthor = peopleById[cm.authorId];
                  const displayName = cmAuthor?.name || cm.authorName || 'Member';
                  const displayAvatar = cmAuthor?.avatarUrl || cm.authorAvatar;
                  const isOwnComment = cm.authorId === selfId;
                  return (
                    <motion.div
                      key={cm.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className="group flex items-start gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (cmAuthor) {
                            onClose();
                            onOpenProfile(cmAuthor.id);
                          }
                        }}
                        className="shrink-0 cursor-pointer"
                        aria-label={`View ${displayName} profile`}
                      >
                        <OrbAvatar
                          name={displayName}
                          src={displayAvatar}
                          tone={cmAuthor?.ringTone || 'emerald'}
                          size="sm"
                        />
                      </button>

                      <div className="min-w-0 flex-1 rounded-2xl border border-white/[0.07] bg-white/[0.035] px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (cmAuthor) {
                                  onClose();
                                  onOpenProfile(cmAuthor.id);
                                }
                              }}
                              className="truncate font-display text-xs font-semibold text-zinc-100 hover:underline cursor-pointer"
                            >
                              {displayName}
                            </button>
                            <span className="font-mono text-[10px] tabular-nums text-zinc-500">
                              {formatRelativeTime(cm.createdAt)}
                            </span>
                          </div>

                          {isOwnComment && (
                            <button
                              type="button"
                              onClick={() => onDeleteComment(item.id, cm.id)}
                              aria-label="Delete comment"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 opacity-70 hover:bg-rose-500/15 hover:text-rose-300 hover:opacity-100 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>

                        <p className="mt-1 whitespace-pre-line break-words text-[13px] leading-relaxed text-zinc-200">
                          {cm.text}
                        </p>

                        <div className="mt-2 flex items-center">
                          <button
                            type="button"
                            onClick={() => {
                              if (!cm.sparkedByMe) playChime('spark');
                              onSparkComment(item.id, cm.id);
                            }}
                            aria-pressed={cm.sparkedByMe}
                            className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] transition-colors cursor-pointer ${
                              cm.sparkedByMe
                                ? 'bg-amber-400/15 text-amber-300'
                                : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                            }`}
                          >
                            <Zap
                              className="h-3 w-3"
                              fill={cm.sparkedByMe ? 'currentColor' : 'none'}
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[10px] tabular-nums">
                              {cm.sparks}
                            </span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>

            {/* Reply Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2.5 border-t border-white/[0.08] bg-black/25 px-4 py-3.5"
            >
              {self && (
                <OrbAvatar
                  name={self.name}
                  src={self.avatarUrl}
                  tone={self.ringTone}
                  size="sm"
                />
              )}
              <label htmlFor="comment-drawer-input" className="sr-only">
                Add a response
              </label>
              <input
                ref={inputRef}
                id="comment-drawer-input"
                type="text"
                maxLength={320}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a response..."
                className="h-10 min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-black/45 px-3.5 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Post response"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-[#05140E] hover:bg-emerald-300 disabled:opacity-35 transition-colors cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
