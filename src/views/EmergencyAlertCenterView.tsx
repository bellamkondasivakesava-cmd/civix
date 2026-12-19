import React, { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  PhoneCall,
  Zap,
  Droplets,
  Construction,
  Flame,
  TreePine,
  ShieldAlert,
  MapPin,
  Send,
  ArrowLeft,
  Crosshair,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Share2,
  Siren,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OfflineSyncIndicator } from '../components/OfflineSyncIndicator';
import { PWAInstallButton } from '../components/PWAInstallButton';

const HAZARDS = [
  { id: 'Electrical Hazard', label: 'Live Wire / Sparking Pole', icon: Zap, dept: 'Electrical & Streetlights' },
  { id: 'Open Manhole', label: 'Uncovered Manhole', icon: ShieldAlert, dept: 'Water & Drainage' },
  { id: 'Road & Pothole', label: 'Sudden Road Sinkhole', icon: Construction, dept: 'Roads & Bridges' },
  { id: 'Drainage & Water', label: 'Flash Flood / Main Burst', icon: Droplets, dept: 'Water & Drainage' },
  { id: 'Fallen Tree', label: 'Fallen Tree Blocking Road', icon: TreePine, dept: 'Sanitation & Parks' },
  { id: 'Gas / Hazard', label: 'Public Infrastructure Leak', icon: Flame, dept: 'Water & Drainage' },
];

const HELPLINES = [
  { number: '112', label: 'National SOS' },
  { number: '100', label: 'Police' },
  { number: '101', label: 'Fire Dept' },
  { number: '108', label: 'Ambulance' },
];

