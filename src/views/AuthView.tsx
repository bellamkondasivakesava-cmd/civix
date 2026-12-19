import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  Building2,
  HardHat,
  ArrowLeft,
  Lock,
  CheckCircle2,
  Mail,
  Smartphone,
  ArrowRight,
  Sun,
  Moon,
  UserCheck,
  BadgeCheck,
  KeyRound,
  User,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import type { UserRole } from '../types';

const MUNICIPAL_DEPARTMENTS = [
  'Roads & Highways Engineering',
  'Roads & Bridges',
  'Water & Drainage',
  'Electrical & Streetlights',
  'Sanitation & Parks',
];

export const AuthView: React.FC = () => {
  const {
    navigate,
    signInWithGoogle,
    enterPortalRole,
    registerOfficialWithOtp,
    signInAsAdminOfficial,
    signInOfficialByEmail,
    officialRequests,
    firebaseUser,
    signOutUser,
    theme,
    toggleTheme,
    showToast,
    t,
  } = useApp();

  const [selectedRole, setSelectedRole] = useState<UserRole>('citizen');
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'otp'>('login');
  const [identifier, setIdentifier] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [officialName, setOfficialName] = useState('');
  const [officialDepartment, setOfficialDepartment] = useState(MUNICIPAL_DEPARTMENTS[0]);
  const [officialId, setOfficialId] = useState('');
  const [sentEmailOtp, setSentEmailOtp] = useState<string | null>(null);
  const [emailOtpInput, setEmailOtpInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const pendingOfficialCount = officialRequests.filter((r) => r.status === 'pending').length;

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle(selectedRole);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOfficialEmailOtp = () => {
    if (!officialName.trim()) {
      showToast('Enter your full name to register as a Government Official.', 'warning');
      return;
    }
    if (!identifier.trim() || !identifier.includes('@')) {
      showToast('Enter a valid email address for Email OTP verification.', 'warning');
      return;
    }
    if (!officialId.trim()) {
      showToast('Enter your Badge / Service ID (e.g. ID-2287).', 'warning');
      return;
    }
    const generated = String(Math.floor(100000 + Math.random() * 900000));
    setSentEmailOtp(generated);
    setEmailOtpInput('');
    showToast(`6-digit verification OTP sent to ${identifier.trim()}.`, 'info');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Government Official Registration with Email OTP Verification -> Waiting Gate
    if (selectedRole === 'official' && authMode === 'register') {
      if (!officialName.trim() || !identifier.trim() || !officialId.trim()) {
        showToast('Complete Full Name, Email, Assigned Department, and Badge / Service ID.', 'warning');
        return;
      }
      if (!sentEmailOtp) {
        handleSendOfficialEmailOtp();
        return;
      }
      if (emailOtpInput.trim() !== sentEmailOtp) {
        showToast(`Invalid Email OTP. Enter ${sentEmailOtp} to verify your email.`, 'danger');
        return;
      }
      setSubmitting(true);
      try {
        await registerOfficialWithOtp({
          fullName: officialName.trim(),
          email: identifier.trim(),
          department: officialDepartment,
          badgeId: officialId.trim(),
        });
        setSentEmailOtp(null);
        setEmailOtpInput('');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Government Official Sign-In -> Checks Admin / Approved / Pending Status
    if (selectedRole === 'official' && authMode === 'login') {
      if (!identifier.trim()) {
        showToast('Enter your Government Official email (e.g. official@civicfix.gov.in or maheshnelluri457@gmail.com).', 'warning');
        return;
      }
      signInOfficialByEmail(identifier.trim());
      return;
    }

    if (!identifier.trim()) {
      showToast('Enter your mobile number or municipal email to continue.', 'warning');
      return;
    }

    showToast(
      `Entering ${
        selectedRole === 'official'
          ? 'Municipal Command'
          : selectedRole === 'leader'
            ? 'Local Area Leader Portal'
            : selectedRole === 'worker'
              ? 'Field Worker Mobile App'
              : 'Citizen Portal'
      } preview session.`,
      'success',
    );
    enterPortalRole(selectedRole);
  };

  return (
    <div className="min-h-screen bg-slate-canvas dark:bg-dark-navy text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <header className="px-4 sm:px-8 py-4 flex items-center justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant bg-white/80 dark:bg-dark-surface/80 backdrop-blur-md">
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

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-5xl w-full grid lg:grid-cols-12 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-3xl overflow-hidden shadow-xl">
          {/* Left Role Branding Panel */}
          <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white p-8 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-royal-blue flex items-center justify-center shadow-md">
                  <ShieldCheck className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="font-heading font-extrabold text-xl">CivicFix AI</div>
                  <div className="text-xs text-blue-200">Role-Based Civic Access Gateway</div>
                </div>
              </div>

              <div className="space-y-3">
                <h1 className="font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
                  Verified Identity for Transparent Civic Action
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Sign in with Google or verified municipal credentials to synchronize complaints, official approvals, and live repair tracking securely via Firebase Firestore.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {[
                  '1 verified upvote per citizen prevents spam inflation',
                  'Government Officials verify via Email OTP + Admin Approval',
                  'Geo-tagged EXIF audit trails on every field repair',
                ].map((point) => (
                  <div key={point} className="flex items-start gap-2.5 text-xs text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-accent-cyan shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 space-y-3">
              <div className="text-xs text-slate-400">
                <div className="flex items-center gap-2 text-blue-200 font-semibold mb-1">
                  <Lock className="w-3.5 h-3.5" />
                  Official Approval Policy
                </div>
                New Government Official accounts verify their email via OTP and remain in a{' '}
                <span className="text-amber-300 font-semibold">pending</span> waiting gate until approved by the Municipal Administrator.
              </div>

              {/* Quick Demo Access Shortcuts */}
              <div className="rounded-2xl bg-white/8 border border-white/15 p-3.5 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-200 flex items-center justify-between">
                  <span>Demo Mode • Official Workflow</span>
                  {pendingOfficialCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/25 text-amber-200 text-[10px]">
                      {pendingOfficialCount} pending
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={signInAsAdminOfficial}
                  className="w-full py-2 px-3 rounded-xl bg-royal-blue hover:bg-blue-600 text-white text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <BadgeCheck className="w-4 h-4 shrink-0" />
                    <span className="truncate">Admin Gov Official (official@civicfix.gov.in)</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => signInOfficialByEmail('maheshnelluri457@gmail.com')}
                  className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="truncate">Pending Official (kesava • ID-2287)</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
            <div>
              <h2 className="font-heading text-2xl font-extrabold">{t.authSelectRole}</h2>
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {t.authSelectRoleSub}
              </p>
            </div>

            {/* 4 Role Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: 'citizen' as const, label: 'Citizen', icon: Users, sub: 'Report & Track' },
                { id: 'leader' as const, label: 'Local Leader', icon: UserCheck, sub: 'Verify & Approve' },
                { id: 'official' as const, label: 'Official', icon: Building2, sub: 'Dept Dispatch' },
                { id: 'worker' as const, label: 'Field Crew', icon: HardHat, sub: 'Mobile Repair' },
              ].map((role) => {
                const Icon = role.icon;
                const active = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => {
                      setSelectedRole(role.id);
                      setSentEmailOtp(null);
                      setEmailOtpInput('');
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-royal-blue bg-royal-blue/10 dark:bg-royal-blue/20 text-royal-blue dark:text-blue-300 shadow-xs'
                        : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-royal-blue/50'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-2" />
                    <div className="font-bold text-sm">{role.label}</div>
                    <div className="text-[11px] opacity-75">{role.sub}</div>
                  </button>
                );
              })}
            </div>

            {/* Official Notice & Admin Quick Entry */}
            {selectedRole === 'official' && (
              <div className="rounded-xl bg-amber-alert/10 border border-amber-alert/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                <div className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-alert" />
                  <span>
                    <strong>Municipal Verification Required:</strong> New Government Officials register with their Assigned Department, Badge / Service ID, and Email OTP, then await Municipal Administrator approval.
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={signInAsAdminOfficial}
                    className="px-3 py-1.5 rounded-lg bg-royal-blue text-white font-semibold text-[11px] hover:bg-blue-700 cursor-pointer"
                  >
                    Admin Gov Official (official@civicfix.gov.in)
                  </button>
                  <button
                    type="button"
                    onClick={() => signInOfficialByEmail('maheshnelluri457@gmail.com')}
                    className="px-3 py-1.5 rounded-lg border border-amber-alert/40 bg-white/80 dark:bg-dark-surface text-amber-900 dark:text-amber-200 font-semibold text-[11px] hover:bg-amber-alert/15 cursor-pointer"
                  >
                    Check kesava (ID-2287) Status
                  </button>
                </div>
              </div>
            )}

            {/* Google Firebase Auth CTA */}
            {firebaseUser ? (
              <div className="rounded-2xl border border-civic-green/40 bg-civic-green/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase text-civic-green">Active Google Session</div>
                  <div className="text-sm font-bold mt-0.5">{firebaseUser.displayName || firebaseUser.email}</div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {firebaseUser.email}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => enterPortalRole(selectedRole)}
                    className="px-4 py-2 rounded-xl bg-royal-blue text-white text-xs font-semibold cursor-pointer"
                  >
                    Continue to Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGoogleSignIn()}
                className="w-full py-3.5 px-5 rounded-xl bg-royal-blue hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-md shadow-royal-blue/20 transition-all cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Connecting with Google...'
                    : `Continue with Google (${
                        selectedRole === 'official'
                          ? 'Official'
                          : selectedRole === 'leader'
                            ? 'Local Leader'
                            : selectedRole === 'worker'
                              ? 'Field Crew'
                              : 'Citizen'
                      })`}
                </span>
              </button>
            )}

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-light-outline-variant dark:border-dark-outline-variant" />
              <span className="px-3 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {selectedRole === 'official' ? 'or official portal access & OTP registration' : 'or quick portal access'}
              </span>
              <div className="flex-1 border-t border-light-outline-variant dark:border-dark-outline-variant" />
            </div>

            {/* Auth Mode Switcher */}
            <div className="flex gap-2 p-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              {(
                [
                  { id: 'login', label: selectedRole === 'official' ? 'Official Sign In' : 'Email / Mobile' },
                  { id: 'register', label: selectedRole === 'official' ? 'Register + Email OTP' : 'Register' },
                  { id: 'otp', label: 'SMS OTP' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAuthMode(tab.id);
                    setSentEmailOtp(null);
                    setEmailOtpInput('');
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    authMode === tab.id
                      ? 'bg-white dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => void handleFormSubmit(e)} className="space-y-4">
              {selectedRole === 'official' && authMode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-3 text-light-on-surface-variant" />
                    <input
                      type="text"
                      value={officialName}
                      onChange={(e) => setOfficialName(e.target.value)}
                      placeholder="e.g. kesava"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm focus:outline-none focus:ring-2 focus:ring-royal-blue"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {authMode === 'otp'
                    ? 'Mobile Number (+91)'
                    : selectedRole === 'official'
                      ? 'Government Official Email'
                      : 'Email or Civic ID'}
                </label>
                <div className="relative">
                  {authMode === 'otp' ? (
                    <Smartphone className="w-4 h-4 absolute left-3.5 top-3 text-light-on-surface-variant" />
                  ) : (
                    <Mail className="w-4 h-4 absolute left-3.5 top-3 text-light-on-surface-variant" />
                  )}
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      authMode === 'otp'
                        ? '+91 98480 14210'
                        : selectedRole === 'official'
                          ? authMode === 'register'
                            ? 'maheshnelluri457@gmail.com'
                            : 'official@civicfix.gov.in or maheshnelluri457@gmail.com'
                          : 'ananya.rao@civicfix.in'
                    }
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm focus:outline-none focus:ring-2 focus:ring-royal-blue"
                  />
                </div>
              </div>

              {authMode === 'otp' && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">6-Digit OTP</label>
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit verification code"
                    className="w-full px-4 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm focus:outline-none focus:ring-2 focus:ring-royal-blue"
                  />
                </div>
              )}

              {selectedRole === 'official' && authMode === 'register' && (
                <>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Assigned Department</label>
                      <select
                        value={officialDepartment}
                        onChange={(e) => setOfficialDepartment(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm focus:outline-none focus:ring-2 focus:ring-royal-blue"
                      >
                        {MUNICIPAL_DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Badge / Service ID</label>
                      <input
                        type="text"
                        value={officialId}
                        onChange={(e) => setOfficialId(e.target.value)}
                        placeholder="e.g. ID-2287"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm focus:outline-none focus:ring-2 focus:ring-royal-blue"
                      />
                    </div>
                  </div>

                  {sentEmailOtp && (
                    <div className="rounded-xl border border-royal-blue/30 bg-royal-blue/5 dark:bg-royal-blue/15 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-royal-blue dark:text-blue-300 flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5" />
                          Email OTP Sent (Demo Code: <strong className="font-mono">{sentEmailOtp}</strong>)
                        </span>
                        <button
                          type="button"
                          onClick={() => setEmailOtpInput(sentEmailOtp)}
                          className="text-[11px] font-semibold underline text-royal-blue dark:text-blue-300 cursor-pointer"
                        >
                          Autofill OTP
                        </button>
                      </div>
                      <input
                        type="text"
                        value={emailOtpInput}
                        onChange={(e) => setEmailOtpInput(e.target.value)}
                        placeholder="Enter 6-digit Email OTP"
                        maxLength={6}
                        className="w-full px-3.5 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-royal-blue"
                      />
                    </div>
                  )}
                </>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {selectedRole === 'official' && authMode === 'register'
                      ? sentEmailOtp
                        ? 'Verify Email OTP & Submit'
                        : 'Send Email OTP'
                      : 'Continue'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    selectedRole === 'official'
                      ? signInAsAdminOfficial()
                      : enterPortalRole(selectedRole)
                  }
                  className="py-2.5 px-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
                >
                  {selectedRole === 'official' ? 'Admin Gov Official' : 'Instant Preview Mode'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

