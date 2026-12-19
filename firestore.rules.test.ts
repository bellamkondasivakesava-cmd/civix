/**
 * CivicFix AI — Firestore Security Rules Verification Matrix
 * Documents expected ALLOW / DENY assertions for all Dirty Dozen vectors.
 */

export interface SecurityRuleAssertion {
  id: string;
  actor: 'anonymous' | 'citizen-a' | 'citizen-b' | 'admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'ALLOW' | 'DENY';
  rationale: string;
}

export const SECURITY_RULE_ASSERTIONS: SecurityRuleAssertion[] = [
  {
    id: 'DD-01',
    actor: 'anonymous',
    operation: 'get',
    path: '/users/citizen-a',
    expected: 'DENY',
    rationale: 'Unauthenticated clients cannot read private user profiles.',
  },
  {
    id: 'DD-02',
    actor: 'citizen-a',
    operation: 'create',
    path: '/users/citizen-a',
    expected: 'DENY',
    rationale: 'Non-admin citizen cannot self-assign role: official on profile creation.',
  },
  {
    id: 'DD-03',
    actor: 'citizen-a',
    operation: 'list',
    path: '/users',
    expected: 'DENY',
    rationale: 'Only verified municipal admins may list user profiles.',
  },
  {
    id: 'DD-04',
    actor: 'citizen-b',
    operation: 'update',
    path: '/users/citizen-a/notifications/notif-1',
    expected: 'DENY',
    rationale: 'Users cannot mutate another citizen’s personal notifications.',
  },
  {
    id: 'DD-05',
    actor: 'citizen-a',
    operation: 'create',
    path: '/complaints/CF-2026-99999',
    expected: 'DENY',
    rationale: 'Citizen cannot spoof reporterId to citizen-b on complaint creation.',
  },
  {
    id: 'DD-06',
    actor: 'citizen-a',
    operation: 'update',
    path: '/complaints/CF-2026-00125',
    expected: 'DENY',
    rationale: 'Citizen cannot inflate upvoteCount by +50 or without atomic /upvotes/{uid} write.',
  },
  {
    id: 'DD-07',
    actor: 'citizen-b',
    operation: 'update',
    path: '/complaints/CF-2026-00125',
    expected: 'ALLOW',
    rationale: 'Verified citizen can atomically increment upvoteCount by +1 with /upvotes/citizen-b.',
  },
  {
    id: 'DD-08',
    actor: 'citizen-a',
    operation: 'update',
    path: '/complaints/CF-2026-00125',
    expected: 'ALLOW',
    rationale: 'Original reporter can confirm sign-off (Verification Ready -> Resolved).',
  },
  {
    id: 'DD-09',
    actor: 'citizen-b',
    operation: 'update',
    path: '/complaints/CF-2026-00125',
    expected: 'DENY',
    rationale: 'Non-admin cannot overwrite assignedCrewId or aiConfidence fields.',
  },
  {
    id: 'DD-10',
    actor: 'admin',
    operation: 'delete',
    path: '/complaints/CF-2026-00125/auditLogs/evt-125-1',
    expected: 'DENY',
    rationale: 'Municipal audit logs are strictly append-only even for admins.',
  },
  {
    id: 'DD-11',
    actor: 'citizen-a',
    operation: 'create',
    path: '/crews/crew-99',
    expected: 'DENY',
    rationale: 'Only verified municipal admins may manage field crew rosters.',
  },
  {
    id: 'DD-12',
    actor: 'admin',
    operation: 'create',
    path: '/admins/another-uid',
    expected: 'DENY',
    rationale: 'Admin registry documents are read-only from client SDKs.',
  },
];
