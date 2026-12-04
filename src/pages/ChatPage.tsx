import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Send,
  Plus,
  Trash2,
  History,
  Sparkles,
  AlertCircle,
  PhoneCall,
  ShieldCheck,
  X,
  MessageCircleHeart,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { useAuth } from '../contexts/AuthContext';
import { wellnessService } from '../services/wellnessService';
import { streamThriveChat } from '../services/chatApi';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { ChatMessage, ChatSession } from '../types';

const SUGGESTED_PROMPTS = [
  "I'm feeling stressed today.",
  "I can't concentrate on my studies.",
  'I feel lonely.',
  "I'm confused about my career.",
  'I need motivation.',
  'Help me sleep better.',
];

export const ChatPage: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();
  const [searchParams] = useSearchParams();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streamingText, setStreamingText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showSafetyModal, setShowSafetyModal] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const consentGiven = profile?.ai_consent_given ?? false;

  // Load sessions
  useEffect(() => {
    if (!user) return;
    wellnessService
      .listChatSessions(user.id)
      .then((list) => {
        setSessions(list);
        const paramId = searchParams.get('session');
        if (paramId && list.some((s) => s.id === paramId)) {
          setActiveSessionId(paramId);
        } else if (list.length > 0 && !activeSessionId) {
          setActiveSessionId(list[0].id);
        }
      })
      .catch(() => {});
  }, [user, searchParams]);

  // Load messages for active session + Realtime subscription
  useEffect(() => {
    if (!user || !activeSessionId) {
      setMessages([]);
      return;
    }

    wellnessService
      .listChatMessages(activeSessionId, user.id)
      .then((list) => setMessages(list))
      .catch(() => {});

    if (!isSupabaseConfigured) return;

    const channel = supabase
      .channel(`chat-messages-${activeSessionId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `session_id=eq.${activeSessionId}` },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, activeSessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText, isSending]);

  const handleNewConversation = async () => {
    abortRef.current?.abort();
    setIsSending(false);
    setErrorMsg(null);
    setStreamingText('');
    setActiveSessionId(null);
    setMessages([]);
    setShowHistory(false);
  };

  const handleClearConversation = async () => {
    abortRef.current?.abort();
    setIsSending(false);
    if (!user || !activeSessionId) {
      setMessages([]);
      return;
    }
    await wellnessService.deleteChatSession(activeSessionId, user.id).catch(() => {});
    setSessions((prev) => prev.filter((s) => s.id !== activeSessionId));
    setActiveSessionId(null);
    setMessages([]);
  };

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || isSending || !user) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMsg(null);
    setInput('');
    setIsSending(true);
    setStreamingText('');

    const optimisticId = `temp-${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const optimisticUserMsg: ChatMessage = {
      id: optimisticId,
      session_id: activeSessionId ?? 'pending',
      user_id: user.id,
      role: 'user',
      content,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const payloadMessages = [...messages, optimisticUserMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, optimisticUserMsg]);

    // Run Supabase session/message persistence in parallel with Gemini streaming
    // so DB latency never delays Time-To-First-Token.
    const persistUserTurn = (async (): Promise<string> => {
      let sid = activeSessionId;
      if (!sid) {
        const title = content.length > 38 ? `${content.slice(0, 38)}...` : content;
        const created = await wellnessService.createChatSession(user.id, title);
        sid = created.id;
        setActiveSessionId(created.id);
        setSessions((prev) => [created, ...prev]);
      }

      const savedUserMsg = await wellnessService.saveChatMessage({
        sessionId: sid,
        userId: user.id,
        role: 'user',
        content,
      });

      setMessages((prev) =>
        prev
          .map((m) => (m.id === optimisticId ? savedUserMsg : m))
          .filter((m, idx, arr) => arr.findIndex((x) => x.id === m.id) === idx)
      );

      return sid;
    })();

    try {
      const [aiResponse, sessionId] = await Promise.all([
        streamThriveChat(payloadMessages, (partial) => setStreamingText(partial), controller.signal),
        persistUserTurn,
      ]);

      if (controller.signal.aborted) return;

      setStreamingText('');
      if (aiResponse.trim()) {
        const savedAiMsg = await wellnessService.saveChatMessage({
          sessionId,
          userId: user.id,
          role: 'assistant',
          content: aiResponse.trim(),
        });
        setMessages((prev) => (prev.some((m) => m.id === savedAiMsg.id) ? prev : [...prev, savedAiMsg]));
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setStreamingText('');
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      if (!controller.signal.aborted) {
        setIsSending(false);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col h-[calc(100dvh-130px)] lg:h-[calc(100dvh-56px)]">
        {/* Chat Header */}
        <header className="glass-card rounded-3xl px-4 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-[#B89FE8] to-[#8ED1BD] text-white flex items-center justify-center shadow-sm shrink-0">
              <MessageCircleHeart className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-[#252734] truncate">
                Thrive AI – Your Personal Wellness Companion
              </h1>
              <p className="text-[11px] text-[#6E7185] truncate">
                Warm, empathetic support • Not a medical or emergency service
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSafetyModal(true)}
              title="Safety & Crisis Support"
              className="rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 px-3 py-1.5 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Crisis Help</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              title="Chat History"
              className="h-9 w-9 rounded-full bg-[#F2EFFA] hover:bg-[#E7E0F8] text-[#6F5CA8] flex items-center justify-center cursor-pointer"
            >
              <History className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleNewConversation}
              title="New Conversation"
              className="h-9 w-9 rounded-full bg-[#E8F3EC] hover:bg-[#D8ECE0] text-[#4B856E] flex items-center justify-center cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>

            {activeSessionId && (
              <button
                type="button"
                onClick={handleClearConversation}
                title="Delete Conversation"
                className="h-9 w-9 rounded-full bg-white hover:bg-rose-50 text-[#8D90A3] hover:text-rose-500 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Disclosure & Consent Banner */}
        {!consentGiven && (
          <div className="mt-3 rounded-2xl bg-[#F2EFFA] border border-purple-200/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="flex items-start gap-2.5 text-xs text-[#433E5C]">
              <ShieldCheck className="h-4.5 w-4.5 text-[#7B69B5] shrink-0 mt-0.5" />
              <p>
                <strong>Wellness Support Notice:</strong> Thrive AI is an AI companion for reflection and coping
                ideas—not a doctor, therapist, or emergency service. Your chats are stored privately in your account
                so you can revisit them anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={() => updateProfile({ ai_consent_given: true })}
              className="btn-thrive-gradient shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer"
            >
              I Understand
            </button>
          </div>
        )}

        <div className="mt-3 flex-1 min-h-0 flex gap-3 relative">
          {/* History Drawer */}
          {showHistory && (
            <div className="absolute sm:static inset-y-0 left-0 z-20 w-72 glass-card rounded-3xl p-4 flex flex-col shrink-0 shadow-xl sm:shadow-none">
              <div className="flex items-center justify-between pb-3 border-b border-purple-100">
                <p className="text-xs font-bold text-[#252734]">Chat History</p>
                <button type="button" onClick={() => setShowHistory(false)} className="text-[#6E7185] cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex-1 overflow-y-auto space-y-1.5">
                {sessions.length === 0 ? (
                  <p className="text-xs text-[#8D90A3]">No saved conversations yet.</p>
                ) : (
                  sessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setActiveSessionId(s.id);
                        setShowHistory(false);
                      }}
                      className={`w-full text-left rounded-2xl px-3 py-2.5 text-xs transition cursor-pointer ${
                        activeSessionId === s.id
                          ? 'bg-[#ECE6FA] text-[#5B499B] font-semibold'
                          : 'hover:bg-white/70 text-[#474A5E]'
                      }`}
                    >
                      <p className="truncate">{s.title}</p>
                      <p className="text-[10px] text-[#8D90A3] mt-0.5">
                        {new Date(s.updated_at).toLocaleDateString()}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Main Conversation Area */}
          <div className="flex-1 glass-card rounded-3xl flex flex-col min-w-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {messages.length === 0 && !streamingText && (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-6 space-y-4">
                  <div className="h-14 w-14 rounded-full bg-gradient-to-br from-[#ECE6FA] to-[#E2F3EC] flex items-center justify-center text-[#7B69B5]">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#252734]">How are you feeling right now?</h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#6E7185]">
                      Share whatever is on your mind. I'm here to listen gently and help you find calm next steps.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {SUGGESTED_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="rounded-full bg-white hover:bg-[#F3EFFB] border border-purple-100 px-3.5 py-2 text-xs font-medium text-[#474A5E] shadow-xs transition cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[84%] sm:max-w-[75%] rounded-3xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-[#B59CE2] to-[#8FD2B8] text-white rounded-br-md'
                        : 'bg-white text-[#252734] border border-purple-100/80 rounded-bl-md'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    <p
                      className={`mt-1 text-[10px] ${
                        msg.role === 'user' ? 'text-white/75 text-right' : 'text-[#9A9DB0]'
                      }`}
                    >
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </motion.div>
              ))}

              {/* Streaming AI response */}
              {streamingText && (
                <div className="flex justify-start">
                  <div className="max-w-[84%] sm:max-w-[75%] rounded-3xl rounded-bl-md bg-white border border-purple-100/80 px-4 py-3 text-sm text-[#252734] leading-relaxed shadow-xs">
                    <p className="whitespace-pre-wrap">{streamingText}</p>
                  </div>
                </div>
              )}

              {/* Typing indicator */}
              {isSending && !streamingText && (
                <div className="flex justify-start">
                  <div className="rounded-3xl rounded-bl-md bg-white border border-purple-100/80 px-4 py-3 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#B59CE2] animate-bounce" />
                    <span className="h-2 w-2 rounded-full bg-[#9FC3CE] animate-bounce [animation-delay:0.15s]" />
                    <span className="h-2 w-2 rounded-full bg-[#8FD2B8] animate-bounce [animation-delay:0.3s]" />
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Message Input */}
            <div className="p-3 sm:p-4 border-t border-purple-100/80 bg-white/65">
              <div className="flex items-end gap-2">
                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Share what's on your mind... (Press Enter to send)"
                  className="flex-1 resize-none rounded-2xl bg-white border border-purple-100 px-4 py-3 text-sm text-[#252734] placeholder:text-[#A3A6B8] focus:outline-none focus:ring-2 focus:ring-[#B59CE2]/60 max-h-32"
                />
                <button
                  type="button"
                  disabled={isSending || !input.trim()}
                  onClick={() => sendMessage()}
                  aria-label="Send message"
                  className="btn-thrive-gradient h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Send className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Safety & Crisis Support Modal (India + Global) */}
      {showSafetyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#252734]">Immediate Support & Crisis Helplines</h3>
              <button type="button" onClick={() => setShowSafetyModal(false)} className="text-[#6E7185] cursor-pointer">
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <p className="text-xs text-[#6E7185] leading-relaxed">
              THRIVE SPACE is a personal wellness companion and is not a substitute for professional mental healthcare
              or emergency intervention. If you or someone you know is in severe distress or immediate danger, please
              reach out right away:
            </p>
            <div className="space-y-2 text-xs">
              <div className="rounded-2xl bg-[#F4F1FA] p-3">
                <p className="font-bold text-[#252734]">Tele-MANAS (India 24/7 Mental Health Helpline)</p>
                <p className="text-[#6F5CA8] font-semibold mt-0.5">14416 or 1800-891-4416</p>
              </div>
              <div className="rounded-2xl bg-[#EDF7F2] p-3">
                <p className="font-bold text-[#252734]">Kiran Helpline (Govt. of India)</p>
                <p className="text-[#4B856E] font-semibold mt-0.5">1800-599-0019</p>
              </div>
              <div className="rounded-2xl bg-rose-50 p-3">
                <p className="font-bold text-rose-900">National Emergency Number (India)</p>
                <p className="text-rose-700 font-semibold mt-0.5">112</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
