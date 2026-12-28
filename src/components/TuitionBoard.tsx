import React, { useMemo, useState } from 'react';
import { Clock, Search, ShieldCheck, X } from 'lucide-react';
import { GenderPreference, Language, TuitionApplication, TuitionPost } from '../types';
import { getCopy } from '../i18n/translations';
import { CHATTOGRAM_AREAS, SUBJECT_OPTIONS } from '../data/seed';
import {
  CooldownState,
  formatCurrencyBDT,
  formatRemainingTime,
  getVisibleTuitionsForTutor,
} from '../utils/rules';

interface TuitionBoardProps {
  lang: Language;
  tuitions: TuitionPost[];
  applications: TuitionApplication[];
  appliedTuitionIds: Set<string>;
  cooldown: CooldownState;
  nowMs: number;
  hasCompleteTutorProfile: boolean;
  isSignedIn: boolean;
  onRequireAuth: () => void;
  onGoTutorProfile: () => void;
  onSubmitApplication: (tuition: TuitionPost, message: string) => Promise<void>;
}

export const TuitionBoard: React.FC<TuitionBoardProps> = ({
  lang,
  tuitions,
  applications,
  appliedTuitionIds,
  cooldown,
  nowMs,
  hasCompleteTutorProfile,
  isSignedIn,
  onRequireAuth,
  onGoTutorProfile,
  onSubmitApplication,
}) => {
  const t = getCopy(lang);
  const bn = lang === 'bn';
  const [search, setSearch] = useState('');
  const [area, setArea] = useState('');
  const [subject, setSubject] = useState('');
  const [genderPref, setGenderPref] = useState<'all' | GenderPreference>('all');

  const [selectedTuition, setSelectedTuition] = useState<TuitionPost | null>(null);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const visibleForTutor = useMemo(() => {
    return getVisibleTuitionsForTutor(tuitions, applications, nowMs);
  }, [tuitions, applications, nowMs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleForTutor.filter((job) => {
      if (area && job.area !== area) return false;
      if (subject && !job.subjects.includes(subject)) return false;
      if (genderPref !== 'all' && job.genderPreference !== genderPref) return false;
      if (q) {
        const hay = `${job.title} ${job.area} ${job.studentClass} ${job.subjects.join(' ')} ${job.curriculum}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visibleForTutor, search, area, subject, genderPref]);

  const handleOpenApply = (job: TuitionPost) => {
    setApplyError(null);
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    if (!hasCompleteTutorProfile) {
      setSelectedTuition(job);
      return;
    }
    if (cooldown.locked || appliedTuitionIds.has(job.id)) {
      return;
    }
    setMessage('');
    setSelectedTuition(job);
  };

  const handleConfirmApply = async () => {
    if (!selectedTuition) return;
    setSubmitting(true);
    setApplyError(null);
    try {
      await onSubmitApplication(selectedTuition, message);
      setSelectedTuition(null);
      setMessage('');
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Failed to apply.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          {t.tuitionBoard.title}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">{t.tuitionBoard.subtitle}</p>
      </div>

      {/* 24-hour Cooldown Live Banner */}
      {cooldown.locked && (
        <div
          role="status"
          className="glass-panel-strong rounded-2xl p-5 border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                {t.tuitionBoard.cooldownTitle}
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300/90">
                {t.tuitionBoard.cooldownDeclineNote}
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <p className="text-xs text-amber-800 dark:text-amber-300">{t.tuitionBoard.cooldownDesc}</p>
            <p className="font-mono-nums text-2xl font-bold text-amber-950 dark:text-amber-100">
              {formatRemainingTime(cooldown.remainingMs)}
            </p>
          </div>
        </div>
      )}

      {cooldown.reason === 'declined_reset' && (
        <div className="glass-panel rounded-2xl px-5 py-3.5 text-sm text-[var(--accent)] font-medium">
          {t.tutorDash.cooldownResetBadge}
        </div>
      )}

      {/* Filter Bar */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <label htmlFor="tuition-search" className="sr-only">
            {t.tuitionBoard.searchPlaceholder}
          </label>
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="tuition-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.tuitionBoard.searchPlaceholder}
            className="w-full pl-10 pr-3 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </div>

        <div>
          <label htmlFor="tuition-area" className="sr-only">
            Area
          </label>
          <select
            id="tuition-area"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            <option value="">{t.tuitionBoard.allAreas}</option>
            {CHATTOGRAM_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tuition-subject" className="sr-only">
            Subject
          </label>
          <select
            id="tuition-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            <option value="">{t.tuitionBoard.allSubjects}</option>
            {SUBJECT_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tuition-gender" className="sr-only">
            Tutor Gender Preference
          </label>
          <select
            id="tuition-gender"
            value={genderPref}
            onChange={(e) => setGenderPref(e.target.value as 'all' | GenderPreference)}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            <option value="all">{t.tuitionBoard.allGenders}</option>
            <option value="male">{t.tuitionBoard.maleOnly}</option>
            <option value="female">{t.tuitionBoard.femaleOnly}</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            {visibleForTutor.length > 0 ? t.tuitionBoard.empty : t.tuitionBoard.emptyLive}
          </p>
          {(search || area || subject || genderPref !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setArea('');
                setSubject('');
                setGenderPref('all');
              }}
              className="px-4 py-2 rounded-xl text-sm font-semibold glass-subtle text-[var(--accent)] cursor-pointer"
            >
              {t.tuitionBoard.resetFilters}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((job) => {
            const alreadyApplied = appliedTuitionIds.has(job.id);
            const disabled = alreadyApplied || cooldown.locked;
            return (
              <article
                key={job.id}
                className="glass-panel list-card-perf rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-[var(--text-muted)]">
                      {job.area} · {job.studentClass} · {job.curriculum}
                    </p>
                    {job.status === 'matched' && (
                      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                        {bn ? 'পুনরায় উন্মুক্ত' : 'Re-opened'}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[var(--text-primary)] leading-snug break-words">
                    {job.title}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] break-words">
                    {job.subjects.join(' · ')}
                  </p>
                  {job.addressHint && (
                    <p className="text-xs text-[var(--text-muted)] break-words">{job.addressHint}</p>
                  )}
                  {job.notes && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-1 break-words">
                      {job.notes}
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-[var(--border-glass)] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono-nums text-lg font-bold text-[var(--text-primary)]">
                      {formatCurrencyBDT(job.salary, lang)}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {job.daysPerWeek} {t.tuitionBoard.daysWeek} · {job.duration} · {job.genderPreference}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={disabled && isSignedIn && hasCompleteTutorProfile}
                    onClick={() => handleOpenApply(job)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      alreadyApplied
                        ? 'btn-glass-3d opacity-60 text-[var(--text-muted)] cursor-not-allowed'
                        : cooldown.locked && isSignedIn && hasCompleteTutorProfile
                        ? 'btn-glass-3d opacity-60 text-[var(--text-muted)] cursor-not-allowed'
                        : 'btn-glass-primary'
                    }`}
                  >
                    {alreadyApplied ? t.tuitionBoard.appliedBtn : t.tuitionBoard.applyBtn}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Apply Confirmation Modal */}
      {selectedTuition && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 sm:backdrop-blur-sm overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
        >
          <div className="glass-panel-strong w-full max-w-lg rounded-2xl p-5 sm:p-6 space-y-5 relative max-h-[92dvh] overflow-y-auto overscroll-contain">
            <button
              type="button"
              onClick={() => setSelectedTuition(null)}
              aria-label="Close application modal"
              className="absolute top-4 right-4 w-9 h-9 rounded-xl glass-subtle flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1 pr-8">
              <h2 id="apply-modal-title" className="font-display text-xl font-bold text-[var(--text-primary)]">
                {t.tuitionBoard.modalApplyTitle}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">{selectedTuition.title}</p>
            </div>

            {!hasCompleteTutorProfile ? (
              <div className="space-y-4">
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {t.tuitionBoard.needProfileWarn}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTuition(null);
                    onGoTutorProfile();
                  }}
                  className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  {t.tuitionBoard.goProfile}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="flex items-start gap-2 text-xs text-[var(--text-secondary)] glass-subtle rounded-xl p-3.5 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t.tuitionBoard.modalPrivacyNote}</span>
                </p>

                <div className="space-y-1.5">
                  <label htmlFor="apply-message" className="text-sm font-medium text-[var(--text-primary)]">
                    {t.tuitionBoard.messageLabel}
                  </label>
                  <textarea
                    id="apply-message"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t.tuitionBoard.messagePlaceholder}
                    maxLength={500}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>

                {applyError && (
                  <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 rounded-xl px-3 py-2">
                    {applyError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmApply}
                  className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? '...' : t.tuitionBoard.confirmApply}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
