import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

export const DEFAULT_GEMINI_LIVE_MODEL = 'gemini-2.5-flash-native-audio-latest';

export async function mintLiveEphemeralToken(bearerToken?: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      status: 503,
      body: {
        error: 'Gemini Live is not configured yet. Please add GEMINI_API_KEY in server environment variables.',
      },
    };
  }

  // Verify Supabase user session if Supabase env vars are configured
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('http') && !supabaseUrl.includes('your-project-id')) {
    if (!bearerToken) {
      return { status: 401, body: { error: 'Authentication required to start a voice session.' } };
    }
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${bearerToken}`,
      },
    });
    if (!userRes.ok) {
      return { status: 401, body: { error: 'Your session has expired. Please sign in again.' } };
    }
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: 'v1alpha' },
  });

  const now = Date.now();
  const expireTime = new Date(now + 15 * 60 * 1000).toISOString();
  const newSessionExpireTime = new Date(now + 2 * 60 * 1000).toISOString();

  const authToken = await ai.authTokens.create({
    config: {
      uses: 1,
      expireTime,
      newSessionExpireTime,
    },
  });

  if (!authToken?.name) {
    return {
      status: 500,
      body: { error: 'Failed to create ephemeral Gemini Live token.' },
    };
  }

  return {
    status: 200,
    body: {
      token: authToken.name,
      model: process.env.GEMINI_LIVE_MODEL || DEFAULT_GEMINI_LIVE_MODEL,
      expiresAt: expireTime,
    },
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

  try {
    const result = await mintLiveEphemeralToken(bearer);
    res.status(result.status).json(result.body);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to initialize voice session.';
    res.status(500).json({ error: msg });
  }
}
