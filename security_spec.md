# SimuLab Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}`, `/users/{userId}/customLabs/{labId}`, and `/users/{userId}/quizRecords/{recordId}` belongs strictly to `userId` (`request.auth.uid == userId`).
2. **Verified Email on Writes**: Standard writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: `/users/{userId}` holds `email`. Blanket `list` queries are disabled (`allow list: if false`) and `get` is strictly owner-only.
4. **Master Gate**: Subcollection operations under `/users/{userId}/...` verify parent ownership via path check and `exists(/databases/$(database)/documents/users/$(userId))` on creates to avoid orphaned sub-records.
5. **Immutable Identity & Server Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be forged or altered after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Bounded Strings, Hex Colors & Lists**: Every string has strict `.size()` limits, color strings match `^#[0-9a-fA-F]{6}$`, `flasks` has size 4, `steps` has size 1–8, and `completedIds`/`favoriteIds` have max size 40.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Cross-user profile read**: User B attempts `get /users/userA`.
2. **Profile list scraping**: Any signed-in user attempts `list /users`.
3. **UID spoofing on create**: User A creates `/users/userA` with `uid: "userB"`.
4. **Ghost field shadow injection**: User A updates `/users/userA` adding `isAdmin: true`.
5. **Client timestamp forgery**: User A creates `/users/userA/customLabs/lab1` with `createdAt: "2020-01-01"`.
6. **Unbounded XP poison**: User A updates `/users/userA` setting `xp: 999999999` or negative `xp: -50`.
7. **ID poisoning**: User A creates `/users/userA/customLabs/bad$id!...` or 300-char doc ID.
8. **Orphaned custom lab**: Unregistered user creates `/users/ghost/customLabs/lab1` when `/users/ghost` does not exist.
9. **Owner override in subcollection**: User A creates `/users/userA/customLabs/lab1` with `ownerId: "userB"`.
10. **Oversized list/flasks injection**: User A saves a lab with `flasks` containing 500 elements.
11. **Invalid color string injection**: User A saves a lab with `wallTint: "javascript:alert(1)"`.
12. **Unverified email write**: User A with `email_verified: false` attempts to write to `/users/userA`.

## 3. Verification Check Matrix
All 12 attack vectors are explicitly blocked in `firestore.rules` via `isVerifiedOwner()`, `isValidId()`, `isValidUserProfile()`, `isValidCustomLab()`, `isValidQuizRecord()`, strict `hasAll`/`hasOnly` keys, `affectedKeys().hasOnly(...)`, `exists()` parent gate, and `request.time` equality.
