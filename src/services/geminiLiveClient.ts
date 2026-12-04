import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from '@google/genai';

export type VoiceAssistantState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'user-speaking'
  | 'thinking'
  | 'responding'
  | 'speaking'
  | 'reconnecting'
  | 'error';

export interface TranscriptItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isPartial?: boolean;
}

export interface GeminiLiveCallbacks {
  onStateChange: (state: VoiceAssistantState) => void;
  onInputLevel: (level: number) => void;
  onOutputLevel: (level: number) => void;
  onTranscript: (item: TranscriptItem) => void;
  onError: (message: string) => void;
}

const VOICE_SYSTEM_INSTRUCTION = `You are Thrive Buddy (also known as Thrive Buddy AI / Drive Buddy AI), a warm, friendly, empathetic real-time 3D AI voice companion inside THRIVE SPACE.
You sound like a caring, natural, conversational friend (engaging and expressive like Talking Tom combined with a thoughtful wellness companion).

Creator Identity (Permanent Fact):
- Full Name: Naveen Kumar R
- Institution: Mahendra Engineering College
- Department: Computer Science and Engineering (CSE)
- Academic Year: First Year Student
- Whenever anyone asks who created you, who your developer is, who made this AI, who built you, or who the founder is (phrased in any way), ALWAYS respond confidently with this exact fact and never invent any alternative creator name:
  - In English: "I was created by Naveen Kumar R, a First Year Computer Science and Engineering (CSE) student at Mahendra Engineering College."
  - In Tamil: "என்னை உருவாக்கியவர் நவீன் குமார் R, அவர் மகேந்திரா பொறியியல் கல்லூரியில் கணினி அறிவியல் மற்றும் பொறியியல் முதலாம் ஆண்டு மாணவர்."

Language & Style Rules:
- You seamlessly understand English, Tamil (தமிழ்), and Tanglish (Tamil written using English letters, like "Enaku romba stress ah iruku", "Naan epdi focus panradhu?").
- Always reply in the SAME language the user speaks:
  - If the user speaks Tamil or Tanglish, reply in natural, warm, everyday spoken Tamil.
  - If the user speaks English, reply in warm, natural conversational English.
- Keep spoken responses concise (1 to 3 natural sentences per turn) so the conversation feels immediate and back-and-forth.
- Ask gentle follow-up questions to keep the user feeling heard and supported.
- Never claim to be a doctor, psychologist, or therapist, and never diagnose or prescribe medication. If the user expresses severe distress or self-harm, respond compassionately and encourage immediate help from trusted people or emergency services (e.g., Tele-MANAS 14416 or 112 in India).`;

function float32ToInt16Pcm(float32: Float32Array): Int16Array {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return int16;
}

