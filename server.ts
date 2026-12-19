import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use('/assets', express.static(path.resolve(__dirname, 'public', 'assets')));

// Reuse singleton GoogleGenAI instances to eliminate per-request client setup overhead
let cachedAiClient: GoogleGenAI | null = null;
let cachedTtsClient: GoogleGenAI | null = null;
let cachedAiKey: string | undefined;

function resolveGeminiApiKey(): string {
  const rawKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  const apiKey = rawKey && rawKey !== 'MY_GEMINI_API_KEY' ? rawKey : '';
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  return apiKey;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  if (!cachedAiClient || cachedAiKey !== apiKey) {
    cachedAiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

function getTtsGeminiClient(): GoogleGenAI {
  getGeminiClient();
  return cachedTtsClient!;
}

// Fast short-TTL caches for image buffers and identical AI payloads
const imageCache = new Map<string, { mimeType: string; data: string; ts: number }>();
const aiResponseCache = new Map<string, { payload: Record<string, unknown>; ts: number }>();
const CACHE_TTL_MS = 90_000;

function getCachedAi(key: string): Record<string, unknown> | null {
  const hit = aiResponseCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.ts > CACHE_TTL_MS) {
    aiResponseCache.delete(key);
    return null;
  }
  return hit.payload;
}

function setCachedAi(key: string, payload: Record<string, unknown>): void {
  if (aiResponseCache.size > 80) {
    const oldestKey = aiResponseCache.keys().next().value;
    if (oldestKey) aiResponseCache.delete(oldestKey);
  }
  aiResponseCache.set(key, { payload, ts: Date.now() });
}

function hashKey(prefix: string, raw: string): string {
  return `${prefix}:${crypto.createHash('sha256').update(raw).digest('hex').slice(0, 24)}`;
}

async function withFastRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('DEADLINE_EXCEEDED') ||
        msg.includes('ECONNRESET') ||
        msg.includes('fetch failed');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 350 * attempt));
    }
  }
  throw lastErr;
}

const FAST_AI_MODEL = 'gemini-3.5-flash-lite';

const VALID_CATEGORIES = [
  'Road & Pothole',
  'Drainage & Water',
  'Streetlight Failure',
  'Electrical Hazard',
  'Waste & Sanitation',
  'Open Manhole',
];

const TRIAGE_CATEGORIES = [...VALID_CATEGORIES, 'No Hazard / Normal'];
const VALID_PRIORITIES = ['Emergency', 'High', 'Medium', 'Low'];
const TRIAGE_PRIORITIES = [...VALID_PRIORITIES, 'None'];

const VALID_DEPARTMENTS = [
  'Roads & Bridges',
  'Sanitation & Parks',
  'Water & Drainage',
  'Electrical & Streetlights',
];

const TRIAGE_DEPARTMENTS = [...VALID_DEPARTMENTS, 'No Dispatch Needed'];

const SCENE_TYPES = [
  'Civic Hazard',
  'Normal Clean Infrastructure',
  'Unrelated Non-Civic Image',
];

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    // Return HTTP 400 (not 403) so the preview reverse proxy never replaces our JSON error with /forbidden.html
    return { status: 400, message: 'Gemini API key is not configured yet. Please add or select GEMINI_API_KEY in Settings > Secrets.' };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return { status: 400, message: 'Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.' };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return { status: 429, message: 'Gemini API quota reached. Please try again shortly or upgrade your key in Settings > Secrets.' };
  }
  return { status: 500, message: raw || 'Unable to complete AI analysis right now.' };
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

