export type AppRoute =
  | 'landing'
  | 'auth'
  | 'citizen-dashboard'
  | 'report-issue'
  | 'voice-assistant'
  | 'community'
  | 'track-progress'
  | 'notifications-profile'
  | 'accessibility'
  | 'local-leader'
  | 'official-pending'
  | 'official-approvals'
  | 'municipal-dashboard'
  | 'ai-verification'
  | 'departments'
  | 'recurring-monitor'
  | 'reports-analytics'
  | 'field-worker'
  | 'emergency-center'
  | 'hotspot-map'
  | 'transparency';

export type UserRole = 'citizen' | 'leader' | 'official' | 'worker';

export type OfficialApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface OfficialApprovalRequest {
  id: string;
  applicantUid: string;
  fullName: string;
  email: string;
  department: string;
  badgeId: string;
  otpVerified: boolean;
  status: OfficialApprovalStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type LanguageCode = 'en' | 'te' | 'hi';

export type ComplaintPriority = 'Emergency' | 'High' | 'Medium' | 'Low';

export type ComplaintStatus =
  | 'Submitted'
  | 'Pending Local Leader'
  | 'Under Review'
  | 'Routed to Department'
  | 'Assigned'
  | 'Work Started'
  | 'In Progress'
  | 'Verification Ready'
  | 'Resolved'
  | 'Reopened'
  | 'Rejected';

export type LeaderApprovalStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Bypassed (Emergency)';

export type AiOutcome =
  | 'Pending'
  | 'Verified'
  | 'Needs Manual Review'
  | 'Suspicious'
  | 'Not Resolved';

export type AuditEventType =
  | 'submitted'
  | 'triaged'
  | 'leader_approved'
  | 'leader_rejected'
  | 'emergency_bypass'
  | 'assigned'
  | 'checkin'
  | 'completed'
  | 'verified'
  | 'reopened'
  | 'emergency';

export interface AuditEvent {
  id: string;
  complaintId: string;
  actorId: string;
  title: string;
  detail: string;
  eventType: AuditEventType;
  timestampLabel: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  ward: string;
  address: string;
  lat: number;
  lng: number;
  department: string;
  assignedCrewId?: string;
  assignedCrewName?: string;
  completionProgress: number;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  aiConfidence: number;
  aiOutcome: AiOutcome;
  aiExplanation: string;
  upvoteCount: number;
  groupedReportCount: number;
  isEmergency: boolean;
  bypassedLeader: boolean;
  leaderApprovalStatus: LeaderApprovalStatus;
  leaderApprovedBy?: string;
  leaderApprovedAt?: string;
  leaderRemarks?: string;
  workingPeriodHours: number;
  workingPeriodLabel: string;
  workStartedAt?: string;
  targetCompletionAt?: string;
  reporterId: string;
  reporterName?: string;
  createdAt: string;
  updatedAt: string;
  slaRemainingLabel?: string;
  estimatedEta?: string;
  escalationLevel?: 0 | 1 | 2;
  escalatedTo?: string;
  escalatedAt?: string;
  escalationReason?: string;
  contractorPaymentHold?: boolean;
  auditLogs?: AuditEvent[];
}

export interface FieldCrew {
  id: string;
  crewCode: string;
  leadName: string;
  department: string;
  ward: string;
  slaScore: number;
  status: 'On Site' | 'Emergency' | 'En Route' | 'Available';
  assignedTicket: string;
  updatedAt: string;
}

export interface UserNotification {
  id: string;
  userId: string;
  category: 'Emergency Alert' | 'Ready for Review' | 'Community' | 'System';
  title: string;
  body: string;
  read: boolean;
  timeAgo: string;
  createdAt: string;
  relatedTicketId?: string;
}

export interface AccessibilityPrefs {
  preferredLanguage: LanguageCode;
  highContrast: boolean;
  textScale: 100 | 115 | 130;
  reduceMotion: boolean;
  voiceFirst: boolean;
  audioReadouts: boolean;
  simplifiedDensity: boolean;
  hazardAudioChime: boolean;
  smsFallback: boolean;
}

export interface UserProfile extends AccessibilityPrefs {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  ward: string;
  department?: string;
  badgeId?: string;
  approvalStatus?: OfficialApprovalStatus;
  isAdminOfficial?: boolean;
  badge?: string;
  alertChannels?: string;
  photoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringZone {
  id: string;
  code: string;
  ward: string;
  title: string;
  description: string;
  repeatCount: number;
  repeatSpendLabel: string;
  repeatSpendLakhs: number;
  severity: 'Critical' | 'High' | 'Medium';
  actionLabel: string;
  actionTaken?: boolean;
  department: string;
}

export interface ContractorWatch {
  id: string;
  name: string;
  department: string;
  failRate: number;
  status: 'Flagged' | 'Review' | 'Monitored';
  activeContracts: number;
}

export interface CommunityUpdate {
  id: string;
  author: string;
  authorRole: string;
  initials: string;
  avatarTone: 'blue' | 'purple' | 'green' | 'amber';
  timeAgo: string;
  message: string;
  ward: string;
}

export interface HotspotPrediction {
  id: string;
  rank: number;
  title: string;
  ward: string;
  category: string;
  riskPercent: number;
  tag: 'Model Prediction' | 'Confirmed Cluster';
  detail: string;
  lat: number;
  lng: number;
  linkedComplaintId?: string;
}
