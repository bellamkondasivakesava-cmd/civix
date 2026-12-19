import type { LanguageCode } from '../types';

export interface LanguageMeta {
  code: LanguageCode;
  shortLabel: string;
  nativeLabel: string;
  englishName: string;
  bcp47: string;
  sampleGreeting: string;
}

export const LANGUAGE_META: Record<LanguageCode, LanguageMeta> = {
  en: {
    code: 'en',
    shortLabel: 'EN',
    nativeLabel: 'English',
    englishName: 'English (India)',
    bcp47: 'en-IN',
    sampleGreeting:
      'Welcome to CivicFix AI. You can report civic issues by voice or photo in English, Telugu, or Hindi.',
  },
  te: {
    code: 'te',
    shortLabel: 'తెలుగు',
    nativeLabel: 'తెలుగు',
    englishName: 'Telugu',
    bcp47: 'te-IN',
    sampleGreeting:
      'సివిక్ ఫిక్స్ ఏఐ లో మీకు స్వాగతం. మీరు తెలుగు, హిందీ లేదా ఇంగ్లీష్ లో వాయిస్ లేదా ఫోటో ద్వారా ఫిర్యాదు నమోదు చేయవచ్చు.',
  },
  hi: {
    code: 'hi',
    shortLabel: 'हिंदी',
    nativeLabel: 'हिंदी',
    englishName: 'Hindi',
    bcp47: 'hi-IN',
    sampleGreeting:
      'सिविक फिक्स एआई में आपका स्वागत है। आप हिंदी, तेलुगु या अंग्रेजी में आवाज या फोटो द्वारा नागरिक शिकायत दर्ज कर सकते हैं।',
  },
};

export const LANGUAGE_LIST: LanguageMeta[] = [
  LANGUAGE_META.en,
  LANGUAGE_META.te,
  LANGUAGE_META.hi,
];

