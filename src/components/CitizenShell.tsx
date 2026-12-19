import React, { useState } from 'react';
import {
  LayoutDashboard,
  Camera,
  Mic,
  Users,
  ClipboardCheck,
  Bell,
  BellRing,
  Sliders,
  AlertTriangle,
  Sun,
  Moon,
  Menu,
  X,
  Building2,
  Smartphone,
  Globe,
  LogOut,
  ShieldCheck,
  MapPin,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppRoute } from '../types';
import { SafeImage } from './SafeImage';
import { LanguageSwitcher } from './LanguageSwitcher';
import { OfflineSyncIndicator } from './OfflineSyncIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import { STITCH_IMAGES } from '../data/seedData';
import type { TranslationKey } from '../i18n/translations';

interface CitizenShellProps {
  pageTitle: string;
  pageSubtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

const CITIZEN_NAV: { route: AppRoute; labelKey: TranslationKey; icon: React.ComponentType<{ className?: string }> }[] = [
  { route: 'citizen-dashboard', labelKey: 'navDashboard', icon: LayoutDashboard },
  { route: 'report-issue', labelKey: 'navReportIssue', icon: Camera },
  { route: 'voice-assistant', labelKey: 'navVoiceAssistant', icon: Mic },
  { route: 'community', labelKey: 'navCommunity', icon: Users },
  { route: 'track-progress', labelKey: 'navTrackProgress', icon: ClipboardCheck },
  { route: 'notifications-profile', labelKey: 'navNotifications', icon: Bell },
  { route: 'accessibility', labelKey: 'navAccessibilityLang', icon: Sliders },
];

export const CitizenShell: React.FC<CitizenShellProps> = ({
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
    userProfile,
    notifications,
    firebaseUser,
    signOutUser,
    pushStatus,
    enableWebPushNotifications,
    t,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-royal-blue to-electric-purple flex items-center justify-center text-white shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-heading font-extrabold text-base tracking-tight text-light-on-surface dark:text-dark-on-surface">
              CivicFix <span className="text-royal-blue dark:text-dark-primary">AI</span>
            </div>
            <div className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Citizen Portal • {userProfile.ward}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {t.navCitizenWorkspace}
        </div>
        {CITIZEN_NAV.map((item) => {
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
              {item.route === 'notifications-profile' && unreadCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[11px] font-bold rounded-md ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-danger-red/15 text-danger-red dark:bg-danger-red/25 dark:text-red-300'
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.navCivicToolsPortals}
          </div>
          <button
            type="button"
            onClick={() => {
              navigate('emergency-center');
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-danger-red hover:bg-danger-red/10 transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.navEmergencyCenter}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              navigate('hotspot-map');
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <MapPin className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.navHotspotMap}</span>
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
          <button
            type="button"
            onClick={() => {
              navigate('local-leader');
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-civic-green hover:bg-civic-green/10 cursor-pointer"
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.navLocalLeaderApproval}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              navigate('municipal-dashboard');
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.navMunicipalCommand}</span>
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
        </div>
      </nav>

      <div className="p-4 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="flex items-center gap-3">
          <SafeImage
            src={userProfile.photoUrl || STITCH_IMAGES.AVATAR_CITIZEN}
            alt={userProfile.displayName}
            className="w-9 h-9 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {userProfile.displayName}
            </div>
            <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {firebaseUser ? 'Google Verified' : `${userProfile.ward} • Citizen`}
            </div>
          </div>
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              title="Sign Out"
              className="p-1.5 rounded-lg text-light-on-surface-variant hover:text-danger-red hover:bg-danger-red/10 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="text-xs font-semibold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
            >
              {t.signIn}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-canvas dark:bg-dark-navy text-light-on-surface dark:text-dark-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-dark-surface border-r border-light-outline-variant dark:border-dark-outline-variant z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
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

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/90 dark:bg-dark-surface/90 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-heading text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface truncate">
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
                title="Emergency Civic SOS & Helplines (Press E)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-danger-red hover:bg-red-600 text-white text-xs font-extrabold shadow-xs cursor-pointer"
                aria-label="Open Emergency SOS Center"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">SOS</span>
              </button>
              <PWAInstallButton compact label="App" />
              <LanguageSwitcher compact />
              {headerRight}
              {!pushStatus.enabled &&
                pushStatus.permission !== 'unsupported' &&
                pushStatus.permission !== 'denied' && (
                  <button
                    type="button"
                    onClick={() => void enableWebPushNotifications()}
                    title="Enable instant FCM push alerts for issue status & resolution updates"
                    className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-royal-blue/30 bg-royal-blue/10 hover:bg-royal-blue/20 text-royal-blue dark:text-dark-primary text-xs font-bold cursor-pointer"
                  >
                    <BellRing className="w-3.5 h-3.5 shrink-0" />
                    <span>Push Alerts</span>
                  </button>
                )}
              <button
                type="button"
                onClick={() => navigate('notifications-profile')}
                title={pushStatus.enabled ? 'Notifications (Web Push Active)' : 'Notifications & Push Settings'}
                className="relative p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-danger-red text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                ) : pushStatus.enabled ? (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-civic-green ring-2 ring-white dark:ring-dark-surface" />
                ) : null}
              </button>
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
