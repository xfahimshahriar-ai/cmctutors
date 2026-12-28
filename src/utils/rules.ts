import { ApplicationStatus, Gender, GenderPreference, Language } from '../types';

export const CMC_COLLEGE_NAME = 'Chittagong Medical College' as const;
export const ADMIN_EMAILS = ['dontofahim@gmail.com', 'fahiim.shahriiar@gmail.com'] as const;
export const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface MinimalApplication {
  id: string;
  status: ApplicationStatus;
  createdAtMs: number;
  tuitionTitle?: string;
}

export interface CooldownState {
  locked: boolean;
  remainingMs: number;
  untilMs: number;
  reason: 'ready' | 'active_24h' | 'declined_reset';
  activeApplication: MinimalApplication | null;
}

export function normalizeBdPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) {
    return '0' + digits.slice(3);
  }
  return digits;
}

export function isValidBdPhone(raw: string): boolean {
  const normalized = normalizeBdPhone(raw);
  return /^01[3-9]\d{8}$/.test(normalized);
}

export function computeCooldownState(
  applications: MinimalApplication[],
  explicitCooldownUntilMs: number,
  nowMs: number
): CooldownState {
  const sorted = [...applications].sort((a, b) => b.createdAtMs - a.createdAtMs);
  const latest = sorted[0] ?? null;

  // If the most recent application was declined by the guardian, unlock immediately.
  if (latest && latest.status === 'declined') {
    return {
      locked: false,
      remainingMs: 0,
      untilMs: 0,
      reason: 'declined_reset',
      activeApplication: null,
    };
  }

  let candidateUntil = explicitCooldownUntilMs > 0 ? explicitCooldownUntilMs : 0;
  let activeApp: MinimalApplication | null = null;

  if (latest && (latest.status === 'pending' || latest.status === 'accepted')) {
    const appExpiry = latest.createdAtMs + COOLDOWN_MS;
    if (appExpiry > candidateUntil) {
      candidateUntil = appExpiry;
    }
    if (appExpiry > nowMs) {
      activeApp = latest;
    }
  }

  if (candidateUntil > nowMs) {
    return {
      locked: true,
      remainingMs: candidateUntil - nowMs,
      untilMs: candidateUntil,
      reason: 'active_24h',
      activeApplication: activeApp ?? latest,
    };
  }

  return {
    locked: false,
    remainingMs: 0,
    untilMs: 0,
    reason: 'ready',
    activeApplication: null,
  };
}

