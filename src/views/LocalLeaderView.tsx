import React, { useState } from 'react';
import {
  UserCheck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  ArrowRight,
  MapPin,
  Building2,
  ShieldCheck,
  ArrowLeft,
  Sun,
  Moon,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WARD_LEADERS, STITCH_IMAGES } from '../data/seedData';
import { SafeImage } from '../components/SafeImage';
import { OfflineSyncIndicator } from '../components/OfflineSyncIndicator';

const WORKING_PERIOD_OPTIONS = [
  { hours: 12, label: '12 Hours (Urgent Same-Day)' },
  { hours: 24, label: '24 Hours (1 Working Day)' },
  { hours: 48, label: '48 Hours (2 Working Days)' },
  { hours: 72, label: '72 Hours (3 Working Days)' },
  { hours: 120, label: '5 Days (Major Repair)' },
];

export const LocalLeaderView: React.FC = () => {
  const {
    complaints,
    approveComplaintAsLeader,
    rejectComplaintAsLeader,
    navigate,
    theme,
    toggleTheme,
  } = useApp();

  const [selectedWard, setSelectedWard] = useState<string>('All');
  const [periodById, setPeriodById] = useState<Record<string, number>>({});
  const [remarksById, setRemarksById] = useState<Record<string, string>>({});
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const wardFiltered =
    selectedWard === 'All'
      ? complaints
      : complaints.filter((c) => c.ward === selectedWard);

  const pendingQueue = wardFiltered.filter(
    (c) => !c.bypassedLeader && c.leaderApprovalStatus === 'Pending',
  );
  const approvedList = wardFiltered.filter(
    (c) => c.leaderApprovalStatus === 'Approved',
  );
  const bypassedEmergencies = wardFiltered.filter((c) => c.bypassedLeader || c.isEmergency);

  const activeLeader =
    selectedWard !== 'All' && WARD_LEADERS[selectedWard]
      ? WARD_LEADERS[selectedWard]
      : WARD_LEADERS['Ward 14'];

  return (
    <div className="min-h-screen bg-slate-canvas dark:bg-dark-navy text-light-on-surface dark:text-dark-on-surface">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
              aria-label="Back to home"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="font-heading text-lg sm:text-xl font-extrabold flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-civic-green" />
                Local Area Leader Verification Desk
              </h1>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {activeLeader.name} • {activeLeader.title}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <OfflineSyncIndicator compact />
            <button
              type="button"
              onClick={() => navigate('emergency-center')}
              title="Emergency Civic SOS Center"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-danger-red hover:bg-red-600 text-white text-xs font-extrabold cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">SOS</span>
            </button>
            <select
              value={selectedWard}
              onChange={(e) => setSelectedWard(e.target.value)}
              aria-label="Filter by ward"
              className="px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-xs font-bold"
            >
              <option value="All">All City Wards</option>
              {Object.keys(WARD_LEADERS).map((w) => (
                <option key={w} value={w}>
                  {w} — {WARD_LEADERS[w].name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => navigate('municipal-dashboard')}
              className="px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-bold hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              Municipal Ops →
            </button>
            <button
              type="button"
              onClick={() => navigate('hotspot-map')}
              className="px-3 py-2 rounded-xl bg-royal-blue text-white text-xs font-bold cursor-pointer"
            >
              Live Map
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Emergency Direct Bypass Policy Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-civic-green/20 text-green-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="font-heading text-sm sm:text-base font-extrabold">
                Verified Community Gatekeeper → Direct Department Auto-Routing
              </div>
              <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                Verify local area problems, assign an accountable <strong>Working Period</strong>, and approve them to route <strong>directly to the related Municipal Department</strong>. For <strong>Emergencies</strong>, no middle person is required — emergency alerts automatically bypass this desk and go straight to Rapid Response Departments.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('emergency-center')}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-danger-red hover:bg-red-600 text-white text-xs font-bold cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            <span>Emergency Direct Desk</span>
          </button>
        </div>

        {/* 4 Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Awaiting Leader Verification',
              value: String(pendingQueue.length),
              sub: 'Verify & set working period',
              tone: 'text-amber-600 dark:text-amber-400',
            },
            {
              label: 'Approved → Related Dept',
              value: String(approvedList.length),
              sub: 'Directly routed on approval',
              tone: 'text-civic-green',
            },
            {
              label: 'Emergency Direct Bypass',
              value: String(bypassedEmergencies.length),
              sub: 'No middle person delay',
              tone: 'text-danger-red',
            },
            {
              label: 'Avg Approved Working Period',
              value: '36 hrs',
              sub: 'Tracked live on map & audit log',
              tone: 'text-royal-blue dark:text-dark-primary',
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5"
            >
              <div className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {kpi.label}
              </div>
              <div className={`font-heading text-2xl sm:text-3xl font-extrabold mt-1 ${kpi.tone}`}>
                {kpi.value}
              </div>
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {kpi.sub}
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left 8 Columns: Pending Verification Cards */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold">
                Pending Area Problems for Verification ({pendingQueue.length})
              </h2>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Approving routes directly to the matched department
              </span>
            </div>

            {pendingQueue.length === 0 ? (
              <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-10 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-civic-green mx-auto" />
                <div className="font-heading text-base font-bold">
                  All Pending Area Reports Verified!
                </div>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md mx-auto">
                  Every standard citizen issue in this view has been verified and routed directly to its related municipal department. Submit a new non-emergency report to test live leader approval.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('report-issue')}
                  className="px-4 py-2 rounded-xl bg-royal-blue text-white text-xs font-bold cursor-pointer"
                >
                  Submit New Citizen Report
                </button>
              </div>
            ) : (
              pendingQueue.map((item) => {
                const chosenHours = periodById[item.id] ?? item.workingPeriodHours ?? 48;
                const remarks = remarksById[item.id] ?? '';
                const wardLeader = WARD_LEADERS[item.ward] || activeLeader;

                return (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-dark-surface border border-amber-alert/40 rounded-2xl p-5 space-y-4 shadow-xs"
                  >
                    <div className="grid sm:grid-cols-12 gap-4">
                      <div className="sm:col-span-4">
                        <div className="relative h-44 rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                          <SafeImage
                            src={item.beforePhotoUrl || STITCH_IMAGES.BEFORE_POTHOLE}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-amber-alert text-slate-950 text-[10px] font-extrabold">
                            PENDING LEADER CHECK
                          </span>
                        </div>
                      </div>

                      <div className="sm:col-span-8 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-extrabold text-royal-blue dark:text-dark-primary">
                              {item.ticketNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-[11px] font-bold">
                              {item.ward}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-amber-alert/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                              {item.priority} Priority
                            </span>
                          </div>
                          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Reported by {item.reporterName || 'Verified Citizen'}
                          </span>
                        </div>

                        <h3 className="font-heading text-base font-extrabold">{item.title}</h3>
                        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {item.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span className="inline-flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            <MapPin className="w-3.5 h-3.5 text-royal-blue" />
                            {item.address}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-royal-blue/10 text-royal-blue dark:text-blue-300 font-bold">
                            <Building2 className="w-3.5 h-3.5" />
                            Direct Target Dept: {item.department}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Working Period & Leader Remarks Controls */}
                    <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                          <Clock className="w-3 h-3 inline mr-1" />
                          Assign Working Period
                        </label>
                        <select
                          value={chosenHours}
                          onChange={(e) =>
                            setPeriodById((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-xs font-semibold"
                        >
                          {WORKING_PERIOD_OPTIONS.map((opt) => (
                            <option key={opt.hours} value={opt.hours}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                          Local Leader Verification Note
                        </label>
                        <input
                          type="text"
                          value={remarks}
                          onChange={(e) =>
                            setRemarksById((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder={`Verified on ground in ${item.ward}; approve for ${item.department}`}
                          className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-xs"
                        />
                      </div>
                    </div>

                    {rejectingId === item.id ? (
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Reason for returning ticket to citizen..."
                          className="flex-1 px-3 py-2 rounded-xl border border-danger-red/40 bg-slate-canvas dark:bg-dark-navy text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            void rejectComplaintAsLeader(
                              item.id,
                              rejectReason,
                              `${wardLeader.name} (${item.ward} Leader)`,
                            );
                            setRejectingId(null);
                            setRejectReason('');
                          }}
                          className="px-4 py-2 rounded-xl bg-danger-red text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm Return
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectingId(null)}
                          className="px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setRejectingId(item.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-danger-red/40 text-danger-red hover:bg-danger-red/10 text-xs font-bold cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Return / Reject</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void approveComplaintAsLeader(
                              item.id,
                              chosenHours,
                              remarks,
                              `${wardLeader.name} (${item.ward} Leader)`,
                            )
                          }
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-civic-green hover:bg-green-700 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Verify & Approve → Direct to {item.department}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Right 4 Columns: Emergency Direct Bypass Monitor + Approved Ledger */}
          <div className="lg:col-span-4 space-y-6">
            {/* Emergency Direct Bypass Monitor */}
            <div className="bg-white dark:bg-dark-surface border border-danger-red/35 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-sm font-extrabold text-danger-red flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Emergency Bypass (No Middle Person)
                </h2>
                <span className="px-2 py-0.5 rounded bg-danger-red/15 text-danger-red text-[10px] font-bold">
                  DIRECT
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                These critical alerts skipped Local Leader review automatically and routed straight to the related department.
              </p>
              <div className="space-y-2.5">
                {bypassedEmergencies.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => navigate('track-progress', em.id)}
                    className="w-full text-left p-3 rounded-xl bg-danger-red/5 hover:bg-danger-red/10 border border-danger-red/20 space-y-1 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-bold text-danger-red">{em.ticketNumber}</span>
                      <span className="font-semibold text-light-on-surface-variant">{em.workingPeriodLabel}</span>
                    </div>
                    <div className="text-xs font-bold line-clamp-1">{em.title}</div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Direct → <strong>{em.department}</strong> ({em.ward})
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Approved & Routed to Department */}
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-3">
              <h2 className="font-heading text-sm font-extrabold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-civic-green" />
                Approved & Routed to Departments
              </h2>
              <div className="space-y-2.5">
                {approvedList.map((ap) => (
                  <button
                    key={ap.id}
                    type="button"
                    onClick={() => navigate('track-progress', ap.id)}
                    className="w-full text-left p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high space-y-1 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-bold text-royal-blue dark:text-dark-primary">
                        {ap.ticketNumber}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-civic-green/15 text-civic-green font-bold">
                        {ap.status}
                      </span>
                    </div>
                    <div className="text-xs font-bold line-clamp-1">{ap.title}</div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {ap.department} • Working Period: <strong>{ap.workingPeriodLabel}</strong>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
