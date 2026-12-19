import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  type PushStatusState,
  registerWebPushWithFcm,
  subscribeForegroundFcm,
  dispatchFcmStatusPush,
  showBrowserNotification,
  detectClientPlatform,
  hashTokenDocId,
} from '../utils/fcmNotifications';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_COMPLAINTS,
  INITIAL_CREWS,
  INITIAL_NOTIFICATIONS,
  INITIAL_RECURRING_ZONES,
  INITIAL_COMMUNITY_UPDATES,
  CONTRACTOR_WATCHLIST,
  INITIAL_OFFICIAL_REQUESTS,
  STITCH_IMAGES,
} from '../data/seedData';
import type {
  AccessibilityPrefs,
  AiOutcome,
  AppRoute,
  AuditEvent,
  CommunityUpdate,
  Complaint,
  ComplaintPriority,
  ContractorWatch,
  FieldCrew,
  LanguageCode,
  OfficialApprovalRequest,
  RecurringZone,
  UserNotification,
  UserProfile,
  UserRole,
} from '../types';
import { getTranslations } from '../i18n/translations';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
  text: string;
}

export interface OfflineSyncItem {
  id: string;
  kind: 'complaint' | 'worker-progress';
  ticketId: string;
  label: string;
  queuedAt: string;
  payload: Record<string, unknown>;
}

const OFFLINE_QUEUE_KEY = 'civicfix-offline-sync-queue';
const OFFLINE_COMPLAINTS_KEY = 'civicfix-offline-complaints';
const PUSH_PREFS_KEY = 'civicfix-fcm-state';

interface SubmitComplaintInput {
  title: string;
  description: string;
  category: string;
  priority: ComplaintPriority;
  ward: string;
  address: string;
  lat?: number;
  lng?: number;
  department?: string;
  beforePhotoUrl?: string;
  aiConfidence?: number;
  isEmergency?: boolean;
  workingPeriodHours?: number;
}

