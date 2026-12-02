import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { ThriveLogo } from '../components/ThriveLogo';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

/**
 * Handles Google OAuth PKCE & implicit callbacks from Supabase,
 * ensures session & profile are ready, and redirects to /home.
 */
export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading, refreshProfile } = useAuth();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const oauthError =
      searchParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error_description') ||
      hashParams.get('error');

    if (oauthError) {
      setErrorMsg(decodeURIComponent(oauthError.replace(/\+/g, ' ')));
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMsg('Supabase is not configured.');
      return;
    }

    const code = searchParams.get('code');
    if (code && !user) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(async ({ data, error }) => {
          if (error) {
            setErrorMsg(error.message);
            return;
          }
          if (data.session) {
            await refreshProfile();
            navigate('/home', { replace: true });
          }
        })
        .catch((err: unknown) => {
          setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
        });
    }
  }, [searchParams, user, navigate, refreshProfile]);

  useEffect(() => {
    if (!loading && user && !errorMsg) {
      navigate('/home', { replace: true });
    }
  }, [loading, user, errorMsg, navigate]);

  return (
    <div className="thrive-auth-bg min-h-dvh w-full flex flex-col items-center justify-center px-4">
      <div className="glass-auth-card w-full max-w-sm rounded-3xl p-7 text-center space-y-4">
        <ThriveLogo size={76} className="mx-auto" />
        {errorMsg ? (
          <>
            <div className="flex items-start gap-2 rounded-2xl bg-rose-50 border border-rose-200 p-3 text-left text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/auth', { replace: true })}
              className="btn-thrive-gradient w-full rounded-full py-3 text-sm font-semibold cursor-pointer"
            >
              Back to Login
            </button>
          </>
        ) : (
          <>
            <Loader2 className="h-7 w-7 animate-spin text-[#8E7CC3] mx-auto" />
            <div>
              <h1 className="text-lg font-bold text-[#252734]">Completing Sign In</h1>
              <p className="mt-1 text-xs text-[#6E7185]">Preparing your THRIVE SPACE dashboard...</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
