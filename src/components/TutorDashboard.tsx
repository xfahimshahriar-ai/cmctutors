import React, { useEffect, useState } from 'react';
import { Clock, Phone, PhoneCall, Upload } from 'lucide-react';
import {
  Gender,
  Language,
  TuitionApplication,
  TutorDocument,
  TutorProfile,
  TutorSession,
} from '../types';
import { getCopy } from '../i18n/translations';
import {
  CHATTOGRAM_AREAS,
  CMC_COURSES,
  CMC_YEARS,
  GENERATED_AVATARS,
  SUBJECT_OPTIONS,
} from '../data/seed';
import { compressImageFile, estimateDataUrlBytes, formatBytes } from '../utils/imageCompress';
import {
  CooldownState,
  formatCurrencyBDT,
  formatRemainingTime,
  isContactWindowExpired,
  normalizeBdPhone,
  toTelHref,
  validateTutorProfileInput,
} from '../utils/rules';

interface TutorDashboardProps {
  lang: Language;
  tutorSession: TutorSession | null;
  tutorProfile: TutorProfile | null;
  tutorDoc: TutorDocument | null;
  applications: TuitionApplication[];
  cooldown: CooldownState;
  nowMs: number;
  onRequireAuth: () => void;
  onSaveProfile: (params: {
    name: string;
    phone: string;
    year: string;
    batch: string;
    course: string;
    subjects: string[];
    experience: string;
    preferredAreas: string[];
    expectedSalary: number;
    gender: Gender;
    bio: string;
    photoUrl: string;
    birthYear: number;
    studentIdImage: string;
    nidImage: string;
  }) => Promise<void>;
  onSharePhone: (application: TuitionApplication, phone: string) => Promise<void>;
  onConfirmContact: (application: TuitionApplication) => Promise<void>;
}