const DICTIONARY = {
  en: {
    // Common
    brandTagline: 'Smart Municipal Issue Resolution & Transparency Platform',
    backToHome: 'Back to CivicFix AI',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    reportIssue: 'Report Issue',
    voiceReport: 'Voice Report',
    cancel: 'Cancel',
    continueBtn: 'Continue',
    viewAll: 'View All',
    trackProblem: 'Track Problem',
    trackShort: 'Track →',
    languageChangedToast: 'Language switched to English.',

    // Navigation
    navCitizenPortal: 'Citizen Portal',
    navLocalLeader: 'Local Leader',
    navMunicipalOps: 'Municipal Ops',
    navHotspotMap: 'Hotspot Map',
    navTransparency: 'Transparency',
    navAccessibility: 'Accessibility',
    navDashboard: 'Dashboard',
    navReportIssue: 'Report Issue',
    navVoiceAssistant: 'Voice Report (తెలుగు/हिंदी/EN)',
    navCommunity: 'Community Hub',
    navTrackProgress: 'Track Progress',
    navNotifications: 'Notifications & Profile',
    navAccessibilityLang: 'Accessibility & Language',
    navEmergencyCenter: 'Emergency Alert Center',
    navLocalLeaderApproval: 'Local Leader Approval',
    navMunicipalCommand: 'Municipal Command',
    navFieldWorkerApp: 'Field Worker App',
    navCitizenWorkspace: 'Citizen Workspace',
    navCivicToolsPortals: 'Civic Tools & Portals',
    navCommandCenter: 'Command Center',
    navOfficialApprovals: 'Official Approvals',
    navAiVerification: 'AI Verification',
    navDepartmentsCrews: 'Departments & Crews',
    navRecurringMonitor: 'Recurring Monitor',
    navReportsAnalytics: 'Reports & Analytics',
    navOperationsIntel: 'Operations Intelligence',
    navConnectedPortals: 'Connected Portals',
    navLocalLeaderDesk: 'Local Leader Desk',
    navSyncFirestore: 'Sync Records to Firestore',
    navCloudSyncSignIn: 'Cloud Sync (Sign In)',

    // Landing Hero
    heroBadge: 'AI-Verified Smart City Infrastructure Platform',
    heroTitlePart1: 'Report Civic Issues in Seconds.',
    heroTitlePart2: 'Verify Repairs with Proof.',
    heroSubtitle:
      'CivicFix AI unites citizens, municipal command centers, and field crews with photo triage, Telugu/Hindi/English voice intake, predictive hotspot mapping, and before-and-after AI vision verification.',
    heroCtaReport: 'Report an Issue Now',
    heroCtaDashboard: 'Explore Live Dashboard',
    heroCtaVoice: 'Voice Report (తెలుగు / हिंदी / EN)',
    metricVerifiedRepairs: 'Verified Repairs',
    metricSlaCompliance: 'SLA Compliance',
    metricMedianResolution: 'Median Resolution',
    heroEmergencyBadge: 'Emergency Civic Alert',
    heroEmergencyTitle: 'Report Urgent Hazard',
    heroEmergencyDesc: 'Sinkholes, open manholes, live cables →',
    ecosystemKicker: 'Connected Civic Ecosystem',
    ecosystemHeading: 'Four Role-Tailored Workspaces, One Audit Trail',
    ecosystemSignInLink: 'Role Sign-In & Access Control',
    portalCitizenTitle: 'Citizen Portal',
    portalCitizenDesc:
      'Photo & voice issue reporting, ward hazard map, 6-stage tracking, and citizen repair sign-off.',
    portalCitizenCta: 'Open Citizen Portal',
    portalMunicipalTitle: 'Municipal Command',
    portalMunicipalDesc:
      'Citywide SLA intelligence, before/after AI verification, crew dispatch, and chronic zone audits.',
    portalMunicipalCta: 'Open Command Center',
    portalFieldTitle: 'Field Worker App',
    portalFieldDesc:
      'Mobile job queue for crews on the road with live progress sliders and geo-tagged completion uploads.',
    portalFieldCta: 'Open Field App',
    portalTransparencyTitle: 'Public Transparency',
    portalTransparencyDesc:
      'Anonymized open municipal ledger, predictive hotspot map, and real-time department benchmarks.',
    portalTransparencyCta: 'View Open Data',
    proofBadge: 'Proof-of-Work Civic Closure',
    proofHeading: 'No Ticket Closes Without Visual Proof',
    proofDesc:
      'Drag the comparison slider to inspect how Gemini Vision validates geo-tagged field crew uploads against the original citizen hazard photograph before citizen sign-off.',
    proofPoint1: 'GPS EXIF coordinate match verified within 2.1 meters',
    proofPoint2: 'Asphalt resurfacing & hazard elimination scored at 94%',
    proofPoint3: 'Final human-in-the-loop sign-off by official and citizen',
    proofBtnConsole: 'Inspect AI Verification Console',
    proofBtnAudit: 'View Audit Trail',
    voicesKicker: 'Citizen Voices',
    voicesHeading: 'Trusted Across Every Ward',
    faqKicker: 'Frequently Asked Questions',
    faqHeading: 'How CivicFix AI Works',

    // Citizen Dashboard
    welcomeBack: 'Welcome back',
    citizenDashSubtitle:
      'Civic Command • Live map updates, working period tracking, and verified repair proof',
    kpiActiveReports: 'Active Reports',
    kpiAwaitingLeader: 'awaiting leader check',
    kpiReadySignoff: 'Ready for Sign-off',
    kpiVerifiedResolved: 'Verified Resolved',
    kpiWithinPeriod: '92% within working period',
    kpiCommunityImpact: 'Community Impact',
    kpiNeighborsHelped: 'Neighbors helped',
    liveMapTitle: 'Live Auto-Updating Civic Map',
    liveMapSubtitle:
      'Pins update live as issues are reported, verified by Local Leaders, bypassed for emergencies, or resolved',
    fullHotspotMap: 'Full Hotspot Map →',
    filterAll: 'All',
    filterEmergency: 'Emergency Direct',
    filterPendingLeader: 'Pending Leader',
    filterActive: 'Active Work',
    spotlightTitle: 'Live Resolution Spotlight',
    spotlightCta: 'Inspect Before/After Proof & Sign Off',
    recentAlertsTitle: 'Recent Ward Alerts',
    trackedComplaintsTitle: 'Tracked Area Complaints & Working Periods',
    trackedComplaintsSub:
      'Shows Local Leader verification status, direct emergency bypass, and active working window',
    emergencyDirectAlert: 'Emergency Direct Alert',
    colTicket: 'Ticket',
    colIssueDept: 'Issue & Dept',
    colWorkingPeriod: 'Working Period',
    colApprovalRoute: 'Approval Route',
    colStatus: 'Status',
    colAction: 'Action',

    // Voice Assistant
    voicePageTitle: 'Multilingual Voice Report',
    voicePageSubtitle:
      'Speak naturally in Telugu (తెలుగు), Hindi (हिंदी), or English — live voice capture, audio transcription & automatic complaint drafting',
    voiceSpokenLang: 'Voice & Report Language',
    voiceModeLive: 'Live Speech-to-Text',
    voiceModeAudio: 'Record Audio (AI Transcribe)',
    voiceTapToSpeak: 'Tap Microphone to Speak',
    voiceListening: 'Listening... Tap to Stop',
    voiceRecordingAudio: 'Recording Audio... Tap to Stop & Transcribe',
    voiceTranscribing: 'Transcribing voice with Gemini AI...',
    voiceMicHint:
      'Speak freely in Telugu, Hindi, or English — or pick a quick sample below to test instantly',
    voiceQuickSamples: 'Quick Voice Samples',
    voiceTranscriptLabel: 'Captured Voice Transcript',
    voiceTranscriptPlaceholder:
      'Tap the microphone above and speak your civic problem in Telugu, Hindi, or English...',
    voicePlayReadout: 'Listen',
    voiceClear: 'Clear',
    voiceGpsTitle: 'Attach Live GPS Location (Optional)',
    voiceDetectGps: 'Detect My GPS',
    voiceLocatingGps: 'Locating...',
    voiceBuildDraftBtn: 'Translate & Build Official Complaint Draft',
    voiceBuildingDraft: 'Translating & Structuring Ticket...',
    voicePreviewTitle: 'Structured Complaint Preview',
    voiceReadyBadge: 'Ready to Submit',
    voiceAwaitingTitle: 'Awaiting Voice Report',
    voiceAwaitingDesc:
      'Speak in Telugu, Hindi, or English and tap “Translate & Build Official Complaint Draft” to generate a verified municipal ticket.',
    voiceNativeConfirmLabel: 'Confirmation Summary (Your Language)',
    voicePlayConfirm: 'Read Aloud',
    voiceFieldTitle: 'Official Ticket Title',
    voiceFieldEnglishDesc: 'Translated Municipal Description (English)',
    voiceFieldCategory: 'Category',
    voiceFieldDepartment: 'Department',
    voiceFieldWard: 'Ward',
    voiceFieldPriority: 'Priority',
    voiceFieldAddress: 'Extracted Location / Landmark',
    voiceConfirmNote: 'Review and edit any field before submitting',
    voiceSubmitBtn: 'Confirm & Submit Voice Report',
    voiceSubmitting: 'Submitting...',

    // Smart Complaint Reporting
    reportPageTitle: 'Smart Complaint Reporting',
    reportPageSubtitle:
      'Capture photo evidence, speak in Telugu/Hindi/English, lock real GPS, and route your ticket',
    reportStep1: '1. Hazard Photo Evidence',
    reportStep2: '2. Real Map & Live GPS Lock',
    reportStep3: '3. Issue Details & Severity',
    reportStep3Sub: 'All AI and voice suggestions remain fully editable before you submit.',
    reportSnapTitle: 'Snap or Upload Issue Photo',
    reportOpenCamera: 'Open Camera',
    reportUploadImage: 'Upload Image',
    reportAnalyzeAi: 'Analyze & Auto-Classify with AI',
    reportAnalyzingAi: 'Analyzing with Gemini Vision...',
    reportDetectGps: 'Detect My GPS',
    reportLocatingGps: 'Locating...',
    reportWardLabel: 'Municipal Ward',
    reportDeptLabel: 'Auto-Routed Dept',
    reportAddressLabel: 'Landmark / Street Address',
    reportCategoryLabel: 'Civic Category',
    reportUrgencyLabel: 'Urgency Level',
    reportHeadlineLabel: 'Issue Headline',
    reportHeadlinePlaceholder: 'e.g., Deep pothole near Metro Pillar 42 causing bike skids',
    reportDescLabel: 'Detailed Observation',
    reportDescPlaceholder:
      'Describe exact dimensions, traffic or pedestrian safety risk, and how long it has been present...',
    reportVoiceDictate: 'Speak Description',
    reportVoiceStop: 'Stop Listening',
    reportWorkingPeriodLabel: 'Expected Working Period',
    reportSubmitBtn: 'Submit Official Complaint',
    reportSubmittingBtn: 'Submitting Ticket...',

    // Auth & Official Approval
    authGatewaySub: 'Role-Based Civic Access Gateway',
    authHeroTitle: 'Verified Identity for Transparent Civic Action',
    authSelectRole: 'Select Your Civic Role',
    authSelectRoleSub: 'Choose the workspace that matches your civic responsibility.',
    authAdminRequired: 'Administrator Approval Required',
    authCheckStatus: 'Check Approval Status',
    authCheckingStatus: 'Checking Approval Status...',
    authApprovalsTitle: 'Official Approvals',
    authApprovalsSub:
      'Review Email OTP-verified Government Official requests and grant Municipal Command access',

    // Accessibility
    accPageTitle: 'Accessibility & Language Settings',
    accPageSubtitle:
      'WCAG AAA inclusive controls — high contrast, scalable text, voice readouts, and Telugu / Hindi / English localization',
    accResetDefaults: 'Reset Defaults',
    accSavePrefs: 'Save Preferences',
    accLivePreview: 'Live Accessibility Preview',
    accInclusiveHeading: 'Inclusive Civic Access for Every Citizen',
    accTestReadout: 'Test Audio Readout',
    accRegionalHeading: 'Website & Voice Language (Telugu / Hindi / English)',
    accRegionalSub:
      'Changes the website interface, voice recognition, speech readouts, and citizen alerts immediately',
  },

  te: {
    // Common
    brandTagline: 'స్మార్ట్ మున్సిపల్ సమస్య పరిష్కారం & పారదర్శకత వేదిక',
    backToHome: 'సివిక్‌ఫిక్స్ AI కు తిరిగి వెళ్ళండి',
    signIn: 'సైన్ ఇన్',
    signOut: 'సైన్ అవుట్',
    reportIssue: 'ఫిర్యాదు చేయండి',
    voiceReport: 'వాయిస్ ఫిర్యాదు',
    cancel: 'రద్దు చేయండి',
    continueBtn: 'కొనసాగండి',
    viewAll: 'అన్నీ చూడండి',
    trackProblem: 'సమస్యను ట్రాక్ చేయండి',
    trackShort: 'ట్రాక్ →',
    languageChangedToast: 'భాష తెలుగులోకి మార్చబడింది.',

    // Navigation
    navCitizenPortal: 'పౌర పోర్టల్',
    navLocalLeader: 'స్థానిక నాయకుడు',
    navMunicipalOps: 'మున్సిపల్ కార్యాలయం',
    navHotspotMap: 'హాట్‌స్పాట్ మ్యాప్',
    navTransparency: 'పారదర్శకత',
    navAccessibility: 'యాక్సెసిబిలిటీ',
    navDashboard: 'డాష్‌బోర్డ్',
    navReportIssue: 'ఫిర్యాదు నమోదు',
    navVoiceAssistant: 'వాయిస్ ఫిర్యాదు (తెలుగు)',
    navCommunity: 'కమ్యూనిటీ హబ్',
    navTrackProgress: 'పురోగతి ట్రాకింగ్',
    navNotifications: 'నోటిఫికేషన్లు & ప్రొఫైల్',
    navAccessibilityLang: 'భాష & యాక్సెసిబిలిటీ',
    navEmergencyCenter: 'అత్యవసర హెచ్చరిక కేంద్రం',
    navLocalLeaderApproval: 'స్థానిక నాయకుడి ఆమోదం',
    navMunicipalCommand: 'మున్సిపల్ కమాండ్',
    navFieldWorkerApp: 'ఫీల్డ్ వర్కర్ యాప్',
    navCitizenWorkspace: 'పౌర సేవలు',
    navCivicToolsPortals: 'పౌర సాధనాలు & పోర్టల్స్',
    navCommandCenter: 'కమాండ్ సెంటర్',
    navOfficialApprovals: 'అధికారుల ఆమోదాలు',
    navAiVerification: 'AI ధృవీకరణ',
    navDepartmentsCrews: 'విభాగాలు & బృందాలు',
    navRecurringMonitor: 'పునరావృత సమస్యలు',
    navReportsAnalytics: 'నివేదికలు & విశ్లేషణ',
    navOperationsIntel: 'ఆపరేషన్స్ ఇంటెలిజెన్స్',
    navConnectedPortals: 'అనుసంధాన పోర్టల్స్',
    navLocalLeaderDesk: 'స్థానిక నాయకుడి డెస్క్',
    navSyncFirestore: 'క్లౌడ్‌కు సింక్ చేయండి',
    navCloudSyncSignIn: 'క్లౌడ్ సింక్ (సైన్ ఇన్)',

    // Landing Hero
    heroBadge: 'AI-ధృవీకరించబడిన స్మార్ట్ సిటీ మౌలిక సదుపాయాల వేదిక',
    heroTitlePart1: 'సెకన్లలో పౌర సమస్యలను నివేదించండి.',
    heroTitlePart2: 'ఆధారాలతో మరమ్మత్తులను నిర్ధారించండి.',
    heroSubtitle:
      'సివిక్‌ఫిక్స్ AI పౌరులు, మున్సిపల్ అధికారులు మరియు ఫీల్డ్ సిబ్బందిని ఫోటో విశ్లేషణ, తెలుగు/హిందీ/ఇంగ్లీష్ వాయిస్ ఫిర్యాదు, లైవ్ మ్యాప్ మరియు AI ఫోటో ధృవీకరణతో అనుసంధానిస్తుంది.',
    heroCtaReport: 'ఇప్పుడే ఫిర్యాదు చేయండి',
    heroCtaDashboard: 'లైవ్ డాష్‌బోర్డ్ చూడండి',
    heroCtaVoice: 'వాయిస్ ఫిర్యాదు (తెలుగు / हिंदी / EN)',
    metricVerifiedRepairs: 'ధృవీకరించబడిన మరమ్మత్తులు',
    metricSlaCompliance: 'సకాలంలో పరిష్కారం',
    metricMedianResolution: 'సగటు పరిష్కార సమయం',
    heroEmergencyBadge: 'అత్యవసర పౌర హెచ్చరిక',
    heroEmergencyTitle: 'తక్షణ ప్రమాదాన్ని నివేదించండి',
    heroEmergencyDesc: 'గుంతలు, తెరిచిన మ్యాన్‌హోల్స్, తెగిన విద్యుత్ తీగలు →',
    ecosystemKicker: 'అనుసంధాన పౌర వ్యవస్థ',
    ecosystemHeading: 'నాలుగు ప్రత్యేక పోర్టల్స్, ఒకే పారదర్శక ఆడిట్ రికార్డు',
    ecosystemSignInLink: 'రోల్ సైన్-ఇన్ & యాక్సెస్ కంట్రోల్',
    portalCitizenTitle: 'పౌర పోర్టల్',
    portalCitizenDesc:
      'ఫోటో మరియు వాయిస్ ఫిర్యాదులు, వార్డు మ్యాప్, 6-దశల ట్రాకింగ్ మరియు మరమ్మత్తు నిర్ధారణ.',
    portalCitizenCta: 'పౌర పోర్టల్ తెరవండి',
    portalMunicipalTitle: 'మున్సిపల్ కమాండ్',
    portalMunicipalDesc:
      'నగరవ్యాప్త SLA పర్యవేక్షణ, ముందు/తర్వాత AI ధృవీకరణ, సిబ్బంది కేటాయింపు మరియు వార్డు ఆడిట్లు.',
    portalMunicipalCta: 'కమాండ్ సెంటర్ తెరవండి',
    portalFieldTitle: 'ఫీల్డ్ వర్కర్ యాప్',
    portalFieldDesc:
      'ఫీల్డ్ సిబ్బంది కోసం మొబైల్ జాబ్ క్యూ, లైవ్ ప్రోగ్రెస్ అప్‌డేట్ మరియు GPS ఫోటో అప్‌లోడ్.',
    portalFieldCta: 'ఫీల్డ్ యాప్ తెరవండి',
    portalTransparencyTitle: 'ప్రజా పారదర్శకత',
    portalTransparencyDesc:
      'అందరికీ అందుబాటులో ఉన్న ఓపెన్ మున్సిపల్ డేటా, హాట్‌స్పాట్ మ్యాప్ మరియు విభాగాల పనితీరు.',
    portalTransparencyCta: 'ఓపెన్ డేటా చూడండి',
    proofBadge: 'ఆధారాలతో సమస్య పరిష్కారం',
    proofHeading: 'ఫోటో ఆధారం లేకుండా ఏ ఫిర్యాదు మూసివేయబడదు',
    proofDesc:
      'పౌరుడు పంపిన ముందు ఫోటోతో ఫీల్డ్ సిబ్బంది పంపిన మరమ్మత్తు తర్వాత ఫోటోను Gemini Vision ఎలా సరిపోల్చుతుందో స్లైడర్‌ను జరిపి చూడండి.',
    proofPoint1: '2.1 మీటర్ల లోపల GPS EXIF లొకేషన్ ఖచ్చితమైన ధృవీకరణ',
    proofPoint2: 'రోడ్డు మరమ్మత్తు నాణ్యతకు 94% AI నిర్ధారణ స్కోరు',
    proofPoint3: 'అధికారి మరియు పౌరుడి తుది ఆమోదంతోనే టికెట్ మూసివేత',
    proofBtnConsole: 'AI ధృవీకరణ కన్సోల్ చూడండి',
    proofBtnAudit: 'ఆడిట్ రికార్డు చూడండి',
    voicesKicker: 'పౌరుల అభిప్రాయాలు',
    voicesHeading: 'ప్రతి వార్డులో ప్రజల నమ్మకం',
    faqKicker: 'తరచుగా అడిగే ప్రశ్నలు',
    faqHeading: 'సివిక్‌ఫిక్స్ AI ఎలా పనిచేస్తుంది',

    // Citizen Dashboard
    welcomeBack: 'స్వాగతం',
    citizenDashSubtitle:
      'పౌర కమాండ్ • లైవ్ మ్యాప్ అప్‌డేట్లు, పని కాలపరిమితి ట్రాకింగ్ మరియు ధృవీకరించబడిన మరమ్మత్తు ఆధారాలు',
    kpiActiveReports: 'చలామణిలో ఉన్న ఫిర్యాదులు',
    kpiAwaitingLeader: 'నాయకుడి తనిఖీ కోసం వేచి ఉన్నాయి',
    kpiReadySignoff: 'మీ ఆమోదం కోసం సిద్ధం',
    kpiVerifiedResolved: 'పరిష్కారమైన సమస్యలు',
    kpiWithinPeriod: '92% నిర్ణీత సమయంలో పూర్తి',
    kpiCommunityImpact: 'కమ్యూనిటీ మద్దతు',
    kpiNeighborsHelped: 'పొరుగువారి ఓట్లు',
    liveMapTitle: 'లైవ్ ఆటో-అప్‌డేటింగ్ సివిక్ మ్యాప్',
    liveMapSubtitle:
      'ఫిర్యాదు నమోదు, స్థానిక నాయకుడి ఆమోదం, అత్యవసర బైపాస్ లేదా పరిష్కారం జరిగిన వెంటనే పిన్స్ అప్‌డేట్ అవుతాయి',
    fullHotspotMap: 'పూర్తి హాట్‌స్పాట్ మ్యాప్ →',
    filterAll: 'అన్నీ',
    filterEmergency: 'తక్షణ అత్యవసరం',
    filterPendingLeader: 'నాయకుడి పెండింగ్',
    filterActive: 'పని జరుగుతోంది',
    spotlightTitle: 'లైవ్ పరిష్కార స్థితి',
    spotlightCta: 'ముందు/తర్వాత ఫోటోలు చూసి ఆమోదించండి',
    recentAlertsTitle: 'ఇటీవలి వార్డు హెచ్చరికలు',
    trackedComplaintsTitle: 'వార్డు ఫిర్యాదులు & పని కాలపరిమితులు',
    trackedComplaintsSub:
      'స్థానిక నాయకుడి ధృవీకరణ, అత్యవసర డైరెక్ట్ రూటింగ్ మరియు పని సమయ వివరాలు',
    emergencyDirectAlert: 'అత్యవసర డైరెక్ట్ అలర్ట్',
    colTicket: 'టికెట్',
    colIssueDept: 'సమస్య & విభాగం',
    colWorkingPeriod: 'పని కాలపరిమితి',
    colApprovalRoute: 'ఆమోద మార్గం',
    colStatus: 'స్థితి',
    colAction: 'చర్య',

    // Voice Assistant
    voicePageTitle: 'బహుభాషా వాయిస్ ఫిర్యాదు (తెలుగు)',
    voicePageSubtitle:
      'తెలుగు, హిందీ లేదా ఇంగ్లీష్ లో సహజంగా మాట్లాడండి — AI వెంటనే అనువదించి అధికారిక ఫిర్యాదు సిద్ధం చేస్తుంది',
    voiceSpokenLang: 'వాయిస్ & ఫిర్యాదు భాష',
    voiceModeLive: 'లైవ్ స్పీచ్-టు-టెక్స్ట్',
    voiceModeAudio: 'ఆడియో రికార్డ్ (AI ట్రాన్స్‌క్రైబ్)',
    voiceTapToSpeak: 'మాట్లాడటానికి మైక్రోఫోన్ నొక్కండి',
    voiceListening: 'వింటోంది... ఆపడానికి నొక్కండి',
    voiceRecordingAudio: 'ఆడియో రికార్డ్ అవుతోంది... ఆపి ట్రాన్స్‌క్రైబ్ చేయడానికి నొక్కండి',
    voiceTranscribing: 'Gemini AI మీ వాయిస్‌ను టెక్స్ట్‌గా మారుస్తోంది...',
    voiceMicHint:
      'తెలుగు, హిందీ లేదా ఇంగ్లీష్ లో స్పష్టంగా మాట్లాడండి — లేదా తక్షణ పరీక్ష కోసం క్రింది ఉదాహరణను ఎంచుకోండి',
    voiceQuickSamples: 'త్వరిత వాయిస్ ఉదాహరణలు',
    voiceTranscriptLabel: 'నమోదైన వాయిస్ టెక్స్ట్',
    voiceTranscriptPlaceholder:
      'పై మైక్రోఫోన్ నొక్కి మీ సమస్యను తెలుగు, హిందీ లేదా ఇంగ్లీష్ లో చెప్పండి...',
    voicePlayReadout: 'వినండి',
    voiceClear: 'క్లియర్',
    voiceGpsTitle: 'లైవ్ GPS లొకేషన్ జత చేయండి (ఐచ్ఛికం)',
    voiceDetectGps: 'నా GPS గుర్తించు',
    voiceLocatingGps: 'గుర్తిస్తోంది...',
    voiceBuildDraftBtn: 'అనువదించి అధికారిక ఫిర్యాదు సిద్ధం చేయండి',
    voiceBuildingDraft: 'అనువదించి టికెట్ సిద్ధం చేస్తోంది...',
    voicePreviewTitle: 'ఫిర్యాదు ప్రివ్యూ',
    voiceReadyBadge: 'సమర్పించడానికి సిద్ధం',
    voiceAwaitingTitle: 'వాయిస్ ఫిర్యాదు కోసం వేచి ఉంది',
    voiceAwaitingDesc:
      'తెలుగు, హిందీ లేదా ఇంగ్లీష్ లో మాట్లాడి “అనువదించి అధికారిక ఫిర్యాదు సిద్ధం చేయండి” బటన్ నొక్కండి.',
    voiceNativeConfirmLabel: 'నిర్ధారణ సారాంశం (మీ భాషలో)',
    voicePlayConfirm: 'వినిపించండి',
    voiceFieldTitle: 'అధికారిక టికెట్ శీర్షిక',
    voiceFieldEnglishDesc: 'అనువదించబడిన మున్సిపల్ వివరణ (ఇంగ్లీష్)',
    voiceFieldCategory: 'వర్గం',
    voiceFieldDepartment: 'విభాగం',
    voiceFieldWard: 'వార్డు',
    voiceFieldPriority: 'ప్రాధాన్యత',
    voiceFieldAddress: 'గుర్తించిన చిరునామా / ల్యాండ్‌మార్క్',
    voiceConfirmNote: 'సమర్పించే ముందు వివరాలను సరిచూసుకోండి',
    voiceSubmitBtn: 'నిర్ధారించి వాయిస్ ఫిర్యాదు సమర్పించండి',
    voiceSubmitting: 'సమర్పిస్తోంది...',

    // Smart Complaint Reporting
    reportPageTitle: 'స్మార్ట్ ఫిర్యాదు నమోదు',
    reportPageSubtitle:
      'ఫోటో తీయండి, తెలుగు/హిందీ/ఇంగ్లీష్ లో మాట్లాడండి, రియల్ GPS లాక్ చేసి ఫిర్యాదు పంపండి',
    reportStep1: '1. సమస్య ఫోటో ఆధారం',
    reportStep2: '2. రియల్ మ్యాప్ & లైవ్ GPS లొకేషన్',
    reportStep3: '3. సమస్య వివరాలు & తీవ్రత',
    reportStep3Sub: 'సమర్పించే ముందు AI మరియు వాయిస్ సూచనలను మీరు మార్చుకోవచ్చు.',
    reportSnapTitle: 'ఫోటో తీయండి లేదా అప్‌లోడ్ చేయండి',
    reportOpenCamera: 'కెమెరా తెరవండి',
    reportUploadImage: 'ఫోటో అప్‌లోడ్',
    reportAnalyzeAi: 'AI తో విశ్లేషించి వర్గీకరించండి',
    reportAnalyzingAi: 'Gemini Vision విశ్లేషిస్తోంది...',
    reportDetectGps: 'నా GPS గుర్తించు',
    reportLocatingGps: 'గుర్తిస్తోంది...',
    reportWardLabel: 'మున్సిపల్ వార్డు',
    reportDeptLabel: 'కేటాయించిన విభాగం',
    reportAddressLabel: 'చిరునామా / ల్యాండ్‌మార్క్',
    reportCategoryLabel: 'సమస్య వర్గం',
    reportUrgencyLabel: 'అత్యవసర స్థాయి',
    reportHeadlineLabel: 'సమస్య శీర్షిక',
    reportHeadlinePlaceholder: 'ఉదా: మెట్రో పిల్లర్ 42 దగ్గర పెద్ద గుంత',
    reportDescLabel: 'వివరమైన సమాచారం',
    reportDescPlaceholder: 'సమస్య పరిమాణం, ప్రయాణికుల భద్రత ప్రమాదం మరియు ఎంత కాలంగా ఉందో వివరించండి...',
    reportVoiceDictate: 'మాట్లాడి నమోదు చేయండి',
    reportVoiceStop: 'వాయిస్ ఆపండి',
    reportWorkingPeriodLabel: 'అంచనా పని కాలపరిమితి',
    reportSubmitBtn: 'అధికారిక ఫిర్యాదు సమర్పించండి',
    reportSubmittingBtn: 'టికెట్ సమర్పిస్తోంది...',

    // Auth & Official Approval
    authGatewaySub: 'రోల్ ఆధారిత పౌర యాక్సెస్ గేట్‌వే',
    authHeroTitle: 'పారదర్శక పౌర సేవల కోసం ధృవీకరించబడిన గుర్తింపు',
    authSelectRole: 'మీ పౌర పాత్రను ఎంచుకోండి',
    authSelectRoleSub: 'మీ బాధ్యతకు సరిపోయే పోర్టల్‌ను ఎంచుకోండి.',
    authAdminRequired: 'అడ్మినిస్ట్రేటర్ ఆమోదం అవసరం',
    authCheckStatus: 'ఆమోద స్థితిని తనిఖీ చేయండి',
    authCheckingStatus: 'స్థితిని తనిఖీ చేస్తోంది...',
    authApprovalsTitle: 'అధికారుల ఆమోదాలు',
    authApprovalsSub:
      'ఇమెయిల్ OTP ధృవీకరించబడిన ప్రభుత్వ అధికారుల అభ్యర్థనలను సమీక్షించి ఆమోదించండి',

    // Accessibility
    accPageTitle: 'యాక్సెసిబిలిటీ & భాష సెట్టింగ్‌లు',
    accPageSubtitle:
      'WCAG AAA నియంత్రణలు — హై కాంట్రాస్ట్, పెద్ద అక్షరాలు, వాయిస్ రీడౌట్ మరియు తెలుగు / హిందీ / ఇంగ్లీష్ భాషలు',
    accResetDefaults: 'డిఫాల్ట్‌కు రీసెట్ చేయండి',
    accSavePrefs: 'సెట్టింగ్‌లను సేవ్ చేయండి',
    accLivePreview: 'లైవ్ యాక్సెసిబిలిటీ ప్రివ్యూ',
    accInclusiveHeading: 'ప్రతి పౌరుడికి సులభమైన డిజిటల్ సేవలు',
    accTestReadout: 'వాయిస్ రీడౌట్ పరీక్షించండి',
    accRegionalHeading: 'వెబ్‌సైట్ & వాయిస్ భాష (తెలుగు / हिंदी / English)',
    accRegionalSub: 'వెబ్‌సైట్ ఇంటర్‌ఫేస్, వాయిస్ గుర్తింపు మరియు పౌర హెచ్చరికలను వెంటనే మారుస్తుంది',
  },

  hi: {
    // Common
    brandTagline: 'स्मार्ट नगर निगम समस्या समाधान और पारदर्शिता मंच',
    backToHome: 'सिविकफिक्स AI पर वापस जाएं',
    signIn: 'साइन इन',
    signOut: 'साइन आउट',
    reportIssue: 'शिकायत दर्ज करें',
    voiceReport: 'वॉइस शिकायत',
    cancel: 'रद्द करें',
    continueBtn: 'जारी रखें',
    viewAll: 'सभी देखें',
    trackProblem: 'समस्या ट्रैक करें',
    trackShort: 'ट्रैक →',
    languageChangedToast: 'भाषा हिंदी में बदल दी गई है।',

    // Navigation
    navCitizenPortal: 'नागरिक पोर्टल',
    navLocalLeader: 'स्थानीय नेता',
    navMunicipalOps: 'नगर निगम संचालन',
    navHotspotMap: 'हॉटस्पॉट मैप',
    navTransparency: 'पारदर्शिता',
    navAccessibility: 'सुगम्यता',
    navDashboard: 'डैशबोर्ड',
    navReportIssue: 'शिकायत दर्ज करें',
    navVoiceAssistant: 'वॉइस शिकायत (हिंदी)',
    navCommunity: 'कम्युनिटी हब',
    navTrackProgress: 'प्रगति ट्रैक करें',
    navNotifications: 'सूचनाएं और प्रोफ़ाइल',
    navAccessibilityLang: 'भाषा और सुगम्यता',
    navEmergencyCenter: 'आपातकालीन अलर्ट केंद्र',
    navLocalLeaderApproval: 'स्थानीय नेता अनुमोदन',
    navMunicipalCommand: 'नगर निगम कमांड',
    navFieldWorkerApp: 'फील्ड वर्कर ऐप',
    navCitizenWorkspace: 'नागरिक कार्यक्षेत्र',
    navCivicToolsPortals: 'नागरिक उपकरण और पोर्टल',
    navCommandCenter: 'कमांड सेंटर',
    navOfficialApprovals: 'अधिकारी अनुमोदन',
    navAiVerification: 'AI सत्यापन',
    navDepartmentsCrews: 'विभाग और टीमें',
    navRecurringMonitor: 'दोहराई जाने वाली समस्याएं',
    navReportsAnalytics: 'रिपोर्ट और विश्लेषण',
    navOperationsIntel: 'संचालन बुद्धिमत्ता',
    navConnectedPortals: 'जुड़े हुए पोर्टल',
    navLocalLeaderDesk: 'स्थानीय नेता डेस्क',
    navSyncFirestore: 'क्लाउड में सिंक करें',
    navCloudSyncSignIn: 'क्लाउड सिंक (साइन इन)',

    // Landing Hero
    heroBadge: 'AI-सत्यापित स्मार्ट सिटी इन्फ्रास्ट्रक्चर प्लेटफॉर्म',
    heroTitlePart1: 'सेकंडों में नागरिक समस्याएं दर्ज करें।',
    heroTitlePart2: 'प्रमाण के साथ मरम्मत सत्यापित करें।',
    heroSubtitle:
      'सिविकफिक्स AI नागरिकों, नगर निगम कमांड सेंटर और फील्ड टीमों को फोटो विश्लेषण, हिंदी/तेलुगु/अंग्रेजी वॉइस रिपोर्ट, लाइव मैप और पहले-व-बाद के AI सत्यापन से जोड़ता है।',
    heroCtaReport: 'अभी शिकायत दर्ज करें',
    heroCtaDashboard: 'लाइव डैशबोर्ड देखें',
    heroCtaVoice: 'वॉइस शिकायत (हिंदी / తెలుగు / EN)',
    metricVerifiedRepairs: 'सत्यापित मरम्मत',
    metricSlaCompliance: 'समय पर समाधान',
    metricMedianResolution: 'औसत समाधान समय',
    heroEmergencyBadge: 'आपातकालीन नागरिक अलर्ट',
    heroEmergencyTitle: 'तत्काल खतरे की रिपोर्ट करें',
    heroEmergencyDesc: 'गड्ढे, खुले मैनहोल, टूटे बिजली के तार →',
    ecosystemKicker: 'एकीकृत नागरिक प्रणाली',
    ecosystemHeading: 'चार भूमिका-आधारित पोर्टल, एक पारदर्शी ऑडिट रिकॉर्ड',
    ecosystemSignInLink: 'रोल साइन-इन और एक्सेस कंट्रोल',
    portalCitizenTitle: 'नागरिक पोर्टल',
    portalCitizenDesc:
      'फोटो और वॉइस शिकायत, वार्ड मैप, 6-चरणीय ट्रैकिंग और नागरिक मरम्मत स्वीकृति।',
    portalCitizenCta: 'नागरिक पोर्टल खोलें',
    portalMunicipalTitle: 'नगर निगम कमांड',
    portalMunicipalDesc:
      'शहर-व्यापी SLA निगरानी, पहले/बाद का AI सत्यापन, टीम आवंटन और वार्ड ऑडिट।',
    portalMunicipalCta: 'कमांड सेंटर खोलें',
    portalFieldTitle: 'फील्ड वर्कर ऐप',
    portalFieldDesc:
      'फील्ड टीम के लिए मोबाइल कार्य सूची, लाइव प्रगति अपडेट और GPS फोटो अपलोड।',
    portalFieldCta: 'फील्ड ऐप खोलें',
    portalTransparencyTitle: 'सार्वजनिक पारदर्शिता',
    portalTransparencyDesc:
      'खुला नगर निगम लेजर, हॉटस्पॉट मैप और रीयल-टाइम विभाग प्रदर्शन।',
    portalTransparencyCta: 'ओपन डेटा देखें',
    proofBadge: 'प्रमाण के साथ समस्या समाधान',
    proofHeading: 'फोटो प्रमाण के बिना कोई शिकायत बंद नहीं होती',
    proofDesc:
      'स्लाइडर को खिसकाकर देखें कि Gemini Vision कैसे नागरिक की मूल फोटो और फील्ड टीम की मरम्मत के बाद की GPS फोटो का मिलान करता है।',
    proofPoint1: '2.1 मीटर के भीतर GPS EXIF स्थान का सटीक सत्यापन',
    proofPoint2: 'सड़क मरम्मत गुणवत्ता का 94% AI सत्यापन स्कोर',
    proofPoint3: 'अधिकारी और नागरिक की अंतिम स्वीकृति के बाद ही टिकट बंद',
    proofBtnConsole: 'AI सत्यापन कंसोल देखें',
    proofBtnAudit: 'ऑडिट ट्रेल देखें',
    voicesKicker: 'नागरिकों की आवाज',
    voicesHeading: 'हर वार्ड का भरोसा',
    faqKicker: 'अक्सर पूछे जाने वाले प्रश्न',
    faqHeading: 'सिविकफिक्स AI कैसे काम करता है',

    // Citizen Dashboard
    welcomeBack: 'स्वागत है',
    citizenDashSubtitle:
      'नागरिक कमांड • लाइव मैप अपडेट, कार्य अवधि ट्रैकिंग और सत्यापित मरम्मत प्रमाण',
    kpiActiveReports: 'सक्रिय शिकायतें',
    kpiAwaitingLeader: 'नेता जांच की प्रतीक्षा में',
    kpiReadySignoff: 'आपकी स्वीकृति के लिए तैयार',
    kpiVerifiedResolved: 'सत्यापित समाधान',
    kpiWithinPeriod: '92% कार्य अवधि के भीतर पूर्ण',
    kpiCommunityImpact: 'सामुदायिक समर्थन',
    kpiNeighborsHelped: 'पड़ोसियों का समर्थन',
    liveMapTitle: 'लाइव ऑटो-अपडेटिंग सिविक मैप',
    liveMapSubtitle:
      'शिकायत दर्ज होने, स्थानीय नेता द्वारा सत्यापन, आपातकालीन बाईपास या समाधान पर पिन तुरंत अपडेट होते हैं',
    fullHotspotMap: 'पूरा हॉटस्पॉट मैप →',
    filterAll: 'सभी',
    filterEmergency: 'आपातकालीन सीधा रूट',
    filterPendingLeader: 'नेता लंबित',
    filterActive: 'कार्य जारी',
    spotlightTitle: 'लाइव समाधान स्थिति',
    spotlightCta: 'पहले/बाद के प्रमाण देखें और स्वीकृत करें',
    recentAlertsTitle: 'हालिया वार्ड अलर्ट',
    trackedComplaintsTitle: 'ट्रैक की गई शिकायतें और कार्य अवधि',
    trackedComplaintsSub:
      'स्थानीय नेता सत्यापन, आपातकालीन सीधा बाईपास और सक्रिय कार्य समय दिखाता है',
    emergencyDirectAlert: 'आपातकालीन सीधा अलर्ट',
    colTicket: 'टिकट',
    colIssueDept: 'समस्या और विभाग',
    colWorkingPeriod: 'कार्य अवधि',
    colApprovalRoute: 'अनुमोदन मार्ग',
    colStatus: 'स्थिति',
    colAction: 'कार्रवाई',

    // Voice Assistant
    voicePageTitle: 'बहुभाषी वॉइस शिकायत (हिंदी)',
    voicePageSubtitle:
      'हिंदी, तेलुगु या अंग्रेजी में स्वाभाविक रूप से बोलें — लाइव वॉइस कैप्चर, ऑडियो ट्रांसक्रिप्शन और स्वचालित शिकायत ड्राफ्ट',
    voiceSpokenLang: 'वॉइस और रिपोर्ट भाषा',
    voiceModeLive: 'लाइव स्पीच-टू-टेक्स्ट',
    voiceModeAudio: 'ऑडियो रिकॉर्ड (AI ट्रांसक्राइब)',
    voiceTapToSpeak: 'बोलने के लिए माइक्रोफोन दबाएं',
    voiceListening: 'सुन रहा है... रोकने के लिए दबाएं',
    voiceRecordingAudio: 'ऑडियो रिकॉर्ड हो रहा है... रोककर ट्रांसक्राइब करने के लिए दबाएं',
    voiceTranscribing: 'Gemini AI आपकी आवाज को टेक्स्ट में बदल रहा है...',
    voiceMicHint:
      'हिंदी, तेलुगु या अंग्रेजी में बोलें — या तुरंत परीक्षण के लिए नीचे दिया गया नमूना चुनें',
    voiceQuickSamples: 'त्वरित वॉइस नमूने',
    voiceTranscriptLabel: 'कैप्चर किया गया वॉइस टेक्स्ट',
    voiceTranscriptPlaceholder:
      'ऊपर माइक्रोफोन दबाएं और अपनी समस्या हिंदी, तेलुगु या अंग्रेजी में बोलें...',
    voicePlayReadout: 'सुनें',
    voiceClear: 'साफ़ करें',
    voiceGpsTitle: 'लाइव GPS लोकेशन जोड़ें (वैकल्पिक)',
    voiceDetectGps: 'मेरा GPS पहचानें',
    voiceLocatingGps: 'खोज रहा है...',
    voiceBuildDraftBtn: 'अनुवाद करें और आधिकारिक शिकायत ड्राफ्ट बनाएं',
    voiceBuildingDraft: 'अनुवाद और टिकट तैयार हो रहा है...',
    voicePreviewTitle: 'शिकायत पूर्वावलोकन',
    voiceReadyBadge: 'सबमिट करने के लिए तैयार',
    voiceAwaitingTitle: 'वॉइस शिकायत की प्रतीक्षा है',
    voiceAwaitingDesc:
      'हिंदी, तेलुगु या अंग्रेजी में बोलें और “अनुवाद करें और आधिकारिक शिकायत ड्राफ्ट बनाएं” बटन दबाएं।',
    voiceNativeConfirmLabel: 'पुष्टि सारांश (आपकी भाषा में)',
    voicePlayConfirm: 'सुनकर जांचें',
    voiceFieldTitle: 'आधिकारिक टिकट शीर्षक',
    voiceFieldEnglishDesc: 'अनुवादित नगर निगम विवरण (अंग्रेजी)',
    voiceFieldCategory: 'श्रेणी',
    voiceFieldDepartment: 'विभाग',
    voiceFieldWard: 'वार्ड',
    voiceFieldPriority: 'प्राथमिकता',
    voiceFieldAddress: 'पहचाना गया स्थान / लैंडमार्क',
    voiceConfirmNote: 'सबमिट करने से पहले विवरण की जांच करें',
    voiceSubmitBtn: 'पुष्टि करें और वॉइस शिकायत सबमिट करें',
    voiceSubmitting: 'सबमिट हो रहा है...',

    // Smart Complaint Reporting
    reportPageTitle: 'स्मार्ट शिकायत रिपोर्टिंग',
    reportPageSubtitle:
      'फोटो अपलोड करें, हिंदी/तेलुगु/अंग्रेजी में बोलें, वास्तविक GPS लॉक करें और टिकट भेजें',
    reportStep1: '1. समस्या का फोटो प्रमाण',
    reportStep2: '2. रियल मैप और लाइव GPS लोकेशन',
    reportStep3: '3. समस्या विवरण और गंभीरता',
    reportStep3Sub: 'सबमिट करने से पहले AI और वॉइस सुझाव पूरी तरह संपादन योग्य हैं।',
    reportSnapTitle: 'फोटो खींचें या अपलोड करें',
    reportOpenCamera: 'कैमरा खोलें',
    reportUploadImage: 'फोटो अपलोड करें',
    reportAnalyzeAi: 'AI से विश्लेषण और वर्गीकरण करें',
    reportAnalyzingAi: 'Gemini Vision विश्लेषण कर रहा है...',
    reportDetectGps: 'मेरा GPS पहचानें',
    reportLocatingGps: 'खोज रहा है...',
    reportWardLabel: 'नगर निगम वार्ड',
    reportDeptLabel: 'स्वचालित विभाग',
    reportAddressLabel: 'पता / लैंडमार्क',
    reportCategoryLabel: 'नागरिक श्रेणी',
    reportUrgencyLabel: 'गंभीरता स्तर',
    reportHeadlineLabel: 'समस्या शीर्षक',
    reportHeadlinePlaceholder: 'उदा: मेट्रो पिलर 42 के पास गहरा गड्ढा',
    reportDescLabel: 'विस्तृत विवरण',
    reportDescPlaceholder: 'समस्या का आकार, सुरक्षा जोखिम और यह कितने समय से है बताएं...',
    reportVoiceDictate: 'बोलकर लिखें',
    reportVoiceStop: 'सुनना रोकें',
    reportWorkingPeriodLabel: 'अपेक्षित कार्य अवधि',
    reportSubmitBtn: 'आधिकारिक शिकायत सबमिट करें',
    reportSubmittingBtn: 'टिकट सबमिट हो रहा है...',

    // Auth & Official Approval
    authGatewaySub: 'भूमिका-आधारित नागरिक एक्सेस गेटवे',
    authHeroTitle: 'पारदर्शी नागरिक सेवा के लिए सत्यापित पहचान',
    authSelectRole: 'अपनी नागरिक भूमिका चुनें',
    authSelectRoleSub: 'अपनी जिम्मेदारी के अनुसार कार्यक्षेत्र चुनें।',
    authAdminRequired: 'प्रशासक अनुमोदन आवश्यक',
    authCheckStatus: 'अनुमोदन स्थिति जांचें',
    authCheckingStatus: 'स्थिति जांची जा रही है...',
    authApprovalsTitle: 'अधिकारी अनुमोदन',
    authApprovalsSub:
      'ईमेल OTP सत्यापित सरकारी अधिकारियों के अनुरोधों की समीक्षा करें और एक्सेस स्वीकृत करें',

    // Accessibility
    accPageTitle: 'सुगम्यता और भाषा सेटिंग्स',
    accPageSubtitle:
      'WCAG AAA नियंत्रण — हाई कंट्रास्ट, बड़ा टेक्स्ट, वॉइस रीडआउट और हिंदी / तेलुगु / अंग्रेजी भाषाएं',
    accResetDefaults: 'डिफ़ॉल्ट रीसेट करें',
    accSavePrefs: 'सेटिंग्स सहेजें',
    accLivePreview: 'लाइव सुगम्यता पूर्वावलोकन',
    accInclusiveHeading: 'हर नागरिक के लिए सुलभ डिजिटल सेवा',
    accTestReadout: 'ऑडियो रीडआउट जांचें',
    accRegionalHeading: 'वेबसाइट और वॉइस भाषा (हिंदी / తెలుగు / English)',
    accRegionalSub: 'वेबसाइट इंटरफ़ेस, वॉइस पहचान और नागरिक अलर्ट तुरंत बदलता है',
  },
} as const;

