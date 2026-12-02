import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Volume2,
  Trash2,
  Plus,
  Copy,
  Check,
  Loader2,
  Heart,
} from 'lucide-react';
import type {
  ActivityToolType,
  CareerVisionItem,
  CategoryResource,
  CategorySlug,
  ConfidenceGoal,
  JournalEntry,
  JournalEntryType,
} from '../types';
import { useAuth } from '../contexts/AuthContext';
import { wellnessService } from '../services/wellnessService';

interface WellnessToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  toolType: ActivityToolType;
  categorySlug: CategorySlug;
  title: string;
  resource?: CategoryResource;
  onActivityCompleted?: () => void;
}

export const WellnessToolsModal: React.FC<WellnessToolsModalProps> = ({
  isOpen,
  onClose,
  toolType,
  categorySlug,
  title,
  resource,
  onActivityCompleted,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/35 backdrop-blur-sm p-0 sm:p-4">
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.98 }}
          className="relative w-full sm:max-w-xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FAF8FD] border border-white shadow-2xl p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-purple-100/80">
            <div>
              <span className="inline-block rounded-full bg-[#ECE7FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#6F5CA8] capitalize">
                {categorySlug.replace('-', ' ')}
              </span>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-[#252734]">{title}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close activity"
              className="h-9 w-9 rounded-full bg-white hover:bg-purple-50 text-[#6E7185] flex items-center justify-center shadow-sm cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="mt-4">
            {(toolType === 'breathing' || toolType === 'breathing-478' || toolType === 'sleep-breathing') && (
              <BreathingTool
                mode={toolType}
                categorySlug={categorySlug}
                title={title}
                onComplete={onActivityCompleted}
              />
            )}

            {(toolType === 'pomodoro' ||
              toolType === 'single-task' ||
              toolType === 'digital-detox' ||
              toolType === 'no-screen' ||
              toolType === 'cool-down-walk' ||
              toolType === 'listen-first' ||
              toolType === 'power-pose') && (
              <FocusTimerTool
                toolType={toolType}
                categorySlug={categorySlug}
                title={title}
                onComplete={onActivityCompleted}
              />
            )}

            {toolType === 'body-scan' && (
              <BodyScanTool categorySlug={categorySlug} onComplete={onActivityCompleted} />
            )}

            {(toolType === 'journal' ||
              toolType === 'win-journal' ||
              toolType === 'anger-journal' ||
              toolType === 'kindness-note' ||
              toolType === 'repair-note' ||
              toolType === 'self-talk' ||
              toolType === 'strengths' ||
              toolType === 'trusted-talk' ||
              toolType === 'reach-out' ||
              toolType === 'mentor-prompts') && (
              <JournalTool
                toolType={toolType}
                categorySlug={categorySlug}
                title={title}
                onComplete={onActivityCompleted}
              />
            )}

            {toolType === 'emotion-wheel' && (
              <EmotionWheelTool categorySlug={categorySlug} onComplete={onActivityCompleted} />
            )}

            {toolType === 'community-circle' && <CommunityCircleTool />}

            {toolType === 'career-quiz' && (
              <CareerQuizTool categorySlug={categorySlug} onComplete={onActivityCompleted} />
            )}

            {toolType === 'career-vision' && <CareerVisionBoardTool />}

            {toolType === 'confidence-goals' && (
              <ConfidenceGoalsTool categorySlug={categorySlug} onComplete={onActivityCompleted} />
            )}

            {toolType === 'i-feel-practice' && (
              <IFeelPracticeTool categorySlug={categorySlug} onComplete={onActivityCompleted} />
            )}

            {toolType === 'wind-down' && (
              <WindDownRoutineTool categorySlug={categorySlug} onComplete={onActivityCompleted} />
            )}

            {toolType === 'audio' && (
              <AmbientAudioTool
                categorySlug={categorySlug}
                title={resource?.audioConfig?.title || title}
                description={
                  resource?.audioConfig?.description || 'Soft calming harmonic soundscape for your mind.'
                }
                durationMinutes={resource?.audioConfig?.durationMinutes || 5}
                frequencyHz={resource?.audioConfig?.frequencyHz || 432}
                onComplete={onActivityCompleted}
              />
            )}

            {toolType === 'article' && resource?.articleContent && (
              <ArticleReaderTool
                categorySlug={categorySlug}
                title={title}
                readTime={resource.articleContent.readTime}
                paragraphs={resource.articleContent.paragraphs}
                takeaways={resource.articleContent.takeaways}
                onComplete={onActivityCompleted}
              />
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

/* ---------------- 1. Breathing Timer ---------------- */
const BreathingTool: React.FC<{
  mode: 'breathing' | 'breathing-478' | 'sleep-breathing';
  categorySlug: CategorySlug;
  title: string;
  onComplete?: () => void;
}> = ({ mode, categorySlug, title, onComplete }) => {
  const { user } = useAuth();
  const presets = useMemo(
    () => ({
      breathing: { label: '5-min Calm (4-4-6)', inhale: 4, hold: 4, exhale: 6, totalSec: 300 },
      'breathing-478': { label: '4-7-8 Cool Down', inhale: 4, hold: 7, exhale: 8, totalSec: 180 },
      'sleep-breathing': { label: 'Bedtime Breath (4-2-7)', inhale: 4, hold: 2, exhale: 7, totalSec: 300 },
    }),
    []
  );

  const [selectedPreset, setSelectedPreset] = useState<'breathing' | 'breathing-478' | 'sleep-breathing'>(mode);
  const cfg = presets[selectedPreset];

  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(cfg.totalSec);
  const [phaseElapsed, setPhaseElapsed] = useState(0);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setRunning(false);
    setSecondsLeft(presets[selectedPreset].totalSec);
    setPhaseElapsed(0);
  }, [selectedPreset, presets]);

  const cycleLen = cfg.inhale + cfg.hold + cfg.exhale;
  const posInCycle = phaseElapsed % cycleLen;
  const phase: 'Inhale' | 'Hold' | 'Exhale' =
    posInCycle < cfg.inhale ? 'Inhale' : posInCycle < cfg.inhale + cfg.hold ? 'Hold' : 'Exhale';

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setPhaseElapsed((p) => p + 1);
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          if (user) {
            wellnessService
              .recordProgress({
                userId: user.id,
                category: categorySlug,
                activityId: `${categorySlug}-${selectedPreset}`,
                activityTitle: title,
                durationSeconds: cfg.totalSec,
              })
              .then(() => {
                setSavedMsg('Session saved to your wellness progress!');
                onComplete?.();
              })
              .catch(() => {});
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, user, categorySlug, selectedPreset, title, cfg.totalSec, onComplete]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="space-y-5 text-center">
      <div className="flex flex-wrap justify-center gap-2">
        {(Object.keys(presets) as Array<'breathing' | 'breathing-478' | 'sleep-breathing'>).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setSelectedPreset(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
              selectedPreset === key ? 'bg-[#8E7CC3] text-white' : 'bg-white text-[#5E6175]'
            }`}
          >
            {presets[key].label}
          </button>
        ))}
      </div>

      <div className="flex flex-col items-center justify-center py-6">
        <motion.div
          animate={{
            scale: !running ? 1 : phase === 'Inhale' ? 1.28 : phase === 'Hold' ? 1.28 : 0.92,
          }}
          transition={{ duration: 1.2, ease: 'easeInOut' }}
          className="h-44 w-44 rounded-full bg-gradient-to-br from-[#C8B7EE] via-[#B4D8CE] to-[#8FD1BC] flex flex-col items-center justify-center text-white shadow-xl"
        >
          <span className="text-lg font-bold tracking-wide">{running ? phase : 'Ready'}</span>
          <span className="mt-1 text-2xl font-mono font-semibold">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>
        </motion.div>
        <p className="mt-4 text-xs text-[#6E7185]">
          Inhale {cfg.inhale}s • Hold {cfg.hold}s • Exhale {cfg.exhale}s
        </p>
      </div>

      {savedMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700">
          {savedMsg}
        </div>
      )}

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="btn-thrive-gradient rounded-full px-6 py-2.5 text-sm font-semibold flex items-center gap-2 cursor-pointer"
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? 'Pause' : secondsLeft === cfg.totalSec ? 'Start Breathing' : 'Resume'}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setSecondsLeft(cfg.totalSec);
            setPhaseElapsed(0);
            setSavedMsg('');
          }}
          className="rounded-full bg-white px-4 py-2.5 text-sm font-medium text-[#5E6175] border border-purple-100 flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>
    </div>
  );
};

/* ---------------- 2. Pomodoro / Focus / Challenge Timer ---------------- */
const FocusTimerTool: React.FC<{
  toolType: ActivityToolType;
  categorySlug: CategorySlug;
  title: string;
  onComplete?: () => void;
}> = ({ toolType, categorySlug, title, onComplete }) => {
  const { user } = useAuth();
  const defaultMinutes =
    toolType === 'pomodoro'
      ? 25
      : toolType === 'single-task'
      ? 20
      : toolType === 'digital-detox'
      ? 10
      : toolType === 'no-screen'
      ? 30
      : toolType === 'cool-down-walk'
      ? 5
      : toolType === 'listen-first'
      ? 3
      : 2;

  const [minutes, setMinutes] = useState(defaultMinutes);
  const [secondsLeft, setSecondsLeft] = useState(defaultMinutes * 60);
  const [running, setRunning] = useState(false);
  const [taskNote, setTaskNote] = useState('');
  const [sessionsDone, setSessionsDone] = useState(0);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          setSessionsDone((c) => c + 1);
          if (user) {
            wellnessService
              .recordProgress({
                userId: user.id,
                category: categorySlug,
                activityId: `${categorySlug}-${toolType}`,
                activityTitle: taskNote.trim() ? `${title}: ${taskNote.trim()}` : title,
                durationSeconds: minutes * 60,
              })
              .then(() => {
                setSavedMsg('Great job! Session logged to your progress.');
                onComplete?.();
              })
              .catch(() => {});
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, user, categorySlug, toolType, title, taskNote, minutes, onComplete]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const pct = Math.round(((minutes * 60 - secondsLeft) / (minutes * 60)) * 100);

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-[#5E6175] mb-1.5">
          Intention for this session
        </label>
        <input
          type="text"
          value={taskNote}
          onChange={(e) => setTaskNote(e.target.value)}
          placeholder="e.g., Finish chapter summary without checking phone"
          className="w-full rounded-2xl bg-white border border-purple-100 px-3.5 py-2.5 text-sm text-[#252734] focus:outline-none focus:ring-2 focus:ring-[#B59CE2]/50"
        />
      </div>

      <div className="rounded-3xl bg-white p-6 text-center border border-purple-100/70 shadow-sm">
        <p className="text-4xl font-mono font-bold text-[#252734]">
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </p>
        <div className="mt-4 h-2 w-full rounded-full bg-purple-100 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#B59CE2] to-[#8FD2B8] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-[#6E7185]">Sessions completed today: {sessionsDone}</p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {[5, 10, 20, 25].map((m) => (
          <button
            key={m}
            type="button"
            disabled={running}
            onClick={() => {
              setMinutes(m);
              setSecondsLeft(m * 60);
              setSavedMsg('');
            }}
            className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer disabled:opacity-50 ${
              minutes === m ? 'bg-[#8E7CC3] text-white' : 'bg-white text-[#5E6175]'
            }`}
          >
            {m} min
          </button>
        ))}
      </div>

      {savedMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700 text-center">
          {savedMsg}
        </div>
      )}

      <div className="flex items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="btn-thrive-gradient rounded-full px-6 py-2.5 text-sm font-semibold flex items-center gap-2 cursor-pointer"
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? 'Pause' : secondsLeft === minutes * 60 ? 'Start Session' : 'Resume'}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setSecondsLeft(minutes * 60);
            setSavedMsg('');
          }}
          className="rounded-full bg-white px-4 py-2.5 text-sm font-medium text-[#5E6175] border border-purple-100 flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>
    </div>
  );
};

