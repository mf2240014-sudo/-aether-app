import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Film,
  Mic,
  Pause,
  Phone,
  Play,
  Send,
  Square,
  Video,
  X,
} from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import type { RadarPerson, WarpMessage } from '../types/aether';
import {
  generateWaveformBars,
  playChime,
  startVoicePlaybackTone,
} from '../utils/audio';
import { formatRelativeTime } from '../utils/url';
import { OrbAvatar } from './OrbAvatar';

interface AudioBubbleProps {
  message: Extract<WarpMessage, { type: 'audio' }>;
  isMe: boolean;
}

function AudioWaveformBubble({ message, isMe }: AudioBubbleProps) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1
  const stopToneRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!playing) {
      stopToneRef.current?.();
      stopToneRef.current = null;
      return;
    }

    stopToneRef.current = startVoicePlaybackTone();
    const totalMs = Math.max(2500, message.durationSec * 650);
    const start = Date.now() - progress * totalMs;

    const id = window.setInterval(() => {
      const ratio = (Date.now() - start) / totalMs;
      if (ratio >= 1) {
        setProgress(0);
        setPlaying(false);
      } else {
        setProgress(ratio);
      }
    }, 50);

    return () => {
      window.clearInterval(id);
      stopToneRef.current?.();
      stopToneRef.current = null;
    };
  }, [playing, message.durationSec]); // eslint-disable-line react-hooks/exhaustive-deps

  const remaining = Math.max(
    0,
    Math.ceil(message.durationSec * (1 - progress)),
  );

  return (
    <div
      className={`w-full max-w-[260px] rounded-2xl border px-3 py-2.5 ${
        isMe
          ? 'border-emerald-400/25 bg-emerald-500/[0.14] text-emerald-50'
          : 'border-white/[0.09] bg-white/[0.05] text-zinc-100'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause voice note' : 'Play voice note'}
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
            isMe
              ? 'bg-emerald-400 text-[#05140E] hover:bg-emerald-300'
              : 'bg-white/14 text-white hover:bg-white/22'
          }`}
        >
          {playing ? (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5 translate-x-[1px]" aria-hidden="true" />
          )}
        </button>

        {/* Animated interactive waveform bars */}
        <div
          className="flex h-7 flex-1 items-center gap-[2px] cursor-pointer"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            setProgress(ratio);
            setPlaying(true);
          }}
          role="slider"
          tabIndex={0}
          aria-label="Audio waveform progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          {message.bars.map((height, idx) => {
            const filled = idx / message.bars.length <= progress;
            return (
              <span
                key={idx}
                style={{
                  height: `${Math.max(18, height)}%`,
                  animationDelay: playing ? `${(idx % 6) * 90}ms` : undefined,
                }}
                className={`w-[2.5px] flex-1 rounded-full transition-colors duration-100 ${
                  filled
                    ? isMe
                      ? 'bg-amber-300'
                      : 'bg-emerald-400'
                    : isMe
                      ? 'bg-emerald-200/35'
                      : 'bg-zinc-400/35'
                } ${playing ? 'eq-bar' : ''}`}
              />
            );
          })}
        </div>

        <span className="shrink-0 font-mono text-[10px] tabular-nums opacity-80">
          0:{String(playing ? remaining : message.durationSec).padStart(2, '0')}
        </span>
      </div>
      {message.label && (
        <p className="mt-1.5 pl-10 font-mono text-[9.5px] opacity-65 truncate">
          {message.label}
        </p>
      )}
    </div>
  );
}

const BEAM_REACTIONS = ['Love', 'Fire', 'Saved'] as const;

interface WarpChatDockProps {
  friends: RadarPerson[];
  activeFriendId: string;
  selfId: string;
  messages: WarpMessage[];
  unreadByFriend: Record<string, number>;
  isTyping: boolean;
  beamFlashKey: number;
  mobileOpen: boolean;
  desktopVisible: boolean;
  onSelectFriend: (id: string) => void;
  onSendText: (friendId: string, text: string) => void;
  onSendAudio: (friendId: string, durationSec: number, bars: number[]) => void;
  onReactBeam: (friendId: string, messageId: string, reaction: string) => void;
  onOpenBeamedItem: (itemId: string) => void;
  onStartDirectCall: (friend: RadarPerson, mode: 'audio' | 'video') => void;
  onCloseMobile: () => void;
  onToggleDesktop: () => void;
}