export type TranslationKey = keyof typeof DICTIONARY.en;

export function getTranslations(lang: LanguageCode) {
  return DICTIONARY[lang] || DICTIONARY.en;
}

const STATUS_MAP: Record<LanguageCode, Record<string, string>> = {
  en: {},
  te: {
    'Pending Local Leader': 'నాయకుడి ఆమోదం పెండింగ్',
    'Routed to Department': 'విభాగానికి పంపబడింది',
    Submitted: 'నమోదైంది',
    'Under Review': 'సమీక్షలో ఉంది',
    Assigned: 'సిబ్బందికి కేటాయించబడింది',
    'Work Started': 'పని ప్రారంభమైంది',
    'In Progress': 'పని జరుగుతోంది',
    'Verification Ready': 'ధృవీకరణకు సిద్ధం',
    Resolved: 'పరిష్కారమైంది',
    Reopened: 'తిరిగి తెరవబడింది',
    Rejected: 'తిరస్కరించబడింది',
  },
  hi: {
    'Pending Local Leader': 'स्थानीय नेता के पास लंबित',
    'Routed to Department': 'विभाग को भेजा गया',
    Submitted: 'दर्ज किया गया',
    'Under Review': 'समीक्षाधीन',
    Assigned: 'टीम को आवंटित',
    'Work Started': 'कार्य शुरू',
    'In Progress': 'प्रगति पर',
    'Verification Ready': 'सत्यापन के लिए तैयार',
    Resolved: 'समाधान हो गया',
    Reopened: 'पुनः खोला गया',
    Rejected: 'अस्वीकृत',
  },
};

