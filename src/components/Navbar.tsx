import React, { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { AppView, GuardianSession, Language, ThemeMode, TutorSession } from '../types';
import { getCopy } from '../i18n/translations';

interface NavbarProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  lang: Language;
  onSetLang: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  tutorSession: TutorSession | null;
  guardianSession: GuardianSession | null;
  onOpenAuth: (role: 'tutor' | 'guardian') => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  view,
  onNavigate,
  lang,
  onSetLang,
  theme,
  onToggleTheme,
  tutorSession,
  guardianSession,
  onOpenAuth,
  onSignOut,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = getCopy(lang);
  const bn = lang === 'bn';
  const isLoggedIn = Boolean(tutorSession || guardianSession);

  const navItems: { id: AppView; label: string }[] = tutorSession
    ? [
        { id: 'tuitions', label: t.nav.tuitions },
        { id: 'tutor', label: t.nav.tutor },
      ]
    : guardianSession
    ? [
        { id: 'tuitions', label: t.nav.tuitions },
        { id: 'guardian', label: t.nav.guardian },
      ]
    : [
        { id: 'tuitions', label: t.nav.tuitions },
      ];

  const handleNav = (id: AppView) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 glass-panel border-x-0 border-t-0">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6">
        <button
          type="button"
          onClick={() => handleNav(tutorSession ? 'tuitions' : guardianSession ? 'guardian' : 'home')}
          className="font-display text-sm sm:text-xl font-bold tracking-tight text-[var(--text-primary)] truncate min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-md"
        >
          {t.brand}
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--accent)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[var(--accent)]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.modes.light : t.modes.dark}
            title={theme === 'dark' ? t.modes.light : t.modes.dark}
            className="btn-glass-3d inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">
              {theme === 'dark' ? t.modes.light : t.modes.dark}
            </span>
          </button>

          {/* BN / EN Toggle */}
          <div
            className="inline-flex items-center p-0.5 rounded-xl glass-subtle"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => onSetLang('bn')}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                lang === 'bn'
                  ? 'btn-glass-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              BN
            </button>
            <button
              type="button"
              onClick={() => onSetLang('en')}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                lang === 'en'
                  ? 'btn-glass-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              EN
            </button>
          </div>

          {isLoggedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-semibold btn-glass-3d text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('tutor')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold btn-glass-primary whitespace-nowrap shrink-0 cursor-pointer"
            >
              {bn ? 'লগইন' : 'Login'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl btn-glass-3d text-[var(--text-primary)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border-glass)] px-4 py-4 space-y-2 glass-panel-strong">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'btn-glass-primary font-semibold'
                    : 'btn-glass-3d text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <div className="pt-2 border-t border-[var(--border-glass)] space-y-2">
            {isLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setMobileOpen(false);
                }}
                className="w-full py-3 rounded-xl text-sm font-semibold btn-glass-3d text-[var(--text-primary)] cursor-pointer"
              >
                {t.nav.signOut} ({tutorSession?.name ?? guardianSession?.name})
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuth('tutor');
                    setMobileOpen(false);
                  }}
                  className="py-3 rounded-xl text-xs font-semibold btn-glass-primary cursor-pointer"
                >
                  {bn ? 'টিউটর লগইন' : 'Tutor Login'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuth('guardian');
                    setMobileOpen(false);
                  }}
                  className="py-3 rounded-xl text-xs font-semibold btn-glass-3d text-[var(--text-primary)] cursor-pointer"
                >
                  {bn ? 'গার্ডিয়ান লগইন' : 'Guardian Login'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
