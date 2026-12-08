import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Flame,
  Headphones,
  Heart,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneOff,
  Pin,
  Play,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  Video,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import type {
  PodChatMessage,
  PodPost,
  PodReactionKey,
  PodSpace,
  RadarPerson,
} from '../types/aether';
import {
  generateWaveformBars,
  playChime,
  startAmbientPad,
  startVoicePlaybackTone,
} from '../utils/audio';
import { requestMuseCaption, requestMusePoll } from '../utils/muse';
import { formatRelativeTime, isValidImageUrl } from '../utils/url';
import { OrbAvatar } from './OrbAvatar';
import { ResilientImage } from './ResilientImage';
import { SparkButton } from './SparkButton';

const REACTION_META: {
  key: PodReactionKey;
  label: string;
  icon: typeof Zap;
  activeClass: string;
}[] = [
  {
    key: 'zap',
    label: 'Spark',
    icon: Zap,
    activeClass: 'border-amber-400/45 bg-amber-400/18 text-amber-200',
  },
  {
    key: 'heart',
    label: 'Love',
    icon: Heart,
    activeClass: 'border-rose-400/45 bg-rose-400/18 text-rose-200',
  },
  {
    key: 'flame',
    label: 'Fire',
    icon: Flame,
    activeClass: 'border-orange-400/45 bg-orange-400/18 text-orange-200',
  },
  {
    key: 'headphones',
    label: 'Vibe',
    icon: Headphones,
    activeClass: 'border-emerald-400/45 bg-emerald-400/18 text-emerald-200',
  },
];

function PodAudioStrip({
  durationSec,
  bars,
}: {
  durationSec: number;
  bars: number[];
}) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!playing) {
      stopRef.current?.();
      stopRef.current = null;
      return;
    }
    stopRef.current = startVoicePlaybackTone();
    const totalMs = Math.max(2400, durationSec * 650);
    const start = Date.now() - progress * totalMs;
    const id = window.setInterval(() => {
      const r = (Date.now() - start) / totalMs;
      if (r >= 1) {
        setProgress(0);
        setPlaying(false);
      } else {
        setProgress(r);
      }
    }, 50);
    return () => {
      window.clearInterval(id);
      stopRef.current?.();
      stopRef.current = null;
    };
  }, [playing, durationSec]); // eslint-disable-line react-hooks/exhaustive-deps

  const remaining = Math.max(0, Math.ceil(durationSec * (1 - progress)));

  return (
    <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/35 px-2.5 py-2">
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? 'Pause voice clip' : 'Play voice clip'}
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-[#05140E] hover:bg-emerald-300 transition-colors cursor-pointer"
      >
        {playing ? (
          <Pause className="h-3 w-3" aria-hidden="true" />
        ) : (
          <Play className="h-3 w-3 translate-x-[1px]" aria-hidden="true" />
        )}
      </button>

      <div
        className="flex h-6 flex-1 items-center gap-[2px] cursor-pointer"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setProgress(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
          setPlaying(true);
        }}
        role="slider"
        tabIndex={0}
        aria-label="Audio clip progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        {bars.map((h, i) => {
          const filled = i / bars.length <= progress;
          return (
            <span
              key={i}
              style={{
                height: `${Math.max(20, h)}%`,
                animationDelay: playing ? `${(i % 6) * 85}ms` : undefined,
              }}
              className={`w-[2px] flex-1 rounded-full transition-colors ${
                filled ? 'bg-emerald-400' : 'bg-zinc-400/35'
              } ${playing ? 'eq-bar' : ''}`}
            />
          );
        })}
      </div>

      <span className="font-mono text-[10px] tabular-nums text-zinc-400">
        0:{String(playing ? remaining : durationSec).padStart(2, '0')}
      </span>
    </div>
  );
}

export interface NewPodPostPayload {
  kind: 'announcement' | 'post' | 'poll';
  isPinned?: boolean;
  title?: string;
  body: string;
  mediaUrl?: string;
  pollQuestion?: string;
  pollOptions?: string[];
}

interface PodWorkspaceProps {
  pod: PodSpace;
  self: RadarPerson;
  peopleById: Record<string, RadarPerson>;
  activeChatName: string;
  searchQuery: string;
  isTyping: boolean;
  onBack: () => void;
  onToggleJoin: (podId: string) => void;
  onShareToWarp: (pod: PodSpace) => void;
  onVotePoll: (podId: string, postId: string, optionId: string) => void;
  onSparkPost: (podId: string, postId: string) => void;
  onTogglePinPost: (podId: string, postId: string) => void;
  onDeletePost: (podId: string, postId: string) => void;
  onCreatePost: (podId: string, payload: NewPodPostPayload) => void;
  onSendChatMessage: (
    podId: string,
    payload: { text: string; isAudio?: boolean; durationSec?: number; bars?: number[] },
  ) => void;
  onToggleChatReaction: (
    podId: string,
    messageId: string,
    reaction: PodReactionKey,
  ) => void;
  onOpenLightbox: (src: string, alt: string, caption?: string, authorName?: string) => void;
  onOpenProfile: (personId: string) => void;
  onStartPodCall: (pod: PodSpace, mode: 'audio' | 'video') => void;
  onBeamPodPost: (pod: PodSpace, post: PodPost) => void;
}

