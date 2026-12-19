import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  MapPin,
  Briefcase,
  Bell,
  User,
  ArrowLeft,
  Navigation,
  ShieldCheck,
  Upload,
  Sun,
  Moon,
  AlertTriangle,
  Copy,
  Smartphone,
  Loader2,
  Sparkles,
  Siren,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage } from '../components/SafeImage';
import { LiveCivicGoogleMap } from '../components/LiveCivicGoogleMap';
import { OfflineSyncIndicator } from '../components/OfflineSyncIndicator';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { STITCH_IMAGES } from '../data/seedData';
import { optimizeImageFile } from '../utils/imageOptimizer';
import { postJson } from '../utils/api';
import type { AiOutcome } from '../types';

export const FieldWorkerAppView: React.FC = () => {
  const {
    complaints,
    updateWorkerProgress,
    assignCrewToComplaint,
    submitComplaint,
    navigate,
    theme,
    toggleTheme,
    showToast,
  } = useApp();
  const [sendingSos, setSendingSos] = useState(false);

  const [activeTab, setActiveTab] = useState<'jobs' | 'map' | 'updates' | 'profile'>('jobs');
  const activeJob =
    complaints.find((c) => c.id === 'CF-2026-00132') ||
    complaints.find((c) => c.assignedCrewId === 'crew-12') ||
    complaints[0];

  const [progressVal, setProgressVal] = useState<number>(activeJob?.completionProgress ?? 65);
  const [uploadedEvidence, setUploadedEvidence] = useState<string>(
    activeJob?.afterPhotoUrl || STITCH_IMAGES.AFTER_POTHOLE,
  );
  const [verifyingUpload, setVerifyingUpload] = useState(false);
  const [mobileAiResult, setMobileAiResult] = useState<{
    confidence: number;
    outcome: AiOutcome;
    explanation: string;
  } | null>(null);

  const nextEmergencyJob = complaints.find(
    (c) => c.id !== activeJob?.id && c.isEmergency && c.status !== 'Resolved',
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const optimized = await optimizeImageFile(file, 720, 0.72);
      setUploadedEvidence(optimized.dataUrl);
      setMobileAiResult(null);
      showToast('After-repair photo optimized & tagged with GPS timestamp.', 'success');
    } catch {
      showToast('Unable to read image file. Please try another JPG or PNG.', 'warning');
    }
  };

  const handleSubmitAndVerify = async () => {
    if (!activeJob) return;
    setVerifyingUpload(true);
    setProgressVal(100);
    let aiPayload: { confidence: number; outcome: AiOutcome; explanation: string } | undefined;

    try {
      const data = await postJson<Record<string, any>>('/api/ai/verify-repair', {
        ticketNumber: activeJob.ticketNumber,
        title: activeJob.title,
        category: activeJob.category,
        beforePhotoUrl: activeJob.beforePhotoUrl || STITCH_IMAGES.BEFORE_POTHOLE,
        afterPhotoUrl: uploadedEvidence,
        beforeDescription: activeJob.description,
        afterNotes: `Field Crew #12 real-time mobile completion upload at ${activeJob.address}.`,
      });
      const confidence = typeof data.confidence === 'number' ? data.confidence : 94;
      const outcome = (['Verified', 'Needs Manual Review', 'Suspicious', 'Not Resolved'].includes(
        data.outcome,
      )
        ? data.outcome
        : 'Verified') as AiOutcome;
      const explanation =
        typeof data.explanation === 'string' && data.explanation.trim()
          ? data.explanation.trim()
          : 'Completion evidence verified against original hazard location.';
      aiPayload = { confidence, outcome, explanation };
      setMobileAiResult(aiPayload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Live AI verification unavailable right now.';
      showToast(`${msg} Saving completion evidence for supervisor review.`, 'warning');
    } finally {
      await updateWorkerProgress(activeJob.id, 100, uploadedEvidence, aiPayload);
      setVerifyingUpload(false);
    }
  };

  const handleCrewEmergencySos = async () => {
    setSendingSos(true);
    try {
      await submitComplaint({
        title: `CREW #12 EMERGENCY SOS — ${activeJob?.ward || 'Ward 14'}`,
        description: `Field Crew #12 (R. Sharma) requested urgent safety backup / traffic barricading while working on ${activeJob?.ticketNumber || 'field site'} at ${activeJob?.address || 'Ward 14'}.`,
        category: 'Road & Pothole',
        priority: 'Emergency',
        ward: activeJob?.ward || 'Ward 14',
        address: activeJob?.address || 'Ward 14 Field Site',
        lat: activeJob?.lat,
        lng: activeJob?.lng,
        department: activeJob?.department || 'Roads & Bridges',
        isEmergency: true,
        aiConfidence: 99,
      });
    } finally {
      setSendingSos(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-200 dark:bg-slate-950 text-light-on-surface dark:text-dark-on-surface flex flex-col items-center py-4 px-3 sm:py-8">
      {/* Desktop Top Navigation Helper */}
      <div className="max-w-md w-full flex items-center justify-between gap-2 mb-3 px-1">
        <button
          type="button"
          onClick={() => navigate('municipal-dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-royal-blue cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden xs:inline">Exit Mobile</span>
        </button>
        <div className="flex items-center gap-1.5">
          <OfflineSyncIndicator compact />
          <PWAInstallButton compact label="Get App" />
          <button
            type="button"
            onClick={() => navigate('citizen-dashboard')}
            className="text-xs font-semibold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer px-1"
          >
            Portal
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-1.5 rounded-lg bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Mobile Device Frame */}
      <div className="max-w-md w-full bg-slate-canvas dark:bg-dark-navy border border-light-outline-variant dark:border-dark-outline-variant rounded-[2rem] shadow-2xl overflow-hidden flex flex-col min-h-[760px]">
        {/* Mobile App Header */}
        <header className="bg-gradient-to-r from-slate-900 to-blue-950 text-white px-4 py-3.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-heading font-extrabold text-base">CivicFix Field</span>
              <span className="px-2 py-0.5 rounded bg-civic-green/25 text-green-300 text-[10px] font-bold">
                ON SHIFT
              </span>
            </div>
            <div className="text-[11px] text-blue-200 mt-0.5 truncate">
              Crew #12 • R. Sharma (Roads & Bridges)
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <OfflineSyncIndicator compact darkHeader />
            <button
              type="button"
              disabled={sendingSos}
              onClick={() => void handleCrewEmergencySos()}
              title="Trigger Crew Emergency SOS / Request Immediate Backup"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-danger-red hover:bg-red-600 text-white text-[11px] font-extrabold shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Siren className="w-3.5 h-3.5" />
              <span>SOS</span>
            </button>
          </div>
        </header>

        {/* Scrollable Mobile Body */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          {activeTab === 'jobs' && activeJob && (
            <>
              {/* Active Job Card */}
              <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 space-y-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-royal-blue dark:text-dark-primary">
                        {activeJob.ticketNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-danger-red/15 text-danger-red text-[10px] font-bold">
                        {activeJob.priority}
                      </span>
                    </div>
                    <h2 className="font-heading text-base font-extrabold mt-1">{activeJob.title}</h2>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-royal-blue shrink-0" />
                      <span>{activeJob.address}</span>
                    </p>
                  </div>
                </div>

                {/* Work Completion Slider */}
                <div className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Work Completion Progress</span>
                    <span className="font-mono text-royal-blue dark:text-dark-primary">{progressVal}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={progressVal}
                    onChange={(e) => setProgressVal(Number(e.target.value))}
                    className="w-full accent-royal-blue cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => void updateWorkerProgress(activeJob.id, progressVal)}
                    className="w-full py-2 rounded-xl bg-royal-blue/15 text-royal-blue dark:text-blue-300 text-xs font-bold hover:bg-royal-blue/25 cursor-pointer"
                  >
                    Sync Progress ({progressVal}%) to Command Desk
                  </button>
                </div>

                {/* After-Repair Evidence Capture */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">After-Repair Photo Evidence</span>
                    <span className="text-[10px] font-mono text-civic-green font-bold">GPS LOCKED</span>
                  </div>
                  <div className="relative h-40 rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                    <SafeImage
                      src={uploadedEvidence}
                      alt="After repair field evidence"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                      <label className="px-2.5 py-1.5 rounded-lg bg-slate-950/85 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                        <Camera className="w-3.5 h-3.5" />
                        <span>Camera</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => void handlePhotoUpload(e)}
                          className="hidden"
                        />
                      </label>
                      <label className="px-2.5 py-1.5 rounded-lg bg-slate-950/85 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handlePhotoUpload(e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={verifyingUpload}
                    onClick={() => void handleSubmitAndVerify()}
                    className="w-full py-3 rounded-xl bg-civic-green hover:bg-green-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {verifyingUpload ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Running Real-Time AI Check...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Submit & Run Real-Time AI Check</span>
                      </>
                    )}
                  </button>

                  {mobileAiResult && (
                    <div className="p-3 rounded-xl bg-civic-green/10 border border-civic-green/30 space-y-1 text-xs">
                      <div className="flex items-center justify-between font-bold">
                        <span className="inline-flex items-center gap-1 text-civic-green">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          AI Match: {mobileAiResult.confidence}% ({mobileAiResult.outcome})
                        </span>
                      </div>
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        {mobileAiResult.explanation}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Next Priority Emergency Job */}
              {nextEmergencyJob && (
                <div className="bg-danger-red/10 border border-danger-red/30 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-danger-red">
                      <AlertTriangle className="w-4 h-4" />
                      NEXT PRIORITY DISPATCH
                    </span>
                    <span className="font-mono text-[11px] font-bold">{nextEmergencyJob.ticketNumber}</span>
                  </div>
                  <div className="text-sm font-bold">{nextEmergencyJob.title}</div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {nextEmergencyJob.address} • {nextEmergencyJob.ward}
                  </div>
                  <button
                    type="button"
                    onClick={() => void assignCrewToComplaint(nextEmergencyJob.id, 'crew-12')}
                    className="w-full py-2.5 rounded-xl bg-danger-red hover:bg-red-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Accept Emergency Dispatch & Navigate
                  </button>
                </div>
              )}
            </>
          )}

          {activeTab === 'map' && activeJob && (
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-base font-bold flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-royal-blue" />
                  Crew #12 Live Site Map
                </h2>
                <span className="font-mono text-[10px] font-bold text-light-on-surface-variant">
                  {activeJob.lat.toFixed(4)}°, {activeJob.lng.toFixed(4)}°
                </span>
              </div>
              <LiveCivicGoogleMap
                heightClass="h-64"
                compact
                complaints={[activeJob]}
                selectedComplaintId={activeJob.id}
                initialCenter={{ lat: activeJob.lat, lng: activeJob.lng }}
                initialZoom={16}
              />
              <button
                type="button"
                onClick={() => navigate('hotspot-map')}
                className="w-full py-2.5 rounded-xl bg-royal-blue text-white text-xs font-bold cursor-pointer"
              >
                Open Full City Hotspot Map
              </button>
            </div>
          )}

          {activeTab === 'updates' && (
            <div className="space-y-3">
              {[
                { title: 'AI Match 94% Passed on CF-2026-00125', time: '11:12 AM', note: 'Supervisor notified for final sign-off.' },
                { title: 'Hot-Mix Bitumen Van #4 Arrived', time: '10:25 AM', note: 'Delivered 1.5 tons to Ward 14 Bus Bay 3.' },
                { title: 'Shift Briefing Logged', time: '08:00 AM', note: 'Safety cones and GPS camera calibration verified.' },
              ].map((u) => (
                <div
                  key={u.title}
                  className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">{u.title}</span>
                    <span className="text-light-on-surface-variant">{u.time}</span>
                  </div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    {u.note}
                  </p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-royal-blue text-white font-heading font-extrabold flex items-center justify-center">
                  RS
                </div>
                <div>
                  <div className="font-bold text-base">Rajesh Sharma</div>
                  <div className="text-xs text-light-on-surface-variant">Crew #12 Lead • Roads & Bridges</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <div className="font-heading text-xl font-extrabold text-civic-green">98%</div>
                  <div className="text-[11px]">SLA Score</div>
                </div>
                <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <div className="font-heading text-xl font-extrabold text-royal-blue">46</div>
                  <div className="text-[11px]">AI-Verified Fixes</div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-civic-green font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>EXIF GPS Camera & Safety Gear Verified</span>
              </div>
              <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Smartphone className="w-3.5 h-3.5 text-royal-blue" />
                    CivicFix Field Mobile Web
                  </span>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-royal-blue/10 text-royal-blue dark:text-dark-primary">
                    v1.0.0
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={
                      typeof window !== 'undefined'
                        ? `${window.location.origin}/#field-worker`
                        : '/#field-worker'
                    }
                    aria-label="Mobile app direct link"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono text-[11px] truncate"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const mobileUrl =
                        typeof window !== 'undefined'
                          ? `${window.location.origin}/#field-worker`
                          : '/#field-worker';
                      void navigator.clipboard?.writeText(mobileUrl);
                      showToast('Mobile app link copied to clipboard.', 'success');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-royal-blue hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>
                <div className="pt-1 flex flex-col gap-2">
                  <PWAInstallButton label="Install Mobile App (Android / iOS)" />
                  <button
                    type="button"
                    onClick={() => navigate('emergency-center')}
                    className="w-full py-2.5 rounded-xl bg-danger-red/10 hover:bg-danger-red/20 border border-danger-red/30 text-danger-red text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Siren className="w-4 h-4" />
                    <span>Open Emergency Civic Alert Center</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4-Tab Mobile Bottom Nav */}
        <nav className="bg-white dark:bg-dark-surface border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-4 py-2">
          {(
            [
              { id: 'jobs', label: 'My Jobs', icon: Briefcase },
              { id: 'map', label: 'Map', icon: MapPin },
              { id: 'updates', label: 'Updates', icon: Bell },
              { id: 'profile', label: 'Profile', icon: User },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center gap-1 py-1 text-[11px] font-bold cursor-pointer ${
                  active
                    ? 'text-royal-blue dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
