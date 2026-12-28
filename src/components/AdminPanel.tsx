import React, { useState } from 'react';
import { Check, Eye, ShieldAlert, Trash2, X } from 'lucide-react';
import {
  GenderPreference,
  Language,
  TuitionApplication,
  TuitionPost,
  TutorDocument,
  TutorProfile,
  VerificationStatus,
} from '../types';
import { getCopy } from '../i18n/translations';
import {
  CHATTOGRAM_AREAS,
  CURRICULUMS,
  STUDENT_CLASSES,
  SUBJECT_OPTIONS,
} from '../data/seed';
import { formatCurrencyBDT, normalizeBdPhone, validateTuitionPostInput } from '../utils/rules';
import { fetchTutorDocument } from '../lib/firestoreService';

interface AdminPanelProps {
  lang: Language;
  isAdmin: boolean;
  tutors: TutorProfile[];
  tuitions: TuitionPost[];
  applications: TuitionApplication[];
  onAdminGoogleSignIn: () => Promise<void>;
  onVerifyTutor: (tutorId: string, status: VerificationStatus) => Promise<void>;
  onDeleteTutor: (tutorId: string) => Promise<void>;
  onDeleteTuition: (tuitionId: string, guardianPhoneKey?: string) => Promise<void>;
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
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  lang,
  isAdmin,
  tutors,
  tuitions,
  applications,
  onAdminGoogleSignIn,
  onVerifyTutor,
  onDeleteTutor,
  onDeleteTuition,
  onPostTuition,
}) => {
  const t = getCopy(lang);
  const [tab, setTab] = useState<'tutors' | 'tuitions' | 'post' | 'apps'>('tutors');
  const [inspectDoc, setInspectDoc] = useState<{ tutor: TutorProfile; doc: TutorDocument } | null>(null);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState('');
  const [studentClass, setStudentClass] = useState(STUDENT_CLASSES[5]);
  const [curriculum, setCurriculum] = useState(CURRICULUMS[0]);
  const [subjects, setSubjects] = useState<string[]>(['Biology']);
  const [area, setArea] = useState(CHATTOGRAM_AREAS[0]);
  const [addressHint, setAddressHint] = useState('');
  const [daysPerWeek, setDaysPerWeek] = useState(3);
  const [duration, setDuration] = useState('1.5 hours');
  const [salary, setSalary] = useState(8000);
  const [genderPreference, setGenderPreference] = useState<GenderPreference>('any');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [postMsg, setPostMsg] = useState<string | null>(null);

  const handleInspectDocs = async (tutor: TutorProfile) => {
    try {
      const d = await fetchTutorDocument(tutor.uid);
      if (d) {
        setInspectDoc({ tutor, doc: d });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleSubject = (s: string) => {
    setSubjects((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : prev.length < 12 ? [...prev, s] : prev
    );
  };

  const handleAdminPostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostMsg(null);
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
      setFormErrors(validation.errors);
      return;
    }
    setFormErrors({});
    setBusy(true);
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
        guardianPhone: normalizeBdPhone(guardianPhone),
        fullAddress: addressHint,
      });
      setTitle('');
      setAddressHint('');
      setNotes('');
      setPostMsg(t.guardianDash.postedSuccess);
      setTab('tuitions');
    } catch (err) {
      setFormErrors({ submit: err instanceof Error ? err.message : 'Failed to post tuition.' });
    } finally {
      setBusy(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="glass-panel-strong rounded-3xl p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl btn-glass-3d text-[var(--accent)] flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {t.admin.lockedTitle}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {t.admin.lockedDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onAdminGoogleSignIn}
            className="btn-glass-primary px-6 py-3 rounded-2xl text-sm font-semibold cursor-pointer"
          >
            {lang === 'bn' ? 'Google দিয়ে অ্যাডমিন লগইন' : 'Admin Sign In with Google'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          {t.admin.title}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">{t.admin.subtitle}</p>
      </div>

      <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-subtle">
        {(
          [
            { id: 'tutors', label: `${t.admin.tabTutors} (${tutors.length})` },
            { id: 'tuitions', label: `${t.admin.tabTuitions} (${tuitions.length})` },
            { id: 'post', label: t.admin.tabPostTuition },
            { id: 'apps', label: `${t.admin.tabApps} (${applications.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
              tab === item.id ? 'btn-glass-primary' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {postMsg && (
        <div className="glass-panel rounded-xl px-4 py-3 text-sm text-[var(--accent)] font-medium">
          {postMsg}
        </div>
      )}

      {tab === 'tutors' && (
        <div className="space-y-3">
          {tutors.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
              {t.admin.noPending}
            </div>
          ) : (
            tutors.map((tutor) => (
              <article
                key={tutor.uid}
                className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={tutor.photoUrl}
                    alt={tutor.name}
                    className="w-14 h-14 rounded-xl object-cover object-top"
                  />
                  <div className="space-y-0.5">
                    <h2 className="font-display font-semibold text-[var(--text-primary)]">
                      {tutor.name}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {tutor.year} · {tutor.batch} · {tutor.course} · {tutor.verificationStatus}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {tutor.hasDocuments && (
                    <button
                      type="button"
                      onClick={() => handleInspectDocs(tutor)}
                      className="btn-glass-3d inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.admin.viewDocs}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onVerifyTutor(tutor.uid, 'approved')}
                    className="btn-glass-primary inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.admin.approve}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onVerifyTutor(tutor.uid, 'rejected')}
                    className="btn-glass-3d inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.admin.reject}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTutor(tutor.uid)}
                    className="btn-glass-danger inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-red-700 dark:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.admin.delete}</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'tuitions' && (
        <div className="space-y-3">
          {tuitions.map((job) => (
            <article
              key={job.id}
              className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <h2 className="font-display font-semibold text-[var(--text-primary)]">{job.title}</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {job.area} · {job.studentClass} · {formatCurrencyBDT(job.salary, lang)} · {job.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteTuition(job.id, job.guardianPhoneKey)}
                className="btn-glass-danger inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-700 dark:text-red-300 cursor-pointer self-start sm:self-auto"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.admin.delete}</span>
              </button>
            </article>
          ))}
        </div>
      )}

      {tab === 'post' && (
        <form onSubmit={handleAdminPostSubmit} className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            {t.admin.tabPostTuition}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="adm-title" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.jobTitle} *
              </label>
              <input
                id="adm-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.guardianDash.jobTitlePh}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              />
              {formErrors.title && <p className="text-xs text-red-600">{formErrors.title}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adm-class" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.studentClass} *
              </label>
              <select
                id="adm-class"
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
              <label htmlFor="adm-curr" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.curriculum} *
              </label>
              <select
                id="adm-curr"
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
              <label htmlFor="adm-area" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.area} *
              </label>
              <select
                id="adm-area"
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
              <label htmlFor="adm-salary" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.salary} *
              </label>
              <input
                id="adm-salary"
                type="number"
                value={salary}
                onChange={(e) => setSalary(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adm-days" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.daysPerWeek} *
              </label>
              <input
                id="adm-days"
                type="number"
                min={1}
                max={7}
                value={daysPerWeek}
                onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adm-gender" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.genderPref}
              </label>
              <select
                id="adm-gender"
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
              <label htmlFor="adm-phone" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.guardianPhone} *
              </label>
              <input
                id="adm-phone"
                type="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)]"
              />
              {formErrors.guardianPhone && <p className="text-xs text-red-600">{formErrors.guardianPhone}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adm-duration" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.duration}
              </label>
              <input
                id="adm-duration"
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="adm-hint" className="text-sm font-medium text-[var(--text-primary)]">
                {t.guardianDash.addressHint}
              </label>
              <input
                id="adm-hint"
                type="text"
                value={addressHint}
                onChange={(e) => setAddressHint(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {SUBJECT_OPTIONS.map((subj) => {
              const active = subjects.includes(subj);
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => toggleSubject(subj)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    active ? 'btn-glass-primary' : 'btn-glass-3d text-[var(--text-secondary)]'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="adm-notes" className="text-sm font-medium text-[var(--text-primary)]">
              {t.guardianDash.notes}
            </label>
            <textarea
              id="adm-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="btn-glass-primary px-6 py-3 rounded-2xl text-sm font-semibold cursor-pointer"
          >
            {busy ? t.guardianDash.posting : t.guardianDash.submitPost}
          </button>
        </form>
      )}

      {tab === 'apps' && (
        <div className="space-y-3">
          {applications.map((app) => (
            <article key={app.id} className="glass-panel rounded-2xl p-5 space-y-1">
              <p className="text-xs text-[var(--accent)] font-medium">{app.tuitionTitle}</p>
              <h2 className="font-display font-semibold text-[var(--text-primary)]">
                {app.tutorName} ({app.tutorYear} · {app.tutorCourse})
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Status: {app.status} · Tutor Phone: {app.tutorPhoneShared || 'Not shared'} · Guardian Phone:{' '}
                {app.guardianPhoneShared || 'Hidden'}
              </p>
            </article>
          ))}
        </div>
      )}

      {inspectDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 sm:backdrop-blur-sm overscroll-contain"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel-strong w-full max-w-2xl rounded-3xl p-5 sm:p-6 space-y-4 relative max-h-[92dvh] overflow-y-auto overscroll-contain">
            <button
              type="button"
              onClick={() => setInspectDoc(null)}
              aria-label="Close document preview"
              className="btn-glass-3d absolute top-4 right-4 w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {t.admin.docsModalTitle} — {inspectDoc.tutor.name}
            </h2>
            <p className="text-sm font-mono-nums text-[var(--text-secondary)]">
              Phone: {inspectDoc.doc.phone} · Birth Year: {inspectDoc.doc.birthYear}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">Student ID / Proof</p>
                <img
                  src={inspectDoc.doc.studentIdImage}
                  alt="Student ID document"
                  className="w-full rounded-xl border border-[var(--border-glass)]"
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">NID Card</p>
                <img
                  src={inspectDoc.doc.nidImage}
                  alt="NID document"
                  className="w-full rounded-xl border border-[var(--border-glass)]"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
