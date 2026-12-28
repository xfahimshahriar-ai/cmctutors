import React, { useState } from 'react';
import { ArrowRight, GraduationCap, ShieldCheck } from 'lucide-react';
import { AppView, Language, TuitionPost } from '../types';
import { getCopy } from '../i18n/translations';
import { HERO_CAMPUS_IMAGE } from '../data/seed';
import { formatCurrencyBDT } from '../utils/rules';

interface HomeViewProps {
  lang: Language;
  tuitions: TuitionPost[];
  onNavigate: (view: AppView) => void;
  onApplyTuition: (tuition: TuitionPost) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  lang,
  tuitions,
  onNavigate,
  onApplyTuition,
}) => {
  const [heroError, setHeroError] = useState(false);
  const t = getCopy(lang);
  const bn = lang === 'bn';
  const openCount = tuitions.filter((x) => x.status === 'open').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-8 space-y-14">
      {/* Split Hero with Glass Surface */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 glass-panel-strong rounded-3xl p-7 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-sm font-medium text-[var(--accent)]">
              {t.hero.kicker}
            </p>
            <h1
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.15] text-[var(--text-primary)]"
              style={{ textWrap: 'balance' }}
            >
              {t.hero.title}
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-xl">
              {t.hero.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('tuitions')}
              className="btn-glass-primary inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold cursor-pointer"
            >
              <span>{t.hero.ctaPrimary}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('guardian')}
              className="btn-glass-3d inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <span>{t.hero.ctaSecondary}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-3xl overflow-hidden glass-panel min-h-[260px] lg:min-h-full">
          {!heroError ? (
            <img
              src={HERO_CAMPUS_IMAGE}
              alt="Chittagong Medical College campus courtyard and library wing"
              referrerPolicy="no-referrer"
              decoding="async"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-teal-900 to-slate-900 flex flex-col items-center justify-center p-8 text-white/90 gap-3">
              <GraduationCap className="w-12 h-12" />
              <p className="font-display font-semibold text-lg text-center">{t.collegeFixed}</p>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white">
            <p className="font-display text-lg font-semibold leading-tight">{t.brandSub}</p>
            <p className="text-xs text-white/85 mt-1">{t.collegeFixed}</p>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {openCount}
          </p>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {t.hero.stat1Label}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {bn ? 'গোপনীয়' : 'Private'}
          </p>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {bn ? 'কোনো পাবলিক প্রোফাইল নেই' : 'No public profiles'}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t.hero.stat3Value}
          </p>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {t.hero.stat3Label}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t.hero.stat4Value}
          </p>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {t.hero.stat4Label}
          </p>
        </div>
      </section>

      {/* Compact Privacy Strip */}
      <section className="glass-panel rounded-2xl px-5 py-4 flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 text-[var(--accent)] shrink-0" aria-hidden="true" />
        <p className="text-sm text-[var(--text-secondary)]">
          {bn
            ? 'একসেপ্ট না হওয়া পর্যন্ত কারো নম্বর বা প্রোফাইল প্রকাশ হয় না।'
            : 'Profiles & numbers unlock only after acceptance.'}
        </p>
      </section>

      {/* Open Tuition Posts Preview */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {t.sections.openTuitions}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
              {t.sections.openTuitionsSub}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tuitions')}
            className="text-sm font-semibold text-[var(--accent)] hover:underline whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            {t.sections.viewAllTuitions} →
          </button>
        </div>

        {tuitions.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">
              {t.tuitionBoard.emptyLive}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('guardian')}
              className="btn-glass-primary px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              {t.hero.ctaSecondary}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {tuitions.slice(0, 3).map((job) => (
              <article
                key={job.id}
                className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-5 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="space-y-2.5">
                  <p className="text-xs text-[var(--text-muted)]">
                    {job.area} · {job.studentClass} · {job.curriculum}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] leading-snug">
                    {job.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] line-clamp-2">
                    {job.subjects.join(' · ')}
                  </p>
                </div>
                <div className="pt-4 border-t border-[var(--border-glass)] flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono-nums text-base font-bold text-[var(--text-primary)]">
                      {formatCurrencyBDT(job.salary, lang)}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {job.daysPerWeek} {t.tuitionBoard.daysWeek} · {job.genderPreference}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyTuition(job)}
                    className="btn-glass-primary px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.tuitionBoard.applyBtn}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="glass-panel rounded-3xl p-7 sm:p-10 space-y-8">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          {t.sections.howItWorks}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              {t.sections.step1Title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">{t.sections.step1Desc}</p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              {t.sections.step2Title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">{t.sections.step2Desc}</p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              {t.sections.step3Title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">{t.sections.step3Desc}</p>
          </div>
        </div>
      </section>
    </div>
  );
};