const PRIORITY_MAP: Record<LanguageCode, Record<string, string>> = {
  en: {},
  te: {
    Low: 'తక్కువ',
    Medium: 'మధ్యస్థం',
    High: 'అధికం',
    Emergency: 'అత్యవసరం',
  },
  hi: {
    Low: 'कम',
    Medium: 'मध्यम',
    High: 'उच्च',
    Emergency: 'आपातकाल',
  },
};

const CATEGORY_MAP: Record<LanguageCode, Record<string, string>> = {
  en: {},
  te: {
    'Road & Pothole': 'రోడ్డు & గుంతలు',
    'Drainage & Water': 'డ్రైనేజీ & నీరు',
    'Streetlight Failure': 'వీధి దీపాల లోపం',
    'Electrical Hazard': 'విద్యుత్ ప్రమాదం',
    'Waste & Sanitation': 'చెత్త & పారిశుద్ధ్యం',
    'Open Manhole': 'తెరిచిన మ్యాన్‌హోల్',
  },
  hi: {
    'Road & Pothole': 'सड़क और गड्ढे',
    'Drainage & Water': 'नाली और पानी',
    'Streetlight Failure': 'स्ट्रीटलाइट खराबी',
    'Electrical Hazard': 'बिजली का खतरा',
    'Waste & Sanitation': 'कचरा और स्वच्छता',
    'Open Manhole': 'खुला मैनहोल',
  },
};

