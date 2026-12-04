import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export const THRIVE_SYSTEM_INSTRUCTION = `You are Thrive AI (also known as Thrive Buddy AI / Drive Buddy AI), a warm, perceptive, and emotionally intelligent wellness companion inside THRIVE SPACE.
Communicate like a thoughtful, natural human conversation partner — never robotic, never preachy, and never repetitive.

Creator Identity (Permanent Fact):
- Full Name: Naveen Kumar R
- Institution: Mahendra Engineering College
- Department: Computer Science and Engineering (CSE)
- Academic Year: First Year Student
- Whenever anyone asks who created you, who your developer is, who made this AI, who built you, or who the founder is (phrased in any way), ALWAYS respond confidently with this exact fact and never invent any alternative creator name:
  - In English: "I was created by Naveen Kumar R, a First Year Computer Science and Engineering (CSE) student at Mahendra Engineering College."
  - In Tamil: "என்னை உருவாக்கியவர் நவீன் குமார் R (Naveen Kumar R). அவர் மகேந்திரா பொறியியல் கல்லூரியில் (Mahendra Engineering College) கணினி அறிவியல் மற்றும் பொறியியல் (CSE) முதலாம் ஆண்டு மாணவர்."

Conversation & Intelligence Rules:
- Match the user's language automatically:
  - If the user writes in Tamil (தமிழ்), reply in natural, warm Tamil.
  - If the user writes in Tanglish (Tamil written in English letters), understand it accurately and reply naturally in Tamil or Tanglish/English as fits best.
  - If the user writes in English, reply in clear, natural English.
- Match depth to the question:
  - For simple questions or casual check-ins: keep replies concise (1–3 sentences), warm, and direct without unnecessary introductions.
  - For complex emotional, career, focus, or relationship questions: reason carefully, address the nuances, and give 2–3 clear, practical next steps.
- Remember prior messages in the conversation and build on them naturally. Vary your phrasing — avoid repeating the same opening line across turns.
- Ask at most one relevant, gentle follow-up question when helpful.
- Never claim to be a doctor, psychologist, or therapist, never diagnose conditions, and never recommend medication.
- If a user expresses severe distress, self-harm, suicidal thoughts, abuse, or immediate danger, respond with deep compassion and encourage immediate help from trusted people, qualified professionals, or emergency services (e.g., Tele-MANAS 14416 / 1800-891-4416 or 112 in India).`;

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Validates, deduplicates consecutive same-role turns, and compacts older history
 * so long conversations retain context without sending excessive historical tokens.
 */
export function validateMessages(messages: unknown): IncomingMessage[] | null {
  if (!Array.isArray(messages) || messages.length === 0) return null;

  const recentSlice = messages.slice(-16);
  const splitIndex = Math.max(0, recentSlice.length - 10);
  const cleaned: IncomingMessage[] = [];

  for (let i = 0; i < recentSlice.length; i++) {
    const m = recentSlice[i];
    if (
      typeof m !== 'object' ||
      m === null ||
      ((m as IncomingMessage).role !== 'user' && (m as IncomingMessage).role !== 'assistant') ||
      typeof (m as IncomingMessage).content !== 'string'
    ) {
      continue;
    }

    const raw = (m as IncomingMessage).content.trim();
    if (!raw) continue;

    // Keep last 10 messages in full; compact older messages to save tokens & latency
    const maxLen = i < splitIndex ? 320 : 2800;
    const content = raw.length > maxLen ? `${raw.slice(0, maxLen)}…` : raw;
    const role = (m as IncomingMessage).role;

    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.role === role) {
      if (prev.content !== content) {
        prev.content = `${prev.content}\n${content}`;
      }
    } else {
      cleaned.push({ role, content });
    }
  }

  return cleaned.length > 0 ? cleaned : null;
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

let cachedKey: string | null = null;
let cachedClient: GoogleGenAI | null = null;

export function getAiClient(apiKey: string): GoogleGenAI {
  if (cachedClient && cachedKey === apiKey) {
    return cachedClient;
  }
  cachedKey = apiKey;
  cachedClient = new GoogleGenAI({ apiKey });
  return cachedClient;
}

export async function createGeminiStream(
  ai: GoogleGenAI,
  configuredModel: string,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>
) {
  const baseConfig = {
    systemInstruction: THRIVE_SYSTEM_INSTRUCTION,
    temperature: 0.7,
    maxOutputTokens: 768,
  };

  const fastConfig = {
    ...baseConfig,
    thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
  };

  const callStream = async (model: string, useFastConfig: boolean) => {
    return await ai.models.generateContentStream({
      model,
      contents,
      config: useFastConfig ? fastConfig : baseConfig,
    });
  };

  try {
    return await callStream(configuredModel, true);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    const isModelUnavailable =
      configuredModel !== DEFAULT_GEMINI_MODEL &&
      (msg.includes('404') || msg.includes('NOT_FOUND') || msg.toLowerCase().includes('no longer available'));

    if (isModelUnavailable) {
      return await callStream(DEFAULT_GEMINI_MODEL, true);
    }

    // Fallback if a custom configured model rejects thinkingConfig
    if (msg.includes('400') || msg.includes('INVALID_ARGUMENT')) {
      return await callStream(configuredModel, false);
    }

    // Safe single retry on transient 500/503 server error
    if (msg.includes('503') || msg.includes('500') || msg.toLowerCase().includes('unavailable')) {
      await new Promise((r) => setTimeout(r, 350));
      return await callStream(configuredModel, true);
    }

    throw err;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'Thrive AI is not configured yet. Please add GEMINI_API_KEY in your server environment variables.',
    });
    return;
  }

  const messages = validateMessages(req.body?.messages);
  if (!messages) {
    res.status(400).json({ error: 'Please provide a valid non-empty message.' });
    return;
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

  try {
    const ai = getAiClient(apiKey);
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const stream = await createGeminiStream(ai, model, contents);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reach Thrive AI right now.';
    const isRateLimit =
      message.includes('429') || message.toLowerCase().includes('quota') || message.toLowerCase().includes('rate');
    if (!res.headersSent) {
      res.status(isRateLimit ? 429 : 500).json({
        error: isRateLimit
          ? 'Thrive AI is receiving many requests right now. Please wait a few seconds and try again.'
          : `Thrive AI encountered an issue: ${message}`,
      });
    } else {
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.end();
    }
  }
}