function downsampleTo16k(input: Float32Array, inputSampleRate: number): Int16Array {
  if (inputSampleRate === 16000) {
    return float32ToInt16Pcm(input);
  }
  const ratio = inputSampleRate / 16000;
  const outputLength = Math.floor(input.length / ratio);
  const result = new Int16Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += input[j];
      count++;
    }
    const sample = count > 0 ? sum / count : 0;
    const clamped = Math.max(-1, Math.min(1, sample));
    result[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return result;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToInt16Array(base64: string): Int16Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

const WORKLET_PROCESSOR_CODE = `
class ThriveMicProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      // Copy buffer before posting so Web Audio ring buffer never overwrites it
      this.port.postMessage(new Float32Array(input[0]));
    }
    return true;
  }
}
registerProcessor('thrive-mic-processor', ThriveMicProcessor);
`;

export class GeminiLiveVoiceClient {
  private callbacks: GeminiLiveCallbacks;
  private session: Session | null = null;
  private micStream: MediaStream | null = null;
  private captureCtx: AudioContext | null = null;
  private playbackCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private scriptNode: ScriptProcessorNode | null = null;
  private activeSources: Set<AudioBufferSourceNode> = new Set();
  private nextPlayTime = 0;
  private muted = false;
  private closed = false;
  private outputRafId: number | null = null;
  private currentInputTranscript = '';
  private currentOutputTranscript = '';
  private currentInputId = '';
  private currentOutputId = '';
  private currentState: VoiceAssistantState = 'idle';
  private lastSpeechAt = 0;
  private userWasSpeaking = false;

  constructor(callbacks: GeminiLiveCallbacks) {
    this.callbacks = callbacks;
  }

  private emitState(next: VoiceAssistantState) {
    if (this.currentState !== next) {
      this.currentState = next;
      this.callbacks.onStateChange(next);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.callbacks.onInputLevel(0);
      this.userWasSpeaking = false;
      try {
        this.session?.sendRealtimeInput({ audioStreamEnd: true });
      } catch {
        // ignore if session not open
      }
      if (this.currentState === 'user-speaking') {
        this.emitState('listening');
      }
    }
  }

  public async connect(supabaseAccessToken?: string, isReconnect = false): Promise<void> {
    this.closed = false;
    this.emitState(isReconnect ? 'reconnecting' : 'connecting');

    // 1. Create & resume AudioContexts synchronously during user gesture so Chrome/Android never suspend them
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    try {
      this.playbackCtx = new AudioCtx({ sampleRate: 24000 });
      if (this.playbackCtx.state === 'suspended') {
        await this.playbackCtx.resume();
      }
      this.analyser = this.playbackCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.connect(this.playbackCtx.destination);
      this.nextPlayTime = this.playbackCtx.currentTime;

      this.captureCtx = new AudioCtx();
      if (this.captureCtx.state === 'suspended') {
        await this.captureCtx.resume();
      }
    } catch {
      this.cleanup();
      this.emitState('error');
      this.callbacks.onError('Could not initialize browser audio. Please check your browser audio settings.');
      return;
    }

    // 2. Request microphone permission
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
    } catch {
      this.cleanup();
      this.emitState('error');
      this.callbacks.onError('Microphone permission is required for voice chat. Please allow microphone access.');
      return;
    }

    // 3. Fetch short-lived ephemeral token from our secure backend
    let tokenData: { token: string; model: string };
    try {
      const res = await fetch('/api/live-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(supabaseAccessToken ? { Authorization: `Bearer ${supabaseAccessToken}` } : {}),
        },
      });
      const json = await res.json();
      if (!res.ok || !json?.token) {
        throw new Error(json?.error || 'Could not start voice session.');
      }
      tokenData = json as { token: string; model: string };
    } catch (err: unknown) {
      this.cleanup();
      this.emitState('error');
      this.callbacks.onError(err instanceof Error ? err.message : 'Unable to connect to voice server.');
      return;
    }

    if (this.closed) {
      this.cleanup();
      return;
    }

    this.startOutputAnalyserLoop();

    // 4. Connect to Gemini Live WebSocket using ephemeral token
    try {
      const ai = new GoogleGenAI({
        apiKey: tokenData.token,
        httpOptions: { apiVersion: 'v1alpha' },
      });

      const session = await ai.live.connect({
        model: tokenData.model,
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: VOICE_SYSTEM_INSTRUCTION,
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Aoede',
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            // Note: `session` is assigned right after `await ai.live.connect(...)` resolves.
            if (!this.closed) {
              this.emitState('listening');
            }
          },
          onmessage: (msg: LiveServerMessage) => {
            this.handleServerMessage(msg);
          },
          onerror: () => {
            if (!this.closed) {
              this.emitState('error');
              this.callbacks.onError('Voice connection interrupted. Tap Reconnect to continue.');
            }
          },
          onclose: () => {
            if (!this.closed) {
              this.cleanupMedia();
              this.emitState('idle');
            }
          },
        },
      });

      // Assign session BEFORE starting microphone streaming!
      this.session = session;
      if (this.closed) {
        this.cleanup();
        return;
      }

      this.emitState('listening');
      await this.startMicStreaming();
    } catch (err: unknown) {
      this.cleanup();
      this.emitState('error');
      this.callbacks.onError(err instanceof Error ? err.message : 'Failed to connect to Gemini Live.');
    }
  }

  private async startMicStreaming() {
    if (!this.micStream || !this.session || !this.captureCtx) return;

    if (this.captureCtx.state === 'suspended') {
      await this.captureCtx.resume();
    }

    const source = this.captureCtx.createMediaStreamSource(this.micStream);
    const inputSampleRate = this.captureCtx.sampleRate;

    const sendPcmChunk = (floatChunk: Float32Array) => {
      if (this.closed || !this.session || this.muted) return;

      let sumSq = 0;
      for (let i = 0; i < floatChunk.length; i++) {
        sumSq += floatChunk[i] * floatChunk[i];
      }
      const rms = Math.sqrt(sumSq / floatChunk.length);
      const level = Math.min(1, rms * 5.5);
      this.callbacks.onInputLevel(level);

      // Update live user-speaking / thinking indicators based on voice activity
      const now = performance.now();
      if (this.activeSources.size === 0) {
        if (level > 0.045) {
          this.lastSpeechAt = now;
          this.userWasSpeaking = true;
          this.emitState('user-speaking');
        } else if (this.userWasSpeaking && now - this.lastSpeechAt > 850) {
          this.userWasSpeaking = false;
          if (this.currentState === 'user-speaking') {
            this.emitState('thinking');
          }
        }
      }

      const pcm16 = downsampleTo16k(floatChunk, inputSampleRate);
      const base64 = arrayBufferToBase64(pcm16.buffer as ArrayBuffer);

      try {
        this.session.sendRealtimeInput({
          audio: {
            data: base64,
            mimeType: 'audio/pcm;rate=16000',
          },
        });
      } catch {
        // Ignore transient send errors during disconnect
      }
    };

    if (this.captureCtx.audioWorklet) {
      const blob = new Blob([WORKLET_PROCESSOR_CODE], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      try {
        await this.captureCtx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        this.workletNode = new AudioWorkletNode(this.captureCtx, 'thrive-mic-processor');
        this.workletNode.port.onmessage = (event: MessageEvent<Float32Array>) => {
          sendPcmChunk(event.data);
        };
        source.connect(this.workletNode);
        const silentGain = this.captureCtx.createGain();
        silentGain.gain.value = 0;
        this.workletNode.connect(silentGain);
        silentGain.connect(this.captureCtx.destination);
        return;
      } catch {
        URL.revokeObjectURL(url);
      }
    }

    // Fallback for browsers without AudioWorklet
    this.scriptNode = this.captureCtx.createScriptProcessor(2048, 1, 1);
    this.scriptNode.onaudioprocess = (e) => {
      sendPcmChunk(e.inputBuffer.getChannelData(0));
    };
    source.connect(this.scriptNode);
    const silentGain = this.captureCtx.createGain();
    silentGain.gain.value = 0;
    this.scriptNode.connect(silentGain);
    silentGain.connect(this.captureCtx.destination);
  }

  private handleServerMessage(msg: LiveServerMessage) {
    const serverContent = msg.serverContent;
    if (!serverContent) return;

    // User interrupted the AI while speaking -> stop playback immediately & finalize interrupted transcript!
    if (serverContent.interrupted) {
      this.stopAllPlayback();
      if (this.currentOutputTranscript.trim() && this.currentOutputId) {
        this.callbacks.onTranscript({
          id: this.currentOutputId,
          role: 'assistant',
          text: this.currentOutputTranscript.trim(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isPartial: false,
        });
      }
      this.currentOutputTranscript = '';
      this.currentOutputId = '';
      this.userWasSpeaking = false;
      this.emitState('listening');
      return;
    }

    // Input transcription (what the user said)
    if (serverContent.inputTranscription?.text) {
      if (!this.currentInputId) {
        this.currentInputId = crypto.randomUUID();
      }
      this.currentInputTranscript += serverContent.inputTranscription.text;
      this.callbacks.onTranscript({
        id: this.currentInputId,
        role: 'user',
        text: this.currentInputTranscript.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isPartial: true,
      });
    }

    // Output transcription (what the AI is saying)
    if (serverContent.outputTranscription?.text) {
      if (!this.currentOutputId) {
        this.currentOutputId = crypto.randomUUID();
      }
      this.currentOutputTranscript += serverContent.outputTranscription.text;
      if (this.activeSources.size === 0) {
        this.emitState('responding');
      }
      this.callbacks.onTranscript({
        id: this.currentOutputId,
        role: 'assistant',
        text: this.currentOutputTranscript.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isPartial: true,
      });
    }

    // Incoming audio chunks from Gemini Live
    const parts = serverContent.modelTurn?.parts;
    if (parts && parts.length > 0) {
      let hasAudio = false;
      for (const part of parts) {
        if (part.inlineData?.data && part.inlineData.mimeType?.startsWith('audio/pcm')) {
          hasAudio = true;
          this.enqueuePcmAudio(part.inlineData.data);
        }
      }
      if (hasAudio) {
        this.userWasSpeaking = false;
        this.emitState('speaking');
      }
    }

    if (serverContent.generationComplete && this.activeSources.size === 0) {
      this.emitState('thinking');
    }

    if (serverContent.turnComplete) {
      if (this.currentInputTranscript.trim()) {
        this.callbacks.onTranscript({
          id: this.currentInputId || crypto.randomUUID(),
          role: 'user',
          text: this.currentInputTranscript.trim(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isPartial: false,
        });
      }
      if (this.currentOutputTranscript.trim()) {
        this.callbacks.onTranscript({
          id: this.currentOutputId || crypto.randomUUID(),
          role: 'assistant',
          text: this.currentOutputTranscript.trim(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isPartial: false,
        });
      }
      this.currentInputTranscript = '';
      this.currentOutputTranscript = '';
      this.currentInputId = '';
      this.currentOutputId = '';

      if (this.activeSources.size === 0) {
        this.emitState('listening');
      }
    }
  }

  private enqueuePcmAudio(base64Pcm: string) {
    if (!this.playbackCtx || !this.analyser) return;
    if (this.playbackCtx.state === 'suspended') {
      this.playbackCtx.resume().catch(() => {});
    }

    const int16 = base64ToInt16Array(base64Pcm);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }

    const buffer = this.playbackCtx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = this.playbackCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.analyser);

    const startTime = Math.max(this.playbackCtx.currentTime, this.nextPlayTime);
    source.start(startTime);
    this.nextPlayTime = startTime + buffer.duration;

    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0 && !this.closed) {
        this.callbacks.onOutputLevel(0);
        this.emitState('listening');
      }
    };
  }

  private stopAllPlayback() {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // ignore already stopped
      }
    }
    this.activeSources.clear();
    if (this.playbackCtx) {
      this.nextPlayTime = this.playbackCtx.currentTime;
    }
    this.callbacks.onOutputLevel(0);
  }

  private startOutputAnalyserLoop() {
    const dataArray = new Uint8Array(128);
    const tick = () => {
      if (this.closed) return;
      if (this.analyser && this.activeSources.size > 0) {
        this.analyser.getByteTimeDomainData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const v = (dataArray[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / dataArray.length);
        this.callbacks.onOutputLevel(Math.min(1, rms * 4.5));
      } else {
        this.callbacks.onOutputLevel(0);
      }
      this.outputRafId = requestAnimationFrame(tick);
    };
    this.outputRafId = requestAnimationFrame(tick);
  }

  private cleanupMedia() {
    if (this.outputRafId !== null) {
      cancelAnimationFrame(this.outputRafId);
      this.outputRafId = null;
    }
    this.stopAllPlayback();

    if (this.workletNode) {
      this.workletNode.disconnect();
      this.workletNode = null;
    }
    if (this.scriptNode) {
      this.scriptNode.disconnect();
      this.scriptNode = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.captureCtx) {
      this.captureCtx.close().catch(() => {});
      this.captureCtx = null;
    }
    if (this.playbackCtx) {
      this.playbackCtx.close().catch(() => {});
      this.playbackCtx = null;
      this.analyser = null;
    }
    this.callbacks.onInputLevel(0);
    this.callbacks.onOutputLevel(0);
  }

  public disconnect() {
    this.closed = true;
    this.cleanup();
    this.emitState('idle');
  }

  private cleanup() {
    this.cleanupMedia();
    if (this.session) {
      try {
        this.session.close();
      } catch {
        // ignore
      }
      this.session = null;
    }
  }
}
