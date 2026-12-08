import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Headphones, MapPin, Users, X } from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import { POD_CATEGORIES, POD_COVER_PRESETS } from '../data/podsData';
import type { PodCategory, RingTone, SoundscapeKind } from '../types/aether';
import { playChime } from '../utils/audio';
import { isValidImageUrl } from '../utils/url';
import { ResilientImage } from './ResilientImage';

export interface NewPodPayload {
  name: string;
  tagline: string;
  description: string;
  category: PodCategory;
  locationScope: string;
  tone: RingTone;
  coverUrl: string;
  coverAlt: string;
  cropEdge?: boolean;
  soundscape: SoundscapeKind;
  activeLoungeTitle: string;
  welcomeNote?: string;
}

const TONES: { id: RingTone; label: string; swatch: string }[] = [
  { id: 'emerald', label: 'Emerald', swatch: 'bg-emerald-400' },
  { id: 'amber', label: 'Amber', swatch: 'bg-amber-400' },
  { id: 'indigo', label: 'Indigo', swatch: 'bg-indigo-400' },
  { id: 'sky', label: 'Sky', swatch: 'bg-sky-400' },
  { id: 'teal', label: 'Teal', swatch: 'bg-teal-400' },
  { id: 'rose', label: 'Rose', swatch: 'bg-rose-400' },
];

const SOUNDSCAPES: { id: SoundscapeKind; label: string }[] = [
  { id: 'rain', label: 'Lo-fi Rain' },
  { id: 'cafe', label: 'Warm Studio Hum' },
  { id: 'synth', label: 'Analog Synth Pad' },
  { id: 'coast', label: 'Coastal Twilight' },
];

interface CreatePodModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: NewPodPayload) => void;
}

