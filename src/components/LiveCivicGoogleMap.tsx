import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useMap,
  useAdvancedMarkerRef,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import {
  Crosshair,
  Navigation,
  MapPin,
  Zap,
  Layers,
  Loader2,
  Radio,
  Square,
} from 'lucide-react';
import type { Complaint, HotspotPrediction } from '../types';

export interface GpsPosition {
  lat: number;
  lng: number;
  accuracy?: number;
  updatedAt: string;
}

export interface LiveCivicGoogleMapProps {
  /** Height Tailwind class or CSS height (explicit height prevents 0x0 collapse) */
  heightClass?: string;
  /** Complaints to render as live color-coded AdvancedMarkers */
  complaints?: Complaint[];
  /** Predictive AI hotspots to render (optional) */
  hotspots?: HotspotPrediction[];
  /** Currently selected complaint ID */
  selectedComplaintId?: string;
  /** Currently selected hotspot ID */
  selectedHotspotId?: string;
  /** Callback when a complaint marker is clicked */
  onSelectComplaint?: (complaint: Complaint) => void;
  /** Callback when a hotspot marker is clicked */
  onSelectHotspot?: (hotspot: HotspotPrediction) => void;
  /** Single pin location for report-issue picker mode */
  pickerCoords?: { lat: number; lng: number };
  /** Callback when user clicks the map or locks GPS in picker mode */
  onPickLocation?: (coords: { lat: number; lng: number; accuracy?: number }) => void;
  /** Optional center override */
  initialCenter?: { lat: number; lng: number };
  initialZoom?: number;
  /** Optional callback when user's live GPS updates */
  onGpsUpdate?: (pos: GpsPosition) => void;
  /** Show compact overlay controls */
  compact?: boolean;
}

const DEFAULT_CENTER = { lat: 17.385, lng: 78.4867 };
const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

function getPinStyle(c: Complaint): { bg: string; ring: string; label: string } {
  if (c.status === 'Resolved') {
    return { bg: '#16A34A', ring: '#BBF7D0', label: 'Resolved' };
  }
  if (c.isEmergency || c.priority === 'Emergency') {
    return { bg: '#DC2626', ring: '#FECACA', label: 'Emergency Bypass' };
  }
  if (c.status === 'Pending Local Leader') {
    return { bg: '#D97706', ring: '#FDE68A', label: 'Pending Leader' };
  }
  if (c.status === 'Verification Ready') {
    return { bg: '#7C3AED', ring: '#DDD6FE', label: 'Verification Ready' };
  }
  return { bg: '#2563EB', ring: '#BFDBFE', label: 'In Department' };
}

/** Internal camera controller using useMap() without creating infinite loops */
const MapCameraController: React.FC<{
  targetLat: number | null;
  targetLng: number | null;
  targetZoom?: number;
  panSignal: number;
}> = ({ targetLat, targetLng, targetZoom, panSignal }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || targetLat === null || targetLng === null || panSignal === 0) return;
    map.panTo({ lat: targetLat, lng: targetLng });
    if (targetZoom) {
      map.setZoom(targetZoom);
    }
  }, [map, targetLat, targetLng, targetZoom, panSignal]);

  return null;
};

