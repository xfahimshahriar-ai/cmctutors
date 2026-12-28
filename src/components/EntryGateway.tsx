import React, { useRef } from 'react';
import { ArrowRight, BookOpen, GraduationCap, Users } from 'lucide-react';
import { Language } from '../types';
import { getCopy } from '../i18n/translations';
import { detectTripleClick } from '../utils/rules';

interface EntryGatewayProps {
  lang: Language;
  onChooseTutor: () => void;
  onChooseGuardian: () => void;
  onBrowseTuitions: () => void;
  onTriggerAdmin: () => void;
}

export const EntryGateway: React.FC<EntryGatewayProps> = ({
  lang,
  onChooseTutor,
  onChooseGuardian,
  onBrowseTuitions,
  onTriggerAdmin,
}) => {
  const t = getCopy(lang);
  const bn = lang === 'bn';
  const clickTimestampsRef = useRef<number[]>([]);

  const handleCopyrightClick = () => {
    const result = detectTripleClick(clickTimestampsRef.current, Date.now());
    clickTimestampsRef.current = result.timestamps;
    if (result.triggered) {
      onTriggerAdmin();
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] relative flex flex-col justify-between">
      <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-10 flex-1 flex items-center">
        <div className="glass-panel-strong w-full rounded-3xl p-5 sm:p-10 space-y-6 sm:space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <p className="text-xs sm:text-sm font-semibold text-[var(--accent)]">
              {t.gateway.kicker}
            </p>
            <h1
              className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.18]"
              style={{ textWrap: 'balance' }}
            >
              {bn ? 'লগইন করুন' : 'Sign in to continue'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {bn
                ? 'ড্যাশবোর্ডের জন্য লগইন বাধ্যতামূলক; নাহলে শুধু টিউশন দেখুন।'
                : 'Login required for dashboards; otherwise browse tuition jobs only.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            <div className="glass-panel rounded-3xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="w-11 h-11 rounded-2xl btn-glass-3d flex items-center justify-center text-[var(--accent)]">
                  <GraduationCap className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {t.gateway.tutorTitle}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.gateway.tutorDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={onChooseTutor}
                className="btn-glass-primary w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold cursor-pointer"
              >
                <span>{t.gateway.tutorBtn}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="glass-panel rounded-3xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="w-11 h-11 rounded-2xl btn-glass-3d flex items-center justify-center text-[var(--accent)]">
                  <Users className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {bn ? 'গার্ডিয়ান / স্টুডেন্ট' : 'Guardian / Student'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {bn
                    ? 'মোবাইল ও পিনে লগইন করে পোস্ট ও আবেদন দেখুন।'
                    : 'Login with mobile & PIN to post & manage.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onChooseGuardian}
                className="btn-glass-primary w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold cursor-pointer"
              >
                <span>{bn ? 'গার্ডিয়ান লগইন' : 'Guardian Login'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={onBrowseTuitions}
              className="btn-glass-3d inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              <span>{bn ? 'লগইন ছাড়া শুধু টিউশন দেখুন' : 'Browse Tuitions Only'}</span>
            </button>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-6 flex items-center justify-center gap-2 text-xs text-[var(--text-secondary)]">
        <button
          type="button"
          onClick={handleCopyrightClick}
          aria-label="Copyright Omega Tuition Media"
          className="btn-glass-3d w-8 h-8 rounded-full inline-flex items-center justify-center font-medium cursor-pointer select-none"
        >
          ©
        </button>
        <span className="font-mono-nums">2026</span>
        <span>{t.footer.rights}</span>
      </footer>
    </div>
  );
};
