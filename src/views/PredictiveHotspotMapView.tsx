import React, { useState } from 'react';
import {
  Search,
  ArrowLeft,
  Sparkles,
  Sun,
  Moon,
  Flame,
  RefreshCw,
  Clock,
  Navigation,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HOTSPOT_PREDICTIONS } from '../data/seedData';
import { LiveCivicGoogleMap, type GpsPosition } from '../components/LiveCivicGoogleMap';
import { OfflineSyncIndicator } from '../components/OfflineSyncIndicator';

export const PredictiveHotspotMapView: React.FC = () => {
  const { complaints, mapLastUpdatedAt, navigate, theme, toggleTheme, showToast } = useApp();
  const [liveGpsPos, setLiveGpsPos] = useState<GpsPosition | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [mapMode, setMapMode] = useState<'live-tickets' | 'predictions'>('live-tickets');
  const [selectedTicketId, setSelectedTicketId] = useState<string>(complaints[0]?.id || 'CF-2026-00125');
  const [selectedHotspotId, setSelectedHotspotId] = useState<string>(HOTSPOT_PREDICTIONS[0].id);

  const categories = ['All', 'Road & Pothole', 'Drainage & Water', 'Electrical Hazard', 'Streetlight Failure', 'Open Manhole'];

  const filteredTickets = complaints.filter((c) => {
    const matchesCat = categoryFilter === 'All' || c.category === categoryFilter;
    const matchesQuery =
      !searchQuery.trim() ||
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.ward.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const filteredHotspots = HOTSPOT_PREDICTIONS.filter((hs) => {
    const matchesCat = categoryFilter === 'All' || hs.category === categoryFilter;
    const matchesQuery =
      !searchQuery.trim() ||
      hs.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hs.ward.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const activeTicket =
    filteredTickets.find((c) => c.id === selectedTicketId) || filteredTickets[0] || complaints[0];

  const activeHotspot =
    filteredHotspots.find((h) => h.id === selectedHotspotId) || filteredHotspots[0] || HOTSPOT_PREDICTIONS[0];

  return (
    <div className="min-h-screen bg-slate-canvas dark:bg-dark-navy text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant px-4 sm:px-8 py-3.5">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('municipal-dashboard')}
              className="p-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high cursor-pointer"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="font-heading text-lg font-extrabold flex items-center gap-2">
                <Flame className="w-5 h-5 text-electric-purple" />
                <span>Live Civic Issue & Predictive Hotspot Map</span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-civic-green/15 text-civic-green text-[10px] font-mono font-bold">
                  <RefreshCw className="w-3 h-3" />
                  SYNCED {mapLastUpdatedAt}
                </span>
              </h1>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Real-time map updates for every reported problem, leader approval, emergency direct bypass, and AI hotspot
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex p-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setMapMode('live-tickets')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  mapMode === 'live-tickets' ? 'bg-royal-blue text-white' : ''
                }`}
              >
                Live Tickets ({complaints.length})
              </button>
              <button
                type="button"
                onClick={() => setMapMode('predictions')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  mapMode === 'predictions' ? 'bg-electric-purple text-white' : ''
                }`}
              >
                AI Hotspots ({HOTSPOT_PREDICTIONS.length})
              </button>
            </div>
            {liveGpsPos && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-civic-green/15 text-civic-green font-mono text-[11px] font-bold">
                <Navigation className="w-3.5 h-3.5" />
                {liveGpsPos.lat.toFixed(4)}°, {liveGpsPos.lng.toFixed(4)}°
              </span>
            )}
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

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-6 space-y-5">
        {/* Search & Category Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-light-on-surface-variant" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticket ID, ward, corridor..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-royal-blue text-white'
                    : 'bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Real Google Map Canvas + Dynamic Sidebar */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            {/* Live Legend Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-semibold">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-danger-red" />Emergency Bypass</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-alert" />Pending Leader</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-royal-blue" />In Department</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-electric-purple" />Verification Ready</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-civic-green" />Resolved</span>
              </div>
              <span className="text-[10px] font-mono text-light-on-surface-variant">
                Use My GPS / Live GPS buttons on map
              </span>
            </div>

            <LiveCivicGoogleMap
              heightClass="h-[500px]"
              complaints={mapMode === 'live-tickets' ? filteredTickets : []}
              hotspots={mapMode === 'predictions' ? filteredHotspots : []}
              selectedComplaintId={activeTicket?.id}
              selectedHotspotId={activeHotspot?.id}
              onSelectComplaint={(c) => setSelectedTicketId(c.id)}
              onSelectHotspot={(h) => setSelectedHotspotId(h.id)}
              initialZoom={14}
              onGpsUpdate={(pos) => {
                setLiveGpsPos(pos);
                showToast(`Live GPS locked: ${pos.lat.toFixed(5)}°, ${pos.lng.toFixed(5)}°`, 'success');
              }}
            />

            {/* Selected Pin Details Card */}
            {mapMode === 'live-tickets' && activeTicket ? (
              <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-royal-blue dark:text-dark-primary">
                      {activeTicket.ticketNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-[10px] font-bold">
                      {activeTicket.status}
                    </span>
                    {activeTicket.bypassedLeader && (
                      <span className="px-2 py-0.5 rounded bg-danger-red text-white text-[10px] font-bold">
                        EMERGENCY DIRECT BYPASS
                      </span>
                    )}
                  </div>
                  <div className="font-heading text-base font-extrabold truncate">{activeTicket.title}</div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap items-center gap-2">
                    <span>{activeTicket.ward} → <strong>{activeTicket.department}</strong></span>
                    <span className="font-mono">({activeTicket.lat.toFixed(4)}°, {activeTicket.lng.toFixed(4)}°)</span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-royal-blue dark:text-dark-primary">
                      <Clock className="w-3 h-3" /> {activeTicket.workingPeriodLabel}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {activeTicket.status === 'Pending Local Leader' && (
                    <button
                      type="button"
                      onClick={() => navigate('local-leader')}
                      className="px-3.5 py-2.5 rounded-xl bg-amber-alert text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Verify as Leader
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('track-progress', activeTicket.id)}
                    className="px-4 py-2.5 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Track & Audit
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        activeHotspot.tag === 'Confirmed Cluster'
                          ? 'bg-danger-red/15 text-danger-red'
                          : 'bg-electric-purple/15 text-electric-purple dark:text-purple-300'
                      }`}
                    >
                      {activeHotspot.tag}
                    </span>
                    <span className="text-xs font-bold text-royal-blue dark:text-dark-primary">
                      {activeHotspot.ward} • Risk Index {activeHotspot.riskPercent}%
                    </span>
                  </div>
                  <div className="font-heading text-base font-extrabold">{activeHotspot.title}</div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {activeHotspot.detail}
                  </p>
                </div>
                {activeHotspot.linkedComplaintId && (
                  <button
                    type="button"
                    onClick={() => navigate('track-progress', activeHotspot.linkedComplaintId)}
                    className="shrink-0 px-4 py-2.5 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Inspect {activeHotspot.linkedComplaintId}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Live Feed Sidebar */}
          <div className="lg:col-span-4 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-4 max-h-[600px] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-electric-purple" />
                {mapMode === 'live-tickets' ? 'Live Map Update Feed' : 'Predictive Hotspot Ranking'}
              </h2>
              <span className="text-[11px] font-mono text-civic-green font-bold">LIVE</span>
            </div>

            {mapMode === 'live-tickets' ? (
              <div className="space-y-2.5">
                {filteredTickets.map((c) => {
                  const selected = c.id === activeTicket?.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedTicketId(c.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-royal-blue bg-royal-blue/10 dark:bg-royal-blue/20'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-royal-blue/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-[11px] font-bold text-royal-blue dark:text-dark-primary">
                          {c.ticketNumber}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white dark:bg-dark-surface">
                          {c.status}
                        </span>
                      </div>
                      <div className="text-xs font-bold line-clamp-1">{c.title}</div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 flex items-center justify-between">
                        <span>{c.ward} • {c.department}</span>
                        <span className="font-mono font-semibold">{c.workingPeriodHours}h</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredHotspots.map((hs) => {
                  const selected = hs.id === activeHotspot.id;
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => setSelectedHotspotId(hs.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-royal-blue bg-royal-blue/10 dark:bg-royal-blue/20'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-royal-blue/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            hs.tag === 'Confirmed Cluster'
                              ? 'bg-danger-red/15 text-danger-red'
                              : 'bg-electric-purple/15 text-electric-purple dark:text-purple-300'
                          }`}
                        >
                          {hs.tag}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-royal-blue dark:text-dark-primary">
                          {hs.riskPercent}% Risk
                        </span>
                      </div>
                      <div className="text-sm font-bold">{hs.title}</div>
                      <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        {hs.ward} • {hs.category}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
