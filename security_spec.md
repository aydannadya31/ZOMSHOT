# Zomshot Firestore Security Specification

## Collections & Access Matrix

| Collection | Read (`get` / `list`) | Create | Update | Delete |
| --- | --- | --- | --- | --- |
| `/users/{userId}` | Owner only (`isOwner(userId)`) — `list` strictly `false` to isolate private PII (`email`), market wallet, and saved run state | Owner only (`isVerifiedOwner(userId)` + strict schema + `createdAt == request.time`) | Owner only (`isVerifiedOwner(userId)` + strict schema + `affectedKeys().hasOnly(...)` + immutable `uid`/`createdAt` + `updatedAt == request.time`) | Owner only (`isVerifiedOwner(userId)`) |
| `/leaderboard/{userId}` | Authenticated players (`isSignedIn()`), contains strictly non-PII gaming stats | Owner only (`isVerifiedOwner(userId)` + strict schema + `updatedAt == request.time`) | Owner only (`isVerifiedOwner(userId)` + strict schema + `affectedKeys().hasOnly(...)` + immutable `uid` + `updatedAt == request.time`) | Owner only (`isVerifiedOwner(userId)`) |
| `/{document=**}` | Denied (explicit catch-all default-deny) | Denied | Denied | Denied |

## Core Security Invariants
1. **Default Deny**: Explicit catch-all `match /{document=**} { allow read, write: if false; }` at the top of `firestore.rules`.
2. **PII Isolation**: User `email` and private `savedRun` / market wallet data are stored exclusively inside `/users/{userId}` (`allow list: if false`, `allow get: if isValidId(userId) && isOwner(userId)`). `/leaderboard/{userId}` strictly forbids `email`, `tlBalance`, `savedRun`, or other private fields via `keys().hasOnly(...)`.
3. **Auth & Email Verification**: All writes require `request.auth != null`, `request.auth.uid == userId`, and `request.auth.token.email_verified == true`.
4. **Immutable Ownership & Temporal Integrity**:
   - `uid` must equal `userId` on create and remain immutable (`incoming().uid == existing().uid`) on update.
   - `createdAt` must equal `request.time` on create and remain immutable on update.
   - `updatedAt` must equal `request.time` on every create and update.
5. **Bounded Market, Maps, Missions & Native `savedRun` Validation**:
   - `tlBalance`: `0..10000000`
   - `ownedExtraLives`: `0..10`
   - `unlockedMapIds`: bounded list (`1..6`), `hasOnly` valid map enum IDs, element 0 verified `is string`
   - `selectedMapId`: strictly in the 6 valid map IDs (`standard`, `industrial_foundry`, `toxic_harbor`, `frozen_outpost`, `crimson_desert`, `obsidian_citadel`)
   - `missionIndex`, `missionTotalCompleted`: `0..100000`; `missionProgress`: `0..1000`; `missionTotalTlEarned`: `0..10000000`
   - `savedRun`: optional native Firestore Map (never JSON-stringified) validated by `isValidSavedRun(data.savedRun)` with exact 26-key allowlist, numeric bounds, valid `mapId`, valid `hunterId`, and bounded `upgrades` + `weaponLevels` maps.
6. **Bounded Achievements, Medals & Titles Validation**:
   - `achievementStats`: optional native Firestore Map validated by `isValidAchievementStats(s)` with exact 8-key `hasOnly` + `hasAll` (`totalKills`, `totalAreasDiscovered`, `totalSurvivalSeconds`, `highestRound`, `bossKills`, `chestsOpened`, `vehicleKills`, `houseDiscoveries`) and tight numeric bounds.
   - `unlockedAchievementIds`: bounded list (`<= 16`), element 0 type-checked (`is string` when non-empty), `.hasOnly(...)` of the 16 canonical achievement IDs.
   - `equippedTitleId`: optional `null` or valid canonical achievement ID string (safe non-PII string enum also permitted on public `/leaderboard/{userId}`).

## Dirty Dozen Adversarial Payloads (Must All Be Rejected)
1. **Ghost Field / Mass Assignment (`isAdmin: true`)** on `/users/{uid}` -> Rejected by `data.keys().hasOnly(...)`.
2. **Unverified Email Spoof (`email_verified: false`)** on write -> Rejected by `isVerifiedOwner(userId)`.
3. **Cross-User Read (`get /users/otherUid`)** -> Rejected by `isOwner(userId)`.
4. **Users Collection Scrape (`list /users`)** -> Rejected by `allow list: if false`.
5. **PII Leakage to Public Leaderboard (`email` in `/leaderboard/{uid}`)** -> Rejected by `isValidLeaderboardEntry` `hasOnly`.
6. **ID Poisoning (`userId` > 128 chars or invalid chars)** -> Rejected by `isValidId(userId)`.
7. **Immutable Field Tampering (`createdAt` or `uid` mutated on update)** -> Rejected by `affectedKeys().hasOnly(...)` and equality assertions.
8. **Client Timestamp Forgery (`updatedAt != request.time`)** -> Rejected by `data.updatedAt == request.time`.
9. **TL / Extra Lives Overflow (`tlBalance: 999999999` or `ownedExtraLives: 99`)** -> Rejected by numeric range bounds.
10. **Array Poisoning on `unlockedMapIds` or `unlockedAchievementIds` (unknown ID or oversized list)** -> Rejected by `.size()` and `.hasOnly(...)`.
11. **Malformed `savedRun` or `achievementStats` (JSON string instead of Map, or extra ghost field)** -> Rejected by `is map` and `keys().hasOnly(...)`.
12. **Arbitrary `equippedTitleId` Injection (`equippedTitleId: "<script>..."`)** -> Rejected by `isValidAchievementId(...)`.
