import React, { useState } from 'react';
import {
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ScanEye,
  Users,
  Activity,
  Repeat,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  Ban,
} from 'lucide-react';
import { MunicipalShell } from '../components/MunicipalShell';
import { useApp } from '../context/AppContext';
import { DEPARTMENT_BENCHMARKS } from '../data/seedData';

export const MunicipalDashboardView: React.FC = () => {
  const { complaints, crews, recurringZones, escalateOverdueTicket, navigate, showToast } = useApp();
  const [priorityFilter, setPriorityFilter] = useState<string>('All');

  const nowMs = Date.now();
  const isOverdueTicket = (c: (typeof complaints)[number]) =>
    c.status !== 'Resolved' &&
    c.status !== 'Verification Ready' &&
    c.completionProgress < 100 &&
    Boolean(c.targetCompletionAt && new Date(c.targetCompletionAt).getTime() < nowMs);

  const overdueOrEscalated = complaints.filter(
    (c) => c.status !== 'Resolved' && (isOverdueTicket(c) || Boolean(c.escalationLevel && c.escalationLevel > 0)),
  );
  const emergencyCount = complaints.filter((c) => c.priority === 'Emergency' && c.status !== 'Resolved').length;
  const verificationReadyCount = complaints.filter((c) => c.status === 'Verification Ready').length;
  const activeCrewCount = crews.filter((cr) => cr.status !== 'Available').length;

  const filteredQueue =
    priorityFilter === 'All'
      ? complaints
      : priorityFilter === 'Overdue'
        ? overdueOrEscalated
        : complaints.filter((c) => c.priority === priorityFilter);

  const exportOperationsCsv = () => {
    const header = ['Ticket', 'Title', 'Ward', 'Department', 'Priority', 'Status', 'AI Confidence', 'Upvotes'];
    const rows = complaints.map((c) => [
      c.ticketNumber,
      `"${c.title.replace(/"/g, '""')}"`,
      c.ward,
      c.department,
      c.priority,
      c.status,
      `${c.aiConfidence}%`,
      String(c.upvoteCount),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `civicfix-operations-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Operations CSV report downloaded.', 'success');
  };

  return (
    <MunicipalShell
      pageTitle="Municipal Operations & Intelligence Center"
      pageSubtitle="Citywide SLA performance, AI verification throughput, crew utilization, and live priority queue"
      headerRight={
        <button
          type="button"
          onClick={exportOperationsCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Operations Report</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* 6 Executive KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {[
            { label: 'Active Tickets', value: String(complaints.filter((c) => c.status !== 'Resolved').length + 42), delta: '-8% wk', tone: 'text-royal-blue' },
            { label: 'Emergencies Live', value: String(emergencyCount), delta: 'Avg 18m ETA', tone: 'text-danger-red' },
            { label: 'AI Verification Queue', value: String(verificationReadyCount), delta: '94% avg match', tone: 'text-electric-purple' },
            { label: 'SLA Compliance', value: '92.4%', delta: '+2.1% mo', tone: 'text-civic-green' },
            { label: 'Crews Deployed', value: `${activeCrewCount}/${crews.length}`, delta: '84% load', tone: 'text-amber-600 dark:text-amber-400' },
            { label: 'Chronic Zones', value: String(recurringZones.length + 6), delta: '₹14.2L spend', tone: 'text-cyan-600 dark:text-cyan-400' },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4"
            >
              <div className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {kpi.label}
              </div>
              <div className={`font-heading text-2xl font-extrabold mt-1 ${kpi.tone}`}>
                {kpi.value}
              </div>
              <div className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {kpi.delta}
              </div>
            </div>
          ))}
        </div>

        {/* Live Overdue & SLA Breach Watchdog Bar */}
        {overdueOrEscalated.length > 0 && (
          <div className="rounded-2xl border border-danger-red/40 bg-danger-red/10 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-danger-red text-white flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-heading text-sm sm:text-base font-extrabold text-danger-red">
                    SLA Watchdog: {overdueOrEscalated.length} Overdue / Escalated{' '}
                    {overdueOrEscalated.length === 1 ? 'Ticket' : 'Tickets'} Requiring Recovery Action
                  </h2>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Allotted working period missed or breach escalated — freeze contractor payout and dispatch backup crews immediately.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPriorityFilter('Overdue')}
                className="px-3 py-1.5 rounded-lg bg-danger-red text-white text-xs font-bold cursor-pointer"
              >
                Filter Overdue Queue ({overdueOrEscalated.length})
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              {overdueOrEscalated.map((c) => (
                <div
                  key={c.id}
                  className="bg-white dark:bg-dark-surface rounded-xl border border-danger-red/30 p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-danger-red">
                        {c.ticketNumber}
                      </span>
                      {c.escalationLevel ? (
                        <span className="px-2 py-0.5 rounded bg-danger-red text-white text-[10px] font-bold">
                          TIER {c.escalationLevel} ESCALATED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-alert/25 text-amber-900 dark:text-amber-200 text-[10px] font-bold">
                          DEADLINE BREACHED
                        </span>
                      )}
                      {c.contractorPaymentHold && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                          <Ban className="w-2.5 h-2.5" />
                          Payout Hold
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold mt-1 truncate">{c.title}</div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {c.ward} • {c.department} • {c.escalatedTo || c.slaRemainingLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(c.escalationLevel || 0) < 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          void escalateOverdueTicket(
                            c.id,
                            'Municipal Command SLA Watchdog automatic escalation & backup crew dispatch.',
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-danger-red hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                      >
                        {c.escalationLevel ? 'Escalate Tier 2' : 'Escalate & Reassign'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate('track-progress', c.id)}
                      className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-bold cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Overdue & SLA Breach Watchdog Bar */}
        {overdueOrEscalated.length > 0 && (
          <div className="rounded-2xl border border-danger-red/40 bg-danger-red/10 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-danger-red text-white flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-heading text-sm sm:text-base font-extrabold text-danger-red">
                    SLA Watchdog: {overdueOrEscalated.length} Overdue / Escalated{' '}
                    {overdueOrEscalated.length === 1 ? 'Ticket' : 'Tickets'} Requiring Recovery Action
                  </h2>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Allotted working period missed or breach escalated — freeze contractor payout and dispatch backup crews immediately.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPriorityFilter('Overdue')}
                className="px-3 py-1.5 rounded-lg bg-danger-red text-white text-xs font-bold cursor-pointer"
              >
                Filter Overdue Queue ({overdueOrEscalated.length})
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              {overdueOrEscalated.map((c) => (
                <div
                  key={c.id}
                  className="bg-white dark:bg-dark-surface rounded-xl border border-danger-red/30 p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-danger-red">
                        {c.ticketNumber}
                      </span>
                      {c.escalationLevel ? (
                        <span className="px-2 py-0.5 rounded bg-danger-red text-white text-[10px] font-bold">
                          TIER {c.escalationLevel} ESCALATED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-alert/25 text-amber-900 dark:text-amber-200 text-[10px] font-bold">
                          DEADLINE BREACHED
                        </span>
                      )}
                      {c.contractorPaymentHold && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                          <Ban className="w-2.5 h-2.5" />
                          Payout Hold
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold mt-1 truncate">{c.title}</div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {c.ward} • {c.department} • {c.escalatedTo || c.slaRemainingLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(c.escalationLevel || 0) < 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          void escalateOverdueTicket(
                            c.id,
                            'Municipal Command SLA Watchdog automatic escalation & backup crew dispatch.',
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-danger-red hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                      >
                        {c.escalationLevel ? 'Escalate Tier 2' : 'Escalate & Reassign'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate('track-progress', c.id)}
                      className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-bold cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Analytics Modules Row */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Department SLA Performance */}
          <div className="lg:col-span-5 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-royal-blue" />
                Department SLA Performance
              </h2>
              <button
                type="button"
                onClick={() => navigate('reports-analytics')}
                className="text-xs font-semibold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
              >
                Full Analytics →
              </button>
            </div>
            <div className="space-y-3.5">
              {DEPARTMENT_BENCHMARKS.map((dept) => (
                <div key={dept.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{dept.name}</span>
                    <span className="font-mono font-bold">
                      {dept.slaCompliance}% • {dept.avgHours}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        dept.tone === 'green'
                          ? 'bg-civic-green'
                          : dept.tone === 'amber'
                            ? 'bg-amber-alert'
                            : dept.tone === 'purple'
                              ? 'bg-electric-purple'
                              : 'bg-royal-blue'
                      }`}
                      style={{ width: `${dept.slaCompliance}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4 Quick Intelligence Modules */}
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {[
              {
                title: 'AI Repair Verification Console',
                metric: '94% Avg Vision Confidence',
                desc: 'Audit before-and-after geo-tagged repair uploads before ticket closure.',
                icon: ScanEye,
                tone: 'bg-electric-purple/10 text-electric-purple',
                route: 'ai-verification' as const,
              },
              {
                title: 'Department & Crew Dispatch',
                metric: `${crews.length} Active Municipal Crews`,
                desc: 'Monitor field workloads, reassign crews, and trigger AI dispatch assist.',
                icon: Users,
                tone: 'bg-royal-blue/10 text-royal-blue',
                route: 'departments' as const,
              },
              {
                title: 'Recurring Problem Detection',
                metric: '9 Chronic Failure Zones',
                desc: 'Track repeated patch failures, contractor rework rates, and preventive audits.',
                icon: Repeat,
                tone: 'bg-amber-alert/15 text-amber-600 dark:text-amber-400',
                route: 'recurring-monitor' as const,
              },
              {
                title: 'Predictive Hotspot Map',
                metric: '4 High-Risk Clusters Flagged',
                desc: 'Cross-reference rainfall models with live citizen complaint clusters.',
                icon: AlertTriangle,
                tone: 'bg-danger-red/10 text-danger-red',
                route: 'hotspot-map' as const,
              },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.title}
                  type="button"
                  onClick={() => navigate(mod.route)}
                  className="text-left bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-royal-blue rounded-2xl p-5 flex flex-col justify-between transition-colors cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${mod.tone}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <ArrowRight className="w-4 h-4 text-light-on-surface-variant" />
                    </div>
                    <h3 className="font-heading text-sm font-bold">{mod.title}</h3>
                    <div className="text-xs font-mono font-bold text-royal-blue dark:text-dark-primary mt-0.5">
                      {mod.metric}
                    </div>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Priority Complaint Queue + Live Activity Feed */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-bold">Priority Complaint Queue</h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Ranked by AI hazard severity, SLA countdown, and clustered citizen upvotes
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {['All', 'Overdue', 'Emergency', 'High', 'Medium'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriorityFilter(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      priorityFilter === p
                        ? p === 'Overdue'
                          ? 'bg-danger-red text-white'
                          : 'bg-royal-blue text-white'
                        : p === 'Overdue' && overdueOrEscalated.length > 0
                          ? 'border border-danger-red/50 text-danger-red'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {p === 'Overdue' ? `Overdue (${overdueOrEscalated.length})` : p}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low text-[11px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Ticket</th>
                    <th className="px-5 py-3 font-semibold">Issue & Ward</th>
                    <th className="px-5 py-3 font-semibold">Crew / Dept</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {filteredQueue.map((c) => (
                    <tr key={c.id} className="hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container-low/60">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-royal-blue dark:text-dark-primary whitespace-nowrap">
                        {c.ticketNumber}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-xs sm:text-sm">{c.title}</div>
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {c.ward} • {c.upvoteCount} upvotes • {c.slaRemainingLabel}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs whitespace-nowrap">
                        {c.assignedCrewName || (
                          <span className="text-amber-600 dark:text-amber-400 font-semibold">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                            c.status === 'Resolved'
                              ? 'bg-civic-green/15 text-civic-green'
                              : c.status === 'Verification Ready'
                                ? 'bg-electric-purple/15 text-electric-purple dark:text-purple-300'
                                : c.priority === 'Emergency'
                                  ? 'bg-danger-red/15 text-danger-red'
                                  : 'bg-royal-blue/15 text-royal-blue dark:text-blue-300'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                        {isOverdueTicket(c) && (c.escalationLevel || 0) < 2 ? (
                          <button
                            type="button"
                            onClick={() =>
                              void escalateOverdueTicket(
                                c.id,
                                'Escalated from Municipal Operations Queue due to expired working period.',
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-danger-red hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Escalate SLA
                          </button>
                        ) : c.status === 'Verification Ready' ? (
                          <button
                            type="button"
                            onClick={() => navigate('ai-verification', c.id)}
                            className="px-2.5 py-1 rounded-lg bg-electric-purple text-white text-xs font-bold cursor-pointer"
                          >
                            Verify AI
                          </button>
                        ) : !c.assignedCrewId ? (
                          <button
                            type="button"
                            onClick={() => navigate('departments')}
                            className="px-2.5 py-1 rounded-lg bg-royal-blue text-white text-xs font-bold cursor-pointer"
                          >
                            Dispatch
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate('track-progress', c.id)}
                            className="text-xs font-semibold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
                          >
                            Audit →
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live Activity Feed */}
          <div className="lg:col-span-4 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-4">
            <h2 className="font-heading text-base font-bold flex items-center gap-2">
              <Activity className="w-4 h-4 text-civic-green" />
              Live Operations Stream
            </h2>
            <div className="space-y-3">
              {[
                {
                  icon: CheckCircle2,
                  tone: 'text-civic-green',
                  title: 'AI Match 94% on CF-2026-00125',
                  sub: 'MG Road Junction repair verified — awaiting final approval',
                  time: '6m ago',
                },
                {
                  icon: AlertTriangle,
                  tone: 'text-danger-red',
                  title: 'Crew #04 En Route to Ward 11',
                  sub: 'Live sparking feeder cable isolated at Sector 3 Market',
                  time: '14m ago',
                },
                {
                  icon: Clock,
                  tone: 'text-amber-alert',
                  title: 'Chronic Zone REC-W14-02 Escalated',
                  sub: '5th failure in 90 days — sub-surface leak suspected',
                  time: '32m ago',
                },
                {
                  icon: Users,
                  tone: 'text-royal-blue',
                  title: '6 Reports Merged into CF-2026-00121',
                  sub: 'Uncovered manhole on Tank Bund Feeder Road flagged urgent',
                  time: '41m ago',
                },
              ].map((evt) => {
                const Icon = evt.icon;
                return (
                  <div
                    key={evt.title}
                    className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-start gap-3"
                  >
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${evt.tone}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{evt.title}</span>
                        <span className="text-[10px] text-light-on-surface-variant shrink-0">{evt.time}</span>
                      </div>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        {evt.sub}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </MunicipalShell>
  );
};
