import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { THRIVE_SYSTEM_INSTRUCTION, validateMessages } from './api/chat.ts';

dotenv.config();

/**
 * Local development middleware so /api/chat works seamlessly during `npm run dev`
 * without ever exposing GEMINI_API_KEY to the browser bundle.
 */
function localGeminiApiPlugin(): Plugin {
  return {
    name: 'thrive-local-gemini-api',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res, next) => {
        if (req.method !== 'POST') {
          if (req.method === 'GET') {
            res.statusCode = 405;
            res.end(JSON.stringify({ error: 'Method not allowed' }));
            return;
          }
          return next();
        }

        let rawBody = '';
        req.on('data', (chunk) => {
          rawBody += chunk;
        });

        req.on('end', async () => {
          const apiKey = process.env.GEMINI_API_KEY;
          if (!apiKey) {
            res.statusCode = 503;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error:
                  'Thrive AI is not configured yet. Add GEMINI_API_KEY to your .env file (without VITE_ prefix) and restart the dev server.',
              })
            );
            return;
          }

          let parsed: { messages?: unknown } = {};
          try {
            parsed = JSON.parse(rawBody || '{}');
          } catch {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Invalid JSON request body.' }));
            return;
          }

          const messages = validateMessages(parsed.messages);
          if (!messages) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Please provide a valid non-empty message.' }));
            return;
          }

          const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

          try {
            const ai = new GoogleGenAI({ apiKey });
            const contents = messages.map((m: { role: 'user' | 'assistant'; content: string }) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            }));

            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');

            const stream = await ai.models.generateContentStream({
              model,
              contents,
              config: {
                systemInstruction: THRIVE_SYSTEM_INSTRUCTION,
                temperature: 0.75,
                maxOutputTokens: 1024,
              },
            });

            for await (const chunk of stream) {
              const text = chunk.text;
              if (text) {
                res.write(`data: ${JSON.stringify({ text })}\n\n`);
              }
            }

            res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
            res.end();
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Unable to reach Thrive AI.';
            if (!res.headersSent) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: msg }));
            } else {
              res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
              res.end();
            }
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localGeminiApiPlugin()],
});
