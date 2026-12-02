export type CategorySlug =
  | 'mind-ease'
  | 'emotion-sharing'
  | 'loneliness-support'
  | 'career-confusion'
  | 'focus-concentration'
  | 'self-confidence'
  | 'relationship-problems'
  | 'anger-management'
  | 'sleep-relaxation';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string;
  bio: string;
  ai_consent_given: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  daily_goal_minutes: number;
  notifications_enabled: boolean;
  sound_enabled: boolean;
  privacy_analytics: boolean;
  ai_memory_consent: boolean;
  preferred_theme: string;
  bedtime_routine_items: string[];
  career_vision_items: CareerVisionItem[];
  confidence_goals: ConfidenceGoal[];
  created_at: string;
  updated_at: string;
}

export interface CareerVisionItem {
  id: string;
  title: string;
  horizon: '3 months' | '1 year' | '3 years';
  note: string;
  createdAt: string;
}

export interface ConfidenceGoal {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export type JournalEntryType =
  | 'journal'
  | 'emotion'
  | 'win'
  | 'anger_trigger'
  | 'kindness_note'
  | 'repair_note'
  | 'strengths';

export interface JournalEntry {
  id: string;
  user_id: string;
  category: string;
  entry_type: JournalEntryType;
  title: string;
  content: string;
  mood: string;
  tags: string[];
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface SavedActivity {
  id: string;
  user_id: string;
  activity_id: string;
  category: string;
  title: string;
  activity_type: string;
  created_at: string;
  updated_at: string;
}

export interface WellnessProgress {
  id: string;
  user_id: string;
  category: string;
  activity_id: string;
  activity_title: string;
  duration_seconds: number;
  completed_at: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  category_slug: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  updated_at: string;
}

export interface HelpfulSolution {
  id: string;
  title: string;
  description: string;
  iconName: string;
  accentBg: string;
}

export type ActivityToolType =
  | 'breathing'
  | 'breathing-478'
  | 'body-scan'
  | 'journal'
  | 'emotion-wheel'
  | 'community-circle'
  | 'career-quiz'
  | 'career-vision'
  | 'pomodoro'
  | 'single-task'
  | 'digital-detox'
  | 'power-pose'
  | 'win-journal'
  | 'self-talk'
  | 'i-feel-practice'
  | 'listen-first'
  | 'repair-note'
  | 'cool-down-walk'
  | 'anger-journal'
  | 'wind-down'
  | 'sleep-breathing'
  | 'no-screen'
  | 'audio'
  | 'article'
  | 'confidence-goals'
  | 'trusted-talk'
  | 'kindness-note'
  | 'reach-out'
  | 'strengths'
  | 'mentor-prompts';

export interface TryThisActivity {
  id: string;
  title: string;
  subtitle: string;
  durationLabel?: string;
  toolType: ActivityToolType;
  accentBg: string;
  illustrationKey?: string;
}

export interface CategoryResource {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  toolType: 'audio' | 'article' | ActivityToolType;
  articleContent?: {
    readTime: string;
    paragraphs: string[];
    takeaways: string[];
  };
  audioConfig?: {
    title: string;
    durationMinutes: number;
    frequencyHz: number;
    description: string;
  };
}

export interface WellnessCategory {
  number: string;
  slug: CategorySlug;
  title: string;
  shortDesc: string;
  subtitle: string;
  heroBadge?: string;
  heroTitle?: string;
  heroHighlight?: string;
  heroSubtitle?: string;
  whatIsHappening: string;
  iconBg: string;
  iconColor: string;
  ctaLabel: string;
  ctaGradient: string;
  rightHeaderAction: 'heart' | 'share' | 'bookmark' | 'more';
  solutionsLayout: 'list' | 'grid-2' | 'grid-3';
  tryLayout: 'cards-3' | 'list-3';
  resourcesLayout: 'list-3' | 'cards-3';
  solutions: HelpfulSolution[];
  tryThisToday: TryThisActivity[];
  resources: CategoryResource[];
  defaultTool: ActivityToolType;
}
