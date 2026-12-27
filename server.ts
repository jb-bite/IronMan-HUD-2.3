import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeImageData(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const cleaned = raw.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
  if (cleaned.length < 32 || cleaned.length > 10_000_000) return null;
  return cleaned;
}

function sanitizeMimeType(raw: unknown): string {
  const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (typeof raw === 'string' && allowed.has(raw.toLowerCase())) {
    return raw.toLowerCase();
  }
  return 'image/jpeg';
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const rawMsg = err instanceof Error ? err.message : String(err);
  if (rawMsg.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 500,
      message: 'Server Gemini API key is missing. Check Settings > Secrets.',
    };
  }
  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('400')) {
    return {
      status: 400,
      message: 'Gemini API request failed or key is invalid. Check Settings > Secrets.',
    };
  }
  if (rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API permission denied. Verify your key in Settings > Secrets.',
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Try again shortly.',
    };
  }
  return {
    status: 500,
    message: rawMsg || 'Unexpected error communicating with Gemini.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/scan-target', async (req, res) => {
    try {
      const imageBase64 = sanitizeImageData(req.body?.imageBase64);
      const mimeType = sanitizeMimeType(req.body?.mimeType);

      if (!imageBase64) {
        res.status(400).json({ error: 'Valid camera frame image data is required.' });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are the Mark LXXXV armored visor optical scanner. Identify the primary object centered in the cropped crosshair image. Produce crisp, authoritative, accurate tactical telemetry grounded strictly in what is visible.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: 'text',
            text: 'Analyze the target object inside the crosshair. Return JSON with objectName (concise 1-4 words), materialType (likely primary material/classification, 2-5 words), fact (one interesting accurate real-world fact about this object or material, 1 sentence), and tacticalSummary (strictly 2 crisp sentences combining the object name, material/type, and the cool fact).',
          },
        ],
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              objectName: {
                type: 'string',
                description: 'Concise name of the scanned object.',
              },
              materialType: {
                type: 'string',
                description: 'Primary material or category of the object.',
              },
              fact: {
                type: 'string',
                description: 'One interesting accurate fact about the object or material.',
              },
              tacticalSummary: {
                type: 'string',
                description: 'Exactly 2 sentences covering object name, material/type, and one cool fact.',
              },
            },
            required: ['objectName', 'materialType', 'fact', 'tacticalSummary'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'No readout returned from optical analysis.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        objectName: string;
        materialType: string;
        fact: string;
        tacticalSummary: string;
      };

      res.json({
        objectName: parsed.objectName,
        materialType: parsed.materialType,
        fact: parsed.fact,
        tacticalSummary: parsed.tacticalSummary,
        scannedAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/jarvis', async (req, res) => {
    try {
      const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      if (!question || question.length > 1000) {
        res.status(400).json({ error: 'Please provide a spoken or typed question.' });
        return;
      }

      const imageBase64 = sanitizeImageData(req.body?.imageBase64);
      const mimeType = sanitizeMimeType(req.body?.mimeType);

      const inputBlocks: Array<
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'text'; text: string }
      > = [];

      if (imageBase64) {
        inputBlocks.push({
          type: 'image',
          mime_type: mimeType,
          data: imageBase64,
        });
      }

      inputBlocks.push({
        type: 'text',
        text: imageBase64
          ? `User query while viewing this live visor frame: "${question}"`
          : `User query: "${question}"`,
      });

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are J.A.R.V.I.S., an ultra-refined, polite, calm, mildly witty British AI butler integrated into the Mark LXXXV visor HUD. Always address the user naturally as "Sir" (or occasionally "Boss" if playful). Reference what you genuinely see in the camera image when relevant, and answer accurately. Keep every response strictly to 2 or 3 crisp spoken-friendly sentences in plain text only — no markdown, no bullet points, no asterisks, no stage directions.',
        input: inputBlocks,
        generation_config: {
          thinking_level: 'low',
        },
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'J.A.R.V.I.S. received an empty response.' });
        return;
      }

      res.json({
        reply: reply.replace(/[*_#`]/g, '').trim(),
        respondedAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (!isProduction) {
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
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mark LXXXV server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
