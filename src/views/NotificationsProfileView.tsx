import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  BellOff,
  CheckCheck,
  AlertTriangle,
  Sparkles,
  Users,
  ShieldCheck,
  Edit3,
  Save,
  X,
  Award,
  Languages,
  Smartphone,
  Send,
  Copy,
  Check,
  KeyRound,
} from 'lucide-react';
import { CitizenShell } from '../components/CitizenShell';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { STITCH_IMAGES } from '../data/seedData';
import type { LanguageCode } from '../types';

export const NotificationsProfileView: React.FC = () => {
  const {
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    userProfile,
    updateProfileDetails,
    complaints,
    navigate,
    pushStatus,
    enableWebPushNotifications,
    disableWebPushNotifications,
    sendTestPushAlert,
  } = useApp();

  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(userProfile.displayName);
  const [wardInput, setWardInput] = useState(userProfile.ward);
  const [phoneInput, setPhoneInput] = useState(userProfile.phone || '+91 98480 14210');
  const [langInput, setLangInput] = useState<LanguageCode>(userProfile.preferredLanguage);
  const [channelsInput, setChannelsInput] = useState(userProfile.alertChannels || 'Push + SMS');
  const [pushBusy, setPushBusy] = useState(false);
  const [showVapidConfig, setShowVapidConfig] = useState(false);
  const [vapidOverride, setVapidOverride] = useState('');
  const [tokenCopied, setTokenCopied] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleEnablePush = async () => {
    setPushBusy(true);
    try {
      await enableWebPushNotifications(vapidOverride.trim() || undefined);
    } finally {
      setPushBusy(false);
    }
  };

  const handleCopyToken = async () => {
    if (!pushStatus.token || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(pushStatus.token);
      setTokenCopied(true);
      window.setTimeout(() => setTokenCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfileDetails({
      displayName: nameInput.trim() || userProfile.displayName,
      ward: wardInput,
      phone: phoneInput,
      preferredLanguage: langInput,
      alertChannels: channelsInput,
    });
    setEditing(false);
  };

  return (
    <CitizenShell
      pageTitle="Notifications & Citizen Profile"
      pageSubtitle="Live ward alerts, AI verification updates, and verified citizen identity settings"
      headerRight={
        <button
          type="button"
          onClick={() => void markAllNotificationsRead()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-xs font-bold cursor-pointer"
        >
          <CheckCheck className="w-4 h-4 text-royal-blue" />
          <span>Mark All Read</span>
        </button>
      }
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left 7 Columns: Web Push Settings + Notifications Feed */}
        <div className="lg:col-span-7 space-y-5">
          {/* Firebase Cloud Messaging Web Push Control Card */}
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    pushStatus.enabled
                      ? 'bg-civic-green/15 text-civic-green'
                      : pushStatus.mode === 'denied'
                        ? 'bg-danger-red/15 text-danger-red'
                        : 'bg-royal-blue/15 text-royal-blue dark:text-dark-primary'
                  }`}
                >
                  {pushStatus.enabled ? (
                    <BellRing className="w-5 h-5" />
                  ) : pushStatus.mode === 'denied' ? (
                    <BellOff className="w-5 h-5" />
                  ) : (
                    <Bell className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-bold">
                      Firebase Web Push Alerts
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        pushStatus.mode === 'fcm-active'
                          ? 'bg-civic-green/15 text-civic-green'
                          : pushStatus.mode === 'sw-push-active'
                            ? 'bg-royal-blue/15 text-royal-blue dark:text-blue-300'
                            : pushStatus.mode === 'denied'
                              ? 'bg-danger-red/15 text-danger-red'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {pushStatus.mode === 'fcm-active'
                        ? 'FCM Token Active'
                        : pushStatus.mode === 'sw-push-active'
                          ? 'Browser Push Active'
                          : pushStatus.mode === 'denied'
                            ? 'Permission Blocked'
                            : pushStatus.mode === 'unsupported'
                              ? 'Browser Unsupported'
                              : 'Alerts Paused'}
                    </span>
                  </div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    {pushStatus.note ||
                      'Receive instant alerts when your reported issues are routed, worked on, or resolved.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!pushStatus.enabled ? (
                <button
                  type="button"
                  disabled={pushBusy || pushStatus.mode === 'unsupported'}
                  onClick={() => void handleEnablePush()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-blue hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  <span>{pushBusy ? 'Enabling Push...' : 'Enable Instant Push Alerts'}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void sendTestPushAlert()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-civic-green hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Test Status Push</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void disableWebPushNotifications()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-xs font-semibold cursor-pointer"
                  >
                    <BellOff className="w-3.5 h-3.5" />
                    <span>Pause Alerts</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setShowVapidConfig((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{showVapidConfig ? 'Hide VAPID Key' : 'VAPID Certificate'}</span>
              </button>

              {pushStatus.lastAlertAt && (
                <span className="ml-auto text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Last alert dispatched: {pushStatus.lastAlertAt}
                </span>
              )}
            </div>

            {pushStatus.token && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-[11px]">
                <span className="font-mono truncate text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  FCM Token: {pushStatus.token.slice(0, 22)}...{pushStatus.token.slice(-10)}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyToken()}
                  className="inline-flex items-center gap-1 font-bold text-royal-blue dark:text-dark-primary shrink-0 cursor-pointer"
                >
                  {tokenCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{tokenCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}

            {showVapidConfig && (
              <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2">
                <label className="block text-[11px] font-bold">
                  Optional Firebase Web Push VAPID Public Key
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={vapidOverride}
                    onChange={(e) => setVapidOverride(e.target.value)}
                    placeholder="Paste Firebase Project Settings → Cloud Messaging Web Push key..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-navy text-xs font-mono"
                  />
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleEnablePush()}
                    className="px-3 py-1.5 rounded-lg bg-royal-blue text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    Register FCM Token
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold flex items-center gap-2">
                <Bell className="w-4 h-4 text-royal-blue" />
                Notifications Feed
              </h2>
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {unreadCount} unread
              </span>
            </div>

            <div className="space-y-3">
            {notifications.map((n) => {
              const Icon =
                n.category === 'Emergency Alert'
                  ? AlertTriangle
                  : n.category === 'Ready for Review'
                    ? Sparkles
                    : n.category === 'Community'
                      ? Users
                      : ShieldCheck;

              const badgeStyle =
                n.category === 'Emergency Alert'
                  ? 'bg-danger-red/15 text-danger-red'
                  : n.category === 'Ready for Review'
                    ? 'bg-electric-purple/15 text-electric-purple dark:text-purple-300'
                    : n.category === 'Community'
                      ? 'bg-royal-blue/15 text-royal-blue dark:text-blue-300'
                      : 'bg-civic-green/15 text-civic-green';

              return (
                <div
                  key={n.id}
                  onClick={() => void markNotificationRead(n.id)}
                  className={`p-4 rounded-2xl border transition-colors cursor-pointer ${
                    !n.read
                      ? 'bg-royal-blue/5 dark:bg-royal-blue/10 border-royal-blue/30'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${badgeStyle}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${badgeStyle}`}>
                          {n.category}
                        </span>
                        <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {n.timeAgo}
                        </span>
                      </div>
                      <div className="text-sm font-bold">{n.title}</div>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        {n.body}
                      </p>
                      {n.relatedTicketId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void markNotificationRead(n.id);
                            navigate('track-progress', n.relatedTicketId);
                          }}
                          className="pt-1 inline-flex items-center text-xs font-bold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
                        >
                          Open Ticket {n.relatedTicketId} →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Citizen Profile Card */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <SafeImage
                  src={userProfile.photoUrl || STITCH_IMAGES.AVATAR_CITIZEN}
                  alt={userProfile.displayName}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-royal-blue/30"
                />
                <div>
                  <h2 className="font-heading text-xl font-extrabold">{userProfile.displayName}</h2>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {userProfile.email}
                  </p>
                  <div className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-civic-green/15 text-civic-green text-[11px] font-bold">
                    <Award className="w-3.5 h-3.5" />
                    <span>{userProfile.ward} • Verified Citizen • Civic Champion</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Citizen Impact Counters */}
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: 'Reports', value: String(14 + complaints.length - 3) },
                { label: 'Verified', value: '14' },
                { label: 'Upvotes', value: '86' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low text-center border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <div className="font-heading text-xl font-extrabold text-royal-blue dark:text-dark-primary">
                    {stat.value}
                  </div>
                  <div className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            {!editing ? (
              <>
                <div className="space-y-2.5 text-xs pt-1">
                  <div className="flex items-center justify-between py-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <span className="flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <Languages className="w-3.5 h-3.5" /> Preferred Language
                    </span>
                    <span className="font-bold">
                      {userProfile.preferredLanguage === 'te'
                        ? 'తెలుగు (Telugu)'
                        : userProfile.preferredLanguage === 'hi'
                          ? 'हिंदी (Hindi)'
                          : 'English / తెలుగు'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <span className="flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <Smartphone className="w-3.5 h-3.5" /> Alert Channels
                    </span>
                    <span className="font-bold">{userProfile.alertChannels || 'Push + SMS'}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Registered Mobile
                    </span>
                    <span className="font-mono font-bold">{userProfile.phone || '+91 98480 14210'}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="w-full py-2.5 px-4 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Edit Profile Details</span>
                </button>
              </>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold mb-1">Full Name</label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Home Ward</label>
                    <select
                      value={wardInput}
                      onChange={(e) => setWardInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                    >
                      {['Ward 08', 'Ward 09', 'Ward 11', 'Ward 12', 'Ward 14'].map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Language</label>
                    <select
                      value={langInput}
                      onChange={(e) => setLangInput(e.target.value as LanguageCode)}
                      className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                    >
                      <option value="en">English</option>
                      <option value="te">తెలుగు (Telugu)</option>
                      <option value="hi">हिंदी (Hindi)</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Mobile</label>
                    <input
                      type="text"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Alert Channels</label>
                    <select
                      value={channelsInput}
                      onChange={(e) => setChannelsInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                    >
                      <option value="Push + SMS">Push + SMS</option>
                      <option value="Push Only">Push Only</option>
                      <option value="SMS + Voice Call">SMS + Voice Call</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-xl bg-civic-green text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </CitizenShell>
  );
};
