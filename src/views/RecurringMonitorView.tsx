import React from 'react';
import {
  Repeat,
  AlertTriangle,
  IndianRupee,
  Clock,
  ClipboardCheck,
  ShieldAlert,
  Wrench,
  CheckCircle2,
} from 'lucide-react';
import { MunicipalShell } from '../components/MunicipalShell';
import { useApp } from '../context/AppContext';

export const RecurringMonitorView: React.FC = () => {
  const { recurringZones, contractorWatchlist, triggerRecurringAction, showToast } = useApp();

  const auditsScheduled = 4 + recurringZones.filter((z) => z.actionTaken).length;

  return (
    <MunicipalShell
      pageTitle="Recurring Problem Detection Monitor"
      pageSubtitle="Spot chronic failure corridors, stop repeat patch spending, and audit contractor durability"
      headerRight={
        <button
          type="button"
          onClick={() =>
            showToast('Citywide engineering root-cause audit scheduled for Q2 chronic zones.', 'success')
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Schedule Root-Cause Audit</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* 4 Executive KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Chronic Zones Flagged',
              value: '9',
              sub: '3+ failures within 90 days',
              icon: Repeat,
              tone: 'bg-danger-red/10 text-danger-red',
            },
            {
              label: 'Repeat Repair Spend',
              value: '₹14.2L',
              sub: 'Preventable rework cost',
              icon: IndianRupee,
              tone: 'bg-amber-alert/15 text-amber-600 dark:text-amber-400',
            },
            {
              label: 'Avg Failure Cycle',
              value: '38 Days',
              sub: 'Mean time before recurrence',
              icon: Clock,
              tone: 'bg-electric-purple/10 text-electric-purple',
            },
            {
              label: 'Audits Scheduled',
              value: String(auditsScheduled),
              sub: 'Structural inspections active',
              icon: ClipboardCheck,
              tone: 'bg-civic-green/10 text-civic-green',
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

        {/* Main Grid: Flagged Chronic Locations + Contractor Quality Watch */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-danger-red" />
                Flagged Chronic Locations
              </h2>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sorted by cumulative repeat repair spend
              </span>
            </div>

            {recurringZones.map((zone) => (
              <div
                key={zone.id}
                className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-royal-blue dark:text-dark-primary">
                        {zone.code}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-[11px] font-semibold">
                        {zone.ward} • {zone.department}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          zone.severity === 'Critical'
                            ? 'bg-danger-red/15 text-danger-red'
                            : zone.severity === 'High'
                              ? 'bg-amber-alert/15 text-amber-700 dark:text-amber-300'
                              : 'bg-royal-blue/15 text-royal-blue dark:text-blue-300'
                        }`}
                      >
                        {zone.severity}
                      </span>
                    </div>
                    <h3 className="font-heading text-base font-bold">{zone.title}</h3>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-lg font-extrabold text-danger-red">
                      {zone.repeatSpendLabel}
                    </div>
                    <div className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {zone.repeatCount} repeat failures
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {zone.description}
                </p>

                <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    AI Diagnosis: Permanent structural remediation saves ~68% over 12 months
                  </span>
                  {zone.actionTaken ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-civic-green/15 text-civic-green text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Engineering Order Queued
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => triggerRecurringAction(zone.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>{zone.actionLabel}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Right: Contractor Quality Watch + Preventive Queue */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-alert" />
                  Contractor Quality Watch
                </h2>
              </div>
              <div className="space-y-3">
                {contractorWatchlist.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{c.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          c.status === 'Flagged'
                            ? 'bg-danger-red/15 text-danger-red'
                            : c.status === 'Review'
                              ? 'bg-amber-alert/15 text-amber-700 dark:text-amber-300'
                              : 'bg-civic-green/15 text-civic-green'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span>{c.department}</span>
                      <span className="font-mono font-bold text-light-on-surface dark:text-dark-on-surface">
                        {c.failRate}% 90d rework
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-3">
              <h2 className="font-heading text-base font-bold">Preventive Action Queue</h2>
              <ul className="space-y-2.5 text-xs">
                {[
                  'Ground-penetrating radar scan at Outer Ring Junction (Ward 14)',
                  'Pre-monsoon box-culvert widening feasibility (Ward 09)',
                  'IP67 weatherproof relay cabinet retrofit on Feeder Line #3 (Ward 11)',
                  'Hold final retention payment for MetroPave Infra pending core sample test',
                ].map((item) => (
                  <li
                    key={item}
                    className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-start gap-2 leading-relaxed"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-royal-blue shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </MunicipalShell>
  );
};
