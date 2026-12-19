import React, { useState } from 'react';
import {
  Globe,
  CheckCircle2,
  Star,
  Clock,
  ShieldCheck,
  ArrowLeft,
  ArrowUpDown,
  Sun,
  Moon,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEPARTMENT_BENCHMARKS } from '../data/seedData';
import { OfflineSyncIndicator } from '../components/OfflineSyncIndicator';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const PublicTransparencyView: React.FC = () => {
  const { navigate, theme, toggleTheme, complaints } = useApp();
  const [sortBy, setSortBy] = useState<'sla' | 'resolved'>('sla');
  const [wardFilter, setWardFilter] = useState('All');

  const sortedDepartments = [...DEPARTMENT_BENCHMARKS].sort((a, b) =>
    sortBy === 'sla' ? b.slaCompliance - a.slaCompliance : b.resolved - a.resolved,
  );

  const publicLedger = (
    wardFilter === 'All' ? complaints : complaints.filter((c) => c.ward === wardFilter)
  );

  return (
    <div className="min-h-screen bg-slate-canvas dark:bg-dark-navy text-light-on-surface dark:text-dark-on-surface">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
              aria-label="Back to landing"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="font-heading text-lg sm:text-xl font-extrabold flex items-center gap-2">
                <Globe className="w-5 h-5 text-royal-blue" />
                Public Municipal Transparency Portal
              </h1>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Privacy-anonymized citywide civic ledger • Zero personal citizen PII exposed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
            <PWAInstallButton compact label="App" />
            <button
              type="button"
              onClick={() => navigate('report-issue')}
              className="hidden sm:inline-flex px-4 py-2 rounded-xl bg-royal-blue text-white text-xs font-bold cursor-pointer"
            >
              Report Civic Issue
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

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Open Metrics Hero Strip */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Verified Repairs (30d)', value: '1,284', sub: '100% photo-audited', icon: CheckCircle2, tone: 'bg-civic-green/10 text-civic-green' },
            { label: 'Citywide SLA Rate', value: '92.4%', sub: '+2.1% vs last month', icon: ShieldCheck, tone: 'bg-royal-blue/10 text-royal-blue' },
            { label: 'Median Turnaround', value: '18.4 hrs', sub: 'Report to verified fix', icon: Clock, tone: 'bg-electric-purple/10 text-electric-purple' },
            { label: 'Citizen Satisfaction', value: '4.6 / 5.0', sub: 'Verified post-repair ratings', icon: Star, tone: 'bg-amber-alert/15 text-amber-600 dark:text-amber-400' },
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

        {/* Sortable Department Performance Ledger */}
        <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-bold">Open Department Accountability Scorecard</h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Updated automatically from immutable verification logs
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSortBy((s) => (s === 'sla' ? 'resolved' : 'sla'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-bold cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort by: {sortBy === 'sla' ? 'SLA Compliance' : 'Total Resolved'}</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <tr>
                  <th className="px-6 py-3">Department</th>
                  <th className="px-6 py-3">SLA Compliance</th>
                  <th className="px-6 py-3">Avg Resolution Time</th>
                  <th className="px-6 py-3">Verified Resolved</th>
                  <th className="px-6 py-3">Active Field Crews</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {sortedDepartments.map((d) => (
                  <tr key={d.name}>
                    <td className="px-6 py-4 font-bold">{d.name}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-28 h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                          <div
                            className="h-full bg-civic-green rounded-full"
                            style={{ width: `${d.slaCompliance}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-bold">{d.slaCompliance}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs">{d.avgHours}</td>
                    <td className="px-6 py-4 font-mono text-xs font-bold">{d.resolved}</td>
                    <td className="px-6 py-4 text-xs">{d.activeCrews} crews</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Anonymized Public Repair Log */}
        <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-bold">Anonymized Open Civic Ticket Ledger</h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Reporter names and phone numbers are stripped for citizen privacy
              </p>
            </div>
            <div className="flex gap-1.5">
              {['All', 'Ward 14', 'Ward 11', 'Ward 09', 'Ward 12'].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWardFilter(w)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    wardFilter === w
                      ? 'bg-royal-blue text-white'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <tr>
                  <th className="px-6 py-3">Ticket ID</th>
                  <th className="px-6 py-3">Ward</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Department</th>
                  <th className="px-6 py-3">AI Match</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {publicLedger.map((item) => (
                  <tr key={item.id}>
                    <td className="px-6 py-3.5 font-mono text-xs font-bold text-royal-blue dark:text-dark-primary">
                      {item.ticketNumber}
                    </td>
                    <td className="px-6 py-3.5 text-xs">{item.ward}</td>
                    <td className="px-6 py-3.5 text-xs font-semibold">{item.category}</td>
                    <td className="px-6 py-3.5 text-xs">{item.department}</td>
                    <td className="px-6 py-3.5 font-mono text-xs font-bold text-civic-green">
                      {item.aiConfidence}%
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-lg bg-light-surface-container-high dark:bg-dark-surface-container-high text-xs font-bold">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};