async function fetchImageAsBase64(imageUrl: string): Promise<{ mimeType: string; data: string } | null> {
  try {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('data:')) {
      return parseDataUrl(imageUrl);
    }
    const cached = imageCache.get(imageUrl);
    if (cached && Date.now() - cached.ts < 300_000) {
      return { mimeType: cached.mimeType, data: cached.data };
    }
    if (imageUrl.startsWith('/')) {
      const cleanRel = imageUrl.split('?')[0].replace(/^\/+/, '');
      const candidates = [
        path.resolve(__dirname, cleanRel),
        path.resolve(__dirname, 'public', cleanRel),
        path.resolve(__dirname, 'dist', cleanRel),
        path.resolve(__dirname, 'src/assets/images', path.basename(cleanRel)),
      ];
      for (const filePath of candidates) {
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const buf = fs.readFileSync(filePath);
          const ext = path.extname(filePath).toLowerCase();
          const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
          const result = { mimeType, data: buf.toString('base64') };
          imageCache.set(imageUrl, { ...result, ts: Date.now() });
          return result;
        }
      }
      return null;
    }
    if (!imageUrl.startsWith('https://lh3.googleusercontent.com/')) {
      return null;
    }
    const resp = await fetch(imageUrl);
    if (!resp.ok) return null;
    const contentType = resp.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await resp.arrayBuffer());
    const result = { mimeType: contentType, data: buf.toString('base64') };
    imageCache.set(imageUrl, { ...result, ts: Date.now() });
    return result;
  } catch {
    return null;
  }
}

app.get('/api/health', (_req, res) => {
  const rawGemini = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  const rawMaps = (process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '').trim();
  res.json({
    status: 'ok',
    service: 'CivicFix AI',
    geminiReady: Boolean(rawGemini && rawGemini !== 'MY_GEMINI_API_KEY'),
    mapsReady: Boolean(rawMaps && rawMaps !== 'MY_GOOGLE_MAPS_API_KEY'),
    timestamp: new Date().toISOString(),
  });
});

app.get('/civicfix-ai-source.zip', (_req, res) => {
  const zipPath = path.resolve(__dirname, 'public', 'civicfix-ai-source.zip');
  res.download(zipPath, 'civicfix-ai-source.zip');
});

// Reverse-geocode GPS coordinates via Google Maps Platform Geocoding API v4 (server-side proxy avoids CORS)
// Reference: https://developers.google.com/maps/documentation/geocoding/overview?utm_campaign=gmp_mcp_codeassist_v1_aistudio
app.get('/api/maps/reverse-geocode', async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
      return;
    }

    const mapsKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (!mapsKey || mapsKey === 'MY_GOOGLE_MAPS_API_KEY') {
      res.json({
        formattedAddress: `GPS ${lat.toFixed(5)}°, ${lng.toFixed(5)}°`,
        source: 'coordinates',
      });
      return;
    }

    const url = new URL('https://geocode.googleapis.com/v4/geocode/location');
    url.searchParams.append('location.latitude', String(lat));
    url.searchParams.append('location.longitude', String(lng));
    url.searchParams.append('languageCode', 'en');

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': mapsKey,
        'X-Goog-FieldMask': 'results.placeId,results.formattedAddress,results.addressComponents,plusCode',
        'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
      },
    });

    const payload = (await response.json().catch(() => ({}))) as Record<string, any>;
    if (response.status === 429 || payload?.error?.status === 'RESOURCE_EXHAUSTED') {
      res.status(429).json({
        error: 'Google Maps Platform geocoding quota reached.',
        quotaExceeded: true,
      });
      return;
    }

    if (!response.ok) {
      res.json({
        formattedAddress: `GPS ${lat.toFixed(5)}°, ${lng.toFixed(5)}°`,
        source: 'coordinates',
      });
      return;
    }

    const first = Array.isArray(payload.results) ? payload.results[0] : null;
    res.json({
      formattedAddress: first?.formattedAddress || `GPS ${lat.toFixed(5)}°, ${lng.toFixed(5)}°`,
      placeId: first?.placeId || null,
      plusCode: payload.plusCode?.compoundCode || payload.plusCode?.globalCode || null,
      source: first?.formattedAddress ? 'google-geocoding' : 'coordinates',
    });
  } catch {
    const lat = Number(req.query.lat) || 0;
    const lng = Number(req.query.lng) || 0;
    res.json({
      formattedAddress: `GPS ${lat.toFixed(5)}°, ${lng.toFixed(5)}°`,
      source: 'coordinates',
    });
  }
});

