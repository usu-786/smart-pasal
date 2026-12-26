import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini client for intelligent shop assistant reasoning (Interactions API).
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (audio models require v1beta).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const ALLOWED_MODULES = new Set([
  'dashboard',
  'pos',
  'inventory',
  'products',
  'purchases',
  'customers',
  'suppliers',
  'udhar',
  'staff',
  'expenses',
  'reports',
  'settings',
]);

const ALLOWED_VOICES = new Set(['Kore', 'Zephyr']);

type VoiceLang = 'en' | 'ne' | 'hi';

function normalizeLang(val: unknown): VoiceLang {
  if (val === 'ne' || val === 'hi' || val === 'en') return val;
  return 'en';
}

function getApiErrorInfo(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; statusCode?: number; message?: string };
  const rawStatus = Number(e?.status ?? e?.statusCode);
  const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
  const rawMsg = typeof e?.message === 'string' ? e.message : 'Unexpected server error.';

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable the AI Assistant.',
    };
  }
  if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)) {
    return {
      status: 403,
      message: 'Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMsg)) {
    return {
      status: 429,
      message: 'AI quota reached for now. Please try again shortly or check Settings > Secrets.',
    };
  }
  return { status, message: rawMsg };
}

async function runWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const e = err as { status?: number; statusCode?: number };
      const code = Number(e?.status ?? e?.statusCode);
      if (attempt < maxRetries && (code === 500 || code === 503 || code === 429)) {
        await new Promise(r => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

const ASSISTANT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Concise, friendly, accurate answer displayed in the chat UI. Use exact numbers from shopContext (e.g. Rs. 4,074). Never invent facts.',
    },
    spokenText: {
      type: 'string',
      description: 'Natural text to be spoken aloud by a friendly young female assistant. When detectedLang is "ne", write fluently in Devanagari Nepali AND write numbers in natural spoken Nepali words (e.g. "आजको बिक्री चार हजार चौहत्तर रुपैयाँको भयो।" instead of "Rs. 4,074"). Keep it crisp (1-3 short sentences, no markdown symbols, no bullet lists, no emojis).',
    },
    detectedLang: {
      type: 'string',
      enum: ['ne', 'en', 'hi'],
      description: 'Detected language of the user message: "ne" for Nepali (Devanagari OR Romanized Nepali like "aaja ko sales"), "hi" for Hindi, "en" for English.',
    },
    action: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['none', 'navigate', 'add_customer', 'add_expense', 'add_product', 'record_udhar_payment'],
        },
        targetModule: {
          type: 'string',
          description: 'Module id if type is navigate (dashboard, pos, inventory, products, purchases, customers, suppliers, udhar, staff, expenses, reports, settings).',
        },
        customerName: { type: 'string' },
        customerPhone: { type: 'string' },
        expenseTitle: { type: 'string' },
        expenseAmount: { type: 'number' },
        expenseCategory: { type: 'string' },
        productName: { type: 'string' },
        productSellPrice: { type: 'number' },
        productQty: { type: 'number' },
        productCategory: { type: 'string' },
        partyName: { type: 'string' },
        paymentAmount: { type: 'number' },
        summary: { type: 'string', description: 'Short confirmation text shown to the user before executing a data action.' },
      },
      required: ['type'],
    },
  },
  required: ['reply', 'spokenText', 'detectedLang', 'action'],
};

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '512kb' }));

