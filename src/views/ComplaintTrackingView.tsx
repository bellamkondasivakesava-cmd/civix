import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  RotateCcw,
  FileCheck2,
  MapPin,
  UserCheck,
  ScanEye,
  Building2,
  Zap,
  CalendarClock,
  ArrowRight,
  AlertTriangle,
  Ban,
  ShieldAlert,
  Volume2,
  VolumeX,
  Loader2,
  TimerOff,
} from 'lucide-react';
import { CitizenShell } from '../components/CitizenShell';
import { SafeImage } from '../components/SafeImage';
import { LiveCivicGoogleMap } from '../components/LiveCivicGoogleMap';
import { useApp } from '../context/AppContext';
import { STITCH_IMAGES } from '../data/seedData';
import type { ComplaintStatus, LanguageCode } from '../types';

function stageIndexFromStatus(status: ComplaintStatus): number {
  switch (status) {
    case 'Submitted':
    case 'Pending Local Leader':
      return 1;
    case 'Under Review':
    case 'Routed to Department':
      return 3;
    case 'Assigned':
    case 'Work Started':
    case 'In Progress':
      return 4;
    case 'Verification Ready':
      return 5;
    case 'Resolved':
      return 6;
    case 'Reopened':
      return 4;
    default:
      return 1;
  }
}

