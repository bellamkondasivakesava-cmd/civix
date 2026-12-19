import React from 'react';
import {
  Volume2,
  Eye,
  Languages,
  Mic,
  BellRing,
  RotateCcw,
  CheckCircle2,
  Keyboard,
} from 'lucide-react';
import { CitizenShell } from '../components/CitizenShell';
import { useApp } from '../context/AppContext';
import { LANGUAGE_META } from '../i18n/translations';
import type { LanguageCode } from '../types';

export const AccessibilitySettingsView: React.FC = () => {
  const {
    userProfile,
    language,
    setLanguage,
    t,
    updateAccessibilityPrefs,
    resetAccessibilityPrefs,
    speakText,
    showToast,
  } = useApp();

  const toggleBool = (
    key:
      | 'highContrast'
      | 'reduceMotion'
      | 'voiceFirst'
      | 'audioReadouts'
      | 'simplifiedDensity'
      | 'hazardAudioChime'
      | 'smsFallback',
  ) => {
    void updateAccessibilityPrefs({ [key]: !userProfile[key] });
  };

  return (
    <CitizenShell
      pageTitle={t.accPageTitle}
      pageSubtitle={t.accPageSubtitle}
      headerRight={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void resetAccessibilityPrefs()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.accResetDefaults}</span>
          </button>
          <button
            type="button"
            onClick={() => showToast('All accessibility preferences saved.', 'success')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-civic-green hover:bg-green-700 text-white text-xs font-bold cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{t.accSavePrefs}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Live WCAG Preview Banner */}
        <div className="bg-gradient-to-r from-royal-blue via-indigo-700 to-electric-purple text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-white/20 text-[11px] font-bold uppercase tracking-wider">
              {t.accLivePreview}
            </div>
            <h2 className="font-heading text-xl font-extrabold">
              {t.accInclusiveHeading}
            </h2>
            <p className="text-sm text-blue-100 max-w-2xl">
              Text Scale {userProfile.textScale}% • High Contrast{' '}
              {userProfile.highContrast ? 'ON' : 'OFF'} • Reduced Motion{' '}
              {userProfile.reduceMotion ? 'ON' : 'OFF'} • {LANGUAGE_META[language].nativeLabel} ({language.toUpperCase()})
            </p>
          </div>
          <button
            type="button"
            onClick={() => speakText(LANGUAGE_META[language].sampleGreeting, language)}
            className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-blue-50 shadow-sm cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-royal-blue" />
            <span>{t.accTestReadout}</span>
          </button>
        </div>

        {/* 2x2 Inclusive Settings Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Card 1: Visual & Reading Comfort */}
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-royal-blue/10 text-royal-blue flex items-center justify-center">
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-base font-bold">Visual & Reading Comfort</h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Changes apply across the entire CivicFix portal immediately
                </p>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold mb-2">Interface Text Scale</div>
              <div className="grid grid-cols-3 gap-2">
                {([100, 115, 130] as const).map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => void updateAccessibilityPrefs({ textScale: scale })}
                    className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      userProfile.textScale === scale
                        ? 'bg-royal-blue text-white border-royal-blue'
                        : 'border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {scale}% {scale === 100 ? '(Default)' : scale === 115 ? '(Large)' : '(XL)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {[
                {
                  key: 'highContrast' as const,
                  title: 'High Contrast Mode (WCAG AAA)',
                  desc: 'Boosts borders, focus outlines, and text legibility in bright outdoor sunlight.',
                },
                {
                  key: 'reduceMotion' as const,
                  title: 'Reduce Motion & Animations',
                  desc: 'Disables non-essential transitions and animated effects.',
                },
                {
                  key: 'simplifiedDensity' as const,
                  title: 'Simplified Reading Density',
                  desc: 'Expands tap targets and spacing for effortless mobile touch control.',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-bold">{item.title}</div>
                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.desc}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={userProfile[item.key]}
                    onChange={() => toggleBool(item.key)}
                    className="w-5 h-5 accent-royal-blue cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Card 2: Language & Regional Localization */}
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-electric-purple/10 text-electric-purple flex items-center justify-center">
                <Languages className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-base font-bold">{t.accRegionalHeading}</h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.accRegionalSub}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    code: 'en',
                    name: 'English (India)',
                    sample: 'Report civic issues and verify municipal repairs transparently.',
                  },
                  {
                    code: 'te',
                    name: 'తెలుగు (Telugu)',
                    sample: 'పౌర సమస్యలను నివేదించండి మరియు మరమ్మత్తులను నిర్ధారించండి.',
                  },
                  {
                    code: 'hi',
                    name: 'हिंदी (Hindi)',
                    sample: 'नागरिक समस्याओं की रिपोर्ट करें और मरम्मत को सत्यापित करें।',
                  },
                ] as { code: LanguageCode; name: string; sample: string }[]
              ).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => void setLanguage(lang.code)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    language === lang.code
                      ? 'border-electric-purple bg-electric-purple/10'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-electric-purple/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{lang.name}</span>
                    {language === lang.code && (
                      <CheckCircle2 className="w-4 h-4 text-electric-purple" />
                    )}
                  </div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    {lang.sample}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Card 3: Voice & Audio Assistance */}
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-civic-green/10 text-civic-green flex items-center justify-center">
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-base font-bold">Voice-First & Screen Reader</h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Hands-free civic reporting and spoken status confirmations
                </p>
              </div>
            </div>

            {[
              {
                key: 'voiceFirst' as const,
                title: 'Voice-First Reporting Shortcut',
                desc: 'Highlights multilingual speech capture as the default complaint entry.',
              },
              {
                key: 'audioReadouts' as const,
                title: 'Spoken Ticket & Status Readouts',
                desc: 'Enables Web Speech API voice playback on transcripts and verification banners.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold">{item.title}</div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.desc}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={userProfile[item.key]}
                  onChange={() => toggleBool(item.key)}
                  className="w-5 h-5 accent-civic-green cursor-pointer"
                />
              </label>
            ))}
          </div>

          {/* Card 4: Alerts & Keyboard Shortcuts */}
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-alert/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-base font-bold">Emergency Alerts & Keyboard Access</h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Redundant delivery channels and zero-mouse quick navigation
                </p>
              </div>
            </div>

            {[
              {
                key: 'hazardAudioChime' as const,
                title: 'Audible Ward Emergency Chime',
                desc: 'Plays a distinct alert tone when a critical hazard is logged near your ward.',
              },
              {
                key: 'smsFallback' as const,
                title: 'Low-Bandwidth SMS Fallback',
                desc: 'Sends ticket status updates over SMS when mobile data connectivity drops.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold">{item.title}</div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.desc}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={userProfile[item.key]}
                  onChange={() => toggleBool(item.key)}
                  className="w-5 h-5 accent-royal-blue cursor-pointer"
                />
              </label>
            ))}

            <div className="p-3.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <Keyboard className="w-4 h-4 text-royal-blue" />
                Active Shortcuts
              </span>
              <div className="flex items-center gap-2 font-mono">
                <span className="px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high font-bold">
                  R = Report
                </span>
                <span className="px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high font-bold">
                  V = Voice
                </span>
                <span className="px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high font-bold">
                  E = Emergency
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CitizenShell>
  );
};
