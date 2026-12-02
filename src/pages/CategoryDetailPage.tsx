import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  Heart,
  Share2,
  Bookmark,
  MoreHorizontal,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  Headphones,
  BookOpen,
  Timer,
  Sparkles,
  Play,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { getCategoryBySlug } from '../data/categories';
import { CategoryBadgeIcon, WellnessHeroIllustration } from '../components/CategoryIllustration';
import { WellnessToolsModal } from '../components/WellnessToolsModal';
import { useAuth } from '../contexts/AuthContext';
import { wellnessService } from '../services/wellnessService';
import type { ActivityToolType, CategoryResource } from '../types';

/**
 * Pages 4–12 – Wellness Category Detail Pages
 * Dynamically renders each of the 9 categories matching the 12-page PDF layouts.
 */
export const CategoryDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const category = getCategoryBySlug(slug);

  const [isSaved, setIsSaved] = useState(false);
  const [checkedSolutions, setCheckedSolutions] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    open: boolean;
    toolType: ActivityToolType;
    title: string;
    resource?: CategoryResource;
  }>({
    open: false,
    toolType: 'breathing',
    title: '',
  });

  useEffect(() => {
    if (!user || !category) return;
    wellnessService
      .listSavedActivities(user.id)
      .then((list) => {
        setIsSaved(list.some((item) => item.activity_id === `category-${category.slug}`));
      })
      .catch(() => {});
  }, [user, category]);

  if (!category) {
    return (
      <AppLayout>
        <div className="glass-card rounded-3xl p-8 text-center mt-8">
          <p className="text-base font-bold text-[#252734]">Category not found</p>
          <button
            type="button"
            onClick={() => navigate('/home')}
            className="btn-thrive-gradient mt-4 rounded-full px-6 py-2.5 text-sm font-semibold cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </AppLayout>
    );
  }

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const handleRightHeaderAction = async () => {
    if (category.rightHeaderAction === 'share') {
      const url = window.location.href;
      if (navigator.share) {
        navigator.share({ title: `THRIVE SPACE – ${category.title}`, url }).catch(() => {});
      } else {
        await navigator.clipboard.writeText(url);
        showToast('Link copied to clipboard');
      }
      return;
    }

    if (!user) {
      showToast('Sign in to save activities');
      return;
    }

    try {
      const res = await wellnessService.toggleSavedActivity({
        userId: user.id,
        activityId: `category-${category.slug}`,
        category: category.slug,
        title: category.title,
        activityType: 'category',
      });
      setIsSaved(res.saved);
      showToast(res.saved ? 'Saved to your favorites' : 'Removed from favorites');
    } catch {
      showToast('Could not update saved state');
    }
  };

  const openTool = (toolType: ActivityToolType, title: string, resource?: CategoryResource) => {
    setModalState({ open: true, toolType, title, resource });
  };

  return (
    <AppLayout>
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#252734] text-white px-4 py-2 text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      {/* Top Header */}
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/home')}
          aria-label="Go back"
          className="h-10 w-10 rounded-full glass-card flex items-center justify-center text-[#3D4053] hover:text-[#252734] cursor-pointer shrink-0"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`h-11 w-11 rounded-2xl ${category.iconBg} ${category.iconColor} flex items-center justify-center shrink-0 shadow-sm`}
          >
            <CategoryBadgeIcon slug={category.slug} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold text-[#252734] truncate">{category.title}</h1>
            <p className="text-xs sm:text-sm text-[#6E7185] truncate">{category.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRightHeaderAction}
          aria-label="Category action"
          className="h-10 w-10 rounded-full glass-card flex items-center justify-center text-[#5A5E73] hover:text-[#252734] cursor-pointer shrink-0"
        >
          {category.rightHeaderAction === 'heart' && (
            <Heart className={`h-4.5 w-4.5 ${isSaved ? 'fill-rose-400 text-rose-400' : ''}`} />
          )}
          {category.rightHeaderAction === 'bookmark' && (
            <Bookmark className={`h-4.5 w-4.5 ${isSaved ? 'fill-[#8E7CC3] text-[#8E7CC3]' : ''}`} />
          )}
          {category.rightHeaderAction === 'share' && <Share2 className="h-4.5 w-4.5" />}
          {category.rightHeaderAction === 'more' && <MoreHorizontal className="h-4.5 w-4.5" />}
        </button>
      </header>

      {/* Optional Hero Banner (Mind Ease, Career Confusion, Focus, Sleep) */}
      {category.heroTitle && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 glass-card rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-4"
        >
          <div>
            {category.heroBadge && (
              <span className="inline-block rounded-full bg-[#DCEFE6] px-3 py-0.5 text-[11px] font-semibold text-[#4B856E]">
                {category.heroBadge}
              </span>
            )}
            <h2 className="mt-2 text-lg sm:text-xl font-bold text-[#252734]">
              {category.heroTitle}{' '}
              <span className="font-serif-italic text-[#67A68F]">{category.heroHighlight}</span>
            </h2>
            {category.heroSubtitle && (
              <p className="mt-1 text-xs sm:text-sm text-[#6E7185]">{category.heroSubtitle}</p>
            )}
          </div>
          <WellnessHeroIllustration variant={category.slug} className="w-28 h-22 sm:w-36 sm:h-28 shrink-0" />
        </motion.section>
      )}

      {/* What is happening? */}
      <section className="mt-5">
        <div className="flex items-center gap-2 mb-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#A5D6BF]" />
          <h2 className="text-sm sm:text-base font-bold text-[#252734]">What is happening?</h2>
        </div>

        <div className="glass-card rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-1 self-stretch rounded-full bg-[#9FD2BC] shrink-0" />
            <p className="text-xs sm:text-sm text-[#4D5166] leading-relaxed">{category.whatIsHappening}</p>
          </div>
          {!category.heroTitle && (
            <WellnessHeroIllustration variant={category.slug} className="hidden sm:block w-28 h-22 shrink-0" />
          )}
        </div>
      </section>

      {/* Helpful Solutions */}
      <section className="mt-5">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#E4C588]" />
            <h2 className="text-sm sm:text-base font-bold text-[#252734]">Helpful Solutions</h2>
          </div>
        </div>

        {category.solutionsLayout === 'list' ? (
          <div className="space-y-2.5">
            {category.solutions.map((sol) => {
              const checked = Boolean(checkedSolutions[sol.id]);
              return (
                <button
                  key={sol.id}
                  type="button"
                  onClick={() => setCheckedSolutions((p) => ({ ...p, [sol.id]: !p[sol.id] }))}
                  className="w-full glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left hover:shadow-md transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-10 w-10 rounded-xl ${sol.accentBg} flex items-center justify-center text-[#5E6175] shrink-0`}
                    >
                      <Sparkles className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#252734]">{sol.title}</p>
                      <p className="text-xs text-[#6E7185]">{sol.description}</p>
                    </div>
                  </div>
                  <CheckCircle2
                    className={`h-5 w-5 shrink-0 transition ${checked ? 'text-[#64A88E]' : 'text-slate-300'}`}
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className={`grid gap-3 ${
              category.solutionsLayout === 'grid-2' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {category.solutions.map((sol) => (
              <div key={sol.id} className="glass-card rounded-2xl p-4 space-y-2">
                <div
                  className={`h-10 w-10 rounded-xl ${sol.accentBg} flex items-center justify-center text-[#5E6175]`}
                >
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-[#252734]">{sol.title}</h3>
                <p className="text-[11px] sm:text-xs text-[#6E7185] leading-relaxed">{sol.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Try This Today */}
      <section className="mt-5">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B59CE2]" />
            <h2 className="text-sm sm:text-base font-bold text-[#252734]">Try This Today</h2>
          </div>
          <span className="text-xs text-[#8D90A3]">3 activities</span>
        </div>

        {category.tryLayout === 'cards-3' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {category.tryThisToday.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => openTool(act.toolType, act.title)}
                className={`rounded-3xl bg-gradient-to-br ${act.accentBg} border border-white p-4 text-left shadow-sm hover:shadow-md transition flex flex-col justify-between min-h-[132px] cursor-pointer group`}
              >
                <div className="flex items-center justify-between">
                  {act.durationLabel && (
                    <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold text-[#5E6175]">
                      {act.durationLabel}
                    </span>
                  )}
                  <span className="h-7 w-7 rounded-full bg-white/90 text-[#6F5CA8] flex items-center justify-center group-hover:scale-105 transition">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-sm font-bold text-[#252734]">{act.title}</p>
                  <p className="mt-0.5 text-xs text-[#6E7185]">{act.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {category.tryThisToday.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => openTool(act.toolType, act.title)}
                className="w-full glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left hover:shadow-md transition cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-11 w-11 rounded-2xl bg-gradient-to-br ${act.accentBg} flex items-center justify-center text-[#6F5CA8] shrink-0`}
                  >
                    <Play className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-[#252734] truncate">{act.title}</p>
                      {act.durationLabel && (
                        <span className="rounded-full bg-[#EFEAF9] px-2 py-0.5 text-[10px] font-semibold text-[#6F5CA8] shrink-0">
                          {act.durationLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6E7185] truncate">{act.subtitle}</p>
                  </div>
                </div>
                <span className="h-8 w-8 rounded-full bg-[#F5F3FA] group-hover:bg-[#E7E0F8] text-[#7D6BB3] flex items-center justify-center shrink-0">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Resources */}
      <section className="mt-5">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#8E7CC3]" />
            <h2 className="text-sm sm:text-base font-bold text-[#252734]">Resources</h2>
          </div>
        </div>

        {category.resourcesLayout === 'cards-3' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {category.resources.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={() => openTool(res.toolType, res.title, res)}
                className="glass-card rounded-2xl p-4 text-left hover:shadow-md transition flex flex-col justify-between cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div className="h-9 w-9 rounded-xl bg-[#EFEAF9] text-[#7B69B5] flex items-center justify-center">
                    {res.toolType === 'audio' ? (
                      <Headphones className="h-4.5 w-4.5" />
                    ) : res.toolType === 'article' ? (
                      <BookOpen className="h-4.5 w-4.5" />
                    ) : (
                      <Timer className="h-4.5 w-4.5" />
                    )}
                  </div>
                  {res.badge && (
                    <span className="rounded-full bg-[#E8F3EC] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B856E]">
                      {res.badge}
                    </span>
                  )}
                </div>
                <div className="mt-3">
                  <p className="text-sm font-bold text-[#252734]">{res.title}</p>
                  <p className="mt-0.5 text-xs text-[#6E7185]">{res.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {category.resources.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={() => openTool(res.toolType, res.title, res)}
                className="w-full glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left hover:shadow-md transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-[#EFEAF9] text-[#7B69B5] flex items-center justify-center shrink-0">
                    {res.toolType === 'audio' ? (
                      <Headphones className="h-4.5 w-4.5" />
                    ) : res.toolType === 'article' ? (
                      <BookOpen className="h-4.5 w-4.5" />
                    ) : (
                      <Timer className="h-4.5 w-4.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#252734]">{res.title}</p>
                    <p className="text-xs text-[#6E7185] truncate">{res.subtitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {res.badge && (
                    <span className="rounded-full bg-[#E8F3EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#4B856E]">
                      {res.badge}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-[#8D90A3]" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Main Bottom CTA Pill Button */}
      <div className="mt-6 pb-4">
        <button
          type="button"
          onClick={() => openTool(category.defaultTool, category.ctaLabel)}
          className={`w-full rounded-full bg-gradient-to-r ${category.ctaGradient} text-white font-semibold py-3.5 px-6 shadow-lg hover:brightness-105 transition flex items-center justify-center gap-2 cursor-pointer`}
        >
          <Sparkles className="h-4 w-4" />
          {category.ctaLabel}
        </button>
      </div>

      <WellnessToolsModal
        isOpen={modalState.open}
        onClose={() => setModalState((s) => ({ ...s, open: false }))}
        toolType={modalState.toolType}
        categorySlug={category.slug}
        title={modalState.title}
        resource={modalState.resource}
        onActivityCompleted={() => showToast('Progress saved!')}
      />
    </AppLayout>
  );
};
