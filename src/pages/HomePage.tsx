import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, Bell, ArrowRight, Sparkles, X } from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { useAuth } from '../contexts/AuthContext';
import { WELLNESS_CATEGORIES } from '../data/categories';
import { CategoryBadgeIcon, WellnessHeroIllustration } from '../components/CategoryIllustration';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

const FILTER_TAGS = ['All', 'Calm', 'Emotions', 'Growth', 'Sleep'] as const;
type FilterTag = (typeof FILTER_TAGS)[number];

const CATEGORY_FILTER_MAP: Record<string, FilterTag[]> = {
  'mind-ease': ['Calm', 'Sleep'],
  'emotion-sharing': ['Emotions'],
  'loneliness-support': ['Emotions'],
  'career-confusion': ['Growth'],
  'focus-concentration': ['Growth', 'Calm'],
  'self-confidence': ['Growth'],
  'relationship-problems': ['Emotions'],
  'anger-management': ['Calm', 'Emotions'],
  'sleep-relaxation': ['Sleep', 'Calm'],
};

/**
 * Page 3 – Home Dashboard
 * Matches the reference PDF layout: greeting, avatar, search bar,
 * "Breathe. Reflect. Thrive." banner, and 9 numbered wellness category cards.
 */
export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterTag>('All');
  const [showNotifications, setShowNotifications] = useState(false);

  const displayName =
    profile?.full_name?.trim() ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Friend';

  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WELLNESS_CATEGORIES.filter((cat) => {
      const matchesFilter =
        activeFilter === 'All' || CATEGORY_FILTER_MAP[cat.slug]?.includes(activeFilter);
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        cat.title.toLowerCase().includes(q) ||
        cat.shortDesc.toLowerCase().includes(q) ||
        cat.whatIsHappening.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeFilter]);

  return (
    <AppLayout>
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#6E7185]">Hello, {displayName}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#252734] flex items-center gap-2">
            {getGreeting()}
            <Sparkles className="h-5 w-5 text-[#E5C168]" />
          </h1>
        </div>

        <div className="flex items-center gap-2.5 relative">
          <button
            type="button"
            onClick={() => setShowNotifications((v) => !v)}
            aria-label="Notifications"
            className="relative h-10 w-10 rounded-full glass-card flex items-center justify-center text-[#5A5E73] hover:text-[#252734] cursor-pointer"
          >
            <Bell className="h-4.5 w-4.5" />
            <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#8CC9B5]" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/profile')}
            aria-label="Open profile"
            className="h-11 w-11 rounded-full overflow-hidden border-2 border-white shadow-md bg-gradient-to-br from-[#C8B8EE] to-[#98D4C0] flex items-center justify-center text-white font-semibold text-sm cursor-pointer"
          >
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={displayName} className="h-full w-full object-cover" />
            ) : (
              initials
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-14 z-30 w-72 rounded-2xl glass-card p-4 shadow-xl">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold text-[#252734]">Daily Reminders</p>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-[#6E7185] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-2 text-xs text-[#5E6275]">
                <div className="rounded-xl bg-[#F4F1FA] p-2.5">
                  Take 5 slow breaths today — your Mind Ease session is ready.
                </div>
                <div className="rounded-xl bg-[#EDF7F2] p-2.5">
                  Thrive AI is here anytime you want to talk or reflect.
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Search Bar */}
      <div className="mt-4">
        <div className="glass-card rounded-2xl px-3.5 py-2 flex items-center gap-2.5">
          <Search className="h-4.5 w-4.5 text-[#8D90A3] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for calm, clarity, support..."
            className="w-full bg-transparent text-sm text-[#252734] placeholder:text-[#989BAE] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="text-[#8D90A3] hover:text-[#252734] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-label="Toggle category filters"
            className={`h-8 w-8 rounded-xl flex items-center justify-center transition cursor-pointer ${
              showFilters || activeFilter !== 'All'
                ? 'bg-[#B59CE2] text-white'
                : 'bg-[#F0ECF8] text-[#7A69B2]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        {showFilters && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {FILTER_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveFilter(tag)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                  activeFilter === tag
                    ? 'bg-[#8E7CC3] text-white shadow-sm'
                    : 'bg-white/80 text-[#5E6175] hover:bg-white'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Welcome Banner: "Breathe. Reflect. Thrive." */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        onClick={() => navigate('/category/mind-ease')}
        className="mt-4 glass-card rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:shadow-lg transition"
      >
        <div className="min-w-0">
          <span className="inline-block rounded-full bg-[#DCEFE6] px-3 py-0.5 text-[11px] font-semibold text-[#4B856E]">
            Daily Calm
          </span>
          <h2 className="mt-2 text-lg sm:text-xl font-bold text-[#252734] leading-snug">
            Breathe. Reflect.{' '}
            <span className="font-serif-italic text-[#67A68F] font-semibold">Thrive.</span>
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#6E7185]">Take 5 minutes for yourself today</p>
        </div>
        <WellnessHeroIllustration variant="daily-calm" className="w-28 h-22 sm:w-36 sm:h-28 shrink-0" />
      </motion.section>

      {/* Nine Wellness Category Cards (01 - 09) */}
      <section className="mt-5" aria-label="Wellness categories">
        {filteredCategories.length === 0 ? (
          <div className="glass-card rounded-3xl p-8 text-center">
            <p className="text-sm font-semibold text-[#252734]">No matching wellness areas found</p>
            <p className="mt-1 text-xs text-[#6E7185]">Try another keyword or clear your filter.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveFilter('All');
              }}
              className="mt-3 rounded-full bg-[#EFEAF9] px-4 py-1.5 text-xs font-semibold text-[#6F5CA8] cursor-pointer"
            >
              Reset Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredCategories.map((cat, idx) => (
              <motion.button
                key={cat.slug}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.35 }}
                whileHover={{ y: -2 }}
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="glass-card relative rounded-3xl p-4 text-left flex items-start gap-3.5 transition hover:shadow-lg cursor-pointer group"
              >
                <span className="absolute top-3.5 right-4 text-[11px] font-semibold text-[#B3B6C6]">
                  {cat.number}
                </span>

                <div
                  className={`h-13 w-13 shrink-0 rounded-2xl ${cat.iconBg} ${cat.iconColor} flex items-center justify-center shadow-inner`}
                >
                  <CategoryBadgeIcon slug={cat.slug} className="h-6 w-6" />
                </div>

                <div className="min-w-0 flex-1 pr-4">
                  <h3 className="text-sm sm:text-[15px] font-bold text-[#252734] leading-snug">
                    {cat.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#6E7185] leading-relaxed">{cat.shortDesc}</p>
                </div>

                <span className="self-end h-7 w-7 rounded-full bg-[#F5F3FA] group-hover:bg-[#E7E0F8] text-[#7D6BB3] flex items-center justify-center shrink-0 transition">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </motion.button>
            ))}
          </div>
        )}
      </section>
    </AppLayout>
  );
};