/* ---------------- 3. Body Scan ---------------- */
const BODY_SCAN_STEPS = [
  { area: 'Forehead & Jaw', cue: 'Unclench your jaw, soften your brow, and let your eyes rest.' },
  { area: 'Neck & Shoulders', cue: 'Drop your shoulders away from your ears. Release any tightness.' },
  { area: 'Chest & Breath', cue: 'Notice your ribcage rising and falling gently with each slow breath.' },
  { area: 'Hands & Arms', cue: 'Let your fingers uncurl and your arms feel heavy and supported.' },
  { area: 'Legs & Feet', cue: 'Feel your feet grounded. Let tension melt downward into the floor.' },
];

const BodyScanTool: React.FC<{ categorySlug: CategorySlug; onComplete?: () => void }> = ({
  categorySlug,
  onComplete,
}) => {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);

  const handleNext = async () => {
    if (step < BODY_SCAN_STEPS.length - 1) {
      setStep((s) => s + 1);
    } else {
      setDone(true);
      if (user) {
        await wellnessService
          .recordProgress({
            userId: user.id,
            category: categorySlug,
            activityId: 'mind-ease-body-scan',
            activityTitle: 'Mindful Body Scan',
            durationSeconds: 240,
          })
          .catch(() => {});
        onComplete?.();
      }
    }
  };

  if (done) {
    return (
      <div className="text-center py-6 space-y-3">
        <CheckCircle2 className="h-12 w-12 text-[#64A88E] mx-auto" />
        <h3 className="text-lg font-bold text-[#252734]">Body Scan Complete</h3>
        <p className="text-xs text-[#6E7185]">Your body and nervous system have had a moment to reset.</p>
      </div>
    );
  }

  const current = BODY_SCAN_STEPS[step];
  return (
    <div className="space-y-4">
      <div className="flex justify-between text-xs text-[#6E7185]">
        <span>
          Step {step + 1} of {BODY_SCAN_STEPS.length}
        </span>
        <span>{Math.round(((step + 1) / BODY_SCAN_STEPS.length) * 100)}%</span>
      </div>
      <div className="rounded-3xl bg-white p-6 border border-purple-100 text-center space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#8E7CC3]">{current.area}</p>
        <p className="text-base font-medium text-[#252734] leading-relaxed">{current.cue}</p>
      </div>
      <button
        type="button"
        onClick={handleNext}
        className="btn-thrive-gradient w-full rounded-full py-3 text-sm font-semibold cursor-pointer"
      >
        {step < BODY_SCAN_STEPS.length - 1 ? 'Next Area' : 'Complete Body Scan'}
      </button>
    </div>
  );
};

