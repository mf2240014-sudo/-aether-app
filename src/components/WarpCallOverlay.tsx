import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  PhoneOff,
  ShieldCheck,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import type { ActiveCallState, RadarPerson } from '../types/aether';
import { playChime } from '../utils/audio';
import { OrbAvatar } from './OrbAvatar';

function formatCallDuration(startedAt: number, now: number): string {
  const totalSec = Math.max(0, Math.floor((now - startedAt) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface WarpCallOverlayProps {
  call: ActiveCallState | null;
  self: RadarPerson;
  peopleById: Record<string, RadarPerson>;
  onToggleMinimize: () => void;
  onEndCall: () => void;
}

export function WarpCallOverlay({
  call,
  self,
  peopleById,
  onToggleMinimize,
  onEndCall,
}: WarpCallOverlayProps) {
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [speakerTick, setSpeakerTick] = useState(0);
  const [hasRealCamera, setHasRealCamera] = useState(false);
  const [cameraStatusNote, setCameraStatusNote] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Reset control toggles when a new call starts
  useEffect(() => {
    if (!call) return;
    setMicMuted(false);
    setCameraOn(call.mode === 'video');
    setScreenSharing(false);
    setNow(Date.now());
    setCameraStatusNote(null);
  }, [call?.id, call?.mode]);

  // Live duration clock + organic active speaker ring cycling
  useEffect(() => {
    if (!call) return;
    const secId = window.setInterval(() => setNow(Date.now()), 1000);
    const spkId = window.setInterval(() => setSpeakerTick((t) => t + 1), 2400);
    return () => {
      window.clearInterval(secId);
      window.clearInterval(spkId);
    };
  }, [call]);

  // Optional real webcam feed when camera is active and call is expanded
  useEffect(() => {
    const stopStream = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setHasRealCamera(false);
    };

    if (!call || !cameraOn || call.minimized) {
      stopStream();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatusNote('Simulated glass cam');
      return;
    }

    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setHasRealCamera(true);
        setCameraStatusNote(null);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        if (cancelled) return;
        setHasRealCamera(false);
        setCameraStatusNote('Studio glass preview');
      });

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [call?.id, call?.minimized, cameraOn]);

  // Escape minimizes instead of accidentally hanging up an active call
  useEffect(() => {
    if (!call || call.minimized) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggleMinimize();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [call, onToggleMinimize]);

  const participants = useMemo(() => {
    if (!call) return [];
    const uniqueIds = Array.from(new Set([self.id, ...call.participantIds]));
    return uniqueIds
      .map((id) => peopleById[id])
      .filter((p): p is RadarPerson => Boolean(p))
      .slice(0, 6);
  }, [call, peopleById, self.id]);

  if (!call) return null;

  const tone = RING_STYLES[call.tone];
  const elapsed = formatCallDuration(call.startedAt, now);
  const activeSpeakerIndex =
    participants.length > 1 ? (speakerTick % (participants.length - 1)) + 1 : 0;
  const primaryRemote = participants.find((p) => p.id !== self.id) ?? self;

  const handleEnd = () => {
    playChime('hangup');
    onEndCall();
  };

  return (
    <AnimatePresence mode="wait">
      {call.minimized ? (
        /* FLOATING MINI-PiP CAPSULE (stays live across all tabs) */
        <motion.div
          key="call-pip"
          initial={{ opacity: 0, y: 20, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          role="region"
          aria-label={`Active Warp Call with ${call.title}`}
          className="aether-glass-strong fixed bottom-[82px] md:bottom-24 left-3 right-3 sm:left-auto sm:right-6 z-50 flex items-center justify-between gap-2.5 sm:gap-3 rounded-full border border-emerald-400/35 py-2 pl-2.5 pr-2 shadow-[0_24px_56px_-12px_rgba(0,0,0,0.92),0_0_28px_-8px_rgba(16,185,129,0.5)]"
        >
          <button
            type="button"
            onClick={onToggleMinimize}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
            title="Expand Warp Call"
          >
            <div className="relative flex items-center justify-center">
              <span
                aria-hidden="true"
                className="animate-voice-ring pointer-events-none absolute -inset-1 rounded-full border border-emerald-400/60"
              />
              <OrbAvatar
                name={primaryRemote.name}
                src={primaryRemote.avatarUrl}
                tone={call.tone}
                size="sm"
                orbit
                orbitFast
              />
            </div>
            <div className="min-w-0 max-w-[136px]">
              <p className="truncate font-display text-xs font-semibold text-white group-hover:text-emerald-200 transition-colors">
                {call.title}
              </p>
              <p className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums text-emerald-300">
                <span className="inline-flex h-2 items-end gap-[1.5px]" aria-hidden="true">
                  <span className="eq-bar h-full w-[1.5px] rounded-full bg-emerald-400" />
                  <span
                    className="eq-bar h-full w-[1.5px] rounded-full bg-emerald-400"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="eq-bar h-full w-[1.5px] rounded-full bg-emerald-400"
                    style={{ animationDelay: '300ms' }}
                  />
                </span>
                <span>{elapsed}</span>
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1 pl-1">
            <button
              type="button"
              onClick={() => setMicMuted((m) => !m)}
              aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
              aria-pressed={micMuted}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                micMuted
                  ? 'border-rose-400/50 bg-rose-500/25 text-rose-100'
                  : 'border-white/12 bg-white/[0.07] text-zinc-100 hover:bg-white/[0.15]'
              }`}
            >
              {micMuted ? (
                <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleMinimize}
              aria-label="Expand call overlay"
              title="Expand"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.07] text-zinc-100 hover:bg-white/[0.15] transition-colors cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleEnd}
              aria-label="End call"
              title="End call"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose-500 text-white hover:bg-rose-400 transition-colors cursor-pointer"
            >
              <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      ) : (
        /* FULL GLASSMORPHIC WARP CALL OVERLAY */
        <motion.div
          key="call-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label={`Warp Call: ${call.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060609]/85 p-3 sm:p-6 backdrop-blur-2xl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="aether-glass-strong relative flex h-[min(90dvh,700px)] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] sm:rounded-[30px] border border-white/[0.14] shadow-[0_32px_90px_-18px_rgba(0,0,0,0.95)]"
          >
            {/* Subtle ambient dome wash */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b ${tone.softWash}`}
            />

            {/* Top Call Header */}
            <div className="relative z-10 flex items-center justify-between gap-2.5 border-b border-white/[0.08] px-4 sm:px-5 py-3.5 sm:py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 animate-pulse" />
                  <h2 className="truncate font-display text-sm sm:text-base font-semibold tracking-tight text-white">
                    {call.title}
                  </h2>
                  <span className="shrink-0 font-mono text-[11px] sm:text-xs tabular-nums text-emerald-300">
                    {elapsed}
                  </span>
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-400 truncate">
                  <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-400/80" aria-hidden="true" />
                  <span className="truncate">{call.subtitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0 font-mono tabular-nums">
                    {participants.length}{' '}
                    {participants.length === 1 ? 'person' : 'people'}
                  </span>
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleMinimize}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] px-3 sm:px-3.5 text-xs font-medium text-zinc-100 hover:bg-white/[0.14] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Minimize to PiP</span>
                  <span className="sm:hidden">PiP</span>
                </button>
                <button
                  type="button"
                  onClick={handleEnd}
                  aria-label="Close and end call"
                  title="End call"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.05] text-zinc-300 hover:border-rose-400/45 hover:bg-rose-500/20 hover:text-rose-100 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Participant Stage */}
            <div className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Optional Simulated Screen-Share Banner Stage */}
              <AnimatePresence>
                {screenSharing && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="relative overflow-hidden rounded-2xl border border-emerald-400/40 bg-gradient-to-br from-emerald-950/60 via-zinc-950 to-indigo-950/40 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MonitorUp className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                        <span className="font-display text-xs font-semibold text-white">
                          Sharing Window · AETHER Smart Canvas
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setScreenSharing(false)}
                        className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-zinc-100 hover:bg-white/20 cursor-pointer"
                      >
                        Stop sharing
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 opacity-80">
                      <div className="h-16 rounded-xl border border-white/10 bg-white/[0.04]" />
                      <div className="h-16 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08]" />
                      <div className="h-16 rounded-xl border border-amber-400/20 bg-amber-400/[0.07]" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Participant Grid */}
              <div
                className={`grid h-full min-h-[300px] gap-3.5 ${
                  participants.length <= 2
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : participants.length === 3
                      ? 'grid-cols-1 sm:grid-cols-3'
                      : 'grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {participants.map((person, idx) => {
                  const isSelf = person.id === self.id;
                  const pTone = RING_STYLES[person.ringTone];
                  const isSpeaking = isSelf
                    ? !micMuted && speakerTick % 3 === 0
                    : idx === activeSpeakerIndex;
                  const showSelfVideo = isSelf && cameraOn;
                  const showRemoteAmbientVideo = !isSelf && call.mode === 'video';

                  return (
                    <div
                      key={person.id}
                      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-[24px] border bg-zinc-950/90 p-5 transition-colors ${
                        isSpeaking
                          ? 'border-emerald-400/55 shadow-[0_0_32px_-12px_rgba(16,185,129,0.55)]'
                          : 'border-white/[0.09]'
                      }`}
                    >
                      {/* Real Webcam Stream on Self Tile */}
                      {showSelfVideo && (
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className={`absolute inset-0 h-full w-full object-cover scale-x-[-1] transition-opacity duration-300 ${
                            hasRealCamera ? 'opacity-90' : 'opacity-0'
                          }`}
                        />
                      )}

                      {/* Simulated ambient camera wash when video call or no webcam */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${pTone.softWash} ${
                          showRemoteAmbientVideo || (showSelfVideo && !hasRealCamera)
                            ? 'opacity-100'
                            : 'opacity-70'
                        }`}
                      />

                      {(!showSelfVideo || !hasRealCamera) && (
                        <div className="relative z-10 flex flex-col items-center">
                          <div className="relative flex items-center justify-center">
                            {isSpeaking && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className={`animate-voice-ring pointer-events-none absolute -inset-3 rounded-full border ${pTone.borderTint}`}
                                />
                                <span
                                  aria-hidden="true"
                                  className={`animate-voice-ring-delay pointer-events-none absolute -inset-3 rounded-full border ${pTone.borderTint}`}
                                />
                              </>
                            )}
                            <OrbAvatar
                              name={person.name}
                              src={person.avatarUrl}
                              tone={person.ringTone}
                              size="lg"
                              orbit={isSpeaking}
                              orbitFast={isSpeaking}
                              glow={isSpeaking}
                            />
                          </div>

                          <p className="mt-4 font-display text-sm font-semibold text-white">
                            {isSelf ? `${person.name} (You)` : person.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-400">
                            {isSelf && cameraOn && cameraStatusNote
                              ? cameraStatusNote
                              : `${person.statusLabel} · ${person.city}`}
                          </p>
                        </div>
                      )}

                      {/* Bottom tile status bar */}
                      <div className="absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/60 px-2.5 py-1 text-[10.5px] font-medium text-zinc-100 backdrop-blur-md">
                          {isSelf && micMuted ? (
                            <MicOff className="h-3 w-3 text-rose-300" aria-hidden="true" />
                          ) : isSpeaking ? (
                            <span className="inline-flex h-2.5 items-end gap-[1.5px]" aria-hidden="true">
                              <span className="eq-bar h-full w-[1.5px] rounded-full bg-emerald-400" />
                              <span
                                className="eq-bar h-full w-[1.5px] rounded-full bg-emerald-400"
                                style={{ animationDelay: '130ms' }}
                              />
                              <span
                                className="eq-bar h-full w-[1.5px] rounded-full bg-emerald-400"
                                style={{ animationDelay: '260ms' }}
                              />
                            </span>
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-zinc-500" />
                          )}
                          <span className="truncate max-w-[130px]">
                            {isSelf ? 'You' : person.name.split(' ')[0]}
                          </span>
                        </span>

                        {isSpeaking && (
                          <span className="font-mono text-[10px] text-emerald-300 drop-shadow">
                            Speaking
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Floating Control Dock */}
            <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 border-t border-white/[0.08] bg-black/45 px-3 sm:px-4 py-3.5 sm:py-4 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setMicMuted((m) => !m)}
                aria-pressed={micMuted}
                className={`inline-flex h-10 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-2xl border px-3 sm:px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  micMuted
                    ? 'border-rose-400/50 bg-rose-500/20 text-rose-100'
                    : 'border-white/14 bg-white/[0.07] text-white hover:bg-white/[0.14]'
                }`}
              >
                {micMuted ? (
                  <>
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                    <span>Unmute</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>Mic</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setCameraOn((c) => !c)}
                aria-pressed={cameraOn}
                className={`inline-flex h-10 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-2xl border px-3 sm:px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cameraOn
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                    : 'border-white/14 bg-white/[0.07] text-white hover:bg-white/[0.14]'
                }`}
              >
                {cameraOn ? (
                  <>
                    <Video className="h-4 w-4" aria-hidden="true" />
                    <span>Cam On</span>
                  </>
                ) : (
                  <>
                    <VideoOff className="h-4 w-4" aria-hidden="true" />
                    <span>Cam Off</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setScreenSharing((s) => !s)}
                aria-pressed={screenSharing}
                className={`inline-flex h-10 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-2xl border px-3 sm:px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  screenSharing
                    ? 'border-amber-400/55 bg-amber-400/20 text-amber-100'
                    : 'border-white/14 bg-white/[0.07] text-white hover:bg-white/[0.14]'
                }`}
              >
                <MonitorUp className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{screenSharing ? 'Sharing' : 'Share Screen'}</span>
                <span className="sm:hidden">{screenSharing ? 'Sharing' : 'Share'}</span>
              </button>

              <button
                type="button"
                onClick={handleEnd}
                className="inline-flex h-10 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-2xl bg-rose-500 px-4 sm:px-5 text-xs font-semibold text-white hover:bg-rose-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
                <span>End</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
