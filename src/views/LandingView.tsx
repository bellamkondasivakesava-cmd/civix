import React, { useState } from 'react';
import {
  ShieldCheck,
  Camera,
  Mic,
  ScanEye,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Clock,
  Users,
  Building2,
  Sun,
  Moon,
  ChevronDown,
  AlertTriangle,
  Globe,
  Smartphone,
  Sparkles,
  Sliders,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STITCH_IMAGES } from '../data/seedData';
import { SafeImage } from '../components/SafeImage';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { OfflineSyncIndicator } from '../components/OfflineSyncIndicator';
import { PWAInstallButton } from '../components/PWAInstallButton';
import type { LanguageCode } from '../types';

const FAQS_BY_LANG: Record<LanguageCode, { q: string; a: string }[]> = {
  en: [
    {
      q: 'How does CivicFix AI verify that a repair was actually completed?',
      a: 'Every completed job requires geo-tagged before-and-after photography. Gemini Vision compares surface geometry, landmarks, and EXIF coordinates to produce a transparent confidence score, followed by official approval and citizen sign-off.',
    },
    {
      q: 'Can citizens report issues in Telugu or Hindi without typing?',
      a: 'Yes. Open Voice Report (or press V) to speak naturally in Telugu, Hindi, or English. The assistant transcribes, translates, structures, and routes your complaint automatically.',
    },
    {
      q: 'What if multiple neighbors report the same pothole or broken streetlight?',
      a: 'CivicFix AI automatically clusters duplicate reports within a 50-meter radius into a single primary issue, incrementing verified citizen support counts and accelerating municipal SLA priority.',
    },
    {
      q: 'Should I use CivicFix AI for life-threatening emergencies?',
      a: 'No. For active fires, violent crime, or medical emergencies, always dial 100, 101, or 108 immediately. CivicFix Emergency Alert Center is for urgent municipal infrastructure hazards like live cables, sinkholes, or open manholes.',
    },
  ],
  te: [
    {
      q: 'మరమ్మత్తు నిజంగా పూర్తయిందని సివిక్‌ఫిక్స్ AI ఎలా ధృవీకరిస్తుంది?',
      a: 'ప్రతి పూర్తయిన పనికి GPS ట్యాగ్ చేసిన ముందు-తర్వాత ఫోటోలు అవసరం. Gemini Vision రోడ్డు ఉపరితలం, ల్యాండ్‌మార్క్‌లు మరియు GPS కోఆర్డినేట్లను పోల్చి పారదర్శక స్కోరు ఇస్తుంది, ఆపై అధికారి మరియు పౌరుడి ఆమోదం ఉంటుంది.',
    },
    {
      q: 'పౌరులు టైప్ చేయకుండా తెలుగు లేదా హిందీలో ఫిర్యాదు చేయవచ్చా?',
      a: 'అవును. వాయిస్ ఫిర్యాదు (లేదా V కీ) తెరిచి తెలుగు, హిందీ లేదా ఇంగ్లీష్ లో సహజంగా మాట్లాడండి. AI వెంటనే అనువదించి మీ ఫిర్యాదును సంబంధిత విభాగానికి పంపుతుంది.',
    },
    {
      q: 'ఒకే గుంత లేదా వీధి దీపంపై పలువురు పొరుగువారు ఫిర్యాదు చేస్తే ఏమవుతుంది?',
      a: '50 మీటర్ల పరిధిలోని ఒకే రకమైన ఫిర్యాదులను సివిక్‌ఫిక్స్ AI ఒకే ప్రధాన టికెట్‌గా కలిపి, పౌర మద్దతు సంఖ్యను పెంచి త్వరిత పరిష్కారానికి ప్రాధాన్యత ఇస్తుంది.',
    },
    {
      q: 'ప్రాణాపాయ అత్యవసర పరిస్థితులకు సివిక్‌ఫిక్స్ AI వాడాలా?',
      a: 'కాదు. అగ్నిప్రమాదాలు లేదా వైద్య అత్యవసరాల కోసం వెంటనే 100, 101, లేదా 108 కు కాల్ చేయండి. సివిక్‌ఫిక్స్ అత్యవసర కేంద్రం రోడ్డు గుంతలు, తెరిచిన మ్యాన్‌హోల్స్, విద్యుత్ తీగల వంటి మున్సిపల్ ప్రమాదాల కోసం.',
    },
  ],
  hi: [
    {
      q: 'सिविकफिक्स AI कैसे सत्यापित करता है कि मरम्मत वास्तव में पूरी हुई है?',
      a: 'हर पूर्ण कार्य के लिए GPS टैग वाली पहले और बाद की फोटो अनिवार्य है। Gemini Vision सतह, लैंडमार्क और GPS कोऑर्डिनेट्स की तुलना कर पारदर्शी स्कोर देता है, जिसके बाद अधिकारी और नागरिक की स्वीकृति होती है।',
    },
    {
      q: 'क्या नागरिक बिना टाइप किए हिंदी या तेलुगु में शिकायत दर्ज कर सकते हैं?',
      a: 'हां। वॉइस शिकायत (या V दबाएं) खोलकर हिंदी, तेलुगु या अंग्रेजी में बोलें। सहायक आपकी आवाज को ट्रांसक्राइब और अनुवाद करके स्वचालित रूप से टिकट तैयार कर देता है।',
    },
    {
      q: 'यदि कई पड़ोसी एक ही गड्ढे या खराब स्ट्रीटलाइट की रिपोर्ट करें तो क्या होगा?',
      a: 'सिविकफिक्स AI 50 मीटर के दायरे में समान रिपोर्ट्स को एक मुख्य टिकट में जोड़ देता है, जिससे नागरिक समर्थन बढ़ता है और नगर निगम की प्राथमिकता तेज होती है।',
    },
    {
      q: 'क्या जीवन-घातक आपात स्थितियों के लिए सिविकफिक्स AI का उपयोग करना चाहिए?',
      a: 'नहीं। आग, अपराध या मेडिकल इमरजेंसी के लिए तुरंत 100, 101 या 108 पर कॉल करें। सिविकफिक्स आपातकालीन केंद्र खुले मैनहोल, टूटे बिजली के तार और गहरे गड्ढों जैसे खतरों के लिए है।',
    },
  ],
};

