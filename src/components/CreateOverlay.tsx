import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Clock,
  Feather,
  Film,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Music2,
  Plus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { PHOTO_PRESETS, RING_STYLES, VIDEO_PRESETS } from '../data/aetherData';
import type { ContentKind, RadarPerson, RingTone, SoundscapeKind } from '../types/aether';
import { playChime } from '../utils/audio';
import { requestMuseCaption, requestMusePoll } from '../utils/muse';
import { compressImageToBase64, isValidImageUrl } from '../utils/url';
import { OrbAvatar } from './OrbAvatar';
import { ResilientImage } from './ResilientImage';
import { VideoLoopPlayer } from './VideoLoopPlayer';

function toLocalDatetimeValue(timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export interface NewCanvasItemPayload {
  kind: ContentKind;
  title?: string;
  body: string;
  mediaUrl?: string;
  mediaAlt?: string;
  cropEdge?: boolean;
  durationSec?: number;
  soundscape?: SoundscapeKind;
  audioLabel?: string;
  vibeLabel: string;
  vibeTone: RingTone;
  location?: string;
  unlockAt?: number;
  capsuleHint?: string;
  pollQuestion?: string;
  pollOptions?: string[];
}

const KIND_TABS: { id: ContentKind; label: string; short: string; icon: typeof Feather }[] = [
  { id: 'thought', label: 'Thought', short: 'Thought', icon: Feather },
  { id: 'photo', label: 'Photo', short: 'Photo', icon: ImageIcon },
  { id: 'video', label: 'Video Loop', short: 'Video', icon: Film },
  { id: 'poll', label: 'Poll', short: 'Poll', icon: BarChart3 },
];

const TONE_OPTIONS: { id: RingTone; label: string; swatch: string }[] = [
  { id: 'emerald', label: 'Emerald', swatch: 'bg-emerald-400' },
  { id: 'amber', label: 'Amber', swatch: 'bg-amber-400' },
  { id: 'teal', label: 'Teal', swatch: 'bg-teal-400' },
  { id: 'sky', label: 'Sky', swatch: 'bg-sky-400' },
  { id: 'indigo', label: 'Indigo', swatch: 'bg-indigo-400' },
  { id: 'rose', label: 'Rose', swatch: 'bg-rose-400' },
];

const SOUNDSCAPES: { id: SoundscapeKind; label: string }[] = [
  { id: 'rain', label: 'Lo-fi Rain' },
  { id: 'coast', label: 'Coastal Swell' },
  { id: 'synth', label: 'Prism Synth' },
  { id: 'cafe', label: 'Warm Hum' },
];

const DEFAULT_VIBE_BY_KIND: Record<ContentKind, { label: string; tone: RingTone }> = {
  thought: { label: 'Pure Thought', tone: 'emerald' },
  photo: { label: 'Golden Hour', tone: 'amber' },
  video: { label: 'Night Loop', tone: 'indigo' },
  poll: { label: 'Live Poll', tone: 'teal' },
};

interface CreateOverlayProps {
  open: boolean;
  initialKind?: ContentKind;
  author: RadarPerson;
  onClose: () => void;
  onPublish: (payload: NewCanvasItemPayload) => void;
}

export function CreateOverlay({
  open,
  initialKind = 'thought',
  author,
  onClose,
  onPublish,
}: CreateOverlayProps) {
  const [kind, setKind] = useState<ContentKind>(initialKind);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [vibeLabel, setVibeLabel] = useState(DEFAULT_VIBE_BY_KIND[initialKind].label);
  const [vibeTone, setVibeTone] = useState<RingTone>(DEFAULT_VIBE_BY_KIND[initialKind].tone);
  const [location, setLocation] = useState(author.city);

  // Media fields
  const [mediaUrl, setMediaUrl] = useState('');
  const [compressedKb, setCompressedKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [cropEdge, setCropEdge] = useState(false);
  const [soundscape, setSoundscape] = useState<SoundscapeKind>('rain');
  const [audioLabel, setAudioLabel] = useState('Ambient Field Rec');
  const [durationSec, setDurationSec] = useState(16);
  const [error, setError] = useState<string | null>(null);

  // Poll fields
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  // Time-Capsule fields
  const [lockCapsule, setLockCapsule] = useState(false);
  const [capsulePresetMs, setCapsulePresetMs] = useState<number | null>(24 * 60 * 60 * 1000);
  const [capsuleDateInput, setCapsuleDateInput] = useState(() =>
    toLocalDatetimeValue(Date.now() + 24 * 60 * 60 * 1000),
  );
  const [capsuleHint, setCapsuleHint] = useState('');

  // Aether AI Muse state
  const [museLoading, setMuseLoading] = useState(false);

  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setKind(initialKind);
    setTitle('');
    setBody('');
    setVibeLabel(DEFAULT_VIBE_BY_KIND[initialKind].label);
    setVibeTone(DEFAULT_VIBE_BY_KIND[initialKind].tone);
    setLocation(author.city);
    setCropEdge(false);
    setCompressedKb(null);
    setCompressing(false);
    setPollOptions(['', '']);
    setError(null);
    setLockCapsule(false);
    setCapsulePresetMs(24 * 60 * 60 * 1000);
    setCapsuleDateInput(toLocalDatetimeValue(Date.now() + 24 * 60 * 60 * 1000));
    setCapsuleHint('');
    setMuseLoading(false);
    if (initialKind === 'photo') {
      setMediaUrl(PHOTO_PRESETS[0].url);
    } else if (initialKind === 'video') {
      setMediaUrl(VIDEO_PRESETS[0].url);
      setSoundscape(VIDEO_PRESETS[0].soundscape);
      setAudioLabel(VIDEO_PRESETS[0].audioLabel);
      setDurationSec(VIDEO_PRESETS[0].durationSec);
    } else {
      setMediaUrl('');
    }
    const t = window.setTimeout(() => bodyRef.current?.focus(), 140);
    return () => window.clearTimeout(t);
  }, [open, initialKind, author.city]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const switchKind = (next: ContentKind) => {
    setKind(next);
    setError(null);
    setVibeLabel(DEFAULT_VIBE_BY_KIND[next].label);
    setVibeTone(DEFAULT_VIBE_BY_KIND[next].tone);
    if (next === 'photo' && !mediaUrl) {
      setMediaUrl(PHOTO_PRESETS[0].url);
      setCropEdge(false);
    } else if (next === 'video' && (!mediaUrl || !mediaUrl.includes('reel_'))) {
      setMediaUrl(VIDEO_PRESETS[0].url);
      setSoundscape(VIDEO_PRESETS[0].soundscape);
      setAudioLabel(VIDEO_PRESETS[0].audioLabel);
      setDurationSec(VIDEO_PRESETS[0].durationSec);
      setCropEdge(false);
    }
  };

  const validMedia = mediaUrl.trim().length > 0 && isValidImageUrl(mediaUrl);
  const cleanPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);

  const canPublish =
    kind === 'thought'
      ? body.trim().length > 0
      : kind === 'poll'
        ? (title.trim().length > 0 || body.trim().length > 0) && cleanPollOptions.length >= 2
        : validMedia && (body.trim().length > 0 || title.trim().length > 0);

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const { dataUrl, approxKb } = await compressImageToBase64(file);
      setMediaUrl(dataUrl);
      setCompressedKb(approxKb);
      setCropEdge(false);
      playChime('spark');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not compress image.');
    } finally {
      setCompressing(false);
    }
  };

  const handlePublish = () => {
    setError(null);
    const trimmedBody = body.trim();
    const trimmedTitle = title.trim();

    if (kind === 'thought' && !trimmedBody) {
      setError('Write a short thought before publishing.');
      return;
    }

    if (kind === 'poll') {
      if (!trimmedTitle && !trimmedBody) {
        setError('Enter a poll question before publishing.');
        return;
      }
      if (cleanPollOptions.length < 2) {
        setError('Add at least 2 poll voting options.');
        return;
      }
    }

    if (kind === 'photo' || kind === 'video') {
      if (!mediaUrl.trim() || !isValidImageUrl(mediaUrl)) {
        setError('Enter a valid http(s) image URL, upload a photo, or choose a studio preset.');
        return;
      }
      if (!trimmedBody && !trimmedTitle) {
        setError('Add a title or brief caption to publish.');
        return;
      }
    }

    let resolvedUnlockAt: number | undefined;
    if (lockCapsule) {
      if (capsulePresetMs !== null) {
        resolvedUnlockAt = Date.now() + capsulePresetMs;
      } else {
        const parsed = new Date(capsuleDateInput).getTime();
        if (!Number.isFinite(parsed) || parsed <= Date.now() + 5000) {
          setError('Choose a future unlock date and time for your Time Capsule.');
          return;
        }
        resolvedUnlockAt = parsed;
      }
    }

    playChime('beam');
    onPublish({
      kind,
      title: trimmedTitle || undefined,
      body: trimmedBody || trimmedTitle,
      mediaUrl: kind === 'photo' || kind === 'video' ? mediaUrl.trim() : undefined,
      mediaAlt: trimmedTitle || trimmedBody || `${kind} by ${author.name}`,
      cropEdge: kind === 'photo' ? cropEdge : undefined,
      durationSec: kind === 'video' ? durationSec : undefined,
      soundscape: kind === 'video' ? soundscape : undefined,
      audioLabel: kind === 'video' ? audioLabel.trim() || 'Ambient Loop' : undefined,
      pollQuestion: kind === 'poll' ? trimmedTitle || trimmedBody : undefined,
      pollOptions: kind === 'poll' ? cleanPollOptions.slice(0, 4) : undefined,
      vibeLabel: vibeLabel.trim() || DEFAULT_VIBE_BY_KIND[kind].label,
      vibeTone,
      location: location.trim() || undefined,
      unlockAt: resolvedUnlockAt,
      capsuleHint: lockCapsule ? capsuleHint.trim() || undefined : undefined,
    });
    onClose();
  };

  const handleAskMuse = async () => {
    if (museLoading) return;
    setError(null);
    setMuseLoading(true);
    try {
      if (kind === 'poll') {
        const result = await requestMusePoll({
          podName: 'AETHER Smart Canvas',
          podCategory: 'City & Culture',
          topic: title.trim() || body.trim() || undefined,
          previousTitle: title.trim() || undefined,
        });
        playChime('spark');
        setTitle(result.question);
        setBody(result.body);
        setPollOptions(result.options.slice(0, 4));
      } else {
        const result = await requestMuseCaption({
          kind,
          topic: title.trim() || body.trim() || undefined,
          vibeLabel: vibeLabel.trim() || undefined,
          previousTitle: title.trim() || undefined,
        });
        playChime('spark');
        if (result.title) setTitle(result.title);
        if (result.body) setBody(result.body);
        if (result.vibeLabel) setVibeLabel(result.vibeLabel);
        if (result.vibeTone) setVibeTone(result.vibeTone);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Aether AI Muse could not generate a draft right now.';
      setError(msg);
    } finally {
      setMuseLoading(false);
    }
  };

  const handleFormKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canPublish) {
      e.preventDefault();
      handlePublish();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Create on AETHER"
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
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onKeyDown={handleFormKeyDown}
            className="aether-glass-strong relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[28px] border border-white/[0.14]"
          >
            {/* Subtle top glow keyed to chosen vibe tone */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${RING_STYLES[vibeTone].softWash}`}
            />

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <OrbAvatar
                  name={author.name}
                  src={author.avatarUrl}
                  tone={vibeTone}
                  size="sm"
                  orbit
                />
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold text-white">
                    Publish to Smart Canvas
                  </h2>
                  <p className="truncate text-[11px] text-zinc-400">
                    {author.name} ·{' '}
                    <span className={RING_STYLES[vibeTone].text}>
                      {vibeLabel.trim() || DEFAULT_VIBE_BY_KIND[kind].label}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close composer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Mode Segmented Switch */}
            <div className="relative z-10 px-5 pt-4">
              <div
                role="tablist"
                aria-label="Post format"
                className="grid grid-cols-4 gap-1 rounded-2xl border border-white/[0.08] bg-black/40 p-1"
              >
                {KIND_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = kind === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchKind(tab.id)}
                      className={`inline-flex h-9 items-center justify-center gap-1 sm:gap-1.5 rounded-xl px-1.5 text-[11.5px] sm:text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-white text-[#09090B] font-semibold shadow-sm'
                          : 'text-zinc-300 hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="hidden sm:inline">{tab.label}</span>
                      <span className="sm:hidden">{tab.short}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="aether-scroll relative z-10 flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {/* Title & Body + Aether AI Muse */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-zinc-400">
                    {kind === 'poll' ? 'Poll question & context' : 'Headline & caption'}
                  </span>
                  <button
                    type="button"
                    disabled={museLoading}
                    onClick={handleAskMuse}
                    className="inline-flex h-7 items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/12 px-3 text-[11px] font-semibold text-amber-200 hover:border-amber-300/60 hover:bg-amber-400/20 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                </div>

                <input
                  type="text"
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    kind === 'thought'
                      ? 'Optional headline (or tap AI Muse)...'
                      : kind === 'photo'
                        ? 'Frame title...'
                        : kind === 'poll'
                          ? 'Ask a live poll question (or tap AI Muse)...'
                          : 'Loop title...'
                  }
                  className="h-10 w-full rounded-xl border border-white/[0.08] bg-black/35 px-3.5 font-display text-sm font-medium text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                />

                <textarea
                  ref={bodyRef}
                  rows={kind === 'thought' ? 4 : 2}
                  maxLength={420}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={
                    kind === 'thought'
                      ? 'Drop a clear, unhurried thought onto the canvas...'
                      : kind === 'photo'
                        ? 'Add a brief story behind this frame...'
                        : kind === 'poll'
                          ? 'Optional one-line context for voters...'
                          : 'Describe the atmosphere or camera note...'
                  }
                  className="w-full resize-none rounded-xl border border-white/[0.08] bg-black/35 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                />
              </div>

              {/* Poll Options Editor */}
              {kind === 'poll' && (
                <div className="space-y-2.5 rounded-2xl border border-teal-400/20 bg-teal-500/[0.04] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-teal-200">
                      Voting options (2–4)
                    </span>
                    {pollOptions.length < 4 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions((prev) => [...prev, ''])}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.05] px-2 py-1 text-[10.5px] font-medium text-zinc-200 hover:bg-white/[0.12] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>Add option</span>
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={54}
                          value={opt}
                          onChange={(e) =>
                            setPollOptions((prev) =>
                              prev.map((val, i) => (i === idx ? e.target.value : val)),
                            )
                          }
                          placeholder={`Option ${idx + 1}`}
                          className="h-9 flex-1 min-w-0 rounded-xl border border-white/[0.09] bg-black/45 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-teal-400/60 focus:outline-none"
                        />
                        {pollOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove option ${idx + 1}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Photo Media Controls */}
              {kind === 'photo' && (
                <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="create-photo-url"
                        className="block text-[11px] font-medium text-zinc-400"
                      >
                        Image URL, upload photo, or studio frame
                      </label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handlePhotoFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={compressing}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/12 px-2.5 text-[10.5px] font-semibold text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {compressing ? (
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Upload className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{compressing ? 'Compressing...' : 'Upload Photo'}</span>
                      </button>
                    </div>
                    {compressedKb !== null && mediaUrl.startsWith('data:image/') ? (
                      <div className="flex h-9 items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 text-[11px] text-emerald-200">
                        <span className="truncate font-mono">
                          Compressed photo · ~{compressedKb} KB
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setMediaUrl(PHOTO_PRESETS[0].url);
                            setCompressedKb(null);
                          }}
                          className="shrink-0 text-[10.5px] font-medium text-zinc-300 hover:text-white cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    ) : (
                      <input
                        id="create-photo-url"
                        type="url"
                        value={mediaUrl}
                        onChange={(e) => {
                          setMediaUrl(e.target.value);
                          setCompressedKb(null);
                          setCropEdge(false);
                        }}
                        placeholder="https://example.com/photo.jpg"
                        className="h-9 w-full rounded-xl border border-white/[0.08] bg-black/45 px-3 font-mono text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                      />
                    )}
                  </div>

                  <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                    {PHOTO_PRESETS.map((preset) => {
                      const active = mediaUrl === preset.url;
                      const shouldCrop = 'cropEdge' in preset && Boolean(preset.cropEdge);
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setMediaUrl(preset.url);
                            setCompressedKb(null);
                            setCropEdge(shouldCrop);
                          }}
                          className={`group relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-400 ring-1 ring-emerald-400/50'
                              : 'border-white/10 opacity-70 hover:opacity-100'
                          }`}
                          title={preset.label}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className={`h-full w-full object-cover ${
                              shouldCrop ? 'scale-[1.08]' : ''
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {validMedia && (
                    <div className="overflow-hidden rounded-xl border border-white/10">
                      <ResilientImage
                        src={mediaUrl.trim()}
                        alt="Photo preview"
                        cropEdge={cropEdge}
                        className="h-44 w-full object-cover"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Video Loop Media Controls */}
              {kind === 'video' && (
                <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
                  <div className="flex flex-col sm:flex-row gap-3.5">
                    <div className="mx-auto sm:mx-0 h-52 w-32 shrink-0 overflow-hidden rounded-2xl border border-white/12 bg-zinc-950">
                      {validMedia ? (
                        <VideoLoopPlayer
                          src={mediaUrl.trim()}
                          alt="Loop preview"
                          durationSec={durationSec}
                          soundscape={soundscape}
                          audioLabel={audioLabel}
                          showTimecode={false}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center p-3 text-center text-[11px] text-zinc-500">
                          Select a loop frame
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div>
                        <label
                          htmlFor="create-video-url"
                          className="mb-1 block text-[11px] font-medium text-zinc-400"
                        >
                          Vertical frame URL
                        </label>
                        <input
                          id="create-video-url"
                          type="url"
                          value={mediaUrl}
                          onChange={(e) => setMediaUrl(e.target.value)}
                          placeholder="https://example.com/vertical.jpg"
                          className="h-9 w-full rounded-xl border border-white/[0.08] bg-black/45 px-2.5 font-mono text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        {VIDEO_PRESETS.map((vp) => {
                          const active = mediaUrl === vp.url;
                          return (
                            <button
                              key={vp.label}
                              type="button"
                              onClick={() => {
                                setMediaUrl(vp.url);
                                setSoundscape(vp.soundscape);
                                setAudioLabel(vp.audioLabel);
                                setDurationSec(vp.durationSec);
                              }}
                              className={`flex-1 truncate rounded-lg border px-2 py-1.5 text-[10.5px] font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                  : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                              }`}
                            >
                              {vp.label.split(' ')[0]}
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="create-soundscape"
                            className="mb-1 block text-[10.5px] text-zinc-400"
                          >
                            Soundscape
                          </label>
                          <select
                            id="create-soundscape"
                            value={soundscape}
                            onChange={(e) => setSoundscape(e.target.value as SoundscapeKind)}
                            className="h-8 w-full rounded-lg border border-white/10 bg-zinc-950 px-2 text-[11px] text-zinc-100 focus:border-emerald-400/55 focus:outline-none"
                          >
                            {SOUNDSCAPES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="create-duration"
                            className="mb-1 block text-[10.5px] text-zinc-400"
                          >
                            Loop duration
                          </label>
                          <select
                            id="create-duration"
                            value={durationSec}
                            onChange={(e) => setDurationSec(Number(e.target.value))}
                            className="h-8 w-full rounded-lg border border-white/10 bg-zinc-950 px-2 font-mono text-[11px] text-zinc-100 focus:border-emerald-400/55 focus:outline-none"
                          >
                            {[12, 14, 16, 18, 24].map((sec) => (
                              <option key={sec} value={sec}>
                                00:{sec}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="relative">
                        <Music2
                          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-400/80"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          maxLength={44}
                          value={audioLabel}
                          onChange={(e) => setAudioLabel(e.target.value)}
                          placeholder="Audio credit label..."
                          className="h-8 w-full rounded-lg border border-white/[0.08] bg-black/45 pl-8 pr-2.5 font-mono text-[10.5px] text-zinc-200 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Vibe Label, Tone, and Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="create-vibe-label"
                    className="mb-1 block text-[11px] font-medium text-zinc-400"
                  >
                    Vibe tag &amp; glow
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="create-vibe-label"
                      type="text"
                      maxLength={22}
                      value={vibeLabel}
                      onChange={(e) => setVibeLabel(e.target.value)}
                      placeholder="Deep Focus"
                      className="h-9 min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-black/35 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                    />
                    <div className="flex items-center gap-1" role="radiogroup" aria-label="Vibe color">
                      {TONE_OPTIONS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          role="radio"
                          aria-checked={vibeTone === t.id}
                          aria-label={t.label}
                          title={t.label}
                          onClick={() => setVibeTone(t.id)}
                          className={`h-4 w-4 rounded-full ${t.swatch} transition-transform cursor-pointer ${
                            vibeTone === t.id
                              ? 'scale-125 ring-2 ring-white ring-offset-1 ring-offset-[#09090B]'
                              : 'opacity-45 hover:opacity-90'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="create-location"
                    className="mb-1 block text-[11px] font-medium text-zinc-400"
                  >
                    Location (optional)
                  </label>
                  <div className="relative">
                    <MapPin
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                      aria-hidden="true"
                    />
                    <input
                      id="create-location"
                      type="text"
                      maxLength={32}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Seattle"
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-black/35 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Time-Capsule Toggle: Lock until future date */}
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                        lockCapsule
                          ? 'border-amber-300/45 bg-amber-400/15 text-amber-200'
                          : 'border-white/10 bg-black/40 text-zinc-400'
                      }`}
                    >
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-semibold text-white">
                        Lock until future date
                      </p>
                      <p className="truncate text-[10.5px] text-zinc-400">
                        Publishes as a frosted Time-Capsule countdown card
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={lockCapsule}
                    onClick={() => setLockCapsule((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                      lockCapsule
                        ? 'border-amber-300/60 bg-amber-400'
                        : 'border-white/15 bg-black/50'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full transition-transform ${
                        lockCapsule
                          ? 'translate-x-5.5 bg-[#120D02]'
                          : 'translate-x-1 bg-zinc-400'
                      }`}
                    />
                  </button>
                </div>

                {lockCapsule && (
                  <div className="space-y-2.5 border-t border-white/[0.07] pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: '+10s Demo', ms: 10 * 1000 },
                        { label: '+1 hour', ms: 60 * 60 * 1000 },
                        { label: '+24 hours', ms: 24 * 60 * 60 * 1000 },
                        { label: '+7 days', ms: 7 * 24 * 60 * 60 * 1000 },
                      ].map((preset) => {
                        const active = capsulePresetMs === preset.ms;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setCapsulePresetMs(preset.ms);
                              setCapsuleDateInput(
                                toLocalDatetimeValue(Date.now() + preset.ms),
                              );
                            }}
                            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 font-mono text-[10.5px] transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'border-amber-300/55 bg-amber-400/20 text-amber-100'
                                : 'border-white/10 bg-black/35 text-zinc-300 hover:bg-white/[0.08]'
                            }`}
                          >
                            <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="capsule-unlock-date"
                          className="mb-1 block text-[10.5px] text-zinc-400"
                        >
                          Custom unlock date
                        </label>
                        <input
                          id="capsule-unlock-date"
                          type="datetime-local"
                          value={capsuleDateInput}
                          onChange={(e) => {
                            setCapsuleDateInput(e.target.value);
                            setCapsulePresetMs(null);
                          }}
                          className="h-8 w-full rounded-lg border border-white/10 bg-zinc-950 px-2.5 font-mono text-[11px] text-zinc-100 focus:border-amber-300/60 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="capsule-hint"
                          className="mb-1 block text-[10.5px] text-zinc-400"
                        >
                          Teaser hint (visible while locked)
                        </label>
                        <input
                          id="capsule-hint"
                          type="text"
                          maxLength={90}
                          value={capsuleHint}
                          onChange={(e) => setCapsuleHint(e.target.value)}
                          placeholder="e.g., Opens after Friday’s gig..."
                          className="h-8 w-full rounded-lg border border-white/10 bg-black/45 px-2.5 text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:border-amber-300/60 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-400/30 bg-rose-500/[0.1] px-3 py-2 text-xs text-rose-200"
                >
                  {error}
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="relative z-10 flex items-center justify-between gap-3 border-t border-white/[0.08] bg-black/30 px-5 py-3.5">
              <span className="hidden sm:inline font-mono text-[10.5px] text-zinc-500">
                ⌘/Ctrl + Enter to publish
              </span>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-xl border border-white/10 px-4 text-xs font-medium text-zinc-300 hover:bg-white/[0.07] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canPublish}
                  onClick={handlePublish}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-5 text-xs font-semibold disabled:opacity-35 transition-colors whitespace-nowrap cursor-pointer ${
                    lockCapsule
                      ? 'bg-amber-400 text-[#120D02] hover:bg-amber-300'
                      : 'bg-emerald-400 text-[#05140E] hover:bg-emerald-300'
                  }`}
                >
                  {lockCapsule ? (
                    <>
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Seal Time Capsule</span>
                    </>
                  ) : (
                    <span>
                      Publish {kind === 'video' ? 'Loop' : kind === 'photo' ? 'Frame' : 'Thought'}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