export function WarpChatDock({
  friends,
  activeFriendId,
  selfId,
  messages,
  unreadByFriend,
  isTyping,
  beamFlashKey,
  mobileOpen,
  desktopVisible,
  onSelectFriend,
  onSendText,
  onSendAudio,
  onReactBeam,
  onOpenBeamedItem,
  onStartDirectCall,
  onCloseMobile,
  onToggleDesktop,
}: WarpChatDockProps) {
  const [draft, setDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [flashing, setFlashing] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const recTimerRef = useRef<number | null>(null);

  const activeFriend =
    friends.find((f) => f.id === activeFriendId) ?? friends[0];
  const tone = RING_STYLES[activeFriend?.ringTone ?? 'emerald'];

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length, activeFriendId, isTyping]);

  useEffect(() => {
    if (beamFlashKey === 0) return;
    setFlashing(true);
    const t = window.setTimeout(() => setFlashing(false), 900);
    return () => window.clearTimeout(t);
  }, [beamFlashKey]);

  useEffect(() => {
    return () => {
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !activeFriend) return;
    playChime('send');
    onSendText(activeFriend.id, trimmed);
    setDraft('');
  };

  const startRecording = () => {
    playChime('record');
    setRecording(true);
    setRecSec(1);
    recTimerRef.current = window.setInterval(() => {
      setRecSec((s) => (s >= 45 ? 45 : s + 1));
    }, 1000);
  };

  const cancelRecording = () => {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    setRecording(false);
    setRecSec(0);
  };

  const finishAndSendRecording = () => {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    const dur = Math.max(2, recSec);
    setRecording(false);
    setRecSec(0);
    if (activeFriend) {
      playChime('send');
      onSendAudio(activeFriend.id, dur, generateWaveformBars(26, Date.now()));
    }
  };

  if (!activeFriend) return null;

  const dockBody = (isDrawer: boolean) => (
    <div
      className={`flex h-full flex-col overflow-hidden ${
        isDrawer
          ? 'bg-[#0B0B0F] sm:aether-glass rounded-none border-0 sm:rounded-l-[28px] sm:border sm:border-r-0 sm:border-white/[0.1]'
          : 'aether-glass rounded-[26px] border border-white/[0.09]'
      } ${flashing ? 'warp-beam-flash sm:border-emerald-400/50' : ''}`}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-3.5 sm:px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {isDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Back to feed"
              className="sm:hidden inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-white/[0.1] bg-white/[0.05] px-2.5 text-xs font-medium text-zinc-100 active:bg-white/[0.14] hover:bg-white/[0.1] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold tracking-tight text-white truncate">
              Warp Chat
            </h2>
            <p className="text-[11px] text-zinc-400 truncate">
              Beam any card or drop a waveform
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={isDrawer ? onCloseMobile : onToggleDesktop}
          aria-label="Close Warp Chat"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Horizontal Friend Channel Switcher */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-white/[0.06] px-3.5 py-2.5">
        {friends.map((f) => {
          const selected = f.id === activeFriend.id;
          const unread = unreadByFriend[f.id] ?? 0;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onSelectFriend(f.id)}
              title={`${f.name} · ${f.statusLabel}`}
              className={`relative flex shrink-0 items-center gap-2 rounded-full p-1 pr-2.5 text-left transition-all cursor-pointer ${
                selected
                  ? 'bg-white/[0.11] text-white'
                  : 'opacity-65 hover:opacity-100 hover:bg-white/[0.05] text-zinc-300'
              }`}
            >
              <OrbAvatar
                name={f.name}
                src={f.avatarUrl}
                tone={f.ringTone}
                size="xs"
                orbit={selected}
              />
              <span className="font-display text-[11.5px] font-medium whitespace-nowrap">
                {f.name.split(' ')[0]}
              </span>
              {unread > 0 && !selected && (
                <span
                  aria-label={`${unread} unread`}
                  className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Friend Context Strip with Audio & Video Warp Call Buttons */}
      <div className="flex items-center justify-between gap-2 bg-white/[0.02] px-4 py-2 text-[11px] border-b border-white/[0.05]">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="font-display font-semibold text-zinc-100 truncate">
            {activeFriend.name}
          </span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span className={`truncate ${tone.text}`}>{activeFriend.statusLabel}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onStartDirectCall(activeFriend, 'audio')}
            aria-label={`Start audio call with ${activeFriend.name}`}
            title={`Audio call ${activeFriend.name.split(' ')[0]}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-200 hover:border-emerald-400/45 hover:bg-emerald-500/15 hover:text-emerald-200 transition-colors cursor-pointer"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onStartDirectCall(activeFriend, 'video')}
            aria-label={`Start video call with ${activeFriend.name}`}
            title={`Video call ${activeFriend.name.split(' ')[0]}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-200 hover:border-emerald-400/45 hover:bg-emerald-500/15 hover:text-emerald-200 transition-colors cursor-pointer"
          >
            <Video className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Message Stream */}
      <div
        ref={listRef}
        className="aether-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3.5"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <OrbAvatar
              name={activeFriend.name}
              src={activeFriend.avatarUrl}
              tone={activeFriend.ringTone}
              size="lg"
              orbit
              glow
            />
            <p className="mt-3 font-display text-sm font-semibold text-white">
              Direct warp with {activeFriend.name.split(' ')[0]}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Send a message, record a voice waveform, or click Beam on any canvas card.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === selfId;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                {msg.type === 'text' && (
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed break-words ${
                      isMe
                        ? 'border border-emerald-400/25 bg-emerald-500/[0.16] text-emerald-50'
                        : 'border border-white/[0.08] bg-white/[0.06] text-zinc-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                )}

                {msg.type === 'audio' && (
                  <AudioWaveformBubble message={msg} isMe={isMe} />
                )}

                {msg.type === 'beam' && (
                  <div className="w-full max-w-[274px] overflow-hidden rounded-2xl border border-emerald-400/25 bg-zinc-950/85 shadow-lg">
                    <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] bg-emerald-500/[0.08] px-3 py-1.5 text-[10px]">
                      <span className="font-mono text-emerald-300">
                        {msg.beam.kind === 'plan'
                          ? 'Beamed hangout plan'
                          : msg.beam.kind === 'pod'
                            ? 'Beamed pod'
                            : `Beamed ${msg.beam.kind}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenBeamedItem(msg.beam.itemId)}
                        className="inline-flex items-center gap-0.5 font-medium text-zinc-200 hover:text-white cursor-pointer"
                      >
                        <span>Open</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenBeamedItem(msg.beam.itemId)}
                      className="block w-full text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      {msg.beam.mediaUrl && (
                        <div className="relative h-28 w-full overflow-hidden bg-zinc-900">
                          <img
                            src={msg.beam.mediaUrl}
                            alt={msg.beam.title || 'Beamed preview'}
                            referrerPolicy="no-referrer"
                            className={`h-full w-full object-cover ${
                              msg.beam.cropEdge ? 'scale-[1.08]' : ''
                            }`}
                          />
                          {msg.beam.kind === 'video' && (
                            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/65 px-1.5 py-0.5 font-mono text-[9.5px] text-white backdrop-blur-sm">
                              <Film className="h-2.5 w-2.5 text-emerald-300" aria-hidden="true" />
                              0:{String(msg.beam.durationSec ?? 16).padStart(2, '0')}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="p-3">
                        <p className="text-[10.5px] text-zinc-400">
                          {msg.beam.authorName} ·{' '}
                          <span className={RING_STYLES[msg.beam.vibeTone].text}>
                            {msg.beam.vibeLabel}
                          </span>
                        </p>
                        {msg.beam.title && (
                          <p className="mt-0.5 line-clamp-1 font-display text-xs font-semibold text-white">
                            {msg.beam.title}
                          </p>
                        )}
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-zinc-300">
                          {msg.beam.excerpt}
                        </p>
                      </div>
                    </button>

                    {msg.note && (
                      <p className="border-t border-white/[0.06] px-3 py-2 text-xs text-zinc-200">
                        {msg.note}
                      </p>
                    )}

                    {/* Quick inline chat reactions on beamed card */}
                    <div className="flex items-center gap-1 border-t border-white/[0.06] px-2.5 py-1.5">
                      {BEAM_REACTIONS.map((rx) => {
                        const selected = msg.reaction === rx;
                        return (
                          <button
                            key={rx}
                            type="button"
                            onClick={() => onReactBeam(activeFriend.id, msg.id, rx)}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                              selected
                                ? 'bg-amber-400/20 text-amber-200'
                                : 'text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100'
                            }`}
                          >
                            {rx}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <span className="mt-1 px-1 font-mono text-[9.5px] tabular-nums text-zinc-500">
                  {formatRelativeTime(msg.createdAt)}
                </span>
              </motion.div>
            );
          })
        )}

        {/* Live Typing Indicator */}
        {isTyping && (
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <div className="inline-flex items-center gap-1 rounded-2xl border border-white/[0.08] bg-white/[0.05] px-3 py-2">
              <span
                className="eq-bar h-2 w-1 rounded-full bg-emerald-400"
                style={{ animationDelay: '0ms' }}
              />
              <span
                className="eq-bar h-2 w-1 rounded-full bg-emerald-400"
                style={{ animationDelay: '150ms' }}
              />
              <span
                className="eq-bar h-2 w-1 rounded-full bg-emerald-400"
                style={{ animationDelay: '300ms' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Composer Bar: Instant Text + Live Voice Waveform Recorder */}
      <div className="border-t border-white/[0.07] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {recording ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/[0.12] px-3 py-2">
            <button
              type="button"
              onClick={cancelRecording}
              aria-label="Cancel voice note"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <div className="flex h-5 flex-1 items-end justify-center gap-[2.5px]" aria-hidden="true">
              {Array.from({ length: 16 }).map((_, i) => (
                <span
                  key={i}
                  className="eq-bar h-full w-[2px] rounded-full bg-emerald-300"
                  style={{ animationDelay: `${(i % 7) * 95}ms` }}
                />
              ))}
            </div>

            <span className="font-mono text-[11px] tabular-nums text-emerald-200">
              0:{String(recSec).padStart(2, '0')}
            </span>

            <button
              type="button"
              onClick={finishAndSendRecording}
              aria-label="Send voice note"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-400 text-[#06130E] hover:bg-emerald-300 cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
            <label htmlFor="warp-chat-input" className="sr-only">
              Message {activeFriend.name}
            </label>
            <input
              id="warp-chat-input"
              type="text"
              maxLength={400}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Warp ${activeFriend.name.split(' ')[0]}...`}
              className="h-10 flex-1 min-w-0 rounded-xl border border-white/[0.08] bg-black/40 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
            />
            <button
              type="button"
              onClick={startRecording}
              aria-label="Record voice note"
              title="Record animated audio waveform"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1] hover:text-emerald-300 transition-colors cursor-pointer"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-[#05140E] hover:bg-emerald-400 disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Split-Screen Desktop Warp Chat Dock */}
      {desktopVisible && (
        <aside
          aria-label="Warp Chat dock"
          className="hidden xl:block w-[352px] 2xl:w-[378px] shrink-0"
        >
          <div className="sticky top-[4.5rem] h-[calc(100vh-5.4rem)]">
            {dockBody(false)}
          </div>
        </aside>
      )}

      {/* Responsive Slide-Over Drawer (full-screen on mobile, side sheet on sm+, also on xl inside Pod/Radar) */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            className={`fixed inset-0 z-50 flex justify-end ${
              desktopVisible ? 'xl:hidden' : ''
            }`}
            role="dialog"
            aria-modal="true"
            aria-label="Warp Chat"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 38 }}
              className="relative z-10 h-[100dvh] w-full sm:w-[390px] sm:max-w-[92vw] shadow-2xl"
            >
              {dockBody(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
