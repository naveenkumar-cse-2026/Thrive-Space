import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  ChatMessage,
  ChatSession,
  JournalEntry,
  JournalEntryType,
  SavedActivity,
  WellnessProgress,
} from '../types';

export const wellnessService = {
  // ---------------- Journal Entries ----------------
  async listJournalEntries(userId: string, category?: string): Promise<JournalEntry[]> {
    if (!isSupabaseConfigured) return [];
    let query = supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as JournalEntry[];
  },

  async createJournalEntry(params: {
    userId: string;
    category: string;
    entryType?: JournalEntryType;
    title?: string;
    content: string;
    mood?: string;
    tags?: string[];
    metadata?: Record<string, unknown>;
  }): Promise<JournalEntry> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured.');
    }

    const { data, error } = await supabase
      .from('journal_entries')
      .insert({
        user_id: params.userId,
        category: params.category,
        entry_type: params.entryType ?? 'journal',
        title: params.title ?? '',
        content: params.content,
        mood: params.mood ?? '',
        tags: params.tags ?? [],
        metadata: params.metadata ?? {},
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as JournalEntry;
  },

  async deleteJournalEntry(entryId: string, userId: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase
      .from('journal_entries')
      .delete()
      .eq('id', entryId)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  },

  // ---------------- Saved Activities ----------------
  async listSavedActivities(userId: string): Promise<SavedActivity[]> {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await supabase
      .from('saved_activities')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as SavedActivity[];
  },

  async toggleSavedActivity(params: {
    userId: string;
    activityId: string;
    category: string;
    title: string;
    activityType?: string;
  }): Promise<{ saved: boolean }> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured.');
    }

    const { data: existing } = await supabase
      .from('saved_activities')
      .select('id')
      .eq('user_id', params.userId)
      .eq('activity_id', params.activityId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from('saved_activities')
        .delete()
        .eq('id', existing.id)
        .eq('user_id', params.userId);
      if (error) throw new Error(error.message);
      return { saved: false };
    }

    const { error } = await supabase.from('saved_activities').insert({
      user_id: params.userId,
      activity_id: params.activityId,
      category: params.category,
      title: params.title,
      activity_type: params.activityType ?? 'activity',
    });
    if (error) throw new Error(error.message);
    return { saved: true };
  },

  // ---------------- Wellness Progress ----------------
  async recordProgress(params: {
    userId: string;
    category: string;
    activityId: string;
    activityTitle: string;
    durationSeconds?: number;
    metadata?: Record<string, unknown>;
  }): Promise<WellnessProgress> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured.');
    }

    const { data, error } = await supabase
      .from('wellness_progress')
      .insert({
        user_id: params.userId,
        category: params.category,
        activity_id: params.activityId,
        activity_title: params.activityTitle,
        duration_seconds: params.durationSeconds ?? 0,
        metadata: params.metadata ?? {},
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as WellnessProgress;
  },

  async listProgress(userId: string): Promise<WellnessProgress[]> {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await supabase
      .from('wellness_progress')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as WellnessProgress[];
  },

  // ---------------- Chat Sessions & Messages ----------------
  async listChatSessions(userId: string): Promise<ChatSession[]> {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as ChatSession[];
  },

  async createChatSession(userId: string, title = 'New Conversation', categorySlug?: string): Promise<ChatSession> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured.');
    }
    const { data, error } = await supabase
      .from('chat_sessions')
      .insert({
        user_id: userId,
        title,
        category_slug: categorySlug ?? null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ChatSession;
  },

  async updateChatSessionTitle(sessionId: string, userId: string, title: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    await supabase
      .from('chat_sessions')
      .update({ title })
      .eq('id', sessionId)
      .eq('user_id', userId);
  },

  async deleteChatSession(sessionId: string, userId: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase
      .from('chat_sessions')
      .delete()
      .eq('id', sessionId)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  },

  async listChatMessages(sessionId: string, userId: string): Promise<ChatMessage[]> {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as ChatMessage[];
  },

  async saveChatMessage(params: {
    sessionId: string;
    userId: string;
    role: 'user' | 'assistant';
    content: string;
  }): Promise<ChatMessage> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured.');
    }
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        session_id: params.sessionId,
        user_id: params.userId,
        role: params.role,
        content: params.content,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    // Touch session updated_at
    await supabase
      .from('chat_sessions')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', params.sessionId)
      .eq('user_id', params.userId);

    return data as ChatMessage;
  },
};
