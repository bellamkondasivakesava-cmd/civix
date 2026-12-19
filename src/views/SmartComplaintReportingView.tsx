import React, { useState, useRef } from 'react';
import {
  Camera,
  Upload,
  MapPin,
  Sparkles,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Send,
  Crosshair,
  X,
  Mic,
  Square,
  Zap,
  ShieldAlert,
  Wrench,
  Volume2,
} from 'lucide-react';
import { CitizenShell } from '../components/CitizenShell';
import { LiveCivicGoogleMap } from '../components/LiveCivicGoogleMap';
import { useApp } from '../context/AppContext';
import { postJson, getJson } from '../utils/api';
import { optimizeImageDataUrl, optimizeImageFile } from '../utils/imageOptimizer';
import {
  translateCategory,
  translateDepartment,
  translatePriority,
} from '../i18n/translations';
import type { ComplaintPriority } from '../types';

interface TriageResult {
  sceneType: 'Civic Hazard' | 'Normal Clean Infrastructure' | 'Unrelated Non-Civic Image';
  category: string;
  priority: ComplaintPriority | 'None';
  department: string;
  suggestedTitle: string;
  confidence: number;
  summary: string;
  nativeSummary?: string;
  hazardDetected: boolean;
  severityScore: number;
  detectedObjects: string[];
  safetyRisk: string;
  recommendedAction: string;
  workingPeriodHours: number;
  analysisMs?: number;
}

interface SampleTestPhoto {
  id: string;
  label: string;
  badge: 'Hazard' | 'Normal';
  url: string;
}

const SAMPLE_TEST_PHOTOS: SampleTestPhoto[] = [
  {
    id: 'pothole',
    label: 'Deep Pothole',
    badge: 'Hazard',
    url: '/assets/images/before_pothole.jpg',
  },
  {
    id: 'manhole',
    label: 'Open Manhole',
    badge: 'Hazard',
    url: '/assets/images/sample_open_manhole.jpg',
  },
  {
    id: 'drainage',
    label: 'Drainage Flood',
    badge: 'Hazard',
    url: '/assets/images/sample_drainage_flood.jpg',
  },
  {
    id: 'clean-road',
    label: 'Normal Clean Road',
    badge: 'Normal',
    url: '/assets/images/after_pothole.jpg',
  },
  {
    id: 'normal-street',
    label: 'Normal City Street',
    badge: 'Normal',
    url: '/assets/images/hero_smart_city.jpg',
  },
  {
    id: 'normal-portrait',
    label: 'Portrait (Non-Civic)',
    badge: 'Normal',
    url: '/assets/images/citizen_avatar.jpg',
  },
];

