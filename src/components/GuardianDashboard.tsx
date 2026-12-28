import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Clock,
  Eye,
  Lock,
  PhoneCall,
  Trash2,
  X,
} from 'lucide-react';
import {
  GenderPreference,
  GuardianNotification,
  GuardianSession,
  GuardianTuitionRecord,
  Language,
  TuitionApplication,
} from '../types';
import { getCopy } from '../i18n/translations';
import {
  CHATTOGRAM_AREAS,
  CURRICULUMS,
  STUDENT_CLASSES,
  SUBJECT_OPTIONS,
} from '../data/seed';
import {
  formatCurrencyBDT,
  formatRemainingTime,
  isContactWindowExpired,
  normalizeBdPhone,
  toTelHref,
  validateTuitionPostInput,
} from '../utils/rules';

interface GuardianDashboardProps {
  lang: Language;
  guardianSession: GuardianSession | null;
  myTuitions: GuardianTuitionRecord[];
  applications: TuitionApplication[];
  notifications: GuardianNotification[];
  nowMs: number;
  onRequireAuth: () => void;
  onPostTuition: (data: {
    title: string;
    studentClass: string;
    curriculum: string;
    subjects: string[];
    area: string;
    addressHint: string;
    daysPerWeek: number;
    duration: string;
    salary: number;
    genderPreference: GenderPreference;
    notes: string;
    guardianPhone: string;
    fullAddress: string;
  }) => Promise<void>;
  onDeleteTuition: (tuitionId: string, guardianPhoneKey?: string) => Promise<void>;
  onRespondApp: (app: TuitionApplication, decision: 'accepted' | 'declined') => Promise<void>;
  onConfirmContact: (app: TuitionApplication) => Promise<void>;
  onMarkNotificationsRead: () => Promise<void>;
}

