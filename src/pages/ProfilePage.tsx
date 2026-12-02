import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Lock,
  Bookmark,
  BookOpen,
  MessageCircleHeart,
  CheckCircle2,
  Settings,
  LogOut,
  Trash2,
  Loader2,
  Shield,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { useAuth } from '../contexts/AuthContext';
import { wellnessService } from '../services/wellnessService';
import type { ChatSession, JournalEntry, SavedActivity, WellnessProgress } from '../types';

type ProfileTab = 'overview' | 'journals' | 'saved' | 'chats' | 'settings';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, preferences, updateProfile, updatePassword, updatePreferences, signOut, deleteAccount } =
    useAuth();

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);

  const [progress, setProgress] = useState<WellnessProgress[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [saved, setSaved] = useState<SavedActivity[]>([]);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setAvatarUrl(profile?.avatar_url || '');
    setBio(profile?.bio || '');
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setLoadingData(false);
      return;
    }
    Promise.all([
      wellnessService.listProgress(user.id),
      wellnessService.listJournalEntries(user.id),
      wellnessService.listSavedActivities(user.id),
      wellnessService.listChatSessions(user.id),
    ])
      .then(([p, j, s, c]) => {
        setProgress(p);
        setJournals(j);
        setSaved(s);
        setChats(c);
      })
      .catch(() => {})
      .finally(() => setLoadingData(false));
  }, [user]);

  const totalMinutes = Math.round(progress.reduce((acc, item) => acc + (item.duration_seconds || 0), 0) / 60);
  const dailyGoal = preferences?.daily_goal_minutes ?? 10;
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMinutes = Math.round(
    progress
      .filter((p) => p.completed_at?.startsWith(todayStr))
      .reduce((acc, item) => acc + (item.duration_seconds || 0), 0) / 60
  );
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoal)) * 100));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    const { error } = await updateProfile({
      full_name: fullName.trim(),
      avatar_url: avatarUrl.trim(),
      bio: bio.trim(),
    });
    setSavingProfile(false);
    setProfileMsg(error ? error : 'Profile updated!');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword.length < 6) {
      setPasswordMsg('Password must be at least 6 characters.');
      return;
    }
    const { error } = await updatePassword(newPassword);
    if (error) {
      setPasswordMsg(error);
    } else {
      setPasswordMsg('Password changed successfully.');
      setNewPassword('');
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/auth', { replace: true });
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    const { error } = await deleteAccount();
    setDeleting(false);
    if (!error) {
      navigate('/auth', { replace: true });
    }
  };

  const displayName = fullName || user?.email?.split('@')[0] || 'Wellness Explorer';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AppLayout>
      {/* Profile Header Card */}
      <section className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-white shadow-md bg-gradient-to-br from-[#B89FE8] to-[#8ED1BD] flex items-center justify-center text-white text-xl font-bold shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#252734]">{displayName}</h1>
            <p className="text-xs text-[#6E7185]">{user?.email}</p>
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#E8F3EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#4B856E]">
              <Sparkles className="h-3 w-3" />
              {progress.length} sessions • {totalMinutes} mins mindful
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="self-start sm:self-center rounded-full bg-white hover:bg-rose-50 border border-rose-100 px-4 py-2 text-xs font-semibold text-rose-600 flex items-center gap-1.5 cursor-pointer transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          Log Out
        </button>
      </section>

      {/* Daily Progress Bar */}
      <section className="mt-4 glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-[#252734]">Today's Wellness Goal</span>
          <span className="text-[#6F5CA8]">
            {todayMinutes} / {dailyGoal} mins ({goalPct}%)
          </span>
        </div>
        <div className="mt-2.5 h-2.5 w-full rounded-full bg-[#ECE7F8] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#B59CE2] to-[#8FD2B8] transition-all"
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </section>

      {/* Tabs */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'overview', label: 'Edit & Progress', icon: User },
            { id: 'journals', label: `Journals (${journals.length})`, icon: BookOpen },
            { id: 'saved', label: `Saved (${saved.length})`, icon: Bookmark },
            { id: 'chats', label: `Chats (${chats.length})`, icon: MessageCircleHeart },
            { id: 'settings', label: 'Settings & Privacy', icon: Settings },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
              activeTab === id ? 'bg-[#8E7CC3] text-white shadow-sm' : 'bg-white/85 text-[#5E6175]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-4">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form onSubmit={handleSaveProfile} className="glass-card rounded-3xl p-5 space-y-3.5">
              <h2 className="text-sm font-bold text-[#252734]">Edit Profile</h2>
              <div>
                <label className="block text-xs font-semibold text-[#5E6175] mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-2xl bg-white border border-purple-100 px-3.5 py-2.5 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5E6175] mb-1">Profile Photo URL</label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-2xl bg-white border border-purple-100 px-3.5 py-2.5 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5E6175] mb-1">Personal Intention</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="What are you focusing on this season?"
                  className="w-full rounded-2xl bg-white border border-purple-100 p-3 text-sm focus:outline-none"
                />
              </div>
              {profileMsg && <p className="text-xs text-emerald-700 font-medium">{profileMsg}</p>}
              <button
                type="submit"
                disabled={savingProfile}
                className="btn-thrive-gradient w-full rounded-full py-2.5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </button>
            </form>

            <div className="glass-card rounded-3xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#252734]">Completed Wellness Sessions</h2>
              {loadingData ? (
                <p className="text-xs text-[#6E7185]">Loading history...</p>
              ) : progress.length === 0 ? (
                <p className="text-xs text-[#8D90A3]">
                  Complete a breathing, focus, or reflection activity to see your progress here.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {progress.slice(0, 12).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-white p-3 border border-purple-100/70 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="h-4 w-4 text-[#64A88E] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#252734] truncate">{item.activity_title}</p>
                          <p className="text-[11px] text-[#8D90A3] capitalize">
                            {item.category.replace('-', ' ')} • {Math.max(1, Math.round(item.duration_seconds / 60))} min
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] text-[#8D90A3] shrink-0">
                        {new Date(item.completed_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'journals' && (
          <div className="glass-card rounded-3xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#252734]">Private Journal History</h2>
            {journals.length === 0 ? (
              <p className="text-xs text-[#8D90A3]">No journal entries yet.</p>
            ) : (
              journals.map((j) => (
                <div key={j.id} className="rounded-2xl bg-white p-4 border border-purple-100 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#6F5CA8] capitalize">
                      {j.category.replace('-', ' ')} • {j.mood || j.entry_type}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#8D90A3]">{new Date(j.created_at).toLocaleDateString()}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!user) return;
                          await wellnessService.deleteJournalEntry(j.id, user.id);
                          setJournals((prev) => prev.filter((item) => item.id !== j.id));
                        }}
                        className="text-rose-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#252734] whitespace-pre-wrap">{j.content}</p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'saved' && (
          <div className="glass-card rounded-3xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#252734]">Saved Activities</h2>
            {saved.length === 0 ? (
              <p className="text-xs text-[#8D90A3]">Tap the heart or bookmark icon on any activity to save it here.</p>
            ) : (
              saved.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/category/${item.category}`)}
                  className="rounded-2xl bg-white p-3.5 border border-purple-100 flex items-center justify-between cursor-pointer hover:shadow-sm"
                >
                  <div>
                    <p className="text-sm font-bold text-[#252734]">{item.title}</p>
                    <p className="text-xs text-[#6E7185] capitalize">{item.category.replace('-', ' ')}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#7B69B5]">Open →</span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'chats' && (
          <div className="glass-card rounded-3xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#252734]">Thrive AI Conversation History</h2>
            {chats.length === 0 ? (
              <p className="text-xs text-[#8D90A3]">No conversations yet. Start chatting with Thrive AI!</p>
            ) : (
              chats.map((session) => (
                <div
                  key={session.id}
                  onClick={() => navigate(`/chat?session=${session.id}`)}
                  className="rounded-2xl bg-white p-3.5 border border-purple-100 flex items-center justify-between cursor-pointer hover:shadow-sm"
                >
                  <div>
                    <p className="text-sm font-bold text-[#252734]">{session.title}</p>
                    <p className="text-xs text-[#8D90A3]">
                      Updated {new Date(session.updated_at).toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#7B69B5]">Resume →</span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card rounded-3xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#6F5CA8]" />
                <h2 className="text-sm font-bold text-[#252734]">Account & Privacy Settings</h2>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5E6175] mb-1">
                  Daily Wellness Goal (minutes)
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={dailyGoal}
                  onChange={(e) => updatePreferences({ daily_goal_minutes: Number(e.target.value) })}
                  className="w-32 rounded-2xl bg-white border border-purple-100 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-[#252734] cursor-pointer">
                <span>Enable gentle daily reminders</span>
                <input
                  type="checkbox"
                  checked={preferences?.notifications_enabled ?? true}
                  onChange={(e) => updatePreferences({ notifications_enabled: e.target.checked })}
                  className="accent-[#8E7CC3] h-4 w-4"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#252734] cursor-pointer">
                <span>Save AI chat history in my private account</span>
                <input
                  type="checkbox"
                  checked={preferences?.ai_memory_consent ?? true}
                  onChange={(e) => updatePreferences({ ai_memory_consent: e.target.checked })}
                  className="accent-[#8E7CC3] h-4 w-4"
                />
              </label>
            </div>

            <div className="glass-card rounded-3xl p-5 space-y-4">
              <form onSubmit={handlePasswordChange} className="space-y-3">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#6F5CA8]" />
                  <h2 className="text-sm font-bold text-[#252734]">Change Password</h2>
                </div>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="w-full rounded-2xl bg-white border border-purple-100 px-3.5 py-2.5 text-sm"
                />
                {passwordMsg && <p className="text-xs text-[#6F5CA8] font-medium">{passwordMsg}</p>}
                <button
                  type="submit"
                  className="rounded-full bg-[#EFEAF9] hover:bg-[#E3DBF6] px-4 py-2 text-xs font-semibold text-[#5E4C9A] cursor-pointer"
                >
                  Update Password
                </button>
              </form>

              <div className="pt-3 border-t border-rose-100">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="text-xs font-semibold text-rose-600 hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete My Account
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-base font-bold">Delete Account?</h3>
            </div>
            <p className="text-xs text-[#6E7185] leading-relaxed">
              This permanently deletes your profile, journal entries, saved activities, and chat history. This action
              cannot be undone.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 rounded-full bg-slate-100 py-2.5 text-xs font-semibold text-[#252734] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="flex-1 rounded-full bg-rose-600 text-white py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