export function formatRemainingTime(remainingMs: number): string {
  const safe = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function formatCurrencyBDT(amount: number, lang: Language): string {
  const formatted = amount.toLocaleString('en-US');
  return lang === 'bn' ? `৳${formatted}/মাস` : `BDT ${formatted}/mo`;
}

export function maskPhoneUntilAccepted(phone: string, accepted: boolean): string {
  if (accepted && phone.trim().length > 0) {
    return phone;
  }
  return '•••••••••••';
}

export function detectTripleClick(
  previousTimestamps: number[],
  nowMs: number,
  windowMs = 1500
): { triggered: boolean; timestamps: number[] } {
  const recent = [...previousTimestamps, nowMs].filter((t) => nowMs - t <= windowMs);
  if (recent.length >= 3) {
    return { triggered: true, timestamps: [] };
  }
  return { triggered: false, timestamps: recent };
}

export function isAuthorizedAdminEmail(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined
): boolean {
  if (!email || !emailVerified) return false;
  const normalized = email.trim().toLowerCase();
  return (ADMIN_EMAILS as readonly string[]).includes(normalized);
}

export interface TutorValidationInput {
  name: string;
  phone: string;
  year: string;
  batch: string;
  course: string;
  subjects: string[];
  experience: string;
  birthYear: number;
  studentIdImage: string;
  nidImage: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateTutorProfileInput(
  input: TutorValidationInput,
  lang: Language
): ValidationResult {
  const errors: Record<string, string> = {};
  const bn = lang === 'bn';

  if (input.name.trim().length < 2) {
    errors.name = bn ? 'পূর্ণ নাম লিখুন।' : 'Enter your full name.';
  }
  if (!isValidBdPhone(input.phone)) {
    errors.phone = bn
      ? 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)।'
      : 'Enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).';
  }
  if (!input.year.trim()) {
    errors.year = bn ? 'বর্ষ নির্বাচন করুন।' : 'Select your academic year.';
  }
  if (!input.course.trim()) {
    errors.course = bn ? 'কোর্স নির্বাচন করুন।' : 'Select your course.';
  }
  if (input.subjects.length === 0) {
    errors.subjects = bn ? 'অন্তত ১টি পড়ানোর বিষয় নির্বাচন করুন।' : 'Select at least one subject.';
  }
  if (input.experience.trim().length < 10) {
    errors.experience = bn
      ? 'অন্তত ১০ অক্ষরে আপনার পড়ানোর অভিজ্ঞতা লিখুন।'
      : 'Describe your teaching experience (min 10 characters).';
  }
  if (!Number.isFinite(input.birthYear) || input.birthYear < 1980 || input.birthYear > 2012) {
    errors.birthYear = bn
      ? 'সঠিক জন্ম সাল দিন (১৯৮০–২০১২)।'
      : 'Enter a valid birth year (1980–2012).';
  }
  if (!input.studentIdImage || input.studentIdImage.length < 20) {
    errors.studentIdImage = bn
      ? 'সিএমসি স্টুডেন্ট আইডি কার্ড অথবা প্রমাণপত্র আপলোড করা বাধ্যতামূলক।'
      : 'Student ID card or university proof upload is mandatory.';
  }
  if (!input.nidImage || input.nidImage.length < 20) {
    errors.nidImage = bn
      ? 'এনআইডি কার্ড আপলোড করা বাধ্যতামূলক।'
      : 'NID card upload is mandatory.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export interface TuitionValidationInput {
  title: string;
  studentClass: string;
  curriculum: string;
  subjects: string[];
  area: string;
  daysPerWeek: number;
  salary: number;
  guardianPhone: string;
}

export function validateTuitionPostInput(
  input: TuitionValidationInput,
  lang: Language
): ValidationResult {
  const errors: Record<string, string> = {};
  const bn = lang === 'bn';

  if (input.title.trim().length < 5) {
    errors.title = bn ? 'টিউশনের সংক্ষিপ্ত শিরোনাম লিখুন।' : 'Enter a short tuition title.';
  }
  if (!input.studentClass.trim()) {
    errors.studentClass = bn ? 'শ্রেণি নির্বাচন করুন।' : 'Select the student class.';
  }
  if (!input.curriculum.trim()) {
    errors.curriculum = bn ? 'মাধ্যম নির্বাচন করুন।' : 'Select the curriculum.';
  }
  if (input.subjects.length === 0) {
    errors.subjects = bn ? 'অন্তত ১টি বিষয় নির্বাচন করুন।' : 'Select at least one subject.';
  }
  if (!input.area.trim()) {
    errors.area = bn ? 'চট্টগ্রামের এলাকা নির্বাচন করুন।' : 'Select an area in Chattogram.';
  }
  if (!Number.isFinite(input.daysPerWeek) || input.daysPerWeek < 1 || input.daysPerWeek > 7) {
    errors.daysPerWeek = bn ? 'সপ্তাহে ১ থেকে ৭ দিন হতে হবে।' : 'Days per week must be 1–7.';
  }
  if (!Number.isFinite(input.salary) || input.salary < 500 || input.salary > 200000) {
    errors.salary = bn
      ? 'সম্মানী ৫০০ থেকে ২,০০,০০০ টাকার মধ্যে দিন।'
      : 'Salary must be between BDT 500 and 200,000.';
  }
  if (!isValidBdPhone(input.guardianPhone)) {
    errors.guardianPhone = bn
      ? 'সঠিক যোগাযোগের মোবাইল নম্বর দিন।'
      : 'Enter a valid Bangladesh phone number.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function matchesGenderPreference(pref: GenderPreference, tutorGender: Gender): boolean {
  if (pref === 'any') return true;
  return pref === tutorGender;
}

export interface TuitionAvailabilityLike {
  id: string;
  status: 'open' | 'matched' | 'closed';
  contactWindowUntilMs?: number;
  contactConfirmed?: boolean;
}

export function isTuitionAvailableForApply(
  tuition: TuitionAvailabilityLike,
  nowMs: number
): boolean {
  if (tuition.status === 'open') return true;
  if (
    tuition.status === 'matched' &&
    !tuition.contactConfirmed &&
    typeof tuition.contactWindowUntilMs === 'number' &&
    tuition.contactWindowUntilMs > 0 &&
    nowMs >= tuition.contactWindowUntilMs
  ) {
    return true;
  }
  return false;
}

export function isContactWindowExpired(
  app: {
    status: ApplicationStatus;
    contactWindowUntilMs?: number;
    contactConfirmed?: boolean;
  },
  nowMs: number
): boolean {
  return (
    app.status === 'accepted' &&
    !app.contactConfirmed &&
    typeof app.contactWindowUntilMs === 'number' &&
    app.contactWindowUntilMs > 0 &&
    nowMs >= app.contactWindowUntilMs
  );
}

export function getVisibleTuitionsForTutor<T extends TuitionAvailabilityLike>(
  tuitions: T[],
  applications: { tuitionId: string; status: ApplicationStatus }[],
  nowMs: number
): T[] {
  const declinedIds = new Set(
    applications.filter((a) => a.status === 'declined').map((a) => a.tuitionId)
  );
  return tuitions.filter(
    (job) => !declinedIds.has(job.id) && isTuitionAvailableForApply(job, nowMs)
  );
}

export function toTelHref(rawPhone: string): string {
  const normalized = normalizeBdPhone(rawPhone);
  if (!/^01[3-9]\d{8}$/.test(normalized)) {
    const digits = rawPhone.replace(/\D/g, '');
    return digits.length >= 6 ? `tel:${digits}` : '';
  }
  return `tel:+88${normalized}`;
}

export const PUBLIC_SITE_URL = 'https://cmc-tutors.vercel.app' as const;

export function buildTuitionShareUrl(tuitionId: string): string {
  const safeId = encodeURIComponent(tuitionId.trim());
  return `${PUBLIC_SITE_URL}/?tuition=${safeId}`;
}

export function buildApplicationShareUrl(applicationId: string, guardianPhoneKey: string): string {
  const safeApp = encodeURIComponent(applicationId.trim());
  const safeKey = encodeURIComponent(guardianPhoneKey.trim());
  return `${PUBLIC_SITE_URL}/?app=${safeApp}&g=${safeKey}`;
}

export interface DeepLinkParams {
  tuitionId: string | null;
  applicationId: string | null;
  guardianPhoneKey: string | null;
}

export function parseDeepLinkParams(search: string): DeepLinkParams {
  const params = new URLSearchParams(search);
  const idPattern = /^[a-zA-Z0-9_-]{1,128}$/;
  const gKeyPattern = /^g_[a-f0-9]{32}$/;

  const rawTuition = params.get('tuition')?.trim() ?? '';
  const rawApp = params.get('app')?.trim() ?? '';
  const rawG = params.get('g')?.trim() ?? '';

  return {
    tuitionId: idPattern.test(rawTuition) ? rawTuition : null,
    applicationId: idPattern.test(rawApp) ? rawApp : null,
    guardianPhoneKey: gKeyPattern.test(rawG) ? rawG : null,
  };
}