export const GuardianDashboard: React.FC<GuardianDashboardProps> = ({
  lang,
  guardianSession,
  myTuitions,
  applications,
  notifications,
  nowMs,
  onRequireAuth,
  onPostTuition,
  onDeleteTuition,
  onRespondApp,
  onConfirmContact,
  onMarkNotificationsRead,
}) => {
  const t = getCopy(lang);
  const bn = lang === 'bn';
  const [tab, setTab] = useState<'post' | 'status' | 'notifications'>('post');

  // Applicant profile review modal
  const [profileApp, setProfileApp] = useState<TuitionApplication | null>(null);

  // Post form state
  const [title, setTitle] = useState('');
  const [studentClass, setStudentClass] = useState(STUDENT_CLASSES[5]);
  const [curriculum, setCurriculum] = useState(CURRICULUMS[0]);
  const [subjects, setSubjects] = useState<string[]>(['Biology']);
  const [area, setArea] = useState(CHATTOGRAM_AREAS[0]);
  const [addressHint, setAddressHint] = useState('');
  const [daysPerWeek, setDaysPerWeek] = useState(3);
  const [duration, setDuration] = useState('1.5 hours');
  const [salary, setSalary] = useState(7500);
  const [genderPreference, setGenderPreference] = useState<GenderPreference>('any');
  const [guardianPhone, setGuardianPhone] = useState(guardianSession?.phone ?? '');
  const [fullAddress, setFullAddress] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (guardianSession?.phone) {
      setGuardianPhone(guardianSession.phone);
    }
  }, [guardianSession]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const toggleSubject = (subj: string) => {
    setSubjects((prev) =>
      prev.includes(subj)
        ? prev.filter((s) => s !== subj)
        : prev.length < 12
        ? [...prev, subj]
        : prev
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    if (!guardianSession) {
      onRequireAuth();
      return;
    }

    const validation = validateTuitionPostInput(
      {
        title,
        studentClass,
        curriculum,
        subjects,
        area,
        daysPerWeek: Number(daysPerWeek),
        salary: Number(salary),
        guardianPhone,
      },
      lang
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const normalized = normalizeBdPhone(guardianPhone);
    setErrors({});
    setSubmitting(true);
    try {
      await onPostTuition({
        title,
        studentClass,
        curriculum,
        subjects,
        area,
        addressHint,
        daysPerWeek: Number(daysPerWeek),
        duration,
        salary: Number(salary),
        genderPreference,
        notes,
        guardianPhone: normalized,
        fullAddress,
      });
      setTitle('');
      setAddressHint('');
      setFullAddress('');
      setNotes('');
      setSuccessMsg(t.guardianDash.postedSuccess);
      setTab('status');
    } catch (err) {
      setErrors({ submit: err instanceof Error ? err.message : 'Failed to publish post.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (app: TuitionApplication, decision: 'accepted' | 'declined') => {
    setActionBusyId(app.id);
    try {
      await onRespondApp(app, decision);
      setProfileApp((curr) => (curr && curr.id === app.id ? null : curr));
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          {t.guardianDash.title}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {t.guardianDash.subtitle}
        </p>
      </div>

      {!guardianSession ? (
        <div className="glass-panel-strong rounded-3xl p-8 text-center space-y-4">
          <Lock className="w-8 h-8 text-[var(--accent)] mx-auto" aria-hidden="true" />
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {bn
              ? 'গার্ডিয়ান ড্যাশবোর্ডের জন্য মোবাইল ও পিনে লগইন বাধ্যতামূলক।'
              : 'Login with mobile & PIN is required for Guardian Portal.'}
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="btn-glass-primary px-6 py-3 rounded-2xl text-sm font-semibold cursor-pointer"
          >
            {bn ? 'গার্ডিয়ান লগইন' : 'Guardian Login'}
          </button>
        </div>
      ) : (
      <>

      {/* Segmented Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-subtle">
        <button
          type="button"
          onClick={() => setTab('post')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'post'
              ? 'btn-glass-primary'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {bn ? 'সরাসরি টিউশন পোস্ট' : 'Post Tuition'}
        </button>
        <button
          type="button"
          onClick={() => setTab('status')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'status'
              ? 'btn-glass-primary'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {bn ? 'স্ট্যাটাস ও আবেদন' : 'Status & Requests'} ({applications.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('notifications');
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'notifications'
              ? 'btn-glass-primary'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Bell className="w-4 h-4" aria-hidden="true" />
          <span>{bn ? 'নোটিফিকেশন' : 'Notifications'}</span>
          {unreadCount > 0 && (
            <span className="font-mono-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-red-600 text-white">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {successMsg && (
        <div className="glass-panel rounded-2xl px-4 py-3.5 text-sm text-[var(--accent)] font-medium">
          {successMsg}
        </div>
      )}

      {/* TAB 1: Direct Post Tuition (No Login Needed) */}
      {tab === 'post' && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-0.5">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              {t.guardianDash.formTitle}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {bn
                ? 'একসেপ্ট না করা পর্যন্ত নম্বর ও ঠিকানা গোপন থাকবে।'
                : 'Phone & full address stay private until you accept.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="g-title" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.jobTitle} *
              </label>
              <input
                id="g-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.guardianDash.jobTitlePh}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
              {errors.title && <p className="text-xs text-red-600 dark:text-red-400">{errors.title}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-class" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.studentClass} *
              </label>
              <select
                id="g-class"
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              >
                {STUDENT_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-curriculum" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.curriculum} *
              </label>
              <select
                id="g-curriculum"
                value={curriculum}
                onChange={(e) => setCurriculum(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              >
                {CURRICULUMS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-area" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.area} *
              </label>
              <select
                id="g-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              >
                {CHATTOGRAM_AREAS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-hint" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.addressHint}
              </label>
              <input
                id="g-hint"
                type="text"
                value={addressHint}
                onChange={(e) => setAddressHint(e.target.value)}
                placeholder={bn ? 'যেমন: রোড ৩, মসজিদের পাশে' : 'Road 3, near mosque'}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-days" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.daysPerWeek} *
              </label>
              <input
                id="g-days"
                type="number"
                min={1}
                max={7}
                value={daysPerWeek}
                onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)]"
              />
              {errors.daysPerWeek && (
                <p className="text-xs text-red-600 dark:text-red-400">{errors.daysPerWeek}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-duration" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.duration}
              </label>
              <input
                id="g-duration"
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-salary" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.salary} *
              </label>
              <input
                id="g-salary"
                type="number"
                min={500}
                max={200000}
                value={salary}
                onChange={(e) => setSalary(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)]"
              />
              {errors.salary && <p className="text-xs text-red-600 dark:text-red-400">{errors.salary}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-gender" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.genderPref}
              </label>
              <select
                id="g-gender"
                value={genderPreference}
                onChange={(e) => setGenderPreference(e.target.value as GenderPreference)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              >
                <option value="any">{t.tuitionBoard.allGenders}</option>
                <option value="male">{t.tuitionBoard.maleOnly}</option>
                <option value="female">{t.tuitionBoard.femaleOnly}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-phone" className="text-sm font-medium text-[var(--text-primary)]">
                {bn ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
              </label>
              <input
                id="g-phone"
                type="tel"
                inputMode="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
              {errors.guardianPhone && (
                <p className="text-xs text-red-600 dark:text-red-400">{errors.guardianPhone}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="g-fulladdr" className="text-sm font-medium text-[var(--text-primary)]">
                {bn ? 'পূর্ণ ঠিকানা (গোপন থাকবে)' : 'Full Address (Private)'}
              </label>
              <input
                id="g-fulladdr"
                type="text"
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium text-[var(--text-primary)] block">
              {t.guardianDash.subjects} *
            </span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_OPTIONS.map((subj) => {
                const active = subjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleSubject(subj)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'glass-subtle text-[var(--text-secondary)] border-[var(--border-glass)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
            {errors.subjects && <p className="text-xs text-red-600 dark:text-red-400">{errors.subjects}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="g-notes" className="text-sm font-medium text-[var(--text-primary)]">
              {t.guardianDash.notes}
            </label>
            <textarea
              id="g-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
            />
          </div>

          {errors.submit && (
            <p className="text-xs text-red-600 dark:text-red-400">{errors.submit}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-glass-primary px-7 py-3 rounded-2xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t.guardianDash.posting : t.guardianDash.submitPost}
          </button>
        </form>
      )}

      {/* TAB 2: Status & Tutor Applications */}
      {tab === 'status' && guardianSession && (
        <div className="space-y-8">
          {/* Posted Tuitions */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {bn ? `আমার পোস্টকৃত টিউশনসমূহ (${myTuitions.length})` : `My Posted Tuitions (${myTuitions.length})`}
            </h2>
            {myTuitions.length === 0 ? (
              <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
                {bn
                  ? 'এই মোবাইল নম্বরে কোনো টিউশন পোস্ট পাওয়া যায়নি।'
                  : 'No tuition posts found for this mobile number.'}
              </div>
            ) : (
              myTuitions.map((job) => (
                <article
                  key={job.id}
                  className="glass-panel list-card-perf rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[var(--accent)]">
                      {job.status === 'matched'
                        ? bn
                          ? 'স্ট্যাটাস: টিউটর চূড়ান্ত (Matched)'
                          : 'Status: Matched'
                        : job.status === 'closed'
                        ? bn
                          ? 'স্ট্যাটাস: বন্ধ (Closed)'
                          : 'Status: Closed'
                        : bn
                        ? 'স্ট্যাটাস: উন্মুক্ত (Open)'
                        : 'Status: Open'}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                      {job.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {job.area} · {job.studentClass} · {job.subjects.join(' · ')} ·{' '}
                      {formatCurrencyBDT(job.salary, lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteTuition(job.id, job.guardianPhoneKey)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-red-700 dark:text-red-300 glass-subtle hover:bg-red-500/10 cursor-pointer self-start sm:self-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.admin.delete}</span>
                  </button>
                </article>
              ))
            )}
          </section>

          {/* Applications Received */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {bn
                ? `প্রাপ্ত টিউটর আবেদনসমূহ (${applications.length})`
                : `Tutor Applications Received (${applications.length})`}
            </h2>
            {applications.length === 0 ? (
              <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
                {t.guardianDash.noRequests}
              </div>
            ) : (
              applications.map((app) => {
                const isAccepted = app.status === 'accepted';
                const contactExpired = isContactWindowExpired(app, nowMs);
                const remainingMs =
                  isAccepted &&
                  !app.contactConfirmed &&
                  typeof app.contactWindowUntilMs === 'number' &&
                  app.contactWindowUntilMs > nowMs
                    ? app.contactWindowUntilMs - nowMs
                    : 0;
                const telHref = toTelHref(app.tutorPhoneShared);

                return (
                  <article key={app.id} className="glass-panel list-card-perf rounded-2xl p-4 sm:p-6 space-y-4 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <img
                          src={app.tutorPhotoUrl}
                          alt={app.tutorName}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-2xl object-cover object-top shrink-0 border border-[var(--border-glass)]"
                        />
                        <div className="space-y-1">
                          <p className="text-xs text-[var(--accent)] font-medium">
                            {app.tuitionTitle}
                          </p>
                          <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                            {app.tutorName}
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)]">
                            CMC · {app.tutorYear} ({app.tutorBatch}) · {app.tutorCourse}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {app.tutorSubjects.join(' · ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:items-end gap-2">
                        <span className="text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                          {isAccepted
                            ? t.guardianDash.acceptedLabel
                            : app.status === 'declined'
                            ? t.guardianDash.declinedLabel
                            : t.guardianDash.pendingLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => setProfileApp(app)}
                          className="btn-glass-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{bn ? 'পূর্ণ প্রোফাইল' : 'Full Profile'}</span>
                        </button>
                      </div>
                    </div>

                    {app.message && (
                      <p className="text-xs text-[var(--text-secondary)] glass-subtle rounded-xl p-3">
                        “{app.message}”
                      </p>
                    )}

                    {/* 24h contact window timer for accepted applications */}
                    {isAccepted && !app.contactConfirmed && (
                      <div
                        className={`rounded-xl px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                          contactExpired
                            ? 'bg-red-500/10 text-red-700 dark:text-red-300'
                            : 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          {contactExpired
                            ? bn
                              ? '২৪ ঘন্টা শেষ — টিউশনটি পুনরায় উন্মুক্ত'
                              : '24h expired — job re-opened'
                            : bn
                            ? `যোগাযোগ করুন: ${formatRemainingTime(remainingMs)}`
                            : `Contact within: ${formatRemainingTime(remainingMs)}`}
                        </span>
                        {!contactExpired && (
                          <button
                            type="button"
                            disabled={actionBusyId === app.id}
                            onClick={async () => {
                              setActionBusyId(app.id);
                              try {
                                await onConfirmContact(app);
                              } finally {
                                setActionBusyId(null);
                              }
                            }}
                            className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-[var(--accent)] text-white cursor-pointer disabled:opacity-60"
                          >
                            {bn ? 'যোগাযোগ করেছি' : 'Mark Contacted'}
                          </button>
                        )}
                      </div>
                    )}

                    {isAccepted && app.contactConfirmed && (
                      <p className="text-xs font-semibold text-[var(--accent)]">
                        {bn ? '✓ যোগাযোগ নিশ্চিত হয়েছে' : '✓ Contact confirmed'}
                      </p>
                    )}

                    <div className="pt-3 border-t border-[var(--border-glass)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {isAccepted && app.tutorPhoneShared ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="text-sm font-mono-nums font-semibold text-[var(--accent)]">
                            {t.guardianDash.tutorSharedPhone}: {app.tutorPhoneShared}
                          </p>
                          {telHref && (
                            <a
                              href={telHref}
                              onClick={() => {
                                if (!app.contactConfirmed) {
                                  void onConfirmContact(app);
                                }
                              }}
                              className="btn-glass-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold"
                            >
                              <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{bn ? 'কল করুন' : 'Call'}</span>
                            </a>
                          )}
                        </div>
                      ) : (
                        <p className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.guardianDash.phoneHiddenNote}</span>
                        </p>
                      )}

                      {app.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={actionBusyId === app.id}
                            onClick={() => handleDecision(app, 'accepted')}
                            className="btn-glass-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-60 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.guardianDash.acceptBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === app.id}
                            onClick={() => handleDecision(app, 'declined')}
                            className="btn-glass-danger inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-red-700 dark:text-red-300 disabled:opacity-60 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.guardianDash.declineBtn}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* TAB 3: Real-time Notifications */}
      {tab === 'notifications' && guardianSession && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {bn ? 'নোটিফিকেশন ইনবক্স' : 'Notifications'}
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkNotificationsRead}
                className="btn-glass-3d px-3.5 py-2 rounded-xl text-xs font-semibold text-[var(--accent)] cursor-pointer"
              >
                {bn ? 'সব পড়া হয়েছে' : 'Mark all read'}
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
              {bn ? 'কোনো নোটিফিকেশন নেই।' : 'No notifications yet.'}
            </div>
          ) : (
            notifications.map((n) => {
              const relatedApp = applications.find((a) => a.id === n.applicationId);
              return (
                <article
                  key={n.id}
                  className={`glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    !n.read ? 'ring-2 ring-[var(--accent)]/60' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[var(--accent)]">
                      {!n.read
                        ? bn
                          ? 'নতুন আবেদন'
                          : 'New Application'
                        : bn
                        ? 'পড়া হয়েছে'
                        : 'Read'}
                    </p>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {bn
                        ? `${n.tutorName} (${n.tutorYear}, ${n.tutorCourse}) আপনার টিউশনে আবেদন করেছেন`
                        : `${n.tutorName} (${n.tutorYear}, ${n.tutorCourse}) applied to your tuition`}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">{n.tuitionTitle}</p>
                  </div>
                  {relatedApp && (
                    <button
                      type="button"
                      onClick={() => setProfileApp(relatedApp)}
                      className="btn-glass-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer self-start sm:self-center"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{bn ? 'প্রোফাইল দেখে সিদ্ধান্ত নিন' : 'Review Profile'}</span>
                    </button>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Focused Applicant Tutor Profile Modal */}
      {profileApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 sm:backdrop-blur-sm overscroll-contain"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel-strong w-full max-w-lg rounded-3xl p-5 sm:p-7 space-y-5 relative max-h-[92dvh] overflow-y-auto overscroll-contain">
            <button
              type="button"
              onClick={() => setProfileApp(null)}
              aria-label="Close applicant profile"
              className="btn-glass-3d absolute top-4 right-4 w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-4 pr-8">
              <img
                src={profileApp.tutorPhotoUrl}
                alt={profileApp.tutorName}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-2xl object-cover object-top shrink-0 border border-[var(--border-glass)]"
              />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[var(--accent)]">
                  {profileApp.tutorVerified
                    ? bn
                      ? 'ভেরিফায়েড সিএমসি টিউটর'
                      : 'Verified CMC Tutor'
                    : bn
                    ? 'যাচাইয়ের অপেক্ষায়'
                    : 'Pending Verification'}
                </p>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {profileApp.tutorName}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Chittagong Medical College · {profileApp.tutorYear} ({profileApp.tutorBatch}) · {profileApp.tutorCourse}
                </p>
              </div>
            </div>

            <div className="glass-subtle rounded-2xl p-4 space-y-2 text-xs">
              <p>
                <span className="font-semibold text-[var(--text-primary)]">
                  {bn ? 'বিষয়সমূহ: ' : 'Subjects: '}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {profileApp.tutorSubjects.join(', ')}
                </span>
              </p>
              <p>
                <span className="font-semibold text-[var(--text-primary)]">
                  {bn ? 'লিঙ্গ: ' : 'Gender: '}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {profileApp.tutorGender === 'female'
                    ? bn
                      ? 'মহিলা'
                      : 'Female'
                    : bn
                    ? 'পুরুষ'
                    : 'Male'}
                </span>
              </p>
              {profileApp.tutorPreferredAreas && profileApp.tutorPreferredAreas.length > 0 && (
                <p>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {bn ? 'এলাকা: ' : 'Areas: '}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    {profileApp.tutorPreferredAreas.join(', ')}
                  </span>
                </p>
              )}
              {typeof profileApp.tutorExpectedSalary === 'number' &&
                profileApp.tutorExpectedSalary > 0 && (
                  <p>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {bn ? 'সম্মানী: ' : 'Salary: '}
                    </span>
                    <span className="text-[var(--text-secondary)] font-mono-nums">
                      {formatCurrencyBDT(profileApp.tutorExpectedSalary, lang)}
                    </span>
                  </p>
                )}
              <p>
                <span className="font-semibold text-[var(--text-primary)]">
                  {bn ? 'অভিজ্ঞতা: ' : 'Experience: '}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {profileApp.tutorExperience || (bn ? 'উল্লেখ নেই' : 'Not provided')}
                </span>
              </p>
              {profileApp.tutorBio && (
                <p>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {bn ? 'পরিচিতি: ' : 'Bio: '}
                  </span>
                  <span className="text-[var(--text-secondary)]">{profileApp.tutorBio}</span>
                </p>
              )}
              {profileApp.message && (
                <p className="pt-2 border-t border-[var(--border-glass)] text-[var(--text-secondary)]">
                  “{profileApp.message}”
                </p>
              )}
            </div>

            {profileApp.status === 'accepted' && profileApp.tutorPhoneShared && (
              <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold text-[var(--accent)]">
                    {t.guardianDash.tutorSharedPhone}
                  </p>
                  <p className="font-mono-nums text-base font-bold text-[var(--text-primary)]">
                    {profileApp.tutorPhoneShared}
                  </p>
                </div>
                {toTelHref(profileApp.tutorPhoneShared) && (
                  <a
                    href={toTelHref(profileApp.tutorPhoneShared)}
                    onClick={() => {
                      if (!profileApp.contactConfirmed) {
                        void onConfirmContact(profileApp);
                      }
                    }}
                    className="btn-glass-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
                  >
                    <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{bn ? 'কল করুন' : 'Call'}</span>
                  </a>
                )}
              </div>
            )}

            {profileApp.status === 'pending' && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={actionBusyId === profileApp.id}
                  onClick={() => handleDecision(profileApp, 'accepted')}
                  className="btn-glass-primary flex-1 inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>{t.guardianDash.acceptBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={actionBusyId === profileApp.id}
                  onClick={() => handleDecision(profileApp, 'declined')}
                  className="btn-glass-danger flex-1 inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl text-sm font-semibold text-red-700 dark:text-red-300 disabled:opacity-60 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>{t.guardianDash.declineBtn}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};
