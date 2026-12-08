import type { ContentKind, RingTone } from '../types/aether';

const MUSE_TIMEOUT_MS = 16000;

export interface MuseCaptionResult {
  title: string;
  body: string;
  vibeLabel: string;
  vibeTone: RingTone;
}

export interface MusePollResult {
  question: string;
  body: string;
  options: string[];
}

async function postMuse<T>(payload: Record<string, unknown>): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), MUSE_TIMEOUT_MS);

  try {
    const res = await fetch('/api/muse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as Partial<T> & {
      error?: string;
    };

    if (!res.ok) {
      throw new Error(
        data.error || `Aether AI Muse request failed (HTTP ${res.status}).`,
      );
    }

    return data as T;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Aether AI Muse timed out. Please tap again.');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function requestMuseCaption(params: {
  kind?: ContentKind;
  topic?: string;
  vibeLabel?: string;
  podName?: string;
  podCategory?: string;
  previousTitle?: string;
}): Promise<MuseCaptionResult> {
  const data = await postMuse<Partial<MuseCaptionResult>>({
    mode: 'caption',
    ...params,
  });

  if (!data.body && !data.title) {
    throw new Error('Aether AI Muse returned an empty draft. Please try again.');
  }

  return {
    title: data.title ?? '',
    body: data.body ?? '',
    vibeLabel: data.vibeLabel ?? 'Night Note',
    vibeTone: data.vibeTone ?? 'emerald',
  };
}

export async function requestMusePoll(params: {
  podName: string;
  podCategory?: string;
  topic?: string;
  previousTitle?: string;
}): Promise<MusePollResult> {
  const data = await postMuse<Partial<MusePollResult>>({
    mode: 'poll',
    ...params,
  });

  if (!data.question || !Array.isArray(data.options) || data.options.length < 2) {
    throw new Error('Aether AI Muse returned an incomplete poll. Please try again.');
  }

  return {
    question: data.question,
    body: data.body ?? '',
    options: data.options,
  };
}