interface AppContextValue {
  route: AppRoute;
  navigate: (nextRoute: AppRoute, ticketId?: string) => void;
  selectedTicketId: string;
  setSelectedTicketId: (id: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  t: ReturnType<typeof getTranslations>;
  firebaseUser: FirebaseUser | null;
  isAuthReady: boolean;
  isCloudSynced: boolean;
  isOnline: boolean;
  isSyncing: boolean;
  pendingSyncCount: number;
  pendingSyncItems: OfflineSyncItem[];
  lastSyncedAt: string | null;
  syncPendingOfflineData: () => Promise<void>;
  pushStatus: PushStatusState;
  enableWebPushNotifications: (vapidKeyOverride?: string) => Promise<boolean>;
  disableWebPushNotifications: () => Promise<void>;
  sendTestPushAlert: () => Promise<void>;
  signInWithGoogle: (requestedRole?: UserRole) => Promise<void>;
  signOutUser: () => Promise<void>;
  enterPortalRole: (role: UserRole) => void;
  userProfile: UserProfile;
  updateProfileDetails: (updates: Partial<UserProfile>) => Promise<void>;
  updateAccessibilityPrefs: (updates: Partial<AccessibilityPrefs>) => Promise<void>;
  resetAccessibilityPrefs: () => Promise<void>;
  complaints: Complaint[];
  crews: FieldCrew[];
  notifications: UserNotification[];
  recurringZones: RecurringZone[];
  contractorWatchlist: ContractorWatch[];
  communityUpdates: CommunityUpdate[];
  officialRequests: OfficialApprovalRequest[];
  activeOfficialRequest: OfficialApprovalRequest | null;
  upvotedIds: Record<string, boolean>;
  mapLastUpdatedAt: string;
  registerOfficialWithOtp: (input: {
    fullName: string;
    email: string;
    department: string;
    badgeId: string;
  }) => Promise<OfficialApprovalRequest>;
  signInAsAdminOfficial: () => void;
  signInOfficialByEmail: (email: string) => void;
  approveOfficialRequest: (requestId: string, note?: string) => Promise<void>;
  rejectOfficialRequest: (requestId: string, note?: string) => Promise<void>;
  checkOfficialApprovalStatus: () => Promise<void>;
  submitComplaint: (input: SubmitComplaintInput) => Promise<Complaint>;
  approveComplaintAsLeader: (
    complaintId: string,
    workingPeriodHours: number,
    remarks?: string,
    leaderName?: string,
  ) => Promise<void>;
  rejectComplaintAsLeader: (
    complaintId: string,
    reason: string,
    leaderName?: string,
  ) => Promise<void>;
  toggleUpvote: (complaintId: string) => Promise<void>;
  assignCrewToComplaint: (complaintId: string, crewId: string) => Promise<void>;
  addFieldCrew: (crew: Omit<FieldCrew, 'id' | 'updatedAt'>) => Promise<void>;
  updateWorkerProgress: (
    complaintId: string,
    progress: number,
    afterPhotoUrl?: string,
    aiResult?: { confidence: number; outcome: AiOutcome; explanation: string },
  ) => Promise<void>;
  verifyRepairDecision: (
    complaintId: string,
    decision: 'approve' | 'flag',
    aiUpdate?: {
      confidence: number;
      outcome: AiOutcome;
      explanation: string;
      beforePhotoUrl?: string;
      afterPhotoUrl?: string;
    },
  ) => Promise<void>;
  citizenVerifyTicket: (
    complaintId: string,
    decision: 'close' | 'reopen',
    note?: string,
  ) => Promise<void>;
  escalateOverdueTicket: (complaintId: string, reason?: string) => Promise<void>;
  simulateDeadlineExpiry: (complaintId: string) => void;
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  postCommunityUpdate: (message: string, ward: string) => void;
  triggerRecurringAction: (zoneId: string) => void;
  syncDemoDataToCloud: () => Promise<void>;
  speakText: (text: string, overrideLang?: LanguageCode) => void;
  stopSpeaking: () => void;
  audioState: {
    status: 'idle' | 'loading' | 'playing';
    text: string;
    language: LanguageCode;
  };
  speechRate: number;
  setSpeechRate: (rate: number) => void;
  ttsVoice: 'Kore' | 'Puck';
  setTtsVoice: (voice: 'Kore' | 'Puck') => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function mapCategoryToDepartment(category: string): string {
  const lower = category.toLowerCase();
  if (lower.includes('road') || lower.includes('pothole') || lower.includes('bridge')) {
    return 'Roads & Bridges';
  }
  if (lower.includes('water') || lower.includes('drain') || lower.includes('flood') || lower.includes('manhole')) {
    return 'Water & Drainage';
  }
  if (lower.includes('electric') || lower.includes('light') || lower.includes('wire') || lower.includes('transformer')) {
    return 'Electrical & Streetlights';
  }
  return 'Sanitation & Parks';
}

const VALID_ROUTES: ReadonlySet<AppRoute> = new Set<AppRoute>([
  'landing',
  'auth',
  'citizen-dashboard',
  'report-issue',
  'voice-assistant',
  'community',
  'track-progress',
  'notifications-profile',
  'accessibility',
  'local-leader',
  'official-pending',
  'official-approvals',
  'municipal-dashboard',
  'ai-verification',
  'departments',
  'recurring-monitor',
  'reports-analytics',
  'field-worker',
  'emergency-center',
  'hotspot-map',
  'transparency',
]);

function resolveInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'landing';
  const params = new URLSearchParams(window.location.search);
  const viewParam = (params.get('view') || params.get('app') || '').trim();
  const hashParam = window.location.hash.replace(/^#\/?/, '').trim();
  const candidate = viewParam || hashParam;
  if (candidate === 'mobile' || candidate === 'field') return 'field-worker';
  if (VALID_ROUTES.has(candidate as AppRoute)) {
    return candidate as AppRoute;
  }
  return 'landing';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(resolveInitialRoute);
  const [selectedTicketId, setSelectedTicketId] = useState<string>('CF-2026-00125');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('civicfix-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );
  const [pushStatus, setPushStatus] = useState<PushStatusState>(() => {
    const permission: NotificationPermission | 'unsupported' =
      typeof window !== 'undefined' && 'Notification' in window
        ? window.Notification.permission
        : 'unsupported';
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(PUSH_PREFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PushStatusState> & { optedOut?: boolean };
          const grantedAndActive = permission === 'granted' && !parsed.optedOut && Boolean(parsed.enabled);
          return {
            enabled: grantedAndActive,
            permission,
            mode:
              permission === 'unsupported'
                ? 'unsupported'
                : permission === 'denied'
                  ? 'denied'
                  : grantedAndActive
                    ? parsed.mode || 'sw-push-active'
                    : 'idle',
            token: grantedAndActive ? parsed.token || null : null,
            lastAlertAt: parsed.lastAlertAt || null,
            note: parsed.note,
          };
        }
      } catch {
        // ignore storage errors
      }
    }
    return {
      enabled: false,
      permission,
      mode:
        permission === 'unsupported'
          ? 'unsupported'
          : permission === 'denied'
            ? 'denied'
            : 'idle',
      token: null,
      lastAlertAt: null,
      note: 'Enable push alerts to receive instant status & resolution notifications.',
    };
  });
  const pushStatusRef = React.useRef<PushStatusState>(pushStatus);
  pushStatusRef.current = pushStatus;
  const prevComplaintsStatusRef = React.useRef<Map<string, string>>(new Map());
  const [pendingSyncItems, setPendingSyncItems] = useState<OfflineSyncItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as OfflineSyncItem[];
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // ignore storage errors
      }
    }
    return [];
  });

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedLang = window.localStorage.getItem('civicfix-lang') as LanguageCode | null;
        const raw = window.localStorage.getItem('civicfix-profile');
        const parsed = raw ? { ...DEFAULT_USER_PROFILE, ...JSON.parse(raw) } : { ...DEFAULT_USER_PROFILE };
        if (savedLang === 'en' || savedLang === 'te' || savedLang === 'hi') {
          parsed.preferredLanguage = savedLang;
        }
        return parsed;
      } catch {
        // ignore storage errors
      }
    }
    return DEFAULT_USER_PROFILE;
  });

  const [complaints, setComplaints] = useState<Complaint[]>(() => {
    const now = Date.now();
    const hourMs = 3600 * 1000;
    const seeded = INITIAL_COMPLAINTS.map((c) => {
      if (c.id === 'CF-2026-00132') {
        return {
          ...c,
          workStartedAt: new Date(now - 1.3 * hourMs).toISOString(),
          targetCompletionAt: new Date(now + 2.7 * hourMs).toISOString(),
          slaRemainingLabel: '2h 42m remaining (4h Emergency Window)',
        };
      }
      if (c.id === 'CF-2026-00131') {
        return {
          ...c,
          workStartedAt: new Date(now - 0.75 * hourMs).toISOString(),
          targetCompletionAt: new Date(now + 3.25 * hourMs).toISOString(),
          slaRemainingLabel: '3h 15m remaining (4h Emergency Window)',
        };
      }
      if (c.id === 'CF-2026-00129') {
        return {
          ...c,
          workStartedAt: new Date(now - 25.7 * hourMs).toISOString(),
          targetCompletionAt: new Date(now - 1.7 * hourMs).toISOString(),
          slaRemainingLabel: 'OVERDUE by 1h 42m — Breach Escalation Ready',
        };
      }
      if (c.id === 'CF-2026-00121') {
        return {
          ...c,
          workStartedAt: new Date(now - 2.5 * hourMs).toISOString(),
          targetCompletionAt: new Date(now + 1.5 * hourMs).toISOString(),
          slaRemainingLabel: '1h 30m remaining (4h Emergency Window)',
        };
      }
      return c;
    });
    if (typeof window !== 'undefined') {
      try {
        const rawOffline = window.localStorage.getItem(OFFLINE_COMPLAINTS_KEY);
        if (rawOffline) {
          const saved = JSON.parse(rawOffline) as Complaint[];
          if (Array.isArray(saved) && saved.length > 0) {
            const savedMap = new Map(saved.map((c) => [c.id, c]));
            const merged = [...saved];
            for (const s of seeded) {
              if (!savedMap.has(s.id)) merged.push(s);
            }
            return merged;
          }
        }
      } catch {
        // ignore storage errors
      }
    }
    return seeded;
  });
  const [crews, setCrews] = useState<FieldCrew[]>(INITIAL_CREWS);
  const [notifications, setNotifications] = useState<UserNotification[]>(INITIAL_NOTIFICATIONS);
  const [recurringZones, setRecurringZones] = useState<RecurringZone[]>(INITIAL_RECURRING_ZONES);
  const [communityUpdates, setCommunityUpdates] = useState<CommunityUpdate[]>(INITIAL_COMMUNITY_UPDATES);
  const [officialRequests, setOfficialRequests] = useState<OfficialApprovalRequest[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('civicfix-official-requests');
        if (raw) {
          const parsed = JSON.parse(raw) as OfficialApprovalRequest[];
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {
        // ignore storage errors
      }
    }
    return INITIAL_OFFICIAL_REQUESTS;
  });
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({
    'CF-2026-00125': true,
  });
  const [mapLastUpdatedAt, setMapLastUpdatedAt] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const persistOfficialRequests = useCallback((next: OfficialApprovalRequest[]) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('civicfix-official-requests', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  // Cross-tab synchronization for Official Approvals (works across tabs in demo mode)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'civicfix-official-requests' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as OfficialApprovalRequest[];
          if (Array.isArray(parsed)) setOfficialRequests(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persistOfflineQueue = useCallback((next: OfflineSyncItem[]) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const persistOfflineComplaintsSnapshot = useCallback((items: Complaint[]) => {
    if (typeof window !== 'undefined') {
      try {
        // Store up to 15 most recently modified/created tickets for offline reload durability
        window.localStorage.setItem(OFFLINE_COMPLAINTS_KEY, JSON.stringify(items.slice(0, 15)));
      } catch {
        // ignore quota errors
      }
    }
  }, []);

  const enqueueOfflineSync = useCallback(
    (item: OfflineSyncItem) => {
      setPendingSyncItems((prev) => {
        const filtered =
          item.kind === 'worker-progress'
            ? prev.filter((p) => !(p.kind === 'worker-progress' && p.ticketId === item.ticketId))
            : prev.filter((p) => p.id !== item.id);
        const next = [item, ...filtered];
        persistOfflineQueue(next);
        return next;
      });
    },
    [persistOfflineQueue],
  );

  const touchMapTimestamp = useCallback(() => {
    setMapLastUpdatedAt(
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    );
  }, []);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = String(Date.now());
    setToast({ id, tone, text });
  }, []);

  const syncPendingOfflineData = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      showToast(
        'Currently offline. Queued items will synchronize automatically once internet returns.',
        'warning',
      );
      return;
    }

    if (pendingSyncItems.length === 0) {
      setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      return;
    }

    setIsSyncing(true);
    try {
      // Confirm real network reachability before draining queue
      const healthResp = await fetch('/api/health', { cache: 'no-store' });
      if (!healthResp.ok) {
        throw new Error('Server unreachable');
      }

      const remaining: OfflineSyncItem[] = [];
      let syncedCount = 0;

      for (const item of pendingSyncItems) {
        try {
          if (firebaseUser) {
            if (item.kind === 'complaint') {
              await setDoc(doc(db, 'complaints', item.ticketId), {
                ...item.payload,
                reporterId: firebaseUser.uid,
                syncedAt: new Date().toISOString(),
              });
            } else if (item.kind === 'worker-progress') {
              await updateDoc(doc(db, 'complaints', item.ticketId), {
                ...item.payload,
                updatedAt: new Date().toISOString(),
              });
            }
          }
          syncedCount += 1;
        } catch {
          remaining.push(item);
        }
      }

      setPendingSyncItems(remaining);
      persistOfflineQueue(remaining);

      if (syncedCount > 0) {
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        if (firebaseUser) setIsCloudSynced(true);
        showToast(
          `Synced ${syncedCount} offline report${syncedCount > 1 ? 's' : ''} & field update${syncedCount > 1 ? 's' : ''}.`,
          'success',
        );
      }
      if (remaining.length > 0) {
        showToast(`${remaining.length} item(s) still waiting to sync.`, 'warning');
      }
    } catch {
      showToast('Network check failed — offline queue kept safe for next reconnect.', 'warning');
    } finally {
      setIsSyncing(false);
    }
  }, [pendingSyncItems, firebaseUser, persistOfflineQueue, showToast]);

  const syncRef = React.useRef(syncPendingOfflineData);
  syncRef.current = syncPendingOfflineData;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      setIsOnline(true);
      void syncRef.current();
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast(
        'Offline mode active — new reports & crew updates are queued locally and will sync on reconnect.',
        'warning',
      );
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showToast]);

  useEffect(() => {
    if (isOnline && pendingSyncItems.length > 0 && isAuthReady && !isSyncing) {
      const timer = window.setTimeout(() => {
        void syncRef.current();
      }, 1200);
      return () => window.clearTimeout(timer);
    }
  }, [isOnline, isAuthReady, firebaseUser, pendingSyncItems.length, isSyncing]);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((nextRoute: AppRoute, ticketId?: string) => {
    if (ticketId) {
      setSelectedTicketId(ticketId);
    }
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      const nextHash = nextRoute === 'landing' ? '' : `#${nextRoute}`;
      const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
      window.history.replaceState(null, '', nextUrl);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const persistPushPrefs = useCallback((state: PushStatusState, optedOut = false) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PUSH_PREFS_KEY, JSON.stringify({ ...state, optedOut }));
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const persistFcmTokenToFirestore = useCallback(
    async (uid: string, token: string, enabled: boolean) => {
      try {
        const tokenId = hashTokenDocId(token);
        const tokenRef = doc(db, 'users', uid, 'fcmTokens', tokenId);
        const nowIso = new Date().toISOString();
        const existingSnap = await getDoc(tokenRef);
        const createdAt =
          existingSnap.exists() && typeof existingSnap.data()?.createdAt === 'string'
            ? (existingSnap.data().createdAt as string)
            : nowIso;
        await setDoc(tokenRef, {
          uid,
          token: token.slice(0, 512),
          platform: detectClientPlatform(),
          userAgent:
            typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 195) : 'web-browser',
          enabled,
          createdAt,
          updatedAt: nowIso,
        });
      } catch {
        // Non-blocking if offline or user account is unverified
      }
    },
    [],
  );

  const enableWebPushNotifications = useCallback(
    async (vapidKeyOverride?: string): Promise<boolean> => {
      const result = await registerWebPushWithFcm(vapidKeyOverride);
      setPushStatus(result);
      persistPushPrefs(result, false);

      if (result.enabled && result.token && firebaseUser) {
        await persistFcmTokenToFirestore(firebaseUser.uid, result.token, true);
      }

      if (result.enabled) {
        showToast(
          result.mode === 'fcm-active'
            ? 'Firebase Cloud Messaging push alerts active! You will receive instant ticket updates.'
            : 'Instant browser push alerts active for ticket status & resolution updates.',
          'success',
        );
      } else {
        showToast(result.note || 'Web Push permission was not granted.', 'warning');
      }
      return result.enabled;
    },
    [firebaseUser, persistFcmTokenToFirestore, persistPushPrefs, showToast],
  );

  const disableWebPushNotifications = useCallback(async () => {
    const currentToken = pushStatusRef.current.token;
    const nextState: PushStatusState = {
      enabled: false,
      permission:
        typeof window !== 'undefined' && 'Notification' in window
          ? window.Notification.permission
          : 'unsupported',
      mode: 'idle',
      token: null,
      lastAlertAt: pushStatusRef.current.lastAlertAt,
      note: 'Push alerts paused on this device.',
    };
    setPushStatus(nextState);
    persistPushPrefs(nextState, true);

    if (currentToken && firebaseUser) {
      await persistFcmTokenToFirestore(firebaseUser.uid, currentToken, false);
    }
    showToast('Web push alerts paused for this browser.', 'info');
  }, [firebaseUser, persistFcmTokenToFirestore, persistPushPrefs, showToast]);

  const notifyStatusTransition = useCallback(
    async (input: {
      ticketId: string;
      ticketNumber: string;
      category: UserNotification['category'];
      title: string;
      body: string;
      status: string;
      issueCategory: string;
      isResolved?: boolean;
    }) => {
      const nowIso = new Date().toISOString();
      const notifId = `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const safeTitle = input.title.slice(0, 155);
      const safeBody = input.body.slice(0, 390);
      const newNotif: UserNotification = {
        id: notifId,
        userId: firebaseUser?.uid || userProfile.uid,
        category: input.category,
        title: safeTitle,
        body: safeBody,
        read: false,
        timeAgo: 'Just now',
        createdAt: nowIso,
        relatedTicketId: input.ticketId.slice(0, 64),
      };
      setNotifications((prev) => [newNotif, ...prev]);

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'users', firebaseUser.uid, 'notifications', notifId), {
            userId: firebaseUser.uid,
            category: input.category,
            title: safeTitle,
            body: safeBody,
            read: false,
            relatedTicketId: input.ticketId.slice(0, 64),
            createdAt: nowIso,
          });
        } catch {
          // Non-blocking if offline or unverified
        }
      }

      const pushResult = await dispatchFcmStatusPush({
        token: pushStatusRef.current.token,
        ticketId: input.ticketId,
        ticketNumber: input.ticketNumber,
        title: safeTitle,
        body: safeBody,
        status: input.status,
        category: input.issueCategory,
        isResolved: input.isResolved,
        showLocalAlert: pushStatusRef.current.enabled,
      });

      if (pushResult.deliveredViaFcm || pushResult.shownInBrowser) {
        const alertTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setPushStatus((prev) => {
          const updated = { ...prev, lastAlertAt: alertTime };
          persistPushPrefs(updated, false);
          return updated;
        });
      }
    },
    [firebaseUser, userProfile.uid, persistPushPrefs],
  );

  const sendTestPushAlert = useCallback(async () => {
    const sample = complaints[0];
    const ticketId = sample?.id || 'CF-2026-00125';
    const ticketNumber = sample?.ticketNumber || 'CF-2026-00125';
    let isEnabled = pushStatusRef.current.enabled;
    if (!isEnabled) {
      isEnabled = await enableWebPushNotifications();
      if (!isEnabled) return;
    }
    await notifyStatusTransition({
      ticketId,
      ticketNumber,
      category: 'Ready for Review',
      title: `Status Update: ${ticketNumber} Verified & Resolved`,
      body: `Test FCM push alert: Before/after repair evidence verified for ${sample?.title || 'Ward civic issue'}.`,
      status: 'Resolved',
      issueCategory: sample?.category || 'Roads',
      isResolved: true,
    });
    showToast(`Test push notification dispatched for ${ticketNumber}.`, 'success');
  }, [complaints, enableWebPushNotifications, notifyStatusTransition, showToast]);

  // Auto-restore FCM registration if permission was already granted and user hadn't paused
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (window.Notification.permission !== 'granted') return;
    try {
      const raw = window.localStorage.getItem(PUSH_PREFS_KEY);
      const parsed = raw ? (JSON.parse(raw) as { enabled?: boolean; optedOut?: boolean }) : null;
      if (parsed?.optedOut || !parsed?.enabled) return;
    } catch {
      return;
    }
    let active = true;
    void registerWebPushWithFcm().then((state) => {
      if (!active || !state.enabled) return;
      setPushStatus(state);
      persistPushPrefs(state, false);
    });
    return () => {
      active = false;
    };
  }, [persistPushPrefs]);

  // Sync active FCM token doc when Firebase user logs in
  useEffect(() => {
    if (firebaseUser && pushStatus.enabled && pushStatus.token) {
      void persistFcmTokenToFirestore(firebaseUser.uid, pushStatus.token, true);
    }
  }, [firebaseUser, pushStatus.enabled, pushStatus.token, persistFcmTokenToFirestore]);

  // Subscribe to foreground FCM messages when FCM token mode is active
  useEffect(() => {
    if (!pushStatus.enabled || pushStatus.mode !== 'fcm-active') return;
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    void subscribeForegroundFcm((payload) => {
      const title = payload.notification?.title || payload.data?.title || 'CivicFix Status Update';
      const body =
        payload.notification?.body ||
        payload.data?.body ||
        'A reported civic issue changed status.';
      const ticketId = payload.data?.ticketId;
      const status = payload.data?.status || '';
      const nowIso = new Date().toISOString();

      setNotifications((prev) => [
        {
          id: `notif-fcm-${Date.now()}`,
          userId: firebaseUser?.uid || userProfile.uid,
          category: status === 'Resolved' ? 'Ready for Review' : 'System',
          title,
          body,
          read: false,
          timeAgo: 'Just now',
          createdAt: nowIso,
          relatedTicketId: ticketId,
        },
        ...prev,
      ]);
      showToast(`${title}: ${body}`, status === 'Resolved' ? 'success' : 'info');
      void showBrowserNotification({
        title,
        body,
        ticketId,
        tag: ticketId ? `civicfix-${ticketId}` : undefined,
        requireInteraction: status === 'Resolved',
      });
    }).then((unsub) => {
      if (cancelled) {
        unsub();
      } else {
        unsubscribe = unsub;
      }
    });

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [pushStatus.enabled, pushStatus.mode, firebaseUser?.uid, userProfile.uid, showToast]);

  // Handle Service Worker notification clicks routed to open window
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; ticketId?: string } | undefined;
      if (data?.type === 'CIVICFIX_OPEN_TICKET') {
        navigate('track-progress', data.ticketId || undefined);
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, [navigate]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('civicfix-theme', next);
      }
      return next;
    });
  }, []);

  // Apply theme and accessibility DOM attributes
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    if (userProfile.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    if (userProfile.reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }

    const scale = userProfile.textScale === 130 ? 1.15 : userProfile.textScale === 115 ? 1.075 : 1;
    root.style.setProperty('--civicfix-font-scale', String(scale));
    root.style.fontSize = `${Math.round(16 * scale)}px`;
    root.lang = userProfile.preferredLanguage || 'en';
  }, [theme, userProfile.highContrast, userProfile.reduceMotion, userProfile.textScale, userProfile.preferredLanguage]);

  // Global keyboard shortcuts (R / V / E)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'r') {
        e.preventDefault();
        navigate('report-issue');
      } else if (key === 'v') {
        e.preventDefault();
        navigate('voice-assistant');
      } else if (key === 'e') {
        e.preventDefault();
        navigate('emergency-center');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const activeAudioRef = React.useRef<HTMLAudioElement | null>(null);
  const ttsBlobCacheRef = React.useRef<Map<string, string>>(new Map());
  const ttsReqIdRef = React.useRef<number>(0);

  const [audioState, setAudioState] = useState<{
    status: 'idle' | 'loading' | 'playing';
    text: string;
    language: LanguageCode;
  }>({
    status: 'idle',
    text: '',
    language: 'en',
  });
  const [speechRate, setSpeechRateState] = useState<number>(1);
  const [ttsVoice, setTtsVoiceState] = useState<'Kore' | 'Puck'>('Kore');

  const setSpeechRate = useCallback((rate: number) => {
    const clamped = Math.min(1.3, Math.max(0.75, rate));
    setSpeechRateState(clamped);
    if (activeAudioRef.current) {
      activeAudioRef.current.playbackRate = clamped;
    }
  }, []);

  const setTtsVoice = useCallback((voice: 'Kore' | 'Puck') => {
    setTtsVoiceState(voice);
  }, []);

  const stopSpeaking = useCallback(() => {
    ttsReqIdRef.current += 1;
    if (activeAudioRef.current) {
      activeAudioRef.current.onended = null;
      activeAudioRef.current.onerror = null;
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAudioState((prev) =>
      prev.status === 'idle' ? prev : { status: 'idle', text: '', language: prev.language },
    );
  }, []);

  const speakText = useCallback(
    (text: string, overrideLang?: LanguageCode) => {
      if (typeof window === 'undefined') return;
      const cleanText = text.trim();
      if (!cleanText) return;

      const targetLang = overrideLang || userProfile.preferredLanguage || 'en';
      const bcp47 = targetLang === 'te' ? 'te-IN' : targetLang === 'hi' ? 'hi-IN' : 'en-IN';

      // Stop any currently playing audio or pending request
      ttsReqIdRef.current += 1;
      const reqId = ttsReqIdRef.current;

      if (activeAudioRef.current) {
        activeAudioRef.current.onended = null;
        activeAudioRef.current.onerror = null;
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
        activeAudioRef.current = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      const playBlobUrl = async (url: string) => {
        if (ttsReqIdRef.current !== reqId) return;
        const audio = new Audio(url);
        audio.playbackRate = speechRate;
        activeAudioRef.current = audio;
        audio.onended = () => {
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null;
          }
          if (ttsReqIdRef.current === reqId) {
            setAudioState({ status: 'idle', text: '', language: targetLang });
          }
        };
        audio.onerror = () => {
          if (activeAudioRef.current === audio) {
            activeAudioRef.current = null;
          }
          if (ttsReqIdRef.current === reqId) {
            setAudioState({ status: 'idle', text: '', language: targetLang });
          }
        };
        setAudioState({ status: 'playing', text: cleanText, language: targetLang });
        await audio.play();
      };

      const fallbackBrowserSpeech = () => {
        if (ttsReqIdRef.current !== reqId) return;
        if (!('speechSynthesis' in window)) {
          setAudioState({ status: 'idle', text: '', language: targetLang });
          showToast('Audio readout is not supported in this browser.', 'warning');
          return;
        }
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = bcp47;
        utterance.rate = speechRate;
        const voices = window.speechSynthesis.getVoices();
        const matchedVoice =
          voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(targetLang));
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }
        utterance.onend = () => {
          if (ttsReqIdRef.current === reqId) {
            setAudioState({ status: 'idle', text: '', language: targetLang });
          }
        };
        utterance.onerror = () => {
          if (ttsReqIdRef.current === reqId) {
            setAudioState({ status: 'idle', text: '', language: targetLang });
          }
        };
        setAudioState({ status: 'playing', text: cleanText, language: targetLang });
        window.speechSynthesis.speak(utterance);
      };

      const cacheKey = `${targetLang}|${ttsVoice}|${cleanText}`;
      const cachedUrl = ttsBlobCacheRef.current.get(cacheKey);
      if (cachedUrl) {
        void playBlobUrl(cachedUrl).catch(() => fallbackBrowserSpeech());
        return;
      }

      setAudioState({ status: 'loading', text: cleanText, language: targetLang });

      void (async () => {
        try {
          const resp = await fetch('/api/ai/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: cleanText, language: targetLang, voiceName: ttsVoice }),
          });
          if (ttsReqIdRef.current !== reqId) return;
          if (!resp.ok) {
            throw new Error(`TTS HTTP ${resp.status}`);
          }
          const data = (await resp.json()) as { audioBase64?: string; mimeType?: string };
          if (ttsReqIdRef.current !== reqId) return;
          if (!data.audioBase64) {
            throw new Error('Empty audio payload');
          }
          const binaryStr = window.atob(data.audioBase64);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
          const blobUrl = URL.createObjectURL(blob);
          if (ttsBlobCacheRef.current.size > 40) {
            const firstKey = ttsBlobCacheRef.current.keys().next().value;
            if (firstKey) {
              const oldUrl = ttsBlobCacheRef.current.get(firstKey);
              if (oldUrl) URL.revokeObjectURL(oldUrl);
              ttsBlobCacheRef.current.delete(firstKey);
            }
          }
          ttsBlobCacheRef.current.set(cacheKey, blobUrl);
          await playBlobUrl(blobUrl);
        } catch {
          fallbackBrowserSpeech();
        }
      })();
    },
    [userProfile.preferredLanguage, speechRate, ttsVoice, showToast],
  );

  // Firebase auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setIsAuthReady(true);

      if (!user) {
        setIsCloudSynced(false);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data() as Partial<UserProfile>;
          setUserProfile((prev) => ({
            ...prev,
            ...data,
            uid: user.uid,
            email: user.email || prev.email,
            displayName: data.displayName || user.displayName || prev.displayName,
            photoUrl: user.photoURL || prev.photoUrl,
          }));
        } else {
          const nowIso = new Date().toISOString();
          const newProfile: UserProfile = {
            ...DEFAULT_USER_PROFILE,
            uid: user.uid,
            displayName: user.displayName || 'CivicFix User',
            email: user.email || '',
            photoUrl: user.photoURL || STITCH_IMAGES.AVATAR_CITIZEN,
            role: user.email === 'maheshnelluri5557@gmail.com' ? 'official' : 'citizen',
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          await setDoc(userRef, {
            uid: newProfile.uid,
            displayName: newProfile.displayName,
            email: newProfile.email,
            role: newProfile.role,
            ward: newProfile.ward,
            preferredLanguage: newProfile.preferredLanguage,
            highContrast: newProfile.highContrast,
            textScale: newProfile.textScale,
            reduceMotion: newProfile.reduceMotion,
            voiceFirst: newProfile.voiceFirst,
            audioReadouts: newProfile.audioReadouts,
            simplifiedDensity: newProfile.simplifiedDensity,
            hazardAudioChime: newProfile.hazardAudioChime,
            smsFallback: newProfile.smsFallback,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          setUserProfile(newProfile);
        }
        setIsCloudSynced(true);
      } catch (err) {
        console.warn('Could not sync profile from Firestore yet:', err);
      }
    });

    return () => unsubscribe();
  }, []);

  // Live Firestore snapshots when authenticated
  useEffect(() => {
    if (!firebaseUser) return;

    const complaintsQuery = query(
      collection(db, 'complaints'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const unsubComplaints = onSnapshot(
      complaintsQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        const cloudItems: Complaint[] = snapshot.docs.map((d) => {
          const data = d.data() as Complaint;
          return { ...data, id: d.id };
        });

        const prevMap = prevComplaintsStatusRef.current;
        if (prevMap.size > 0) {
          for (const item of cloudItems) {
            const oldStatus = prevMap.get(item.id);
            if (oldStatus && oldStatus !== item.status) {
              const title =
                item.status === 'Resolved'
                  ? `Issue Resolved: ${item.ticketNumber}`
                  : `Status Updated: ${item.ticketNumber} → ${item.status}`;
              const body = `${item.title} (${item.ward}) is now ${item.status}.`;
              const nowIso = new Date().toISOString();
              setNotifications((prevNotifs) => [
                {
                  id: `notif-sync-${item.id}-${Date.now()}`,
                  userId: firebaseUser.uid,
                  category:
                    item.status === 'Resolved' || item.status === 'Verification Ready'
                      ? 'Ready for Review'
                      : item.isEmergency
                        ? 'Emergency Alert'
                        : 'System',
                  title,
                  body,
                  read: false,
                  timeAgo: 'Just now',
                  createdAt: nowIso,
                  relatedTicketId: item.id,
                },
                ...prevNotifs,
              ]);
              showToast(`${title} — ${item.title}`, item.status === 'Resolved' ? 'success' : 'info');
              if (pushStatusRef.current.enabled) {
                void showBrowserNotification({
                  title,
                  body,
                  ticketId: item.id,
                  tag: `civicfix-${item.ticketNumber}-${item.status}`,
                  requireInteraction: item.status === 'Resolved',
                });
              }
            }
          }
        }
        const nextStatusMap = new Map<string, string>();
        for (const item of cloudItems) {
          nextStatusMap.set(item.id, item.status);
        }
        prevComplaintsStatusRef.current = nextStatusMap;

        setComplaints((prev) => {
          const cloudMap = new Map(cloudItems.map((c) => [c.id, c]));
          const merged = [...cloudItems];
          for (const localItem of prev) {
            if (!cloudMap.has(localItem.id)) {
              merged.push(localItem);
            }
          }
          return merged;
        });
        setIsCloudSynced(true);
      },
      (err) => {
        console.warn('Firestore complaints listener warning:', err.message);
      },
    );

    const crewsQuery = query(collection(db, 'crews'), limit(30));
    const unsubCrews = onSnapshot(
      crewsQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        const cloudCrews: FieldCrew[] = snapshot.docs.map((d) => ({
          ...(d.data() as FieldCrew),
          id: d.id,
        }));
        setCrews(cloudCrews);
      },
      (err) => {
        console.warn('Firestore crews listener warning:', err.message);
      },
    );

    const notifQuery = query(
      collection(db, 'users', firebaseUser.uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(25),
    );
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        const cloudNotifs: UserNotification[] = snapshot.docs.map((d) => ({
          ...(d.data() as UserNotification),
          id: d.id,
        }));
        setNotifications(cloudNotifs);
      },
      (err) => {
        console.warn('Firestore notifications listener warning:', err.message);
      },
    );

    return () => {
      unsubComplaints();
      unsubCrews();
      unsubNotifs();
    };
  }, [firebaseUser]);

  const signInWithGoogle = useCallback(
    async (requestedRole?: UserRole) => {
      try {
        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;
        const resolvedRole: UserRole =
          requestedRole ||
          (user.email === 'maheshnelluri5557@gmail.com' ? 'official' : 'citizen');

        setUserProfile((prev) => ({
          ...prev,
          uid: user.uid,
          displayName: user.displayName || prev.displayName,
          email: user.email || prev.email,
          photoUrl: user.photoURL || prev.photoUrl,
          role: resolvedRole,
        }));

        showToast(`Signed in as ${user.displayName || user.email}`, 'success');

        if (resolvedRole === 'official') {
          navigate('municipal-dashboard');
        } else if (resolvedRole === 'leader') {
          navigate('local-leader');
        } else if (resolvedRole === 'worker') {
          navigate('field-worker');
        } else {
          navigate('citizen-dashboard');
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Sign-in cancelled.';
        showToast(`Google Sign-In failed: ${message}`, 'danger');
      }
    },
    [navigate, showToast],
  );

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Allow clean local session sign-out even in preview mode
    }
    setIsCloudSynced(false);
    setUserProfile(DEFAULT_USER_PROFILE);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('civicfix-profile');
    }
    showToast('Signed out cleanly.', 'info');
    navigate('auth');
  }, [navigate, showToast]);

  const enterPortalRole = useCallback(
    (role: UserRole) => {
      setUserProfile((prev) => ({ ...prev, role }));
      if (role === 'official') {
        navigate('municipal-dashboard');
      } else if (role === 'leader') {
        navigate('local-leader');
      } else if (role === 'worker') {
        navigate('field-worker');
      } else {
        navigate('citizen-dashboard');
      }
    },
    [navigate],
  );

  const registerOfficialWithOtp = useCallback(
    async (input: {
      fullName: string;
      email: string;
      department: string;
      badgeId: string;
    }): Promise<OfficialApprovalRequest> => {
      const nowIso = new Date().toISOString();
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = officialRequests.find(
        (r) => r.email.toLowerCase() === normalizedEmail,
      );
      const id = existing?.id || `off-req-${Date.now()}`;
      const applicantUid = firebaseUser?.uid || existing?.applicantUid || `official-${Date.now()}`;

      const nextRecord: OfficialApprovalRequest = {
        id,
        applicantUid,
        fullName: input.fullName.trim(),
        email: normalizedEmail,
        department: input.department.trim(),
        badgeId: input.badgeId.trim().toUpperCase(),
        otpVerified: true,
        status: existing?.status === 'approved' ? 'approved' : 'pending',
        reviewedBy: existing?.reviewedBy,
        reviewedAt: existing?.reviewedAt,
        reviewNote: existing?.reviewNote,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      const nextList = [
        nextRecord,
        ...officialRequests.filter((r) => r.email.toLowerCase() !== normalizedEmail),
      ];
      setOfficialRequests(nextList);
      persistOfficialRequests(nextList);

      const nextProfile: UserProfile = {
        ...userProfile,
        uid: applicantUid,
        displayName: nextRecord.fullName,
        email: nextRecord.email,
        role: 'official',
        department: nextRecord.department,
        badgeId: nextRecord.badgeId,
        approvalStatus: nextRecord.status,
        isAdminOfficial: false,
        updatedAt: nowIso,
      };
      setUserProfile(nextProfile);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('civicfix-profile', JSON.stringify(nextProfile));
      }

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'officialApplications', id), {
            applicantUid: firebaseUser.uid,
            fullName: nextRecord.fullName,
            email: nextRecord.email,
            department: nextRecord.department,
            badgeId: nextRecord.badgeId,
            otpVerified: true,
            status: 'pending',
            createdAt: nextRecord.createdAt,
            updatedAt: nowIso,
          });
        } catch (err) {
          console.warn('Firestore official application sync warning:', err);
        }
      }

      if (nextRecord.status === 'approved') {
        showToast(`Welcome back, ${nextRecord.fullName}! Your official access is approved.`, 'success');
        navigate('municipal-dashboard');
      } else {
        showToast(
          `Email OTP verified for ${nextRecord.fullName}. Queued for Municipal Administrator approval.`,
          'info',
        );
        navigate('official-pending');
      }

      return nextRecord;
    },
    [officialRequests, firebaseUser, userProfile, persistOfficialRequests, showToast, navigate],
  );

  const signInAsAdminOfficial = useCallback(() => {
    const nowIso = new Date().toISOString();
    const adminProfile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      uid: 'admin-gov-official',
      displayName: 'Municipal Administrator',
      email: 'official@civicfix.gov.in',
      role: 'official',
      ward: 'Citywide HQ',
      department: 'Municipal Administration',
      badgeId: 'ADMIN-0001',
      approvalStatus: 'approved',
      isAdminOfficial: true,
      updatedAt: nowIso,
    };
    setUserProfile(adminProfile);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('civicfix-profile', JSON.stringify(adminProfile));
    }
    showToast('Signed in as Admin Gov Official (official@civicfix.gov.in).', 'success');
    navigate('official-approvals');
  }, [navigate, showToast]);

  const signInOfficialByEmail = useCallback(
    (email: string) => {
      const normalized = email.trim().toLowerCase();
      if (normalized === 'official@civicfix.gov.in' || normalized === 'maheshnelluri5557@gmail.com') {
        signInAsAdminOfficial();
        return;
      }

      // Refresh from localStorage in case another tab updated approvals
      let latestList = officialRequests;
      if (typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem('civicfix-official-requests');
          if (raw) {
            const parsed = JSON.parse(raw) as OfficialApprovalRequest[];
            if (Array.isArray(parsed)) {
              latestList = parsed;
              setOfficialRequests(parsed);
            }
          }
        } catch {
          // ignore
        }
      }

      const match = latestList.find((r) => r.email.toLowerCase() === normalized);
      if (match) {
        const nextProfile: UserProfile = {
          ...userProfile,
          uid: match.applicantUid,
          displayName: match.fullName,
          email: match.email,
          role: 'official',
          department: match.department,
          badgeId: match.badgeId,
          approvalStatus: match.status,
          isAdminOfficial: false,
          updatedAt: new Date().toISOString(),
        };
        setUserProfile(nextProfile);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('civicfix-profile', JSON.stringify(nextProfile));
        }

        if (match.status === 'approved') {
          showToast(`Welcome back, ${match.fullName}! Official access verified.`, 'success');
          navigate('municipal-dashboard');
        } else {
          showToast(
            match.status === 'rejected'
              ? 'Your official request was returned by the Administrator.'
              : 'Your Government Official account is awaiting Administrator approval.',
            'warning',
          );
          navigate('official-pending');
        }
        return;
      }

      // Unknown official email -> create pending gate or guide to registration
      showToast('No approved Government Official record found for that email. Register with Badge ID & Email OTP.', 'warning');
    },
    [officialRequests, userProfile, signInAsAdminOfficial, showToast, navigate],
  );

  const approveOfficialRequest = useCallback(
    async (requestId: string, note?: string) => {
      const target = officialRequests.find((r) => r.id === requestId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const reviewer = firebaseUser?.email || userProfile.email || 'official@civicfix.gov.in';

      const nextList = officialRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'approved' as const,
              reviewedBy: reviewer,
              reviewedAt: nowIso,
              reviewNote: note?.trim() || 'Verified badge & department credentials.',
              updatedAt: nowIso,
            }
          : r,
      );
      setOfficialRequests(nextList);
      persistOfficialRequests(nextList);

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'officialApplications', requestId), {
            status: 'approved',
            reviewedBy: reviewer,
            reviewedAt: nowIso,
            reviewNote: note?.trim() || 'Verified badge & department credentials.',
            updatedAt: nowIso,
          });
        } catch (err) {
          console.warn('Firestore official approval update warning:', err);
        }
      }

      showToast(
        `Access approved for ${target.fullName} (${target.badgeId} • ${target.department}).`,
        'success',
      );
    },
    [officialRequests, firebaseUser, userProfile.email, persistOfficialRequests, showToast],
  );

  const rejectOfficialRequest = useCallback(
    async (requestId: string, note?: string) => {
      const target = officialRequests.find((r) => r.id === requestId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const reviewer = firebaseUser?.email || userProfile.email || 'official@civicfix.gov.in';

      const nextList = officialRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'rejected' as const,
              reviewedBy: reviewer,
              reviewedAt: nowIso,
              reviewNote: note?.trim() || 'Service ID could not be verified with Municipal HR.',
              updatedAt: nowIso,
            }
          : r,
      );
      setOfficialRequests(nextList);
      persistOfficialRequests(nextList);

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'officialApplications', requestId), {
            status: 'rejected',
            reviewedBy: reviewer,
            reviewedAt: nowIso,
            reviewNote: note?.trim() || 'Service ID could not be verified with Municipal HR.',
            updatedAt: nowIso,
          });
        } catch (err) {
          console.warn('Firestore official rejection update warning:', err);
        }
      }

      showToast(`Access request for ${target.fullName} marked as rejected.`, 'warning');
    },
    [officialRequests, firebaseUser, userProfile.email, persistOfficialRequests, showToast],
  );

  const checkOfficialApprovalStatus = useCallback(async () => {
    let latestList = officialRequests;
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('civicfix-official-requests');
        if (raw) {
          const parsed = JSON.parse(raw) as OfficialApprovalRequest[];
          if (Array.isArray(parsed)) {
            latestList = parsed;
            setOfficialRequests(parsed);
          }
        }
      } catch {
        // ignore
      }
    }

    const currentEmail = userProfile.email.toLowerCase();
    const match =
      latestList.find((r) => r.email.toLowerCase() === currentEmail) ||
      latestList.find((r) => r.status === 'pending') ||
      latestList[0];

    if (!match) {
      showToast('No pending official application found.', 'info');
      return;
    }

    if (match.status === 'approved') {
      const approvedProfile: UserProfile = {
        ...userProfile,
        displayName: match.fullName,
        email: match.email,
        role: 'official',
        department: match.department,
        badgeId: match.badgeId,
        approvalStatus: 'approved',
        updatedAt: new Date().toISOString(),
      };
      setUserProfile(approvedProfile);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('civicfix-profile', JSON.stringify(approvedProfile));
      }
      showToast(
        `Approved! Welcome to Municipal Command Center, ${match.fullName}.`,
        'success',
      );
      navigate('municipal-dashboard');
    } else if (match.status === 'rejected') {
      showToast(
        `Status: rejected — ${match.reviewNote || 'Contact Municipal Administrator for review.'}`,
        'danger',
      );
    } else {
      showToast(
        `Current Status: pending for ${match.fullName} (${match.badgeId}). Still awaiting Administrator review.`,
        'info',
      );
    }
  }, [officialRequests, userProfile, showToast, navigate]);

  const activeOfficialRequest = useMemo(() => {
    const emailLower = userProfile.email.toLowerCase();
    return (
      officialRequests.find((r) => r.email.toLowerCase() === emailLower) ||
      officialRequests.find((r) => r.status === 'pending') ||
      officialRequests[0] ||
      null
    );
  }, [officialRequests, userProfile.email]);

  const persistProfile = useCallback(
    async (next: UserProfile) => {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('civicfix-profile', JSON.stringify(next));
      }
      if (!firebaseUser) return;
      try {
        await setDoc(
          doc(db, 'users', firebaseUser.uid),
          {
            uid: firebaseUser.uid,
            displayName: next.displayName,
            email: next.email,
            role: next.role,
            ward: next.ward,
            preferredLanguage: next.preferredLanguage,
            highContrast: next.highContrast,
            textScale: next.textScale,
            reduceMotion: next.reduceMotion,
            voiceFirst: next.voiceFirst,
            audioReadouts: next.audioReadouts,
            simplifiedDensity: next.simplifiedDensity,
            hazardAudioChime: next.hazardAudioChime,
            smsFallback: next.smsFallback,
            createdAt: next.createdAt,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    },
    [firebaseUser],
  );

  const updateProfileDetails = useCallback(
    async (updates: Partial<UserProfile>) => {
      const next: UserProfile = {
        ...userProfile,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      setUserProfile(next);
      try {
        await persistProfile(next);
        showToast('Citizen profile updated.', 'success');
      } catch {
        showToast('Saved locally. Sign in with verified account to sync to cloud.', 'warning');
      }
    },
    [userProfile, persistProfile, showToast],
  );

  const updateAccessibilityPrefs = useCallback(
    async (updates: Partial<AccessibilityPrefs>) => {
      const next: UserProfile = {
        ...userProfile,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      if (updates.preferredLanguage && typeof window !== 'undefined') {
        window.localStorage.setItem('civicfix-lang', updates.preferredLanguage);
      }
      setUserProfile(next);
      try {
        await persistProfile(next);
      } catch {
        // Local storage already persisted
      }
    },
    [userProfile, persistProfile],
  );

  const language: LanguageCode = userProfile.preferredLanguage || 'en';
  const t = useMemo(() => getTranslations(language), [language]);

  const setLanguage = useCallback(
    async (nextLang: LanguageCode) => {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('civicfix-lang', nextLang);
      }
      await updateAccessibilityPrefs({ preferredLanguage: nextLang });
      showToast(getTranslations(nextLang).languageChangedToast, 'info');
    },
    [updateAccessibilityPrefs, showToast],
  );

  const resetAccessibilityPrefs = useCallback(async () => {
    const reset: AccessibilityPrefs = {
      preferredLanguage: 'en',
      highContrast: false,
      textScale: 100,
      reduceMotion: false,
      voiceFirst: false,
      audioReadouts: true,
      simplifiedDensity: false,
      hazardAudioChime: true,
      smsFallback: true,
    };
    await updateAccessibilityPrefs(reset);
    showToast('Accessibility & language settings reset to defaults.', 'info');
  }, [updateAccessibilityPrefs, showToast]);

  const formatWorkingPeriodLabel = (hours: number, emergency: boolean): string => {
    if (emergency) return `${hours} Hours (Emergency Direct Window)`;
    if (hours < 24) return `${hours} Hours`;
    if (hours === 24) return '24 Hours (1 Working Day)';
    const days = Math.round((hours / 24) * 10) / 10;
    return `${days} Days (${hours} Hours)`;
  };

  const submitComplaint = useCallback(
    async (input: SubmitComplaintInput): Promise<Complaint> => {
      const now = new Date();
      const nowIso = now.toISOString();
      const serial = Math.floor(135 + Math.random() * 800);
      const ticketNumber = `CF-2026-00${serial}`;
      const department = input.department || mapCategoryToDepartment(input.category);
      const reporterId = firebaseUser?.uid || userProfile.uid;
      const isEmergencyCase = Boolean(input.isEmergency) || input.priority === 'Emergency';

      const defaultHours = isEmergencyCase
        ? 4
        : input.priority === 'High'
          ? 24
          : input.priority === 'Medium'
            ? 72
            : 120;
      const workingPeriodHours = input.workingPeriodHours ?? defaultHours;
      const workingPeriodLabel = formatWorkingPeriodLabel(workingPeriodHours, isEmergencyCase);
      const targetIso = new Date(now.getTime() + workingPeriodHours * 3600 * 1000).toISOString();

      const auditTrail: AuditEvent[] = [];
      if (isEmergencyCase) {
        auditTrail.push({
          id: `evt-${serial}-2`,
          complaintId: ticketNumber,
          actorId: 'system-emergency',
          title: `Emergency Direct Bypass → Routed Straight to ${department}`,
          detail: `No middle person required. Working period set to ${workingPeriodLabel}. Map pin escalated immediately.`,
          eventType: 'emergency_bypass',
          timestampLabel: 'Just now • Direct Dispatch',
          createdAt: nowIso,
        });
      }
      auditTrail.push({
        id: `evt-${serial}-1`,
        complaintId: ticketNumber,
        actorId: reporterId,
        title: isEmergencyCase
          ? 'Emergency Civic Alert Logged'
          : `Submitted for ${input.ward} Local Leader Verification`,
        detail: isEmergencyCase
          ? `${input.category} emergency reported at ${input.address} (${input.ward}). Bypassing Local Leader review.`
          : `${input.category} reported at ${input.address} (${input.ward}). Target department after leader approval: ${department}.`,
        eventType: isEmergencyCase ? 'emergency' : 'submitted',
        timestampLabel: 'Just now • CivicFix AI',
        createdAt: nowIso,
      });

      const created: Complaint = {
        id: ticketNumber,
        ticketNumber,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        priority: input.priority,
        status: isEmergencyCase ? 'Routed to Department' : 'Pending Local Leader',
        ward: input.ward,
        address: input.address,
        lat: input.lat ?? Number((17.38 + Math.random() * 0.016).toFixed(4)),
        lng: input.lng ?? Number((78.474 + Math.random() * 0.02).toFixed(4)),
        department,
        completionProgress: 0,
        beforePhotoUrl: input.beforePhotoUrl || STITCH_IMAGES.BEFORE_POTHOLE,
        aiConfidence: input.aiConfidence ?? 93,
        aiOutcome: 'Pending',
        aiExplanation: isEmergencyCase
          ? `Emergency direct bypass active: routed directly to ${department} without middle-person wait.`
          : `AI classified as ${input.category} (${input.priority} priority). Queued for ${input.ward} Local Leader verification before auto-routing to ${department}.`,
        upvoteCount: 1,
        groupedReportCount: 1,
        isEmergency: isEmergencyCase,
        bypassedLeader: isEmergencyCase,
        leaderApprovalStatus: isEmergencyCase ? 'Bypassed (Emergency)' : 'Pending',
        leaderRemarks: isEmergencyCase
          ? `Emergency Direct Bypass — Routed straight to ${department} with zero middle-person delay.`
          : undefined,
        workingPeriodHours,
        workingPeriodLabel,
        workStartedAt: isEmergencyCase ? nowIso : undefined,
        targetCompletionAt: isEmergencyCase ? targetIso : undefined,
        reporterId,
        reporterName: userProfile.displayName,
        createdAt: nowIso,
        updatedAt: nowIso,
        slaRemainingLabel: isEmergencyCase
          ? `${workingPeriodHours}h Emergency Window Active`
          : `Awaiting ${input.ward} Leader Verification`,
        estimatedEta: isEmergencyCase ? 'Direct Dept Dispatch' : 'Pending Leader Approval',
        auditLogs: auditTrail,
      };

      setComplaints((prev) => {
        const next = [created, ...prev];
        persistOfflineComplaintsSnapshot(next);
        return next;
      });
      touchMapTimestamp();
      setSelectedTicketId(created.id);
      setUpvotedIds((prev) => ({ ...prev, [created.id]: true }));
      void notifyStatusTransition({
        ticketId: created.id,
        ticketNumber,
        category: isEmergencyCase ? 'Emergency Alert' : 'System',
        title: isEmergencyCase
          ? `${ticketNumber} EMERGENCY BYPASS → ${department}`
          : `${ticketNumber} Sent to ${input.ward} Local Leader`,
        body: isEmergencyCase
          ? `No middle person required. Routed directly to ${department} (${workingPeriodLabel}).`
          : `Local Leader will verify & route your issue to ${department}.`,
        status: created.status,
        issueCategory: created.category,
      });

      const firestorePayload: Record<string, unknown> = {
        ticketNumber: created.ticketNumber,
        title: created.title,
        description: created.description,
        category: created.category,
        priority: created.priority,
        status: created.status,
        ward: created.ward,
        address: created.address,
        lat: created.lat,
        lng: created.lng,
        department: created.department,
        completionProgress: created.completionProgress,
        beforePhotoUrl:
          created.beforePhotoUrl && created.beforePhotoUrl.length <= 195000
            ? created.beforePhotoUrl
            : STITCH_IMAGES.BEFORE_POTHOLE,
        aiConfidence: created.aiConfidence,
        aiOutcome: created.aiOutcome,
        aiExplanation: created.aiExplanation,
        upvoteCount: created.upvoteCount,
        groupedReportCount: created.groupedReportCount,
        isEmergency: created.isEmergency,
        bypassedLeader: created.bypassedLeader,
        leaderApprovalStatus: created.leaderApprovalStatus,
        workingPeriodHours: created.workingPeriodHours,
        workingPeriodLabel: created.workingPeriodLabel,
        reporterId: firebaseUser?.uid || reporterId,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      let queuedOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      if (!queuedOffline && firebaseUser) {
        try {
          await setDoc(doc(db, 'complaints', created.id), firestorePayload);
          await setDoc(doc(db, 'complaints', created.id, 'auditLogs', auditTrail[0].id), {
            complaintId: created.id,
            actorId: firebaseUser.uid,
            title: auditTrail[0].title,
            detail: auditTrail[0].detail,
            eventType: auditTrail[0].eventType,
            createdAt: nowIso,
          });
          setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        } catch (err) {
          console.warn('Firestore complaint save warning (queuing offline):', err);
          queuedOffline = true;
        }
      } else if (!queuedOffline) {
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }

      if (queuedOffline) {
        enqueueOfflineSync({
          id: `sync-${created.id}-${Date.now()}`,
          kind: 'complaint',
          ticketId: created.id,
          label: `${created.ticketNumber}: ${created.title}`,
          queuedAt: nowIso,
          payload: firestorePayload,
        });
      }

      showToast(
        queuedOffline
          ? `Saved offline (${ticketNumber}). Will auto-sync when reconnected to internet.`
          : isEmergencyCase
            ? `EMERGENCY ${ticketNumber}: Bypassed middle person & sent directly to ${department}!`
            : `Ticket ${ticketNumber} sent to ${input.ward} Local Leader for verification.`,
        queuedOffline ? 'warning' : isEmergencyCase ? 'warning' : 'success',
      );
      return created;
    },
    [firebaseUser, userProfile, showToast, touchMapTimestamp, enqueueOfflineSync, persistOfflineComplaintsSnapshot, notifyStatusTransition],
  );

  const approveComplaintAsLeader = useCallback(
    async (
      complaintId: string,
      workingPeriodHours: number,
      remarks?: string,
      leaderName?: string,
    ) => {
      const target = complaints.find((c) => c.id === complaintId);
      if (!target) return;

      const now = new Date();
      const nowIso = now.toISOString();
      const targetIso = new Date(now.getTime() + workingPeriodHours * 3600 * 1000).toISOString();
      const approver = leaderName || `${target.ward} Local Area Leader`;
      const workingPeriodLabel = formatWorkingPeriodLabel(workingPeriodHours, false);

      const auditEntry: AuditEvent = {
        id: `evt-leader-${Date.now()}`,
        complaintId,
        actorId: firebaseUser?.uid || 'local-leader',
        title: `Verified & Approved by ${approver} → Direct to ${target.department}`,
        detail: `${remarks?.trim() || 'On-ground problem verified.'} Working Period confirmed: ${workingPeriodLabel}. Directly routed to ${target.department}.`,
        eventType: 'leader_approved',
        timestampLabel: 'Just now • Local Leader',
        createdAt: nowIso,
      };

      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                status: 'Routed to Department',
                leaderApprovalStatus: 'Approved',
                leaderApprovedBy: approver,
                leaderApprovedAt: nowIso,
                leaderRemarks:
                  remarks?.trim() ||
                  `Verified in ${c.ward}. Directly routed to ${c.department} with ${workingPeriodLabel} working period.`,
                workingPeriodHours,
                workingPeriodLabel,
                workStartedAt: nowIso,
                targetCompletionAt: targetIso,
                slaRemainingLabel: `${workingPeriodLabel} Active`,
                estimatedEta: `Routed to ${c.department}`,
                updatedAt: nowIso,
                auditLogs: [auditEntry, ...(c.auditLogs || [])],
              }
            : c,
        ),
      );
      touchMapTimestamp();

      void notifyStatusTransition({
        ticketId: target.id,
        ticketNumber: target.ticketNumber,
        category: 'System',
        title: `${target.ticketNumber} Approved → ${target.department}`,
        body: `${approver} verified your report (${workingPeriodLabel} SLA) and routed it to ${target.department}.`,
        status: 'Routed to Department',
        issueCategory: target.category,
      });

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'complaints', complaintId), {
            status: 'Routed to Department',
            leaderApprovalStatus: 'Approved',
            leaderApprovedBy: approver,
            leaderApprovedAt: nowIso,
            workingPeriodHours,
            workingPeriodLabel,
            updatedAt: nowIso,
          });
        } catch (err) {
          console.warn('Firestore leader approval sync warning:', err);
        }
      }

      showToast(
        `${target.ticketNumber} approved & routed directly to ${target.department} (${workingPeriodLabel}).`,
        'success',
      );
    },
    [complaints, firebaseUser, showToast, touchMapTimestamp, notifyStatusTransition],
  );

  const rejectComplaintAsLeader = useCallback(
    async (complaintId: string, reason: string, leaderName?: string) => {
      const target = complaints.find((c) => c.id === complaintId);
      if (!target) return;

      const nowIso = new Date().toISOString();
      const approver = leaderName || `${target.ward} Local Area Leader`;
      const auditEntry: AuditEvent = {
        id: `evt-ldr-rej-${Date.now()}`,
        complaintId,
        actorId: firebaseUser?.uid || 'local-leader',
        title: `Returned by ${approver} for Clarification`,
        detail: reason.trim() || 'Could not verify location details on-site; please update landmark photo.',
        eventType: 'leader_rejected',
        timestampLabel: 'Just now • Local Leader',
        createdAt: nowIso,
      };

      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                status: 'Rejected',
                leaderApprovalStatus: 'Rejected',
                leaderApprovedBy: approver,
                leaderApprovedAt: nowIso,
                leaderRemarks: reason.trim() || 'Needs clearer landmark verification.',
                updatedAt: nowIso,
                auditLogs: [auditEntry, ...(c.auditLogs || [])],
              }
            : c,
        ),
      );
      touchMapTimestamp();

      void notifyStatusTransition({
        ticketId: target.id,
        ticketNumber: target.ticketNumber,
        category: 'System',
        title: `${target.ticketNumber} Returned for Clarification`,
        body: reason.trim() || `${approver} requested clearer landmark verification.`,
        status: 'Rejected',
        issueCategory: target.category,
      });

      showToast(`${target.ticketNumber} returned by Local Leader with remarks.`, 'warning');
    },
    [complaints, firebaseUser, showToast, touchMapTimestamp, notifyStatusTransition],
  );

  const toggleUpvote = useCallback(
    async (complaintId: string) => {
      if (upvotedIds[complaintId]) {
        showToast('1 verified upvote per citizen already recorded for this issue.', 'info');
        return;
      }

      const target = complaints.find((c) => c.id === complaintId);
      if (!target) return;

      const nextCount = target.upvoteCount + 1;
      setUpvotedIds((prev) => ({ ...prev, [complaintId]: true }));
      setComplaints((prev) =>
        prev.map((c) => (c.id === complaintId ? { ...c, upvoteCount: nextCount } : c)),
      );

      if (firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'complaints', complaintId, 'upvotes', firebaseUser.uid), {
            userId: firebaseUser.uid,
            complaintId,
            createdAt: new Date().toISOString(),
          });
          batch.update(doc(db, 'complaints', complaintId), {
            upvoteCount: nextCount,
            updatedAt: new Date().toISOString(),
          });
          await batch.commit();
        } catch (err) {
          console.warn('Firestore upvote sync warning:', err);
        }
      }

      showToast(`Verified support added to ${target.ticketNumber}.`, 'success');
    },
    [upvotedIds, complaints, firebaseUser, showToast],
  );

  const assignCrewToComplaint = useCallback(
    async (complaintId: string, crewId: string) => {
      const crew = crews.find((c) => c.id === crewId);
      const complaint = complaints.find((c) => c.id === complaintId);
      if (!crew || !complaint) return;

      const nowIso = new Date().toISOString();
      const newAudit: AuditEvent = {
        id: `evt-${Date.now()}`,
        complaintId,
        actorId: firebaseUser?.uid || 'official-cmd',
        title: `Dispatched ${crew.crewCode} (${crew.leadName})`,
        detail: `Assigned to ${complaint.ticketNumber} (${complaint.ward}) via Municipal Command.`,
        eventType: 'assigned',
        timestampLabel: 'Just now • Dispatch',
        createdAt: nowIso,
      };

      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                status: 'Assigned',
                assignedCrewId: crew.id,
                assignedCrewName: `${crew.crewCode} (${crew.leadName})`,
                updatedAt: nowIso,
                auditLogs: [newAudit, ...(c.auditLogs || [])],
              }
            : c,
        ),
      );

      setCrews((prev) =>
        prev.map((cr) =>
          cr.id === crewId
            ? {
                ...cr,
                status: complaint.isEmergency ? 'Emergency' : 'En Route',
                assignedTicket: complaint.ticketNumber,
                updatedAt: nowIso,
              }
            : cr,
        ),
      );

      touchMapTimestamp();

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'complaints', complaintId), {
            status: 'Assigned',
            assignedCrewId: crew.id,
            assignedCrewName: `${crew.crewCode} (${crew.leadName})`,
            updatedAt: nowIso,
          });
        } catch (err) {
          console.warn('Firestore dispatch update warning:', err);
        }
      }

      void notifyStatusTransition({
        ticketId: complaint.id,
        ticketNumber: complaint.ticketNumber,
        category: complaint.isEmergency ? 'Emergency Alert' : 'System',
        title: `Crew Dispatched: ${complaint.ticketNumber}`,
        body: `${crew.crewCode} (${crew.leadName}) assigned to repair "${complaint.title}" in ${complaint.ward}.`,
        status: 'Assigned',
        issueCategory: complaint.category,
      });

      showToast(`${crew.crewCode} dispatched to ${complaint.ticketNumber}.`, 'success');
    },
    [crews, complaints, firebaseUser, showToast, touchMapTimestamp, notifyStatusTransition],
  );

  const addFieldCrew = useCallback(
    async (crewInput: Omit<FieldCrew, 'id' | 'updatedAt'>) => {
      const nowIso = new Date().toISOString();
      const id = `crew-${Date.now()}`;
      const newCrew: FieldCrew = {
        ...crewInput,
        id,
        updatedAt: nowIso,
      };
      setCrews((prev) => [newCrew, ...prev]);

      if (firebaseUser) {
        try {
          await setDoc(doc(db, 'crews', id), newCrew);
        } catch (err) {
          console.warn('Firestore crew creation warning:', err);
        }
      }

      showToast(`${newCrew.crewCode} (${newCrew.leadName}) added to roster.`, 'success');
    },
    [firebaseUser, showToast],
  );

  const updateWorkerProgress = useCallback(
    async (
      complaintId: string,
      progress: number,
      afterPhotoUrl?: string,
      aiResult?: { confidence: number; outcome: AiOutcome; explanation: string },
    ) => {
      const nowIso = new Date().toISOString();
      const isComplete = progress >= 100 || Boolean(afterPhotoUrl);
      const nextStatus: Complaint['status'] = isComplete
        ? 'Verification Ready'
        : progress > 0
          ? 'In Progress'
          : 'Assigned';

      const auditEntry: AuditEvent = {
        id: `evt-${Date.now()}`,
        complaintId,
        actorId: firebaseUser?.uid || 'crew-12',
        title: isComplete
          ? aiResult
            ? `After-Repair Evidence & Real-Time AI Check (${aiResult.confidence}% ${aiResult.outcome})`
            : 'After-Repair Evidence Submitted by Field Crew'
          : `Field Progress Updated to ${progress}%`,
        detail: aiResult?.explanation
          ? aiResult.explanation
          : isComplete
            ? 'Geo-tagged completion photo uploaded. Ready for AI Vision & Official Verification.'
            : `Crew logged ${progress}% repair milestone from Field Worker App.`,
        eventType: isComplete ? 'completed' : 'checkin',
        timestampLabel: 'Just now • Field App',
        createdAt: nowIso,
      };

      setComplaints((prev) => {
        const next = prev.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                completionProgress: isComplete ? 100 : progress,
                status: nextStatus,
                afterPhotoUrl: afterPhotoUrl || c.afterPhotoUrl,
                ...(aiResult
                  ? {
                      aiConfidence: aiResult.confidence,
                      aiOutcome: aiResult.outcome,
                      aiExplanation: aiResult.explanation,
                    }
                  : {}),
                updatedAt: nowIso,
                auditLogs: [auditEntry, ...(c.auditLogs || [])],
              }
            : c,
        );
        persistOfflineComplaintsSnapshot(next);
        return next;
      });

      touchMapTimestamp();

      const safeAfterUrl =
        afterPhotoUrl && afterPhotoUrl.length <= 195000 ? afterPhotoUrl : undefined;
      const updatePayload: Record<string, unknown> = {
        completionProgress: isComplete ? 100 : progress,
        status: nextStatus,
        ...(safeAfterUrl ? { afterPhotoUrl: safeAfterUrl } : {}),
        ...(aiResult
          ? {
              aiConfidence: aiResult.confidence,
              aiOutcome: aiResult.outcome,
              aiExplanation: aiResult.explanation.slice(0, 580),
            }
          : {}),
        updatedAt: nowIso,
      };

      let queuedOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      if (!queuedOffline && firebaseUser) {
        try {
          await updateDoc(doc(db, 'complaints', complaintId), updatePayload);
          setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        } catch (err) {
          console.warn('Firestore worker update warning (queuing offline):', err);
          queuedOffline = true;
        }
      } else if (!queuedOffline) {
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }

      if (queuedOffline) {
        enqueueOfflineSync({
          id: `sync-worker-${complaintId}-${Date.now()}`,
          kind: 'worker-progress',
          ticketId: complaintId,
          label: `${complaintId} (${isComplete ? '100% Evidence' : `${progress}% Progress`})`,
          queuedAt: nowIso,
          payload: updatePayload,
        });
      }

      const matchedComplaint = complaints.find((c) => c.id === complaintId);
      if (isComplete || progress >= 50) {
        void notifyStatusTransition({
          ticketId: complaintId,
          ticketNumber: matchedComplaint?.ticketNumber || complaintId,
          category: isComplete ? 'Ready for Review' : 'System',
          title: isComplete
            ? `Repair Evidence Uploaded: ${matchedComplaint?.ticketNumber || complaintId}`
            : `Repair ${progress}% Complete: ${matchedComplaint?.ticketNumber || complaintId}`,
          body: isComplete
            ? 'Field crew uploaded completion photo. Ready for AI Vision & Citizen verification.'
            : `Field team reached ${progress}% completion on ${matchedComplaint?.title || 'your reported issue'}.`,
          status: nextStatus,
          issueCategory: matchedComplaint?.category || 'Civic Issue',
        });
      }

      showToast(
        queuedOffline
          ? `Progress (${isComplete ? 100 : progress}%) saved offline for ${complaintId}. Will sync upon reconnect.`
          : isComplete
            ? aiResult
              ? `Evidence synced & verified (${aiResult.confidence}% ${aiResult.outcome}) for ${complaintId}.`
              : `Completion evidence submitted for ${complaintId}. Ready for AI verification.`
            : `Job progress updated to ${progress}%.`,
        queuedOffline ? 'warning' : 'success',
      );
    },
    [complaints, firebaseUser, showToast, touchMapTimestamp, enqueueOfflineSync, persistOfflineComplaintsSnapshot, notifyStatusTransition],
  );

  const verifyRepairDecision = useCallback(
    async (
      complaintId: string,
      decision: 'approve' | 'flag',
      aiUpdate?: {
        confidence: number;
        outcome: AiOutcome;
        explanation: string;
        beforePhotoUrl?: string;
        afterPhotoUrl?: string;
      },
    ) => {
      const nowIso = new Date().toISOString();
      const nextStatus = decision === 'approve' ? 'Resolved' : 'Reopened';
      const nextOutcome: AiOutcome =
        aiUpdate?.outcome || (decision === 'approve' ? 'Verified' : 'Needs Manual Review');

      const auditEntry: AuditEvent = {
        id: `evt-${Date.now()}`,
        complaintId,
        actorId: firebaseUser?.uid || 'official-cmd',
        title:
          decision === 'approve'
            ? 'Municipal Official Approved AI Verification & Closed Ticket'
            : 'Repair Flagged for Field Reinspection',
        detail:
          aiUpdate?.explanation ||
          (decision === 'approve'
            ? 'Before/After visual forensic check confirmed full restoration.'
            : 'Supervisor flagged photo evidence for follow-up quality inspection.'),
        eventType: decision === 'approve' ? 'verified' : 'reopened',
        timestampLabel: 'Just now • Verification',
        createdAt: nowIso,
      };

      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                status: nextStatus,
                beforePhotoUrl: aiUpdate?.beforePhotoUrl || c.beforePhotoUrl,
                afterPhotoUrl: aiUpdate?.afterPhotoUrl || c.afterPhotoUrl,
                aiConfidence: aiUpdate?.confidence ?? c.aiConfidence,
                aiOutcome: nextOutcome,
                aiExplanation: aiUpdate?.explanation ?? c.aiExplanation,
                updatedAt: nowIso,
                auditLogs: [auditEntry, ...(c.auditLogs || [])],
              }
            : c,
        ),
      );

      touchMapTimestamp();

      if (firebaseUser) {
        try {
          const safeBeforeUrl =
            aiUpdate?.beforePhotoUrl && aiUpdate.beforePhotoUrl.length <= 195000
              ? aiUpdate.beforePhotoUrl
              : undefined;
          const safeAfterUrl =
            aiUpdate?.afterPhotoUrl && aiUpdate.afterPhotoUrl.length <= 195000
              ? aiUpdate.afterPhotoUrl
              : undefined;
          await updateDoc(doc(db, 'complaints', complaintId), {
            status: nextStatus,
            aiConfidence: aiUpdate?.confidence ?? 94,
            aiOutcome: nextOutcome,
            ...(aiUpdate?.explanation
              ? { aiExplanation: aiUpdate.explanation.slice(0, 580) }
              : {}),
            ...(safeBeforeUrl ? { beforePhotoUrl: safeBeforeUrl } : {}),
            ...(safeAfterUrl ? { afterPhotoUrl: safeAfterUrl } : {}),
            updatedAt: nowIso,
          });
        } catch (err) {
          console.warn('Firestore verification update warning:', err);
        }
      }

      const targetTicket = complaints.find((c) => c.id === complaintId);
      void notifyStatusTransition({
        ticketId: complaintId,
        ticketNumber: targetTicket?.ticketNumber || complaintId,
        category: decision === 'approve' ? 'Ready for Review' : 'Emergency Alert',
        title:
          decision === 'approve'
            ? `Issue Resolved: ${targetTicket?.ticketNumber || complaintId}`
            : `Reopened for Reinspection: ${targetTicket?.ticketNumber || complaintId}`,
        body:
          decision === 'approve'
            ? `AI & Municipal verification approved "${targetTicket?.title || 'repair'}". Ticket is now closed.`
            : `Supervisor flagged "${targetTicket?.title || 'repair'}" for follow-up quality reinspection.`,
        status: nextStatus,
        issueCategory: targetTicket?.category || 'Civic Issue',
        isResolved: decision === 'approve',
      });

      showToast(
        decision === 'approve'
          ? `${complaintId} approved and marked Resolved.`
          : `${complaintId} flagged for field reinspection.`,
        decision === 'approve' ? 'success' : 'warning',
      );
    },
    [complaints, firebaseUser, showToast, touchMapTimestamp, notifyStatusTransition],
  );

  const citizenVerifyTicket = useCallback(
    async (complaintId: string, decision: 'close' | 'reopen', note?: string) => {
      const nowIso = new Date().toISOString();
      const nextStatus = decision === 'close' ? 'Resolved' : 'Reopened';
      const auditEntry: AuditEvent = {
        id: `evt-${Date.now()}`,
        complaintId,
        actorId: firebaseUser?.uid || userProfile.uid,
        title:
          decision === 'close'
            ? 'Citizen Sign-Off Confirmed — Ticket Closed'
            : 'Citizen Reopened Ticket for Reinspection',
        detail:
          note ||
          (decision === 'close'
            ? `${userProfile.displayName} confirmed on-ground repair quality.`
            : `${userProfile.displayName} reported unresolved issue after initial patch.`),
        eventType: decision === 'close' ? 'verified' : 'reopened',
        timestampLabel: 'Just now • Citizen Sign-off',
        createdAt: nowIso,
      };

      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                status: nextStatus,
                updatedAt: nowIso,
                auditLogs: [auditEntry, ...(c.auditLogs || [])],
              }
            : c,
        ),
      );

      touchMapTimestamp();

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'complaints', complaintId), {
            status: nextStatus,
            updatedAt: nowIso,
          });
        } catch (err) {
          console.warn('Firestore citizen sign-off warning:', err);
        }
      }

      const targetTicket = complaints.find((c) => c.id === complaintId);
      void notifyStatusTransition({
        ticketId: complaintId,
        ticketNumber: targetTicket?.ticketNumber || complaintId,
        category: decision === 'close' ? 'Ready for Review' : 'Emergency Alert',
        title:
          decision === 'close'
            ? `Ticket Closed & Verified: ${targetTicket?.ticketNumber || complaintId}`
            : `Ticket Reopened: ${targetTicket?.ticketNumber || complaintId}`,
        body:
          decision === 'close'
            ? `Citizen sign-off confirmed resolution for ${targetTicket?.title || complaintId}.`
            : `Citizen reopened ${targetTicket?.title || complaintId} for municipal reinspection.`,
        status: nextStatus,
        issueCategory: targetTicket?.category || 'Civic Issue',
        isResolved: decision === 'close',
      });

      showToast(
        decision === 'close'
          ? `Thank you! ${complaintId} is now officially verified & closed.`
          : `${complaintId} reopened and escalated to Municipal Ops.`,
        decision === 'close' ? 'success' : 'warning',
      );
    },
    [complaints, firebaseUser, userProfile, showToast, touchMapTimestamp, notifyStatusTransition],
  );

  const escalateOverdueTicket = useCallback(
    async (complaintId: string, reason?: string) => {
      const target = complaints.find((c) => c.id === complaintId);
      if (!target || target.status === 'Resolved') return;

      const now = new Date();
      const nowIso = now.toISOString();
      const nextLevel = Math.min(2, (target.escalationLevel || 0) + 1) as 1 | 2;
      const escalatedTo =
        nextLevel === 1
          ? `Chief Engineer (${target.department}) & Zonal Officer`
          : 'Municipal Commissioner (Direct Emergency Oversight)';

      // Select a backup field crew in the same department (or any available rapid-response crew)
      const backupCrew =
        crews.find(
          (cr) =>
            cr.id !== target.assignedCrewId &&
            cr.department === target.department &&
            cr.status === 'Available',
        ) ||
        crews.find((cr) => cr.id !== target.assignedCrewId && cr.status === 'Available') ||
        crews.find((cr) => cr.id !== target.assignedCrewId);

      const recoveryDeadlineIso = new Date(now.getTime() + 4 * 3600 * 1000).toISOString();
      const note =
        reason?.trim() ||
        `Allotted working period (${target.workingPeriodLabel}) expired without verified completion.`;

      const auditEntry: AuditEvent = {
        id: `evt-esc-${Date.now()}`,
        complaintId,
        actorId: userProfile.uid,
        title: `Tier-${nextLevel} SLA Breach Escalated → ${escalatedTo}`,
        detail: `${note} ${
          backupCrew
            ? `Reassigned to backup ${backupCrew.crewCode} (${backupCrew.leadName}). `
            : ''
        }Contractor payment locked & 4h Emergency Recovery Window started.`,
        eventType: 'emergency',
        timestampLabel: 'Escalated Just Now',
        createdAt: nowIso,
      };

      setComplaints((prev) =>
        prev.map((c) => {
          if (c.id !== complaintId) return c;
          return {
            ...c,
            priority: 'Emergency',
            isEmergency: true,
            status: 'Assigned',
            escalationLevel: nextLevel,
            escalatedTo,
            escalatedAt: nowIso,
            escalationReason: note,
            contractorPaymentHold: true,
            assignedCrewId: backupCrew ? backupCrew.id : c.assignedCrewId,
            assignedCrewName: backupCrew
              ? `${backupCrew.crewCode} • ${backupCrew.leadName} (Backup)`
              : c.assignedCrewName,
            workingPeriodHours: 4,
            workingPeriodLabel: '4 Hours (SLA Breach Emergency Recovery)',
            targetCompletionAt: recoveryDeadlineIso,
            slaRemainingLabel: `OVERDUE ESCALATED (Tier ${nextLevel}) • 4h Recovery`,
            updatedAt: nowIso,
            auditLogs: [auditEntry, ...(c.auditLogs || [])],
          };
        }),
      );

      // Penalize delayed crew SLA score and dispatch backup crew
      setCrews((prev) =>
        prev.map((cr) => {
          if (target.assignedCrewId && cr.id === target.assignedCrewId) {
            return {
              ...cr,
              slaScore: Math.max(40, cr.slaScore - 8),
              status: 'Available',
              assignedTicket: 'Reassigned (SLA Breach)',
              updatedAt: nowIso,
            };
          }
          if (backupCrew && cr.id === backupCrew.id) {
            return {
              ...cr,
              status: 'Emergency',
              assignedTicket: `${target.ticketNumber} (Recovery)`,
              updatedAt: nowIso,
            };
          }
          return cr;
        }),
      );

      void notifyStatusTransition({
        ticketId: target.id,
        ticketNumber: target.ticketNumber,
        category: 'Emergency Alert',
        title: `SLA Breach Escalated: ${target.ticketNumber} (Tier ${nextLevel})`,
        body: `Escalated to ${escalatedTo}. Contractor payout held${
          backupCrew ? ` & backup ${backupCrew.crewCode} dispatched` : ''
        } (4h recovery).`,
        status: 'Assigned',
        issueCategory: target.category,
      });
      touchMapTimestamp();

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'complaints', complaintId), {
            priority: 'Emergency',
            isEmergency: true,
            status: 'Assigned',
            escalationLevel: nextLevel,
            escalatedTo,
            escalatedAt: nowIso,
            escalationReason: note,
            contractorPaymentHold: true,
            workingPeriodHours: 4,
            workingPeriodLabel: '4 Hours (SLA Breach Emergency Recovery)',
            targetCompletionAt: recoveryDeadlineIso,
            updatedAt: nowIso,
          });
        } catch (err) {
          console.warn('Firestore escalation sync skipped:', err);
        }
      }

      showToast(
        `Tier-${nextLevel} Escalation triggered! Escalated to ${escalatedTo}, contractor payout held, and backup crew assigned.`,
        'danger',
      );
    },
    [complaints, crews, firebaseUser, showToast, touchMapTimestamp, notifyStatusTransition],
  );

  const simulateDeadlineExpiry = useCallback(
    (complaintId: string) => {
      const now = Date.now();
      const overdueIso = new Date(now - 95 * 60 * 1000).toISOString();
      setComplaints((prev) =>
        prev.map((c) => {
          if (c.id !== complaintId || c.status === 'Resolved') return c;
          return {
            ...c,
            status: c.status === 'Verification Ready' ? 'In Progress' : c.status,
            completionProgress: c.completionProgress >= 100 ? 45 : c.completionProgress,
            targetCompletionAt: overdueIso,
            slaRemainingLabel: 'OVERDUE by 1h 35m — Breach Escalation Ready',
            updatedAt: new Date(now).toISOString(),
          };
        }),
      );
      showToast('Working period deadline simulated as expired (1h 35m overdue). You can now trigger SLA Escalation.', 'warning');
    },
    [showToast],
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (firebaseUser && unreadIds.length > 0) {
      await Promise.all(
        unreadIds.map((id) =>
          updateDoc(doc(db, 'users', firebaseUser.uid, 'notifications', id), { read: true }).catch(
            () => undefined,
          ),
        ),
      );
    }
    showToast('All notifications marked as read.', 'info');
  }, [firebaseUser, notifications, showToast]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      if (firebaseUser) {
        await updateDoc(doc(db, 'users', firebaseUser.uid, 'notifications', id), {
          read: true,
        }).catch(() => undefined);
      }
    },
    [firebaseUser],
  );

  const postCommunityUpdate = useCallback(
    (message: string, ward: string) => {
      const trimmed = message.trim();
      if (!trimmed) return;
      const initials = userProfile.displayName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      setCommunityUpdates((prev) => [
        {
          id: `cu-${Date.now()}`,
          author: userProfile.displayName,
          authorRole: `${ward} Verified Citizen`,
          initials: initials || 'CF',
          avatarTone: 'blue',
          timeAgo: 'Just now',
          message: trimmed,
          ward,
        },
        ...prev,
      ]);
      showToast('Neighborhood update posted to Ward feed.', 'success');
    },
    [userProfile.displayName, showToast],
  );

  const triggerRecurringAction = useCallback(
    (zoneId: string) => {
      setRecurringZones((prev) =>
        prev.map((z) => (z.id === zoneId ? { ...z, actionTaken: true } : z)),
      );
      const zone = recurringZones.find((z) => z.id === zoneId);
      if (zone) {
        showToast(`Root-cause engineering order queued for ${zone.code} (${zone.ward}).`, 'success');
      }
    },
    [recurringZones, showToast],
  );

  const syncDemoDataToCloud = useCallback(async () => {
    if (!firebaseUser) {
      showToast('Sign in with Google first to sync records to Firestore.', 'warning');
      return;
    }
    try {
      const batch = writeBatch(db);
      for (const item of complaints.slice(0, 5)) {
        batch.set(
          doc(db, 'complaints', item.id),
          {
            ticketNumber: item.ticketNumber,
            title: item.title,
            description: item.description,
            category: item.category,
            priority: item.priority,
            status: item.status,
            ward: item.ward,
            address: item.address,
            lat: item.lat,
            lng: item.lng,
            department: item.department,
            completionProgress: item.completionProgress,
            beforePhotoUrl: item.beforePhotoUrl || '',
            afterPhotoUrl: item.afterPhotoUrl || '',
            aiConfidence: item.aiConfidence,
            aiOutcome: item.aiOutcome,
            aiExplanation: item.aiExplanation,
            upvoteCount: item.upvoteCount,
            groupedReportCount: item.groupedReportCount,
            isEmergency: item.isEmergency,
            bypassedLeader: Boolean(item.bypassedLeader),
            leaderApprovalStatus: item.leaderApprovalStatus || 'Pending',
            workingPeriodHours: item.workingPeriodHours || 48,
            workingPeriodLabel: item.workingPeriodLabel || '48 Hours',
            reporterId: firebaseUser.uid,
            createdAt: item.createdAt,
            updatedAt: new Date().toISOString(),
            syncedAt: serverTimestamp(),
          },
          { merge: true },
        );
      }
      await batch.commit();
      setIsCloudSynced(true);
      showToast('Active civic records synced to Firebase Firestore.', 'success');
    } catch (err) {
      console.warn('Cloud sync error:', err);
      showToast('Some records require official privileges to overwrite in Firestore.', 'warning');
    }
  }, [firebaseUser, complaints, showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      selectedTicketId,
      setSelectedTicketId,
      theme,
      toggleTheme,
      language,
      setLanguage,
      t,
      firebaseUser,
      isAuthReady,
      isCloudSynced,
      isOnline,
      isSyncing,
      pendingSyncCount: pendingSyncItems.length,
      pendingSyncItems,
      lastSyncedAt,
      syncPendingOfflineData,
      pushStatus,
      enableWebPushNotifications,
      disableWebPushNotifications,
      sendTestPushAlert,
      signInWithGoogle,
      signOutUser,
      enterPortalRole,
      userProfile,
      updateProfileDetails,
      updateAccessibilityPrefs,
      resetAccessibilityPrefs,
      complaints,
      crews,
      notifications,
      recurringZones,
      contractorWatchlist: CONTRACTOR_WATCHLIST,
      communityUpdates,
      officialRequests,
      activeOfficialRequest,
      upvotedIds,
      mapLastUpdatedAt,
      registerOfficialWithOtp,
      signInAsAdminOfficial,
      signInOfficialByEmail,
      approveOfficialRequest,
      rejectOfficialRequest,
      checkOfficialApprovalStatus,
      submitComplaint,
      approveComplaintAsLeader,
      rejectComplaintAsLeader,
      toggleUpvote,
      assignCrewToComplaint,
      addFieldCrew,
      updateWorkerProgress,
      verifyRepairDecision,
      citizenVerifyTicket,
      escalateOverdueTicket,
      simulateDeadlineExpiry,
      markAllNotificationsRead,
      markNotificationRead,
      postCommunityUpdate,
      triggerRecurringAction,
      syncDemoDataToCloud,
      speakText,
      stopSpeaking,
      audioState,
      speechRate,
      setSpeechRate,
      ttsVoice,
      setTtsVoice,
      toast,
      showToast,
      dismissToast,
    }),
    [
      route,
      navigate,
      selectedTicketId,
      theme,
      toggleTheme,
      language,
      setLanguage,
      t,
      firebaseUser,
      isAuthReady,
      isCloudSynced,
      isOnline,
      isSyncing,
      pendingSyncItems,
      lastSyncedAt,
      syncPendingOfflineData,
      pushStatus,
      enableWebPushNotifications,
      disableWebPushNotifications,
      sendTestPushAlert,
      signInWithGoogle,
      signOutUser,
      enterPortalRole,
      userProfile,
      updateProfileDetails,
      updateAccessibilityPrefs,
      resetAccessibilityPrefs,
      complaints,
      crews,
      notifications,
      recurringZones,
      communityUpdates,
      officialRequests,
      activeOfficialRequest,
      upvotedIds,
      mapLastUpdatedAt,
      registerOfficialWithOtp,
      signInAsAdminOfficial,
      signInOfficialByEmail,
      approveOfficialRequest,
      rejectOfficialRequest,
      checkOfficialApprovalStatus,
      submitComplaint,
      approveComplaintAsLeader,
      rejectComplaintAsLeader,
      toggleUpvote,
      assignCrewToComplaint,
      addFieldCrew,
      updateWorkerProgress,
      verifyRepairDecision,
      citizenVerifyTicket,
      escalateOverdueTicket,
      simulateDeadlineExpiry,
      markAllNotificationsRead,
      markNotificationRead,
      postCommunityUpdate,
      triggerRecurringAction,
      syncDemoDataToCloud,
      speakText,
      stopSpeaking,
      audioState,
      speechRate,
      setSpeechRate,
      ttsVoice,
      setTtsVoice,
      toast,
      showToast,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
