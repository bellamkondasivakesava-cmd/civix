import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Clock,
  Building2,
  BadgeCheck,
  MailCheck,
  RefreshCw,
  LogOut,
  Info,
  Sun,
  Moon,
  ArrowLeft,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

export const OfficialPendingView: React.FC = () => {
  const {
    activeOfficialRequest,
    userProfile,
    checkOfficialApprovalStatus,
    signOutUser,
    navigate,
    theme,
    toggleTheme,
    t,
  } = useApp();

  const [checking, setChecking] = useState(false);

  const name = activeOfficialRequest?.fullName || userProfile.displayName || 'kesava';
  const email = activeOfficialRequest?.email || userProfile.email || 'maheshnelluri457@gmail.com';
  const department =
    activeOfficialRequest?.department || userProfile.department || 'Roads & Highways Engineering';
  const badgeId = activeOfficialRequest?.badgeId || userProfile.badgeId || 'ID-2287';
  const status = activeOfficialRequest?.status || userProfile.approvalStatus || 'pending';

  const handleCheckStatus = async () => {
    setChecking(true);
    try {
      await checkOfficialApprovalStatus();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-canvas dark:bg-dark-navy text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <header className="px-4 sm:px-8 py-4 flex items-center justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant bg-white/85 dark:bg-dark-surface/85 backdrop-blur-md">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-royal-blue cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToHome}</span>
        </button>

        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-2xl w-full bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-3xl shadow-xl overflow-hidden">
          {/* Top Accent Header */}
          <div
            className={`px-6 sm:px-8 py-6 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-start gap-4 ${
              status === 'approved'
                ? 'bg-civic-green/10'
                : status === 'rejected'
                  ? 'bg-danger-red/10'
                  : 'bg-amber-alert/10'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                status === 'approved'
                  ? 'bg-civic-green text-white'
                  : status === 'rejected'
                    ? 'bg-danger-red text-white'
                    : 'bg-amber-alert text-slate-950'
              }`}
            >
              {status === 'approved' ? (
                <ShieldCheck className="w-6 h-6" />
              ) : status === 'rejected' ? (
                <XCircle className="w-6 h-6" />
              ) : (
                <ShieldAlert className="w-6 h-6" />
              )}
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-xl sm:text-2xl font-extrabold">
                  Administrator Approval Required
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-civic-green/15 text-civic-green">
                  <MailCheck className="w-3.5 h-3.5" />
                  Email OTP Verified
                </span>
              </div>
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                Hello <strong className="text-light-on-surface dark:text-dark-on-surface">{name}</strong>, your Government Official account (
                <span className="font-mono text-xs">{email}</span>) is verified via email OTP and queued for Municipal Administrator review.
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Credential Summary Box */}
            <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              <div className="px-4 py-3.5 flex items-center justify-between gap-4 text-sm">
                <span className="flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                  <Building2 className="w-4 h-4 text-royal-blue" />
                  Assigned Department
                </span>
                <span className="font-bold text-right">{department}</span>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-4 text-sm">
                <span className="flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                  <BadgeCheck className="w-4 h-4 text-electric-purple" />
                  Badge / Service ID
                </span>
                <span className="font-mono font-extrabold text-royal-blue dark:text-dark-primary">
                  {badgeId}
                </span>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between gap-4 text-sm">
                <span className="flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Current Status
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold lowercase ${
                    status === 'approved'
                      ? 'bg-civic-green/15 text-civic-green'
                      : status === 'rejected'
                        ? 'bg-danger-red/15 text-danger-red'
                        : 'bg-amber-alert/20 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {status}
                </span>
              </div>
            </div>

            {activeOfficialRequest?.reviewNote && status === 'rejected' && (
              <div className="p-4 rounded-2xl bg-danger-red/10 border border-danger-red/30 text-xs text-danger-red">
                <strong>Administrator Remark:</strong> {activeOfficialRequest.reviewNote}
              </div>
            )}

            {/* Demo Mode Approval Instructions */}
            <div className="rounded-2xl bg-royal-blue/8 dark:bg-royal-blue/15 border border-royal-blue/25 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-royal-blue dark:text-blue-300">
                <Info className="w-4 h-4 shrink-0" />
                <span>How to approve this account in demo mode:</span>
              </div>
              <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                Sign out (or open a private tab), click{' '}
                <strong>Admin Gov Official (official@civicfix.gov.in)</strong>, open{' '}
                <strong>Official Approvals</strong> in the sidebar, and click{' '}
                <strong>Approve Access</strong> for <strong>{name}</strong>.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                disabled={checking}
                onClick={() => void handleCheckStatus()}
                className="flex-1 py-3 px-5 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-royal-blue/20 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? t.authCheckingStatus : t.authCheckStatus}</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="py-3 px-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.signOut}</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
