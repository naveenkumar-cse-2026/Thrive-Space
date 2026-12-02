import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Bookmark, Play, Sparkles, Clock, X } from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { WELLNESS_CATEGORIES } from '../data/categories';
import { WellnessToolsModal } from '../components/WellnessToolsModal';
import { useAuth } from '../contexts/AuthContext';
import { wellnessService } from '../services/wellnessService';
import type { ActivityToolType, CategoryResource, CategorySlug } from '../types';

interface ExploreItem {
  id: string;
  title: string;
  subtitle: string;
  filterGroup: string;
  duration: string;
  categorySlug: CategorySlug;
  toolType: ActivityToolType;
  resource?: CategoryResource;
}

const EXPLORE_FILTERS = [
  'All',
  'Guided Breathing',
  'Meditation',
  'Journaling',
  'Career Development',
  'Productivity Tips',
  'Sleep Routines',
  'Articles',
];

export const ExplorePage: React.FC = () => {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [modal, setModal] = useState<{
    open: boolean;
    item?: ExploreItem;
  }>({ open: false });

  const allItems = useMemo<ExploreItem[]>(() => {
    const items: ExploreItem[] = [];
    WELLNESS_CATEGORIES.forEach((cat) => {
      cat.tryThisToday.forEach((act) => {
        const group =
          act.toolType.includes('breathing')
            ? 'Guided Breathing'
            : act.toolType.includes('journal') ||
              act.toolType.includes('note') ||
              act.toolType === 'emotion-wheel'
            ? 'Journaling'
            : cat.slug === 'career-confusion'
            ? 'Career Development'
            : cat.slug === 'focus-concentration'
            ? 'Productivity Tips'
            : cat.slug === 'sleep-relaxation'
            ? 'Sleep Routines'
            : 'Meditation';

        items.push({
          id: act.id,
          title: act.title,
          subtitle: act.subtitle,
          filterGroup: group,
          duration: act.durationLabel || '5 min',
          categorySlug: cat.slug,
          toolType: act.toolType,
        });
      });

      cat.resources.forEach((res) => {
        items.push({
          id: res.id,
          title: `${cat.title}: ${res.title}`,
          subtitle: res.subtitle,
          filterGroup: res.toolType === 'article' ? 'Articles' : res.toolType === 'audio' ? 'Meditation' : 'Productivity Tips',
          duration: res.badge || '5 min',
          categorySlug: cat.slug,
          toolType: res.toolType,
          resource: res,
        });
      });
    });
    return items;
  }, []);

  useEffect(() => {
    if (!user) return;
    wellnessService
      .listSavedActivities(user.id)
      .then((list) => {
        const map: Record<string, boolean> = {};
        list.forEach((item) => {
          map[item.activity_id] = true;
        });
        setSavedIds(map);
      })
      .catch(() => {});
  }, [user]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      const matchFilter = selectedFilter === 'All' || item.filterGroup === selectedFilter;
      if (!matchFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.filterGroup.toLowerCase().includes(q)
      );
    });
  }, [allItems, query, selectedFilter]);

  const toggleSave = async (e: React.MouseEvent, item: ExploreItem) => {
    e.stopPropagation();
    if (!user) return;
    const res = await wellnessService.toggleSavedActivity({
      userId: user.id,
      activityId: item.id,
      category: item.categorySlug,
      title: item.title,
      activityType: item.toolType,
    });
    setSavedIds((prev) => ({ ...prev, [item.id]: res.saved }));
  };

  return (
    <AppLayout>
      <header className="space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEAF9] px-3 py-1 text-xs font-semibold text-[#6F5CA8]">
          <Sparkles className="h-3.5 w-3.5" />
          Curated Wellness Library
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#252734]">Explore</h1>
        <p className="text-sm text-[#6E7185]">
          Guided breathing, meditation, journaling, career tools, sleep routines & articles.
        </p>
      </header>

      {/* Search */}
      <div className="mt-4 glass-card rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
        <Search className="h-4.5 w-4.5 text-[#8D90A3]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search breathing, sleep, career, focus..."
          className="w-full bg-transparent text-sm text-[#252734] placeholder:text-[#989BAE] focus:outline-none"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} className="text-[#8D90A3] cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {EXPLORE_FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setSelectedFilter(filter)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              selectedFilter === filter
                ? 'bg-[#8E7CC3] text-white shadow-sm'
                : 'bg-white/80 text-[#5E6175] hover:bg-white'
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Resource Cards */}
      <section className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map((item, idx) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(idx * 0.02, 0.3) }}
            onClick={() => setModal({ open: true, item })}
            className="glass-card rounded-3xl p-4 flex flex-col justify-between gap-3 cursor-pointer hover:shadow-lg transition"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="rounded-full bg-[#E8F3EC] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B856E]">
                {item.filterGroup}
              </span>
              <button
                type="button"
                onClick={(e) => toggleSave(e, item)}
                aria-label="Save activity"
                className="text-[#8D90A3] hover:text-[#7B69B5] cursor-pointer"
              >
                <Bookmark
                  className={`h-4 w-4 ${savedIds[item.id] ? 'fill-[#8E7CC3] text-[#8E7CC3]' : ''}`}
                />
              </button>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#252734]">{item.title}</h3>
              <p className="mt-1 text-xs text-[#6E7185] line-clamp-2">{item.subtitle}</p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1 text-[11px] text-[#8D90A3]">
                <Clock className="h-3.5 w-3.5" />
                {item.duration}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEAF9] px-3 py-1 text-xs font-semibold text-[#6F5CA8]">
                <Play className="h-3 w-3" />
                Open
              </span>
            </div>
          </motion.div>
        ))}
      </section>

      {modal.open && modal.item && (
        <WellnessToolsModal
          isOpen={modal.open}
          onClose={() => setModal({ open: false })}
          toolType={modal.item.toolType}
          categorySlug={modal.item.categorySlug}
          title={modal.item.title}
          resource={modal.item.resource}
        />
      )}
    </AppLayout>
  );
};
