import React, { useState } from 'react';
import {
  Users,
  Plus,
  Sparkles,
  Loader2,
  CheckCircle2,
  MapPin,
  X,
  AlertCircle,
} from 'lucide-react';
import { MunicipalShell } from '../components/MunicipalShell';
import { useApp } from '../context/AppContext';
import { postJson } from '../utils/api';
import { DEPARTMENT_BENCHMARKS } from '../data/seedData';

export const DepartmentWorkerView: React.FC = () => {
  const {
    crews,
    complaints,
    assignCrewToComplaint,
    addFieldCrew,
    showToast,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'All' | 'On Site' | 'Available'>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [crewCode, setCrewCode] = useState('Crew #19');
  const [leadName, setLeadName] = useState('');
  const [department, setDepartment] = useState('Roads & Bridges');
  const [ward, setWard] = useState('Ward 14');

  const [dispatchLoading, setDispatchLoading] = useState(false);
  const [dispatchAdvice, setDispatchAdvice] = useState<string | null>(null);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  const unassignedTickets = complaints.filter(
    (c) => !c.assignedCrewId && c.status !== 'Resolved',
  );

  const filteredCrews =
    statusFilter === 'All'
      ? crews
      : crews.filter((cr) =>
          statusFilter === 'On Site'
            ? cr.status === 'On Site' || cr.status === 'Emergency' || cr.status === 'En Route'
            : cr.status === 'Available',
        );

  const runDispatchAssist = async () => {
    setDispatchLoading(true);
    setDispatchError(null);
    try {
      const data = await postJson<Record<string, any>>('/api/ai/dispatch-assist', {
        unassignedCount: unassignedTickets.length,
        topTicket: unassignedTickets[0]?.title || complaints[0]?.title,
        topWard: unassignedTickets[0]?.ward || 'Ward 08',
        availableCrews: crews
          .filter((c) => c.status === 'Available')
          .map((c) => `${c.crewCode} (${c.department}, ${c.ward})`),
      });
      setDispatchAdvice(data.recommendation || 'Dispatch nearest available Water & Drainage crew to Ward 08 open manhole.');
      showToast('AI Dispatch recommendation ready.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI dispatch assistant.';
      setDispatchError(msg);
      showToast(msg, 'danger');
    } finally {
      setDispatchLoading(false);
    }
  };

  const handleAddCrew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim()) {
      showToast('Enter crew supervisor name.', 'warning');
      return;
    }
    await addFieldCrew({
      crewCode: crewCode.trim() || `Crew #${Math.floor(20 + Math.random() * 50)}`,
      leadName: leadName.trim(),
      department,
      ward,
      slaScore: 95,
      status: 'Available',
      assignedTicket: 'Standby',
    });
    setLeadName('');
    setShowAddModal(false);
  };

  return (
    <MunicipalShell
      pageTitle="Department & Field Crew Management"
      pageSubtitle="Live departmental capacity, active municipal field crews, and AI-assisted emergency dispatch"
      headerRight={
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Field Crew</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* 4 Department Capacity Cards */}
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {DEPARTMENT_BENCHMARKS.map((d) => (
            <div
              key={d.name}
              className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-heading text-sm font-bold">{d.name}</span>
                <span className="font-mono text-xs font-bold text-royal-blue dark:text-dark-primary">
                  {d.capacityPct}% Load
                </span>
              </div>
              <div className="h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    d.capacityPct >= 90
                      ? 'bg-danger-red'
                      : d.capacityPct >= 80
                        ? 'bg-amber-alert'
                        : 'bg-civic-green'
                  }`}
                  style={{ width: `${d.capacityPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>{d.activeCrews} Active Crews</span>
                <span>SLA {d.slaCompliance}%</span>
              </div>
            </div>
          ))}
        </div>

        {/* AI Dispatch Assist Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-accent-cyan uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Gemini AI Dispatch Assist
            </div>
            <div className="text-sm font-semibold">
              {dispatchAdvice ||
                `Optimize routing for ${unassignedTickets.length} unassigned civic ticket(s) across ${crews.filter((c) => c.status === 'Available').length} standby crews.`}
            </div>
            {dispatchError && (
              <div className="text-xs text-red-300 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> {dispatchError}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={dispatchLoading}
              onClick={() => void runDispatchAssist()}
              className="px-4 py-2.5 rounded-xl bg-royal-blue hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {dispatchLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Generate Dispatch Plan</span>
            </button>
            {dispatchAdvice && unassignedTickets[0] && crews.find((c) => c.status === 'Available') && (
              <button
                type="button"
                onClick={() => {
                  const avail = crews.find((c) => c.status === 'Available');
                  if (avail && unassignedTickets[0]) {
                    void assignCrewToComplaint(unassignedTickets[0].id, avail.id);
                    setDispatchAdvice(null);
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-civic-green hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve & Dispatch</span>
              </button>
            )}
          </div>
        </div>

        {/* Crew Roster + Unassigned Queue */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Active Field Crew Roster */}
          <div className="lg:col-span-8 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-base font-bold flex items-center gap-2">
                <Users className="w-4 h-4 text-royal-blue" />
                Active Field Crew Roster
              </h2>
              <div className="flex gap-1.5">
                {(['All', 'On Site', 'Available'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-royal-blue text-white'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low text-[11px] uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <tr>
                    <th className="px-5 py-3">Crew & Lead</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Zone</th>
                    <th className="px-5 py-3">SLA Score</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Assignment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {filteredCrews.map((cr) => (
                    <tr key={cr.id}>
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-sm">{cr.crewCode}</div>
                        <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Lead: {cr.leadName}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs">{cr.department}</td>
                      <td className="px-5 py-3.5 text-xs whitespace-nowrap">{cr.ward}</td>
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-civic-green">
                        {cr.slaScore}%
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                            cr.status === 'Available'
                              ? 'bg-civic-green/15 text-civic-green'
                              : cr.status === 'Emergency'
                                ? 'bg-danger-red/15 text-danger-red'
                                : 'bg-royal-blue/15 text-royal-blue dark:text-blue-300'
                          }`}
                        >
                          {cr.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs">{cr.assignedTicket}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Unassigned Queue */}
          <div className="lg:col-span-4 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-4">
            <h2 className="font-heading text-base font-bold">
              Unassigned Dispatch Queue ({unassignedTickets.length})
            </h2>
            {unassignedTickets.length === 0 ? (
              <div className="p-6 rounded-xl bg-civic-green/10 text-civic-green text-xs font-semibold text-center">
                All active civic complaints currently have an assigned field crew.
              </div>
            ) : (
              <div className="space-y-3">
                {unassignedTickets.map((ticket) => {
                  const availableCrew =
                    crews.find((c) => c.status === 'Available' && c.department === ticket.department) ||
                    crews.find((c) => c.status === 'Available') ||
                    crews[0];
                  return (
                    <div
                      key={ticket.id}
                      className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-royal-blue dark:text-dark-primary">
                          {ticket.ticketNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-danger-red/15 text-danger-red text-[10px] font-bold">
                          {ticket.priority}
                        </span>
                      </div>
                      <div className="text-sm font-bold">{ticket.title}</div>
                      <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>
                          {ticket.ward} • {ticket.department}
                        </span>
                      </div>
                      {availableCrew && (
                        <button
                          type="button"
                          onClick={() => void assignCrewToComplaint(ticket.id, availableCrew.id)}
                          className="w-full py-2 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Assign {availableCrew.crewCode} ({availableCrew.leadName})
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Field Crew Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold">Register New Field Crew</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddCrew} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Crew Code</label>
                <input
                  type="text"
                  value={crewCode}
                  onChange={(e) => setCrewCode(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Crew Supervisor Name</label>
                <input
                  type="text"
                  required
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="e.g., M. Srinivas"
                  className="w-full px-3.5 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                  >
                    <option value="Roads & Bridges">Roads & Bridges</option>
                    <option value="Water & Drainage">Water & Drainage</option>
                    <option value="Electrical & Streetlights">Electrical & Streetlights</option>
                    <option value="Sanitation & Parks">Sanitation & Parks</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Assigned Ward</label>
                  <select
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                  >
                    {['Ward 08', 'Ward 09', 'Ward 11', 'Ward 12', 'Ward 14'].map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-royal-blue text-white text-xs font-bold cursor-pointer"
                >
                  Add Crew to Roster
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </MunicipalShell>
  );
};
