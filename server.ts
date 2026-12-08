import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_TONES = ['emerald', 'amber', 'indigo', 'sky', 'rose', 'teal'] as const;

let cachedAi: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Add it in your AI Studio Secrets panel to use Aether AI Muse.',
    ) as Error & { statusCode?: number };
    err.statusCode = 500;
    throw err;
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

interface MuseRequestBody {
  mode?: unknown;
  kind?: unknown;
  topic?: unknown;
  vibeLabel?: unknown;
  podName?: unknown;
  podCategory?: unknown;
  previousTitle?: unknown;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function generateWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const status =
      (err as { status?: number; statusCode?: number })?.status ??
      (err as { status?: number; statusCode?: number })?.statusCode;
    if (status === 503 || status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 700));
      return await fn();
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/muse', async (req, res) => {
    try {
      const raw = (req.body ?? {}) as MuseRequestBody;
      const mode = raw.mode === 'poll' ? 'poll' : raw.mode === 'caption' ? 'caption' : null;
      if (!mode) {
        res.status(400).json({ error: 'Invalid mode. Expected "caption" or "poll".' });
        return;
      }

      const kind =
        raw.kind === 'photo' || raw.kind === 'video' || raw.kind === 'thought'
          ? raw.kind
          : 'thought';
      const topic = cleanText(raw.topic, 180);
      const vibeLabel = cleanText(raw.vibeLabel, 40);
      const podName = cleanText(raw.podName, 60);
      const podCategory = cleanText(raw.podCategory, 40);
      const previousTitle = cleanText(raw.previousTitle, 100);

      const ai = getAiClient();

      if (mode === 'caption') {
        const contextParts = [
          `Platform: AETHER, a calm, atmospheric, futuristic social canvas for creative people.`,
          podName
            ? `Destination: Community Pod "${podName}"${podCategory ? ` (${podCategory})` : ''}.`
            : `Format: ${kind === 'video' ? 'short ambient vertical video loop' : kind === 'photo' ? 'atmospheric photo frame' : 'concise reflective pure thought'}.`,
          topic ? `User seed/topic: "${topic}". Expand or polish around this idea.` : 'No seed topic given — invent a fresh, poetic, relatable moment (no clichés, no hashtags, no emojis).',
          vibeLabel ? `Preferred vibe tag feel: "${vibeLabel}".` : '',
          previousTitle ? `Do NOT repeat or closely paraphrase this previous headline: "${previousTitle}".` : '',
        ].filter(Boolean);

        const response = await generateWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: contextParts.join('\n'),
            config: {
              systemInstruction:
                'You are Aether AI Muse, a restrained editorial writer. Return crisp, authentic, human-sounding copy without hashtags, emojis, exclamation spam, or hype. Keep title <= 64 chars, body between 18 and 38 words, vibeLabel <= 18 chars (1-2 words).',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Concise evocative headline (max 64 chars)' },
                  body: { type: Type.STRING, description: 'Authentic, vivid caption or thought (1-2 sentences, max 260 chars)' },
                  vibeLabel: { type: Type.STRING, description: 'Short 1-2 word mood tag (e.g. Night Loop, Deep Focus, After Rain)' },
                  vibeTone: {
                    type: Type.STRING,
                    enum: [...VALID_TONES],
                    description: 'Accent color matching the mood',
                  },
                },
                required: ['title', 'body', 'vibeLabel', 'vibeTone'],
              },
            },
          }),
        );

        const text = response.text?.trim();
        if (!text) {
          res.status(502).json({ error: 'Aether AI Muse returned an empty response.' });
          return;
        }
        const parsed = JSON.parse(text) as {
          title?: string;
          body?: string;
          vibeLabel?: string;
          vibeTone?: string;
        };
        const safeTone = VALID_TONES.includes(parsed.vibeTone as (typeof VALID_TONES)[number])
          ? parsed.vibeTone
          : 'emerald';

        res.json({
          title: cleanText(parsed.title, 90),
          body: cleanText(parsed.body, 400),
          vibeLabel: cleanText(parsed.vibeLabel, 22) || 'Night Note',
          vibeTone: safeTone,
        });
        return;
      }

      // mode === 'poll'
      const pollContext = [
        `Generate an engaging interactive group poll for AETHER Community Pod "${podName || 'AETHER Circle'}"${podCategory ? ` (${podCategory})` : ''}.`,
        topic ? `User seed/topic: "${topic}".` : 'Invent a fun, specific, conversation-starting poll tailored to this community.',
        previousTitle ? `Do NOT repeat or closely paraphrase this previous question: "${previousTitle}".` : '',
        'Return 3 or 4 crisp, distinct voting options (each <= 42 chars). No emojis or hashtags.',
      ].filter(Boolean);

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: pollContext.join('\n'),
          config: {
            systemInstruction:
              'You are Aether AI Muse. Create clever, grounded community poll questions with balanced, tempting options. Keep the question <= 85 chars and optional context body <= 140 chars.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING, description: 'Poll question (max 85 chars)' },
                body: { type: Type.STRING, description: 'One short line of context for voters (max 140 chars)' },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  minItems: 3,
                  maxItems: 4,
                  description: '3 to 4 concise poll choices (max 48 chars each)',
                },
              },
              required: ['question', 'body', 'options'],
            },
          },
        }),
      );

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Aether AI Muse returned an empty poll response.' });
        return;
      }
      const parsed = JSON.parse(text) as {
        question?: string;
        body?: string;
        options?: unknown[];
      };
      const options = Array.isArray(parsed.options)
        ? parsed.options.map((o) => cleanText(o, 60)).filter(Boolean).slice(0, 4)
        : [];

      if (!parsed.question || options.length < 2) {
        res.status(502).json({ error: 'Aether AI Muse returned an incomplete poll structure.' });
        return;
      }

      res.json({
        question: cleanText(parsed.question, 100),
        body: cleanText(parsed.body, 200),
        options,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; statusCode?: number; message?: string };
      const status =
        typeof errorObj?.status === 'number'
          ? errorObj.status
          : typeof errorObj?.statusCode === 'number'
            ? errorObj.statusCode
            : 500;
      let message =
        errorObj?.message || 'Unable to reach Aether AI Muse right now. Please try again.';
      try {
        const parsedErr = JSON.parse(message) as { error?: { message?: string } };
        if (parsedErr?.error?.message) {
          message = parsedErr.error.message;
        }
      } catch {
        // Keep plain text message
      }
      console.error('[/api/muse] error:', status, message);
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AETHER server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AETHER server:', err);
  process.exit(1);
});
