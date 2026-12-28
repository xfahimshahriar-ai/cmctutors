import React, { useRef } from 'react';
import { AppView, Language } from '../types';
import { getCopy } from '../i18n/translations';
import { detectTripleClick } from '../utils/rules';

interface FooterProps {
  lang: Language;
  onNavigate: (view: AppView) => void;
  onTriggerAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ lang, onNavigate, onTriggerAdmin }) => {
  const clickTimestampsRef = useRef<number[]>([]);
  const t = getCopy(lang);

  const handleCopyrightClick = () => {
    const result = detectTripleClick(clickTimestampsRef.current, Date.now());
    clickTimestampsRef.current = result.timestamps;
    if (result.triggered) {
      onTriggerAdmin();
    }
  };

  return (
    <footer className="mt-16 border-t border-[var(--border-glass)] glass-panel border-x-0 border-b-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[var(--text-secondary)]">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <button
            type="button"
            onClick={handleCopyrightClick}
            aria-label="Copyright Omega Tuition Media"
            className="btn-glass-3d inline-flex items-center justify-center w-8 h-8 rounded-full cursor-pointer font-medium select-none"
          >
            ©
          </button>
          <span className="font-mono-nums">2026</span>
          <span>{t.footer.rights}</span>
        </div>

        <div className="flex items-center gap-4 text-xs sm:text-sm">
          <span>{t.footer.cmcNote}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('deploy')}
            className="text-[var(--accent)] hover:underline font-medium cursor-pointer whitespace-nowrap"
          >
            {t.footer.deployGuide}
          </button>
        </div>
      </div>
    </footer>
  );
};