export const TutorDashboard: React.FC<TutorDashboardProps> = ({
  lang,
  tutorSession,
  tutorProfile,
  tutorDoc,
  applications,
  cooldown,
  nowMs,
  onRequireAuth,
  onSaveProfile,
  onSharePhone,
  onConfirmContact,
}) => {
  const t = getCopy(lang);
  const bn = lang === 'bn';
  const [tab, setTab] = useState<'profile' | 'apps'>('profile');

  const [name, setName] = useState(tutorProfile?.name ?? tutorSession?.name ?? '');
  const [phone, setPhone] = useState(tutorDoc?.phone ?? '');
  const [year, setYear] = useState(tutorProfile?.year ?? CMC_YEARS[2].value);
  const [batch, setBatch] = useState(tutorProfile?.batch ?? 'CMC-63');
  const [course, setCourse] = useState(tutorProfile?.course ?? CMC_COURSES[0].value);
  const [gender, setGender] = useState<Gender>(tutorProfile?.gender ?? 'male');
  const [birthYear, setBirthYear] = useState<number>(tutorDoc?.birthYear ?? 2002);
  const [expectedSalary, setExpectedSalary] = useState<number>(tutorProfile?.expectedSalary ?? 8000);
  const [subjects, setSubjects] = useState<string[]>(tutorProfile?.subjects ?? ['Biology', 'Chemistry']);
  const [preferredAreas, setPreferredAreas] = useState<string[]>(
    tutorProfile?.preferredAreas ?? ['Panchlaish', 'Chawkbazar']
  );
  const [experience, setExperience] = useState(tutorProfile?.experience ?? '');
  const [bio, setBio] = useState(tutorProfile?.bio ?? '');
  const [photoUrl, setPhotoUrl] = useState(tutorProfile?.photoUrl ?? GENERATED_AVATARS[0].url);
  const [studentIdImage, setStudentIdImage] = useState(tutorDoc?.studentIdImage ?? '');
  const [nidImage, setNidImage] = useState(tutorDoc?.nidImage ?? '');

  const [compressingKey, setCompressingKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (tutorProfile) {
      setName(tutorProfile.name);
      setYear(tutorProfile.year);
      setBatch(tutorProfile.batch);
      setCourse(tutorProfile.course);
      setGender(tutorProfile.gender);
      setExpectedSalary(tutorProfile.expectedSalary);
      setSubjects(tutorProfile.subjects);
      setPreferredAreas(tutorProfile.preferredAreas);
      setExperience(tutorProfile.experience);
      setBio(tutorProfile.bio);
      setPhotoUrl(tutorProfile.photoUrl);
    } else if (tutorSession && !name) {
      setName(tutorSession.name);
    }
  }, [tutorProfile, tutorSession]);

  useEffect(() => {
    if (tutorDoc) {
      setPhone(tutorDoc.phone);
      setBirthYear(tutorDoc.birthYear);
      setStudentIdImage(tutorDoc.studentIdImage);
      setNidImage(tutorDoc.nidImage);
    }
  }, [tutorDoc]);

  const toggleItem = (list: string[], item: string, setter: (v: string[]) => void, max: number) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : list.length < max ? [...list, item] : list);
  };

  const handleImageUpload = async (
    file: File | undefined,
    kind: 'avatar' | 'studentId' | 'nid'
  ) => {
    if (!file) return;
    setCompressingKey(kind);
    setErrors((prev) => ({ ...prev, [kind]: '' }));
    try {
      const result = await compressImageFile(file, {
        maxWidth: kind === 'avatar' ? 420 : 960,
        maxHeight: kind === 'avatar' ? 420 : 720,
        targetMaxBytes: kind === 'avatar' ? 90_000 : 180_000,
      });
      if (kind === 'avatar') setPhotoUrl(result.dataUrl);
      if (kind === 'studentId') setStudentIdImage(result.dataUrl);
      if (kind === 'nid') setNidImage(result.dataUrl);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [kind]: err instanceof Error ? err.message : 'Image compression failed.',
      }));
    } finally {
      setCompressingKey(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    if (!tutorSession) {
      onRequireAuth();
      return;
    }

    const validation = validateTutorProfileInput(
      {
        name,
        phone,
        year,
        batch,
        course,
        subjects,
        experience,
        birthYear: Number(birthYear),
        studentIdImage,
        nidImage,
      },
      lang
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await onSaveProfile({
        name,
        phone: normalizeBdPhone(phone),
        year,
        batch,
        course,
        subjects,
        experience,
        preferredAreas,
        expectedSalary: Number(expectedSalary),
        gender,
        bio,
        photoUrl,
        birthYear: Number(birthYear),
        studentIdImage,
        nidImage,
      });
      setSavedMsg(t.tutorDash.savedSuccess);
    } catch (err) {
      setErrors({ submit: err instanceof Error ? err.message : 'Failed to save profile.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          {t.tutorDash.title}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {t.tutorDash.subtitle}
        </p>
      </div>

      {!tutorSession && (
        <div className="glass-panel-strong rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {bn ? 'মোবাইল ও পিন দিয়ে লগইন করুন।' : 'Sign in with Mobile & PIN.'}
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="btn-glass-primary px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {bn ? 'টিউটর লগইন' : 'Tutor Login'}
          </button>
        </div>
      )}

      {cooldown.locked && (
        <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-[var(--text-primary)]">
            <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>{t.tuitionBoard.cooldownTitle}</span>
          </div>
          <span className="font-mono-nums text-xl font-bold text-amber-700 dark:text-amber-300">
            {formatRemainingTime(cooldown.remainingMs)}
          </span>
        </div>
      )}

      {cooldown.reason === 'declined_reset' && (
        <div className="glass-panel rounded-2xl px-5 py-3.5 text-sm text-[var(--accent)] font-medium">
          {t.tutorDash.cooldownResetBadge}
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl glass-subtle max-w-full">
        <button
          type="button"
          onClick={() => setTab('profile')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'profile'
              ? 'bg-[var(--accent)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {t.tutorDash.tabProfile}
        </button>
        <button
          type="button"
          onClick={() => setTab('apps')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'apps'
              ? 'bg-[var(--accent)] text-white'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {t.tutorDash.tabApps} ({applications.length})
        </button>
      </div>

      {savedMsg && (
        <div className="glass-panel rounded-xl px-4 py-3 text-sm text-[var(--accent)] font-medium">
          {savedMsg}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.tutorDash.avatarTitle}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">{t.tutorDash.avatarHint}</p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <img
                src={photoUrl}
                alt="Selected tutor portrait"
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-2xl object-cover object-top border border-[var(--border-glass)]"
              />
              <div className="flex flex-wrap items-center gap-2.5">
                {GENERATED_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setPhotoUrl(av.url)}
                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-transform cursor-pointer ${
                      photoUrl === av.url
                        ? 'border-[var(--accent)] scale-105'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                    aria-label={bn ? av.labelBn : av.labelEn}
                  >
                    <img src={av.url} alt={av.labelEn} className="w-full h-full object-cover object-top" />
                  </button>
                ))}
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold glass-subtle text-[var(--text-primary)] hover:bg-[var(--accent-soft)] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{compressingKey === 'avatar' ? '...' : t.tutorDash.uploadAvatar}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], 'avatar')}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="glass-subtle rounded-xl px-4 py-3 text-xs font-medium text-[var(--accent)]">
              {t.tutorDash.collegeNotice}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="t-name" className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.fullName} *
                </label>
                <input
                  id="t-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
                />
                {errors.name && <p className="text-xs text-red-600 dark:text-red-400">{errors.name}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="t-phone" className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.mobile} *
                </label>
                <input
                  id="t-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)]"
                />
                {errors.phone && <p className="text-xs text-red-600 dark:text-red-400">{errors.phone}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="t-year" className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.year} *
                </label>
                <select
                  id="t-year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
                >
                  {CMC_YEARS.map((y) => (
                    <option key={y.value} value={y.value}>
                      {bn ? y.bn : y.en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="t-course" className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.course} *
                </label>
                <select
                  id="t-course"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
                >
                  {CMC_COURSES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {bn ? c.bn : c.en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="t-batch" className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.batch}
                </label>
                <input
                  id="t-batch"
                  type="text"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  placeholder="CMC-63"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="t-birth" className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.birthYear} *
                </label>
                <input
                  id="t-birth"
                  type="number"
                  min={1980}
                  max={2012}
                  value={birthYear}
                  onChange={(e) => setBirthYear(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)]"
                />
                {errors.birthYear && (
                  <p className="text-xs text-red-600 dark:text-red-400">{errors.birthYear}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="t-gender" className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.gender}
                </label>
                <select
                  id="t-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
                >
                  <option value="male">{bn ? 'পুরুষ' : 'Male'}</option>
                  <option value="female">{bn ? 'মহিলা' : 'Female'}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="t-salary" className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.expectedSalary}
                </label>
                <input
                  id="t-salary"
                  type="number"
                  min={0}
                  max={100000}
                  value={expectedSalary}
                  onChange={(e) => setExpectedSalary(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium text-[var(--text-primary)] block">
                {t.tutorDash.subjects} *
              </span>
              <div className="flex flex-wrap gap-2">
                {SUBJECT_OPTIONS.map((subj) => {
                  const active = subjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleItem(subjects, subj, setSubjects, 12)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : 'glass-subtle text-[var(--text-secondary)] border-[var(--border-glass)]'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
              {errors.subjects && <p className="text-xs text-red-600 dark:text-red-400">{errors.subjects}</p>}
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium text-[var(--text-primary)] block">
                {t.tutorDash.preferredAreas}
              </span>
              <div className="flex flex-wrap gap-2">
                {CHATTOGRAM_AREAS.map((a) => {
                  const active = preferredAreas.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleItem(preferredAreas, a, setPreferredAreas, 10)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                          : 'glass-subtle text-[var(--text-secondary)] border-[var(--border-glass)]'
                      }`}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="t-exp" className="text-sm font-medium text-[var(--text-primary)]">
                {t.tutorDash.experience} *
              </label>
              <textarea
                id="t-exp"
                rows={3}
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              />
              {errors.experience && (
                <p className="text-xs text-red-600 dark:text-red-400">{errors.experience}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="t-bio" className="text-sm font-medium text-[var(--text-primary)]">
                {t.tutorDash.bio}
              </label>
              <textarea
                id="t-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {t.tutorDash.docsTitle}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">{t.tutorDash.docsSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="glass-subtle rounded-2xl p-4 space-y-3">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.studentIdLabel}
                </p>
                {studentIdImage && (
                  <div className="space-y-1">
                    <img
                      src={studentIdImage}
                      alt="Uploaded CMC Student ID"
                      className="w-full h-36 object-cover rounded-xl border border-[var(--border-glass)]"
                    />
                    <p className="text-xs font-mono-nums text-[var(--accent)]">
                      {t.tutorDash.uploaded} ({formatBytes(estimateDataUrlBytes(studentIdImage))})
                    </p>
                  </div>
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold glass-panel text-[var(--text-primary)] cursor-pointer hover:bg-[var(--accent-soft)]">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{compressingKey === 'studentId' ? '...' : t.tutorDash.uploadBtn}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], 'studentId')}
                  />
                </label>
                {errors.studentIdImage && (
                  <p className="text-xs text-red-600 dark:text-red-400">{errors.studentIdImage}</p>
                )}
              </div>

              <div className="glass-subtle rounded-2xl p-4 space-y-3">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {t.tutorDash.nidLabel}
                </p>
                {nidImage && (
                  <div className="space-y-1">
                    <img
                      src={nidImage}
                      alt="Uploaded NID card"
                      className="w-full h-36 object-cover rounded-xl border border-[var(--border-glass)]"
                    />
                    <p className="text-xs font-mono-nums text-[var(--accent)]">
                      {t.tutorDash.uploaded} ({formatBytes(estimateDataUrlBytes(nidImage))})
                    </p>
                  </div>
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold glass-panel text-[var(--text-primary)] cursor-pointer hover:bg-[var(--accent-soft)]">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{compressingKey === 'nid' ? '...' : t.tutorDash.uploadBtn}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], 'nid')}
                  />
                </label>
                {errors.nidImage && (
                  <p className="text-xs text-red-600 dark:text-red-400">{errors.nidImage}</p>
                )}
              </div>
            </div>
          </div>

          {errors.submit && <p className="text-xs text-red-600 dark:text-red-400">{errors.submit}</p>}

          <button
            type="submit"
            disabled={saving}
            className="btn-glass-primary px-7 py-3 rounded-2xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {saving ? t.tutorDash.saving : t.tutorDash.saveBtn}
          </button>
        </form>
      )}

      {tab === 'apps' && (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[var(--text-secondary)]">
              {t.tutorDash.noApps}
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
              const guardianTelHref = toTelHref(app.guardianPhoneShared);

              return (
                <article key={app.id} className="glass-panel list-card-perf rounded-2xl p-4 sm:p-5 space-y-4 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                        {app.tuitionTitle}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        {isAccepted
                          ? t.guardianDash.acceptedLabel
                          : app.status === 'declined'
                          ? bn
                            ? 'ডিক্লাইনড — টিউশনটি হাইড হয়েছে'
                            : 'Declined — hidden from board'
                          : t.guardianDash.pendingLabel}
                      </p>
                    </div>

                    {isAccepted && !app.tutorPhoneShared && tutorDoc?.phone && (
                      <button
                        type="button"
                        onClick={() => onSharePhone(app, tutorDoc.phone)}
                        className="btn-glass-3d inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.tutorDash.sharePhoneBtn}</span>
                      </button>
                    )}
                  </div>

                  {/* 24h Contact Window Timer */}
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
                          onClick={() => void onConfirmContact(app)}
                          className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-[var(--accent)] text-white cursor-pointer"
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

                  {/* Full Guardian Requirement Profile + Call Button on Accept */}
                  {isAccepted && (
                    <div className="glass-subtle rounded-2xl p-4 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-[var(--accent)]">
                            {bn ? 'গার্ডিয়ানের নম্বর' : 'Guardian Phone'}
                          </p>
                          <p className="font-mono-nums text-base font-bold text-[var(--text-primary)]">
                            {app.guardianPhoneShared || (bn ? 'পাওয়া যায়নি' : 'Not available')}
                          </p>
                        </div>

                        {guardianTelHref && (
                          <a
                            href={guardianTelHref}
                            onClick={() => {
                              if (!app.contactConfirmed) {
                                void onConfirmContact(app);
                              }
                            }}
                            className="btn-glass-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold"
                          >
                            <PhoneCall className="w-4 h-4" aria-hidden="true" />
                            <span>{bn ? 'কল করুন' : 'Call Now'}</span>
                          </a>
                        )}
                      </div>

                      {app.guardianAddressShared && (
                        <p className="pt-2 border-t border-[var(--border-glass)]">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {bn ? 'ঠিকানা: ' : 'Address: '}
                          </span>
                          <span className="text-[var(--text-secondary)]">
                            {app.guardianAddressShared}
                          </span>
                        </p>
                      )}

                      {(app.tuitionClass ||
                        app.tuitionArea ||
                        app.tuitionSalary ||
                        (app.tuitionSubjects && app.tuitionSubjects.length > 0)) && (
                        <div className="pt-2 border-t border-[var(--border-glass)] grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[var(--text-secondary)]">
                          {app.tuitionClass && (
                            <p>
                              <span className="font-semibold text-[var(--text-primary)]">
                                {bn ? 'শ্রেণি: ' : 'Class: '}
                              </span>
                              {app.tuitionClass}
                              {app.tuitionCurriculum ? ` (${app.tuitionCurriculum})` : ''}
                            </p>
                          )}
                          {app.tuitionArea && (
                            <p>
                              <span className="font-semibold text-[var(--text-primary)]">
                                {bn ? 'এলাকা: ' : 'Area: '}
                              </span>
                              {app.tuitionArea}
                              {app.tuitionAddressHint ? `, ${app.tuitionAddressHint}` : ''}
                            </p>
                          )}
                          {app.tuitionSubjects && app.tuitionSubjects.length > 0 && (
                            <p>
                              <span className="font-semibold text-[var(--text-primary)]">
                                {bn ? 'বিষয়: ' : 'Subjects: '}
                              </span>
                              {app.tuitionSubjects.join(', ')}
                            </p>
                          )}
                          {typeof app.tuitionSalary === 'number' && app.tuitionSalary > 0 && (
                            <p className="font-mono-nums">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {bn ? 'সম্মানী: ' : 'Salary: '}
                              </span>
                              {formatCurrencyBDT(app.tuitionSalary, lang)}
                            </p>
                          )}
                          {app.tuitionDaysPerWeek && (
                            <p>
                              <span className="font-semibold text-[var(--text-primary)]">
                                {bn ? 'সময়সূচি: ' : 'Schedule: '}
                              </span>
                              {app.tuitionDaysPerWeek} {t.tuitionBoard.daysWeek}
                              {app.tuitionDuration ? ` · ${app.tuitionDuration}` : ''}
                            </p>
                          )}
                          {app.tuitionGenderPref && (
                            <p>
                              <span className="font-semibold text-[var(--text-primary)]">
                                {bn ? 'টিউটর পছন্দ: ' : 'Pref: '}
                              </span>
                              {app.tuitionGenderPref}
                            </p>
                          )}
                          {app.tuitionNotes && (
                            <p className="sm:col-span-2">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {bn ? 'নোট: ' : 'Notes: '}
                              </span>
                              {app.tuitionNotes}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
