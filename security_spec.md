# Firestore Security Specification

## 1. Data Invariants
- Every document under `/users/{userId}` must belong to `request.auth.uid == userId`, verify `request.auth.token.email_verified == true`, contain only allowlisted non-PII fields (`uid`, `bestWave`, `totalKills`, `achievementsUnlocked`, `updatedAt`), and enforce server timestamp `request.time`.
- `/admins/{userId}` can never be created, modified, or deleted by client SDK writes (`allow write: if false;`), preventing self-assigned admin escalation.
- Default safety net denies all other reads and writes (`match /{document=**} { allow read, write: if false; }`).

## 2. Adversarial Payloads Blocked
1. Unauthenticated read/write to `/users/u1` -> PERMISSION_DENIED.
2. Unverified email write (`email_verified: false`) to `/users/u1` -> PERMISSION_DENIED.
3. Cross-user read/write (`uid: u2` accessing `/users/u1`) -> PERMISSION_DENIED.
4. Ghost field injection (`{ uid, bestWave, totalKills, achievementsUnlocked, updatedAt, isAdmin: true }`) -> PERMISSION_DENIED.
5. Client write to `/admins/u1` (`{ uid: "u1", role: "admin" }`) -> PERMISSION_DENIED.
6. Client timestamp spoofing (`updatedAt != request.time`) -> PERMISSION_DENIED.
7. Oversized ID path (`userId.size() > 128` or special chars) -> PERMISSION_DENIED.
8. Negative numeric stat injection (`bestWave: -5`) -> PERMISSION_DENIED.
9. Identity mutation on update (`uid` changed) -> PERMISSION_DENIED.
10. Unbounded list query on `/users` -> PERMISSION_DENIED (`allow list: if false`).
11. Unbounded list query on `/admins` -> PERMISSION_DENIED (`allow list: if false`).
12. Spoofed admin email with `email_verified: false` -> PERMISSION_DENIED.
