import React, { useState } from 'react';
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  Building2,
  MailCheck,
  UserCheck,
  LogIn,
} from 'lucide-react';
import { MunicipalShell } from '../components/MunicipalShell';
import { useApp } from '../context/AppContext';

export const OfficialApprovalsView: React.FC = () => {
  const {
    officialRequests,
    approveOfficialRequest,
    rejectOfficialRequest,
    signInOfficialByEmail,
    t,
  } = useApp();

  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const pendingList = officialRequests.filter((r) => r.status === 'pending');
  const approvedList = officialRequests.filter((r) => r.status === 'approved');
  const rejectedList = officialRequests.filter((r) => r.status === 'rejected');

  return (
    <MunicipalShell
      pageTitle={t.authApprovalsTitle}
      pageSubtitle={t.authApprovalsSub}
    >
      <div className="space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Pending Admin Review
              </div>
              <div className="font-heading text-3xl font-extrabold mt-1 text-amber-600 dark:text-amber-400">
                {pendingList.length}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-alert/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Approved Officials
              </div>
              <div className="font-heading text-3xl font-extrabold mt-1 text-civic-green">
                {approvedList.length}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-civic-green/15 text-civic-green flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Rejected / Returned
              </div>
              <div className="font-heading text-3xl font-extrabold mt-1 text-danger-red">
                {rejectedList.length}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-danger-red/15 text-danger-red flex items-center justify-center">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Pending Queue */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-extrabold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-royal-blue" />
              Pending Government Official Access Requests
            </h2>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-amber-alert/15 text-amber-700 dark:text-amber-300">
              {pendingList.length} awaiting review
            </span>
          </div>

          {pendingList.length === 0 ? (
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-8 text-center space-y-2">
              <CheckCircle2 className="w-9 h-9 text-civic-green mx-auto" />
              <div className="font-heading text-base font-bold">All Official Requests Reviewed</div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                New Government Official accounts that verify via Email OTP will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {pendingList.map((req) => (
                <div
                  key={req.id}
                  className="bg-white dark:bg-dark-surface border border-amber-alert/40 rounded-2xl p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-lg font-extrabold">{req.fullName}</h3>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-civic-green/15 text-civic-green text-[11px] font-bold">
                          <MailCheck className="w-3.5 h-3.5" />
                          Email OTP Verified
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-alert/20 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold">
                          pending
                        </span>
                      </div>

                      <div className="text-xs font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {req.email}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Building2 className="w-4 h-4 text-royal-blue" />
                          Department: <strong>{req.department}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-royal-blue dark:text-dark-primary">
                          <BadgeCheck className="w-4 h-4 text-electric-purple" />
                          Badge / Service ID: {req.badgeId}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void approveOfficialRequest(req.id, reviewNotes[req.id])
                        }
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-civic-green hover:bg-green-700 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Approve Access</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void rejectOfficialRequest(req.id, reviewNotes[req.id])
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-danger-red/40 text-danger-red hover:bg-danger-red/10 text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={reviewNotes[req.id] || ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Optional administrator verification remark (e.g., Badge verified with Roads HR roster)..."
                      className="w-full px-3.5 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Approved & Rejected Directory */}
        <section className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-heading text-base font-bold">Approved & Reviewed Officials Ledger</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <tr>
                  <th className="px-5 py-3 font-semibold">Official</th>
                  <th className="px-5 py-3 font-semibold">Department</th>
                  <th className="px-5 py-3 font-semibold">Badge ID</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Demo Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {[...approvedList, ...rejectedList].map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-sm">{item.fullName}</div>
                      <div className="text-xs font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.email}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold">{item.department}</td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-royal-blue dark:text-dark-primary">
                      {item.badgeId}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          item.status === 'approved'
                            ? 'bg-civic-green/15 text-civic-green'
                            : 'bg-danger-red/15 text-danger-red'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {item.status === 'approved' ? (
                        <button
                          type="button"
                          onClick={() => signInOfficialByEmail(item.email)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          <span>Switch to {item.fullName}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void approveOfficialRequest(item.id, 'Re-approved after review.')}
                          className="text-xs font-bold text-civic-green hover:underline cursor-pointer"
                        >
                          Approve Now
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </MunicipalShell>
  );
};