export const SmartComplaintReportingView: React.FC = () => {
  const { submitComplaint, navigate, showToast, userProfile, language, t, speakText } = useApp();

  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoMime, setPhotoMime] = useState<string>('image/jpeg');
  const [autoScanEnabled, setAutoScanEnabled] = useState<boolean>(true);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const voiceRecRef = useRef<any>(null);
  const [dictating, setDictating] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Road & Pothole');
  const [priority, setPriority] = useState<ComplaintPriority>('High');
  const [department, setDepartment] = useState('Roads & Bridges');
  const [ward, setWard] = useState(userProfile.ward || 'Ward 14');
  const [workingPeriodHours, setWorkingPeriodHours] = useState<number>(24);
  const [address, setAddress] = useState('MG Road Junction, Near Metro Pillar 42, Ward 14');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 17.385, lng: 78.4867 });

  const [analyzing, setAnalyzing] = useState(false);
  const [triageResult, setTriageResult] = useState<TriageResult | null>(null);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleInlineDictation = () => {
    if (dictating) {
      try {
        voiceRecRef.current?.stop();
      } catch {
        // ignore
      }
      setDictating(false);
      return;
    }

    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      showToast(
        'Opening Multilingual Voice Report for full Telugu / Hindi / English audio transcription.',
        'info',
      );
      navigate('voice-assistant');
      return;
    }

    try {
      const rec = new SpeechRecognitionCtor();
      rec.lang = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = true;
      rec.continuous = true;
      const baseDesc = description.trim();
      rec.onresult = (event: any) => {
        const spoken = Array.from(event.results)
          .map((res: any) => res[0]?.transcript || '')
          .join(' ')
          .trim();
        if (spoken) {
          setDescription(baseDesc ? `${baseDesc} ${spoken}` : spoken);
          if (!title.trim()) {
            setTitle(spoken.slice(0, 72));
          }
        }
      };
      rec.onerror = () => {
        setDictating(false);
        showToast('Voice dictation paused. Use Multilingual Voice Report for audio recording.', 'info');
      };
      rec.onend = () => setDictating(false);
      voiceRecRef.current = rec;
      rec.start();
      setDictating(true);
    } catch {
      setDictating(false);
      navigate('voice-assistant');
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      showToast('Camera permission denied or unavailable. Please upload a photo instead.', 'warning');
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    let finalDataUrl = '';
    let finalBase64 = '';
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const rawUrl = canvas.toDataURL('image/jpeg', 0.9);
      try {
        const optimized = await optimizeImageDataUrl(rawUrl, 1024, 0.82);
        finalDataUrl = optimized.dataUrl;
        finalBase64 = optimized.base64;
      } catch {
        finalDataUrl = rawUrl;
        finalBase64 = rawUrl.includes(',') ? rawUrl.split(',')[1] : '';
      }
      setPhotoPreview(finalDataUrl);
      setPhotoMime('image/jpeg');
    }
    stopCamera();
    setTriageResult(null);
    setTriageError(null);
    setTitle('');
    setDescription('');
    showToast('Photo captured & optimized for rapid AI scan.', 'success');
    if (autoScanEnabled && finalBase64) {
      void runGeminiTriage({ imageBase64: finalBase64, mimeType: 'image/jpeg', freshPhoto: true });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimized = await optimizeImageFile(file, 1024, 0.82);
      setPhotoMime(optimized.mimeType);
      setPhotoPreview(optimized.dataUrl);
      setTriageResult(null);
      setTriageError(null);
      setTitle('');
      setDescription('');
      if (autoScanEnabled && optimized.base64) {
        void runGeminiTriage({ imageBase64: optimized.base64, mimeType: optimized.mimeType, freshPhoto: true });
      }
    } catch {
      showToast('Could not read selected image file. Please try another JPG/PNG.', 'warning');
    }
  };

  const loadSamplePhoto = async (sample: SampleTestPhoto) => {
    setTriageResult(null);
    setTriageError(null);
    setTitle('');
    setDescription('');
    try {
      const optimized = await optimizeImageDataUrl(sample.url, 1024, 0.82);
      setPhotoMime(optimized.mimeType);
      setPhotoPreview(optimized.dataUrl);
      if (autoScanEnabled && optimized.base64) {
        void runGeminiTriage({ imageBase64: optimized.base64, mimeType: optimized.mimeType, freshPhoto: true });
      }
    } catch {
      setPhotoPreview(sample.url);
      if (autoScanEnabled) {
        void runGeminiTriage({ imageDataUrl: sample.url, freshPhoto: true });
      }
    }
  };

  const [resolvingAddress, setResolvingAddress] = useState(false);

  const applyPinnedCoords = async (lat: number, lng: number, accuracy?: number) => {
    setCoords({ lat, lng });
    setResolvingAddress(true);
    try {
      const geo = await getJson<{ formattedAddress?: string; source?: string }>(
        `/api/maps/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
      );
      if (geo.formattedAddress) {
        setAddress(geo.formattedAddress);
      } else {
        setAddress(`GPS ${lat.toFixed(5)}°, ${lng.toFixed(5)}° (${ward})`);
      }
      showToast(
        accuracy
          ? `Live GPS locked (±${accuracy}m) & street address updated.`
          : 'Map pin updated & address resolved.',
        'success',
      );
    } catch {
      setAddress(`GPS ${lat.toFixed(5)}°, ${lng.toFixed(5)}° (${ward})`);
      showToast('GPS coordinates locked.', 'success');
    } finally {
      setResolvingAddress(false);
    }
  };

  const lockGpsLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported; click directly on the map to place a pin.', 'info');
      return;
    }
    setResolvingAddress(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        void applyPinnedCoords(lat, lng, Math.round(pos.coords.accuracy));
      },
      () => {
        setResolvingAddress(false);
        showToast('Location permission unavailable; click anywhere on the Google Map to drop a pin.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 5000 },
    );
  };

  const runGeminiTriage = async (overrideImage?: {
    imageBase64?: string;
    imageDataUrl?: string;
    mimeType?: string;
    freshPhoto?: boolean;
  }) => {
    const base64Data =
      overrideImage?.imageBase64 ?? (photoPreview.includes(',') ? photoPreview.split(',')[1] : undefined);
    const fallbackUrl =
      overrideImage?.imageDataUrl ?? (!base64Data && photoPreview.startsWith('/') ? photoPreview : undefined);
    const activeMime = overrideImage?.mimeType ?? photoMime;

    if (!base64Data && !fallbackUrl && !description.trim() && !title.trim()) {
      showToast('Upload a hazard photo or describe the civic issue first.', 'warning');
      return;
    }
    setAnalyzing(true);
    setTriageError(null);

    try {
      const data = await postJson<Record<string, any>>('/api/ai/triage', {
        title: overrideImage?.freshPhoto ? undefined : title.trim() || undefined,
        description: overrideImage?.freshPhoto ? undefined : description.trim() || undefined,
        address,
        ward,
        language,
        imageBase64: base64Data,
        imageDataUrl: fallbackUrl,
        mimeType: activeMime,
      });

      const isHazard = data.hazardDetected !== false && data.sceneType !== 'Normal Clean Infrastructure' && data.sceneType !== 'Unrelated Non-Civic Image';

      const validPriority = (['Emergency', 'High', 'Medium', 'Low'].includes(data.priority)
        ? data.priority
        : isHazard
          ? 'High'
          : 'None') as ComplaintPriority | 'None';

      const slaHours = isHazard
        ? typeof data.workingPeriodHours === 'number' && data.workingPeriodHours > 0
          ? data.workingPeriodHours
          : validPriority === 'Emergency'
            ? 4
            : validPriority === 'High'
              ? 24
              : validPriority === 'Medium'
                ? 48
                : 120
        : 0;

      const sceneType: TriageResult['sceneType'] =
        data.sceneType === 'Normal Clean Infrastructure' ||
        data.sceneType === 'Unrelated Non-Civic Image' ||
        data.sceneType === 'Civic Hazard'
          ? data.sceneType
          : isHazard
            ? 'Civic Hazard'
            : 'Normal Clean Infrastructure';

      const result: TriageResult = {
        sceneType,
        category: isHazard ? data.category || 'Road & Pothole' : 'No Hazard / Normal',
        priority: validPriority,
        department: isHazard ? data.department || 'Roads & Bridges' : 'No Dispatch Needed',
        suggestedTitle: data.suggestedTitle || (isHazard ? 'Civic Infrastructure Issue' : 'Normal Condition — No Hazard'),
        confidence: typeof data.confidence === 'number' ? data.confidence : 92,
        summary: data.summary || (isHazard ? 'AI classified hazard severity and matched municipal department.' : 'Normal condition verified — no civic hazard detected.'),
        nativeSummary: data.nativeSummary || data.summary,
        hazardDetected: isHazard,
        severityScore: isHazard ? (typeof data.severityScore === 'number' ? data.severityScore : 7) : 0,
        detectedObjects: Array.isArray(data.detectedObjects) ? data.detectedObjects : [],
        safetyRisk: data.safetyRisk || '',
        recommendedAction: data.recommendedAction || '',
        workingPeriodHours: slaHours,
        analysisMs: typeof data.analysisMs === 'number' ? data.analysisMs : undefined,
      };
      setTriageResult(result);

      const speedText = result.analysisMs ? ` in ${(result.analysisMs / 1000).toFixed(1)}s` : '';
      if (result.hazardDetected) {
        setCategory(result.category);
        if (result.priority !== 'None') setPriority(result.priority);
        if (result.department !== 'No Dispatch Needed') setDepartment(result.department);
        setWorkingPeriodHours(result.workingPeriodHours);
        if (!title.trim() || overrideImage) setTitle(result.suggestedTitle);
        if (!description.trim() || overrideImage) setDescription(result.summary);
        showToast(
          `AI detected ${result.category} (${result.confidence}% match${speedText}).`,
          'success',
        );
      } else {
        showToast(
          `${result.sceneType} verified (${result.confidence}% confidence${speedText}) — no hazard detected.`,
          'info',
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI triage service.';
      setTriageError(msg);
      showToast(msg, 'danger');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (triageResult && !triageResult.hazardDetected && !title.trim() && !description.trim()) {
      showToast(
        'AI verified this photo as Normal with no civic hazard. Upload a hazard photo or describe the issue manually.',
        'warning',
      );
      return;
    }
    if (!title.trim() || !description.trim()) {
      showToast('Please enter a short issue title and description.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const created = await submitComplaint({
        title,
        description,
        category,
        priority,
        ward,
        address,
        lat: coords.lat,
        lng: coords.lng,
        department,
        beforePhotoUrl: photoPreview || undefined,
        aiConfidence: triageResult?.confidence || 93,
        isEmergency: priority === 'Emergency',
        workingPeriodHours: priority === 'Emergency' ? 4 : workingPeriodHours,
      });
      navigate('track-progress', created.id);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CitizenShell
      pageTitle={t.reportPageTitle}
      pageSubtitle={t.reportPageSubtitle}
      headerRight={
        <button
          type="button"
          onClick={() => navigate('voice-assistant')}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-electric-purple/10 text-electric-purple dark:text-purple-300 text-xs font-bold hover:bg-electric-purple/20 cursor-pointer"
        >
          <Mic className="w-3.5 h-3.5" />
          <span>{t.voiceReport}</span>
        </button>
      }
    >
      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-6">
        {/* Left: Photo & GPS Evidence */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-bold">{t.reportStep1}</h2>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-royal-blue dark:text-blue-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoScanEnabled}
                  onChange={(e) => setAutoScanEnabled(e.target.checked)}
                  className="rounded accent-royal-blue"
                />
                <Zap className="w-3 h-3" />
                <span>Instant Auto-Scan</span>
              </label>
            </div>

            {cameraActive ? (
              <div className="relative rounded-2xl overflow-hidden bg-black">
                <video ref={videoRef} autoPlay playsInline className="w-full h-64 object-cover" />
                <div className="absolute bottom-3 inset-x-3 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void capturePhoto()}
                    className="px-4 py-2 rounded-xl bg-royal-blue text-white text-xs font-bold cursor-pointer"
                  >
                    Capture & Scan
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-2 rounded-xl bg-slate-900/80 text-white text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : photoPreview ? (
              <div className="relative rounded-2xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
                <img
                  src={photoPreview}
                  alt="Uploaded photo preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-64 object-cover"
                />
                {triageResult && !analyzing && (
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-extrabold shadow-md ${
                      triageResult.hazardDetected
                        ? 'bg-danger-red text-white'
                        : 'bg-civic-green text-white'
                    }`}
                  >
                    {triageResult.hazardDetected
                      ? `HAZARD • ${triageResult.category.toUpperCase()} (${triageResult.confidence}%)`
                      : `NORMAL IMAGE • NO HAZARD (${triageResult.confidence}%)`}
                  </span>
                )}
                {analyzing && (
                  <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex flex-col items-center justify-center text-white gap-2">
                    <Loader2 className="w-7 h-7 animate-spin text-accent-cyan" />
                    <span className="text-xs font-bold tracking-wide">Scanning photo with Gemini Vision...</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPhotoPreview('');
                    setTriageResult(null);
                  }}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-900/80 text-white hover:bg-danger-red cursor-pointer"
                  aria-label="Remove photo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-8 text-center space-y-3 bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-royal-blue/10 text-royal-blue flex items-center justify-center">
                  <Camera className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-sm font-bold">{t.reportSnapTitle}</div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    Auto-optimized to fast HD for rapid Gemini Vision detection of potholes, drains, wires, and streetlights.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-blue text-white text-xs font-semibold cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{t.reportOpenCamera}</span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface text-xs font-semibold cursor-pointer hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.reportUploadImage}</span>
                    <input type="file" accept="image/*" onChange={(e) => void handleFileUpload(e)} className="hidden" />
                  </label>
                </div>
              </div>
            )}

            {/* Quick 1-Tap Test Samples (Hazard + Normal Images) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>Quick Test Samples (Tap to Auto-Scan)</span>
                <span className="font-normal normal-case">3 Hazards • 3 Normal</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {SAMPLE_TEST_PHOTOS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={analyzing}
                    onClick={() => void loadSamplePhoto(sample)}
                    className="group relative rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant hover:border-royal-blue transition-all text-left cursor-pointer disabled:opacity-60"
                  >
                    <img
                      src={sample.url}
                      alt={sample.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-16 object-cover group-hover:scale-105 transition-transform"
                    />
                    <span
                      className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                        sample.badge === 'Hazard'
                          ? 'bg-danger-red/90 text-white'
                          : 'bg-civic-green/90 text-white'
                      }`}
                    >
                      {sample.badge}
                    </span>
                    <div className="px-1.5 py-1 bg-white dark:bg-dark-surface text-[10px] font-bold truncate">
                      {sample.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={analyzing}
              onClick={() => void runGeminiTriage()}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-royal-blue to-electric-purple hover:opacity-95 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.reportAnalyzingAi}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{t.reportAnalyzeAi}</span>
                </>
              )}
            </button>

            {triageError && (
              <div className="p-3 rounded-xl bg-danger-red/10 border border-danger-red/30 text-xs text-danger-red flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{triageError}</span>
              </div>
            )}

            {triageResult && (
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  triageResult.hazardDetected
                    ? 'bg-civic-green/10 border-civic-green/30'
                    : triageResult.sceneType === 'Normal Clean Infrastructure'
                      ? 'bg-royal-blue/8 border-royal-blue/30'
                      : 'bg-amber-alert/10 border-amber-alert/35'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold flex items-center gap-1.5 ${
                      triageResult.hazardDetected
                        ? 'text-civic-green'
                        : triageResult.sceneType === 'Normal Clean Infrastructure'
                          ? 'text-royal-blue dark:text-blue-300'
                          : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {triageResult.hazardDetected
                      ? 'Civic Hazard Detected & Applied'
                      : triageResult.sceneType === 'Normal Clean Infrastructure'
                        ? 'Normal Image Verified — No Hazard'
                        : 'Normal / Non-Civic Photo Detected'}
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-dark-surface text-civic-green">
                      {triageResult.confidence}% Match
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white dark:bg-dark-surface text-royal-blue dark:text-blue-300">
                      Sev {triageResult.severityScore}/10
                    </span>
                    {triageResult.analysisMs !== undefined && (
                      <span className="px-2 py-0.5 rounded bg-white dark:bg-dark-surface text-electric-purple dark:text-purple-300">
                        {(triageResult.analysisMs / 1000).toFixed(1)}s
                      </span>
                    )}
                  </div>
                </div>

                {triageResult.nativeSummary && (
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed font-medium">
                      {language === 'en' ? triageResult.summary : triageResult.nativeSummary}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          language === 'en' ? triageResult.summary : triageResult.nativeSummary || triageResult.summary,
                          language,
                        )
                      }
                      className="p-1.5 rounded-lg bg-white dark:bg-dark-surface text-royal-blue shrink-0 hover:bg-royal-blue hover:text-white transition-colors cursor-pointer"
                      aria-label="Read AI detection summary aloud"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {triageResult.detectedObjects.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {triageResult.hazardDetected ? 'Detected Visual Cues' : 'Verified Normal Scene Elements'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {triageResult.detectedObjects.map((cue, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-semibold"
                        >
                          {cue}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {(triageResult.safetyRisk || triageResult.recommendedAction) && (
                  <div className="space-y-1.5 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant text-[11px]">
                    {triageResult.safetyRisk && (
                      <div className="flex items-start gap-1.5 text-light-on-surface dark:text-dark-on-surface">
                        <ShieldAlert
                          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                            triageResult.hazardDetected ? 'text-amber-600' : 'text-civic-green'
                          }`}
                        />
                        <span>
                          <strong>Status:</strong> {triageResult.safetyRisk}
                        </span>
                      </div>
                    )}
                    {triageResult.recommendedAction && (
                      <div className="flex items-start gap-1.5 text-light-on-surface dark:text-dark-on-surface">
                        <Wrench className="w-3.5 h-3.5 text-royal-blue shrink-0 mt-0.5" />
                        <span>
                          <strong>Action:</strong> {triageResult.recommendedAction}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 text-[11px] font-semibold pt-1">
                  {triageResult.hazardDetected ? (
                    <>
                      <span className="px-2 py-0.5 rounded bg-white dark:bg-dark-surface">
                        {translateCategory(triageResult.category, language)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white dark:bg-dark-surface">
                        {translateDepartment(triageResult.department, language)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white dark:bg-dark-surface">
                        {triageResult.priority !== 'None'
                          ? translatePriority(triageResult.priority, language)
                          : 'Normal'}{' '}
                        • {triageResult.workingPeriodHours}h SLA
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="px-2 py-0.5 rounded bg-white dark:bg-dark-surface text-civic-green">
                        No Hazard / Normal
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white dark:bg-dark-surface">
                        No Dispatch Needed
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Real Google Map & GPS Location Lock Card */}
          <div className="bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-royal-blue" />
                {t.reportStep2}
              </h2>
              <button
                type="button"
                onClick={lockGpsLocation}
                disabled={resolvingAddress}
                className="inline-flex items-center gap-1 text-xs font-semibold text-royal-blue dark:text-dark-primary hover:underline cursor-pointer disabled:opacity-60"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>{resolvingAddress ? t.reportLocatingGps : t.reportDetectGps}</span>
              </button>
            </div>

            <LiveCivicGoogleMap
              heightClass="h-64"
              compact
              pickerCoords={coords}
              initialCenter={coords}
              initialZoom={15}
              onPickLocation={(loc) => void applyPinnedCoords(loc.lat, loc.lng, loc.accuracy)}
            />

            <div className="font-mono text-xs px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
              <span>
                Lat {coords.lat.toFixed(5)}°, Lng {coords.lng.toFixed(5)}°
              </span>
              <span className="text-[10px] font-sans font-semibold text-civic-green">
                Click map or tap My GPS
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">{t.reportWardLabel}</label>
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
              <div>
                <label className="block text-xs font-semibold mb-1">{t.reportDeptLabel}</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                >
                  {['Roads & Bridges', 'Water & Drainage', 'Electrical & Streetlights', 'Sanitation & Parks'].map(
                    (d) => (
                      <option key={d} value={d}>
                        {translateDepartment(d, language)}
                      </option>
                    ),
                  )}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.reportAddressLabel}</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
              />
            </div>
          </div>
        </div>

        {/* Right: Structured Complaint Details */}
        <div className="lg:col-span-7 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-5 h-fit">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold">{t.reportStep3}</h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.reportStep3Sub}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleInlineDictation}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                dictating
                  ? 'bg-danger-red text-white border-danger-red'
                  : 'bg-electric-purple/10 text-electric-purple dark:text-purple-300 border-electric-purple/30 hover:bg-electric-purple/20'
              }`}
            >
              {dictating ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>
                {dictating
                  ? t.reportVoiceStop
                  : `${t.reportVoiceDictate} (${language === 'te' ? 'తెలుగు' : language === 'hi' ? 'हिंदी' : 'EN'})`}
              </span>
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">{t.reportCategoryLabel}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
              >
                {[
                  'Road & Pothole',
                  'Drainage & Water',
                  'Streetlight Failure',
                  'Electrical Hazard',
                  'Waste & Sanitation',
                  'Open Manhole',
                ].map((cat) => (
                  <option key={cat} value={cat}>
                    {translateCategory(cat, language)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">{t.reportUrgencyLabel}</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['Low', 'Medium', 'High', 'Emergency'] as ComplaintPriority[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-bold border transition-colors cursor-pointer truncate ${
                      priority === level
                        ? level === 'Emergency'
                          ? 'bg-danger-red text-white border-danger-red'
                          : 'bg-royal-blue text-white border-royal-blue'
                        : 'border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                  >
                    {translatePriority(level, language)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">{t.reportHeadlineLabel}</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.reportHeadlinePlaceholder}
              className="w-full px-4 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm focus:outline-none focus:ring-2 focus:ring-royal-blue"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">{t.reportDescLabel}</label>
            <textarea
              required
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.reportDescPlaceholder}
              className="w-full px-4 py-3 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm focus:outline-none focus:ring-2 focus:ring-royal-blue"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">{t.reportWorkingPeriodLabel}</label>
              <select
                value={priority === 'Emergency' ? 4 : workingPeriodHours}
                disabled={priority === 'Emergency'}
                onChange={(e) => setWorkingPeriodHours(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm disabled:opacity-60"
              >
                <option value={4}>4 Hours (Emergency Rapid Window)</option>
                <option value={12}>12 Hours (Same-Day Priority)</option>
                <option value={24}>24 Hours (1 Working Day)</option>
                <option value={48}>48 Hours (2 Working Days)</option>
                <option value={72}>72 Hours (3 Working Days)</option>
                <option value={120}>5 Days (Major Infrastructure)</option>
              </select>
            </div>

            <div
              className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                priority === 'Emergency'
                  ? 'bg-danger-red/10 border-danger-red/35 text-danger-red font-semibold'
                  : 'bg-civic-green/10 border-civic-green/30 text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {priority === 'Emergency' ? (
                <>
                  <strong>Emergency Direct Bypass:</strong> No middle person required — goes straight to{' '}
                  <strong>{translateDepartment(department, language)}</strong> and updates the live map immediately.
                </>
              ) : (
                <>
                  <strong>Verified Area Routing:</strong> Sent first to{' '}
                  <strong>{ward} Local Leader</strong> for verification; upon approval it routes directly to{' '}
                  <strong>{translateDepartment(department, language)}</strong>.
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('citizen-dashboard')}
              className="px-5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-royal-blue hover:bg-blue-700 text-white text-sm font-bold shadow-md cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? t.reportSubmittingBtn : t.reportSubmitBtn}</span>
            </button>
          </div>
        </div>
      </form>
    </CitizenShell>
  );
};