/* ---------------- 4. Private Journal & Prompts ---------------- */
const JournalTool: React.FC<{
  toolType: ActivityToolType;
  categorySlug: CategorySlug;
  title: string;
  onComplete?: () => void;
}> = ({ toolType, categorySlug, title, onComplete }) => {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('Reflective');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const entryType: JournalEntryType =
    toolType === 'win-journal'
      ? 'win'
      : toolType === 'anger-journal'
      ? 'anger_trigger'
      : toolType === 'kindness-note'
      ? 'kindness_note'
      : toolType === 'repair-note'
      ? 'repair_note'
      : toolType === 'strengths'
      ? 'strengths'
      : 'journal';

  const placeholderMap: Record<string, string> = {
    'win-journal': 'Write one small or big win from today...',
    'anger-journal': 'What triggered you, what did you feel in your body, and what calm response helps?',
    'kindness-note': 'Write a gentle, encouraging note to yourself as if to a dear friend...',
    'repair-note': 'Draft a caring, honest message to rebuild connection...',
    strengths: 'List 3 natural strengths or moments where you felt in your element...',
    'self-talk': 'Write a harsh thought you had, then rewrite it with warmth and truth...',
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    wellnessService
      .listJournalEntries(user.id, categorySlug)
      .then((data) => setEntries(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, categorySlug]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !content.trim()) return;
    setSaving(true);
    setFeedback('');
    try {
      const created = await wellnessService.createJournalEntry({
        userId: user.id,
        category: categorySlug,
        entryType,
        title,
        content: content.trim(),
        mood,
      });
      await wellnessService.recordProgress({
        userId: user.id,
        category: categorySlug,
        activityId: `${categorySlug}-${toolType}`,
        activityTitle: title,
        durationSeconds: 180,
      });
      setEntries((prev) => [created, ...prev]);
      setContent('');
      setFeedback('Saved privately to your journal.');
      onComplete?.();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await wellnessService.deleteJournalEntry(id, user.id).catch(() => {});
    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#6E7185]">
        Your journal entries are strictly private and protected by Row Level Security.
      </p>

      <form onSubmit={handleSave} className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {['Calm', 'Reflective', 'Hopeful', 'Overwhelmed', 'Grateful', 'Frustrated'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMood(m)}
              className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                mood === m ? 'bg-[#8E7CC3] text-white' : 'bg-white text-[#5E6175]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <textarea
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={placeholderMap[toolType] || 'Write freely without judgment...'}
          required
          className="w-full rounded-2xl bg-white border border-purple-100 p-3.5 text-sm text-[#252734] placeholder:text-[#A3A6B8] focus:outline-none focus:ring-2 focus:ring-[#B59CE2]/60"
        />

        {feedback && <p className="text-xs text-emerald-700 font-medium">{feedback}</p>}

        <button
          type="submit"
          disabled={saving || !content.trim()}
          className="btn-thrive-gradient w-full rounded-full py-2.5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Private Entry
        </button>
      </form>

      <div className="pt-2 space-y-2">
        <p className="text-xs font-bold text-[#474A5E]">Your Recent Entries</p>
        {loading ? (
          <p className="text-xs text-[#6E7185]">Loading entries...</p>
        ) : entries.length === 0 ? (
          <p className="text-xs text-[#8D90A3]">No entries in this category yet.</p>
        ) : (
          entries.slice(0, 4).map((entry) => (
            <div key={entry.id} className="rounded-2xl bg-white p-3.5 border border-purple-100/70 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#8D90A3]">
                <span className="font-semibold text-[#7B69B5]">{entry.mood || 'Note'}</span>
                <div className="flex items-center gap-2">
                  <span>{new Date(entry.created_at).toLocaleDateString()}</span>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    aria-label="Delete entry"
                    className="text-rose-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-[#252734] whitespace-pre-wrap">{entry.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* ---------------- 5. Emotion Wheel ---------------- */
const EMOTION_WHEEL = [
  { label: 'Calm', color: 'bg-[#DCEFE6] text-[#3F755F]', nuances: ['Peaceful', 'Grounded', 'Relieved'] },
  { label: 'Happy', color: 'bg-[#F8ECD4] text-[#8A6A2E]', nuances: ['Grateful', 'Hopeful', 'Content'] },
  { label: 'Anxious', color: 'bg-[#EAE4F8] text-[#5F4B9B]', nuances: ['Overwhelmed', 'Restless', 'Worried'] },
  { label: 'Sad', color: 'bg-[#E4ECF8] text-[#455F8C]', nuances: ['Lonely', 'Heavy', 'Disappointed'] },
  { label: 'Angry', color: 'bg-[#F8E2E2] text-[#964949]', nuances: ['Frustrated', 'Irritated', 'Hurt'] },
  { label: 'Tired', color: 'bg-[#F1ECE6] text-[#6E5C4E]', nuances: ['Drained', 'Burned out', 'Numb'] },
];

const EmotionWheelTool: React.FC<{ categorySlug: CategorySlug; onComplete?: () => void }> = ({
  categorySlug,
  onComplete,
}) => {
  const { user } = useAuth();
  const [primary, setPrimary] = useState(EMOTION_WHEEL[0]);
  const [nuance, setNuance] = useState(EMOTION_WHEEL[0].nuances[0]);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (!user) return;
    await wellnessService.createJournalEntry({
      userId: user.id,
      category: categorySlug,
      entryType: 'emotion',
      title: `Feeling ${nuance} (${primary.label})`,
      content: note.trim() || `Named my feeling as ${nuance} (${primary.label}).`,
      mood: nuance,
    });
    await wellnessService.recordProgress({
      userId: user.id,
      category: categorySlug,
      activityId: 'emotion-wheel-check-in',
      activityTitle: `Emotion Check-In: ${nuance}`,
      durationSeconds: 120,
    });
    setSaved(true);
    onComplete?.();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5">
        {EMOTION_WHEEL.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              setPrimary(item);
              setNuance(item.nuances[0]);
              setSaved(false);
            }}
            className={`rounded-2xl py-3 px-2 text-xs font-bold transition cursor-pointer border-2 ${item.color} ${
              primary.label === item.label ? 'border-[#8E7CC3] shadow-sm scale-[1.02]' : 'border-transparent'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div>
        <p className="text-xs font-semibold text-[#5E6175] mb-2">Pinpoint the nuance:</p>
        <div className="flex flex-wrap gap-2">
          {primary.nuances.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setNuance(n)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                nuance === n ? 'bg-[#8E7CC3] text-white' : 'bg-white text-[#5E6175]'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <textarea
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={`Optional: What's making you feel ${nuance.toLowerCase()} today?`}
        className="w-full rounded-2xl bg-white border border-purple-100 p-3 text-sm focus:outline-none"
      />

      {saved && (
        <p className="text-xs text-emerald-700 font-medium">
          Emotion "{nuance}" saved privately to your journal.
        </p>
      )}

      <button
        type="button"
        onClick={handleSave}
        className="btn-thrive-gradient w-full rounded-full py-2.5 text-sm font-semibold cursor-pointer"
      >
        Save Feeling ({nuance})
      </button>
    </div>
  );
};

/* ---------------- 6. Community Circle ---------------- */
const CURATED_STORIES = [
  {
    id: 'story-1',
    author: 'Aarav, 24',
    topic: 'Finding connection after moving cities',
    quote:
      'Joining a weekend book club felt intimidating at first, but showing up once broke a three-month cycle of isolation.',
  },
  {
    id: 'story-2',
    author: 'Meera, 29',
    topic: 'Being gentler with quiet evenings',
    quote:
      'I stopped treating solitude as a flaw and started texting one friend a week just to share a song or meme.',
  },
];

const CommunityCircleTool: React.FC = () => {
  const [encouragements, setEncouragements] = useState([
    'You are doing better than you think today.',
    'Someone out there is glad you are here.',
  ]);
  const [note, setNote] = useState('');
  const [liked, setLiked] = useState<Record<string, boolean>>({});

  const addNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    setEncouragements((prev) => [note.trim(), ...prev]);
    setNote('');
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#6E7185]">
        A gentle, moderated space for shared encouragement. Your private journal entries are never shared here.
      </p>

      <div className="space-y-2.5">
        {CURATED_STORIES.map((s) => (
          <div key={s.id} className="rounded-2xl bg-white p-4 border border-purple-100/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#6F5CA8]">{s.topic}</span>
              <button
                type="button"
                onClick={() => setLiked((p) => ({ ...p, [s.id]: !p[s.id] }))}
                className={`inline-flex items-center gap-1 text-xs cursor-pointer ${
                  liked[s.id] ? 'text-rose-500 font-semibold' : 'text-[#8D90A3]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${liked[s.id] ? 'fill-rose-500' : ''}`} />
                Support
              </button>
            </div>
            <p className="text-xs text-[#252734] leading-relaxed">"{s.quote}"</p>
            <p className="text-[11px] text-[#8D90A3]">— {s.author}</p>
          </div>
        ))}
      </div>

      <form onSubmit={addNote} className="flex gap-2">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Leave an anonymous kind note..."
          className="flex-1 rounded-full bg-white border border-purple-100 px-4 py-2 text-xs focus:outline-none"
        />
        <button type="submit" className="btn-thrive-gradient rounded-full px-4 py-2 text-xs font-semibold cursor-pointer">
          Share
        </button>
      </form>

      <div className="space-y-1.5">
        {encouragements.map((msg, i) => (
          <div key={i} className="rounded-xl bg-[#EDF7F2] px-3 py-2 text-xs text-[#3C6E58]">
            ✨ {msg}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 7. Career Self-Discovery Quiz ---------------- */
const QUIZ_QUESTIONS = [
  {
    q: 'Which kind of work energizes you most?',
    options: [
      { label: 'Solving complex puzzles & systems', theme: 'Analytical Builder' },
      { label: 'Helping & mentoring people directly', theme: 'Empathy & People' },
      { label: 'Designing stories, visuals, or ideas', theme: 'Creative Explorer' },
    ],
  },
  {
    q: 'What environment helps you thrive?',
    options: [
      { label: 'Clear structure and steady growth', theme: 'Analytical Builder' },
      { label: 'Collaborative, mission-driven teams', theme: 'Empathy & People' },
      { label: 'Flexible space to experiment', theme: 'Creative Explorer' },
    ],
  },
  {
    q: 'What do friends most often ask you for help with?',
    options: [
      { label: 'Organizing plans or fixing tech/problems', theme: 'Analytical Builder' },
      { label: 'Listening and giving thoughtful advice', theme: 'Empathy & People' },
      { label: 'Brainstorming fresh ideas or aesthetics', theme: 'Creative Explorer' },
    ],
  },
];

const CareerQuizTool: React.FC<{ categorySlug: CategorySlug; onComplete?: () => void }> = ({
  categorySlug,
  onComplete,
}) => {
  const { user } = useAuth();
  const [answers, setAnswers] = useState<string[]>([]);
  const [result, setResult] = useState<string | null>(null);

  const selectOption = async (theme: string) => {
    const next = [...answers, theme];
    if (next.length < QUIZ_QUESTIONS.length) {
      setAnswers(next);
    } else {
      const counts: Record<string, number> = {};
      next.forEach((t) => (counts[t] = (counts[t] || 0) + 1));
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      setResult(top);
      if (user) {
        await wellnessService
          .recordProgress({
            userId: user.id,
            category: categorySlug,
            activityId: 'career-quiz',
            activityTitle: `Career Quiz: ${top}`,
            durationSeconds: 180,
          })
          .catch(() => {});
        onComplete?.();
      }
    }
  };

  if (result) {
    return (
      <div className="rounded-3xl bg-white p-5 border border-purple-100 text-center space-y-3">
        <Sparkles className="h-8 w-8 text-[#E4C588] mx-auto" />
        <h3 className="text-base font-bold text-[#252734]">Your Primary Theme: {result}</h3>
        <p className="text-xs text-[#6E7185] leading-relaxed">
          Lean into small 2-week projects that let you practice this strength. Add one concrete milestone to your
          Career Vision Board!
        </p>
        <button
          type="button"
          onClick={() => {
            setAnswers([]);
            setResult(null);
          }}
          className="rounded-full bg-[#EFEAF9] px-4 py-2 text-xs font-semibold text-[#6F5CA8] cursor-pointer"
        >
          Retake Quiz
        </button>
      </div>
    );
  }

  const currentQ = QUIZ_QUESTIONS[answers.length];
  return (
    <div className="space-y-3">
      <p className="text-xs text-[#8D90A3]">
        Question {answers.length + 1} of {QUIZ_QUESTIONS.length}
      </p>
      <h3 className="text-base font-bold text-[#252734]">{currentQ.q}</h3>
      <div className="space-y-2">
        {currentQ.options.map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => selectOption(opt.theme)}
            className="w-full text-left rounded-2xl bg-white hover:bg-[#F3EFFB] border border-purple-100 p-3.5 text-sm font-medium text-[#252734] transition cursor-pointer"
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 8. Career Vision Board ---------------- */
const CareerVisionBoardTool: React.FC = () => {
  const { preferences, updatePreferences } = useAuth();
  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState<CareerVisionItem['horizon']>('3 months');
  const [note, setNote] = useState('');
  const items = preferences?.career_vision_items ?? [];

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const next: CareerVisionItem[] = [
      {
        id: crypto.randomUUID(),
        title: title.trim(),
        horizon,
        note: note.trim(),
        createdAt: new Date().toISOString(),
      },
      ...items,
    ];
    await updatePreferences({ career_vision_items: next });
    setTitle('');
    setNote('');
  };

  const removeItem = async (id: string) => {
    await updatePreferences({ career_vision_items: items.filter((i) => i.id !== id) });
  };

  return (
    <div className="space-y-4">
      <form onSubmit={addItem} className="space-y-2.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Vision goal (e.g., Build UX portfolio)"
          required
          className="w-full rounded-2xl bg-white border border-purple-100 px-3.5 py-2.5 text-sm focus:outline-none"
        />
        <div className="flex gap-2">
          {(['3 months', '1 year', '3 years'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizon(h)}
              className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                horizon === h ? 'bg-[#8E7CC3] text-white' : 'bg-white text-[#5E6175]'
              }`}
            >
              {h}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Next small step..."
          className="w-full rounded-2xl bg-white border border-purple-100 px-3.5 py-2 text-xs focus:outline-none"
        />
        <button
          type="submit"
          className="btn-thrive-gradient w-full rounded-full py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Add to Vision Board
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl bg-white p-3.5 border border-purple-100 space-y-1">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#EFEAF9] px-2 py-0.5 text-[10px] font-semibold text-[#6F5CA8]">
                {item.horizon}
              </span>
              <button type="button" onClick={() => removeItem(item.id)} className="text-rose-400 cursor-pointer">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-sm font-bold text-[#252734]">{item.title}</p>
            {item.note && <p className="text-xs text-[#6E7185]">{item.note}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 9. Confidence Goals ---------------- */
const ConfidenceGoalsTool: React.FC<{ categorySlug: CategorySlug; onComplete?: () => void }> = ({
  categorySlug,
  onComplete,
}) => {
  const { user, preferences, updatePreferences } = useAuth();
  const [goalTitle, setGoalTitle] = useState('');
  const goals = preferences?.confidence_goals ?? [];

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    const next: ConfidenceGoal[] = [
      { id: crypto.randomUUID(), title: goalTitle.trim(), completed: false, createdAt: new Date().toISOString() },
      ...goals,
    ];
    await updatePreferences({ confidence_goals: next });
    setGoalTitle('');
  };

  const toggleGoal = async (id: string) => {
    const next = goals.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g));
    await updatePreferences({ confidence_goals: next });
    const toggled = next.find((g) => g.id === id);
    if (toggled?.completed && user) {
      await wellnessService
        .recordProgress({
          userId: user.id,
          category: categorySlug,
          activityId: `confidence-goal-${id}`,
          activityTitle: `Confidence Goal: ${toggled.title}`,
          durationSeconds: 120,
        })
        .catch(() => {});
      onComplete?.();
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={addGoal} className="flex gap-2">
        <input
          type="text"
          value={goalTitle}
          onChange={(e) => setGoalTitle(e.target.value)}
          placeholder="Add an empowering small goal..."
          className="flex-1 rounded-full bg-white border border-purple-100 px-4 py-2 text-sm focus:outline-none"
        />
        <button type="submit" className="btn-thrive-gradient rounded-full px-4 py-2 text-xs font-semibold cursor-pointer">
          Add
        </button>
      </form>

      <div className="space-y-2">
        {goals.length === 0 ? (
          <p className="text-xs text-[#8D90A3]">Add your first small promise to build self-trust.</p>
        ) : (
          goals.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => toggleGoal(g.id)}
              className="w-full flex items-center gap-3 rounded-2xl bg-white p-3.5 border border-purple-100 text-left cursor-pointer"
            >
              <CheckCircle2 className={`h-5 w-5 shrink-0 ${g.completed ? 'text-[#64A88E]' : 'text-slate-300'}`} />
              <span className={`text-sm ${g.completed ? 'line-through text-[#8D90A3]' : 'text-[#252734]'}`}>
                {g.title}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

/* ---------------- 10. I-Feel Communication Practice ---------------- */
const IFeelPracticeTool: React.FC<{ categorySlug: CategorySlug; onComplete?: () => void }> = ({
  categorySlug,
  onComplete,
}) => {
  const { user } = useAuth();
  const [feeling, setFeeling] = useState('hurt');
  const [situation, setSituation] = useState('');
  const [need, setNeed] = useState('');
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const statement = `I feel ${feeling || '[emotion]'} when ${situation || '[specific situation]'}, and what I really need is ${need || '[clear, kind request]'}.`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(statement);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSave = async () => {
    if (!user) return;
    await wellnessService.createJournalEntry({
      userId: user.id,
      category: categorySlug,
      entryType: 'repair_note',
      title: 'I-Feel Communication Draft',
      content: statement,
      mood: feeling,
    });
    await wellnessService.recordProgress({
      userId: user.id,
      category: categorySlug,
      activityId: 'i-feel-practice',
      activityTitle: 'I-Feel Message Practice',
      durationSeconds: 180,
    });
    setSaved(true);
    onComplete?.();
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2.5">
        <input
          type="text"
          value={feeling}
          onChange={(e) => setFeeling(e.target.value)}
          placeholder="I feel... (e.g., unheard, anxious, sad)"
          className="rounded-2xl bg-white border border-purple-100 px-3.5 py-2.5 text-sm focus:outline-none"
        />
        <input
          type="text"
          value={situation}
          onChange={(e) => setSituation(e.target.value)}
          placeholder="When... (e.g., plans change last minute)"
          className="rounded-2xl bg-white border border-purple-100 px-3.5 py-2.5 text-sm focus:outline-none"
        />
        <input
          type="text"
          value={need}
          onChange={(e) => setNeed(e.target.value)}
          placeholder="What I need... (e.g., a quick heads-up text)"
          className="rounded-2xl bg-white border border-purple-100 px-3.5 py-2.5 text-sm focus:outline-none"
        />
      </div>

      <div className="rounded-2xl bg-[#EFEAF9] p-4 text-sm text-[#3E3563] leading-relaxed">
        "{statement}"
      </div>

      {saved && <p className="text-xs text-emerald-700 font-medium">Saved privately to your journal!</p>}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="flex-1 rounded-full bg-white border border-purple-100 py-2.5 text-xs font-semibold text-[#5E6175] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy Draft'}
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="flex-1 btn-thrive-gradient rounded-full py-2.5 text-xs font-semibold cursor-pointer"
        >
          Save Practice
        </button>
      </div>
    </div>
  );
};

/* ---------------- 11. Bedtime Wind-Down Routine ---------------- */
const WindDownRoutineTool: React.FC<{ categorySlug: CategorySlug; onComplete?: () => void }> = ({
  categorySlug,
  onComplete,
}) => {
  const { user, preferences } = useAuth();
  const routineItems = preferences?.bedtime_routine_items ?? [
    'Dim the lights 30 mins before bed',
    'Put phone on Do Not Disturb',
    '5 minutes of deep breathing',
    "Write down tomorrow's top priority",
  ];
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [saved, setSaved] = useState(false);

  const toggle = (idx: number) => setChecked((p) => ({ ...p, [idx]: !p[idx] }));
  const completedCount = Object.values(checked).filter(Boolean).length;

  const finishRoutine = async () => {
    if (!user) return;
    await wellnessService.recordProgress({
      userId: user.id,
      category: categorySlug,
      activityId: 'sleep-wind-down',
      activityTitle: `Bedtime Wind-Down (${completedCount}/${routineItems.length})`,
      durationSeconds: 600,
    });
    setSaved(true);
    onComplete?.();
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {routineItems.map((item, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => toggle(idx)}
            className="w-full flex items-center gap-3 rounded-2xl bg-white p-3.5 border border-purple-100 text-left cursor-pointer"
          >
            <CheckCircle2 className={`h-5 w-5 shrink-0 ${checked[idx] ? 'text-[#8E7CC3]' : 'text-slate-300'}`} />
            <span className={`text-sm ${checked[idx] ? 'line-through text-[#8D90A3]' : 'text-[#252734]'}`}>
              {item}
            </span>
          </button>
        ))}
      </div>

      {saved && <p className="text-xs text-emerald-700 font-medium">Bedtime routine logged. Sleep well!</p>}

      <button
        type="button"
        onClick={finishRoutine}
        className="btn-thrive-gradient w-full rounded-full py-2.5 text-sm font-semibold cursor-pointer"
      >
        Complete Wind-Down ({completedCount}/{routineItems.length})
      </button>
    </div>
  );
};

/* ---------------- 12. Web Audio Ambient Soundscape ---------------- */
const AmbientAudioTool: React.FC<{
  categorySlug: CategorySlug;
  title: string;
  description: string;
  durationMinutes: number;
  frequencyHz: number;
  onComplete?: () => void;
}> = ({ categorySlug, title, description, durationMinutes, frequencyHz, onComplete }) => {
  const { user } = useAuth();
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.25);
  const [secondsLeft, setSecondsLeft] = useState(durationMinutes * 60);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const stopAudio = () => {
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
      gainRef.current = null;
    }
    setPlaying(false);
  };

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = volume * 0.12;
    }
  }, [volume]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          stopAudio();
          if (user) {
            wellnessService
              .recordProgress({
                userId: user.id,
                category: categorySlug,
                activityId: `${categorySlug}-audio`,
                activityTitle: title,
                durationSeconds: durationMinutes * 60,
              })
              .then(() => onComplete?.())
              .catch(() => {});
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [playing, user, categorySlug, title, durationMinutes, onComplete]);

  const togglePlay = () => {
    if (playing) {
      stopAudio();
      return;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = volume * 0.12;
    masterGain.connect(ctx.destination);

    // Warm harmonic chord pad
    [frequencyHz, frequencyHz * 1.25, frequencyHz * 1.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const subGain = ctx.createGain();
      subGain.gain.value = i === 0 ? 0.6 : 0.2;
      osc.connect(subGain);
      subGain.connect(masterGain);
      osc.start();
    });

    audioCtxRef.current = ctx;
    gainRef.current = masterGain;
    setPlaying(true);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="space-y-5 text-center">
      <div className="rounded-3xl bg-gradient-to-br from-[#EFEAF9] to-[#E7F4EE] p-6 space-y-2">
        <Volume2 className="h-8 w-8 text-[#7B69B5] mx-auto" />
        <h3 className="text-base font-bold text-[#252734]">{title}</h3>
        <p className="text-xs text-[#6E7185]">{description}</p>
        <p className="text-2xl font-mono font-bold text-[#252734] pt-2">
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </p>
      </div>

      <div className="flex items-center gap-3 px-4">
        <Volume2 className="h-4 w-4 text-[#6E7185]" />
        <input
          type="range"
          min={0.05}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="w-full accent-[#8E7CC3]"
        />
      </div>

      <button
        type="button"
        onClick={togglePlay}
        className="btn-thrive-gradient rounded-full px-8 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        {playing ? 'Pause Soundscape' : 'Play Calming Audio'}
      </button>
    </div>
  );
};

/* ---------------- 13. Article Reader ---------------- */
const ArticleReaderTool: React.FC<{
  categorySlug: CategorySlug;
  title: string;
  readTime: string;
  paragraphs: string[];
  takeaways: string[];
  onComplete?: () => void;
}> = ({ categorySlug, title, readTime, paragraphs, takeaways, onComplete }) => {
  const { user } = useAuth();
  const [marked, setMarked] = useState(false);

  const markRead = async () => {
    if (user) {
      await wellnessService
        .recordProgress({
          userId: user.id,
          category: categorySlug,
          activityId: `${categorySlug}-article`,
          activityTitle: title,
          durationSeconds: 240,
        })
        .catch(() => {});
      onComplete?.();
    }
    setMarked(true);
  };

  return (
    <div className="space-y-4">
      <span className="inline-block rounded-full bg-[#E7F2EC] px-3 py-0.5 text-xs font-semibold text-[#4E856D]">
        {readTime}
      </span>
      <div className="space-y-3 text-sm text-[#3B3E52] leading-relaxed">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <div className="rounded-2xl bg-[#F4F1FA] p-4 space-y-2">
        <p className="text-xs font-bold text-[#6F5CA8]">Key Takeaways</p>
        <ul className="space-y-1.5 text-xs text-[#474A5E] list-disc pl-4">
          {takeaways.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={markRead}
        disabled={marked}
        className="btn-thrive-gradient w-full rounded-full py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-70"
      >
        {marked ? 'Completed Reading ✓' : 'Mark as Read'}
      </button>
    </div>
  );
};
