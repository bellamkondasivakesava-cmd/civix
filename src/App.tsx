/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { X, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './context/AppContext';
import { LandingView } from './views/LandingView';
import { AuthView } from './views/AuthView';
import { CitizenDashboardView } from './views/CitizenDashboardView';
import { SmartComplaintReportingView } from './views/SmartComplaintReportingView';
import { MultilingualVoiceAssistantView } from './views/MultilingualVoiceAssistantView';
import { CommunityIntelligenceView } from './views/CommunityIntelligenceView';
import { ComplaintTrackingView } from './views/ComplaintTrackingView';
import { NotificationsProfileView } from './views/NotificationsProfileView';
import { AccessibilitySettingsView } from './views/AccessibilitySettingsView';
import { LocalLeaderView } from './views/LocalLeaderView';
import { OfficialPendingView } from './views/OfficialPendingView';
import { OfficialApprovalsView } from './views/OfficialApprovalsView';
import { MunicipalDashboardView } from './views/MunicipalDashboardView';
import { BeforeAfterVerificationView } from './views/BeforeAfterVerificationView';
import { DepartmentWorkerView } from './views/DepartmentWorkerView';
import { RecurringMonitorView } from './views/RecurringMonitorView';
import { ReportsAnalyticsView } from './views/ReportsAnalyticsView';
import { FieldWorkerAppView } from './views/FieldWorkerAppView';
import { EmergencyAlertCenterView } from './views/EmergencyAlertCenterView';
import { PredictiveHotspotMapView } from './views/PredictiveHotspotMapView';
import { PublicTransparencyView } from './views/PublicTransparencyView';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

const CivicFixRouter: React.FC = () => {
  const { route, toast, dismissToast } = useApp();
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const renderView = () => {
    switch (route) {
      case 'landing':
        return <LandingView />;
      case 'auth':
        return <AuthView />;
      case 'citizen-dashboard':
        return <CitizenDashboardView />;
      case 'report-issue':
        return <SmartComplaintReportingView />;
      case 'voice-assistant':
        return <MultilingualVoiceAssistantView />;
      case 'community':
        return <CommunityIntelligenceView />;
      case 'track-progress':
        return <ComplaintTrackingView />;
      case 'notifications-profile':
        return <NotificationsProfileView />;
      case 'accessibility':
        return <AccessibilitySettingsView />;
      case 'local-leader':
        return <LocalLeaderView />;
      case 'official-pending':
        return <OfficialPendingView />;
      case 'official-approvals':
        return <OfficialApprovalsView />;
      case 'municipal-dashboard':
        return <MunicipalDashboardView />;
      case 'ai-verification':
        return <BeforeAfterVerificationView />;
      case 'departments':
        return <DepartmentWorkerView />;
      case 'recurring-monitor':
        return <RecurringMonitorView />;
      case 'reports-analytics':
        return <ReportsAnalyticsView />;
      case 'field-worker':
        return <FieldWorkerAppView />;
      case 'emergency-center':
        return <EmergencyAlertCenterView />;
      case 'hotspot-map':
        return <PredictiveHotspotMapView />;
      case 'transparency':
        return <PublicTransparencyView />;
      default:
        return <LandingView />;
    }
  };

  return (
    <>
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm flex items-center justify-center gap-3">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            className="p-1 rounded hover:bg-amber-200/60 cursor-pointer"
            aria-label="Dismiss maps quota notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {renderView()}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)]"
        >
          <div
            className={`rounded-2xl px-4 py-3 shadow-2xl border flex items-center gap-3 text-sm font-medium ${
              toast.tone === 'success'
                ? 'bg-slate-900 text-white border-civic-green/60'
                : toast.tone === 'danger'
                  ? 'bg-danger-red text-white border-red-400'
                  : toast.tone === 'warning'
                    ? 'bg-amber-950 text-amber-100 border-amber-500/60'
                    : 'bg-slate-900 text-white border-royal-blue/60'
            }`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-civic-green shrink-0" />
            ) : toast.tone === 'danger' || toast.tone === 'warning' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-accent-cyan shrink-0" />
            )}
            <span className="flex-1 text-xs sm:text-sm leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={dismissToast}
              className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default function App() {
  const hasMapsKey = Boolean(GOOGLE_MAPS_API_KEY && GOOGLE_MAPS_API_KEY !== 'MY_GOOGLE_MAPS_API_KEY');
  const content = (
    <ErrorBoundary>
      <AppProvider>
        <CivicFixRouter />
      </AppProvider>
    </ErrorBoundary>
  );

  if (!hasMapsKey) {
    return content;
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      libraries={['marker']}
      language="en"
      region="IN"
    >
      {content}
    </APIProvider>
  );
}