export function CreatePodModal({
  open,
  onClose,
  onCreate,
}: CreatePodModalProps) {
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [category, setCategory] = useState<PodCategory>('City & Culture');
  const [locationScope, setLocationScope] = useState('Global · Open');
  const [loungeTitle, setLoungeTitle] = useState('Open Voice Hangout');
  const [tone, setTone] = useState<RingTone>('emerald');
  const [coverUrl, setCoverUrl] = useState(POD_COVER_PRESETS[0].url);
  const [cropEdge, setCropEdge] = useState(false);
  const [soundscape, setSoundscape] = useState<SoundscapeKind>('rain');
  const [welcomeNote, setWelcomeNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    setTagline('');
    setCategory('City & Culture');
    setLocationScope('Global · Open');
    setLoungeTitle('Late-Night Lounge');
    setTone('emerald');
    setCoverUrl(POD_COVER_PRESETS[0].url);
    setCropEdge(false);
    setSoundscape('rain');
    setWelcomeNote('');
    setError(null);
    const t = window.setTimeout(() => nameRef.current?.focus(), 140);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const validCover = coverUrl.trim().length > 0 && isValidImageUrl(coverUrl);
  const canSubmit = name.trim().length >= 2 && tagline.trim().length >= 4 && validCover;

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Give your Pod a short, memorable name.');
      return;
    }
    if (tagline.trim().length < 4) {
      setError('Add a one-line tagline so members know what this space is about.');
      return;
    }
    if (!validCover) {
      setError('Enter a valid http(s) cover image URL or select a preset.');
      return;
    }

    playChime('beam');
    onCreate({
      name: name.trim(),
      tagline: tagline.trim(),
      description: tagline.trim(),
      category,
      locationScope: locationScope.trim() || 'Global · Open',
      tone,
      coverUrl: coverUrl.trim(),
      coverAlt: `${name.trim()} community cover`,
      cropEdge,
      soundscape,
      activeLoungeTitle: loungeTitle.trim() || 'Open Voice Lounge',
      welcomeNote: welcomeNote.trim() || undefined,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Create New Pod"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/72 backdrop-blur-md"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="aether-glass-strong relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[28px] border border-white/[0.14]"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${RING_STYLES[tone].softWash}`}
            />

            {/* Header */}
            <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.06]">
                  <Users
                    className={`h-4 w-4 ${RING_STYLES[tone].text}`}
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold text-white">
                    Create New Pod
                  </h2>
                  <p className="truncate text-[11px] text-zinc-400">
                    Launch a feed, polls &amp; live voice lounge in seconds
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="aether-scroll relative z-10 flex-1 space-y-4 overflow-y-auto px-5 py-4"
            >
              {/* Cover Preview & Presets */}
              <div className="space-y-2.5">
                <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
                  {validCover ? (
                    <ResilientImage
                      src={coverUrl.trim()}
                      alt="Pod cover preview"
                      cropEdge={cropEdge}
                      className="h-36 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-36 items-center justify-center text-xs text-zinc-500">
                      Enter a valid cover image URL
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
                  />
                  <div className="absolute bottom-3 left-3.5 right-3.5">
                    <p className="text-[10.5px] text-zinc-300">
                      <span className={RING_STYLES[tone].text}>{category}</span> ·{' '}
                      {locationScope || 'Global'}
                    </p>
                    <p className="truncate font-display text-base font-semibold text-white">
                      {name.trim() || 'Your Community Pod'}
                    </p>
                  </div>
                </div>

                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                  {POD_COVER_PRESETS.map((preset) => {
                    const selected = coverUrl === preset.url;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setCoverUrl(preset.url);
                          setCropEdge(Boolean(preset.cropEdge));
                          setSoundscape(preset.soundscape);
                        }}
                        title={preset.label}
                        className={`h-11 w-16 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                          selected
                            ? 'border-emerald-400 ring-1 ring-emerald-400/50'
                            : 'border-white/10 opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className={`h-full w-full object-cover ${
                            preset.cropEdge ? 'scale-[1.08]' : ''
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <input
                  type="url"
                  value={coverUrl}
                  onChange={(e) => {
                    setCoverUrl(e.target.value);
                    setCropEdge(false);
                  }}
                  placeholder="Or paste custom image URL (https://...)"
                  aria-label="Cover image URL"
                  className="h-9 w-full rounded-xl border border-white/[0.08] bg-black/40 px-3 font-mono text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                />
              </div>

              {/* Name & Tagline */}
              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor="pod-name"
                    className="mb-1 block text-[11px] font-medium text-zinc-400"
                  >
                    Pod name
                  </label>
                  <input
                    ref={nameRef}
                    id="pod-name"
                    type="text"
                    maxLength={44}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Dhaka Film Club, Analog Synth Lab"
                    className="h-10 w-full rounded-xl border border-white/[0.08] bg-black/35 px-3.5 font-display text-sm font-medium text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pod-tagline"
                    className="mb-1 block text-[11px] font-medium text-zinc-400"
                  >
                    One-line tagline
                  </label>
                  <input
                    id="pod-tagline"
                    type="text"
                    maxLength={110}
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Midnight rooftop screenings, 35mm scans & quiet critiques"
                    className="h-10 w-full rounded-xl border border-white/[0.08] bg-black/35 px-3.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                  />
                </div>
              </div>

              {/* Category, Location & Glow */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pod-category"
                    className="mb-1 block text-[11px] font-medium text-zinc-400"
                  >
                    Category
                  </label>
                  <select
                    id="pod-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PodCategory)}
                    className="h-9 w-full rounded-xl border border-white/[0.08] bg-zinc-950 px-3 text-xs text-zinc-100 focus:border-emerald-400/55 focus:outline-none"
                  >
                    {POD_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pod-location"
                    className="mb-1 block text-[11px] font-medium text-zinc-400"
                  >
                    City or scope
                  </label>
                  <div className="relative">
                    <MapPin
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                      aria-hidden="true"
                    />
                    <input
                      id="pod-location"
                      type="text"
                      maxLength={32}
                      value={locationScope}
                      onChange={(e) => setLocationScope(e.target.value)}
                      placeholder="Dhaka · Global"
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-black/35 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Voice Lounge Setup */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pod-lounge"
                    className="mb-1 block text-[11px] font-medium text-zinc-400"
                  >
                    Voice Lounge title
                  </label>
                  <div className="relative">
                    <Headphones
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                      aria-hidden="true"
                    />
                    <input
                      id="pod-lounge"
                      type="text"
                      maxLength={36}
                      value={loungeTitle}
                      onChange={(e) => setLoungeTitle(e.target.value)}
                      placeholder="Late-Night Lounge"
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-black/35 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pod-soundscape"
                    className="mb-1 block text-[11px] font-medium text-zinc-400"
                  >
                    Ambient room sound
                  </label>
                  <select
                    id="pod-soundscape"
                    value={soundscape}
                    onChange={(e) => setSoundscape(e.target.value as SoundscapeKind)}
                    className="h-9 w-full rounded-xl border border-white/[0.08] bg-zinc-950 px-3 text-xs text-zinc-100 focus:border-emerald-400/55 focus:outline-none"
                  >
                    {SOUNDSCAPES.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Glow Tone + Optional Pinned Welcome */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5">
                <span className="text-[11px] font-medium text-zinc-400">
                  Pod ring accent
                </span>
                <div className="flex items-center gap-2" role="radiogroup" aria-label="Pod accent tone">
                  {TONES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={tone === t.id}
                      aria-label={t.label}
                      title={t.label}
                      onClick={() => setTone(t.id)}
                      className={`h-4 w-4 rounded-full ${t.swatch} transition-transform cursor-pointer ${
                        tone === t.id
                          ? 'scale-125 ring-2 ring-white ring-offset-1 ring-offset-[#09090B]'
                          : 'opacity-45 hover:opacity-90'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="pod-welcome"
                  className="mb-1 block text-[11px] font-medium text-zinc-400"
                >
                  Pinned welcome announcement (optional)
                </label>
                <textarea
                  id="pod-welcome"
                  rows={2}
                  maxLength={240}
                  value={welcomeNote}
                  onChange={(e) => setWelcomeNote(e.target.value)}
                  placeholder="Say hello and set the house vibe for incoming members..."
                  className="w-full resize-none rounded-xl border border-white/[0.08] bg-black/35 px-3.5 py-2 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-300">
                  {error}
                </p>
              )}
            </form>

            {/* Footer */}
            <div className="relative z-10 flex items-center justify-end gap-2 border-t border-white/[0.08] bg-black/30 px-5 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-xl border border-white/10 px-4 text-xs font-medium text-zinc-300 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!canSubmit}
                onClick={() => handleSubmit()}
                className="h-9 rounded-xl bg-emerald-400 px-5 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 disabled:opacity-35 transition-colors cursor-pointer"
              >
                Launch Pod
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
