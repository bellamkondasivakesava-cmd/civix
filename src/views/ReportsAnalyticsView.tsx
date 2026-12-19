import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  FileText,
  CheckCircle2,
  Clock,
  Star,
  ShieldCheck,
} from 'lucide-react';
import { MunicipalShell } from '../components/MunicipalShell';
import { useApp } from '../context/AppContext';

type TimeRange = '7d' | '30d' | 'quarter';

const RANGE_DATA: Record<
  TimeRange,
  {
    resolved: string;
    sla: string;
    medianHours: string;
    satisfaction: string;
    departments: { name: string; pct: number; turnaround: string; tone: string }[];
  }
> = {
  '7d': {
    resolved: '318',
    sla: '94.1%',
    medianHours: '16.2 hrs',
    satisfaction: '4.7 / 5.0',
    departments: [
      { name: 'Sanitation & Parks', pct: 97, turnaround: '9.8 hrs', tone: 'bg-civic-green' },
      { name: 'Electrical & Streetlights', pct: 95, turnaround: '13.4 hrs', tone: 'bg-amber-alert' },
      { name: 'Roads & Bridges', pct: 93, turnaround: '19.1 hrs', tone: 'bg-royal-blue' },
      { name: 'Water & Drainage', pct: 90, turnaround: '21.8 hrs', tone: 'bg-electric-purple' },
    ],
  },
  '30d': {
    resolved: '1,284',
    sla: '92.4%',
    medianHours: '18.4 hrs',
    satisfaction: '4.6 / 5.0',
    departments: [
      { name: 'Sanitation & Parks', pct: 96, turnaround: '11.2 hrs', tone: 'bg-civic-green' },
      { name: 'Electrical & Streetlights', pct: 94, turnaround: '14.8 hrs', tone: 'bg-amber-alert' },
      { name: 'Roads & Bridges', pct: 91, turnaround: '21.5 hrs', tone: 'bg-royal-blue' },
      { name: 'Water & Drainage', pct: 88, turnaround: '24.1 hrs', tone: 'bg-electric-purple' },
    ],
  },
  quarter: {
    resolved: '3,912',
    sla: '91.2%',
    medianHours: '19.6 hrs',
    satisfaction: '4.5 / 5.0',
    departments: [
      { name: 'Sanitation & Parks', pct: 95, turnaround: '12.0 hrs', tone: 'bg-civic-green' },
      { name: 'Electrical & Streetlights', pct: 93, turnaround: '15.9 hrs', tone: 'bg-amber-alert' },
      { name: 'Roads & Bridges', pct: 89, turnaround: '22.8 hrs', tone: 'bg-royal-blue' },
      { name: 'Water & Drainage', pct: 86, turnaround: '26.4 hrs', tone: 'bg-electric-purple' },
    ],
  },
};

export const ReportsAnalyticsView: React.FC = () => {
  const { showToast } = useApp();
  const [range, setRange] = useState<TimeRange>('30d');

  const metrics = RANGE_DATA[range];

  const downloadBrief = (briefTitle: string) => {
    const content = [
      `CIVICFIX AI — EXECUTIVE MUNICIPAL BRIEF`,
      `Report: ${briefTitle}`,
      `Window: ${range === '7d' ? 'Last 7 Days' : range === '30d' ? 'Last 30 Days' : 'Current Quarter'}`,
      `Generated: ${new Date().toLocaleString()}`,
      ``,
      `KEY METRICS:`,
      `- Total Resolved Tickets: ${metrics.resolved}`,
      `- SLA Compliance Rate: ${metrics.sla}`,
      `- Median Resolution Time: ${metrics.medianHours}`,
      `- Verified Citizen Satisfaction: ${metrics.satisfaction}`,
      ``,
      `DEPARTMENT SLA BREAKDOWN:`,
      ...metrics.departments.map((d) => `- ${d.name}: ${d.pct}% SLA (${d.turnaround} avg turnaround)`),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${briefTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded "${briefTitle}".`, 'success');
  };

  return (
    <MunicipalShell
      pageTitle="Reports & Civic Analytics"
      pageSubtitle="Executive municipal SLA compliance, turnaround benchmarks, and downloadable governance audit briefs"
      headerRight={
        <div className="flex items-center gap-1 p-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          {(
            [
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'quarter', label: 'Quarter' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                range === item.id
                  ? 'bg-royal-blue text-white shadow-xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-6">
        {/* 4 Executive KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Resolved', value: metrics.resolved, icon: CheckCircle2, tone: 'bg-royal-blue/10 text-royal-blue' },
            { label: 'SLA Compliance', value: metrics.sla, icon: ShieldCheck, tone: 'bg-civic-green/10 text-civic-green' },
            { label: 'Median Resolution', value: metrics.medianHours, icon: Clock, tone: 'bg-electric-purple/10 text-electric-purple' },
            { label: 'Citizen Satisfaction', value: metrics.satisfaction, icon: Star, tone: 'bg-amber-alert/15 text-amber-600 dark:text-amber-400' },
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
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Department SLA & Turnaround + Generated Briefs */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-royal-blue" />
                Department SLA & Turnaround Breakdown
              </h2>
              <span className="text-xs font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Target ≥ 90%
              </span>
            </div>

            <div className="space-y-5">
              {metrics.departments.map((dept) => (
                <div key={dept.name} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold">{dept.name}</span>
                    <span className="font-mono text-xs font-bold">
                      {dept.pct}% SLA • {dept.turnaround}
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${dept.tone}`}
                      style={{ width: `${dept.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Generated Briefs Panel */}
          <div className="lg:col-span-5 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-4">
            <h2 className="font-heading text-base font-bold flex items-center gap-2">
              <FileText className="w-4 h-4 text-electric-purple" />
              Generated Municipal Briefs
            </h2>
            <div className="space-y-3">
              {[
                {
                  title: 'Weekly Ward SLA Summary',
                  meta: 'Wards 08–14 • Executive Commissioner Pack',
                  tag: 'Ready',
                },
                {
                  title: 'AI Verification Audit Pack',
                  meta: 'Before/After photo forensics & GPS EXIF pass rates',
                  tag: 'Verified',
                },
                {
                  title: 'Monsoon Readiness Forecast',
                  meta: 'Culvert silt telemetry + predictive drainage hotspots',
                  tag: 'Priority',
                },
              ].map((brief) => (
                <div
                  key={brief.title}
                  className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{brief.title}</div>
                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {brief.meta}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBrief(brief.title)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </MunicipalShell>
  );
};
