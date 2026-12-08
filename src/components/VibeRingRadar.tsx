import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Coffee,
  Compass,
  Disc3,
  Film,
  Flame,
  Gamepad2,
  Hand,
  Headphones,
  Heart,
  MessageSquare,
  Mic,
  Moon,
  Palette,
  Send,
  Square,
  X,
  Zap,
} from 'lucide-react';
import { RING_STYLES, STATUS_PRESETS } from '../data/aetherData';
import type { ActivityIconKey, RadarPerson, RingTone } from '../types/aether';
import { generateWaveformBars, playChime } from '../utils/audio';
import { OrbAvatar } from './OrbAvatar';

const ACTIVITY_ICONS: Record<ActivityIconKey, typeof Headphones> = {
  headphones: Headphones,
  coffee: Coffee,
  gamepad: Gamepad2,
  palette: Palette,
  moon: Moon,
  disc: Disc3,
  compass: Compass,
  film: Film,
};

const QUICK_REACTIONS = [
  { id: 'spark', label: 'Spark', icon: Zap, tone: 'text-amber-300' },
  { id: 'love', label: 'Love', icon: Heart, tone: 'text-rose-300' },
  { id: 'wave', label: 'Wave', icon: Hand, tone: 'text-emerald-300' },
  { id: 'fire', label: 'Fire', icon: Flame, tone: 'text-orange-300' },
  { id: 'coffee', label: 'Cheers', icon: Coffee, tone: 'text-amber-200' },
] as const;

interface VibeRingRadarProps {
  people: RadarPerson[];
  onReactToStatus: (personId: string, reactionLabel: string) => void;
  onSendVoiceNote: (personId: string, durationSec: number, bars: number[]) => void;
  onOpenInWarp: (personId: string) => void;
  onUpdateMyStatus: (payload: {
    statusLabel: string;
    statusDetail: string;
    statusIcon: ActivityIconKey;
    ringTone: RingTone;
    isLiveAudio?: boolean;
  }) => void;
}