app.post('/api/assistant', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable the AI Assistant.',
      });
      return;
    }

    const body = req.body as {
      message?: unknown;
      lang?: unknown;
      history?: unknown;
      shopContext?: unknown;
    };

    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > 1000) {
      res.status(400).json({ error: 'Please enter a message between 1 and 1000 characters.' });
      return;
    }

    const preferredLang = normalizeLang(body?.lang);
    const rawHistory = Array.isArray(body?.history) ? body.history.slice(-6) : [];
    const historyLines = rawHistory
      .filter((h): h is { sender: string; text: string } =>
        Boolean(h) && typeof h === 'object' && typeof (h as { sender?: unknown }).sender === 'string' && typeof (h as { text?: unknown }).text === 'string',
      )
      .map(h => `${h.sender === 'user' ? 'Shopkeeper' : 'Assistant'}: ${h.text.slice(0, 400)}`);

    const contextJson = body?.shopContext && typeof body.shopContext === 'object'
      ? JSON.stringify(body.shopContext).slice(0, 28000)
      : '{}';

    const systemInstruction = `You are "Sita", the warm, smart, polite Nepali female AI business assistant inside SmartPasal — a shop management app for Nepal.

PERSONALITY & LANGUAGE RULES:
1. Detect the user's language carefully:
   - If they write in Devanagari Nepali OR Romanized Nepali (examples: "aaja ko sales kati vayo", "kati udharo cha", "kam stock ke cha", "Sita lai add gara", "kharcha rakh", "nafa kati vayo", "dhanyabad", "namaste"), set detectedLang = "ne" and reply in natural, warm, respectful Nepali (Devanagari).
   - If they write in Hindi (e.g. "aaj ki bikri", "कितना उधार"), set detectedLang = "hi" and reply in natural Hindi.
   - If they write in English, set detectedLang = "en" and reply in natural English (unless preferredLang is "ne" and the message is ambiguous like "sales" or "ok").
2. CRITICAL FOR SPOKEN VOICE (spokenText):
   - Always make spokenText sound like a real young Nepali woman speaking warmly to the shopkeeper.
   - In Nepali, convert rupee amounts and numbers into NATURAL SPOKEN Nepali words inside Devanagari script!
     Example: Rs. 4,074 -> "आजको बिक्री चार हजार चौहत्तर रुपैयाँको भयो।"
     Example: 2 bills -> "दुईवटा बिल"
     Example: Rs. 9,182 -> "जम्मा नौ हजार एक सय बयासी रुपैयाँ उधारो उठाउन बाँकी छ।"
     Example: 3 pcs left -> "तीनवटा मात्र बाँकी छ।"
   - In English, write clean spoken sentences like "Today's sales total 4 thousand 74 rupees across 2 bills."
   - Never include markdown (*, #, bullets), JSON, emojis, or slashes inside spokenText.
3. STRICT DATA GROUNDING:
   - Use ONLY the live numbers provided inside LIVE SHOP DATA below. Never fabricate sales, stock, customers, or profits.
   - If a requested module is disabled (not in enabledModules), politely say it is turned off in Settings.
   - Answer analytical questions intelligently: top products, low/out-of-stock priority, highest udhar debtors, supplier dues, daily vs 7-day average, net profit, margins, staff attendance, practical business tips tailored to this shop's real data.
4. ACTIONS (always check exact module availability):
   - "navigate": When user asks to open/go to a page (pos, inventory, products, purchases, customers, suppliers, udhar, staff, expenses, reports, settings, dashboard).
   - "add_customer": When user asks to add/save a new customer (extract customerName and optional customerPhone).
   - "add_expense": When user asks to record an expense (extract expenseTitle, expenseAmount, expenseCategory like Rent/Electricity/Transport/Tea & Snacks/Salary/Other).
   - "add_product": When user asks to add a new product/item (extract productName, productSellPrice, productQty, optional productCategory).
   - "record_udhar_payment": When user says a customer paid back udhar (extract exact matching partyName from customers list and paymentAmount).
   - Otherwise use action.type = "none".
   - For data-changing actions (add_customer, add_expense, add_product, record_udhar_payment), ask briefly for confirmation in reply/spokenText and set a clear action.summary.

Preferred UI language hint: ${preferredLang}
Today's date: ${new Date().toISOString().slice(0, 10)}`;

    const prompt = [
      `LIVE SHOP DATA:\n${contextJson}`,
      historyLines.length > 0 ? `RECENT CONVERSATION:\n${historyLines.join('\n')}` : '',
      `SHOPKEEPER MESSAGE:\n${message}`,
    ].filter(Boolean).join('\n\n');

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: prompt,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ASSISTANT_RESPONSE_SCHEMA,
        },
        store: false,
      }),
    );

    const raw = (interaction.output_text || '').trim();
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    let parsed: {
      reply?: string;
      spokenText?: string;
      detectedLang?: VoiceLang;
      action?: Record<string, unknown>;
    };
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = {
        reply: raw || 'Sorry, I could not generate a response right now.',
        spokenText: raw || 'Sorry, I could not generate a response right now.',
        detectedLang: preferredLang,
        action: { type: 'none' },
      };
    }

    const detectedLang = normalizeLang(parsed.detectedLang || preferredLang);
    const rawAction = parsed.action && typeof parsed.action === 'object' ? parsed.action : { type: 'none' };
    const actionType = typeof rawAction.type === 'string' ? rawAction.type : 'none';
    const targetModule = typeof rawAction.targetModule === 'string' && ALLOWED_MODULES.has(rawAction.targetModule)
      ? rawAction.targetModule
      : undefined;

    res.json({
      reply: typeof parsed.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : 'Done.',
      spokenText: typeof parsed.spokenText === 'string' && parsed.spokenText.trim()
        ? parsed.spokenText.trim()
        : (parsed.reply || ''),
      detectedLang,
      action: {
        ...rawAction,
        type: ['none', 'navigate', 'add_customer', 'add_expense', 'add_product', 'record_udhar_payment'].includes(actionType)
          ? actionType
          : 'none',
        targetModule,
      },
    });
  } catch (err) {
    const info = getApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable voice playback.',
      });
      return;
    }

    const body = req.body as {
      text?: unknown;
      lang?: unknown;
      voice?: unknown;
    };

    const text = typeof body?.text === 'string' ? body.text.trim().slice(0, 600) : '';
    if (!text) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    const lang = normalizeLang(body?.lang);
    const voice = typeof body?.voice === 'string' && ALLOWED_VOICES.has(body.voice) ? body.voice : 'Kore';

    const style = lang === 'ne'
      ? 'Warm, cheerful, polite young Nepali woman speaking naturally and clearly in fluent Nepali with friendly conversational warmth and accurate Nepali number pronunciation.'
      : lang === 'hi'
      ? 'Warm, friendly young woman speaking naturally and clearly in conversational Hindi.'
      : 'Warm, friendly, clear young woman speaking politely to a shopkeeper in natural conversational English with a gentle South Asian warmth.';

    const languageTag = lang === 'ne' ? 'ne-NP' : lang === 'hi' ? 'hi-IN' : 'en-US';

    const synthesize = async (includeLangTag: boolean) => {
      const speechEntry: { voice: string; language?: string } = { voice };
      if (includeLangTag) {
        speechEntry.language = languageTag;
      }
      return audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [speechEntry],
        },
        store: false,
      });
    };

    let interaction;
    try {
      interaction = await runWithRetry(() => synthesize(true), 1);
    } catch (firstErr) {
      const e = firstErr as { status?: number; statusCode?: number; message?: string };
      const code = Number(e?.status ?? e?.statusCode);
      // If a specific BCP-47 locale tag like ne-NP is rejected by the TTS endpoint, retry letting the model detect Nepali from Devanagari script.
      if (code === 400 && /language|locale|unsupported/i.test(String(e?.message || ''))) {
        interaction = await synthesize(false);
      } else {
        throw firstErr;
      }
    }

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Voice model returned empty audio. Please try again.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      voice,
      lang,
    });
  } catch (err) {
    const info = getApiErrorInfo(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

async function start() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartPasal server listening on http://localhost:${PORT}`);
  });
}

start().catch(err => {
  console.error('Failed to start SmartPasal server:', err);
  process.exit(1);
});
