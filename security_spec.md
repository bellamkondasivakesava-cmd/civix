# CivicFix AI — Firestore Security Specification

## 1. Data Invariants & Access Matrix
- **Default Deny**: Any unmatched path or operation is denied by default.
- **Email Verification**: All state-mutating writes require `isSignedIn()` and `request.auth.token.email_verified == true`.
- **Trusted Admin Registry**:
  - Bootstrapped admin: `maheshnelluri5557@gmail.com` (`email_verified == true`) OR document presence in `/admins/{uid}`.
  - `/admins/{userId}` allows `get` only for `isOwner(userId)` or `isAdmin()`, and denies all client `list`, `create`, `update`, `delete`.
- **PII Isolation (`/users/{userId}`, `/users/{userId}/notifications/{notificationId}`, `/users/{userId}/fcmTokens/{tokenId}`)**:
  - Only `isOwner(userId)` or `isAdmin()` may read/write.
  - Listing `/users` is restricted strictly to `isAdmin()`.
  - FCM device registration tokens in `/users/{userId}/fcmTokens/{tokenId}` are strictly scoped to the verified token owner or admin (`isValidFcmToken`), preventing token hijacking or cross-user push spoofing.
  - Non-admin users creating a profile may only set `role == 'citizen'`; non-admins cannot mutate `role`, `uid`, or `createdAt` on update.
- **Civic Complaints (`/complaints/{complaintId}`)**:
  - Readable by signed-in users (`allow get, list: if isSignedIn();`) without storing sensitive reporter contact PII in complaint docs.
  - Creation requires `isVerifiedUser()`, valid schema, `reporterId == request.auth.uid`, initial `status` in `['Submitted', 'Under Review']`, `upvoteCount == 1`, `groupedReportCount == 1`, `completionProgress == 0`.
  - Updates are strictly action-scoped using `affectedKeys().hasOnly(...)`:
    1. **Citizen Upvote Increment**: Any verified user may increment `upvoteCount` by exactly `+1` iff `existsAfter(/databases/$(database)/documents/complaints/$(complaintId)/upvotes/$(request.auth.uid))` and `!exists(...)` before.
    2. **Citizen Sign-off / Reopen**: Reporter may transition `status` from `'Verification Ready'` to `'Resolved'` or `'Reopened'` (terminal `'Resolved'` complaints cannot be silently modified without explicit reopen or admin override).
    3. **Municipal Official / Admin Management**: Admin may assign crews, update `completionProgress`, `afterPhotoUrl`, `aiConfidence`, `aiOutcome`, `aiExplanation`, and `status`.
  - Immutables (`reporterId`, `ticketNumber`, `createdAt`) cannot be altered after creation.
- **Verified Upvotes (`/complaints/{complaintId}/upvotes/{userId}`)**:
  - Document ID must equal `request.auth.uid`.
  - Create only once (`!exists` prior), verified user, coupled with atomic complaint `upvoteCount` increment via `getAfter`.
  - Immutable (no updates; delete denied or admin-only).
- **Immutable Audit Logs (`/complaints/{complaintId}/auditLogs/{eventId}`)**:
  - Append-only (`create` by reporter or admin with `actorId == request.auth.uid`), strictly `allow update, delete: if false;`.
- **Field Crews (`/crews/{crewId}`)**:
  - Readable by signed-in portal users; create/update/delete restricted strictly to `isAdmin()`.

## 2. Dirty Dozen Attack Vectors (Must All Be Denied)
1. Unauthenticated read of `/users/{uid}` or `/complaints/{id}`.
2. Citizen attempting to set `role: 'official'` during profile creation or profile update.
3. Citizen attempting to list all `/users` documents to harvest emails.
4. Citizen modifying another user's `/users/{otherUid}/notifications/{id}`.
5. Spoofing `reporterId` to another user's UID when creating a complaint.
6. Injecting arbitrary extra fields or oversized strings (>1200 chars) into `/complaints/{id}`.
7. Inflating `upvoteCount` by `+100` in a single update or without creating an atomic `/upvotes/{uid}` record.
8. Double-voting on `/complaints/{id}/upvotes/{uid}`.
9. Non-admin modifying `assignedCrewId`, `aiConfidence`, or `aiOutcome` on a complaint.
10. Deleting or altering an existing `/complaints/{id}/auditLogs/{eventId}` record.
11. Non-admin creating or deleting documents in `/crews/{crewId}` or `/admins/{uid}`.
12. Passing malformed path traversal or invalid IDs (e.g., `../admin`) as document IDs.
