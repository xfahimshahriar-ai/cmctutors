import React, { useEffect, useState } from 'react';
import { GraduationCap, Lock, Phone, ShieldCheck, UserPlus, Users, X } from 'lucide-react';
import { Gender, Language, UserRole } from '../types';
import { CMC_COURSES, CMC_YEARS, GENERATED_AVATARS } from '../data/seed';
import { isValidBdPhone } from '../utils/rules';
import { isValidPin } from '../utils/cryptoAuth';

interface AuthModalProps {
  open: boolean;
  defaultRole: UserRole;
  lang: Language;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onTutorLogin: (phone: string, pin: string) => Promise<void>;
  onTutorRegister: (params: {
    phone: string;
    pin: string;
    name: string;
    year: string;
    batch: string;
    course: string;
    gender: Gender;
    photoUrl: string;
  }) => Promise<void>;
  onGuardianLogin: (phone: string, pin: string) => Promise<void>;
  onGuardianRegister: (params: {
    phone: string;
    pin: string;
    name: string;
  }) => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  defaultRole,
  lang,
  loading,
  error,
  onClose,
  onTutorLogin,
  onTutorRegister,
  onGuardianLogin,
  onGuardianRegister,
}) => {
  const bn = lang === 'bn';
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [name, setName] = useState('');
  const [year, setYear] = useState(CMC_YEARS[2].value);
  const [batch, setBatch] = useState('CMC-63');
  const [course, setCourse] = useState(CMC_COURSES[0].value);
  const [gender, setGender] = useState<Gender>('male');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setRole(defaultRole);
      setLocalError(null);
    }
  }, [open, defaultRole]);

  if (!open) return null;

  const displayError = localError || error;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!isValidBdPhone(phone)) {
      setLocalError(
        bn
          ? 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)।'
          : 'Enter a valid BD mobile number (01XXXXXXXXX).'
      );
      return;
    }

    if (!isValidPin(pin)) {
      setLocalError(bn ? '৪–৬ সংখ্যার পিন দিন।' : 'Enter a 4–6 digit PIN.');
      return;
    }

    if (mode === 'login') {
      if (role === 'tutor') {
        await onTutorLogin(phone, pin);
      } else {
        await onGuardianLogin(phone, pin);
      }
      setPin('');
      return;
    }

    if (name.trim().length < 2) {
      setLocalError(bn ? 'পূর্ণ নাম লিখুন।' : 'Enter your full name.');
      return;
    }
    if (pin !== confirmPin) {
      setLocalError(bn ? 'পিন দুটি মেলেনি।' : 'PINs do not match.');
      return;
    }

    if (role === 'guardian') {
      await onGuardianRegister({ phone, pin, name });
    } else {
      const defaultAvatar =
        gender === 'female' ? GENERATED_AVATARS[1].url : GENERATED_AVATARS[0].url;
      await onTutorRegister({
        phone,
        pin,
        name,
        year,
        batch,
        course,
        gender,
        photoUrl: defaultAvatar,
      });
    }
    setPin('');
    setConfirmPin('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 sm:backdrop-blur-sm overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="glass-panel-strong w-full max-w-md rounded-3xl p-5 sm:p-7 space-y-4 relative max-h-[92dvh] overflow-y-auto overscroll-contain">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="btn-glass-3d absolute top-4 right-4 w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 pr-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
            {role === 'tutor' ? (
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Users className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {role === 'tutor'
                ? bn
                  ? 'সিএমসি টিউটর'
                  : 'CMC Tutor'
                : bn
                ? 'গার্ডিয়ান / স্টুডেন্ট'
                : 'Guardian / Student'}
            </span>
          </div>
          <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {mode === 'login'
              ? bn
                ? 'লগইন করুন'
                : 'Sign In'
              : bn
              ? 'নতুন অ্যাকাউন্ট'
              : 'Create Account'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {bn ? 'মোবাইল ও ৪–৬ সংখ্যার পিন।' : 'Mobile number & 4–6 digit PIN.'}
          </p>
        </div>

        {/* Role Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl glass-subtle">
          <button
            type="button"
            onClick={() => {
              setRole('tutor');
              setLocalError(null);
            }}
            className={`py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
              role === 'tutor'
                ? 'btn-glass-primary'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {bn ? 'টিউটর' : 'Tutor'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('guardian');
              setLocalError(null);
            }}
            className={`py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
              role === 'guardian'
                ? 'btn-glass-primary'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {bn ? 'গার্ডিয়ান' : 'Guardian'}
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl glass-subtle">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setLocalError(null);
            }}
            className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              mode === 'login'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {bn ? 'লগইন' : 'Login'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setLocalError(null);
            }}
            className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              mode === 'register'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {bn ? 'রেজিস্টার' : 'Register'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div className="space-y-1">
              <label htmlFor="auth-name" className="text-xs font-medium text-[var(--text-primary)]">
                {bn ? 'পূর্ণ নাম *' : 'Full Name *'}
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={bn ? 'নাম লিখুন' : 'Your name'}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="auth-phone" className="text-xs font-medium text-[var(--text-primary)]">
              {bn ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
            </label>
            <div className="relative">
              <Phone
                className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="auth-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm font-mono-nums glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="auth-pin" className="text-xs font-medium text-[var(--text-primary)]">
              {bn ? 'পিন (৪–৬ সংখ্যা) *' : 'PIN (4–6 digits) *'}
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="auth-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm font-mono-nums tracking-widest glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
          </div>

          {mode === 'register' && (
            <>
              <div className="space-y-1">
                <label htmlFor="auth-pin-confirm" className="text-xs font-medium text-[var(--text-primary)]">
                  {bn ? 'পিন নিশ্চিত *' : 'Confirm PIN *'}
                </label>
                <input
                  id="auth-pin-confirm"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="new-password"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-nums tracking-widest glass-subtle text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>

              {role === 'tutor' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="auth-year" className="text-xs font-medium text-[var(--text-primary)]">
                      {bn ? 'বর্ষ' : 'Year'}
                    </label>
                    <select
                      id="auth-year"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-xs glass-subtle text-[var(--text-primary)]"
                    >
                      {CMC_YEARS.map((y) => (
                        <option key={y.value} value={y.value}>
                          {bn ? y.bn : y.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="auth-course" className="text-xs font-medium text-[var(--text-primary)]">
                      {bn ? 'কোর্স' : 'Course'}
                    </label>
                    <select
                      id="auth-course"
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-xs glass-subtle text-[var(--text-primary)]"
                    >
                      {CMC_COURSES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {bn ? c.bn : c.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="auth-batch" className="text-xs font-medium text-[var(--text-primary)]">
                      {bn ? 'ব্যাচ' : 'Batch'}
                    </label>
                    <input
                      id="auth-batch"
                      type="text"
                      value={batch}
                      onChange={(e) => setBatch(e.target.value)}
                      placeholder="CMC-63"
                      className="w-full px-3 py-2 rounded-xl text-xs glass-subtle text-[var(--text-primary)]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="auth-gender" className="text-xs font-medium text-[var(--text-primary)]">
                      {bn ? 'লিঙ্গ' : 'Gender'}
                    </label>
                    <select
                      id="auth-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="w-full px-3 py-2 rounded-xl text-xs glass-subtle text-[var(--text-primary)]"
                    >
                      <option value="male">{bn ? 'পুরুষ' : 'Male'}</option>
                      <option value="female">{bn ? 'মহিলা' : 'Female'}</option>
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          {displayError && (
            <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl px-3.5 py-2.5">
              {displayError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-glass-primary w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {mode === 'register' && <UserPlus className="w-4 h-4" aria-hidden="true" />}
            <span>
              {loading
                ? '...'
                : mode === 'login'
                ? bn
                  ? 'লগইন'
                  : 'Sign In'
                : bn
                ? 'রেজিস্টার করুন'
                : 'Register'}
            </span>
          </button>
        </form>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-muted)] text-center">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{bn ? 'পিন এনক্রিপ্টেড অবস্থায় সংরক্ষিত।' : 'PIN stored encrypted.'}</span>
        </p>
      </div>
    </div>
  );
};
