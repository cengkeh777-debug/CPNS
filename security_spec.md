# Security Specification — CPNS Master AI

## Data Invariants
1. **Owner-Only PII Isolation**: Candidate profiles (`/users/{userId}`) contain email addresses and are readable/writable strictly by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) or a verified administrator. Blanket `list` queries on `/users` by candidates are forbidden.
2. **Master Gate & Subcollection Sync**: Progress (`/users/{userId}/progress/{moduleId}`) and CAT results (`/users/{userId}/catResults/{resultId}`) require the parent `/users/{userId}` document to exist (`exists(...)`), and enforce `userId == request.auth.uid` matching path `{userId}`.
3. **Immutable Audit & Exam Records**: CAT simulation results (`catResults`) cannot be modified after creation by candidates (`allow update: if false;` except admin correction) to preserve authentic score history.
4. **Strict Timestamps & No Shadow Fields**: All `createdAt` and `updatedAt` fields must equal `request.time`. All documents enforce `keys().hasAll(...) && keys().hasOnly(...)` and bounded string lengths.
5. **No Self-Assigned Admin Roles**: Candidates cannot create or modify `/admins/{userId}`. Only the bootstrapped verified admin (`cengkeh777@gmail.com`) or an existing admin can manage `/admins`.

## Dirty Dozen Payloads (Verified Denied)
1. Unauthenticated read/write to `/users/uid1`.
2. Unverified email (`email_verified: false`) attempting write to `/users/uid1`.
3. Cross-user read on `/users/uid2` by `uid1`.
4. Blanket `list` on `/users` by non-admin candidate.
5. Shadow field injection (`{ isAdmin: true }` or `{ isPremium: true }`) on `/users/uid1`.
6. Forged `uid` mismatch (`{ uid: "other" }` inside `/users/uid1`).
7. Oversized `displayName` (>100 chars) or `targetInstansi` (>120 chars).
8. Path ID poisoning (`/users/bad$id!`).
9. Orphaned progress write to `/users/uid1/progress/mod1` when `/users/uid1` does not exist.
10. Client-forged timestamp (`createdAt: "2020-01-01"`) instead of `request.time`.
11. Candidate updating a `catResults` score after submission.
12. Candidate creating `/admins/uid1` to self-promote.
