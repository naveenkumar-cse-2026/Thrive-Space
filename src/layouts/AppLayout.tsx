import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Compass, MessageCircleHeart, User, Download, X } from 'lucide-react';
import { ThriveLogo } from '../components/ThriveLogo';
import { VoiceAssistantOverlay } from '../components/VoiceAssistantOverlay';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/chat', label: 'Chat', icon: MessageCircleHeart },
  { to: '/profile', label: 'Profile', icon: User },
];

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissedInstall, setDismissedInstall] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  return (
    <div className="thrive-bg min-h-dvh w-full flex flex-col lg:flex-row">
      {/* Desktop / Laptop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh p-5 border-r border-white/70 bg-white/45 backdrop-blur-xl">
        <div className="flex items-center gap-3 px-2 py-2">
          <ThriveLogo size={44} />
          <div>
            <p className="text-sm font-bold tracking-wider text-[#252734]">THRIVE SPACE</p>
            <p className="text-[11px] text-[#6E7185]">Breathe. Reflect. Thrive.</p>
          </div>
        </div>

        <nav className="mt-8 flex-1 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = location.pathname.startsWith(to);
            return (
              <NavLink
                key={to}
                to={to}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition ${
                  active
                    ? 'bg-gradient-to-r from-[#EDE7FA] to-[#E6F4EE] text-[#4E3F83] shadow-sm'
                    : 'text-[#5F6377] hover:bg-white/60 hover:text-[#252734]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        {installPrompt && !dismissedInstall && (
          <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#EFEAF9] to-[#E7F4EE] p-3.5 border border-white">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-[#252734]">Install Thrive Space</p>
              <button
                type="button"
                onClick={() => setDismissedInstall(true)}
                className="text-[#6E7185] hover:text-[#252734] cursor-pointer"
                aria-label="Dismiss install prompt"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1 text-[11px] text-[#6E7185]">Add to your home screen for quick daily calm.</p>
            <button
              type="button"
              onClick={handleInstall}
              className="btn-thrive-gradient mt-2.5 w-full rounded-xl py-2 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Install App
            </button>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-8">
        {/* Mobile PWA Install Banner */}
        {installPrompt && !dismissedInstall && (
          <div className="lg:hidden mx-4 mt-3 rounded-2xl glass-card px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ThriveLogo size={32} className="shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#252734] truncate">Install THRIVE SPACE</p>
                <p className="text-[11px] text-[#6E7185] truncate">Use as an app on your device</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstall}
                className="btn-thrive-gradient rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Install
              </button>
              <button
                type="button"
                onClick={() => setDismissedInstall(true)}
                className="p-1 text-[#6E7185] cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">{children}</div>
      </main>

      {/* Mobile & Tablet Floating Bottom Navigation (matches PDF Pages 3-12) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-md glass-nav rounded-3xl px-2 py-2 flex items-center justify-around"
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const active = location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center gap-0.5 px-4 py-1.5 rounded-2xl transition ${
                active ? 'bg-[#ECE6FA] text-[#6553A6]' : 'text-[#767A8E] hover:text-[#252734]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.3 : 1.8} />
              <span className={`text-[11px] ${active ? 'font-semibold' : 'font-medium'}`}>{label}</span>
            </NavLink>
          );
        })}
      </nav>
      {/* Floating 3D AI Voice Buddy & Full-Screen Overlay */}
      <VoiceAssistantOverlay />
    </div>
  );
};