type FeedTab = 'all' | 'pinned' | 'polls';

export function PodWorkspace({
  pod,
  self,
  peopleById,
  activeChatName,
  searchQuery,
  isTyping,
  onBack,
  onToggleJoin,
  onShareToWarp,
  onVotePoll,
  onSparkPost,
  onTogglePinPost,
  onDeletePost,
  onCreatePost,
  onSendChatMessage,
  onToggleChatReaction,
  onOpenLightbox,
  onOpenProfile,
  onStartPodCall,
  onBeamPodPost,
}: PodWorkspaceProps) {
  const tone = RING_STYLES[pod.tone];

  // Left feed state
  const [feedTab, setFeedTab] = useState<FeedTab>('all');
  const [composerMode, setComposerMode] = useState<'closed' | 'post' | 'poll'>('closed');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postImage, setPostImage] = useState('');
  const [pinNewPost, setPinNewPost] = useState(false);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [museLoading, setMuseLoading] = useState(false);
  const [beamedPostId, setBeamedPostId] = useState<string | null>(null);

  // Right Voice Lounge state
  const [inVoice, setInVoice] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [ambientOn, setAmbientOn] = useState(false);
  const [pulseTick, setPulseTick] = useState(0);
  const stopAmbientRef = useRef<(() => void) | null>(null);

  // Right Chat state
  const [chatDraft, setChatDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [sharedFlash, setSharedFlash] = useState(false);
  const chatListRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const recTimerRef = useRef<number | null>(null);

  // Subtle organic speaker ring cycling so the Voice Lounge feels alive
  useEffect(() => {
    const id = window.setInterval(() => {
      setPulseTick((t) => t + 1);
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  // Optional real Web Audio ambient soundscape while toggled on
  useEffect(() => {
    if (ambientOn) {
      stopAmbientRef.current?.();
      stopAmbientRef.current = startAmbientPad(pod.soundscape);
    } else {
      stopAmbientRef.current?.();
      stopAmbientRef.current = null;
    }
    return () => {
      stopAmbientRef.current?.();
      stopAmbientRef.current = null;
    };
  }, [ambientOn, pod.soundscape]);

  // Reset lounge audio when switching pods
  useEffect(() => {
    setInVoice(false);
    setAmbientOn(false);
    setMicMuted(false);
    setComposerMode('closed');
    setFeedTab('all');
  }, [pod.id]);

  useEffect(() => {
    if (chatListRef.current) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
    }
  }, [pod.messages.length, pod.id, isTyping]);

  useEffect(() => {
    return () => {
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
    };
  }, []);

  // Active voice speakers list (including Maya when joined!)
  const loungeMembers = useMemo(() => {
    const base = pod.voiceMembers.map((vm, i) => ({
      ...vm,
      isSpeaking:
        vm.isSpeaking || (pod.voiceMembers.length > 1 && (pulseTick + i) % 3 === 0),
    }));
    if (inVoice && !base.some((m) => m.personId === self.id)) {
      return [
        {
          personId: self.id,
          isSpeaking: !micMuted,
          muted: micMuted,
          roleLabel: 'You',
        },
        ...base,
      ];
    }
    return base;
  }, [inVoice, micMuted, pod.voiceMembers, pulseTick, self.id]);

  // Sort pinned announcements to top and apply filter/search
  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...pod.posts]
      .sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
          return a.isPinned ? -1 : 1;
        }
        return b.createdAt - a.createdAt;
      })
      .filter((post) => {
        if (feedTab === 'pinned' && !post.isPinned) return false;
        if (feedTab === 'polls' && post.kind !== 'poll') return false;
        if (!q) return true;
        const author = peopleById[post.authorId];
        return (
          post.title?.toLowerCase().includes(q) ||
          post.body.toLowerCase().includes(q) ||
          post.poll?.question.toLowerCase().includes(q) ||
          post.poll?.options.some((o) => o.label.toLowerCase().includes(q)) ||
          author?.name.toLowerCase().includes(q)
        );
      });
  }, [feedTab, peopleById, pod.posts, searchQuery]);

  const pinnedCount = pod.posts.filter((p) => p.isPinned).length;
  const pollCount = pod.posts.filter((p) => p.kind === 'poll').length;

  const resetComposer = () => {
    setComposerMode('closed');
    setPostTitle('');
    setPostBody('');
    setPostImage('');
    setPinNewPost(false);
    setPollOptions(['', '']);
    setComposerError(null);
  };

  const handlePublishPodPost = (e: React.FormEvent) => {
    e.preventDefault();
    setComposerError(null);

    if (composerMode === 'poll') {
      const question = postTitle.trim();
      const cleaned = pollOptions.map((o) => o.trim()).filter(Boolean);
      if (!question) {
        setComposerError('Add a question for your poll.');
        return;
      }
      if (cleaned.length < 2) {
        setComposerError('Include at least two poll options.');
        return;
      }
      playChime('beam');
      onCreatePost(pod.id, {
        kind: 'poll',
        isPinned: pinNewPost,
        title: question,
        body: postBody.trim() || 'Tap an option below to vote live with the Pod.',
        pollQuestion: question,
        pollOptions: cleaned,
      });
      resetComposer();
      return;
    }

    if (!postBody.trim() && !postTitle.trim()) {
      setComposerError('Write a message before posting to the Pod.');
      return;
    }
    if (postImage.trim() && !isValidImageUrl(postImage)) {
      setComposerError('Enter a valid http(s) image URL.');
      return;
    }

    playChime('beam');
    onCreatePost(pod.id, {
      kind: pinNewPost ? 'announcement' : 'post',
      isPinned: pinNewPost,
      title: postTitle.trim() || undefined,
      body: postBody.trim() || postTitle.trim(),
      mediaUrl: postImage.trim() || undefined,
    });
    resetComposer();
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    playChime('send');
    onSendChatMessage(pod.id, { text: trimmed });
    setChatDraft('');
  };

  const startVoiceRecord = () => {
    playChime('record');
    setRecording(true);
    setRecSec(1);
    recTimerRef.current = window.setInterval(() => {
      setRecSec((s) => (s >= 45 ? 45 : s + 1));
    }, 1000);
  };

  const cancelVoiceRecord = () => {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    setRecording(false);
    setRecSec(0);
  };

  const finishVoiceRecord = () => {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    const dur = Math.max(2, recSec);
    setRecording(false);
    setRecSec(0);
    playChime('send');
    onSendChatMessage(pod.id, {
      text: 'Shared a voice clip',
      isAudio: true,
      durationSec: dur,
      bars: generateWaveformBars(22, Date.now()),
    });
  };

  const handleToggleVoiceLounge = () => {
    if (!inVoice) {
      playChime('beam');
      setInVoice(true);
      setMicMuted(false);
    } else {
      setInVoice(false);
      setAmbientOn(false);
    }
  };

  const handleDiscussPost = (post: PodPost) => {
    const label = post.title || post.body.slice(0, 38);
    setChatDraft(`Re: "${label}" — `);
    chatInputRef.current?.focus();
    chatInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handlePodMuse = async () => {
    if (museLoading || composerMode === 'closed') return;
    setComposerError(null);
    setMuseLoading(true);
    try {
      if (composerMode === 'poll') {
        const res = await requestMusePoll({
          podName: pod.name,
          podCategory: pod.category,
          topic: postTitle.trim() || postBody.trim() || undefined,
          previousTitle: postTitle.trim() || undefined,
        });
        playChime('spark');
        setPostTitle(res.question);
        setPostBody(res.body);
        setPollOptions(res.options.length >= 2 ? res.options : ['', '']);
      } else {
        const res = await requestMuseCaption({
          kind: 'thought',
          podName: pod.name,
          podCategory: pod.category,
          topic: postTitle.trim() || postBody.trim() || undefined,
          previousTitle: postTitle.trim() || undefined,
        });
        playChime('spark');
        setPostTitle(res.title);
        setPostBody(res.body);
      }
    } catch (err: unknown) {
      setComposerError(
        err instanceof Error
          ? err.message
          : 'Aether AI Muse could not generate right now.',
      );
    } finally {
      setMuseLoading(false);
    }
  };

  const renderPodPost = (post: PodPost) => {
    const author = peopleById[post.authorId] ?? self;
    const isOwn = post.authorId === self.id;
    const totalVotes = post.poll
      ? post.poll.options.reduce((sum, o) => sum + o.votes, 0)
      : 0;

    return (
      <motion.article
        key={post.id}
        layout="position"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24 }}
        className={`aether-glass relative overflow-hidden rounded-[24px] border transition-colors ${
          post.isPinned
            ? `${tone.borderTint}`
            : 'border-white/[0.08] hover:border-white/[0.16]'
        }`}
      >
        {post.isPinned && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tone.softWash}`}
          />
        )}

        <div className="relative z-10 p-5">
          {/* Header line */}
          <div className="flex items-start justify-between gap-3">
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
                orbit={Boolean(post.isPinned)}
              />
              <div className="min-w-0">
                <p className="truncate font-display text-[13px] font-semibold text-zinc-100 group-hover/auth:underline">
                  {author.name}
                </p>
                <p className="flex items-center gap-1.5 truncate text-[11px] text-zinc-400">
                  <span className="font-mono tabular-nums">
                    {formatRelativeTime(post.createdAt)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={post.isPinned ? tone.text : 'text-zinc-400'}>
                    {post.isPinned
                      ? 'Pinned announcement'
                      : post.kind === 'poll'
                        ? 'Live poll'
                        : author.role}
                  </span>
                </p>
              </div>
            </button>

            <div className="flex shrink-0 items-center gap-1">
              {post.isPinned && (
                <span
                  title="Pinned"
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${tone.text}`}
                >
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
              {isOwn && (
                <>
                  <button
                    type="button"
                    onClick={() => onTogglePinPost(pod.id, post.id)}
                    aria-label={post.isPinned ? 'Unpin post' : 'Pin post'}
                    title={post.isPinned ? 'Unpin post' : 'Pin post'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-100 transition-colors cursor-pointer"
                  >
                    <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePost(pod.id, post.id)}
                    aria-label="Delete post"
                    title="Delete post"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Copy */}
          <div className="mt-3">
            {post.title && (
              <h3 className="font-display text-[17px] sm:text-lg font-semibold leading-snug tracking-tight text-white [text-wrap:balance]">
                {post.title}
              </h3>
            )}
            <p
              className={`whitespace-pre-line text-[13.5px] leading-relaxed text-zinc-300/95 ${
                post.title ? 'mt-1.5' : ''
              }`}
            >
              {post.body}
            </p>
          </div>

          {/* Optional Media */}
          {post.mediaUrl && (
            <div className="mt-3.5 overflow-hidden rounded-[18px] border border-white/[0.08]">
              <ResilientImage
                src={post.mediaUrl}
                alt={post.mediaAlt || post.title || 'Pod post photo'}
                cropEdge={post.cropEdge}
                className="h-56 sm:h-64 w-full object-cover"
                onClick={() =>
                  onOpenLightbox(
                    post.mediaUrl!,
                    post.mediaAlt || post.title || 'Pod photo',
                    post.title || post.body,
                    author.name,
                  )
                }
              />
            </div>
          )}

          {/* Interactive Group Poll */}
          {post.poll && (
            <div className="mt-4 space-y-2">
              {post.poll.options.map((opt) => {
                const isVoted = post.poll?.votedOptionId === opt.id;
                const hasVoted = Boolean(post.poll?.votedOptionId);
                const pct =
                  totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playChime('spark');
                      onVotePoll(pod.id, post.id, opt.id);
                    }}
                    aria-pressed={isVoted}
                    className={`group/opt relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      isVoted
                        ? 'border-emerald-400/55 bg-emerald-500/[0.1]'
                        : 'border-white/[0.09] bg-black/35 hover:border-white/[0.2] hover:bg-white/[0.04]'
                    }`}
                  >
                    {/* Animated fill bar */}
                    <motion.span
                      aria-hidden="true"
                      initial={false}
                      animate={{ scaleX: hasVoted ? Math.max(0.02, pct / 100) : 0 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'left' }}
                      className={`pointer-events-none absolute inset-0 ${
                        isVoted ? 'bg-emerald-400/20' : 'bg-white/[0.06]'
                      }`}
                    />

                    <span className="relative z-10 flex min-w-0 items-center gap-2 text-xs sm:text-[13px] font-medium text-zinc-100">
                      <span
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isVoted
                            ? 'border-emerald-400 bg-emerald-400 text-[#05140E]'
                            : 'border-white/25 group-hover/opt:border-white/50'
                        }`}
                      >
                        {isVoted && (
                          <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                        )}
                      </span>
                      <span className="truncate">{opt.label}</span>
                    </span>

                    <span className="relative z-10 shrink-0 font-mono text-[11px] tabular-nums text-zinc-300">
                      {hasVoted ? `${pct}%` : `${opt.votes}`}
                    </span>
                  </button>
                );
              })}

              <p className="flex items-center justify-between pt-1 font-mono text-[10.5px] tabular-nums text-zinc-500">
                <span>
                  {totalVotes.toLocaleString()} {totalVotes === 1 ? 'vote' : 'votes'}
                  {post.poll.votedOptionId ? ' · Tap another option to switch' : ' · Tap to vote'}
                </span>
                <span>{post.poll.closesLabel}</span>
              </p>
            </div>
          )}

          {/* Bottom actions */}
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
            <SparkButton
              count={post.sparks}
              active={post.sparkedByMe}
              onToggle={() => onSparkPost(pod.id, post.id)}
              tone={post.isPinned ? 'emerald' : 'amber'}
            />

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onBeamPodPost(pod, post);
                  setBeamedPostId(post.id);
                  window.setTimeout(() => setBeamedPostId((c) => (c === post.id ? null : c)), 1200);
                }}
                title={`Beam post to ${activeChatName} in Warp Chat`}
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  beamedPostId === post.id
                    ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-100'
                    : 'border-white/[0.08] bg-white/[0.03] text-zinc-200 hover:border-emerald-400/45 hover:bg-emerald-500/15 hover:text-emerald-200'
                }`}
              >
                {beamedPostId === post.id ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Beamed</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                    <span>Beam to Chat</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleDiscussPost(post)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11.5px] text-zinc-400 hover:bg-white/[0.07] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Discuss</span>
              </button>
            </div>
          </div>
        </div>
      </motion.article>
    );
  };

  const renderChatMessage = (msg: PodChatMessage) => {
    const sender = peopleById[msg.senderId] ?? self;
    const isMe = msg.senderId === self.id;
    const activeReactions = msg.reactions.filter((r) => r.count > 0);

    return (
      <motion.div
        key={msg.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="group/msg flex items-start gap-2.5"
      >
        <button
          type="button"
          onClick={() => onOpenProfile(sender.id)}
          aria-label={`View ${sender.name}`}
          className="mt-0.5 shrink-0 cursor-pointer"
        >
          <OrbAvatar
            name={sender.name}
            src={sender.avatarUrl}
            tone={sender.ringTone}
            size="xs"
          />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5">
            <button
              type="button"
              onClick={() => onOpenProfile(sender.id)}
              className={`truncate font-display text-[11.5px] font-semibold hover:underline cursor-pointer ${
                isMe ? 'text-emerald-300' : 'text-zinc-100'
              }`}
            >
              {isMe ? 'You' : sender.name.split(' ')[0]}
            </button>
            <span className="font-mono text-[9.5px] tabular-nums text-zinc-500">
              {formatRelativeTime(msg.createdAt)}
            </span>
          </div>

          <div
            className={`mt-1 rounded-2xl border px-3 py-2 text-[12.5px] leading-relaxed break-words ${
              isMe
                ? 'border-emerald-400/25 bg-emerald-500/[0.12] text-emerald-50'
                : 'border-white/[0.07] bg-white/[0.045] text-zinc-100'
            }`}
          >
            {msg.text && <p>{msg.text}</p>}
            {msg.isAudio && msg.bars && (
              <PodAudioStrip durationSec={msg.durationSec ?? 8} bars={msg.bars} />
            )}
          </div>

          {/* Inline reaction counts + hover quick-react bar */}
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {activeReactions.map((rx) => {
              const meta = REACTION_META.find((m) => m.key === rx.key);
              if (!meta) return null;
              const Icon = meta.icon;
              return (
                <button
                  key={rx.key}
                  type="button"
                  onClick={() => {
                    playChime('spark');
                    onToggleChatReaction(pod.id, msg.id, rx.key);
                  }}
                  aria-label={`${meta.label} (${rx.count})`}
                  aria-pressed={rx.reactedByMe}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums transition-colors cursor-pointer ${
                    rx.reactedByMe
                      ? meta.activeClass
                      : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.09]'
                  }`}
                >
                  <Icon className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>{rx.count}</span>
                </button>
              );
            })}

            <div className="inline-flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/msg:opacity-100 focus-within:opacity-100">
              {REACTION_META.filter(
                (m) => !activeReactions.some((ar) => ar.key === m.key),
              ).map((meta) => {
                const Icon = meta.icon;
                return (
                  <button
                    key={meta.key}
                    type="button"
                    onClick={() => {
                      playChime('spark');
                      onToggleChatReaction(pod.id, msg.id, meta.key);
                    }}
                    aria-label={`React with ${meta.label}`}
                    title={meta.label}
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full text-zinc-500 hover:bg-white/[0.1] hover:text-zinc-100 transition-colors cursor-pointer"
                  >
                    <Icon className="h-2.5 w-2.5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <section aria-label={`${pod.name} workspace`} className="space-y-5">
      {/* Compact Cinematic Pod Header Banner */}
      <div className="relative overflow-hidden rounded-[26px] border border-white/[0.1] bg-zinc-950">
        <img
          src={pod.coverUrl}
          alt={pod.coverAlt}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover opacity-45 ${
            pod.cropEdge ? 'scale-[1.06]' : ''
          }`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/78 to-[#09090B]/60"
        />
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-br ${tone.softWash}`}
        />

        <div className="relative z-10 flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
          <div className="min-w-0 max-w-2xl">
            <button
              type="button"
              onClick={onBack}
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Pods</span>
            </button>

            <p className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-300">
              <span className={`font-medium ${tone.text}`}>{pod.category}</span>
              <span aria-hidden="true" className="text-zinc-500">
                ·
              </span>
              <span>{pod.locationScope}</span>
              <span aria-hidden="true" className="text-zinc-500">
                ·
              </span>
              <span className="font-mono tabular-nums">
                {pod.memberCount.toLocaleString()} members
              </span>
              <span aria-hidden="true" className="text-zinc-500">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-emerald-300">
                <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                {pod.onlineCount + (inVoice ? 1 : 0)} active
              </span>
            </p>

            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
              {pod.name}
            </h1>
            <p className="mt-1.5 text-xs sm:text-[13.5px] leading-relaxed text-zinc-300">
              {pod.description}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onShareToWarp(pod);
                setSharedFlash(true);
                window.setTimeout(() => setSharedFlash(false), 1400);
              }}
              title={`Beam invite to ${activeChatName} in Warp Chat`}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sharedFlash
                  ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                  : 'border-white/15 bg-black/45 text-zinc-100 hover:border-emerald-400/45 hover:bg-emerald-500/15'
              }`}
            >
              {sharedFlash ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Invited</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Beam Invite</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleJoin(pod.id)}
              aria-pressed={pod.joined}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pod.joined
                  ? 'border border-white/15 bg-white/10 text-white hover:bg-white/16 backdrop-blur-md'
                  : 'bg-emerald-400 text-[#05140E] hover:bg-emerald-300'
              }`}
            >
              {pod.joined ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Joined</span>
                </>
              ) : (
                <span>Join Pod</span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated 2-Panel Interactive Group Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* LEFT PANEL: Group Feed (Pinned Announcements, Member Posts, Interactive Polls) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4 min-w-0">
          {/* Feed Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Pod feed filter"
              className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-black/40 p-1"
            >
              {(
                [
                  { id: 'all', label: 'Feed', count: pod.posts.length },
                  { id: 'pinned', label: 'Pinned', count: pinnedCount },
                  { id: 'polls', label: 'Polls', count: pollCount },
                ] as const
              ).map((tab) => {
                const active = feedTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFeedTab(tab.id)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#09090B] font-semibold'
                        : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        active ? 'text-zinc-700' : 'text-zinc-500'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setComposerMode((m) => (m === 'post' ? 'closed' : 'post'))
                }
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  composerMode === 'post'
                    ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-100'
                    : 'border-white/[0.1] bg-white/[0.04] text-zinc-100 hover:bg-white/[0.09]'
                }`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Post</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setComposerMode((m) => (m === 'poll' ? 'closed' : 'poll'))
                }
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  composerMode === 'poll'
                    ? 'border-amber-400/55 bg-amber-500/20 text-amber-100'
                    : 'border-white/[0.1] bg-white/[0.04] text-zinc-100 hover:bg-white/[0.09]'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>New Poll</span>
              </button>
            </div>
          </div>

          {/* Inline Collapsible Group Post / Poll Composer */}
          <AnimatePresence initial={false}>
            {composerMode !== 'closed' && (
              <motion.form
                key={composerMode}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                onSubmit={handlePublishPodPost}
                className="aether-glass-strong space-y-3 rounded-[24px] border border-white/[0.14] p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <OrbAvatar
                      name={self.name}
                      src={self.avatarUrl}
                      tone={self.ringTone}
                      size="xs"
                    />
                    <span className="font-display text-xs font-semibold text-white">
                      {composerMode === 'poll'
                        ? `Launch a poll in ${pod.name}`
                        : `Post to ${pod.name}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={museLoading}
                      onClick={handlePodMuse}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/12 px-2.5 text-[11px] font-semibold text-amber-200 hover:border-amber-300/60 hover:bg-amber-400/20 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {museLoading ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          <span>Drafting...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          <span>AI Muse</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={resetComposer}
                      aria-label="Close composer"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  maxLength={100}
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder={
                    composerMode === 'poll'
                      ? 'Ask the Pod a question...'
                      : 'Headline or announcement title (optional)...'
                  }
                  className="h-10 w-full rounded-xl border border-white/[0.09] bg-black/45 px-3.5 font-display text-sm font-medium text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                />

                <textarea
                  rows={2}
                  maxLength={400}
                  value={postBody}
                  onChange={(e) => setPostBody(e.target.value)}
                  placeholder={
                    composerMode === 'poll'
                      ? 'Optional context note for voters...'
                      : 'Share an update, meetup note, or frame with the group...'
                  }
                  className="w-full resize-none rounded-xl border border-white/[0.09] bg-black/45 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                />

                {composerMode === 'post' && (
                  <div className="relative">
                    <ImageIcon
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                      aria-hidden="true"
                    />
                    <input
                      type="url"
                      value={postImage}
                      onChange={(e) => setPostImage(e.target.value)}
                      placeholder="Optional image URL (https://...)"
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-black/40 pl-9 pr-3 font-mono text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                    />
                  </div>
                )}

                {composerMode === 'poll' && (
                  <div className="space-y-2">
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={60}
                          value={opt}
                          onChange={(e) =>
                            setPollOptions((prev) =>
                              prev.map((v, i) => (i === idx ? e.target.value : v)),
                            )
                          }
                          placeholder={`Option ${idx + 1}`}
                          className="h-9 flex-1 rounded-xl border border-white/[0.09] bg-black/40 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                        />
                        {pollOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove option ${idx + 1}`}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-200 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                    {pollOptions.length < 4 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions((prev) => [...prev, ''])}
                        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-300 hover:text-emerald-200 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>Add option</span>
                      </button>
                    )}
                  </div>
                )}

                {composerError && (
                  <p role="alert" className="text-xs text-rose-300">
                    {composerError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPinNewPost((p) => !p)}
                    aria-pressed={pinNewPost}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      pinNewPost
                        ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Pin className="h-3 w-3" aria-hidden="true" />
                    <span>Pin announcement</span>
                  </button>

                  <button
                    type="submit"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 transition-colors cursor-pointer"
                  >
                    <span>
                      {composerMode === 'poll' ? 'Launch Poll' : 'Publish'}
                    </span>
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Feed Cards */}
          {visiblePosts.length === 0 ? (
            <div className="aether-glass flex min-h-[240px] flex-col items-center justify-center rounded-[24px] border border-white/[0.08] p-8 text-center">
              <p className="font-display text-base font-semibold text-white">
                Nothing in this section yet
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Start a discussion thread or drop a live poll for {pod.name}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">{visiblePosts.map(renderPodPost)}</div>
          )}
        </div>

        {/* RIGHT PANEL: Live Pod Chat & Voice Lounge */}
        <aside
          aria-label="Pod Chat and Voice Lounge"
          className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[4.5rem] lg:h-[calc(100vh-5.5rem)]"
        >
          <div className="aether-glass flex h-[620px] lg:h-full flex-col overflow-hidden rounded-[26px] border border-white/[0.1]">
            {/* Top Voice Lounge Strip with Pulsing Audio Rings */}
            <div className="relative border-b border-white/[0.08] px-4 py-3.5">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${tone.softWash}`}
              />

              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-2.5 items-end gap-[1.5px] shrink-0"
                    >
                      <span className={`eq-bar h-full w-[1.5px] rounded-full ${tone.dot}`} />
                      <span
                        className={`eq-bar h-full w-[1.5px] rounded-full ${tone.dot}`}
                        style={{ animationDelay: '160ms' }}
                      />
                      <span
                        className={`eq-bar h-full w-[1.5px] rounded-full ${tone.dot}`}
                        style={{ animationDelay: '320ms' }}
                      />
                    </span>
                    <h2 className="truncate font-display text-xs font-semibold text-white">
                      Voice &amp; Video Lounge
                    </h2>
                    <span className="font-mono text-[10px] tabular-nums text-zinc-400">
                      · {loungeMembers.length} in room
                    </span>
                  </div>
                  <p className={`mt-0.5 truncate text-[11px] ${tone.text}`}>
                    {pod.activeLoungeTitle}
                  </p>
                </div>

                {/* Pod Warp Audio / Video Call + Ambient Soundscape Controls */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onStartPodCall(pod, 'audio')}
                    aria-label={`Launch audio call for ${pod.name}`}
                    title="Start Pod Audio Call"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-black/35 text-zinc-200 hover:border-emerald-400/50 hover:bg-emerald-500/20 hover:text-emerald-200 transition-colors cursor-pointer"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartPodCall(pod, 'video')}
                    aria-label={`Launch video call for ${pod.name}`}
                    title="Start Pod Video Call"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-black/35 text-zinc-200 hover:border-emerald-400/50 hover:bg-emerald-500/20 hover:text-emerald-200 transition-colors cursor-pointer"
                  >
                    <Video className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmbientOn((a) => !a)}
                    aria-label={ambientOn ? 'Mute ambient room audio' : 'Play ambient room audio'}
                    title={ambientOn ? 'Mute lounge ambiance' : 'Listen to ambient lounge audio'}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                      ambientOn
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-black/35 text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {ambientOn ? (
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Active Voice Members with Pulsing Concentric Audio Rings */}
              <div className="no-scrollbar relative z-10 mt-3.5 flex items-start gap-3.5 overflow-x-auto px-1 pb-1 pt-1">
                {loungeMembers.map((vm) => {
                  const member = peopleById[vm.personId];
                  if (!member) return null;
                  const mStyle = RING_STYLES[member.ringTone];
                  return (
                    <button
                      key={vm.personId}
                      type="button"
                      onClick={() => onOpenProfile(member.id)}
                      className="flex w-14 shrink-0 flex-col items-center gap-1.5 text-center cursor-pointer group/vm"
                    >
                      <div className="relative flex items-center justify-center">
                        {vm.isSpeaking && !vm.muted && (
                          <>
                            <span
                              aria-hidden="true"
                              className={`animate-voice-ring pointer-events-none absolute -inset-1.5 rounded-full border ${mStyle.borderTint}`}
                            />
                            <span
                              aria-hidden="true"
                              className={`animate-voice-ring-delay pointer-events-none absolute -inset-1.5 rounded-full border ${mStyle.borderTint}`}
                            />
                          </>
                        )}
                        <OrbAvatar
                          name={member.name}
                          src={member.avatarUrl}
                          tone={member.ringTone}
                          size="md"
                          orbit={vm.isSpeaking && !vm.muted}
                          orbitFast={vm.isSpeaking && !vm.muted}
                          glow={vm.isSpeaking && !vm.muted}
                        />
                        {vm.muted && (
                          <span
                            aria-hidden="true"
                            className="absolute -bottom-0.5 -right-0.5 z-20 flex h-4 w-4 items-center justify-center rounded-full border border-white/15 bg-zinc-950 text-rose-300"
                          >
                            <MicOff className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </div>
                      <span className="w-full truncate font-display text-[10.5px] font-medium text-zinc-100 group-hover/vm:text-white">
                        {member.id === self.id ? 'You' : member.name.split(' ')[0]}
                      </span>
                      {vm.roleLabel && (
                        <span className="-mt-1 truncate font-mono text-[9px] text-zinc-400">
                          {vm.roleLabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Voice Lounge Controls */}
              <div className="relative z-10 mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleVoiceLounge}
                  className={`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    inVoice
                      ? 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                      : 'border-emerald-400/45 bg-emerald-500/18 text-emerald-100 hover:bg-emerald-500/28'
                  }`}
                >
                  {inVoice ? (
                    <>
                      <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Leave Voice</span>
                    </>
                  ) : (
                    <>
                      <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Join Voice Lounge</span>
                    </>
                  )}
                </button>

                {inVoice && (
                  <button
                    type="button"
                    onClick={() => setMicMuted((m) => !m)}
                    aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                    aria-pressed={micMuted}
                    className={`inline-flex h-8 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                      micMuted
                        ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                        : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                    }`}
                  >
                    {micMuted ? (
                      <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Live Group Chat Stream */}
            <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.015] px-4 py-2 text-[11px] text-zinc-400">
              <span className="font-display font-medium text-zinc-200">
                Pod Chat
              </span>
              <span className="font-mono text-[10px] tabular-nums">
                {pod.messages.length} messages · Hover to react
              </span>
            </div>

            <div
              ref={chatListRef}
              className="aether-scroll flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5"
            >
              {pod.messages.map(renderChatMessage)}

              {isTyping && (
                <div className="flex items-center gap-2 pl-8 text-xs text-zinc-400">
                  <div className="inline-flex items-center gap-1 rounded-2xl border border-white/[0.08] bg-white/[0.05] px-3 py-2">
                    <span className="eq-bar h-2 w-1 rounded-full bg-emerald-400" />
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

            {/* Group Chat Composer with Voice Note Recorder */}
            <div className="border-t border-white/[0.08] p-3">
              {recording ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/[0.12] px-3 py-2">
                  <button
                    type="button"
                    onClick={cancelVoiceRecord}
                    aria-label="Cancel voice clip"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <div
                    className="flex h-5 flex-1 items-end justify-center gap-[2.5px]"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 14 }).map((_, i) => (
                      <span
                        key={i}
                        className="eq-bar h-full w-[2px] rounded-full bg-emerald-300"
                        style={{ animationDelay: `${(i % 6) * 95}ms` }}
                      />
                    ))}
                  </div>

                  <span className="font-mono text-[11px] tabular-nums text-emerald-200">
                    0:{String(recSec).padStart(2, '0')}
                  </span>

                  <button
                    type="button"
                    onClick={finishVoiceRecord}
                    aria-label="Send voice clip"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-400 text-[#05140E] hover:bg-emerald-300 cursor-pointer"
                  >
                    <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleChatSubmit} className="flex items-center gap-1.5">
                  <label htmlFor="pod-chat-input" className="sr-only">
                    Message {pod.name}
                  </label>
                  <input
                    ref={chatInputRef}
                    id="pod-chat-input"
                    type="text"
                    maxLength={400}
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder={`Message ${pod.name}...`}
                    className="h-10 min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-black/45 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={startVoiceRecord}
                    aria-label="Record voice clip"
                    title="Drop voice waveform in Pod chat"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1] hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="submit"
                    disabled={!chatDraft.trim()}
                    aria-label="Send group message"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-[#05140E] hover:bg-emerald-300 disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
