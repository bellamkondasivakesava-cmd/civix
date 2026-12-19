import React from 'react';
import { Languages } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LANGUAGE_LIST } from '../i18n/translations';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ compact = false }) => {
  const { language, setLanguage } = useApp();

  return (
    <div
      role="group"
      aria-label="Website language selector"
      className="inline-flex items-center gap-0.5 p-0.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low"
    >
      {!compact && (
        <span className="hidden xl:inline-flex items-center pl-2 pr-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <Languages className="w-3.5 h-3.5" />
        </span>
      )}
      {LANGUAGE_LIST.map((lang) => {
        const active = language === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => void setLanguage(lang.code)}
            aria-pressed={active}
            title={`Switch website & voice language to ${lang.englishName}`}
            className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-royal-blue text-white shadow-xs'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            {lang.shortLabel}
          </button>
        );
      })}
    </div>
  );
};