/** Anchored AdvancedMarker + InfoWindow for a single complaint */
const ComplaintAdvancedPin: React.FC<{
  complaint: Complaint;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ complaint, isSelected, onSelect }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);
  const style = getPinStyle(complaint);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: complaint.lat, lng: complaint.lng }}
        title={`${complaint.ticketNumber}: ${complaint.title}`}
        zIndex={isSelected ? 40 : complaint.isEmergency ? 30 : 10}
        onClick={() => {
          onSelect();
          setInfoOpen(true);
        }}
      >
        <div
          className={`flex items-center gap-1 px-2 py-1 rounded-full text-white font-mono text-[10px] font-extrabold shadow-lg border-2 border-white transition-transform cursor-pointer ${
            isSelected ? 'scale-125' : 'hover:scale-110'
          }`}
          style={{
            backgroundColor: style.bg,
            boxShadow: isSelected ? `0 0 0 4px ${style.ring}` : undefined,
          }}
        >
          {complaint.isEmergency ? (
            <Zap className="w-3 h-3 shrink-0" />
          ) : (
            <MapPin className="w-3 h-3 shrink-0" />
          )}
          <span>{complaint.ticketNumber.slice(-5)}</span>
        </div>
      </AdvancedMarker>

      {infoOpen && isSelected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-slate-900 space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] font-bold text-blue-700">
                {complaint.ticketNumber}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100">
                {complaint.status}
              </span>
            </div>
            <div className="font-bold text-xs leading-snug">{complaint.title}</div>
            <div className="text-[11px] text-slate-600">
              {complaint.ward} • {complaint.department}
            </div>
            <div className="text-[10px] font-mono text-slate-500">
              GPS: {complaint.lat.toFixed(5)}°, {complaint.lng.toFixed(5)}°
            </div>
            <div className="text-[10px] font-semibold text-blue-700">
              Working Period: {complaint.workingPeriodLabel}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const LiveCivicGoogleMap: React.FC<LiveCivicGoogleMapProps> = ({
  heightClass = 'h-80',
  complaints = [],
  hotspots = [],
  selectedComplaintId,
  selectedHotspotId,
  onSelectComplaint,
  onSelectHotspot,
  pickerCoords,
  onPickLocation,
  initialCenter,
  initialZoom = 14,
  onGpsUpdate,
  compact = false,
}) => {
  const hasApiKey = Boolean(MAPS_API_KEY && MAPS_API_KEY !== 'MY_GOOGLE_MAPS_API_KEY');
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [userGps, setUserGps] = useState<GpsPosition | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [liveTracking, setLiveTracking] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const [panTarget, setPanTarget] = useState<{
    lat: number | null;
    lng: number | null;
    zoom?: number;
    signal: number;
  }>({ lat: null, lng: null, signal: 0 });

  const panTo = useCallback((lat: number, lng: number, zoom?: number) => {
    setPanTarget((prev) => ({ lat, lng, zoom, signal: prev.signal + 1 }));
  }, []);

  // Pan smoothly when selected complaint or picker coordinates change externally
  const selectedComplaint = complaints.find((c) => c.id === selectedComplaintId);
  const selectedLat = selectedComplaint?.lat ?? null;
  const selectedLng = selectedComplaint?.lng ?? null;

  useEffect(() => {
    if (selectedLat !== null && selectedLng !== null) {
      panTo(selectedLat, selectedLng);
    }
  }, [selectedLat, selectedLng, panTo]);

  // Cleanup geolocation watch on unmount (revocable end-user location tracking)
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const stopLiveGps = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setLiveTracking(false);
  }, []);

  const locateOnce = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Browser GPS geolocation is unavailable on this device.');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next: GpsPosition = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy),
          updatedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
        setUserGps(next);
        setGpsLoading(false);
        panTo(next.lat, next.lng, 16);
        onGpsUpdate?.(next);
        if (onPickLocation) {
          onPickLocation({ lat: next.lat, lng: next.lng, accuracy: next.accuracy });
        }
      },
      (err) => {
        setGpsLoading(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied. Allow location access in your browser to lock your live position.'
            : 'Unable to acquire GPS signal right now. You can also click directly on the map.',
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 5000 },
    );
  }, [onGpsUpdate, onPickLocation, panTo]);

  const toggleLiveGpsTracking = useCallback(() => {
    if (liveTracking) {
      stopLiveGps();
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Browser GPS geolocation is unavailable on this device.');
      return;
    }
    setGpsError(null);
    setLiveTracking(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const next: GpsPosition = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy),
          updatedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
        setUserGps(next);
        panTo(next.lat, next.lng, 16);
        onGpsUpdate?.(next);
        if (onPickLocation) {
          onPickLocation({ lat: next.lat, lng: next.lng, accuracy: next.accuracy });
        }
      },
      (err) => {
        setLiveTracking(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied. Enable location access to stream live GPS.'
            : 'Live GPS watch interrupted.',
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 3000 },
    );
  }, [liveTracking, stopLiveGps, onGpsUpdate, onPickLocation, panTo]);

  const handleMapClick = (event: MapMouseEvent) => {
    const latLng = event.detail.latLng;
    if (!latLng || !onPickLocation) return;
    const lat = Number(latLng.lat.toFixed(6));
    const lng = Number(latLng.lng.toFixed(6));
    onPickLocation({ lat, lng });
  };

  const defaultCenter =
    initialCenter ||
    pickerCoords ||
    (complaints[0] ? { lat: complaints[0].lat, lng: complaints[0].lng } : DEFAULT_CENTER);

  if (!hasApiKey) {
    return (
      <div
        className={`relative ${heightClass} w-full rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-100 dark:bg-slate-900 flex flex-col items-center justify-center p-6 text-center gap-2`}
      >
        <MapPin className="w-8 h-8 text-royal-blue" />
        <div className="font-heading text-sm font-bold">Google Maps API Key Not Detected</div>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
          Reload the preview after Google Maps setup so <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> is loaded into the app environment.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative ${heightClass} w-full rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-slate-100 dark:bg-slate-900`}
    >
      <GoogleMap
        style={{ width: '100%', height: '100%' }}
        mapId="DEMO_MAP_ID"
        defaultCenter={defaultCenter}
        defaultZoom={initialZoom}
        mapTypeId={mapTypeId}
        gestureHandling="greedy"
        disableDefaultUI={compact}
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={!compact}
        zoomControl={true}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onClick={handleMapClick}
      >
        <MapCameraController
          targetLat={panTarget.lat}
          targetLng={panTarget.lng}
          targetZoom={panTarget.zoom}
          panSignal={panTarget.signal}
        />

        {/* Real-Time User GPS Beacon */}
        {userGps && (
          <AdvancedMarker
            position={{ lat: userGps.lat, lng: userGps.lng }}
            title={`Your Live GPS (${userGps.lat}, ${userGps.lng}) ±${userGps.accuracy ?? 0}m`}
            zIndex={60}
          >
            <div className="relative flex items-center justify-center">
              <span className="absolute w-10 h-10 rounded-full bg-blue-500/30 animate-ping" />
              <span className="relative w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-lg" />
            </div>
          </AdvancedMarker>
        )}

        {/* Picker Pin (Report Issue Mode) */}
        {pickerCoords && (
          <AdvancedMarker
            position={{ lat: pickerCoords.lat, lng: pickerCoords.lng }}
            title={`Selected Hazard Location (${pickerCoords.lat}, ${pickerCoords.lng})`}
            zIndex={55}
          >
            <div className="flex flex-col items-center -translate-y-2">
              <div className="px-2.5 py-1 rounded-full bg-danger-red text-white text-[10px] font-bold shadow-xl border-2 border-white flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>Issue Pin</span>
              </div>
              <div className="w-2.5 h-2.5 bg-danger-red rotate-45 -mt-1.5 border-r-2 border-b-2 border-white" />
            </div>
          </AdvancedMarker>
        )}

        {/* Live Complaint Pins */}
        {complaints.map((c) => (
          <ComplaintAdvancedPin
            key={c.id}
            complaint={c}
            isSelected={c.id === selectedComplaintId}
            onSelect={() => onSelectComplaint?.(c)}
          />
        ))}

        {/* AI Hotspot Pins */}
        {hotspots.map((hs) => {
          const isSelected = hs.id === selectedHotspotId;
          return (
            <AdvancedMarker
              key={hs.id}
              position={{ lat: hs.lat, lng: hs.lng }}
              title={`${hs.title} (${hs.riskPercent}% Risk)`}
              zIndex={isSelected ? 45 : 20}
              onClick={() => onSelectHotspot?.(hs)}
            >
              <div
                className={`px-2.5 py-1 rounded-xl font-mono text-[11px] font-extrabold text-white shadow-xl border-2 border-white flex items-center gap-1 cursor-pointer transition-transform ${
                  isSelected ? 'scale-125' : 'hover:scale-110'
                }`}
                style={{
                  backgroundColor: hs.tag === 'Confirmed Cluster' ? '#DC2626' : '#7C3AED',
                }}
              >
                <MapPin className="w-3 h-3" />
                <span>{hs.riskPercent}%</span>
              </div>
            </AdvancedMarker>
          );
        })}
      </GoogleMap>

      {/* Floating Top-Right GPS & Map Layer Controls */}
      <div className="absolute top-3 right-3 z-20 flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={locateOnce}
          disabled={gpsLoading}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 shadow-md text-[11px] font-bold hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
          title="Detect current GPS location"
        >
          {gpsLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-royal-blue" />
          ) : (
            <Crosshair className="w-3.5 h-3.5 text-royal-blue" />
          )}
          <span>My GPS</span>
        </button>

        <button
          type="button"
          onClick={toggleLiveGpsTracking}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl shadow-md text-[11px] font-bold border cursor-pointer ${
            liveTracking
              ? 'bg-civic-green text-white border-green-500'
              : 'bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800'
          }`}
          title="Stream continuous live GPS location (click again to stop)"
        >
          {liveTracking ? (
            <>
              <Square className="w-3 h-3 fill-current" />
              <span>Stop Live GPS</span>
            </>
          ) : (
            <>
              <Radio className="w-3.5 h-3.5 text-civic-green" />
              <span>Live GPS</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setMapTypeId((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 shadow-md text-[11px] font-bold hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
          title="Toggle Road / Satellite view"
        >
          <Layers className="w-3.5 h-3.5 text-electric-purple" />
          <span>{mapTypeId === 'roadmap' ? 'Satellite' : 'Road'}</span>
        </button>
      </div>

      {/* Live GPS Coordinate Pill (Top-Left) */}
      {(userGps || onPickLocation) && (
        <div className="absolute top-3 left-3 z-20 max-w-[60%] bg-slate-950/85 backdrop-blur-md text-white px-3 py-1.5 rounded-xl border border-white/15 text-[10px] font-mono flex items-center gap-1.5 shadow-md">
          <Navigation className="w-3 h-3 text-cyan-400 shrink-0" />
          {userGps ? (
            <span className="truncate">
              GPS {userGps.lat.toFixed(5)}°, {userGps.lng.toFixed(5)}°
              {userGps.accuracy ? ` (±${userGps.accuracy}m)` : ''}
              {liveTracking ? ' • LIVE' : ''}
            </span>
          ) : (
            <span className="truncate">Click map or tap My GPS to pin exact location</span>
          )}
        </div>
      )}

      {/* Non-blocking GPS Permission Notice */}
      {gpsError && (
        <div className="absolute bottom-3 left-3 right-3 z-20 bg-amber-950/95 text-amber-100 border border-amber-500/40 px-3 py-2 rounded-xl text-[11px] font-medium shadow-lg flex items-center justify-between gap-2">
          <span>{gpsError}</span>
          <button
            type="button"
            onClick={() => setGpsError(null)}
            className="underline font-bold shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
};