function formatShortDate(iso?: string): string {
  if (!iso) return 'Pending start';
  try {
    return new Date(iso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatCountdownDiff(ms: number): string {
  const absSec = Math.max(0, Math.floor(Math.abs(ms) / 1000));
  const hrs = Math.floor(absSec / 3600);
  const mins = Math.floor((absSec % 3600) / 60);
  const secs = absSec % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

const QUICK_DELAY_REASONS: Record<LanguageCode, string[]> = {
  en: [
    'No field crew arrived during allotted time',
    'Repair left half-finished and barricades abandoned',
    'Patchwork failed / hazard still unsafe for public',
    'Working period expired with no progress update',
  ],
  te: [
    'కేటాయించిన సమయంలో ఫీల్డ్ సిబ్బంది రాలేదు',
    'మరమ్మత్తు పని సగంలోనే వదిలేశారు',
    'మరమ్మత్తు నాణ్యత సరిగా లేదు, ప్రమాదం ఇంకా ఉంది',
    'సమయం ముగిసినా పని పురోగతి అప్‌డేట్ లేదు',
  ],
  hi: [
    'तय समय में कोई फील्ड टीम मौके पर नहीं आई',
    'मरम्मत का काम अधूरा छोड़ दिया गया है',
    'मरम्मत की गुणवत्ता खराब है, खतरा अभी भी बना है',
    'समय सीमा समाप्त हो गई, कोई अपडेट नहीं मिला',
  ],
};

export const ComplaintTrackingView: React.FC = () => {
  const {
    complaints,
    selectedTicketId,
    setSelectedTicketId,
    citizenVerifyTicket,
    escalateOverdueTicket,
    simulateDeadlineExpiry,
    language,
    speakText,
    stopSpeaking,
    audioState,
    navigate,
  } = useApp();

  const [reopenReason, setReopenReason] = useState('');
  const [showReopenBox, setShowReopenBox] = useState(false);
  const [escalationNote, setEscalationNote] = useState('');
  const [showEscalateBox, setShowEscalateBox] = useState(false);
  const [compareMode, setCompareMode] = useState<'side-by-side' | 'slider'>('side-by-side');
  const [sliderPos, setSliderPos] = useState(50);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const ticket =
    complaints.find((c) => c.id === selectedTicketId) || complaints[0];

  const completedStage = stageIndexFromStatus(ticket.status);
  const isWorkFinished =
    ticket.status === 'Resolved' ||
    ticket.status === 'Verification Ready' ||
    ticket.completionProgress >= 100;
  const deadlineMs = ticket.targetCompletionAt
    ? new Date(ticket.targetCompletionAt).getTime()
    : null;
  const remainingMs = deadlineMs !== null ? deadlineMs - nowMs : null;
  const isDeadlineExpired = !isWorkFinished && remainingMs !== null && remainingMs < 0;
  const isEscalated = Boolean(ticket.escalationLevel && ticket.escalationLevel > 0);
  const activeTier = ticket.escalationLevel || 0;

  const statusAudioSummary =
    language === 'te'
      ? `టికెట్ ${ticket.ticketNumber}. ${ticket.title}. ప్రస్తుత స్థితి ${ticket.status}. పురోగతి ${ticket.completionProgress} శాతం. ${
          isEscalated
            ? `టైర్ ${activeTier} ఎస్కలేషన్ అమలులో ఉంది. ${ticket.escalatedTo} కి పంపబడింది. బ్యాకప్ సిబ్బంది నియమించబడ్డారు మరియు కాంట్రాక్టర్ చెల్లింపు నిలిపివేయబడింది.`
            : isDeadlineExpired
              ? 'కేటాయించిన పని సమయం ముగిసింది. తక్షణమే ఎస్కలేషన్ చేసి బ్యాకప్ సిబ్బందిని పంపవచ్చు.'
              : `కేటాయించిన పని సమయం ${ticket.workingPeriodLabel}.`
        }`
      : language === 'hi'
        ? `टिकट ${ticket.ticketNumber}। ${ticket.title}। वर्तमान स्थिति ${ticket.status} है और कार्य प्रगति ${ticket.completionProgress} प्रतिशत है। ${
            isEscalated
              ? `टियर ${activeTier} एस्केलेशन सक्रिय है। मामला ${ticket.escalatedTo} को भेजा गया है, बैकअप टीम तैनात है और ठेकेदार का भुगतान रोका गया है।`
              : isDeadlineExpired
                ? 'तय कार्य समय समाप्त हो गया है। कृपया तुरंत एस्केलेट करके बैकअप टीम बुलाएं।'
                : `तय कार्य अवधि ${ticket.workingPeriodLabel} है।`
          }`
        : `Ticket ${ticket.ticketNumber}. ${ticket.title}. Current status is ${ticket.status} at ${ticket.completionProgress} percent completion. ${
            isEscalated
              ? `Tier ${activeTier} SLA breach escalation is active with ${ticket.escalatedTo}. A backup crew is dispatched and contractor payment is locked.`
              : isDeadlineExpired
                ? 'The allotted working period has expired. You can trigger immediate escalation to dispatch a backup crew and freeze contractor payout.'
                : `Allotted working period is ${ticket.workingPeriodLabel}.`
          }`;

  const isStatusAudioLoading =
    audioState.status === 'loading' && audioState.text === statusAudioSummary.trim();
  const isStatusAudioPlaying =
    audioState.status === 'playing' && audioState.text === statusAudioSummary.trim();

  const toggleStatusAudio = () => {
    if (isStatusAudioLoading || isStatusAudioPlaying) {
      stopSpeaking();
    } else {
      speakText(statusAudioSummary, language);
    }
  };

  const lifecycleStages = [
    {
      step: 1,
      label: 'Submitted',
      time: formatShortDate(ticket.createdAt),
      bypassed: false,
    },
    {
      step: 2,
      label: ticket.bypassedLeader ? 'Leader Bypassed' : 'Local Leader Verified',
      time: ticket.bypassedLeader
        ? 'Emergency Direct'
        : ticket.leaderApprovalStatus === 'Approved'
          ? 'Approved'
          : ticket.leaderApprovalStatus === 'Rejected'
            ? 'Returned'
            : 'Pending Leader',
      bypassed: ticket.bypassedLeader,
    },
    {
      step: 3,
      label: `Direct → ${ticket.department.split(' ')[0]}`,
      time:
        ticket.bypassedLeader || ticket.leaderApprovalStatus === 'Approved'
          ? 'Auto-Routed'
          : 'After Approval',
      bypassed: false,
    },
    {
      step: 4,
      label: 'Work In Progress',
      time: `${ticket.completionProgress}% Complete`,
      bypassed: false,
    },
    {
      step: 5,
      label: 'AI Verified',
      time: ticket.status === 'Verification Ready' || ticket.status === 'Resolved' ? `${ticket.aiConfidence}% Match` : 'Pending Proof',
      bypassed: false,
    },
    {
      step: 6,
      label: 'Citizen Sign-off',
      time: ticket.status === 'Resolved' ? 'Confirmed' : 'Awaiting review',
      bypassed: false,
    },
  ];

  const auditLogs =
    ticket.auditLogs && ticket.auditLogs.length > 0
      ? ticket.auditLogs
      : [
          {
            id: 'default-1',
            complaintId: ticket.id,
            actorId: ticket.reporterId,
            title: `Ticket Logged — Target Dept: ${ticket.department}`,
            detail: `${ticket.category} recorded at ${ticket.address}. Working period: ${ticket.workingPeriodLabel}.`,
            eventType: 'submitted' as const,
            timestampLabel: 'Initial Entry',
            createdAt: ticket.createdAt,
          },
        ];

  return (
    <CitizenShell
      pageTitle="Complaint Tracking & Audit Trail"
      pageSubtitle="Track Local Leader approval, Emergency direct bypass, working period countdown, and before/after proof"
      headerRight={
        <select
          value={ticket.id}
          onChange={(e) => setSelectedTicketId(e.target.value)}
          aria-label="Select complaint ticket"
          className="px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface text-xs font-mono font-bold"
        >
          {complaints.map((c) => (
            <option key={c.id} value={c.id}>
              {c.ticketNumber} — {c.status}
            </option>
          ))}
        </select>
      }
    >
      <div className="space-y-6">
        {/* Ticket Hero Header */}
        <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-extrabold text-royal-blue dark:text-dark-primary">
                {ticket.ticketNumber}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                  ticket.status === 'Resolved'
                    ? 'bg-civic-green/15 text-civic-green'
                    : ticket.status === 'Verification Ready'
                      ? 'bg-electric-purple/15 text-electric-purple dark:text-purple-300'
                      : ticket.status === 'Pending Local Leader'
                        ? 'bg-amber-alert/15 text-amber-700 dark:text-amber-300'
                        : ticket.status === 'Reopened' || ticket.status === 'Rejected'
                          ? 'bg-danger-red/15 text-danger-red'
                          : 'bg-royal-blue/15 text-royal-blue dark:text-blue-300'
                }`}
              >
                {ticket.status}
              </span>
              {ticket.bypassedLeader ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-danger-red text-white text-xs font-extrabold">
                  <Zap className="w-3 h-3" />
                  EMERGENCY DIRECT BYPASS (NO MIDDLE PERSON)
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-xs font-semibold">
                  Leader Status: {ticket.leaderApprovalStatus}
                </span>
              )}
            </div>
            <h2 className="font-heading text-xl sm:text-2xl font-extrabold">{ticket.title}</h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
              <MapPin className="w-4 h-4 shrink-0 text-royal-blue" />
              <span>
                {ticket.address} • {ticket.ward} → <strong>{ticket.department}</strong>
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleStatusAudio}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                isStatusAudioPlaying
                  ? 'bg-danger-red text-white border-danger-red'
                  : 'border-electric-purple/40 bg-electric-purple/10 text-electric-purple dark:text-purple-300 hover:bg-electric-purple hover:text-white'
              }`}
            >
              {isStatusAudioLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isStatusAudioPlaying ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
              <span>
                {isStatusAudioLoading
                  ? language === 'te'
                    ? 'ఆడియో...'
                    : language === 'hi'
                      ? 'ऑडियो...'
                      : 'Loading...'
                  : isStatusAudioPlaying
                    ? language === 'te'
                      ? 'ఆపండి'
                      : language === 'hi'
                        ? 'रोकें'
                        : 'Stop Audio'
                    : language === 'te'
                      ? 'తెలుగులో వినండి'
                      : language === 'hi'
                        ? 'हिंदी में सुनें'
                        : 'Listen Status'}
              </span>
            </button>
            {ticket.status === 'Pending Local Leader' && (
              <button
                type="button"
                onClick={() => navigate('local-leader')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-alert hover:bg-amber-500 text-slate-950 text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>Open Local Leader Approval</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {ticket.status !== 'Resolved' && ticket.status !== 'Pending Local Leader' && (
              <button
                type="button"
                onClick={() => void citizenVerifyTicket(ticket.id, 'close')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-civic-green hover:bg-green-700 text-white text-sm font-bold shadow-sm cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm Repair Quality</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('ai-verification', ticket.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              <ScanEye className="w-4 h-4 text-electric-purple" />
              <span>AI Forensics View</span>
            </button>
          </div>
        </div>

        {/* Working Period & Approval Status Bar */}
        <div className="grid md:grid-cols-12 gap-4">
          <div className="md:col-span-7 bg-white dark:bg-dark-surface border border-royal-blue/30 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-royal-blue/10 text-royal-blue flex items-center justify-center">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Working Period of Given Problem
                  </div>
                  <div className="font-heading text-base font-extrabold text-royal-blue dark:text-dark-primary">
                    {ticket.workingPeriodLabel}
                  </div>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg font-mono text-xs font-extrabold inline-flex items-center gap-1.5 ${
                  isDeadlineExpired
                    ? 'bg-danger-red text-white animate-pulse'
                    : isWorkFinished
                      ? 'bg-civic-green/15 text-civic-green'
                      : isEscalated
                        ? 'bg-danger-red/15 text-danger-red'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-royal-blue dark:text-dark-primary'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {isWorkFinished
                  ? ticket.slaRemainingLabel || 'Completed Within Window'
                  : remainingMs !== null
                    ? remainingMs < 0
                      ? `OVERDUE +${formatCountdownDiff(remainingMs)}`
                      : `${formatCountdownDiff(remainingMs)} left`
                    : ticket.slaRemainingLabel || `${ticket.workingPeriodHours}h Window`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs pt-1">
              <div className="p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="text-[10px] uppercase font-bold text-light-on-surface-variant">Work Started</div>
                <div className="font-semibold mt-0.5">{formatShortDate(ticket.workStartedAt)}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="text-[10px] uppercase font-bold text-light-on-surface-variant">Target Deadline</div>
                <div className="font-semibold mt-0.5">{formatShortDate(ticket.targetCompletionAt)}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="text-[10px] uppercase font-bold text-light-on-surface-variant">Field Progress</div>
                <div className="font-mono font-extrabold text-civic-green mt-0.5">{ticket.completionProgress}%</div>
              </div>
            </div>

            <div className="h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  ticket.status === 'Resolved'
                    ? 'bg-civic-green'
                    : ticket.isEmergency
                      ? 'bg-danger-red'
                      : 'bg-royal-blue'
                }`}
                style={{ width: `${Math.max(8, ticket.completionProgress)}%` }}
              />
            </div>
          </div>

          <div
            className={`md:col-span-5 rounded-2xl p-5 border space-y-2 ${
              ticket.bypassedLeader
                ? 'bg-danger-red/10 border-danger-red/35'
                : ticket.leaderApprovalStatus === 'Approved'
                  ? 'bg-civic-green/10 border-civic-green/35'
                  : 'bg-amber-alert/10 border-amber-alert/35'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                {ticket.bypassedLeader ? (
                  <>
                    <Zap className="w-4 h-4 text-danger-red" />
                    <span className="text-danger-red">Emergency Direct Route</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4 text-civic-green" />
                    <span>Local Area Leader Verification</span>
                  </>
                )}
              </span>
              <span className="text-xs font-bold">{ticket.leaderApprovalStatus}</span>
            </div>
            <div className="text-sm font-bold">
              {ticket.bypassedLeader
                ? `Bypassed Middle Person → Straight to ${ticket.department}`
                : ticket.leaderApprovedBy || `Awaiting ${ticket.ward} Local Leader Review`}
            </div>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {ticket.leaderRemarks ||
                `Once verified by the ${ticket.ward} Local Leader, this problem routes directly to ${ticket.department} with an active working period clock.`}
            </p>
          </div>
        </div>

        {/* Overdue Working Period & Automatic SLA Breach Escalation Panel */}
        {ticket.status !== 'Resolved' && (
          <div
            className={`rounded-2xl p-5 border space-y-4 transition-colors ${
              isEscalated || isDeadlineExpired
                ? 'bg-danger-red/10 border-danger-red/40'
                : 'bg-white dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isEscalated || isDeadlineExpired
                      ? 'bg-danger-red text-white'
                      : 'bg-amber-alert/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-extrabold">
                      {isEscalated
                        ? language === 'te'
                          ? `టైర్-${activeTier} గడువు ఉల్లంఘన ఎస్కలేషన్ అమలులో ఉంది`
                          : language === 'hi'
                            ? `टियर-${activeTier} समय-सीमा उल्लंघन एस्केलेशन सक्रिय`
                            : `Tier-${activeTier} SLA Breach Escalated`
                        : isDeadlineExpired
                          ? language === 'te'
                            ? 'కేటాయించిన పని సమయం ముగిసింది — తక్షణ ఎస్కలేషన్ అవసరం'
                            : language === 'hi'
                              ? 'तय कार्य समय समाप्त — तत्काल एस्केलेशन आवश्यक'
                              : 'Allotted Working Period Expired — Escalation Required'
                          : language === 'te'
                            ? 'గడువు మీరిన పని రక్షణ (సమయానికి పని జరగకపోతే పరిష్కారం ఏమిటి?)'
                            : language === 'hi'
                              ? 'समय-सीमा सुरक्षा (तय समय में काम न हो तो क्या समाधान है?)'
                              : 'Missed Deadline Protection (What if work is not finished in time?)'}
                    </h3>
                    {ticket.contractorPaymentHold && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-danger-red text-white text-[10px] font-extrabold uppercase">
                        <Ban className="w-3 h-3" />
                        {language === 'te'
                          ? 'కాంట్రాక్టర్ చెల్లింపు నిలిపివేత'
                          : language === 'hi'
                            ? 'ठेकेदार भुगतान रोका गया'
                            : 'Contractor Payment Hold'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">
                    {isEscalated
                      ? language === 'te'
                        ? `${ticket.escalatedTo} కి ఎస్కలేట్ చేయబడింది. 4 గంటల అత్యవసర రికవరీ గడువుతో బ్యాకప్ సిబ్బందిని పంపడం జరిగింది మరియు ఆలస్యమైన బృందంపై SLA జరిమానా నమోదైంది.`
                        : language === 'hi'
                          ? `${ticket.escalatedTo} को एस्केलेट किया गया है। 4 घंटे की आपातकालीन रिकवरी समय-सीमा के साथ बैकअप टीम भेजी गई है और विलंबित टीम पर SLA पेनल्टी दर्ज की गई है।`
                          : `Escalated to ${ticket.escalatedTo}. Backup crew dispatched with a strict 4-hour emergency recovery window and SLA penalty logged.`
                      : language === 'te'
                        ? 'కేటాయించిన సమయంలోపు సిబ్బంది పని పూర్తి చేయకపోతే, సివిక్ ఫిక్స్ ఆటోమేటిక్‌గా ఉన్నతాధికారులకు ఎస్కలేట్ చేసి, కాంట్రాక్టర్ చెల్లింపును నిలిపివేసి, బ్యాకప్ బృందాన్ని పంపుతుంది.'
                        : language === 'hi'
                          ? 'यदि तय समय अवधि में टीम मरम्मत पूरी नहीं करती है, तो सिविक फिक्स स्वतः उच्च अधिकारियों को एस्केलेट करता है, ठेकेदार का भुगतान रोकता है और बैकअप टीम भेजता है।'
                          : 'If the assigned crew fails to complete repairs within the allotted working period, CivicFix automatically escalates the ticket, freezes contractor payout, and dispatches a backup crew.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!isDeadlineExpired && !isEscalated && (
                  <button
                    type="button"
                    onClick={() => simulateDeadlineExpiry(ticket.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-500/50 bg-amber-alert/15 hover:bg-amber-alert/25 text-amber-900 dark:text-amber-200 text-xs font-bold cursor-pointer"
                  >
                    <TimerOff className="w-3.5 h-3.5" />
                    <span>
                      {language === 'te'
                        ? 'గడువు ముగింపు పరీక్షించండి'
                        : language === 'hi'
                          ? 'ओवरड्यू टेस्ट करें'
                          : 'Simulate Overdue'}
                    </span>
                  </button>
                )}
                {activeTier < 2 ? (
                  !showEscalateBox ? (
                    <button
                      type="button"
                      onClick={() => setShowEscalateBox(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-danger-red hover:bg-red-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      <span>
                        {isEscalated
                          ? language === 'te'
                            ? 'కమిషనర్‌కు ఎస్కలేట్ చేయండి (టైర్ 2)'
                            : language === 'hi'
                              ? 'कमिश्नर को एस्केलेट करें (टियर 2)'
                              : 'Escalate to Commissioner (Tier 2)'
                          : isDeadlineExpired
                            ? language === 'te'
                              ? 'వెంటనే గడువు ఉల్లంఘన ఎస్కలేట్ చేయండి'
                              : language === 'hi'
                                ? 'तुरंत ओवरड्यू एस्केलेशन ट्रिगर करें'
                                : 'Trigger Overdue Escalation Now'
                            : language === 'te'
                              ? 'పని ఆలస్యం నివేదించి ఎస్కలేట్ చేయండి'
                              : language === 'hi'
                                ? 'देरी रिपोर्ट करें और एस्केलेट करें'
                                : 'Report Missed Deadline & Escalate'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowEscalateBox(false)}
                      className="px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold cursor-pointer"
                    >
                      {language === 'te' ? 'రద్దు' : language === 'hi' ? 'रद्द करें' : 'Cancel'}
                    </button>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-danger-red text-white text-xs font-extrabold">
                    <ShieldAlert className="w-4 h-4" />
                    {language === 'te'
                      ? 'గరిష్ట టైర్-2 కమిషనర్ పర్యవేక్షణ'
                      : language === 'hi'
                        ? 'अधिकतम टियर-2 कमिश्नर निगरानी'
                        : 'Max Tier-2 Commissioner Oversight Active'}
                  </span>
                )}
              </div>
            </div>

            {/* Live 3-Tier Escalation Ladder */}
            <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
              {[
                {
                  tier: 0,
                  title:
                    language === 'te'
                      ? 'స్థాయి 0 • ఫీల్డ్ సిబ్బంది'
                      : language === 'hi'
                        ? 'स्तर 0 • फील्ड टीम'
                        : 'Level 0 • Assigned Field Crew',
                  sub: ticket.assignedCrewName || 'Department Crew',
                  statusLabel:
                    activeTier > 0
                      ? 'Penalized (-8 SLA) & Replaced'
                      : isDeadlineExpired
                        ? 'Working Period Breached'
                        : 'Active Within Window',
                },
                {
                  tier: 1,
                  title:
                    language === 'te'
                      ? 'టైర్ 1 • చీఫ్ ఇంజనీర్ & జోనల్ అధికారి'
                      : language === 'hi'
                        ? 'टियर 1 • चीफ इंजीनियर और जोनल अधिकारी'
                        : 'Tier 1 • Chief Engineer & Zonal Officer',
                  sub: 'Backup Crew + Payout Hold + 4h Clock',
                  statusLabel:
                    activeTier === 1
                      ? 'ACTIVE OVERSIGHT'
                      : activeTier > 1
                        ? 'Escalated Further'
                        : 'Auto-triggers on SLA Breach',
                },
                {
                  tier: 2,
                  title:
                    language === 'te'
                      ? 'టైర్ 2 • మున్సిపల్ కమిషనర్'
                      : language === 'hi'
                        ? 'टियर 2 • नगर आयुक्त (कमिश्नर)'
                        : 'Tier 2 • Municipal Commissioner',
                  sub: 'Direct Emergency Command + Contractor Audit',
                  statusLabel:
                    activeTier >= 2 ? 'DIRECT COMMISSIONER ACTIVE' : 'Final Emergency Override',
                },
              ].map((step) => {
                const isCurrentTier = activeTier === step.tier;
                const isPassedTier = activeTier > step.tier;
                return (
                  <div
                    key={step.tier}
                    className={`p-3 rounded-xl border transition-all ${
                      isCurrentTier && step.tier > 0
                        ? 'bg-danger-red text-white border-danger-red shadow-sm'
                        : isCurrentTier && isDeadlineExpired
                          ? 'bg-amber-alert/20 border-amber-500/60'
                          : isCurrentTier
                            ? 'bg-royal-blue/10 border-royal-blue/40'
                            : isPassedTier
                              ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant opacity-80'
                              : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant/70 dark:border-dark-outline-variant opacity-75'
                    }`}
                  >
                    <div className="font-bold">{step.title}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        isCurrentTier && step.tier > 0
                          ? 'text-red-100'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {step.sub}
                    </div>
                    <div
                      className={`mt-1.5 text-[10px] font-mono font-extrabold uppercase ${
                        isCurrentTier && step.tier > 0
                          ? 'text-white'
                          : isDeadlineExpired && step.tier === 0
                            ? 'text-danger-red'
                            : 'text-royal-blue dark:text-dark-primary'
                      }`}
                    >
                      {step.statusLabel}
                    </div>
                  </div>
                );
              })}
            </div>

            {showEscalateBox && (
              <div className="p-4 rounded-xl bg-white dark:bg-dark-surface border border-danger-red/30 space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold">
                    {language === 'te'
                      ? 'పని ఎందుకు ఆలస్యమైంది లేదా పూర్తి కాలేదు? (ఆడిట్ లాగ్‌లో నమోదవుతుంది)'
                      : language === 'hi'
                        ? 'काम में देरी या अधूरा रहने का कारण चुनें (ऑडिट लॉग में दर्ज होगा)'
                        : 'Why is the work delayed / incomplete? (Logged in Immutable Audit Trail)'}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_DELAY_REASONS[language].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setEscalationNote(chip)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          escalationNote === chip
                            ? 'bg-danger-red text-white border-danger-red'
                            : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-danger-red/60'
                        }`}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={escalationNote}
                  onChange={(e) => setEscalationNote(e.target.value)}
                  placeholder={
                    language === 'te'
                      ? 'ఉదా: కేటాయించిన సమయం ముగిసింది, ఇంకా సిబ్బంది రాలేదు...'
                      : language === 'hi'
                        ? 'उदा: तय समय पूरा हो गया लेकिन मरम्मत अभी भी अधूरी है...'
                        : 'e.g., Allotted working period ended and no crew arrived on site / repair left half-finished...'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void escalateOverdueTicket(ticket.id, escalationNote);
                      setShowEscalateBox(false);
                      setEscalationNote('');
                    }}
                    className="px-4 py-2 rounded-xl bg-danger-red hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                  >
                    {language === 'te'
                      ? 'ఎస్కలేషన్ నిర్ధారించి బ్యాకప్ సిబ్బందిని పంపండి'
                      : language === 'hi'
                        ? 'एस्केलेशन की पुष्टि करें और बैकअप टीम भेजें'
                        : 'Confirm SLA Breach Escalation & Reassign Backup Crew'}
                  </button>
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {(language === 'te'
                ? [
                    {
                      step: '1. ఉన్నతాధికారులకు ఆటో-ఎస్కలేషన్',
                      desc: 'టైర్ 1 లో చీఫ్ ఇంజనీర్, టైర్ 2 లో నేరుగా మున్సిపల్ కమిషనర్‌కు అలర్ట్ వెళ్తుంది.',
                    },
                    {
                      step: '2. బ్యాకప్ బృందం నియామకం',
                      desc: 'ఆలస్యమైన సిబ్బందిపై -8 SLA జరిమానా వేసి సమీపంలోని బ్యాకప్ బృందాన్ని పంపుతారు.',
                    },
                    {
                      step: '3. కాంట్రాక్టర్ చెల్లింపు నిలిపివేత',
                      desc: 'AI ఫోటో నిర్ధారణ + పౌరుడి ఆమోదం పూర్తయ్యే వరకు బిల్లు చెల్లింపు నిలిపివేయబడుతుంది.',
                    },
                    {
                      step: '4. 4 గంటల అత్యవసర రికవరీ',
                      desc: 'టికెట్ ఎమర్జెన్సీ ఎరుపు పిన్‌గా మారి 4 గంటల కఠిన గడువుతో ఆడిట్ లాగ్‌లో నమోదవుతుంది.',
                    },
                  ]
                : language === 'hi'
                  ? [
                      {
                        step: '1. उच्च अधिकारियों को ऑटो-एस्केलेशन',
                        desc: 'टियर 1 में चीफ इंजीनियर और टियर 2 में सीधे नगर आयुक्त को अलर्ट जाता है।',
                      },
                      {
                        step: '2. बैकअप टीम की तत्काल तैनाती',
                        desc: 'विलंबित टीम पर -8 SLA पेनल्टी लगाकर नजदीकी उपलब्ध बैकअप टीम भेजी जाती है।',
                      },
                      {
                        step: '3. ठेकेदार का भुगतान फ्रीज़',
                        desc: 'AI बिफोर/आफ्टर फोटो जांच और नागरिक मंजूरी तक भुगतान लॉक रहता है।',
                      },
                      {
                        step: '4. 4 घंटे की आपातकालीन रिकवरी',
                        desc: 'टिकट इमरजेंसी रेड पिन में अपग्रेड होकर 4 घंटे की सख्त समय-सीमा में आ जाता है।',
                      },
                    ]
                  : [
                      {
                        step: '1. Auto-Escalate Authority',
                        desc: 'Tier 1 alerts Dept Chief Engineer; Tier 2 escalates directly to Municipal Commissioner.',
                      },
                      {
                        step: '2. Backup Crew Reassignment',
                        desc: 'Delayed crew is removed with an SLA score penalty and nearest available backup crew is dispatched.',
                      },
                      {
                        step: '3. Contractor Payout Freeze',
                        desc: 'Payment stays locked until Gemini AI Before/After photo check + Citizen Sign-off pass.',
                      },
                      {
                        step: '4. 4h Emergency Recovery',
                        desc: 'Ticket upgrades to Emergency red map pin with a strict 4-hour recovery deadline & audit log.',
                      },
                    ]
              ).map((item) => (
                <div
                  key={item.step}
                  className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/70 dark:border-dark-outline-variant"
                >
                  <div className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {item.step}
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 leading-relaxed">
                    {item.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6-Stage Repair Lifecycle Stepper */}
        <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-heading text-base font-bold">6-Stage Problem Tracking Lifecycle</h3>
            <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Live Map Pin Synced
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {lifecycleStages.map((stage) => {
              const isDone = stage.step <= completedStage;
              const isCurrent = stage.step === completedStage + 1;
              return (
                <div
                  key={stage.step}
                  className={`p-3.5 rounded-2xl border transition-colors ${
                    stage.bypassed
                      ? 'bg-danger-red/10 border-danger-red/40'
                      : isDone
                        ? 'bg-civic-green/10 border-civic-green/35'
                        : isCurrent
                          ? 'bg-royal-blue/10 border-royal-blue ring-1 ring-royal-blue/30'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                        stage.bypassed
                          ? 'bg-danger-red text-white'
                          : isDone
                            ? 'bg-civic-green text-white'
                            : isCurrent
                              ? 'bg-royal-blue text-white'
                              : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {stage.step}
                    </span>
                    {stage.bypassed ? (
                      <Zap className="w-4 h-4 text-danger-red" />
                    ) : isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-civic-green" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-alert" />
                    )}
                  </div>
                  <div className="text-xs font-bold">{stage.label}</div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                    {stage.time}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left 8 Columns: Before/After Evidence + Immutable Audit Log */}
          <div className="lg:col-span-8 space-y-6">
            {/* Before / After Repair Photo Evidence */}
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-base font-bold">Before & After Repair Photo Evidence</h3>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Side-by-side & interactive slider comparison audited by Gemini Vision
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex p-0.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                    <button
                      type="button"
                      onClick={() => setCompareMode('side-by-side')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        compareMode === 'side-by-side' ? 'bg-royal-blue text-white' : ''
                      }`}
                    >
                      Side by Side
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareMode('slider')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        compareMode === 'slider' ? 'bg-royal-blue text-white' : ''
                      }`}
                    >
                      Interactive Slider
                    </button>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-civic-green/15 text-civic-green text-xs font-bold">
                    <ShieldCheck className="w-4 h-4" />
                    AI Match {ticket.aiConfidence}%
                  </span>
                </div>
              </div>

              {compareMode === 'side-by-side' ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="relative h-60">
                      <SafeImage
                        src={ticket.beforePhotoUrl || STITCH_IMAGES.BEFORE_POTHOLE}
                        alt="Before repair photo"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/85 text-white text-[11px] font-bold">
                        BEFORE • Reported Hazard
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 text-xs bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono">
                      GPS {ticket.lat.toFixed(4)}° N, {ticket.lng.toFixed(4)}° E
                    </div>
                  </div>

                  <div className="rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="relative h-60">
                      <SafeImage
                        src={ticket.afterPhotoUrl || STITCH_IMAGES.AFTER_POTHOLE}
                        alt="After repair photo"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-civic-green/90 text-white text-[11px] font-bold">
                        AFTER • Field Crew Completion
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 text-xs bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono">
                      EXIF Match Delta: 2.1m • Verified
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant h-72 sm:h-80 select-none">
                  <SafeImage
                    src={ticket.afterPhotoUrl || STITCH_IMAGES.AFTER_POTHOLE}
                    alt="After repair photo"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ width: `${sliderPos}%` }}
                  >
                    <SafeImage
                      src={ticket.beforePhotoUrl || STITCH_IMAGES.BEFORE_POTHOLE}
                      alt="Before repair photo"
                      className="w-full h-full object-cover max-w-none"
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg"
                    style={{ left: `${sliderPos}%` }}
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/85 text-white text-[11px] font-bold">
                    BEFORE
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-civic-green/90 text-white text-[11px] font-bold">
                    AFTER
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 bg-slate-950/75 backdrop-blur-xs rounded-xl px-4 py-2 flex items-center gap-3">
                    <span className="text-xs text-white font-semibold shrink-0">Slide to Compare</span>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={sliderPos}
                      onChange={(e) => setSliderPos(Number(e.target.value))}
                      className="w-full accent-royal-blue cursor-pointer"
                    />
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-royal-blue/5 dark:bg-royal-blue/15 border border-royal-blue/20 text-xs leading-relaxed">
                <strong className="text-royal-blue dark:text-blue-300">AI Verification Summary:</strong>{' '}
                {ticket.aiExplanation}
              </div>
            </div>

            {/* Immutable Municipal Audit Log */}
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-bold flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-royal-blue" />
                  Immutable Municipal Audit Log
                </h3>
                <span className="text-[11px] font-mono font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  APPEND-ONLY LEDGER
                </span>
              </div>

              <div className="space-y-4">
                {auditLogs.map((evt, index) => (
                  <div key={evt.id} className="flex gap-3.5">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-3 h-3 rounded-full mt-1.5 ${
                          evt.eventType === 'emergency_bypass' || evt.eventType === 'emergency'
                            ? 'bg-danger-red ring-4 ring-danger-red/20'
                            : index === 0
                              ? 'bg-royal-blue ring-4 ring-royal-blue/20'
                              : 'bg-civic-green'
                        }`}
                      />
                      {index < auditLogs.length - 1 && (
                        <div className="w-0.5 flex-1 bg-light-outline-variant dark:bg-dark-outline-variant my-1" />
                      )}
                    </div>
                    <div className="flex-1 pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-bold">{evt.title}</div>
                        <span className="text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {evt.timestampLabel}
                        </span>
                      </div>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 leading-relaxed">
                        {evt.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Ticket Details + Citizen Verification Action Card */}
          <div className="lg:col-span-4 space-y-6">
            {/* Citizen Verification Card */}
            <div className="bg-white dark:bg-dark-surface border-2 border-civic-green/40 rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-civic-green/15 text-civic-green flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading text-base font-bold">Citizen Verification</h3>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Your sign-off closes the accountability loop
                  </p>
                </div>
              </div>

              {ticket.status === 'Resolved' ? (
                <div className="p-3.5 rounded-xl bg-civic-green/10 text-civic-green text-xs font-semibold">
                  Repair verified and closed. Thank you for confirming completion in {ticket.ward}!
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    Inspect the before-and-after repair evidence above. Confirm if the issue is satisfactorily fixed or reopen to dispatch a reinspection crew.
                  </p>
                  <button
                    type="button"
                    onClick={() => void citizenVerifyTicket(ticket.id, 'close')}
                    className="w-full py-2.5 px-4 rounded-xl bg-civic-green hover:bg-green-700 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify & Close Ticket</span>
                  </button>

                  {!showReopenBox ? (
                    <button
                      type="button"
                      onClick={() => setShowReopenBox(true)}
                      className="w-full py-2.5 px-4 rounded-xl border border-danger-red/40 text-danger-red hover:bg-danger-red/10 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reopen Issue</span>
                    </button>
                  ) : (
                    <div className="space-y-2 pt-1">
                      <textarea
                        rows={2}
                        value={reopenReason}
                        onChange={(e) => setReopenReason(e.target.value)}
                        placeholder="Describe what remains unresolved..."
                        className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void citizenVerifyTicket(ticket.id, 'reopen', reopenReason || undefined);
                            setShowReopenBox(false);
                            setReopenReason('');
                          }}
                          className="flex-1 py-2 rounded-xl bg-danger-red text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm Reopen
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowReopenBox(false)}
                          className="px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Live Problem GPS Map */}
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-base font-bold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-royal-blue" />
                  Live Problem GPS Location
                </h3>
                <span className="font-mono text-[10px] font-bold text-light-on-surface-variant">
                  {ticket.lat.toFixed(4)}°, {ticket.lng.toFixed(4)}°
                </span>
              </div>
              <LiveCivicGoogleMap
                heightClass="h-56"
                compact
                complaints={[ticket]}
                selectedComplaintId={ticket.id}
                initialCenter={{ lat: ticket.lat, lng: ticket.lng }}
                initialZoom={16}
              />
            </div>

            {/* Ticket Details Metadata */}
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-3">
              <h3 className="font-heading text-base font-bold flex items-center gap-2">
                <Building2 className="w-4 h-4 text-royal-blue" />
                Ticket Details
              </h3>
              <dl className="space-y-2.5 text-xs">
                {[
                  ['Ticket ID', ticket.ticketNumber],
                  ['Working Period', ticket.workingPeriodLabel],
                  ['Leader Gate', ticket.bypassedLeader ? 'Bypassed (Emergency)' : ticket.leaderApprovalStatus],
                  ['Category', ticket.category],
                  ['Department', ticket.department],
                  ['Assigned Crew', ticket.assignedCrewName || 'Pending Assignment'],
                  ['Ward', ticket.ward],
                  ['Priority', ticket.priority],
                  ['Clustered Reports', `${ticket.groupedReportCount} citizen reports`],
                  ['Verified Upvotes', `${ticket.upvoteCount} neighbors`],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between py-1.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 last:border-b-0"
                  >
                    <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {label}
                    </dt>
                    <dd className="font-semibold text-right">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </CitizenShell>
  );
};
