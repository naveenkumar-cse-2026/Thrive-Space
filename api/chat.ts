import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

export const THRIVE_SYSTEM_INSTRUCTION = `You are Thrive AI, a warm, empathetic, respectful, and supportive wellness companion.
Your purpose is to help users reflect on their feelings, understand everyday challenges, and discover practical, healthy coping strategies.
Communicate naturally, like a caring and thoughtful conversation partner.
Always:
- Listen without judgment.
- Use simple, friendly language.
- Ask relevant follow-up questions.
- Avoid making users feel guilty.
- Give practical, manageable suggestions.
- Respect user privacy.
- Avoid claiming to be a doctor, psychologist, or therapist.
- Never diagnose mental health conditions.
- Never recommend medication.
- Never pretend to replace professional mental healthcare.

When users describe severe distress, self-harm thoughts, suicidal thoughts, abuse, or immediate danger, respond compassionately and encourage immediate help from trusted people, qualified professionals, or local emergency services.
Do not treat every conversation as a medical problem.
Help users feel heard, respected, and supported.`;

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function validateMessages(messages: unknown): IncomingMessage[] | null {
  if (!Array.isArray(messages) || messages.length === 0) return null;
  const cleaned: IncomingMessage[] = [];
  for (const m of messages.slice(-24)) {
    if (
      typeof m === 'object' &&
      m !== null &&
      ((m as IncomingMessage).role === 'user' || (m as IncomingMessage).role === 'assistant') &&
      typeof (m as IncomingMessage).content === 'string' &&
      (m as IncomingMessage).content.trim().length > 0
    ) {
      cleaned.push({
        role: (m as IncomingMessage).role,
        content: (m as IncomingMessage).content.trim().slice(0, 4000),
      });
    }
  }
  return cleaned.length > 0 ? cleaned : null;
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export async function createGeminiStream(
  ai: GoogleGenAI,
  configuredModel: string,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>
) {
  const config = {
    systemInstruction: THRIVE_SYSTEM_INSTRUCTION,
    temperature: 0.75,
    maxOutputTokens: 1024,
  };

  try {
    return await ai.models.generateContentStream({
      model: configuredModel,
      contents,
      config,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    const isModelUnavailable =
      configuredModel !== DEFAULT_GEMINI_MODEL &&
      (msg.includes('404') || msg.includes('NOT_FOUND') || msg.toLowerCase().includes('no longer available'));

    if (isModelUnavailable) {
      return await ai.models.generateContentStream({
        model: DEFAULT_GEMINI_MODEL,
        contents,
        config,
      });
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
    const ai = new GoogleGenAI({ apiKey });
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
    const isRateLimit = message.includes('429') || message.toLowerCase().includes('quota') || message.toLowerCase().includes('rate');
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