app.post('/api/ai/triage', async (req, res) => {
  const startedAt = Date.now();
  try {
    const { imageDataUrl, imageBase64, mimeType, title, description, address, ward, language } = req.body as {
      imageDataUrl?: string;
      imageBase64?: string;
      mimeType?: string;
      title?: string;
      description?: string;
      address?: string;
      ward?: string;
      language?: 'en' | 'te' | 'hi';
    };

    const lang = language === 'te' || language === 'hi' ? language : 'en';
    const langName = lang === 'te' ? 'Telugu (తెలుగు)' : lang === 'hi' ? 'Hindi (हिंदी)' : 'English';

    const cacheSig = hashKey(
      'triage-v2',
      `${lang}|${title || ''}|${description || ''}|${ward || ''}|${(imageBase64 || imageDataUrl || '').slice(0, 2000)}|${(imageBase64 || imageDataUrl || '').length}`,
    );
    const cached = getCachedAi(cacheSig);
    if (cached) {
      res.json({ ...cached, analysisMs: Date.now() - startedAt, cached: true });
      return;
    }

    const ai = getGeminiClient();
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    let hasImage = false;

    if (imageBase64) {
      parts.push({ inlineData: { mimeType: mimeType || 'image/jpeg', data: imageBase64 } });
      hasImage = true;
    } else if (imageDataUrl) {
      const parsed = await fetchImageAsBase64(imageDataUrl);
      if (parsed) {
        parts.push({ inlineData: parsed });
        hasImage = true;
      }
    }

    parts.push({
      text: `Analyze the ${hasImage ? 'uploaded photo' : 'citizen text report'} strictly and objectively.
${hasImage ? 'IMPORTANT: An image is attached. Base hazardDetected, sceneType, category, and severityScore STRICTLY on what is visibly present in the image itself. Even if citizen text mentions a problem, if the photo clearly shows a normal clean road/street or an unrelated non-civic scene (portrait, indoor room, laptop, paper, pet, car, wall), you MUST set hazardDetected=false.' : ''}
Citizen title: ${title || '(none)'}
Citizen description: ${description || '(none)'}
Location context (only for routing if a real hazard exists): ${address || ward || 'Ward 14'}
Preferred citizen language for nativeSummary: ${langName}

CRITICAL ACCURACY RULES — NEVER hallucinate a hazard on a normal image:
1. NORMAL / CLEAN INFRASTRUCTURE (e.g., smooth intact paved/asphalt road with no pothole or major cracks, clean street/park/sidewalk, working lights, normal city skyline/building):
   - hazardDetected: false
   - sceneType: "Normal Clean Infrastructure"
   - category: "No Hazard / Normal"
   - priority: "None"
   - department: "No Dispatch Needed"
   - severityScore: 0
   - workingPeriodHours: 0
   - suggestedTitle: "Normal Condition — No Civic Hazard Detected"
   - safetyRisk: "No public safety hazard detected."
   - recommendedAction: "No municipal repair crew required."
2. UNRELATED / NON-CIVIC PHOTO (e.g., human portrait/selfie, indoor room, laptop, desk, notebook/handwritten paper, pet, food, car interior, random object, blank wall):
   - hazardDetected: false
   - sceneType: "Unrelated Non-Civic Image"
   - category: "No Hazard / Normal"
   - priority: "None"
   - department: "No Dispatch Needed"
   - severityScore: 0
   - workingPeriodHours: 0
   - suggestedTitle: "Normal / Non-Civic Photo — No Infrastructure Hazard"
   - safetyRisk: "No outdoor civic infrastructure hazard visible in this photo."
   - recommendedAction: "Upload a clear outdoor photo of a civic issue to file a repair ticket."
3. REAL CIVIC HAZARD (visible pothole/crater, broken/collapsed road, standing flood/burst water pipe/overflowing drain, broken/unlit streetlight pole, exposed/fallen live electrical cable, garbage pile/sanitation dump, open/uncovered manhole):
   - hazardDetected: true
   - sceneType: "Civic Hazard"
   - Emergency (workingPeriodHours: 4, severityScore: 9-10): Immediate danger to life/vehicles (open manhole, live/fallen wire, severe road cave-in, major flooding).
   - High (workingPeriodHours: 12 or 24, severityScore: 7-8): Deep pothole, overflowing sewer, dark main-road corridor lights.
   - Medium (workingPeriodHours: 48 or 72, severityScore: 4-6): Moderate surface cracks, garbage pile, clogged roadside drain, single dark lamp.
   - Low (workingPeriodHours: 120, severityScore: 1-3): Minor cosmetic wear or routine maintenance.
4. detectedObjects: list 2 to 4 concrete things genuinely visible in the image (e.g. for normal road: ["Smooth intact asphalt road", "Clean road markings", "No visible cracks or potholes"]; for portrait: ["Human portrait", "No road or utility defect"]).
5. summary: concise 1-2 sentence objective description in English.
6. nativeSummary: concise 1-2 sentence citizen-friendly confirmation strictly in ${langName}.`,
    });

    const response = await withFastRetry(() =>
      ai.models.generateContent({
        model: FAST_AI_MODEL,
        contents: { parts },
        config: {
          systemInstruction:
            'You are CivicFix AI, an ultra-fast, zero-false-positive civic infrastructure vision inspector. Distinguish genuine hazards from normal clean roads and unrelated normal photos with 100% honesty.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedTitle: { type: Type.STRING },
              sceneType: { type: Type.STRING, enum: SCENE_TYPES },
              category: { type: Type.STRING, enum: TRIAGE_CATEGORIES },
              priority: { type: Type.STRING, enum: TRIAGE_PRIORITIES },
              department: { type: Type.STRING, enum: TRIAGE_DEPARTMENTS },
              workingPeriodHours: { type: Type.INTEGER },
              confidence: { type: Type.INTEGER },
              hazardDetected: { type: Type.BOOLEAN },
              severityScore: { type: Type.INTEGER },
              detectedObjects: { type: Type.ARRAY, items: { type: Type.STRING } },
              safetyRisk: { type: Type.STRING },
              recommendedAction: { type: Type.STRING },
              summary: { type: Type.STRING },
              nativeSummary: { type: Type.STRING },
            },
            required: [
              'suggestedTitle',
              'sceneType',
              'category',
              'priority',
              'department',
              'workingPeriodHours',
              'confidence',
              'hazardDetected',
              'severityScore',
              'detectedObjects',
              'safetyRisk',
              'recommendedAction',
              'summary',
              'nativeSummary',
            ],
          },
        },
      }),
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    setCachedAi(cacheSig, parsed);
    res.json({ ...parsed, analysisMs: Date.now() - startedAt });
  } catch (err) {
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/tts', async (req, res) => {
  const startedAt = Date.now();
  try {
    const { text, language, voiceName } = req.body as {
      text?: string;
      language?: 'te' | 'hi' | 'en';
      voiceName?: 'Kore' | 'Puck';
    };

    const cleanText = (text || '').trim().slice(0, 800);
    if (!cleanText) {
      res.status(400).json({ error: 'Text is required for audio readout.' });
      return;
    }

    const lang = language === 'te' || language === 'hi' ? language : 'en';
    const selectedVoice = voiceName === 'Puck' ? 'Puck' : 'Kore';
    const cacheSig = hashKey('tts-v2', `${lang}|${selectedVoice}|${cleanText}`);
    const cached = getCachedAi(cacheSig);
    if (cached) {
      res.json({ ...cached, analysisMs: Date.now() - startedAt, cached: true });
      return;
    }

    const ttsAi = getTtsGeminiClient();
    const style =
      lang === 'te'
        ? 'Speak naturally, clearly, and warmly in native Telugu (తెలుగు) with accurate Telugu pronunciation for Indian civic announcements.'
        : lang === 'hi'
          ? 'Speak naturally, clearly, and warmly in native Hindi (हिंदी) with accurate Hindi pronunciation for Indian civic announcements.'
          : 'Speak naturally, clearly, and warmly in Indian English for civic assistance.';

    const response = await withFastRetry(() =>
      ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      }),
    );

    const inlineAudio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const audioBase64 = inlineAudio?.data;
    if (!audioBase64) {
      res.status(500).json({ error: 'Audio synthesis returned empty output.' });
      return;
    }

    const payload = {
      audioBase64,
      mimeType: inlineAudio?.mimeType || 'audio/wav',
      voiceName: selectedVoice,
    };
    setCachedAi(cacheSig, payload);
    res.json({ ...payload, analysisMs: Date.now() - startedAt });
  } catch (err) {
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/voice-transcribe', async (req, res) => {
  const startedAt = Date.now();
  try {
    const { audioBase64, mimeType, language } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      language?: 'te' | 'hi' | 'en';
    };

    if (!audioBase64 || !audioBase64.trim()) {
      res.status(400).json({ error: 'Audio recording is required for transcription.' });
      return;
    }

    const ai = getGeminiClient();
    const cleanMime = (mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
    const langInstruction =
      language === 'te'
        ? 'Transcribe this spoken Telugu civic complaint accurately in native Telugu script (తెలుగు). Preserve road names, landmarks, ward numbers, and mixed Telugu-English terms naturally. Output ONLY the clean transcript text with no extra commentary.'
        : language === 'hi'
          ? 'Transcribe this spoken Hindi civic complaint accurately in native Devanagari Hindi script (हिंदी). Preserve road names, landmarks, ward numbers, and mixed Hindi-English terms naturally. Output ONLY the clean transcript text with no extra commentary.'
          : 'Transcribe this spoken English civic complaint accurately in clear English, preserving road names, landmarks, and ward numbers. Output ONLY the clean transcript text with no extra commentary.';

    const response = await withFastRetry(() =>
      ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMime,
                data: audioBase64,
              },
            },
            { text: langInstruction },
          ],
        },
      }),
    );

    const transcript = (response.text ?? '').trim();
    res.json({ transcript, analysisMs: Date.now() - startedAt });
  } catch (err) {
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/voice-intake', async (req, res) => {
  const startedAt = Date.now();
  try {
    const { transcript, language, location, defaultWard } = req.body as {
      transcript: string;
      language: 'te' | 'hi' | 'en';
      location?: string;
      defaultWard?: string;
    };

    if (!transcript || !transcript.trim()) {
      res.status(400).json({ error: 'Please provide speech or text input to analyze.' });
      return;
    }

    const lang = language === 'te' || language === 'hi' ? language : 'en';
    const cacheSig = hashKey('voice-v2', `${lang}|${location || ''}|${defaultWard || ''}|${transcript.trim()}`);
    const cached = getCachedAi(cacheSig);
    if (cached) {
      res.json({ ...cached, analysisMs: Date.now() - startedAt, cached: true });
      return;
    }

    const ai = getGeminiClient();
    const langName = lang === 'te' ? 'Telugu (తెలుగు)' : lang === 'hi' ? 'Hindi (हिंदी)' : 'English';

    const response = await withFastRetry(() =>
      ai.models.generateContent({
        model: FAST_AI_MODEL,
        contents: `Citizen spoke in ${langName}: "${transcript.trim()}"
Default ward/GPS context: ${location || defaultWard || 'Ward 14'}

Extract and structure:
1. translatedEnglish: Faithful, clear municipal English description preserving exact landmarks, numbers, and duration.
2. nativeSummary: Polite, crystal-clear 1-2 sentence confirmation strictly in ${langName} (native Telugu script for Telugu, Devanagari script for Hindi, or English for English) summarizing the detected issue, assigned department, and urgency.
3. title: Concise official English ticket headline (4-9 words).
4. category, priority, department: Choose strictly from schema enums. Mark open manhole, exposed live wire, road collapse, or severe flood as Emergency.
5. ward & address: Extract exact ward (default ${defaultWard || 'Ward 14'}) and street/landmark.
6. workingPeriodHours: 4 (Emergency), 12 or 24 (High), 48 or 72 (Medium), 120 (Low).
7. confidence: integer 0-100.
8. safetyRisk: concise 1-line public safety assessment in English.`,
        config: {
          systemInstruction:
            'You are CivicFix AI, a fast, accurate multilingual municipal intake specialist fluent in Telugu, Hindi, and English.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedEnglish: { type: Type.STRING },
              nativeSummary: { type: Type.STRING },
              title: { type: Type.STRING },
              category: { type: Type.STRING, enum: VALID_CATEGORIES },
              priority: { type: Type.STRING, enum: VALID_PRIORITIES },
              department: { type: Type.STRING, enum: VALID_DEPARTMENTS },
              ward: { type: Type.STRING },
              address: { type: Type.STRING },
              workingPeriodHours: { type: Type.INTEGER },
              confidence: { type: Type.INTEGER },
              safetyRisk: { type: Type.STRING },
            },
            required: [
              'translatedEnglish',
              'nativeSummary',
              'title',
              'category',
              'priority',
              'department',
              'ward',
              'address',
              'workingPeriodHours',
              'confidence',
              'safetyRisk',
            ],
          },
        },
      }),
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    setCachedAi(cacheSig, parsed);
    res.json({ ...parsed, analysisMs: Date.now() - startedAt });
  } catch (err) {
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/verify-repair', async (req, res) => {
  const startedAt = Date.now();
  try {
    const {
      beforePhotoUrl,
      afterPhotoUrl,
      ticketTitle,
      title,
      category,
      beforeDescription,
      afterNotes,
    } = req.body as {
      beforePhotoUrl?: string;
      afterPhotoUrl?: string;
      ticketTitle?: string;
      title?: string;
      category?: string;
      beforeDescription?: string;
      afterNotes?: string;
    };

    const beforeSig = `${(beforePhotoUrl || '').slice(0, 1200)}:${(beforePhotoUrl || '').length}`;
    const afterSig = `${(afterPhotoUrl || '').slice(0, 1200)}:${(afterPhotoUrl || '').length}`;
    const cacheSig = hashKey(
      'verify-v3',
      `${ticketTitle || title || ''}|${category || ''}|${beforeDescription || ''}|${afterNotes || ''}|${beforeSig}|${afterSig}`,
    );
    const cached = getCachedAi(cacheSig);
    if (cached) {
      res.json({ ...cached, analysisMs: Date.now() - startedAt, cached: true });
      return;
    }

    const ai = getGeminiClient();
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    // Fetch both images in parallel for faster response time
    const [beforeImg, afterImg] = await Promise.all([
      beforePhotoUrl ? fetchImageAsBase64(beforePhotoUrl) : Promise.resolve(null),
      afterPhotoUrl ? fetchImageAsBase64(afterPhotoUrl) : Promise.resolve(null),
    ]);

    if (beforeImg) {
      parts.push({ text: '[PHOTO 1 — BEFORE REPAIR: Original Reported Civic Hazard]' });
      parts.push({ inlineData: beforeImg });
    }
    if (afterImg) {
      parts.push({ text: '[PHOTO 2 — AFTER REPAIR: Field Crew Completion Evidence]' });
      parts.push({ inlineData: afterImg });
    }

    parts.push({
      text: `Perform a precise visual forensic comparison of PHOTO 1 (BEFORE) vs PHOTO 2 (AFTER).
Ticket: "${ticketTitle || title || 'Municipal Repair'}" (Category: ${category || 'Infrastructure'})
Before report: ${beforeDescription || 'Reported civic hazard.'}
After crew notes: ${afterNotes || 'Geo-tagged field crew completion photo.'}

Evaluate:
1. confidence (0-100): calibrated visual verification score.
2. outcome: strictly one of Verified, Needs Manual Review, Suspicious, Not Resolved.
3. landmarkMatchPercent (0-100): consistency of road geometry, kerbs, poles, walls, or background context between before & after photos.
4. hazardClearedPercent (0-100): extent to which the reported defect is visibly repaired/cleared.
5. tamperStatus: Authentic, Review Needed, or Possible Mismatch.
6. keyFindings: 3 crisp, specific visual observations comparing the before and after photos.
7. explanation: concise 2-sentence engineering verdict noting AI decision-support role for human sign-off.`,
    });

    const response = await withFastRetry(() =>
      ai.models.generateContent({
        model: FAST_AI_MODEL,
        contents: { parts },
        config: {
          systemInstruction:
            'You are CivicFix AI Before-and-After Repair Forensics Auditor. Compare before and after civil works photos objectively, quickly, and accurately.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              confidence: { type: Type.INTEGER },
              outcome: {
                type: Type.STRING,
                enum: ['Verified', 'Needs Manual Review', 'Suspicious', 'Not Resolved'],
              },
              landmarkMatchPercent: { type: Type.INTEGER },
              hazardClearedPercent: { type: Type.INTEGER },
              tamperStatus: {
                type: Type.STRING,
                enum: ['Authentic', 'Review Needed', 'Possible Mismatch'],
              },
              keyFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
              explanation: { type: Type.STRING },
            },
            required: [
              'confidence',
              'outcome',
              'landmarkMatchPercent',
              'hazardClearedPercent',
              'tamperStatus',
              'keyFindings',
              'explanation',
            ],
          },
        },
      }),
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    setCachedAi(cacheSig, parsed);
    res.json({ ...parsed, analysisMs: Date.now() - startedAt });
  } catch (err) {
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/dispatch-assist', async (req, res) => {
  const startedAt = Date.now();
  try {
    const { unassignedCount, topTicket, topWard, availableCrews, crews, unassignedTickets } = req.body as {
      unassignedCount?: number;
      topTicket?: string;
      topWard?: string;
      availableCrews?: string[];
      crews?: unknown[];
      unassignedTickets?: unknown[];
    };

    const ai = getGeminiClient();
    const response = await withFastRetry(() =>
      ai.models.generateContent({
        model: FAST_AI_MODEL,
        contents: `Produce one crisp, practical 2-sentence municipal crew routing recommendation for commissioner approval.
Unassigned tickets: ${unassignedCount ?? unassignedTickets?.length ?? 1}
Top priority ticket: ${topTicket || 'Urgent civic hazard'} (${topWard || 'Ward 08'})
Available crews: ${JSON.stringify(availableCrews || crews || [])}`,
        config: {
          systemInstruction:
            'You are CivicFix AI Municipal Dispatch Optimizer. Give direct, actionable crew assignment recommendations with exact crew codes and ward priorities.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendation: { type: Type.STRING },
            },
            required: ['recommendation'],
          },
        },
      }),
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    res.json({ ...parsed, analysisMs: Date.now() - startedAt });
  } catch (err) {
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function getFcmAccessTokenFromServiceAccount(rawJson: string): Promise<{ accessToken: string; projectId: string } | null> {
  try {
    const sa = JSON.parse(rawJson) as {
      client_email?: string;
      private_key?: string;
      project_id?: string;
      token_uri?: string;
    };
    if (!sa.client_email || !sa.private_key) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claimSet = base64UrlEncode(
      JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/firebase.messaging',
        aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      }),
    );
    const unsigned = `${header}.${claimSet}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(unsigned);
    const signature = base64UrlEncode(signer.sign(sa.private_key));
    const assertion = `${unsigned}.${signature}`;

    const tokenResp = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }).toString(),
    });
    if (!tokenResp.ok) return null;
    const tokenData = (await tokenResp.json()) as { access_token?: string };
    if (!tokenData.access_token) return null;
    return {
      accessToken: tokenData.access_token,
      projectId: sa.project_id || 'peta-component-sc43l',
    };
  } catch {
    return null;
  }
}

app.get('/api/notifications/fcm-status', (_req, res) => {
  const hasVapid = Boolean((process.env.VITE_FIREBASE_VAPID_KEY || '').trim());
  const hasServiceAccount = Boolean((process.env.FCM_SERVICE_ACCOUNT_JSON || '').trim());
  res.json({
    projectId: 'peta-component-sc43l',
    messagingSenderId: '683643773186',
    vapidConfigured: hasVapid,
    fcmServerConfigured: hasServiceAccount,
  });
});

app.post('/api/notifications/fcm-send', async (req, res) => {
  try {
    const { token, tokens, ticketId, ticketNumber, title, body, status, category } = req.body as {
      token?: string;
      tokens?: string[];
      ticketId?: string;
      ticketNumber?: string;
      title?: string;
      body?: string;
      status?: string;
      category?: string;
    };

    const targetTokens = Array.from(
      new Set([
        ...(typeof token === 'string' && token.trim() ? [token.trim()] : []),
        ...(Array.isArray(tokens) ? tokens.filter((t) => typeof t === 'string' && t.trim()) : []),
      ]),
    ).slice(0, 20);

    const safeTitle = (title || `CivicFix Update • ${ticketNumber || ticketId || 'Ticket'}`).slice(0, 140);
    const safeBody = (body || `Issue status updated to ${status || 'Updated'}.`).slice(0, 320);

    const rawSa = (process.env.FCM_SERVICE_ACCOUNT_JSON || '').trim();
    if (!rawSa || targetTokens.length === 0) {
      res.json({
        delivered: false,
        mode: 'client-sw-fallback',
        targetCount: targetTokens.length,
        fcmServerConfigured: Boolean(rawSa),
        title: safeTitle,
        body: safeBody,
      });
      return;
    }

    const authToken = await getFcmAccessTokenFromServiceAccount(rawSa);
    if (!authToken) {
      res.json({
        delivered: false,
        mode: 'client-sw-fallback',
        reason: 'Could not exchange FCM service account JWT.',
      });
      return;
    }

    let deliveredCount = 0;
    const errors: string[] = [];
    await Promise.all(
      targetTokens.map(async (deviceToken) => {
        const resp = await fetch(
          `https://fcm.googleapis.com/v1/projects/${authToken.projectId}/messages:send`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${authToken.accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              message: {
                token: deviceToken,
                notification: {
                  title: safeTitle,
                  body: safeBody,
                },
                data: {
                  ticketId: String(ticketId || ''),
                  ticketNumber: String(ticketNumber || ''),
                  status: String(status || ''),
                  category: String(category || 'System'),
                  url: '/#track-progress',
                },
                webpush: {
                  notification: {
                    icon: '/pwa-192x192.png',
                    badge: '/pwa-192x192.png',
                  },
                  fcm_options: {
                    link: '/#track-progress',
                  },
                },
              },
            }),
          },
        );
        if (resp.ok) {
          deliveredCount += 1;
        } else {
          const errText = await resp.text().catch(() => String(resp.status));
          errors.push(errText.slice(0, 120));
        }
      }),
    );

    res.json({
      delivered: deliveredCount > 0,
      mode: deliveredCount > 0 ? 'fcm-http-v1' : 'client-sw-fallback',
      deliveredCount,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to process FCM dispatch.';
    res.status(500).json({ error: message });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.path.startsWith('/api')) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(500).json({ error: message });
    return;
  }
  next(err);
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CivicFix AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
