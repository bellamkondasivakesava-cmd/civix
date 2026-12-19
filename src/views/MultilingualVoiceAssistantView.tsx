import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  Sparkles,
  Languages,
  Send,
  Volume2,
  VolumeX,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Crosshair,
  MapPin,
  Trash2,
  Radio,
  AudioLines,
  Gauge,
} from 'lucide-react';
import { CitizenShell } from '../components/CitizenShell';
import { useApp } from '../context/AppContext';
import { postJson, getJson } from '../utils/api';
import {
  LANGUAGE_LIST,
  translateCategory,
  translateDepartment,
  translatePriority,
} from '../i18n/translations';
import type { ComplaintPriority, LanguageCode } from '../types';

interface VoiceDraft {
  translatedEnglish: string;
  nativeSummary: string;
  title: string;
  category: string;
  priority: ComplaintPriority;
  department: string;
  ward: string;
  address: string;
  workingPeriodHours: number;
  confidence?: number;
  safetyRisk?: string;
  analysisMs?: number;
}

interface VoiceSample {
  label: string;
  text: string;
}

const VOICE_SAMPLES: Record<LanguageCode, VoiceSample[]> = {
  te: [
    {
      label: 'రోడ్డు గుంత (MG Road)',
      text: 'ఎంజీ రోడ్డు మెట్రో పిల్లర్ 42 దగ్గర పెద్ద గుంత పడింది, రాత్రిపూట బైకులు జారిపోతున్నాయి. దయచేసి వెంటనే మరమ్మత్తు చేయండి.',
    },
    {
      label: 'వీధి దీపాలు & డ్రైనేజీ',
      text: 'వార్డు 14 స్కూల్ లేన్ లో గత మూడు రోజులుగా ఆరు వీధి దీపాలు వెలగడం లేదు మరియు రోడ్డు పక్కన డ్రైనేజీ నీరు పొంగిపోతోంది.',
    },
    {
      label: 'అత్యవసర మ్యాన్‌హోల్',
      text: 'అత్యవసరం! ట్యాంక్ బండ్ ఫీడర్ రోడ్డు జీబ్రా క్రాసింగ్ పక్కన మ్యాన్‌హోల్ మూత లేదు, పాదచారులకు చాలా ప్రమాదంగా ఉంది.',
    },
  ],
  hi: [
    {
      label: 'सड़क का गड्ढा (MG Road)',
      text: 'एमजी रोड मेट्रो पिलर 42 के पास सड़क पर बड़ा गड्ढा हो गया है, रात में बाइक फिसल रही हैं। कृपया तुरंत मरम्मत करवाएं।',
    },
    {
      label: 'स्ट्रीटलाइट और नाली',
      text: 'वार्ड 14 के स्कूल लेन में पिछले तीन दिन से छह स्ट्रीटलाइट बंद हैं और सड़क के किनारे का नाला भी भरा हुआ है।',
    },
    {
      label: 'आपातकालीन खुला मैनहोल',
      text: 'आपातकाल! टैंक बंड फीडर रोड ज़ेबरा क्रॉसिंग के पास मैनहोल का ढक्कन खुला है, पैदल चलने वालों के लिए बड़ा खतरा है।',
    },
  ],
  en: [
    {
      label: 'Deep Pothole (MG Road)',
      text: 'There is a deep pothole near Metro Pillar 42 on MG Road in Ward 14 causing two-wheelers to skid at night. Please repair it urgently.',
    },
    {
      label: 'Streetlights & Drainage',
      text: 'Six streetlights have been dark for three days on School Lane in Ward 14 and the roadside stormwater drain is overflowing.',
    },
    {
      label: 'Emergency Open Manhole',
      text: 'Emergency! There is an uncovered manhole right beside the zebra crossing on Tank Bund Feeder Road in Ward 08. It is dangerous for pedestrians.',
    },
  ],
};

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const base64 = res.includes(',') ? res.split(',')[1] : res;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Could not read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export const MultilingualVoiceAssistantView: React.FC = () => {
  const {
    userProfile,
    language,
    setLanguage,
    t,
    submitComplaint,
    navigate,
    showToast,
    speakText,
    stopSpeaking,
    audioState,
    speechRate,
    setSpeechRate,
    ttsVoice,
    setTtsVoice,
  } = useApp();

  const [captureMode, setCaptureMode] = useState<'live' | 'audio'>(() =>
    language === 'te' || language === 'hi' ? 'audio' : 'live',
  );
  const [listening, setListening] = useState(false);
  const [transcribingAudio, setTranscribingAudio] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [micLevels, setMicLevels] = useState<number[]>([18, 22, 20, 26, 20, 28, 20, 24, 18, 22, 16]);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [interimText, setInterimText] = useState('');
  const [transcript, setTranscript] = useState(VOICE_SAMPLES[language][0].text);
  const [processing, setProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [draft, setDraft] = useState<VoiceDraft | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsAddress, setGpsAddress] = useState<string>('');
  const [locatingGps, setLocatingGps] = useState(false);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const finalTranscriptRef = useRef<string>('');
  const languageRef = useRef<LanguageCode>(language);

  useEffect(() => {
    languageRef.current = language;
    if (language === 'te' || language === 'hi') {
      setCaptureMode('audio');
    }
  }, [language]);

  // Keep sample transcript aligned when user switches website language if they haven't edited custom text
  useEffect(() => {
    const isAnySample = (Object.values(VOICE_SAMPLES).flat()).some(
      (s) => s.text.trim() === transcript.trim(),
    );
    if (!transcript.trim() || isAnySample) {
      setTranscript(VOICE_SAMPLES[language][0].text);
      setDraft(null);
    }
  }, [language]);

  // Live timer while recording
  useEffect(() => {
    if (!listening) {
      setRecordingSeconds(0);
      return;
    }
    const interval = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [listening]);

  const stopMicMeter = () => {
    if (meterRafRef.current !== null) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevels([18, 22, 20, 26, 20, 28, 20, 24, 18, 22, 16]);
  };

  const startMicMeter = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);
      audioCtxRef.current = ctx;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(dataArray);
        const bars: number[] = [];
        for (let i = 0; i < 11; i++) {
          const idx = Math.min(dataArray.length - 1, i * 2 + 1);
          const pct = Math.max(14, Math.min(100, Math.round((dataArray[idx] / 215) * 100)));
          bars.push(pct);
        }
        setMicLevels(bars);
        meterRafRef.current = window.requestAnimationFrame(tick);
      };
      meterRafRef.current = window.requestAnimationFrame(tick);
    } catch {
      // ignore audio context restrictions
    }
  };

  // Cleanup active mic & audio on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      stopMicMeter();
      mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const toggleSpeak = (textToSpeak: string, langCode: LanguageCode) => {
    const clean = textToSpeak.trim();
    if (!clean) return;
    const isSameActive =
      audioState.status !== 'idle' &&
      audioState.text === clean &&
      audioState.language === langCode;
    if (isSameActive) {
      stopSpeaking();
    } else {
      speakText(clean, langCode);
    }
  };

  const handleLanguagePick = (code: LanguageCode) => {
    if (listening) {
      stopAllRecording();
    }
    stopSpeaking();
    void setLanguage(code);
    setTranscript(VOICE_SAMPLES[code][0].text);
    setInterimText('');
    setDraft(null);
    setApiError(null);
  };

  const stopAllRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    stopMicMeter();
    setListening(false);
    setInterimText('');
  };

  const startAudioRecorder = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      showToast(
        'Microphone recording is not available in this browser. Select a sample or type your report below.',
        'info',
      );
      return;
    }
    try {
      stopSpeaking();
      setApiError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      startMicMeter(stream);
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stopMicMeter();
        stream.getTracks().forEach((tr) => tr.stop());
        mediaStreamRef.current = null;
        setListening(false);

        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 400) {
          showToast('Recording was too short. Please tap the mic and speak clearly.', 'warning');
          return;
        }

        setRecordedAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });

        setTranscribingAudio(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const cleanMime = (blob.type || 'audio/webm').split(';')[0];
          const res = await postJson<{ transcript?: string }>('/api/ai/voice-transcribe', {
            audioBase64,
            mimeType: cleanMime,
            language: languageRef.current,
          });
          if (res.transcript?.trim()) {
            const cleanText = res.transcript.trim();
            setTranscript(cleanText);
            setDraft(null);
            showToast('Audio transcribed — building structured complaint draft automatically...', 'info');
            void processVoiceIntake(cleanText);
          } else {
            showToast('Could not detect speech in audio. Try speaking closer to the mic.', 'warning');
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to transcribe audio recording.';
          setApiError(msg);
          showToast(msg, 'danger');
        } finally {
          setTranscribingAudio(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
    } catch {
      stopMicMeter();
      setListening(false);
      showToast('Microphone permission denied. Allow mic access or use quick voice samples below.', 'warning');
    }
  };

  const startLiveSpeechRecognition = () => {
    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setCaptureMode('audio');
      void startAudioRecorder();
      return;
    }

    try {
      setApiError(null);
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = true;
      finalTranscriptRef.current = '';
      setTranscript('');
      setInterimText('');
      setDraft(null);

      recognition.onresult = (event: any) => {
        let finalStr = '';
        let interimStr = '';
        for (let i = 0; i < event.results.length; i++) {
          const chunk = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalStr += chunk + ' ';
          } else {
            interimStr += chunk;
          }
        }
        finalTranscriptRef.current = finalStr.trim();
        setInterimText(interimStr.trim());
        const combined = `${finalStr}${interimStr}`.trim();
        if (combined) {
          setTranscript(combined);
        }
      };

      recognition.onerror = (event: any) => {
        const errCode = event?.error || '';
        setListening(false);
        setInterimText('');
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          showToast(
            'Live browser speech blocked in this preview; switching to Record Audio (AI Transcribe) or edit text below.',
            'info',
          );
          setCaptureMode('audio');
        } else if (errCode !== 'no-speech' && errCode !== 'aborted') {
          showToast('Speech capture stopped. You can refine the transcript or try Record Audio mode.', 'warning');
        }
      };

      recognition.onend = () => {
        setListening(false);
        setInterimText('');
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setCaptureMode('audio');
      void startAudioRecorder();
    }
  };

  const toggleRecording = () => {
    if (listening) {
      stopAllRecording();
      return;
    }
    if (captureMode === 'audio') {
      void startAudioRecorder();
    } else {
      startLiveSpeechRecognition();
    }
  };

  const detectGpsForVoice = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation is unavailable on this device.', 'warning');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setGpsCoords({ lat, lng });
        try {
          const geo = await getJson<{ formattedAddress?: string }>(
            `/api/maps/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
          );
          const resolved = geo.formattedAddress || `GPS ${lat.toFixed(5)}°, ${lng.toFixed(5)}°`;
          setGpsAddress(resolved);
          if (draft) {
            setDraft({ ...draft, address: resolved });
          }
          showToast('Live GPS address attached to your voice report.', 'success');
        } catch {
          setGpsAddress(`GPS ${lat.toFixed(5)}°, ${lng.toFixed(5)}°`);
          showToast('GPS coordinates attached to your voice report.', 'success');
        } finally {
          setLocatingGps(false);
        }
      },
      () => {
        setLocatingGps(false);
        showToast('Could not access GPS location. You can still enter your landmark.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const processVoiceIntake = async (overrideTranscript?: string) => {
    const activeTranscript = (overrideTranscript ?? transcript).trim();
    if (!activeTranscript) {
      showToast('Record or enter a voice transcript first.', 'warning');
      return;
    }
    if (listening) {
      stopAllRecording();
    }
    setProcessing(true);
    setApiError(null);
    try {
      const data = await postJson<Record<string, any>>('/api/ai/voice-intake', {
        transcript: activeTranscript,
        language,
        location: gpsAddress || undefined,
        defaultWard: userProfile.ward || 'Ward 14',
      });
      const priority = (['Emergency', 'High', 'Medium', 'Low'].includes(data.priority)
        ? data.priority
        : 'High') as ComplaintPriority;
      const nextDraft: VoiceDraft = {
        translatedEnglish: data.translatedEnglish || activeTranscript,
        nativeSummary: data.nativeSummary || data.translatedEnglish || activeTranscript,
        title: data.title || 'Voice Reported Civic Issue',
        category: data.category || 'Road & Pothole',
        priority,
        department: data.department || 'Roads & Bridges',
        ward: data.ward || userProfile.ward || 'Ward 14',
        address: gpsAddress || data.address || `${userProfile.ward}, Main Junction`,
        workingPeriodHours:
          typeof data.workingPeriodHours === 'number' && data.workingPeriodHours > 0
            ? data.workingPeriodHours
            : priority === 'Emergency'
              ? 4
              : 24,
        confidence: typeof data.confidence === 'number' ? data.confidence : 95,
        safetyRisk: typeof data.safetyRisk === 'string' ? data.safetyRisk : undefined,
        analysisMs: typeof data.analysisMs === 'number' ? data.analysisMs : undefined,
      };
      setDraft(nextDraft);
      const speed = nextDraft.analysisMs ? ` in ${(nextDraft.analysisMs / 1000).toFixed(1)}s` : '';
      showToast(`Structured complaint draft ready${speed}.`, 'success');
      if (userProfile.audioReadouts && nextDraft.nativeSummary) {
        speakText(nextDraft.nativeSummary, language);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process voice transcript.';
      setApiError(msg);
      showToast(msg, 'danger');
    } finally {
      setProcessing(false);
    }
  };

  const confirmAndSubmit = async () => {
    if (!draft) return;
    setSubmitting(true);
    try {
      const created = await submitComplaint({
        title: draft.title,
        description: draft.translatedEnglish,
        category: draft.category,
        priority: draft.priority,
        ward: draft.ward,
        address: draft.address,
        lat: gpsCoords?.lat,
        lng: gpsCoords?.lng,
        department: draft.department,
        aiConfidence: 95,
        isEmergency: draft.priority === 'Emergency',
        workingPeriodHours: draft.workingPeriodHours,
      });
      navigate('track-progress', created.id);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CitizenShell
      pageTitle={t.voicePageTitle}
      pageSubtitle={t.voicePageSubtitle}
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Voice Capture Stage */}
        <div className="lg:col-span-6 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 space-y-5">
          {/* 3-Language Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Languages className="w-4 h-4 text-electric-purple" />
                <span>{t.voiceSpokenLang}</span>
              </div>
              <span className="text-[11px] font-mono font-bold text-royal-blue dark:text-dark-primary">
                {language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-IN'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGE_LIST.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleLanguagePick(lang.code)}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                    language === lang.code
                      ? 'bg-electric-purple text-white border-electric-purple shadow-sm'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-electric-purple'
                  }`}
                >
                  <div>{lang.nativeLabel}</div>
                  <div
                    className={`text-[10px] font-medium ${
                      language === lang.code
                        ? 'text-purple-100'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {lang.englishName}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Capture Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              onClick={() => {
                if (listening) stopAllRecording();
                setCaptureMode('live');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                captureMode === 'live'
                  ? 'bg-white dark:bg-dark-surface text-royal-blue dark:text-blue-300 shadow-xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{t.voiceModeLive}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (listening) stopAllRecording();
                setCaptureMode('audio');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                captureMode === 'audio'
                  ? 'bg-white dark:bg-dark-surface text-electric-purple dark:text-purple-300 shadow-xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <AudioLines className="w-3.5 h-3.5" />
              <span>{t.voiceModeAudio}</span>
            </button>
          </div>

          {/* Microphone Stage */}
          <div className="flex flex-col items-center justify-center py-6 px-4 rounded-2xl bg-gradient-to-br from-royal-blue/5 via-electric-purple/5 to-accent-cyan/10 border border-light-outline-variant dark:border-dark-outline-variant text-center">
            <button
              type="button"
              disabled={transcribingAudio}
              onClick={toggleRecording}
              className={`w-24 h-24 rounded-full flex items-center justify-center text-white shadow-xl transition-all cursor-pointer disabled:opacity-60 ${
                listening
                  ? 'bg-danger-red ring-8 ring-danger-red/25 scale-105'
                  : 'bg-gradient-to-br from-royal-blue to-electric-purple hover:scale-105 ring-8 ring-royal-blue/15'
              }`}
              aria-label={listening ? 'Stop voice recording' : 'Start voice recording'}
            >
              {transcribingAudio ? (
                <Loader2 className="w-8 h-8 animate-spin" />
              ) : listening ? (
                <Square className="w-8 h-8" />
              ) : (
                <Mic className="w-9 h-9" />
              )}
            </button>

            <div className="mt-4 text-sm font-bold flex items-center gap-2">
              {transcribingAudio ? (
                <span>{t.voiceTranscribing}</span>
              ) : listening ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-danger-red animate-pulse" />
                  <span>
                    {captureMode === 'audio' ? t.voiceRecordingAudio : t.voiceListening}
                  </span>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-danger-red/15 text-danger-red">
                    {formatTimer(recordingSeconds)}
                  </span>
                </>
              ) : (
                <span>{t.voiceTapToSpeak}</span>
              )}
            </div>

            {listening && (
              <div className="flex items-end justify-center gap-1.5 h-8 mt-3" aria-hidden="true">
                {micLevels.map((h, i) => (
                  <span
                    key={i}
                    className="w-1.5 rounded-full bg-gradient-to-t from-royal-blue to-electric-purple transition-all duration-75"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            )}

            {interimText && (
              <div className="mt-3 text-xs italic text-electric-purple dark:text-purple-300 max-w-md">
                “{interimText}”
              </div>
            )}

            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 max-w-md">
              {t.voiceMicHint}
            </p>
          </div>

          {/* Recorded Voice Clip Playback Preview */}
          {recordedAudioUrl && (
            <div className="rounded-xl border border-electric-purple/30 bg-electric-purple/5 px-3.5 py-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-electric-purple dark:text-purple-300">
                <span className="inline-flex items-center gap-1.5">
                  <AudioLines className="w-3.5 h-3.5" />
                  {language === 'te'
                    ? 'మీ రికార్డు చేసిన వాయిస్'
                    : language === 'hi'
                      ? 'आपकी रिकॉर्ड की गई आवाज़'
                      : 'Your Recorded Voice Clip'}
                </span>
                <button
                  type="button"
                  onClick={() => setRecordedAudioUrl(null)}
                  className="text-[10px] hover:underline cursor-pointer"
                >
                  {t.voiceClear}
                </button>
              </div>
              <audio controls src={recordedAudioUrl} className="w-full h-8" />
            </div>
          )}

          {/* Neural Audio Readout Voice & Speed Controls */}
          <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-electric-purple" />
              <span className="font-bold">
                {language === 'te' ? 'వాయిస్' : language === 'hi' ? 'आवाज़' : 'Voice'}:
              </span>
              {(['Kore', 'Puck'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setTtsVoice(v)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    ttsVoice === v
                      ? 'bg-electric-purple text-white'
                      : 'bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {v === 'Kore'
                    ? language === 'te'
                      ? 'మహిళ (Kore)'
                      : language === 'hi'
                        ? 'महिला (Kore)'
                        : 'Female (Kore)'
                    : language === 'te'
                      ? 'పురుషుడు (Puck)'
                      : language === 'hi'
                        ? 'पुरुष (Puck)'
                        : 'Male (Puck)'}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-royal-blue" />
              {[0.85, 1, 1.15].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setSpeechRate(rate)}
                  className={`px-2 py-0.5 rounded-lg font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                    Math.abs(speechRate - rate) < 0.01
                      ? 'bg-royal-blue text-white'
                      : 'bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          {/* 3 Quick Samples for Active Language (with 1-tap Audio Listen) */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.voiceQuickSamples} ({language === 'te' ? 'తెలుగు' : language === 'hi' ? 'हिंदी' : 'English'})
            </div>
            <div className="flex flex-wrap gap-2">
              {VOICE_SAMPLES[language].map((sample) => {
                const isSampleLoading =
                  audioState.status === 'loading' &&
                  audioState.text === sample.text.trim() &&
                  audioState.language === language;
                const isSamplePlaying =
                  audioState.status === 'playing' &&
                  audioState.text === sample.text.trim() &&
                  audioState.language === language;
                return (
                  <div
                    key={sample.label}
                    className={`inline-flex items-center rounded-xl border transition-colors overflow-hidden ${
                      transcript.trim() === sample.text.trim()
                        ? 'border-royal-blue bg-royal-blue/10 text-royal-blue dark:text-blue-300'
                        : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-royal-blue/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setTranscript(sample.text);
                        setDraft(null);
                        setApiError(null);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      {sample.label}
                    </button>
                    <button
                      type="button"
                      title={isSamplePlaying ? 'Stop audio' : 'Listen in native audio'}
                      onClick={() => {
                        setTranscript(sample.text);
                        toggleSpeak(sample.text, language);
                      }}
                      className="px-2 py-1.5 border-l border-light-outline-variant/60 dark:border-dark-outline-variant hover:bg-royal-blue/15 cursor-pointer"
                    >
                      {isSampleLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isSamplePlaying ? (
                        <VolumeX className="w-3.5 h-3.5 text-danger-red" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Editable Transcript */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.voiceTranscriptLabel}
              </label>
              <div className="flex items-center gap-3">
                {(() => {
                  const isLoadingReadout =
                    audioState.status === 'loading' &&
                    audioState.text === transcript.trim() &&
                    audioState.language === language;
                  const isPlayingReadout =
                    audioState.status === 'playing' &&
                    audioState.text === transcript.trim() &&
                    audioState.language === language;
                  return (
                    <button
                      type="button"
                      onClick={() => toggleSpeak(transcript, language)}
                      disabled={!transcript.trim()}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 ${
                        isPlayingReadout
                          ? 'bg-danger-red text-white'
                          : isLoadingReadout
                            ? 'bg-electric-purple/15 text-electric-purple dark:text-purple-300'
                            : 'bg-royal-blue/10 text-royal-blue dark:text-dark-primary hover:bg-royal-blue/20'
                      }`}
                    >
                      {isLoadingReadout ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>
                            {language === 'te'
                              ? 'ఆడియో సిద్ధమవుతోంది...'
                              : language === 'hi'
                                ? 'ऑडियो तैयार हो रहा है...'
                                : 'Generating Audio...'}
                          </span>
                        </>
                      ) : isPlayingReadout ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          <span>
                            {language === 'te'
                              ? 'ఆడియో ఆపండి'
                              : language === 'hi'
                                ? 'ऑडियो रोकें'
                                : 'Stop Audio'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{t.voicePlayReadout}</span>
                        </>
                      )}
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setTranscript('');
                    setDraft(null);
                  }}
                  disabled={!transcript.trim()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-light-on-surface-variant hover:text-danger-red cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.voiceClear}</span>
                </button>
              </div>
            </div>
            <textarea
              rows={4}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={t.voiceTranscriptPlaceholder}
              className="w-full px-4 py-3 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-electric-purple"
            />
          </div>

          {/* Optional Real GPS Attachment */}
          <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-royal-blue shrink-0" />
                <span>{t.voiceGpsTitle}</span>
              </div>
              {gpsAddress && (
                <div className="text-xs text-civic-green font-semibold truncate mt-0.5">
                  {gpsAddress}
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={locatingGps}
              onClick={detectGpsForVoice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-xs font-bold text-royal-blue dark:text-dark-primary hover:border-royal-blue cursor-pointer disabled:opacity-60"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{locatingGps ? t.voiceLocatingGps : t.voiceDetectGps}</span>
            </button>
          </div>

          <button
            type="button"
            disabled={processing || transcribingAudio}
            onClick={() => void processVoiceIntake()}
            className="w-full py-3 rounded-xl bg-electric-purple hover:bg-purple-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.voiceBuildingDraft}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{t.voiceBuildDraftBtn}</span>
              </>
            )}
          </button>

          {apiError && (
            <div className="p-3 rounded-xl bg-danger-red/10 border border-danger-red/30 text-xs text-danger-red flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}
        </div>

        {/* Right: Structured Draft Review */}
        <div className="lg:col-span-6 bg-white dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-bold">{t.voicePreviewTitle}</h2>
              {draft && (
                <div className="flex items-center gap-1.5">
                  {draft.analysisMs !== undefined && (
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-electric-purple/10 text-electric-purple dark:text-purple-300">
                      {(draft.analysisMs / 1000).toFixed(1)}s
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-civic-green/15 text-civic-green text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {draft.confidence ? `${draft.confidence}% • ` : ''}
                    {t.voiceReadyBadge}
                  </span>
                </div>
              )}
            </div>

            {!draft ? (
              <div className="rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-10 text-center space-y-2.5 bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <Sparkles className="w-8 h-8 mx-auto text-electric-purple/70" />
                <div className="text-sm font-bold">{t.voiceAwaitingTitle}</div>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm mx-auto leading-relaxed">
                  {t.voiceAwaitingDesc}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Native-Language Confirmation Card with TTS Playback */}
                <div className="rounded-xl border border-electric-purple/30 bg-electric-purple/8 dark:bg-electric-purple/15 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-electric-purple dark:text-purple-300">
                      {t.voiceNativeConfirmLabel}
                    </span>
                    {(() => {
                      const isLoadingConfirm =
                        audioState.status === 'loading' &&
                        audioState.text === draft.nativeSummary.trim() &&
                        audioState.language === language;
                      const isPlayingConfirm =
                        audioState.status === 'playing' &&
                        audioState.text === draft.nativeSummary.trim() &&
                        audioState.language === language;
                      return (
                        <button
                          type="button"
                          onClick={() => toggleSpeak(draft.nativeSummary, language)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                            isPlayingConfirm
                              ? 'bg-danger-red text-white border-danger-red'
                              : 'bg-white dark:bg-dark-surface border-electric-purple/30 text-electric-purple dark:text-purple-300 hover:bg-electric-purple hover:text-white'
                          }`}
                        >
                          {isLoadingConfirm ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>
                                {language === 'te'
                                  ? 'ఆడియో...'
                                  : language === 'hi'
                                    ? 'ऑडियो...'
                                    : 'Loading...'}
                              </span>
                            </>
                          ) : isPlayingConfirm ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5" />
                              <span>
                                {language === 'te' ? 'ఆపండి' : language === 'hi' ? 'रोकें' : 'Stop'}
                              </span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>{t.voicePlayConfirm}</span>
                            </>
                          )}
                        </button>
                      );
                    })()}
                  </div>
                  <p className="text-sm leading-relaxed font-medium text-light-on-surface dark:text-dark-on-surface">
                    {draft.nativeSummary}
                  </p>
                  {draft.safetyRisk && (
                    <div className="text-[11px] text-amber-800 dark:text-amber-300 pt-1 border-t border-electric-purple/20">
                      <strong>Safety Risk:</strong> {draft.safetyRisk}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">{t.voiceFieldTitle}</label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{t.voiceFieldEnglishDesc}</label>
                  <textarea
                    rows={3}
                    value={draft.translatedEnglish}
                    onChange={(e) => setDraft({ ...draft, translatedEnglish: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm leading-relaxed"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.voiceFieldCategory}</label>
                    <select
                      value={draft.category}
                      onChange={(e) => setDraft({ ...draft, category: e.target.value })}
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
                    <label className="block text-xs font-semibold mb-1">{t.voiceFieldDepartment}</label>
                    <select
                      value={draft.department}
                      onChange={(e) => setDraft({ ...draft, department: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                    >
                      {[
                        'Roads & Bridges',
                        'Water & Drainage',
                        'Electrical & Streetlights',
                        'Sanitation & Parks',
                      ].map((dept) => (
                        <option key={dept} value={dept}>
                          {translateDepartment(dept, language)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.voiceFieldWard}</label>
                    <input
                      type="text"
                      value={draft.ward}
                      onChange={(e) => setDraft({ ...draft, ward: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.voiceFieldPriority}</label>
                    <select
                      value={draft.priority}
                      onChange={(e) => setDraft({ ...draft, priority: e.target.value as ComplaintPriority })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                    >
                      {(['Low', 'Medium', 'High', 'Emergency'] as ComplaintPriority[]).map((p) => (
                        <option key={p} value={p}>
                          {translatePriority(p, language)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{t.voiceFieldAddress}</label>
                  <input
                    type="text"
                    value={draft.address}
                    onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-slate-canvas dark:bg-dark-navy text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.voiceConfirmNote}
            </span>
            <button
              type="button"
              disabled={!draft || submitting}
              onClick={() => void confirmAndSubmit()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-civic-green hover:bg-green-700 text-white text-sm font-bold cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? t.voiceSubmitting : t.voiceSubmitBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </CitizenShell>
  );
};
