# Zomshot Firestore Security Specification

## Collections & Access Matrix

| Collection | Read (`get` / `list`) | Create | Update | Delete |
| --- | --- | --- | --- | --- |
| `/users/{userId}` | Owner only (`isOwner(userId)`) — isolates private PII (`email`) and cloud save data | Owner only (`isOwner(userId)` + verified email + strict schema + `createdAt == request.time`) | Owner only (`isOwner(userId)` + verified email + strict schema + immutable `uid`/`createdAt` + `updatedAt == request.time`) | Owner only (`isOwner(userId)`) |
| `/leaderboard/{userId}` | Authenticated players (`isSignedIn()`), contains strictly non-PII gaming stats | Owner only (`isOwner(userId)` + verified email + strict schema + `updatedAt == request.time`) | Owner only (`isOwner(userId)` + verified email + strict schema + immutable `uid` + `updatedAt == request.time`) | Owner only (`isOwner(userId)`) |
| `/{document=**}` | Denied (default-deny fallback) | Denied | Denied | Denied |

## Core Security Invariants
1. **Default Deny**: No wildcard allow rules; unmatched paths are implicitly and explicitly denied.
2. **PII Isolation**: User `email` is stored exclusively inside `/users/{userId}` and can never be read or listed by any other user. `/leaderboard/{userId}` strictly forbids `email` via `keys().hasOnly(...)`.
3. **Auth & Email Verification**: All writes require `request.auth != null`, `request.auth.uid == userId`, and `request.auth.token.email_verified == true`.
4. **Immutable Ownership & Timestamps**:
   - `uid` must equal `userId` on create and remain immutable (`request.resource.data.uid == resource.data.uid`) on update.
   - `createdAt` must equal `request.time` on create and remain immutable on update.
   - `updatedAt` must equal `request.time` on every write.
5. **Input Bounds & Anti-Abuse (Dirty Dozen Coverage)**:
   - Document IDs validated via `isValidId(id)` regex `^[a-zA-Z0-9_-]{1,128}$`.
   - Every string field enforces strict `.size()` bounds (`displayName <= 100`, `email <= 160`, `photoURL <= 500`, `characterSkinId <= 32`).
   - Enum fields (`selectedHunter`, `language`) validated against exact allowlists.
   - Numeric fields validated for type (`is number`) and realistic non-negative ranges (`bestScore: 0..100000000`, `highestRound: 1..1000`, `totalKills: 0..10000000`, `savedCoins: 0..10000000`).
   - Strict `keys().hasOnly(...)` rejects mass-assignment/unexpected extra fields (`role`, `isAdmin`, etc.).
