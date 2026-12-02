import React from 'react';
import {
  Brain,
  MessageCircleHeart,
  Users,
  Briefcase,
  Target,
  Sparkles,
  HeartHandshake,
  Flame,
  Moon,
} from 'lucide-react';
import type { CategorySlug } from '../types';

export const CategoryBadgeIcon: React.FC<{ slug: CategorySlug; className?: string }> = ({
  slug,
  className = 'h-6 w-6',
}) => {
  switch (slug) {
    case 'mind-ease':
      return <Brain className={className} />;
    case 'emotion-sharing':
      return <MessageCircleHeart className={className} />;
    case 'loneliness-support':
      return <Users className={className} />;
    case 'career-confusion':
      return <Briefcase className={className} />;
    case 'focus-concentration':
      return <Target className={className} />;
    case 'self-confidence':
      return <Sparkles className={className} />;
    case 'relationship-problems':
      return <HeartHandshake className={className} />;
    case 'anger-management':
      return <Flame className={className} />;
    case 'sleep-relaxation':
      return <Moon className={className} />;
    default:
      return <Sparkles className={className} />;
  }
};

/**
 * Gentle pastel watercolor-style SVG wellness illustrations matching the 12-page PDF.
 */
export const WellnessHeroIllustration: React.FC<{
  variant: CategorySlug | 'daily-calm';
  className?: string;
}> = ({ variant, className = 'w-28 h-24' }) => {
  if (variant === 'sleep-relaxation') {
    return (
      <svg viewBox="0 0 180 110" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="sleepSky" x1="0" y1="0" x2="180" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D7CCF2" />
            <stop offset="100%" stopColor="#B8C4EE" />
          </linearGradient>
        </defs>
        <rect width="180" height="110" rx="18" fill="url(#sleepSky)" fillOpacity="0.45" />
        <circle cx="140" cy="28" r="14" fill="#F8F3FF" />
        <circle cx="146" cy="24" r="12" fill="#D5CEF1" />
        <circle cx="38" cy="25" r="2" fill="#FFF" />
        <circle cx="88" cy="18" r="1.5" fill="#FFF" />
        <circle cx="110" cy="36" r="2" fill="#FFF" />
        {/* Pillow & blanket */}
        <ellipse cx="90" cy="84" rx="64" ry="18" fill="#FFFFFF" fillOpacity="0.88" />
        <path d="M40 82 Q90 54 148 80 L148 96 Q90 102 40 96 Z" fill="#C4B6EA" fillOpacity="0.7" />
        {/* Peaceful resting head */}
        <circle cx="62" cy="70" r="13" fill="#FADCD2" />
        <path d="M50 70 C50 58 66 54 74 64 C66 64 56 68 50 70Z" fill="#463E5B" />
        <path d="M57 72 Q60 74 63 72" stroke="#463E5B" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  // Default serene meditating / journaling pastel illustration
  return (
    <svg viewBox="0 0 150 110" fill="none" className={className} aria-hidden="true">
      <circle cx="76" cy="56" r="42" fill="#EFEAF9" />
      <circle cx="76" cy="56" r="30" fill="#E3F2EC" fillOpacity="0.75" />
      {/* Botanical leaves */}
      <path d="M34 86 C26 70 26 52 34 38" stroke="#8AC5AF" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="27" cy="56" rx="6" ry="3.5" transform="rotate(-25 27 56)" fill="#A6D8C5" />
      <ellipse cx="29" cy="70" rx="6" ry="3.5" transform="rotate(-20 29 70)" fill="#A6D8C5" />
      <path d="M118 86 C126 70 126 52 118 38" stroke="#B6A0E2" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="125" cy="56" rx="6" ry="3.5" transform="rotate(25 125 56)" fill="#C9B8EC" />
      <ellipse cx="123" cy="70" rx="6" ry="3.5" transform="rotate(20 123 70)" fill="#C9B8EC" />
      {/* Meditating figure */}
      <ellipse cx="76" cy="87" rx="26" ry="6" fill="#D5CBEF" fillOpacity="0.55" />
      <circle cx="76" cy="36" r="9.5" fill="#F7D5C8" />
      <path d="M67 34 C67 24 85 24 85 34 C81 30 71 30 67 34Z" fill="#3E3A54" />
      <path
        d="M64 52 C64 46 88 46 88 52 L92 72 L60 72 Z"
        fill={variant === 'anger-management' ? '#95CBAF' : '#B9A4E4'}
      />
      <path d="M56 80 C62 72 90 72 96 80 C88 85 64 85 56 80Z" fill="#8CC9B5" />
      {/* Sparkles */}
      <path d="M52 24 L54 20 L56 24 L60 26 L56 28 L54 32 L52 28 L48 26 Z" fill="#E6C687" />
      <path d="M104 28 L105.5 25 L107 28 L110 29.5 L107 31 L105.5 34 L104 31 L101 29.5 Z" fill="#E6C687" />
    </svg>
  );
};
