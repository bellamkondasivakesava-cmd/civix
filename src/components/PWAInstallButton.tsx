import React, { useState } from 'react';
import {
  Smartphone,
  Download,
  X,
  Share,
  PlusSquare,
  CheckCircle2,
  ShieldCheck,
  FileCode2,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useApp } from '../context/AppContext';

interface PWAInstallButtonProps {
  compact?: boolean;
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  label = 'Get App',
}) => {
  const { canNativeInstall, isInstalled, isIOS, isAndroid, promptInstall } = usePWAInstall();
  const { showToast } = useApp();
  const [modalOpen, setModalOpen] = useState(false);

  const handlePrimaryClick = async () => {
    if (canNativeInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        showToast('CivicFix AI installed to your home screen with offline support!', 'success');
        return;
      }
    }
    setModalOpen(true);
  };

  const handleDownloadCapacitorConfig = () => {
    const config = {
      appId: 'in.gov.civicfix.app',
      appName: 'CivicFix AI',
      webDir: 'dist',
      bundledWebRuntime: false,
      server: {
        androidScheme: 'https',
        iosScheme: 'https',
      },
      plugins: {
        Geolocation: { permissions: ['location', 'coarseLocation'] },
        Camera: { permissions: ['camera', 'photos'] },
      },
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'capacitor.config.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded capacitor.config.json for native Android APK / iOS IPA builds.', 'success');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handlePrimaryClick()}
        title="Install CivicFix AI App on Android or iOS"
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-royal-blue/35 bg-royal-blue/10 hover:bg-royal-blue/20 text-royal-blue dark:text-blue-300 text-xs font-bold cursor-pointer'
            : 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer'
        }
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span className={compact ? 'hidden md:inline' : 'inline'}>
          {isInstalled ? 'Mobile App Ready' : label}
        </span>
      </button>

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden text-left text-light-on-surface dark:text-dark-on-surface">
            <div className="px-6 py-4 bg-gradient-to-r from-royal-blue to-electric-purple text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5" />
                <div>
                  <h2 className="font-heading text-base font-extrabold">
                    Install CivicFix AI Mobile App
                  </h2>
                  <p className="text-[11px] text-blue-100">
                    Works offline on Android & iOS with auto-sync & emergency SOS
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
                aria-label="Close mobile install modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Instant Android Install */}
              <div
                className={`p-4 rounded-2xl border ${
                  isAndroid
                    ? 'border-civic-green bg-civic-green/5'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-sm font-bold flex items-center gap-2">
                    <Download className="w-4 h-4 text-civic-green" />
                    Android Mobile App (Instant Install)
                  </span>
                  {isInstalled && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-civic-green">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Installed
                    </span>
                  )}
                </div>
                {canNativeInstall ? (
                  <button
                    type="button"
                    onClick={() => void promptInstall()}
                    className="mt-2 w-full py-2.5 rounded-xl bg-civic-green hover:bg-green-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Install CivicFix AI App Now (Android / Chrome)
                  </button>
                ) : (
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    Open this page in <strong>Google Chrome on Android</strong>, tap the{' '}
                    <strong>⋮ menu</strong> at top-right, and choose{' '}
                    <strong>Install app</strong> (or <strong>Add to Home screen</strong>) to launch
                    CivicFix AI fullscreen with offline report queuing.
                  </p>
                )}
              </div>

              {/* iOS Safari Install */}
              <div
                className={`p-4 rounded-2xl border ${
                  isIOS
                    ? 'border-royal-blue bg-royal-blue/5'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low'
                }`}
              >
                <div className="text-sm font-bold flex items-center gap-2 mb-1.5">
                  <Share className="w-4 h-4 text-royal-blue dark:text-dark-primary" />
                  iOS App (iPhone / iPad Safari)
                </div>
                <ol className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-1.5 list-decimal list-inside">
                  <li>
                    Open CivicFix AI in <strong>Safari</strong> on iPhone or iPad.
                  </li>
                  <li className="inline-flex items-center gap-1 flex-wrap">
                    Tap the <strong>Share</strong> icon (<Share className="w-3.5 h-3.5 inline text-royal-blue" />)
                    in the browser toolbar.
                  </li>
                  <li className="inline-flex items-center gap-1 flex-wrap">
                    Scroll and tap <strong>Add to Home Screen</strong> (
                    <PlusSquare className="w-3.5 h-3.5 inline text-royal-blue" />).
                  </li>
                </ol>
              </div>

              {/* Native APK / IPA Store Packaging via Capacitor */}
              <div className="p-4 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-electric-purple" />
                    Native Android APK / iOS IPA Packaging
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-electric-purple/10 text-electric-purple dark:text-purple-300">
                    Capacitor Ready
                  </span>
                </div>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  Signed native binaries (<code className="font-mono">.apk</code> /{' '}
                  <code className="font-mono">.ipa</code>) require Android Studio or Xcode locally.
                  Download our pre-configured Capacitor manifest and run{' '}
                  <code className="font-mono">npm run build &amp;&amp; npx cap sync</code> to export an
                  Android APK or iOS build from your local machine.
                </p>
                <button
                  type="button"
                  onClick={handleDownloadCapacitorConfig}
                  className="w-full py-2 rounded-xl border border-electric-purple/40 text-electric-purple dark:text-purple-300 hover:bg-electric-purple/10 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download capacitor.config.json (APK / IPA Setup)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
