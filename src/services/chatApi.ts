export interface ChatPayloadMessage {
  role: 'user' | 'assistant';
  content: string;
}

const REQUEST_TIMEOUT_MS = 25000;

export async function streamThriveChat(
  messages: ChatPayloadMessage[],
  onChunk: (partialText: string) => void,
  externalSignal?: AbortSignal
): Promise<string> {
  const attemptStream = async (): Promise<string> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const onExternalAbort = () => controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errMsg = 'Unable to connect to Thrive AI right now.';
        try {
          const json = await response.json();
          if (json?.error) errMsg = json.error;
        } catch {
          // ignore parse failure
        }
        const err = new Error(errMsg) as Error & { status?: number };
        err.status = response.status;
        throw err;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming is not supported in this browser.');
      }

      const decoder = new TextDecoder();
      let fullText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payloadStr = trimmed.slice(5).trim();
          if (!payloadStr) continue;
          try {
            const parsed = JSON.parse(payloadStr) as { text?: string; error?: string; done?: boolean };
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              fullText += parsed.text;
              onChunk(fullText);
            }
          } catch (e) {
            if (e instanceof Error && e.message !== 'Unexpected end of JSON input') {
              throw e;
            }
          }
        }
      }

      return fullText;
    } finally {
      clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  };

  try {
    return await attemptStream();
  } catch (err: unknown) {
    if (externalSignal?.aborted) {
      throw err;
    }
    const status = (err as { status?: number })?.status;
    // Retry once on transient network / 502 / 503 / 504 errors before streaming starts
    const shouldRetry = status === undefined || status >= 502;
    if (shouldRetry) {
      await new Promise((r) => setTimeout(r, 350));
      return await attemptStream();
    }
    throw err;
  }
}
