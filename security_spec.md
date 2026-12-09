# Firestore Security Specification

## 1. Data Invariants
- Every document under `/users/{userId}` must belong to `request.auth.uid == userId`, verify `request.auth.token.email_verified == true`, contain only allowlisted non-PII fields (`uid`, `bestWave`, `totalKills`, `achievementsUnlocked`, optional `playerName` without `@`, `updatedAt`), and enforce server timestamp `request.time`.
- Every document under `/progression/{userId}` must belong to a verified non-anonymous registered account (`request.auth.uid == userId`, `email_verified == true`, `sign_in_provider != 'anonymous'`), enforce monotonic non-decreasing progress metrics within game plausibility bounds, never store `isAdmin` or bypass flags, and enforce `updatedAt == request.time`.
- Every document under `/userAchievements/{userId}` must belong to a verified non-anonymous registered account (`request.auth.uid == userId`), contain only allowlisted fields (`uid`, `version`, `metrics`, `unlockedIds`, `updatedAt`), validate all 13 bounded achievement metric keys monotonically, cap `unlockedIds` (`<= 64`), and enforce `updatedAt == request.time`.
- Every document under `/userDungeonSaves/{userId}` must belong to a verified non-anonymous registered account (`request.auth.uid == userId`), enforce bounded monotonic counters and arrays (`regionsCleared`, `discoveredEvolutions`, `discoveredRelics`, `bossesDefeated`), and enforce `updatedAt == request.time`.
- Every document under `/leaderboard/{userId}` must belong to a verified non-anonymous registered account (`request.auth.uid == userId`), contain zero PII (no `@` in `displayName`), enforce monotonic aggregate counters (`monstersSlain`, `totalDamageDealt`, `bestWave`, `matchesCount`), cap `processedRunIds` (`<= 50`), and enforce `updatedAt == request.time`.
- Every run deduplication sentinel under `/leaderboard/{userId}/processedRuns/{runId}` must belong to `request.auth.uid == userId`, validate `existsAfter(/databases/$(database)/documents/leaderboard/$(userId))`, be immutable create-only (`allow update, delete: if false;`, `allow list: if false;`), and enforce `recordedAt == request.time`.
- Every featured match snapshot under `/leaderboard/{userId}/runs/{runKey}` must pass the Master Gate (`exists(/databases/$(database)/documents/leaderboard/$(userId))`), use an allowlisted `runKey` (`monstersSlain`, `totalDamageDealt`, `bestWave`, `latest`), strictly validate bounded scalar stats and array lengths (`<= 12` spells/fusions/passives, `<= 24` items), and enforce `recordedAt == request.time`.
- `/appConfig/status` is readable by all (`allow get: if true`), non-listable, and writable exclusively by verified administrators (`isAdmin()`) with bounded `message` (`<= 160`) and `updatedAt == request.time`.
- `/admins/{userId}` can never be created, modified, or deleted by client SDK writes (`allow write: if false;`), preventing self-assigned admin escalation.
- Default safety net denies all other reads and writes (`match /{document=**} { allow read, write: if false; }`).

## 2. Adversarial Payloads Blocked
1. Unauthenticated read/write to `/users/u1`, `/progression/u1`, `/userAchievements/u1`, or `/userDungeonSaves/u1` -> PERMISSION_DENIED.
2. Unverified email write (`email_verified: false`) to `/users/u1`, `/progression/u1`, `/userAchievements/u1`, `/userDungeonSaves/u1`, or `/leaderboard/u1` -> PERMISSION_DENIED.
3. Anonymous user write (`sign_in_provider == 'anonymous'`) to `/progression/u1`, `/userAchievements/u1`, `/userDungeonSaves/u1`, or `/leaderboard/u1` -> PERMISSION_DENIED.
4. Cross-user read/write (`uid: u2` accessing `/users/u1`, `/progression/u1`, `/userAchievements/u1`, `/userDungeonSaves/u1`, or `/leaderboard/u1/runs/latest`) -> PERMISSION_DENIED.
5. Ghost field injection (`isAdmin: true`, `unlockedClasses: ["god_of_guardians"]`) on `/users/u1`, `/progression/u1`, `/userAchievements/u1`, `/userDungeonSaves/u1`, `/leaderboard/u1`, or `/leaderboard/u1/runs/latest` -> PERMISSION_DENIED.
6. Client write to `/admins/u1` (`{ uid: "u1", role: "admin" }`) -> PERMISSION_DENIED.
7. Client timestamp spoofing (`updatedAt != request.time` or `recordedAt != request.time`) -> PERMISSION_DENIED.
8. Oversized ID path (`userId.size() > 128` or special chars) or invalid `runKey` (`runs/hacked`) -> PERMISSION_DENIED.
9. Implausible or negative numeric stat injection (`bestWave: 9999` or decreasing counters/unlocked arrays in `/progression`, `/userAchievements`, `/userDungeonSaves`, or `/leaderboard`) -> PERMISSION_DENIED.
10. Orphaned featured run creation in `/leaderboard/u1/runs/latest` before `/leaderboard/u1` exists -> PERMISSION_DENIED.
11. Unbounded list query on `/users`, `/progression`, `/userAchievements`, `/userDungeonSaves`, `/admins`, or `/appConfig` -> PERMISSION_DENIED.
12. Non-admin write to `/appConfig/status` or spoofed admin email with `email_verified: false` -> PERMISSION_DENIED.

