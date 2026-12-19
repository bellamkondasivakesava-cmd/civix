import React, { useState } from 'react';
import {
  ThumbsUp,
  Layers,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { CitizenShell } from '../components/CitizenShell';
import { useApp } from '../context/AppContext';

export const CommunityIntelligenceView: React.FC = () => {
  const {
    complaints,
    upvotedIds,
    toggleUpvote,
    communityUpdates,
    postCommunityUpdate,
    userProfile,
    navigate,
  } = useApp();

  const [wardFilter, setWardFilter] = useState<string>('All');
  const [newMessage, setNewMessage] = useState('');

  const filtered =
    wardFilter === 'All'
      ? complaints
      : complaints.filter((c) => c.ward === wardFilter);

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    postCommunityUpdate(newMessage, userProfile.ward || 'Ward 14');
    setNewMessage('');
  };

  return (
    <CitizenShell
      pageTitle="Community Issue Intelligence"
      pageSubtitle="AI-clustered neighborhood hazards with verified one-vote-per-citizen prioritization"
      headerRight={
        <div className="flex items-center gap-1.5">
          {['All', 'Ward 14', 'Ward 11', 'Ward 09'].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWardFilter(w)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                wardFilter === w
                  ? 'bg-royal-blue text-white'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: AI-Clustered Primary Issues */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-2xl bg-royal-blue/10 dark:bg-royal-blue/20 border border-royal-blue/25 flex items-start gap-3">
            <Layers className="w-5 h-5 text-royal-blue dark:text-blue-300 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                Anti-Duplicate AI Clustering Active:
              </strong>{' '}
              Nearby reports within 50m are merged into a single primary ticket. Upvoting adds 1 verified citizen signature to accelerate Municipal SLA escalation.
            </div>
          </div>

          {filtered.map((issue) => {
            const voted = Boolean(upvotedIds[issue.id]);
            return (
              <div
                key={issue.id}
                className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-royal-blue dark:text-dark-primary">
                        {issue.ticketNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-electric-purple/10 text-electric-purple dark:text-purple-300 text-[11px] font-bold">
                        {issue.groupedReportCount} Reports Clustered
                      </span>
                      <span className="px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-[11px] font-semibold">
                        {issue.ward}
                      </span>
                    </div>
                    <h3 className="font-heading text-base font-bold">{issue.title}</h3>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{issue.address}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void toggleUpvote(issue.id)}
                    className={`shrink-0 px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      voted
                        ? 'bg-civic-green/15 border-civic-green text-civic-green'
                        : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-royal-blue hover:text-royal-blue'
                    }`}
                  >
                    {voted ? <CheckCircle2 className="w-4 h-4" /> : <ThumbsUp className="w-4 h-4" />}
                    <span>{issue.upvoteCount}</span>
                  </button>
                </div>

                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {issue.description}
                </p>

                <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-xs">
                  <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Assigned: {issue.assignedCrewName || issue.department}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('track-progress', issue.id)}
                    className="font-bold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
                  >
                    View Audit Trail →
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Neighborhood Updates Feed */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-royal-blue" />
                Neighborhood Verified Feed
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-civic-green">
                <ShieldCheck className="w-3.5 h-3.5" />
                Ward 14 Live
              </span>
            </div>

            <form onSubmit={handlePost} className="space-y-2.5">
              <textarea
                rows={3}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Share a ground check, detour warning, or repair confirmation with Ward 14 neighbors..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm focus:outline-none focus:ring-2 focus:ring-royal-blue"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Post Update</span>
                </button>
              </div>
            </form>

            <div className="space-y-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
              {communityUpdates.map((upd) => (
                <div
                  key={upd.id}
                  className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center ${
                          upd.avatarTone === 'green'
                            ? 'bg-civic-green/15 text-civic-green'
                            : upd.avatarTone === 'purple'
                              ? 'bg-electric-purple/15 text-electric-purple'
                              : 'bg-royal-blue/15 text-royal-blue'
                        }`}
                      >
                        {upd.initials}
                      </div>
                      <div>
                        <div className="text-xs font-bold">{upd.author}</div>
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {upd.authorRole}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {upd.timeAgo}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                    {upd.message}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </CitizenShell>
  );
};
