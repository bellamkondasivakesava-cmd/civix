import React, { useState, useRef, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw, CloudUpload, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface OfflineSyncIndicatorProps {
  compact?: boolean;
  darkHeader?: boolean;
}

export const OfflineSyncIndicator: React.FC<OfflineSyncIndicatorProps> = ({
  compact = false,
  darkHeader = false,
}) => {
  const {
    isOnline,
    isSyncing,
    pendingSyncCount,
    pendingSyncItems,
    lastSyncedAt,
    syncPendingOfflineData,
  } = useApp();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const badgeTone = !isOnline
    ? darkHeader
      ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
      : 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300'
    : isSyncing
      ? darkHeader
        ? 'bg-blue-500/25 border-blue-400/50 text-blue-100'
        : 'bg-royal-blue/10 border-royal-blue/30 text-royal-blue dark:text-blue-300'
      : pendingSyncCount > 0
        ? darkHeader
          ? 'bg-amber-500/25 border-amber-400/50 text-amber-100'
          : 'bg-amber-alert/15 border-amber-alert/40 text-amber-800 dark:text-amber-300'
        : darkHeader
          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
          : 'bg-civic-green/10 border-civic-green/30 text-civic-green dark:text-emerald-300';

  const shortLabel = !isOnline
    ? pendingSyncCount > 0
      ? `Offline (${pendingSyncCount})`
      : 'Offline'
    : isSyncing
      ? `Syncing (${pendingSyncCount})`
      : pendingSyncCount > 0
        ? `Sync (${pendingSyncCount})`
        : compact
          ? 'Synced'
          : 'Online • Synced';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={
          !isOnline
            ? 'Offline mode — reports will sync automatically upon reconnecting'
            : pendingSyncCount > 0
              ? `${pendingSyncCount} item(s) waiting to sync`
              : `Connected & synced${lastSyncedAt ? ` at ${lastSyncedAt}` : ''}`
        }
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${badgeTone}`}
        aria-label="Offline data synchronization status"
      >
        {!isOnline ? (
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
        ) : isSyncing ? (
          <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" />
        ) : pendingSyncCount > 0 ? (
          <CloudUpload className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Wifi className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className={compact ? 'hidden sm:inline' : 'inline'}>{shortLabel}</span>
        {pendingSyncCount > 0 && compact && (
          <span className="sm:hidden font-mono text-[10px]">{pendingSyncCount}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-4 z-50 text-left text-light-on-surface dark:text-dark-on-surface">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                {!isOnline ? (
                  <>
                    <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-amber-700 dark:text-amber-300">Offline Queue Active</span>
                  </>
                ) : isSyncing ? (
                  <>
                    <RefreshCw className="w-4 h-4 text-royal-blue animate-spin" />
                    <span>Synchronizing Reports...</span>
                  </>
                ) : pendingSyncCount > 0 ? (
                  <>
                    <CloudUpload className="w-4 h-4 text-amber-600" />
                    <span>{pendingSyncCount} Report(s) Pending Sync</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-civic-green" />
                    <span>All Civic Data Synchronized</span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 leading-relaxed">
                {!isOnline
                  ? 'New reports, SOS alerts, and crew photos are stored safely on your device and will auto-sync as soon as internet reconnects.'
                  : pendingSyncCount > 0
                    ? 'Connection restored. Click Sync Now or wait a moment for automatic upload.'
                    : `Live connection active.${lastSyncedAt ? ` Last verified sync: ${lastSyncedAt}.` : ''}`}
              </p>
            </div>
          </div>

          {pendingSyncItems.length > 0 && (
            <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
              <div className="text-[10px] font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Queued for Reconnect
              </div>
              {pendingSyncItems.map((item) => (
                <div
                  key={item.id}
                  className="p-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-xs"
                >
                  <div className="font-semibold truncate">{item.label}</div>
                  <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 flex items-center justify-between">
                    <span>{item.kind === 'complaint' ? 'Citizen Report' : 'Field Crew Update'}</span>
                    <span>{new Date(item.queuedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 pt-2 flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Auto-sync on reconnect: ON
            </span>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => {
                void syncPendingOfflineData();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{pendingSyncCount > 0 ? 'Sync Now' : 'Check Sync'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
