import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  Sun,
  Wind,
  CloudRain,
  Waves,
  Trees,
  Moon,
  Mic,
  MicOff,
  CheckCircle2,
} from 'lucide-react';
import { NatureAudioEngine, type NatureSoundType } from '../services/natureAudioEngine';
import { useAuth } from '../contexts/AuthContext';
import { wellnessService } from '../services/wellnessService';
import type { CategorySlug } from '../types';

export interface RelaxationSession {
  id: string;
  title: string;
  subtitle: string;
  defaultSound: NatureSoundType;
  gradient: string;
  accentColor: string;
  icon: React.FC<{ className?: string }>;
  introCue: string;
}

export const RELAXATION_SESSIONS: RelaxationSession[] = [
  {
    id: 'morning-calm',
    title: 'Morning Calm',
    subtitle: 'Soft birds & fresh forest ambience',
    defaultSound: 'morning-forest',
    gradient: 'from-[#E4F3EC] via-[#F2F7F4] to-[#E8ECF9]',
    accentColor: '#5DA68B',
    icon: Sun,
    introCue: 'Welcome to Morning Calm. Let your shoulders drop and breathe gently.',
  },
  {
    id: 'deep-relaxation',
    title: 'Deep Relaxation',
    subtitle: 'Soft wind & gentle breathing guidance',
    defaultSound: 'wind',
    gradient: 'from-[#ECE7FA] via-[#F5F2FC] to-[#E5F2EE]',
    accentColor: '#8B77C7',
    icon: Wind,
    introCue: 'Settle into stillness. Follow the rhythm of your breath.',
  },
  {
    id: 'rain-therapy',
    title: 'Rain Therapy',
    subtitle: 'Natural rainfall & slow breathing',
    defaultSound: 'rain',
    gradient: 'from-[#E3EAF5] via-[#EFF2FA] to-[#E8E6F6]',
    accentColor: '#6D85B8',
    icon: CloudRain,
    introCue: 'Listen to the soft rain. Let every drop wash away tension.',
  },
  {
    id: 'ocean-peace',
    title: 'Ocean Peace',
    subtitle: 'Gentle waves & meditation guidance',
    defaultSound: 'ocean',
    gradient: 'from-[#DFF1F2] via-[#EFF8F8] to-[#EAE8FA]',
    accentColor: '#559BA3',
    icon: Waves,
    introCue: 'Feel the calm rhythm of the ocean waves rolling in and out.',
  },
  {
    id: 'forest-meditation',
    title: 'Forest Meditation',
    subtitle: 'Birds & peaceful flowing water',
    defaultSound: 'river-forest',
    gradient: 'from-[#DFF0E6] via-[#F0F8F3] to-[#E5EEF4]',
    accentColor: '#4F9471',
    icon: Trees,
    introCue: 'Imagine sitting beside a quiet forest stream.',
  },
  {
    id: 'sleep-unwind',
    title: 'Sleep & Unwind',
    subtitle: 'Night ambience & gentle voice guidance',
    defaultSound: 'night',
    gradient: 'from-[#1F223D] via-[#2B2E52] to-[#1D2D3F]',
    accentColor: '#B59CE2',
    icon: Moon,
    introCue: 'The day is complete. Let your mind and body drift into rest.',
  },
];

const NATURE_SOUND_OPTIONS: Array<{ id: NatureSoundType; label: string }> = [
  { id: 'morning-forest', label: 'Birds & Forest' },
  { id: 'wind', label: 'Forest Wind' },
  { id: 'rain', label: 'Rain & Thunder' },
  { id: 'river-forest', label: 'Flowing River' },
  { id: 'ocean', label: 'Ocean Waves' },
  { id: 'night', label: 'Night Nature' },
];

const DURATIONS = [5, 10, 15, 20] as const;

// 4s Inhale • 2s Hold • 6s Exhale = 12s cycle
const INHALE_SEC = 4;
const HOLD_SEC = 2;
const EXHALE_SEC = 6;
const CYCLE_SEC = INHALE_SEC + HOLD_SEC + EXHALE_SEC;

