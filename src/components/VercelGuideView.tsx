import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppView, Language } from '../types';
import { getCopy } from '../i18n/translations';

interface VercelGuideViewProps {
  lang: Language;
  onNavigate: (view: AppView) => void;
}

export const VercelGuideView: React.FC<VercelGuideViewProps> = ({ lang, onNavigate }) => {
  const t = getCopy(lang);
  const bn = lang === 'bn';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.nav.home}</span>
      </button>

      <div className="glass-panel-strong rounded-3xl p-7 sm:p-10 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t.deploy.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">{t.deploy.subtitle}</p>
        </div>

        <ol className="space-y-5 text-sm text-[var(--text-secondary)] leading-relaxed list-decimal list-inside">
          <li className="space-y-2">
            <span className="font-semibold text-[var(--text-primary)]">
              {bn ? 'GitHub-এ কোড পুশ করুন' : 'Push this project to GitHub'}
            </span>
            <pre className="glass-subtle rounded-xl p-4 overflow-x-auto text-xs font-mono-nums text-[var(--text-primary)]">
{`git init
git add .
git commit -m "Initial Omega Tuition Media CMC Tutors"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/omega-cmc-tutors.git
git push -u origin main`}
            </pre>
          </li>

          <li>
            <span className="font-semibold text-[var(--text-primary)]">
              {bn ? 'Vercel-এ ইম্পোর্ট করুন' : 'Import repository in Vercel'}
            </span>
            <p className="mt-1 pl-4">
              {bn
                ? 'vercel.com এ গিয়ে "Add New → Project" ক্লিক করে আপনার GitHub রিপোজিটরি সিলেক্ট করুন। Build Command হিসেবে npm run build এবং Output Directory হিসেবে dist অটোমেটিক সেট থাকবে (SPA রিফ্রেশের জন্য vercel.json আগেই যুক্ত করা হয়েছে)।'
                : 'Open vercel.com, select "Add New → Project", and import your GitHub repository. Keep Build Command as "npm run build" and Output Directory as "dist". A vercel.json SPA rewrite file is already included.'}
            </p>
          </li>

          <li>
            <span className="font-semibold text-[var(--text-primary)]">
              {bn ? 'Firebase Authorized Domain যুক্ত করুন' : 'Add your Vercel domain in Firebase Auth'}
            </span>
            <p className="mt-1 pl-4">
              {bn
                ? 'Firebase Console → Authentication → Settings → Authorized Domains এ গিয়ে cmc-tutors.vercel.app যোগ করুন, যাতে Google Login নির্বিঘ্নে কাজ করে।'
                : 'In Firebase Console → Authentication → Settings → Authorized Domains, add cmc-tutors.vercel.app so Google Sign-In works seamlessly.'}
            </p>
          </li>

          <li>
            <span className="font-semibold text-[var(--text-primary)]">
              {bn ? 'অ্যাডমিন প্যানেল ও নিরাপত্তা যাচাই' : 'Open Admin Panel & Review Security Rules'}
            </span>
            <p className="mt-1 pl-4">
              {bn
                ? 'সাইটের একদম নিচে ফুটারের © চিহ্নে দ্রুত ৩ বার ক্লিক করলে অ্যাডমিন প্যানেল ওপেন হবে। সর্বজনীন লঞ্চের আগে firestore.rules ফাইলটি Firebase Console থেকে রিভিউ করে নিন।'
                : 'Click the © symbol in the footer 3 times rapidly to open the Admin Panel. Always review firestore.rules before scaling publicly.'}
            </p>
          </li>
        </ol>
      </div>
    </div>
  );
};