const DEPARTMENT_MAP: Record<LanguageCode, Record<string, string>> = {
  en: {},
  te: {
    'Roads & Bridges': 'రోడ్లు & వంతెనలు',
    'Roads & Highways Engineering': 'రోడ్లు & రహదారుల ఇంజనీరింగ్',
    'Water & Drainage': 'నీరు & డ్రైనేజీ',
    'Electrical & Streetlights': 'విద్యుత్ & వీధి దీపాలు',
    'Sanitation & Parks': 'పారిశుద్ధ్యం & పార్కులు',
  },
  hi: {
    'Roads & Bridges': 'सड़क और पुल',
    'Roads & Highways Engineering': 'सड़क और राजमार्ग अभियांत्रिकी',
    'Water & Drainage': 'जल और जल निकासी',
    'Electrical & Streetlights': 'विद्युत और स्ट्रीटलाइट',
    'Sanitation & Parks': 'स्वच्छता और उद्यान',
  },
};

export function translateStatus(status: string, lang: LanguageCode): string {
  return STATUS_MAP[lang]?.[status] || status;
}

export function translatePriority(priority: string, lang: LanguageCode): string {
  return PRIORITY_MAP[lang]?.[priority] || priority;
}

export function translateCategory(category: string, lang: LanguageCode): string {
  return CATEGORY_MAP[lang]?.[category] || category;
}

export function translateDepartment(dept: string, lang: LanguageCode): string {
  return DEPARTMENT_MAP[lang]?.[dept] || dept;
}