export const EmergencyAlertCenterView: React.FC = () => {
  const { complaints, submitComplaint, navigate, theme, toggleTheme, showToast } = useApp();

  const [selectedHazard, setSelectedHazard] = useState(HAZARDS[0]);
  const [ward, setWard] = useState('Ward 14');
  const [address, setAddress] = useState('Outer Ring Service Road, Near Sector 3 Gate');
  const [details, setDetails] = useState('');
  const [coords, setCoords] = useState({ lat: 17.3912, lng: 78.4892 });
  const [submitting, setSubmitting] = useState(false);
  const [sirenActive, setSirenActive] = useState(false);
  const sirenTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const activeEmergencies = complaints.filter((c) => c.isEmergency || c.priority === 'Emergency');

  const stopSiren = () => {
    if (sirenTimerRef.current !== null) {
      window.clearInterval(sirenTimerRef.current);
      sirenTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setSirenActive(false);
  };

  useEffect(() => {
    return () => stopSiren();
  }, []);

  const toggleSiren = () => {
    if (sirenActive) {
      stopSiren();
      showToast('Emergency SOS beacon sound stopped.', 'info');
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      let high = true;
      const pulse = () => {
        if (!audioCtxRef.current) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = high ? 960 : 680;
        high = !high;
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.36);
      };
      pulse();
      sirenTimerRef.current = window.setInterval(pulse, 420);
      setSirenActive(true);
      showToast('SOS Audio Beacon active to alert nearby citizens & responders.', 'warning');
    } catch {
      showToast('Audio beacon unavailable in this browser.', 'warning');
    }
  };

  const handleShareLocation = async () => {
    const mapUrl = `https://maps.google.com/?q=${coords.lat},${coords.lng}`;
    const shareText = `CIVICFIX SOS ALERT (${selectedHazard.label}) at ${address} (${ward}). GPS: ${coords.lat}, ${coords.lng} — ${mapUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'CivicFix Emergency SOS', text: shareText, url: mapUrl });
        showToast('Emergency GPS alert shared.', 'success');
        return;
      } catch {
        // user cancelled or fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(shareText);
    showToast('Live GPS SOS alert copied to clipboard for SMS/WhatsApp.', 'success');
  };

  const handleInstantSos = async () => {
    setSubmitting(true);
    try {
      let resolvedCoords = coords;
      let resolvedAddress = address;
      if (navigator.geolocation) {
        await new Promise<void>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              resolvedCoords = {
                lat: Number(pos.coords.latitude.toFixed(4)),
                lng: Number(pos.coords.longitude.toFixed(4)),
              };
              resolvedAddress = `SOS GPS (${resolvedCoords.lat}° N, ${resolvedCoords.lng}° E), ${ward}`;
              setCoords(resolvedCoords);
              setAddress(resolvedAddress);
              resolve();
            },
            () => resolve(),
            { timeout: 2500 },
          );
        });
      }
      const created = await submitComplaint({
        title: `1-TAP SOS: ${selectedHazard.label}`,
        description:
          details.trim() ||
          `Instant 1-Tap Emergency SOS triggered at ${resolvedAddress}. Immediate Rapid Response Crew & safety barricade needed.`,
        category: selectedHazard.id,
        priority: 'Emergency',
        ward,
        address: resolvedAddress,
        lat: resolvedCoords.lat,
        lng: resolvedCoords.lng,
        department: selectedHazard.dept,
        isEmergency: true,
        aiConfidence: 99,
      });
      navigate('track-progress', created.id);
    } finally {
      setSubmitting(false);
    }
  };

  const lockLocation = () => {
    if (!navigator.geolocation) {
      showToast('GPS unavailable; using Ward 14 pin.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        setCoords({ lat, lng });
        setAddress(`Emergency GPS (${lat}° N, ${lng}° E), ${ward}`);
        showToast('Emergency GPS coordinates locked.', 'success');
      },
      () => showToast('Location permission unavailable.', 'warning'),
    );
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await submitComplaint({
        title: `URGENT: ${selectedHazard.label}`,
        description:
          details.trim() ||
          `Emergency municipal hazard (${selectedHazard.label}) reported at ${address}. Immediate crew barricading required.`,
        category: selectedHazard.id,
        priority: 'Emergency',
        ward,
        address,
        lat: coords.lat,
        lng: coords.lng,
        department: selectedHazard.dept,
        isEmergency: true,
        aiConfidence: 98,
      });
      setDetails('');
      navigate('track-progress', created.id);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-canvas dark:bg-dark-navy text-light-on-surface dark:text-dark-on-surface">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('citizen-dashboard')}
              className="p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer shrink-0"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-heading text-lg font-extrabold text-danger-red flex items-center gap-2 truncate">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span className="truncate">Emergency Civic Alert Center</span>
              </h1>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Fast-track municipal infrastructure hazards directly to Rapid Response Crews
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <OfflineSyncIndicator compact />
            <PWAInstallButton compact label="App" />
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

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* 100 / 101 / 108 Life-Safety Distinction Banner */}
        <div className="rounded-2xl bg-danger-red text-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-start gap-3">
            <PhoneCall className="w-6 h-6 shrink-0 mt-0.5" />
            <div>
              <div className="font-heading text-base font-extrabold">
                EMERGENCY DIRECT BYPASS — No Middle Person Needed (Dial 100 / 101 / 108 for Life Safety)
              </div>
              <p className="text-xs sm:text-sm text-red-100 mt-0.5">
                Emergency civic hazards skip Local Leader verification completely and route straight to the related Rapid Response Municipal Department with an immediate live map alert.
              </p>
            </div>
          </div>
          <span className="shrink-0 px-3.5 py-2 rounded-xl bg-white/15 font-mono text-xs font-extrabold">
            RAPID SLA: &lt; 45 MINS
          </span>
        </div>

        {/* Quick-Action Emergency SOS & 1-Tap Helplines Deck */}
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white dark:bg-dark-surface border border-danger-red/30 rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-xs">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleInstantSos()}
              className="flex-1 min-w-[200px] py-3 px-4 rounded-xl bg-danger-red hover:bg-red-600 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
            >
              <Siren className="w-4 h-4" />
              <span>1-Tap Instant SOS Broadcast</span>
            </button>
            <button
              type="button"
              onClick={toggleSiren}
              className={`py-3 px-4 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                sirenActive
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              {sirenActive ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-danger-red" />}
              <span>{sirenActive ? 'Stop SOS Siren' : 'SOS Audio Siren'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShareLocation()}
              className="py-3 px-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-royal-blue dark:text-dark-primary" />
              <span>Share Live GPS</span>
            </button>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {HELPLINES.map((h) => (
              <a
                key={h.number}
                href={`tel:${h.number}`}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-danger-red/10 hover:bg-danger-red/20 border border-danger-red/25 text-center transition-colors"
              >
                <span className="font-mono text-sm font-extrabold text-danger-red">{h.number}</span>
                <span className="text-[11px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  {h.label}
                </span>
              </a>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Emergency Dispatch Form */}
          <form
            onSubmit={handleDispatch}
            className="lg:col-span-7 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-5"
          >
            <div>
              <h2 className="font-heading text-lg font-bold">1. Select Urgent Hazard Type</h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Automatically routes to the specialized Rapid Response Unit
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {HAZARDS.map((h) => {
                const Icon = h.icon;
                const active = selectedHazard.label === h.label;
                return (
                  <button
                    key={h.label}
                    type="button"
                    onClick={() => setSelectedHazard(h)}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-danger-red bg-danger-red/10 text-danger-red shadow-xs'
                        : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-danger-red/50'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-2" />
                    <div className="text-xs font-bold leading-snug">{h.label}</div>
                    <div className="text-[10px] opacity-75 mt-0.5">{h.dept}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Ward</label>
                <select
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                >
                  {['Ward 08', 'Ward 09', 'Ward 11', 'Ward 12', 'Ward 14'].map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold">Exact GPS Pin</label>
                  <button
                    type="button"
                    onClick={lockLocation}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
                  >
                    <Crosshair className="w-3 h-3" /> Lock GPS
                  </button>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono text-xs">
                  {coords.lat.toFixed(4)}° N, {coords.lng.toFixed(4)}° E
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Street / Landmark</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Immediate Safety Notes</label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Mention pedestrian exposure, traffic blockage, or water depth..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-danger-red hover:bg-red-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Dispatching Alert...' : 'Dispatch Emergency Civic Alert'}</span>
            </button>
          </form>

          {/* Active Nearby Hazard Alerts */}
          <div className="lg:col-span-5 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold">Active Nearby Hazard Alerts</h2>
              <span className="px-2 py-0.5 rounded bg-danger-red/15 text-danger-red text-xs font-bold">
                {activeEmergencies.length} Live
              </span>
            </div>

            <div className="space-y-3">
              {activeEmergencies.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-danger-red/5 border border-danger-red/25 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-danger-red">
                      {item.ticketNumber}
                    </span>
                    <span className="text-[11px] font-bold">{item.slaRemainingLabel || 'Urgent'}</span>
                  </div>
                  <div className="text-sm font-bold">{item.title}</div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-danger-red shrink-0" />
                    <span>{item.address}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 text-xs">
                    <span className="font-semibold">
                      {item.assignedCrewName || 'Rapid Dispatch Pending'}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('track-progress', item.id)}
                      className="font-bold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer"
                    >
                      Track Live →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
