import React, { useState } from 'react';
import {
  Activity,
  ScanEye,
  Users,
  Repeat,
  BarChart3,
  MapPin,
  AlertTriangle,
  Sun,
  Moon,
  Menu,
  X,
  ShieldCheck,
  UserCheck,
  Smartphone,
  Globe,
  CloudUpload,
  BadgeCheck,
  LogOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppRoute } from '../types';
import { LanguageSwitcher } from './LanguageSwitcher';
import { OfflineSyncIndicator } from './OfflineSyncIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import type { TranslationKey } from '../i18n/translations';

interface MunicipalShellProps {
  pageTitle: string;
  pageSubtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

const MUNICIPAL_NAV: { route: AppRoute; labelKey: TranslationKey; icon: React.ComponentType<{ className?: string }> }[] = [
  { route: 'municipal-dashboard', labelKey: 'navCommandCenter', icon: Activity },
  { route: 'official-approvals', labelKey: 'navOfficialApprovals', icon: BadgeCheck },
  { route: 'ai-verification', labelKey: 'navAiVerification', icon: ScanEye },
  { route: 'departments', labelKey: 'navDepartmentsCrews', icon: Users },
  { route: 'recurring-monitor', labelKey: 'navRecurringMonitor', icon: Repeat },
  { route: 'reports-analytics', labelKey: 'navReportsAnalytics', icon: BarChart3 },
  { route: 'hotspot-map', labelKey: 'navHotspotMap', icon: MapPin },
];

export const MunicipalShell: React.FC<MunicipalShellProps> = ({
  pageTitle,
  pageSubtitle,
  headerRight,
  children,
}) => {
  const {
    route,
    navigate,
    theme,
    toggleTheme,
    complaints,
    officialRequests,
    userProfile,
    firebaseUser,
    signOutUser,
    syncDemoDataToCloud,
    t,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pendingVerificationCount = complaints.filter(
    (c) => c.status === 'Verification Ready',
  ).length;

  const pendingOfficialCount = officialRequests.filter(
    (r) => r.status === 'pending',
  ).length;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-royal-blue via-electric-purple to-accent-cyan flex items-center justify-center text-white shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-heading font-extrabold text-base tracking-tight text-light-on-surface dark:text-dark-on-surface">
              CivicFix <span className="text-electric-purple dark:text-purple-400">Ops</span>
            </div>
            <div className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Municipal Command Center
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-light-on-surface-variant cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {t.navOperationsIntel}
        </div>
        {MUNICIPAL_NAV.map((item) => {
          const Icon = item.icon;
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                navigate(item.route);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-royal-blue text-white shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t[item.labelKey]}</span>
              </span>
              {item.route === 'official-approvals' && pendingOfficialCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[11px] font-bold rounded-md ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-alert/20 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {pendingOfficialCount}
                </span>
              )}
              {item.route === 'ai-verification' && pendingVerificationCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[11px] font-bold rounded-md ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-electric-purple/15 text-electric-purple dark:text-purple-300'
                  }`}
                >
                  {pendingVerificationCount}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-light-outline-variant dark:border-dark-outline-variant space-y-1">
          <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.navConnectedPortals}
          </div>
          <button
            type="button"
            onClick={() => {
              navigate('emergency-center');
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-danger-red hover:bg-danger-red/10 cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.navEmergencyCenter}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              navigate('local-leader');
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-civic-green hover:bg-civic-green/10 cursor-pointer"
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.navLocalLeaderDesk}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              navigate('citizen-dashboard');
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.navCitizenPortal}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              navigate('field-worker');
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.navFieldWorkerApp}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              navigate('transparency');
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.navTransparency}</span>
          </button>
        </div>
      </nav>

      <div className="p-4 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low space-y-2.5">
        <button
          type="button"
          onClick={() => void syncDemoDataToCloud()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
        >
          <CloudUpload className="w-3.5 h-3.5 text-royal-blue dark:text-dark-primary" />
          <span>{firebaseUser ? t.navSyncFirestore : t.navCloudSyncSignIn}</span>
        </button>
        <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant px-1">
          <span className="font-medium truncate">
            {firebaseUser?.email || userProfile.email || 'official@civicfix.gov.in'}
          </span>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-[10px] font-bold hover:text-danger-red cursor-pointer"
            title={t.signOut}
          >
            <LogOut className="w-3 h-3" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-canvas dark:bg-dark-navy text-light-on-surface dark:text-dark-on-surface">
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-dark-surface border-r border-light-outline-variant dark:border-dark-outline-variant z-30">
        {renderSidebarContent()}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-dark-surface h-full shadow-2xl z-10">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/90 dark:bg-dark-surface/90 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-heading text-lg sm:text-xl font-bold truncate">
                  {pageTitle}
                </h1>
                {pageSubtitle && (
                  <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {pageSubtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <OfflineSyncIndicator compact />
              <button
                type="button"
                onClick={() => navigate('emergency-center')}
                title="Emergency Civic SOS Center (Press E)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-danger-red hover:bg-red-600 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                aria-label="Open Emergency SOS Center"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">SOS</span>
              </button>
              <PWAInstallButton compact label="App" />
              <LanguageSwitcher compact />
              {headerRight}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