export const LandingView: React.FC = () => {
  const { navigate, theme, toggleTheme, complaints, language, t } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [sliderPos, setSliderPos] = useState<number>(52);
  const FAQS = FAQS_BY_LANG[language] || FAQS_BY_LANG.en;

  const resolvedCount = 1284 + complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="min-h-screen bg-slate-canvas dark:bg-dark-navy text-light-on-surface dark:text-dark-on-surface">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-dark-surface/90 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-royal-blue to-electric-purple flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="font-heading font-extrabold text-lg tracking-tight">
              CivicFix <span className="text-royal-blue dark:text-dark-primary">AI</span>
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <button
              type="button"
              onClick={() => navigate('citizen-dashboard')}
              className="hover:text-royal-blue dark:hover:text-dark-primary transition-colors cursor-pointer"
            >
              {t.navCitizenPortal}
            </button>
            <button
              type="button"
              onClick={() => navigate('local-leader')}
              className="hover:text-civic-green transition-colors cursor-pointer font-semibold"
            >
              {t.navLocalLeader}
            </button>
            <button
              type="button"
              onClick={() => navigate('municipal-dashboard')}
              className="hover:text-royal-blue dark:hover:text-dark-primary transition-colors cursor-pointer"
            >
              {t.navMunicipalOps}
            </button>
            <button
              type="button"
              onClick={() => navigate('hotspot-map')}
              className="hover:text-royal-blue dark:hover:text-dark-primary transition-colors cursor-pointer"
            >
              {t.navHotspotMap}
            </button>
            <button
              type="button"
              onClick={() => navigate('transparency')}
              className="hover:text-royal-blue dark:hover:text-dark-primary transition-colors cursor-pointer"
            >
              {t.navTransparency}
            </button>
            <button
              type="button"
              onClick={() => navigate('accessibility')}
              className="hover:text-royal-blue dark:hover:text-dark-primary transition-colors cursor-pointer"
            >
              {t.navAccessibility}
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <OfflineSyncIndicator compact />
            <button
              type="button"
              onClick={() => navigate('emergency-center')}
              title="Emergency Civic SOS & Helplines"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-danger-red hover:bg-red-600 text-white text-xs font-extrabold shadow-xs cursor-pointer"
              aria-label="Emergency SOS"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">SOS</span>
            </button>
            <PWAInstallButton compact label="Get App" />
            <LanguageSwitcher />
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl text-sm font-semibold border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              {t.signIn}
            </button>
            <button
              type="button"
              onClick={() => navigate('report-issue')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-royal-blue hover:bg-blue-700 text-white shadow-sm cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">{t.reportIssue}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant bg-gradient-to-b from-white to-slate-canvas dark:from-dark-surface dark:to-dark-navy">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-royal-blue/10 dark:bg-royal-blue/20 text-royal-blue dark:text-blue-300 text-xs font-bold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                {t.heroBadge}
              </div>

              <h1 className="font-heading text-3xl sm:text-5xl lg:text-[3.1rem] font-extrabold leading-[1.15] tracking-tight">
                {t.heroTitlePart1}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-royal-blue via-electric-purple to-accent-cyan">
                  {t.heroTitlePart2}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed max-w-xl">
                {t.heroSubtitle}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('report-issue')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-royal-blue hover:bg-blue-700 text-white font-semibold text-sm shadow-lg shadow-royal-blue/25 transition-all cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>{t.heroCtaReport}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('municipal-dashboard')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-royal-blue font-semibold text-sm transition-colors cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-electric-purple" />
                  <span>{t.heroCtaDashboard}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('voice-assistant')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-electric-purple/10 text-electric-purple dark:text-purple-300 hover:bg-electric-purple/20 font-semibold text-sm transition-colors cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                  <span>{t.heroCtaVoice}</span>
                </button>
              </div>

              {/* Trust metrics strip */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div>
                  <div className="font-heading text-2xl sm:text-3xl font-extrabold text-royal-blue dark:text-dark-primary">
                    {resolvedCount.toLocaleString()}
                  </div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                    {t.metricVerifiedRepairs}
                  </div>
                </div>
                <div>
                  <div className="font-heading text-2xl sm:text-3xl font-extrabold text-civic-green">
                    92.4%
                  </div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                    {t.metricSlaCompliance}
                  </div>
                </div>
                <div>
                  <div className="font-heading text-2xl sm:text-3xl font-extrabold text-electric-purple dark:text-purple-400">
                    18.4 hrs
                  </div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                    {t.metricMedianResolution}
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Visual Card */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl bg-dark-navy">
                <SafeImage
                  src={STITCH_IMAGES.HERO_SMART_CITY}
                  alt="CivicFix AI smart city civic infrastructure command view"
                  className="w-full h-[360px] sm:h-[430px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 grid sm:grid-cols-2 gap-3">
                  <div className="bg-white/95 dark:bg-dark-surface/95 backdrop-blur-md rounded-2xl p-4 border border-white/20 shadow-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-mono font-bold text-royal-blue dark:text-dark-primary">
                        CF-2026-00125
                      </span>
                      <span className="px-2 py-0.5 rounded bg-civic-green/15 text-civic-green text-[10px] font-bold">
                        AI MATCH 94%
                      </span>
                    </div>
                    <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                      MG Road Junction Resurfaced
                    </div>
                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      Crew #12 • GPS delta 2.1m • Verified
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('emergency-center')}
                    className="bg-danger-red/95 hover:bg-red-600 text-white rounded-2xl p-4 shadow-lg text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-red-100">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {t.heroEmergencyBadge}
                    </div>
                    <div className="text-sm font-bold mt-1">{t.heroEmergencyTitle}</div>
                    <div className="text-xs text-red-100 mt-0.5">
                      {t.heroEmergencyDesc}
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Portal Quick-Access Deck */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-royal-blue dark:text-dark-primary mb-1">
              {t.ecosystemKicker}
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold">
              {t.ecosystemHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="text-sm font-semibold text-royal-blue dark:text-dark-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {t.ecosystemSignInLink} <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              title: t.portalCitizenTitle,
              desc: t.portalCitizenDesc,
              icon: Users,
              accent: 'bg-royal-blue/10 text-royal-blue',
              route: 'citizen-dashboard' as const,
              cta: t.portalCitizenCta,
            },
            {
              title: t.portalMunicipalTitle,
              desc: t.portalMunicipalDesc,
              icon: Building2,
              accent: 'bg-electric-purple/10 text-electric-purple',
              route: 'municipal-dashboard' as const,
              cta: t.portalMunicipalCta,
            },
            {
              title: t.portalFieldTitle,
              desc: t.portalFieldDesc,
              icon: Smartphone,
              accent: 'bg-civic-green/10 text-civic-green',
              route: 'field-worker' as const,
              cta: t.portalFieldCta,
            },
            {
              title: t.portalTransparencyTitle,
              desc: t.portalTransparencyDesc,
              icon: Globe,
              accent: 'bg-accent-cyan/15 text-cyan-700 dark:text-cyan-300',
              route: 'transparency' as const,
              cta: t.portalTransparencyCta,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.route}
                className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 flex flex-col justify-between hover:border-royal-blue transition-colors shadow-xs"
              >
                <div>
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${card.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading text-lg font-bold mb-2">{card.title}</h3>
                  <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(card.route)}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
                >
                  <span>{card.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Before / After AI Verification Showcase */}
      <section className="bg-white dark:bg-dark-surface border-y border-light-outline-variant dark:border-dark-outline-variant py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-civic-green/15 text-civic-green text-xs font-bold uppercase">
                <ScanEye className="w-3.5 h-3.5" />
                {t.proofBadge}
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold">
                {t.proofHeading}
              </h2>
              <p className="text-sm sm:text-base text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {t.proofDesc}
              </p>
              <ul className="space-y-2.5 text-sm">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-civic-green shrink-0" />
                  <span>{t.proofPoint1}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-civic-green shrink-0" />
                  <span>{t.proofPoint2}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-civic-green shrink-0" />
                  <span>{t.proofPoint3}</span>
                </li>
              </ul>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('ai-verification')}
                  className="px-5 py-2.5 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {t.proofBtnConsole}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('track-progress', 'CF-2026-00125')}
                  className="px-5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
                >
                  {t.proofBtnAudit}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-xl h-[320px] sm:h-[380px] select-none">
                <SafeImage
                  src={STITCH_IMAGES.AFTER_POTHOLE}
                  alt="After municipal asphalt repair"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: `${sliderPos}%` }}
                >
                  <SafeImage
                    src={STITCH_IMAGES.BEFORE_POTHOLE}
                    alt="Before pothole hazard"
                    className="w-full h-full object-cover max-w-none"
                  />
                </div>
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg"
                  style={{ left: `${sliderPos}%` }}
                />
                <span className="absolute top-4 left-4 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-xs font-bold">
                  BEFORE • 08:14 AM
                </span>
                <span className="absolute top-4 right-4 px-2.5 py-1 rounded-lg bg-civic-green/90 text-white text-xs font-bold">
                  AFTER • 11:05 AM (94% AI Match)
                </span>
                <div className="absolute bottom-4 left-4 right-4 bg-slate-950/70 backdrop-blur-xs rounded-xl px-4 py-2.5 flex items-center gap-3">
                  <span className="text-xs text-white font-medium shrink-0">Compare</span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    aria-label="Before and after comparison slider"
                    className="w-full accent-royal-blue cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Community Voices & FAQ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-electric-purple mb-1">
              {t.voicesKicker}
            </div>
            <h2 className="font-heading text-2xl font-extrabold">{t.voicesHeading}</h2>
          </div>
          {[
            {
              quote:
                language === 'te'
                  ? 'మా వీధి దగ్గర పగిలిన కల్వర్ట్ గురించి తెలుగులో మాట్లాడాను. 20 నిమిషాల్లోనే ఐదుగురు పొరుగువారి ఫిర్యాదులతో కలిపి అదే మధ్యాహ్నం Crew #09 వచ్చింది.'
                  : language === 'hi'
                    ? 'मैंने अपनी गली के पास टूटे नाले के बारे में हिंदी में बोलकर शिकायत की। 20 मिनट के भीतर 5 पड़ोसियों की रिपोर्ट जुड़ गई और उसी दोपहर Crew #09 पहुंच गया।'
                    : 'I spoke in Telugu about a broken culvert near our lane. Within 20 minutes the ticket was clustered with 5 neighbors and Crew #09 arrived the same afternoon.',
              name: 'Ananya Rao',
              meta: 'Ward 14 Civic Champion • 18 Reports',
            },
            {
              quote:
                language === 'te'
                  ? 'ముందు-తర్వాత ఫోటో ధృవీకరణ వల్ల రోడ్లు & వంతెనల విభాగంలో పునరావృత పనులు 41% తగ్గాయి.'
                  : language === 'hi'
                    ? 'पहले और बाद के फोटो सत्यापन से सड़कों और पुलों में दोबारा मरम्मत के मामले 41% कम हो गए।'
                    : 'Before-and-after photo forensics cut repeat contractor rework by 41% across Roads & Bridges.',
              name: 'S. Raghavendra, IAS',
              meta: 'Zone IV Operations Commissioner',
            },
          ].map((item) => (
            <div
              key={item.name}
              className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5"
            >
              <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                “{item.quote}”
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-royal-blue/15 text-royal-blue font-bold text-xs flex items-center justify-center">
                  {item.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div>
                  <div className="text-sm font-bold">{item.name}</div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.meta}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-royal-blue dark:text-dark-primary mb-1">
              {t.faqKicker}
            </div>
            <h2 className="font-heading text-2xl font-extrabold">{t.faqHeading}</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-sm cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-royal-blue' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <div className="flex items-center gap-2 font-semibold text-light-on-surface dark:text-dark-on-surface">
            <ShieldCheck className="w-4 h-4 text-royal-blue" />
            <span>CivicFix AI • {t.brandTagline}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('transparency')}
              className="hover:text-royal-blue cursor-pointer"
            >
              {t.navTransparency}
            </button>
            <button
              type="button"
              onClick={() => navigate('hotspot-map')}
              className="hover:text-royal-blue cursor-pointer"
            >
              {t.navHotspotMap}
            </button>
            <button
              type="button"
              onClick={() => navigate('accessibility')}
              className="inline-flex items-center gap-1 hover:text-royal-blue cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" /> {t.navAccessibility} (WCAG AAA)
            </button>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> R • V • E
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
