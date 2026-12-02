# AquaGuard Firestore Security Specification

## 1. Data Invariants
1. **Owner Isolation (Users)**: A `users/{userId}` document contains PII (`email`, `displayName`) and may only be read, created, updated, or deleted by the authenticated user whose `request.auth.uid == userId`. Collection listing on `/users` is strictly denied (`allow list: if false`).
2. **Owner Isolation (Water Samples)**: Every `waterSamples/{sampleId}` document must declare `userId == request.auth.uid`. Reads (`get` and `list`), updates, and deletes are strictly restricted to documents where `resource.data.userId == request.auth.uid`.
3. **Immutable Ownership & Timestamps**: On update, `uid`/`userId` and `createdAt` must remain identical to existing values, and `updatedAt` must equal `request.time`. On create, `createdAt` and `updatedAt` must equal `request.time`.
4. **Numeric Domain Integrity**: Physical water parameters (`ph` 0–14, `turbidity` 0–1000, `dissolvedOxygen` 0–25, `tds` 0–5000, `conductivity` 0–10000, `temperature` -5–60, `overallScore` 0–100) are strictly bounded in security rules.
5. **Strict Key Allowlisting**: Ghost/shadow fields and privileged fields (`isAdmin`, `verified`) are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/waterSamples/sample1` with `auth == null`.
2. **Cross-User Get**: Read `/users/otherUid` as `aliceUid`.
3. **Blanket User List**: List `/users` as `aliceUid`.
4. **Query Scraping Without Owner Filter**: List `/waterSamples` without `where('userId', '==', auth.uid)`.
5. **Identity Spoofing on Create**: Create `/waterSamples/s1` with `userId: "bobUid"` while signed in as `aliceUid`.
6. **Privilege Escalation Role**: Create `/users/aliceUid` with `role: "admin"`.
7. **Shadow / Ghost Field Injection**: Create `/waterSamples/s1` with valid fields plus `isAdmin: true`.
8. **Invalid Document ID Poisoning**: Create `/waterSamples/invalid$id!with*badchars` or >128 chars.
9. **Out-of-Bounds Parameter Poisoning**: Create `/waterSamples/s1` with `ph: 42` or `overallScore: 999`.
10. **Client Timestamp Forgery**: Create `/waterSamples/s1` with client-supplied past timestamp instead of `serverTimestamp()`.
11. **Immutable Field Tampering on Update**: Update `/waterSamples/s1` attempting to mutate `userId`, `createdAt`, or `overallScore`.
12. **Unbounded Array / String DoS**: Create `/waterSamples/s1` with `locationName` of 5,000 characters or `recommendations` list of 50 items.
