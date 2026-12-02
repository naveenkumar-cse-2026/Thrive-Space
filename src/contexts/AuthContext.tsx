import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { UserPreferences, UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  preferences: UserPreferences | null;
  loading: boolean;
  isConfigured: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  refreshProfile: () => Promise<void>;
  signInWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<{ error: string | null }>;
  signUpWithEmail: (fullName: string, email: string, password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  updateProfile: (
    updates: Partial<Pick<UserProfile, 'full_name' | 'avatar_url' | 'bio' | 'ai_consent_given'>>
  ) => Promise<{ error: string | null }>;
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  /**
   * Ensures a profile and user_preferences row exist in Supabase PostgreSQL
   * for both email/password signups and first-time Google OAuth users.
   */
  const ensureAndFetchUserData = useCallback(async (authUser: User) => {
    if (!isSupabaseConfigured) return;

    const metaName =
      (authUser.user_metadata?.full_name as string | undefined) ||
      (authUser.user_metadata?.name as string | undefined) ||
      '';
    const metaAvatar =
      (authUser.user_metadata?.avatar_url as string | undefined) ||
      (authUser.user_metadata?.picture as string | undefined) ||
      '';

    const [profileRes, prefsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
      supabase.from('user_preferences').select('*').eq('user_id', authUser.id).maybeSingle(),
    ]);

    if (profileRes.data) {
      const existing = profileRes.data as UserProfile;
      // Backfill name/avatar/email if missing (e.g. first-time Google OAuth sync)
      if ((!existing.full_name && metaName) || (!existing.avatar_url && metaAvatar) || (!existing.email && authUser.email)) {
        const { data: updated } = await supabase
          .from('profiles')
          .update({
            full_name: existing.full_name || metaName,
            avatar_url: existing.avatar_url || metaAvatar,
            email: existing.email || authUser.email || '',
          })
          .eq('id', authUser.id)
          .select()
          .maybeSingle();
        setProfile((updated as UserProfile) ?? existing);
      } else {
        setProfile(existing);
      }
    } else {
      const { data: createdProfile } = await supabase
        .from('profiles')
        .upsert(
          {
            id: authUser.id,
            full_name: metaName,
            email: authUser.email ?? '',
            avatar_url: metaAvatar,
          },
          { onConflict: 'id' }
        )
        .select()
        .maybeSingle();
      if (createdProfile) {
        setProfile(createdProfile as UserProfile);
      }
    }

    if (prefsRes.data) {
      setPreferences(prefsRes.data as UserPreferences);
    } else {
      const { data: createdPrefs } = await supabase
        .from('user_preferences')
        .upsert({ user_id: authUser.id }, { onConflict: 'user_id' })
        .select()
        .maybeSingle();
      if (createdPrefs) {
        setPreferences(createdPrefs as UserPreferences);
      }
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await ensureAndFetchUserData(user);
    }
  }, [user, ensureAndFetchUserData]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const initAuth = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user) {
          await ensureAndFetchUserData(initialSession.user);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }

      if (event === 'SIGNED_OUT') {
        setSession(null);
        setUser(null);
        setProfile(null);
        setPreferences(null);
        setLoading(false);
        return;
      }

      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        ensureAndFetchUserData(nextSession.user).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setProfile(null);
        setPreferences(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [ensureAndFetchUserData]);

  // Realtime sync for profile & preferences
  useEffect(() => {
    if (!isSupabaseConfigured || !user?.id) return;

    const channel = supabase
      .channel(`user-sync-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_preferences', filter: `user_id=eq.${user.id}` },
        (payload) => {
          if (payload.new) {
            setPreferences(payload.new as UserPreferences);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
        (payload) => {
          if (payload.new) {
            setProfile(payload.new as UserProfile);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const signInWithEmail = async (email: string, password: string, rememberMe = true) => {
    if (!isSupabaseConfigured) {
      return {
        error:
          'Supabase is not configured yet. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
      };
    }

    // Never store passwords in localStorage; only remember email if requested
    if (rememberMe) {
      localStorage.setItem('thrive_remember_email', email.trim());
    } else {
      localStorage.removeItem('thrive_remember_email');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { error: friendlyAuthError(error.message) };
    }

    if (data.user) {
      await ensureAndFetchUserData(data.user);
    }

    return { error: null };
  };

  /**
   * Instant Signup (NO email verification).
   * Requires "Confirm email" to be disabled in Supabase Auth -> Providers -> Email.
   */
  const signUpWithEmail = async (fullName: string, email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return {
        error:
          'Supabase is not configured yet. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
      };
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
        },
      },
    });

    if (error) {
      return { error: friendlyAuthError(error.message) };
    }

    // Supabase returns an obfuscated user with empty identities when email already exists
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { error: 'An account with this email already exists. Please log in instead.' };
    }

    // If session is established immediately (email confirmation disabled), sync profile & return
    if (data.session && data.user) {
      setSession(data.session);
      setUser(data.user);
      await ensureAndFetchUserData(data.user);
      return { error: null };
    }

    // Fallback: attempt immediate sign-in in case auto-session wasn't returned
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (signInError) {
      if (signInError.message.toLowerCase().includes('email not confirmed')) {
        return {
          error:
            'Account created, but email confirmation is still enabled in Supabase. Please turn OFF "Confirm email" in Supabase Dashboard → Authentication → Providers → Email.',
        };
      }
      return { error: friendlyAuthError(signInError.message) };
    }

    if (signInData.user) {
      setSession(signInData.session);
      setUser(signInData.user);
      await ensureAndFetchUserData(signInData.user);
    }

    return { error: null };
  };

  /**
   * Real Google OAuth via Supabase.
   * Uses current deployed origin (window.location.origin) so it works on Vercel production without localhost.
   */
  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured) {
      return {
        error: 'Supabase is not configured yet. Please configure Supabase & Google OAuth credentials first.',
      };
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    return { error: error ? friendlyAuthError(error.message) : null };
  };

  const sendPasswordReset = async (email: string) => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured yet.' };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth?reset=true`,
    });

    return { error: error ? friendlyAuthError(error.message) : null };
  };

  const updatePassword = async (newPassword: string) => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured yet.' };
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (!error) {
      setIsPasswordRecovery(false);
    }
    return { error: error ? friendlyAuthError(error.message) : null };
  };

  const updateProfile = async (
    updates: Partial<Pick<UserProfile, 'full_name' | 'avatar_url' | 'bio' | 'ai_consent_given'>>
  ) => {
    if (!isSupabaseConfigured || !user?.id) {
      return { error: 'You must be signed in to update your profile.' };
    }

    const { data, error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        email: user.email ?? '',
        ...updates,
      })
      .select()
      .single();

    if (error) {
      return { error: error.message };
    }
    setProfile(data as UserProfile);
    return { error: null };
  };

  const updatePreferences = async (updates: Partial<UserPreferences>) => {
    if (!isSupabaseConfigured || !user?.id) {
      return { error: 'You must be signed in to update preferences.' };
    }

    const { data, error } = await supabase
      .from('user_preferences')
      .upsert(
        {
          user_id: user.id,
          ...updates,
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();

    if (error) {
      return { error: error.message };
    }
    setPreferences(data as UserPreferences);
    return { error: null };
  };

  const signOut = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    setProfile(null);
    setPreferences(null);
  };

  const deleteAccount = async () => {
    if (!isSupabaseConfigured || !user?.id) {
      return { error: 'Not authenticated.' };
    }

    const { error } = await supabase.rpc('delete_user_account');
    if (error) {
      return { error: error.message };
    }
    await signOut();
    return { error: null };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        preferences,
        loading,
        isConfigured: isSupabaseConfigured,
        isPasswordRecovery,
        clearPasswordRecovery: () => setIsPasswordRecovery(false),
        refreshProfile,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        sendPasswordReset,
        updatePassword,
        updateProfile,
        updatePreferences,
        signOut,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

function friendlyAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please double-check and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email confirmation is enabled in Supabase. Please disable "Confirm email" in Supabase Auth settings.';
  }
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (lower.includes('password should be at least')) {
    return 'Please choose a stronger password with at least 6 characters.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts right now. Please wait a moment and try again.';
  }
  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return 'Google sign-in is not enabled yet in Supabase. Please enable the Google provider in Supabase Auth.';
  }
  return message;
}
