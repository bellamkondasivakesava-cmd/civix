import React, { useState } from 'react';
import {
  Camera,
  Mic,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ThumbsUp,
  MapPin,
  ArrowRight,
  Bell,
  Sparkles,
  FileText,
  UserCheck,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { CitizenShell } from '../components/CitizenShell';
import { LiveCivicGoogleMap } from '../components/LiveCivicGoogleMap';
import { useApp } from '../context/AppContext';
import { translateStatus, translateDepartment } from '../i18n/translations';
import type { Complaint } from '../types';

function statusBadgeClass(status: Complaint['status']): string {
  switch (status) {
    case 'Resolved':
      return 'bg-civic-green/15 text-civic-green';
    case 'Verification Ready':
      return 'bg-electric-purple/15 text-electric-purple dark:text-purple-300';
    case 'Pending Local Leader':
      return 'bg-amber-alert/15 text-amber-700 dark:text-amber-300';
    case 'Routed to Department':
    case 'In Progress':
    case 'Work Started':
    case 'Assigned':
      return 'bg-royal-blue/15 text-royal-blue dark:text-blue-300';
    case 'Reopened':
    case 'Rejected':
      return 'bg-danger-red/15 text-danger-red';
    default:
      return 'bg-amber-alert/15 text-amber-700 dark:text-amber-300';
  }
}



export const CitizenDashboardView: React.FC = () => {
  const { complaints, notifications, userProfile, mapLastUpdatedAt, navigate, language, t } = useApp();
  const [activePinId, setActivePinId] = useState<string>(complaints[0]?.id || 'CF-2026-00125');
  const [mapFilter, setMapFilter] = useState<'all' | 'emergency' | 'pending-leader' | 'active'>('all');

  const visiblePins = complaints.filter((c) => {
    if (mapFilter === 'emergency') return c.isEmergency || c.priority === 'Emergency';
    if (mapFilter === 'pending-leader') return c.status === 'Pending Local Leader';
    if (mapFilter === 'active') return c.status !== 'Resolved';
    return true;
  });

  const activePin =
    visiblePins.find((c) => c.id === activePinId) || visiblePins[0] || complaints[0];

  const pendingLeaderCount = complaints.filter((c) => c.status === 'Pending Local Leader').length;
  const pendingReview = complaints.filter((c) => c.status === 'Verification Ready').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length + 13;
  const totalUpvotes = complaints.reduce((acc, c) => acc + c.upvoteCount, 0);

  return (
    <CitizenShell
      pageTitle={`${t.welcomeBack}, ${userProfile.displayName.split(' ')[0]}`}
      pageSubtitle={`${userProfile.ward} ${t.citizenDashSubtitle}`}
      headerRight={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('local-leader')}
            className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-civic-green/10 text-civic-green text-xs font-bold hover:bg-civic-green/20 cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{t.navLocalLeader} ({pendingLeaderCount})</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('voice-assistant')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-electric-purple/10 text-electric-purple dark:text-purple-300 text-xs font-bold hover:bg-electric-purple/20 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{t.voiceReport}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('report-issue')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{t.reportIssue}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: t.kpiActiveReports,
              value: String(complaints.filter((c) => c.status !== 'Resolved').length),
              sub: `${pendingLeaderCount} ${t.kpiAwaitingLeader}`,
              icon: FileText,
              tone: 'bg-royal-blue/10 text-royal-blue',
            },
            {
              label: t.kpiReadySignoff,
              value: String(pendingReview),
              sub: 'AI Match ≥ 94%',
              icon: Sparkles,
              tone: 'bg-electric-purple/10 text-electric-purple',
            },
            {
              label: t.kpiVerifiedResolved,
              value: String(resolvedCount),
              sub: t.kpiWithinPeriod,
              icon: CheckCircle2,
              tone: 'bg-civic-green/10 text-civic-green',
            },
            {
              label: t.kpiCommunityImpact,
              value: `${totalUpvotes}`,
              sub: t.kpiNeighborsHelped,
              icon: ThumbsUp,
              tone: 'bg-amber-alert/15 text-amber-600 dark:text-amber-400',
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 flex items-start justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {kpi.label}
                  </div>
                  <div className="font-heading text-2xl sm:text-3xl font-extrabold mt-1">
                    {kpi.value}
                  </div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    {kpi.sub}
                  </div>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Dynamic Ward Map + Resolution Spotlight */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-heading text-base font-bold flex items-center gap-2">
                  <span>{t.liveMapTitle}</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-civic-green/15 text-civic-green text-[10px] font-mono font-bold">
                    <RefreshCw className="w-2.5 h-2.5" />
                    {mapLastUpdatedAt}
                  </span>
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.liveMapSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('hotspot-map')}
                className="text-xs font-semibold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
              >
                {t.fullHotspotMap}
              </button>
            </div>

            {/* Map Filter Pills & Color Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: `${t.filterAll} (${complaints.length})` },
                    { id: 'emergency', label: t.filterEmergency },
                    { id: 'pending-leader', label: t.filterPendingLeader },
                    { id: 'active', label: t.filterActive },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setMapFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      mapFilter === f.id
                        ? 'bg-royal-blue text-white'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-semibold">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-danger-red" />{t.filterEmergency}</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-alert" />{t.filterPendingLeader}</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-royal-blue" />{t.filterActive}</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-civic-green" />{translateStatus('Resolved', language)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <LiveCivicGoogleMap
                heightClass="h-80"
                complaints={visiblePins}
                selectedComplaintId={activePin?.id}
                onSelectComplaint={(c) => setActivePinId(c.id)}
                initialZoom={14}
              />

              {/* Selected Pin Action Strip */}
              {activePin && (
                <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-royal-blue dark:text-dark-primary">
                        {activePin.ticketNumber}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${statusBadgeClass(activePin.status)}`}>
                        {translateStatus(activePin.status, language)}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-light-on-surface-variant">
                        • {activePin.workingPeriodLabel}
                      </span>
                    </div>
                    <div className="text-sm font-bold truncate mt-0.5">{activePin.title}</div>
                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {activePin.address} → {translateDepartment(activePin.department, language)} ({activePin.lat.toFixed(4)}°, {activePin.lng.toFixed(4)}°)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('track-progress', activePin.id)}
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t.trackProblem}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Resolution Spotlight + Recent Notifications */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-heading text-base font-bold">{t.spotlightTitle}</h2>
                <span className="font-mono text-xs font-bold text-electric-purple dark:text-purple-300">
                  CF-2026-00125
                </span>
              </div>
              <div className="mb-3 px-3 py-2 rounded-xl bg-royal-blue/10 text-royal-blue dark:text-blue-300 text-xs font-bold flex items-center justify-between">
                <span>{t.colWorkingPeriod}: 24 Hours (1 Day)</span>
                <span>2h 58m</span>
              </div>
              <div className="space-y-2.5">
                {[
                  { label: 'Submitted by Citizen (Ward 14)', time: '08:14 AM', done: true },
                  { label: 'Local Leader Verified & Approved', time: '08:19 AM', done: true },
                  { label: 'Direct to Roads & Bridges — Crew #12', time: '08:22 AM', done: true },
                  { label: 'AI Vision Verified (94% Match)', time: '11:12 AM', done: true },
                  { label: 'Awaiting Citizen Sign-off', time: 'Action Required', done: false },
                ].map((step) => (
                  <div key={step.label} className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <div className="flex items-center gap-2.5">
                      {step.done ? (
                        <CheckCircle2 className="w-4 h-4 text-civic-green shrink-0" />
                      ) : (
                        <Clock className="w-4 h-4 text-amber-alert shrink-0" />
                      )}
                      <span className={step.done ? '' : 'font-semibold text-royal-blue dark:text-dark-primary'}>
                        {step.label}
                      </span>
                    </div>
                    <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {step.time}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => navigate('track-progress', 'CF-2026-00125')}
                className="mt-4 w-full py-2.5 rounded-xl bg-civic-green hover:bg-green-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{t.spotlightCta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-heading text-base font-bold flex items-center gap-2">
                  <Bell className="w-4 h-4 text-royal-blue" />
                  {t.recentAlertsTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('notifications-profile')}
                  className="text-xs font-semibold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
                >
                  {t.viewAll}
                </button>
              </div>
              <div className="space-y-2.5">
                {notifications.slice(0, 3).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() =>
                      n.relatedTicketId
                        ? navigate('track-progress', n.relatedTicketId)
                        : navigate('notifications-profile')
                    }
                    className="w-full text-left p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-royal-blue dark:text-dark-primary">
                        {n.category}
                      </span>
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {n.timeAgo}
                      </span>
                    </div>
                    <div className="text-xs font-semibold mt-0.5 line-clamp-1">{n.title}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Complaints Table with Working Period & Routing Column */}
        <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-bold">{t.trackedComplaintsTitle}</h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.trackedComplaintsSub}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('emergency-center')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-danger-red/10 text-danger-red text-xs font-bold hover:bg-danger-red/20 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t.emergencyDirectAlert}</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <tr>
                  <th className="px-5 py-3 font-semibold">{t.colTicket}</th>
                  <th className="px-5 py-3 font-semibold">{t.colIssueDept}</th>
                  <th className="px-5 py-3 font-semibold">{t.colWorkingPeriod}</th>
                  <th className="px-5 py-3 font-semibold">{t.colApprovalRoute}</th>
                  <th className="px-5 py-3 font-semibold">{t.colStatus}</th>
                  <th className="px-5 py-3 font-semibold text-right">{t.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {complaints.slice(0, 8).map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container-low/70 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-royal-blue dark:text-dark-primary whitespace-nowrap">
                      {c.ticketNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-sm">{c.title}</div>
                      <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {c.ward} → {translateDepartment(c.department, language)}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-mono font-semibold whitespace-nowrap">
                      {c.workingPeriodLabel}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {c.bypassedLeader ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-danger-red/15 text-danger-red text-[11px] font-bold">
                          <Zap className="w-3 h-3" /> {t.filterEmergency}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold">{c.leaderApprovalStatus}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${statusBadgeClass(c.status)}`}>
                        {translateStatus(c.status, language)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate('track-progress', c.id)}
                        className="text-xs font-semibold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
                      >
                        {t.trackShort}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </CitizenShell>
  );
};