const INHALE_CUES = [
  'Take a slow, deep breath in.',
  'Breathe in gently.',
  'Inhale calm and stillness.',
];
const HOLD_CUES = ['Hold gently.', 'Pause softly.'];
const EXHALE_CUES = [
  'Now slowly breathe out.',
  'Relax your shoulders as you exhale.',
  'Let your mind become peaceful.',
  'Breathe out any tension.',
];

interface GuidedAudioExperienceProps {
  categorySlug: CategorySlug;
  initialTitle?: string;
  initialDurationMinutes?: number;
  onClose: () => void;
  onComplete?: () => void;
}

export const GuidedAudioExperience: React.FC<GuidedAudioExperienceProps> = ({
  categorySlug,
  initialDurationMinutes = 10,
  onClose,
  onComplete,
}) => {
  const { user } = useAuth();

  const defaultSession = useMemo(() => {
    if (categorySlug === 'sleep-relaxation') return RELAXATION_SESSIONS[5];
    if (categorySlug === 'mind-ease') return RELAXATION_SESSIONS[1];
    if (categorySlug === 'anger-management') return RELAXATION_SESSIONS[2];
    if (categorySlug === 'focus-concentration') return RELAXATION_SESSIONS[4];
    if (categorySlug === 'loneliness-support') return RELAXATION_SESSIONS[3];
    return RELAXATION_SESSIONS[0];
  }, [categorySlug]);

  const nearestDuration = DURATIONS.includes(initialDurationMinutes as 5 | 10 | 15 | 20)
    ? initialDurationMinutes
    : 10;

  const [selectedSession, setSelectedSession] = useState<RelaxationSession>(defaultSession);
  const [selectedSound, setSelectedSound] = useState<NatureSoundType>(defaultSession.defaultSound);
  const [durationMinutes, setDurationMinutes] = useState<number>(nearestDuration);
  const [secondsLeft, setSecondsLeft] = useState<number>(nearestDuration * 60);
  const [cycleElapsed, setCycleElapsed] = useState<number>(0);

  const [playing, setPlaying] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [volume, setVolume] = useState(0.65);
  const [muted, setMuted] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceCueText, setVoiceCueText] = useState('Tap Play to begin your guided relaxation');

  const audioEngineRef = useRef<NatureAudioEngine | null>(null);
  const cueIndexRef = useRef({ inhale: 0, hold: 0, exhale: 0 });
  const lastPhaseRef = useRef<string>('');

  const isDarkTheme = selectedSession.id === 'sleep-unwind';
  const totalSeconds = durationMinutes * 60;
  const progressPct = Math.min(100, Math.round(((totalSeconds - secondsLeft) / Math.max(1, totalSeconds)) * 100));

  // Breathing phase calculation (4-2-6)
  const pos = cycleElapsed % CYCLE_SEC;
  const breathPhase: 'Inhale' | 'Hold' | 'Exhale' =
    pos < INHALE_SEC ? 'Inhale' : pos < INHALE_SEC + HOLD_SEC ? 'Hold' : 'Exhale';

  const phaseLabel =
    breathPhase === 'Inhale' ? 'Breathe In' : breathPhase === 'Hold' ? 'Hold' : 'Breathe Out';

  const phaseRemaining =
    breathPhase === 'Inhale'
      ? INHALE_SEC - pos
      : breathPhase === 'Hold'
      ? INHALE_SEC + HOLD_SEC - pos
      : CYCLE_SEC - pos;

  const speakCue = (text: string) => {
    setVoiceCueText(text);
    if (!voiceEnabled || muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.startsWith('en') && /natural|samantha|karen|daniel|google/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (preferred) utterance.voice = preferred;
      utterance.rate = 0.84;
      utterance.pitch = 0.96;
      utterance.volume = Math.min(1, volume * 0.9);
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore speech synthesis errors on unsupported environments
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      audioEngineRef.current?.stopImmediate();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Sync volume & mute
  useEffect(() => {
    audioEngineRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    audioEngineRef.current?.setMuted(muted);
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [muted]);

  // Breathing & session countdown timer
  useEffect(() => {
    if (!playing) return;

    const interval = window.setInterval(() => {
      setCycleElapsed((c) => c + 1);
      setSecondsLeft((s) => {
        if (s <= 1) {
          audioEngineRef.current?.fadeOutAndStop();
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
          setPlaying(false);
          setCompleted(true);
          setVoiceCueText('Session complete. Carry this calm with you.');
          if (user) {
            wellnessService
              .recordProgress({
                userId: user.id,
                category: categorySlug,
                activityId: `guided-audio-${selectedSession.id}`,
                activityTitle: `Guided Audio: ${selectedSession.title}`,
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

    return () => clearInterval(interval);
  }, [playing, user, categorySlug, selectedSession, durationMinutes, onComplete]);

  // Synchronized voice guidance at each breathing phase transition
  useEffect(() => {
    if (!playing) {
      lastPhaseRef.current = '';
      return;
    }
    if (lastPhaseRef.current === breathPhase) return;
    lastPhaseRef.current = breathPhase;

    if (breathPhase === 'Inhale') {
      const idx = cueIndexRef.current.inhale % INHALE_CUES.length;
      cueIndexRef.current.inhale++;
      speakCue(INHALE_CUES[idx]);
    } else if (breathPhase === 'Hold') {
      const idx = cueIndexRef.current.hold % HOLD_CUES.length;
      cueIndexRef.current.hold++;
      speakCue(HOLD_CUES[idx]);
    } else {
      const idx = cueIndexRef.current.exhale % EXHALE_CUES.length;
      cueIndexRef.current.exhale++;
      speakCue(EXHALE_CUES[idx]);
    }
  }, [playing, breathPhase]);

  const handleTogglePlay = async () => {
    if (playing) {
      audioEngineRef.current?.fadeOutAndStop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setPlaying(false);
      setVoiceCueText('Paused. Tap Play whenever you are ready.');
      return;
    }

    setCompleted(false);
    if (secondsLeft === 0) {
      setSecondsLeft(durationMinutes * 60);
    }

    if (!audioEngineRef.current) {
      audioEngineRef.current = new NatureAudioEngine();
    }
    audioEngineRef.current.setVolume(volume);
    audioEngineRef.current.setMuted(muted);
    await audioEngineRef.current.start(selectedSound);

    setCycleElapsed(0);
    lastPhaseRef.current = '';
    setPlaying(true);
    speakCue(selectedSession.introCue);
  };

  const handleSessionChange = async (session: RelaxationSession) => {
    setSelectedSession(session);
    setSelectedSound(session.defaultSound);
    if (playing) {
      await audioEngineRef.current?.start(session.defaultSound);
      speakCue(session.introCue);
    }
  };

  const handleSoundChange = async (sound: NatureSoundType) => {
    setSelectedSound(sound);
    if (playing) {
      await audioEngineRef.current?.start(sound);
    }
  };

  const handleDurationChange = (mins: number) => {
    setDurationMinutes(mins);
    setSecondsLeft(mins * 60);
    setCompleted(false);
  };

  const handleExit = () => {
    audioEngineRef.current?.fadeOutAndStop();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    onClose();
  };

  const minsLeft = Math.floor(secondsLeft / 60);
  const secsLeft = secondsLeft % 60;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`fixed inset-0 z-50 flex flex-col bg-gradient-to-br ${selectedSession.gradient} ${
        isDarkTheme ? 'text-white' : 'text-[#252734]'
      } overflow-y-auto`}
    >
      {/* Subtle floating nature particles */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {[...Array(10)].map((_, idx) => (
          <motion.span
            key={idx}
            animate={{
              y: [0, -35, 0],
              x: [0, idx % 2 === 0 ? 15 : -15, 0],
              opacity: [0.25, 0.6, 0.25],
            }}
            transition={{
              duration: 6 + idx * 0.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute h-2 w-2 rounded-full"
            style={{
              backgroundColor: selectedSession.accentColor,
              left: `${10 + idx * 8.5}%`,
              top: `${15 + ((idx * 17) % 70)}%`,
            }}
          />
        ))}
      </div>

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between px-4 sm:px-8 py-4">
        <div className="flex items-center gap-2.5">
          <div
            className="h-9 w-9 rounded-2xl flex items-center justify-center text-white shadow-sm"
            style={{ backgroundColor: selectedSession.accentColor }}
          >
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-sm sm:text-base font-bold leading-tight">{selectedSession.title}</p>
            <p className={`text-[11px] ${isDarkTheme ? 'text-purple-200/80' : 'text-[#6E7185]'}`}>
              Guided Nature Relaxation • 4-2-6 Breathing
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExit}
          aria-label="Exit guided audio"
          className={`h-10 w-10 rounded-full flex items-center justify-center backdrop-blur-md border transition cursor-pointer ${
            isDarkTheme
              ? 'bg-white/10 border-white/20 text-white hover:bg-white/20'
              : 'bg-white/75 border-white text-[#3D4053] hover:bg-white'
          }`}
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-between max-w-3xl w-full mx-auto px-4 sm:px-6 pb-6 pt-2 gap-5">
        {/* Session Selector Pills */}
        <div className="w-full flex gap-2 overflow-x-auto pb-1">
          {RELAXATION_SESSIONS.map((session) => {
            const Icon = session.icon;
            const active = selectedSession.id === session.id;
            return (
              <button
                key={session.id}
                type="button"
                onClick={() => handleSessionChange(session)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition cursor-pointer border ${
                  active
                    ? 'text-white border-transparent shadow-md'
                    : isDarkTheme
                    ? 'bg-white/10 border-white/15 text-purple-100 hover:bg-white/15'
                    : 'bg-white/75 border-white text-[#474A5E] hover:bg-white'
                }`}
                style={active ? { backgroundColor: session.accentColor } : undefined}
              >
                <Icon className="h-3.5 w-3.5" />
                {session.title}
              </button>
            );
          })}
        </div>

        {/* Animated Breathing Circle */}
        <div className="flex flex-col items-center justify-center py-4 text-center">
          <div className="relative flex items-center justify-center h-64 w-64 sm:h-72 sm:w-72">
            {/* Outer soft halo */}
            <motion.div
              animate={{
                scale: !playing ? 1 : breathPhase === 'Inhale' ? 1.32 : breathPhase === 'Hold' ? 1.32 : 0.88,
                opacity: !playing ? 0.35 : breathPhase === 'Hold' ? 0.6 : 0.45,
              }}
              transition={{
                duration: !playing ? 0.6 : breathPhase === 'Inhale' ? INHALE_SEC : breathPhase === 'Hold' ? 0.4 : EXHALE_SEC,
                ease: 'easeInOut',
              }}
              className="absolute h-48 w-48 sm:h-52 sm:w-52 rounded-full blur-md"
              style={{ backgroundColor: selectedSession.accentColor }}
            />

            {/* Main Breathing Circle */}
            <motion.div
              animate={{
                scale: !playing ? 1 : breathPhase === 'Inhale' ? 1.24 : breathPhase === 'Hold' ? 1.24 : 0.86,
              }}
              transition={{
                duration: !playing ? 0.6 : breathPhase === 'Inhale' ? INHALE_SEC : breathPhase === 'Hold' ? 0.2 : EXHALE_SEC,
                ease: 'easeInOut',
              }}
              className="relative h-44 w-44 sm:h-48 sm:w-48 rounded-full flex flex-col items-center justify-center text-white shadow-2xl border-2 border-white/50"
              style={{
                background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.35), ${selectedSession.accentColor})`,
              }}
            >
              {completed ? (
                <>
                  <CheckCircle2 className="h-9 w-9 mb-1" />
                  <span className="text-sm font-bold">Complete</span>
                </>
              ) : (
                <>
                  <span className="text-lg sm:text-xl font-bold tracking-wide">
                    {playing ? phaseLabel : 'Ready'}
                  </span>
                  {playing && <span className="mt-1 text-2xl font-mono font-semibold">{phaseRemaining}s</span>}
                </>
              )}
            </motion.div>
          </div>

          {/* Voice Guidance Caption */}
          <p
            className={`mt-2 max-w-md text-sm sm:text-base font-medium leading-relaxed ${
              isDarkTheme ? 'text-purple-100' : 'text-[#3D4053]'
            }`}
          >
            "{voiceCueText}"
          </p>
        </div>

        {/* Bottom Player & Controls Card */}
        <div
          className={`w-full rounded-3xl p-4 sm:p-5 backdrop-blur-xl border space-y-4 ${
            isDarkTheme ? 'bg-white/10 border-white/15' : 'bg-white/80 border-white shadow-lg'
          }`}
        >
          {/* Progress Bar + Time */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{selectedSession.subtitle}</span>
              <span className="font-mono">
                {String(minsLeft).padStart(2, '0')}:{String(secsLeft).padStart(2, '0')}
              </span>
            </div>
            <div className={`h-2 w-full rounded-full overflow-hidden ${isDarkTheme ? 'bg-white/15' : 'bg-purple-100'}`}>
              <div
                className="h-full transition-all duration-500 rounded-full"
                style={{ width: `${progressPct}%`, backgroundColor: selectedSession.accentColor }}
              />
            </div>
          </div>

          {/* Primary Play/Pause + Volume + Voice Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="rounded-full px-7 py-3 text-sm font-semibold text-white shadow-md flex items-center gap-2 cursor-pointer transition hover:brightness-105"
              style={{ backgroundColor: selectedSession.accentColor }}
            >
              {playing ? <Pause className="h-4.5 w-4.5" /> : <Play className="h-4.5 w-4.5" />}
              {playing ? 'Pause Session' : completed ? 'Restart Session' : 'Start Session'}
            </button>

            <div className="flex items-center gap-2.5 flex-1 min-w-[160px] max-w-xs">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="p-2 rounded-full hover:bg-black/5 cursor-pointer"
              >
                {muted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
              </button>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="Volume"
                className="w-full accent-[#8E7CC3]"
              />
            </div>

            <button
              type="button"
              onClick={() => setVoiceEnabled((v) => !v)}
              className={`rounded-full px-3.5 py-2 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                voiceEnabled
                  ? isDarkTheme
                    ? 'bg-white/20 border-white/30 text-white'
                    : 'bg-[#EFEAF9] border-purple-200 text-[#5E4C9A]'
                  : isDarkTheme
                  ? 'bg-white/5 border-white/15 text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              {voiceEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
              Voice {voiceEnabled ? 'On' : 'Off'}
            </button>
          </div>

          {/* Duration & Background Nature Sound Selectors */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-black/5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold opacity-75 mr-1">Duration:</span>
              {DURATIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleDurationChange(m)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition ${
                    durationMinutes === m
                      ? 'text-white'
                      : isDarkTheme
                      ? 'bg-white/10 text-purple-100'
                      : 'bg-purple-50 text-[#5E6175]'
                  }`}
                  style={durationMinutes === m ? { backgroundColor: selectedSession.accentColor } : undefined}
                >
                  {m}m
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-semibold opacity-75 shrink-0 mr-1">Nature:</span>
              {NATURE_SOUND_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSoundChange(opt.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition ${
                    selectedSound === opt.id
                      ? 'text-white'
                      : isDarkTheme
                      ? 'bg-white/10 text-purple-100'
                      : 'bg-emerald-50 text-[#476B5B]'
                  }`}
                  style={selectedSound === opt.id ? { backgroundColor: selectedSession.accentColor } : undefined}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
