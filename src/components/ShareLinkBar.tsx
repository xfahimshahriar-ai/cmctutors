import { useState } from 'react';
import { Check, Copy, Link2, Share2 } from 'lucide-react';
import { Language } from '../types';

interface ShareLinkBarProps {
  url: string;
  lang: Language;
  label?: string;
  compact?: boolean;
  onCopied?: (url: string) => void;
}

export function ShareLinkBar({
  url,
  lang,
  label,
  compact = false,
  onCopied,
}: ShareLinkBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onCopied?.(url);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: label || (lang === 'bn' ? 'ওমেগা টিউশন মিডিয়া' : 'Omega Tuition Media'),
          url,
        });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    await handleCopy();
  };

  if (compact) {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleCopy}
          title={lang === 'bn' ? 'লিংক কপি করুন' : 'Copy link'}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          {copied
            ? lang === 'bn'
              ? 'কপি হয়েছে'
              : 'Copied'
            : lang === 'bn'
              ? 'লিংক কপি'
              : 'Copy link'}
        </button>
        <button
          type="button"
          onClick={handleShare}
          title={lang === 'bn' ? 'শেয়ার করুন' : 'Share'}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
        >
          <Share2 className="h-3.5 w-3.5" />
          {lang === 'bn' ? 'শেয়ার' : 'Share'}
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-teal-200/80 bg-teal-50/70 p-3 dark:border-teal-800/70 dark:bg-teal-950/35">
      {label && (
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300">
          <Link2 className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 truncate rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {url}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied
              ? lang === 'bn'
                ? 'কপি হয়েছে'
                : 'Copied'
              : lang === 'bn'
                ? 'কপি'
                : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Share2 className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'শেয়ার' : 'Share'}
          </button>
        </div>
      </div>
    </div>
  );
}
