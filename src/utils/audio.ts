import type { SoundscapeKind } from '../types/aether';

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/** Subtle crisp chime when beaming a post to Warp Chat or triggering a spark */
export function playChime(
  kind: 'beam' | 'spark' | 'send' | 'record' | 'call' | 'hangup' | 'unlock',
): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'beam') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    } else if (kind === 'spark') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.09);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.03, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    } else if (kind === 'record') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.03, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    } else if (kind === 'call') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.setValueAtTime(523.25, now + 0.11);
      osc.frequency.setValueAtTime(659.25, now + 0.22);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    } else if (kind === 'hangup') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(246.94, now + 0.18);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.03, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    } else if (kind === 'unlock') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(493.88, now);
      osc.frequency.setValueAtTime(739.99, now + 0.09);
      osc.frequency.setValueAtTime(987.77, now + 0.18);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.025, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  } catch {
    // Ignore blocked audio contexts
  }
}

const CHORD_MAP: Record<SoundscapeKind, number[]> = {
  rain: [174.61, 220.0, 261.63, 329.63], // Fmaj7 warm lo-fi bed
  coast: [146.83, 220.0, 261.63, 329.63], // Dm9 airy horizon pad
  synth: [196.0, 246.94, 293.66, 369.99], // Gmaj7 prism synth chord
  cafe: [164.81, 207.65, 246.94, 329.63], // E warm harmonic hum
};

/** Starts a soft ambient soundscape pad; returns a cleanup stop function */
export function startAmbientPad(kind: SoundscapeKind = 'rain'): () => void {
  const ctx = getContext();
  if (!ctx) return () => {};

  try {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(kind === 'synth' ? 720 : 520, now);

    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.028, now + 0.8);

    filter.connect(master);
    master.connect(ctx.destination);

    const freqs = CHORD_MAP[kind] ?? CHORD_MAP.rain;
    const oscs = freqs.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 1.5) * 3.5, now);
      osc.connect(filter);
      osc.start(now);
      return osc;
    });

    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      try {
        const t = ctx.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
        master.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        window.setTimeout(() => {
          oscs.forEach((o) => {
            try {
              o.stop();
              o.disconnect();
            } catch {}
          });
          filter.disconnect();
          master.disconnect();
        }, 400);
      } catch {}
    };
  } catch {
    return () => {};
  }
}

/** Gentle pulsing harmonic tone simulating voice-note playback */
export function startVoicePlaybackTone(): () => void {
  const ctx = getContext();
  if (!ctx) return () => {};
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(293.66, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.2, now);
    lfoGain.gain.setValueAtTime(18, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.016, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);

    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      try {
        const t = ctx.currentTime;
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        window.setTimeout(() => {
          try {
            osc.stop();
            lfo.stop();
          } catch {}
        }, 220);
      } catch {}
    };
  } catch {
    return () => {};
  }
}

export function generateWaveformBars(count = 26, seed = Date.now()): number[] {
  const bars: number[] = [];
  let s = seed % 2147483647;
  for (let i = 0; i < count; i++) {
    s = (s * 16807) % 2147483647;
    const envelope = Math.sin((i / (count - 1)) * Math.PI) * 0.45 + 0.55;
    const raw = (s % 100) / 100;
    bars.push(Math.round(Math.max(18, Math.min(98, (22 + raw * 76) * envelope))));
  }
  return bars;
}
