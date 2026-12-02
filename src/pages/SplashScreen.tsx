import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';
import { ThriveLogo } from '../components/ThriveLogo';
import { useAuth } from '../contexts/AuthContext';

/**
 * Page 1 – Brand / Splash Screen
 * Circular lotus meditation logo, lavender-to-mint gradient, animated transition.
 */
export const SplashScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      navigate(user ? '/home' : '/auth', { replace: true });
    }, 2400);
    return () => clearTimeout(timer);
  }, [loading, user, navigate]);

  return (
    <div className="relative min-h-dvh w-full overflow-hidden flex flex-col items-center justify-center px-6 bg-gradient-to-br from-[#232642] via-[#2C2F54] to-[#1D2D3B] text-white">
      {/* Ambient lavender & mint glow orbs */}
      <motion.div
        animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#B59CE2]/30 blur-3xl"
      />
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#89C9B8]/30 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.86, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        <div className="relative">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            className="pointer-events-none absolute -inset-4 rounded-full bg-gradient-to-tr from-[#B89FE8]/35 via-transparent to-[#8ED1BD]/35 blur-md"
          />
          <ThriveLogo size={184} className="relative drop-shadow-2xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.7 }}
          className="mt-8 space-y-2"
        >
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium tracking-widest uppercase text-purple-100 backdrop-blur-md border border-white/15">
            <Sparkles className="h-3.5 w-3.5 text-[#9EE2CE]" />
            Personal AI Wellness Companion
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-[0.18em] text-white">
            THRIVE SPACE
          </h1>
          <p className="text-sm sm:text-base text-purple-100/80">
            Breathe. Reflect. <span className="font-serif-italic text-[#9EE2CE]">Thrive.</span>
          </p>
        </motion.div>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.5 }}
          onClick={() => navigate(user ? '/home' : '/auth', { replace: true })}
          className="mt-10 inline-flex items-center gap-2 rounded-full bg-white/12 hover:bg-white/20 px-6 py-2.5 text-sm font-medium text-white border border-white/20 backdrop-blur-md transition cursor-pointer"
        >
          Continue
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </motion.div>
    </div>
  );
};