export function VibeRingRadar({
  people,
  onReactToStatus,
  onSendVoiceNote,
  onOpenInWarp,
  onUpdateMyStatus,
}: VibeRingRadarProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [sentReaction, setSentReaction] = useState<string | null>(null);
  const [customDetail, setCustomDetail] = useState('');
  const recTimerRef = useRef<number | null>(null);

  const selectedPerson = selectedId
    ? people.find((p) => p.id === selectedId) ?? null
    : null;

  useEffect(() => {
    setRecording(false);
    setRecordSec(0);
    setSentReaction(null);
    if (selectedPerson?.isSelf) {
      setCustomDetail(selectedPerson.statusDetail);
    }
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selectedId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [selectedId]);

  useEffect(() => {
    return () => {
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
    };
  }, []);

  const toggleRecording = () => {
    if (!recording) {
      playChime('record');
      setRecording(true);
      setRecordSec(1);
      recTimerRef.current = window.setInterval(() => {
        setRecordSec((s) => (s >= 30 ? 30 : s + 1));
      }, 1000);
    } else {
      if (recTimerRef.current) {
        window.clearInterval(recTimerRef.current);
        recTimerRef.current = null;
      }
      setRecording(false);
      if (selectedPerson && !selectedPerson.isSelf) {
        const dur = Math.max(2, recordSec);
        onSendVoiceNote(selectedPerson.id, dur, generateWaveformBars(26, Date.now()));
        setSelectedId(null);
      }
      setRecordSec(0);
    }
  };

  const handleQuickReact = (label: string) => {
    if (!selectedPerson) return;
    playChime('spark');
    setSentReaction(label);
    onReactToStatus(selectedPerson.id, label);
    window.setTimeout(() => setSentReaction(null), 900);
  };

  return (
    <section
      aria-label="Live Vibe Ring Radar"
      className="aether-glass relative overflow-hidden rounded-[24px] border border-white/[0.08] px-4 py-3.5 sm:px-5"
    >
      {/* Subtle SVG Radar Arc Backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 900 130"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.18]"
      >
        <ellipse
          cx="450"
          cy="145"
          rx="420"
          ry="110"
          fill="none"
          stroke="url(#radarGrad)"
          strokeWidth="0.75"
          strokeDasharray="4 6"
        />
        <ellipse
          cx="450"
          cy="145"
          rx="270"
          ry="74"
          fill="none"
          stroke="url(#radarGrad)"
          strokeWidth="0.75"
        />
        <line
          x1="0"
          y1="65"
          x2="900"
          y2="65"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="0.75"
        />
        <defs>
          <linearGradient id="radarGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
            <stop offset="35%" stopColor="#34D399" stopOpacity="0.65" />
            <stop offset="65%" stopColor="#F59E0B" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      {/* Header Row */}
      <div className="relative z-10 mb-3 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-[13px] font-semibold tracking-wide text-zinc-100">
            Live Radar
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-zinc-400">
            {people.filter((p) => p.isOnline && !p.isSelf).length} active nearby
          </span>
        </div>
        <span className="hidden sm:inline text-[11px] text-zinc-500">
          Tap a ring to react or drop a voice note
        </span>
      </div>

      {/* Horizontal Orbital Nodes */}
      <div className="no-scrollbar relative z-10 flex items-start gap-3.5 overflow-x-auto pb-0.5 snap-x">
        {people.map((person) => {
          const Icon = ACTIVITY_ICONS[person.statusIcon] ?? Headphones;
          const style = RING_STYLES[person.ringTone];
          const isSelected = selectedId === person.id;

          return (
            <button
              key={person.id}
              type="button"
              onClick={() => setSelectedId(isSelected ? null : person.id)}
              aria-label={`${person.isSelf ? 'Your status' : person.name}: ${person.statusLabel}`}
              className="group flex w-[92px] shrink-0 snap-start flex-col items-center gap-1.5 rounded-2xl py-1 text-center transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              <div className="relative">
                <OrbAvatar
                  name={person.name}
                  src={person.avatarUrl}
                  tone={person.ringTone}
                  size="lg"
                  orbit
                  orbitFast={Boolean(person.isLiveAudio)}
                  glow
                  className={`transition-transform duration-200 ${
                    isSelected ? 'scale-105' : 'group-hover:scale-[1.04]'
                  }`}
                />
                {/* Tiny floating activity micro-icon at bottom right of the ring */}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 z-20 flex h-5 w-5 items-center justify-center rounded-full border border-white/15 bg-[#0D0D11] shadow-md"
                >
                  <Icon className={`h-2.5 w-2.5 ${style.text}`} />
                </span>
              </div>

              <div className="w-full min-w-0 px-0.5">
                <p className="truncate font-display text-xs font-medium text-zinc-100">
                  {person.isSelf ? 'You' : person.name.split(' ')[0]}
                </p>
                <p
                  className={`flex items-center justify-center gap-1 truncate text-[10.5px] ${style.text}`}
                >
                  {person.isLiveAudio && (
                    <span
                      aria-hidden="true"
                      className="inline-flex h-2.5 items-end gap-[1.5px] shrink-0"
                    >
                      <span
                        className={`eq-bar h-full w-[1.5px] rounded-full ${style.dot}`}
                        style={{ animationDelay: '0ms' }}
                      />
                      <span
                        className={`eq-bar h-full w-[1.5px] rounded-full ${style.dot}`}
                        style={{ animationDelay: '180ms' }}
                      />
                      <span
                        className={`eq-bar h-full w-[1.5px] rounded-full ${style.dot}`}
                        style={{ animationDelay: '340ms' }}
                      />
                    </span>
                  )}
                  <span className="truncate">{person.statusLabel}</span>
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Floating Mini-Overlay (React / Voice Note / Update Own Status) */}
      <AnimatePresence>
        {selectedPerson && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedPerson.name} live status`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setSelectedId(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="aether-glass-strong relative z-10 w-full max-w-sm overflow-hidden rounded-[26px] border border-white/[0.12] p-5"
            >
              {/* Soft internal radial glow matching friend's vibe tone */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${
                  RING_STYLES[selectedPerson.ringTone].softWash
                }`}
              />

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close overlay"
                className="absolute right-3.5 top-3.5 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              {selectedPerson.isSelf ? (
                /* Self Status Switcher */
                <div className="relative z-10">
                  <div className="flex items-center gap-3.5">
                    <OrbAvatar
                      name={selectedPerson.name}
                      src={selectedPerson.avatarUrl}
                      tone={selectedPerson.ringTone}
                      size="lg"
                      orbit
                      glow
                    />
                    <div className="min-w-0">
                      <p className="font-display text-base font-semibold text-white">
                        Update your Vibe Ring
                      </p>
                      <p className="truncate text-xs text-zinc-400">
                        {selectedPerson.statusLabel} · {selectedPerson.city}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label
                      htmlFor="self-status-detail"
                      className="mb-1.5 block text-[11px] font-medium text-zinc-400"
                    >
                      What are you tuned into?
                    </label>
                    <input
                      id="self-status-detail"
                      type="text"
                      maxLength={48}
                      value={customDetail}
                      onChange={(e) => setCustomDetail(e.target.value)}
                      placeholder="Track, cafe, game, or note..."
                      className="h-9 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/60 focus:outline-none"
                    />
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2">
                    {STATUS_PRESETS.map((preset) => {
                      const PIcon = ACTIVITY_ICONS[preset.icon];
                      const pStyle = RING_STYLES[preset.tone];
                      const active = selectedPerson.statusLabel === preset.label;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            onUpdateMyStatus({
                              statusLabel: preset.label,
                              statusDetail: customDetail.trim() || preset.detail,
                              statusIcon: preset.icon,
                              ringTone: preset.tone,
                              isLiveAudio: preset.isLiveAudio,
                            });
                            setSelectedId(null);
                          }}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? `${pStyle.borderTint} bg-white/10 text-white`
                              : 'border-white/[0.07] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                          }`}
                        >
                          <PIcon
                            className={`h-3.5 w-3.5 shrink-0 ${pStyle.text}`}
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Friend Quick React + Drop Voice Note Overlay */
                <div className="relative z-10">
                  <div className="flex flex-col items-center text-center pt-1">
                    <OrbAvatar
                      name={selectedPerson.name}
                      src={selectedPerson.avatarUrl}
                      tone={selectedPerson.ringTone}
                      size="xl"
                      orbit
                      orbitFast={Boolean(selectedPerson.isLiveAudio)}
                      glow
                    />
                    <h3 className="mt-3 font-display text-lg font-semibold text-white">
                      {selectedPerson.name}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {selectedPerson.city} · live for{' '}
                      <span className="font-mono tabular-nums">
                        {selectedPerson.since}
                      </span>
                    </p>

                    <div className="mt-3 flex items-center gap-2 text-xs">
                      {selectedPerson.isLiveAudio && (
                        <span
                          aria-hidden="true"
                          className="inline-flex h-3 items-end gap-[2px]"
                        >
                          <span
                            className={`eq-bar h-full w-[2px] rounded-full ${
                              RING_STYLES[selectedPerson.ringTone].dot
                            }`}
                          />
                          <span
                            className={`eq-bar h-full w-[2px] rounded-full ${
                              RING_STYLES[selectedPerson.ringTone].dot
                            }`}
                            style={{ animationDelay: '160ms' }}
                          />
                          <span
                            className={`eq-bar h-full w-[2px] rounded-full ${
                              RING_STYLES[selectedPerson.ringTone].dot
                            }`}
                            style={{ animationDelay: '320ms' }}
                          />
                        </span>
                      )}
                      <span
                        className={`font-medium ${
                          RING_STYLES[selectedPerson.ringTone].text
                        }`}
                      >
                        {selectedPerson.statusLabel}
                      </span>
                      <span aria-hidden="true" className="text-zinc-600">
                        ·
                      </span>
                      <span className="text-zinc-300">{selectedPerson.statusDetail}</span>
                    </div>
                  </div>

                  {/* Quick React Row */}
                  <div className="mt-5 border-t border-white/[0.08] pt-4">
                    <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-400">
                      <span>Quick pulse</span>
                      {sentReaction && (
                        <span className="text-emerald-300 font-medium">
                          Sent {sentReaction}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {QUICK_REACTIONS.map((rx) => {
                        const RIcon = rx.icon;
                        return (
                          <motion.button
                            key={rx.id}
                            type="button"
                            whileTap={{ scale: 0.86 }}
                            onClick={() => handleQuickReact(rx.label)}
                            aria-label={`Send ${rx.label} reaction`}
                            title={rx.label}
                            className="flex h-11 flex-col items-center justify-center gap-0.5 rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.11] transition-colors cursor-pointer"
                          >
                            <RIcon className={`h-4 w-4 ${rx.tone}`} aria-hidden="true" />
                            <span className="text-[9.5px] text-zinc-400">{rx.label}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Drop a Voice Note directly into Warp Chat */}
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleRecording}
                      className={`flex h-11 flex-1 items-center justify-center gap-2.5 rounded-xl border px-3 text-xs font-medium transition-all cursor-pointer ${
                        recording
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/12 bg-white/[0.06] text-white hover:bg-white/[0.12]'
                      }`}
                    >
                      {recording ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
                            {[0, 110, 220, 70, 180, 290].map((d, i) => (
                              <span
                                key={i}
                                className="eq-bar h-full w-[2px] rounded-full bg-emerald-300"
                                style={{ animationDelay: `${d}ms` }}
                              />
                            ))}
                          </span>
                          <span className="font-mono tabular-nums">
                            00:{String(recordSec).padStart(2, '0')}
                          </span>
                          <Send className="h-3.5 w-3.5 ml-auto" aria-hidden="true" />
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          <span>Drop voice note</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenInWarp(selectedPerson.id);
                        setSelectedId(null);
                      }}
                      aria-label={`Open Warp Chat with ${selectedPerson.name}`}
                      title="Open in Warp Chat"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12] hover:text-white transition-colors cursor-pointer"
                    >
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
