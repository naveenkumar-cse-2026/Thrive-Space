import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Sparkles,
  X,
  Volume2,
  Loader2,
  AlertCircle,
  MessageSquareText,
} from 'lucide-react';
import { Avatar3D } from './Avatar3D';
import {
  GeminiLiveVoiceClient,
  type TranscriptItem,
  type VoiceAssistantState,
} from '../services/geminiLiveClient';
import { useAuth } from '../contexts/AuthContext';

export const VoiceAssistantOverlay: React.FC = () => {
  const { session } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [state, setState] = useState<VoiceAssistantState>('idle');
  const [muted, setMuted] = useState(false);
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(true);
  const [reactionTrigger, setReactionTrigger] = useState(0);

  const clientRef = useRef<GeminiLiveVoiceClient | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const startVoiceSession = async (isReconnect = false) => {
    setErrorMsg(null);
    setMuted(false);

    if (clientRef.current) {
      clientRef.current.disconnect();
    }

    const client = new GeminiLiveVoiceClient({
      onStateChange: (next) => setState(next),
      onInputLevel: (lvl) => setInputLevel(lvl),
      onOutputLevel: (lvl) => setOutputLevel(lvl),
      onError: (msg) => setErrorMsg(msg),
      onTranscript: (item) => {
        setTranscript((prev) => {
          const idx = prev.findIndex((p) => p.id === item.id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = item;
            return copy;
          }
          return [...prev, item];
        });
      },
    });

    clientRef.current = client;
    await client.connect(session?.access_token, isReconnect);
  };

  const endVoiceSession = () => {
    clientRef.current?.disconnect();
    clientRef.current = null;
    setState('idle');
    setInputLevel(0);
    setOutputLevel(0);
  };

  const handleOpen = () => {
    setIsOpen(true);
    if (state === 'idle' || state === 'error') {
      startVoiceSession(false);
    }
  };

  const handleClose = () => {
    endVoiceSession();
    setIsOpen(false);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    clientRef.current?.setMuted(next);
  };

  useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
    };
  }, []);

  const statusLabel =
    state === 'connecting'
      ? 'Connecting to Thrive Buddy...'
      : state === 'reconnecting'
      ? 'Reconnecting...'
      : state === 'speaking'
      ? 'AI Speaking...'
      : state === 'responding'
      ? 'AI Responding...'
      : state === 'thinking'
      ? 'Thinking...'
      : state === 'user-speaking'
      ? 'You are speaking...'
      : state === 'listening'
      ? muted
        ? 'Microphone Muted'
        : 'Listening...'
      : state === 'error'
      ? 'Connection Error'
      : 'Idle • Tap Reconnect to start';

  const activeLevel = state === 'speaking' ? outputLevel : muted ? 0 : inputLevel;

  return (
    <>
      {/* Floating AI Buddy Button */}
      <motion.button
        type="button"
        onClick={handleOpen}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        aria-label="Open 3D AI Voice Buddy"
        className="fixed bottom-22 right-4 lg:bottom-7 lg:right-7 z-40 group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#25284A] via-[#3A3268] to-[#234B49] p-1.5 pr-4 text-white shadow-xl border border-white/25 backdrop-blur-xl cursor-pointer"
      >
        <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#B89FE8] to-[#8ED1BD] shadow-inner">
          <Sparkles className="h-5 w-5 text-white animate-pulse" />
          <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-[#25284A]" />
        </span>
        <div className="text-left">
          <p className="text-xs font-bold tracking-wide leading-tight">AI Buddy</p>
          <p className="text-[10px] text-purple-200/90 leading-tight">Voice • Tamil & EN</p>
        </div>
      </motion.button>

      {/* Expandable Full-Screen Dark Futuristic Voice Assistant */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#0B0D1C] via-[#131630] to-[#0D1A26] text-white overflow-hidden"
          >
            {/* Ambient futuristic glow */}
            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-[#B59CE2]/20 blur-3xl" />
            <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#8ED1BD]/15 blur-3xl" />

            {/* Top Bar */}
            <header className="relative z-10 flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-2xl bg-gradient-to-br from-[#B59CE2] to-[#8FD2B8] flex items-center justify-center">
                  <Sparkles className="h-4.5 w-4.5 text-white" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold tracking-wide">Thrive Buddy 3D</h2>
                  <p className="text-[11px] text-purple-200/75">Real-Time Voice • Tamil, English & Tanglish</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTranscript((v) => !v)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium border transition flex items-center gap-1.5 cursor-pointer ${
                    showTranscript
                      ? 'bg-white/15 border-white/25 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <MessageSquareText className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Transcript</span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close voice assistant"
                  className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </header>

            {/* Main Content: 3D Avatar + Live Transcript */}
            <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:flex-row items-center justify-center gap-4 px-4 sm:px-8 py-4 overflow-hidden">
              {/* 3D Avatar Stage */}
              <div className="flex-1 w-full flex flex-col items-center justify-center min-h-[260px] sm:min-h-[340px] relative">
                {/* Reactive Audio Halo Ring */}
                <div
                  className="pointer-events-none absolute h-64 w-64 sm:h-80 sm:w-80 rounded-full transition-transform duration-100"
                  style={{
                    transform: `scale(${1 + activeLevel * 0.25})`,
                    background:
                      state === 'speaking'
                        ? 'radial-gradient(circle, rgba(142,209,189,0.28) 0%, transparent 70%)'
                        : 'radial-gradient(circle, rgba(181,156,226,0.24) 0%, transparent 70%)',
                  }}
                />

                <Avatar3D
                  state={state}
                  inputLevel={muted ? 0 : inputLevel}
                  outputLevel={outputLevel}
                  reactionTrigger={reactionTrigger}
                  onTap={() => setReactionTrigger((c) => c + 1)}
                  className="w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96"
                />

                {/* Status Indicator Pill */}
                <div className="mt-2 flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-4 py-1.5 backdrop-blur-md">
                  {(state === 'connecting' || state === 'reconnecting') && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-300" />
                  )}
                  {(state === 'listening' || state === 'user-speaking') && !muted && (
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        state === 'user-speaking' ? 'bg-cyan-400 animate-ping' : 'bg-emerald-400 animate-pulse'
                      }`}
                    />
                  )}
                  {(state === 'speaking' || state === 'responding') && (
                    <Volume2 className="h-3.5 w-3.5 text-[#8ED1BD] animate-pulse" />
                  )}
                  {state === 'thinking' && <Sparkles className="h-3.5 w-3.5 text-purple-300 animate-spin" />}
                  {state === 'error' && <AlertCircle className="h-3.5 w-3.5 text-rose-400" />}
                  <span className="text-xs font-semibold text-purple-100">{statusLabel}</span>
                </div>

                {/* Live Audio Waveform Bars */}
                <div className="mt-3 flex items-center gap-1 h-5">
                  {[0.35, 0.7, 1, 0.8, 0.5, 0.9, 0.6, 0.4].map((mult, idx) => (
                    <span
                      key={idx}
                      className="w-1 rounded-full bg-gradient-to-t from-[#B59CE2] to-[#8ED1BD] transition-all duration-75"
                      style={{
                        height: `${Math.max(4, Math.min(20, 4 + activeLevel * 18 * mult))}px`,
                      }}
                    />
                  ))}
                </div>

                {errorMsg && (
                  <div className="mt-3 max-w-md rounded-2xl bg-rose-500/20 border border-rose-400/40 px-4 py-2 text-xs text-rose-100 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                    <span>{errorMsg}</span>
                  </div>
                )}
              </div>

              {/* Conversation Transcript Drawer */}
              {showTranscript && (
                <div className="w-full lg:w-96 max-h-44 sm:max-h-56 lg:max-h-full lg:h-[75%] rounded-3xl bg-white/6 border border-white/12 backdrop-blur-xl p-4 flex flex-col">
                  <p className="text-xs font-bold uppercase tracking-wider text-purple-200/75 mb-2">
                    Live Transcript
                  </p>
                  <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                    {transcript.length === 0 ? (
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Speak naturally in English, Tamil, or Tanglish. You can interrupt Thrive Buddy anytime by
                        speaking.
                      </p>
                    ) : (
                      transcript.map((item) => (
                        <div
                          key={item.id}
                          className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                            item.role === 'user'
                              ? 'bg-[#B59CE2]/25 text-purple-50 ml-6'
                              : 'bg-[#8ED1BD]/20 text-emerald-50 mr-6'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] opacity-70 mb-0.5">
                            <span className="font-semibold">{item.role === 'user' ? 'You' : 'Thrive Buddy'}</span>
                            <span>{item.timestamp}</span>
                          </div>
                          <p>{item.text}</p>
                        </div>
                      ))
                    )}
                    <div ref={transcriptEndRef} />
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Controls */}
            <footer className="relative z-10 px-4 py-5 border-t border-white/10 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={toggleMute}
                disabled={state === 'idle' || state === 'error' || state === 'connecting' || state === 'reconnecting'}
                className={`h-13 w-13 rounded-full flex items-center justify-center border transition cursor-pointer disabled:opacity-40 ${
                  muted
                    ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                    : 'bg-white/12 hover:bg-white/20 border-white/20 text-white'
                }`}
                aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              {state === 'idle' || state === 'error' ? (
                <button
                  type="button"
                  onClick={() => startVoiceSession(true)}
                  className="btn-thrive-gradient rounded-full px-7 py-3.5 text-sm font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  Reconnect
                </button>
              ) : (
                <button
                  type="button"
                  onClick={endVoiceSession}
                  className="rounded-full bg-rose-500 hover:bg-rose-600 text-white px-7 py-3.5 text-sm font-semibold flex items-center gap-2 shadow-lg transition cursor-pointer"
                >
                  <PhoneOff className="h-4 w-4" />
                  End Conversation
                </button>
              )}

              {state !== 'idle' && state !== 'error' && (
                <button
                  type="button"
                  onClick={() => startVoiceSession(true)}
                  title="Reconnect session"
                  aria-label="Reconnect session"
                  className="h-13 w-13 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white cursor-pointer"
                >
                  <RefreshCw className="h-4.5 w-4.5" />
                </button>
              )}
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
