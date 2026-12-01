# EUGO CareerPulse Security Specification (Phase 0)

## 1. Data Invariants
1. **Opportunity Integrity**: Only verified administrators (`isAdmin()`) may create, edit, verify, or delete `/opportunities/{opportunityId}` documents. All visitors can read verified/published opportunities.
2. **PII & Profile Isolation**: `/users/{userId}` contains private academic metrics and email addresses. Only the owning user (`request.auth.uid == userId`) or an administrator may read or update that profile. Users cannot list other users' profiles (`allow list: if isAdmin()`).
3. **Zero Privilege Escalation**: A newly registered user can only create `/users/{userId}` with `role == 'student'`. Users cannot change their own `role` field (`incoming().role == existing().role`). Only an admin can write to `/admins/{userId}` or update a user's `role`.
4. **Application & Notification Ownership**: `/applications/{applicationId}` and `/notifications/{notificationId}` must strictly match `userId == request.auth.uid` on both read (`get`, `list`) and write (`create`, `update`, `delete`), except admins who may read/manage records for moderation.
5. **Temporal & Immutable Field Integrity**: `createdAt` must equal `request.time` on creation and never change on update. `updatedAt` must equal `request.time` on both creation and update. `uid` / `userId` / `createdBy` cannot be altered after creation.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Job Write**: Anonymous user attempts `create` on `/opportunities/hack-job` -> Rejected by `isAdmin()`.
2. **Student Job Verification Spoof**: Signed-in student attempts `update` on `/opportunities/job-1` setting `verified: true` -> Rejected by `isAdmin()`.
3. **Self-Assigned Admin Role on Signup**: New user creates `/users/{uid}` with `role: "admin"` -> Rejected by `incoming().role == 'student'`.
4. **Role Escalation Update**: Student updates `/users/{uid}` changing `role` from `"student"` to `"admin"` -> Rejected by `incoming().role == existing().role`.
5. **Cross-User PII Read**: Signed-in User A attempts `get` on `/users/{userB}` -> Rejected by `isOwner(userId) || isAdmin()`.
6. **User Directory Scraping**: Signed-in student runs `list` on `/users` -> Rejected by `allow list: if isAdmin()`.
7. **Shadow Field Injection on Profile**: User A creates `/users/{userA}` with extra field `isSuperUser: true` -> Rejected by `hasOnly(...)`.
8. **Application Ownership Spoofing**: User A creates `/applications/app-1` with `userId: userB` -> Rejected by `incoming().userId == request.auth.uid`.
9. **Cross-User Application List**: User A queries `/applications` without `where('userId', '==', userA)` -> Rejected by `allow list` checking `resource.data.userId == request.auth.uid`.
10. **Terminal State Bypass on Application**: User updates `/applications/app-1` after `stage == 'Selected'` without admin override -> Rejected by terminal lock unless admin. (Note: Wait — let's check if users should be allowed to edit/update/delete their own application tracker stage freely if they accidentally clicked Selected/Rejected! In an application tracker, users might correct a mistake or delete an entry, OR if terminal state locking is enforced, let's document clearly that users can move between stages or delete, OR enforce terminal locking with clear UI warning. Better yet: allow user updates to `stage`, `notes`, `appliedDate`, `updatedAt` while locking `userId`, `opportunityId`, `createdAt`, and blocking arbitrary fields!)
11. **Oversized Document ID Poisoning**: Client attempts `create` on `/applications/{200-char-id}` -> Rejected by `isValidId()`.
12. **Unverified Email Spoofing Admin**: Unverified token (`email_verified: false`) with admin email attempts write on `/opportunities/job-1` -> Rejected by `request.auth.token.email_verified == true`.
