import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LEADERBOARD_REFRESH_INTERVAL_MS,
  buildUserCloudSavePayload,
  buildUserCloudUpdatePayload,
  formatLeaderboardCountdown,
} from './cloudSave';
import { DEFAULT_GAME_SETTINGS } from './settings';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const BLUEPRINT_PATH = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('Firestore blueprint defines private users (with market/maps/savedRun/bloodFilterEnabled) and non-PII leaderboard schemas', () => {
  const raw = fs.readFileSync(BLUEPRINT_PATH, 'utf8');
  const bp = JSON.parse(raw);

  assert.ok(bp.entities?.UserProfileSave, 'UserProfileSave schema must exist');
  assert.ok(bp.entities?.LeaderboardEntry, 'LeaderboardEntry schema must exist');
  assert.ok(bp.firestore?.['/users/{userId}'], '/users/{userId} path must be documented');
  assert.ok(
    bp.firestore?.['/leaderboard/{userId}'],
    '/leaderboard/{userId} path must be documented'
  );

  // Market, unlocked maps, continuous missions, bloodFilterEnabled, and savedRun must be defined in UserProfileSave
  const props = bp.entities.UserProfileSave.properties;
  assert.ok(props.bloodFilterEnabled, 'bloodFilterEnabled must be documented');
  assert.equal(props.bloodFilterEnabled.type, 'boolean');
  assert.ok(props.hordeFrequency, 'hordeFrequency must be documented');
  assert.equal(props.hordeFrequency.type, 'string');
  assert.deepEqual(props.hordeFrequency.enum, ['low', 'medium', 'high']);
  assert.ok(props.tlBalance, 'tlBalance must be documented');
  assert.ok(props.ownedExtraLives, 'ownedExtraLives must be documented');
  assert.ok(props.unlockedMapIds, 'unlockedMapIds must be documented');
  assert.ok(props.selectedMapId, 'selectedMapId must be documented');
  for (const wildMapId of [
    'ancient_jungle',
    'cursed_swamp',
    'sunken_temple',
    'crystal_cavern',
    'meteor_crater',
  ]) {
    assert.ok(
      Array.isArray(props.selectedMapId.enum) && props.selectedMapId.enum.includes(wildMapId),
      `firebase-blueprint.json selectedMapId.enum must include ${wildMapId}`
    );
  }
  assert.ok(props.missionIndex, 'missionIndex must be documented');
  assert.ok(props.savedRun, 'savedRun native object must be documented');
  assert.equal(props.savedRun.type, 'object', 'savedRun must be stored as a native object, not JSON string');
  assert.ok(props.achievementStats, 'achievementStats native object must be documented');
  assert.equal(props.achievementStats.type, 'object', 'achievementStats must be a native Firestore map');
  assert.ok(props.unlockedAchievementIds, 'unlockedAchievementIds must be documented');
  assert.ok(props.equippedTitleId, 'equippedTitleId must be documented');
  assert.ok(props.hunterUpgrades, 'hunterUpgrades native object must be documented');
  assert.equal(props.hunterUpgrades.type, 'object');
  assert.ok(props.vehicleUpgrades, 'vehicleUpgrades native object must be documented');
  assert.equal(props.vehicleUpgrades.type, 'object');
  assert.ok(
    bp.entities.LeaderboardEntry.properties.equippedTitleId,
    'LeaderboardEntry should support public non-PII equippedTitleId'
  );

  // Ensure PII (email) and private wallet/run fields are never included in public leaderboard schema
  assert.equal(
    bp.entities.LeaderboardEntry.properties.email,
    undefined,
    'LeaderboardEntry must never contain email PII'
  );
  assert.equal(
    bp.entities.LeaderboardEntry.properties.savedRun,
    undefined,
    'LeaderboardEntry must never expose private savedRun'
  );
});

test('Firestore security rules enforce strict ownership, legacy-field safe updates, PII isolation, and bounded validation', () => {
  assert.ok(fs.existsSync(RULES_PATH), 'Final firestore.rules must exist');
  const rules = fs.readFileSync(RULES_PATH, 'utf8');

  // Default deny & no blanket allow
  assert.doesNotMatch(rules, /allow\s+(read|write)\s*:\s*if\s+true\b/, 'Must never allow open read/write');
  assert.match(rules, /rules_version\s*=\s*'2'/, 'Must declare rules_version 2');
  assert.match(rules, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);

  // Private users collection: owner-only get, no list, verified owner writes, immutable createdAt/uid
  assert.match(rules, /match\s+\/users\/\{userId\}/);
  assert.match(rules, /allow\s+get\s*:\s*if\s+isValidId\(userId\)\s*&&\s*isOwner\(userId\)/);
  assert.match(rules, /allow\s+list\s*:\s*if\s+false/);
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /request\.resource\.data\.createdAt\s*==\s*request\.time/);
  assert.match(rules, /request\.resource\.data\.createdAt\s*==\s*resource\.data\.createdAt/);
  assert.match(rules, /request\.resource\.data\.uid\s*==\s*resource\.data\.uid/);
  assert.match(rules, /bloodFilterEnabled/);
  assert.match(rules, /isValidHordeFrequency/);
  assert.match(rules, /hordeFrequency/);
  // Must use addedKeys/changedKeys + explicit removedKeys guard so legacy fields can be stripped safely on update
  assert.match(rules, /diff\(resource\.data\)\.addedKeys\(\)\.hasOnly/);
  assert.match(rules, /diff\(resource\.data\)\.changedKeys\(\)\.hasOnly/);
  assert.match(rules, /!\('uid' in request\.resource\.data\.diff\(resource\.data\)\.removedKeys\(\)\)/);
  assert.match(rules, /!\('createdAt' in request\.resource\.data\.diff\(resource\.data\)\.removedKeys\(\)\)/);

  // Market, unlocked maps array guarding, native savedRun, and achievements validation
  assert.match(rules, /function\s+isValidUnlockedMaps/);
  assert.match(rules, /listVal\.size\(\)\s*<=\s*11/);
  for (const wildMapId of [
    'ancient_jungle',
    'cursed_swamp',
    'sunken_temple',
    'crystal_cavern',
    'meteor_crater',
  ]) {
    assert.ok(
      rules.includes(`'${wildMapId}'`),
      `firestore.rules isValidMapId must allow ${wildMapId}`
    );
  }
  assert.match(rules, /function\s+isValidSavedRun/);
  assert.match(rules, /run\s+is\s+map/);
  assert.match(rules, /data\.ownedExtraLives\s*<=\s*10/);
  assert.match(rules, /function\s+isValidAchievementId/);
  assert.match(rules, /function\s+isValidUnlockedAchievements/);
  assert.match(rules, /listVal\.size\(\)\s*<=\s*16/);
  assert.match(rules, /function\s+isValidAchievementStats/);
  assert.match(rules, /function\s+isValidHunterStatLevels/);
  assert.match(rules, /function\s+isValidHunterUpgrades/);
  assert.match(rules, /function\s+isValidVehicleUpgrades/);

  // Public leaderboard collection: bounded public read for all players, strictly Google-verified owner writes, non-PII allowlist
  assert.match(rules, /match\s+\/leaderboard\/\{userId\}/);
  assert.match(rules, /allow\s+get\s*:\s*if\s+isValidId\(userId\)/);
  assert.match(rules, /allow\s+list\s*:\s*if\s+request\.query\.limit\s*!=\s*null\s*&&\s*request\.query\.limit\s*<=\s*50/);
  assert.match(rules, /allow\s+create\s*:\s*if\s+isValidId\(userId\)\s*&&\s*isGoogleVerifiedOwner\(userId\)/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(\[[\s\S]*?'equippedTitleId'[\s\S]*?'updatedAt'[\s\S]*?\]\)/);
  assert.match(rules, /data\.updatedAt\s*==\s*request\.time/);

  // 5-minute refresh interval & MM:SS countdown helper
  assert.equal(LEADERBOARD_REFRESH_INTERVAL_MS, 5 * 60 * 1000);
  assert.equal(formatLeaderboardCountdown(300_000), '05:00');
  assert.equal(formatLeaderboardCountdown(125_000), '02:05');
  assert.equal(formatLeaderboardCountdown(9_000), '00:09');
  assert.equal(formatLeaderboardCountdown(0), '00:00');
  assert.equal(formatLeaderboardCountdown(-5000), '00:00');
});

test('buildUserCloudSavePayload produces only keys permitted by isValidUserProfile in firestore.rules', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  const match = rules.match(/function\s+isValidUserProfile\(data,\s*userId\)\s*\{\s*return\s+data\.keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  assert.ok(match, 'Could not locate isValidUserProfile hasOnly list in firestore.rules');
  const allowedKeys = new Set(
    Array.from(match[1].matchAll(/'([^']+)'/g), (m) => m[1])
  );

  const addedMatch = rules.match(/match\s+\/users\/\{userId\}[\s\S]*?addedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  assert.ok(addedMatch, 'Could not locate users update addedKeys hasOnly list in firestore.rules');
  const addedKeys = new Set(Array.from(addedMatch[1].matchAll(/'([^']+)'/g), (m) => m[1]));

  const changedMatch = rules.match(/match\s+\/users\/\{userId\}[\s\S]*?changedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  assert.ok(changedMatch, 'Could not locate users update changedKeys hasOnly list in firestore.rules');
  const changedKeys = new Set(Array.from(changedMatch[1].matchAll(/'([^']+)'/g), (m) => m[1]));

  const payload = buildUserCloudSavePayload(
    {
      uid: 'UpR0jYKsyeOzazUHtEHrv3VNINn2',
      displayName: 'A G',
      email: 'aydannadya31@gmail.com',
      photoURL: 'https://lh3.googleusercontent.com/a/example=s96-c',
    },
    {
      bestScore: 1200,
      highestRound: 3,
      totalKills: 85,
      savedCoins: 140,
      selectedHunter: 'male',
      characterSkinId: 'default',
      settings: { ...DEFAULT_GAME_SETTINGS, bloodFilterEnabled: false, hordeFrequency: 'high' },
    },
    { createdAt: 'TS_CREATE', updatedAt: 'TS_UPDATE' }
  );

  for (const key of Object.keys(payload)) {
    assert.ok(
      allowedKeys.has(key),
      `Payload key "${key}" is NOT in isValidUserProfile allowlist in firestore.rules`
    );
    assert.ok(
      addedKeys.has(key),
      `Payload key "${key}" is NOT in users update addedKeys allowlist in firestore.rules`
    );
    if (key !== 'uid' && key !== 'createdAt') {
      assert.ok(
        changedKeys.has(key),
        `Mutable payload key "${key}" is NOT in users update changedKeys allowlist in firestore.rules`
      );
    }
  }
  assert.equal(payload.bloodFilterEnabled, false);
  assert.equal(payload.hordeFrequency, 'high');
  assert.equal(payload.uid, 'UpR0jYKsyeOzazUHtEHrv3VNINn2');

  const updatePayload = buildUserCloudUpdatePayload(
    {
      uid: 'UpR0jYKsyeOzazUHtEHrv3VNINn2',
      displayName: 'A G',
      email: 'aydannadya31@gmail.com',
      photoURL: 'https://lh3.googleusercontent.com/a/example=s96-c',
    },
    {
      bestScore: 1200,
      highestRound: 3,
      totalKills: 85,
      savedCoins: 140,
      selectedHunter: 'male',
      characterSkinId: 'default',
      settings: { ...DEFAULT_GAME_SETTINGS, bloodFilterEnabled: false, hordeFrequency: 'high' },
    },
    'TS_UPDATE'
  );
  assert.equal('uid' in updatePayload, false, 'updateDoc payload must not overwrite immutable uid');
  assert.equal('createdAt' in updatePayload, false, 'updateDoc payload must not overwrite immutable createdAt');
  for (const key of Object.keys(updatePayload)) {
    assert.ok(
      changedKeys.has(key),
      `updateDoc payload key "${key}" is NOT in users update changedKeys allowlist in firestore.rules`
    );
  }

  const compatPayload = buildUserCloudUpdatePayload(
    {
      uid: 'UpR0jYKsyeOzazUHtEHrv3VNINn2',
      displayName: 'A G',
      email: 'aydannadya31@gmail.com',
      photoURL: 'https://lh3.googleusercontent.com/a/example=s96-c',
    },
    {
      bestScore: 1200,
      highestRound: 3,
      totalKills: 85,
      savedCoins: 140,
      selectedHunter: 'male',
      characterSkinId: 'default',
      settings: { ...DEFAULT_GAME_SETTINGS, bloodFilterEnabled: false, hordeFrequency: 'high' },
    },
    'TS_UPDATE',
    { omitEntityUpgrades: true, omitHordeFrequency: true, omitBloodFilter: true }
  );
  assert.equal('hunterUpgrades' in compatPayload, false, 'compat fallback must omit hunterUpgrades');
  assert.equal('vehicleUpgrades' in compatPayload, false, 'compat fallback must omit vehicleUpgrades');
  assert.equal('hordeFrequency' in compatPayload, false, 'compat fallback must omit hordeFrequency');
  assert.equal('bloodFilterEnabled' in compatPayload, false, 'compat fallback must omit bloodFilterEnabled');
  assert.equal('uid' in compatPayload, false, 'compat fallback must omit immutable uid');
  assert.equal('createdAt' in compatPayload, false, 'compat fallback must omit immutable createdAt');
});

test('Firestore blueprint and security rules validate WeeklyChallengeEntry and weeklyChallenges leaderboard path', () => {
  const bp = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf8'));
  assert.ok(bp.entities?.WeeklyChallengeEntry, 'WeeklyChallengeEntry schema must exist in blueprint');
  assert.ok(
    bp.firestore?.['/weeklyChallenges/{weekId}/entries/{userId}'],
    '/weeklyChallenges/{weekId}/entries/{userId} must be documented in blueprint'
  );
  assert.equal(
    bp.entities.WeeklyChallengeEntry.properties.email,
    undefined,
    'WeeklyChallengeEntry must never contain email PII'
  );

  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  assert.match(rules, /function\s+isValidWeekId/);
  assert.match(rules, /function\s+isValidWeeklyChallengeEntry/);
  assert.match(rules, /match\s+\/weeklyChallenges\/\{weekId\}\/entries\/\{userId\}/);
  assert.match(rules, /allow\s+list\s*:\s*if\s+isValidWeekId\(weekId\)\s*&&\s*request\.query\.limit\s*!=\s*null\s*&&\s*request\.query\.limit\s*<=\s*50/);
});

test('Firestore blueprint and security rules validate Wave-2 ClanDocument, ClanMember, and GhostRunEntry schemas', () => {
  const bp = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf8'));
  assert.ok(bp.entities?.ClanDocument, 'ClanDocument schema must exist in blueprint');
  assert.ok(bp.entities?.ClanMember, 'ClanMember schema must exist in blueprint');
  assert.ok(bp.entities?.GhostRunEntry, 'GhostRunEntry schema must exist in blueprint');
  assert.ok(bp.firestore?.['/clans/{clanId}'], '/clans/{clanId} path must be documented');
  assert.ok(
    bp.firestore?.['/clans/{clanId}/members/{userId}'],
    '/clans/{clanId}/members/{userId} path must be documented'
  );
  assert.ok(bp.firestore?.['/ghostRuns/{userId}'], '/ghostRuns/{userId} path must be documented');

  // Ensure PII (email) is never stored in public clan or ghost run documents
  assert.equal(bp.entities.ClanDocument.properties.email, undefined);
  assert.equal(bp.entities.ClanMember.properties.email, undefined);
  assert.equal(bp.entities.GhostRunEntry.properties.email, undefined);

  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  assert.match(rules, /function\s+isValidClanId/);
  assert.match(rules, /function\s+isValidClanDocument/);
  assert.match(rules, /function\s+isValidClanMember/);
  assert.match(rules, /function\s+isValidGhostRun/);
  assert.match(rules, /match\s+\/clans\/\{clanId\}/);
  assert.match(rules, /match\s+\/members\/\{userId\}/);
  assert.match(rules, /match\s+\/ghostRuns\/\{userId\}/);
});

test('Firestore blueprint and security rules validate Wave-3 Co-Op rooms, Workshop maps, and Tournament standings', () => {
  const bp = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf8'));
  assert.ok(bp.entities?.CoopRoom, 'CoopRoom schema must exist in blueprint');
  assert.ok(bp.entities?.CoopPlayer, 'CoopPlayer schema must exist in blueprint');
  assert.ok(bp.entities?.CoopSupplyDrop, 'CoopSupplyDrop schema must exist in blueprint');
  assert.ok(bp.entities?.WorkshopMap, 'WorkshopMap schema must exist in blueprint');
  assert.ok(bp.entities?.TournamentEntry, 'TournamentEntry schema must exist in blueprint');

  assert.ok(bp.firestore?.['/coopRooms/{roomId}'], '/coopRooms/{roomId} path must be documented');
  assert.ok(
    bp.firestore?.['/coopRooms/{roomId}/players/{userId}'],
    '/coopRooms/{roomId}/players/{userId} path must be documented'
  );
  assert.ok(
    bp.firestore?.['/coopRooms/{roomId}/drops/{dropId}'],
    '/coopRooms/{roomId}/drops/{dropId} path must be documented'
  );
  assert.ok(
    bp.firestore?.['/workshopMaps/{mapCode}'],
    '/workshopMaps/{mapCode} path must be documented'
  );
  assert.ok(
    bp.firestore?.['/tournaments/{cupId}/entries/{userId}'],
    '/tournaments/{cupId}/entries/{userId} path must be documented'
  );

  // Ensure PII (email) is never stored in public Wave-3 collections
  assert.equal(bp.entities.CoopRoom.properties.email, undefined);
  assert.equal(bp.entities.CoopPlayer.properties.email, undefined);
  assert.equal(bp.entities.CoopSupplyDrop.properties.email, undefined);
  assert.equal(bp.entities.WorkshopMap.properties.email, undefined);
  assert.equal(bp.entities.TournamentEntry.properties.email, undefined);

  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  assert.match(rules, /function\s+isValidRoomCode/);
  assert.match(rules, /function\s+isValidCoopRoom/);
  assert.match(rules, /function\s+isValidCoopPlayer/);
  assert.match(rules, /function\s+isValidCoopSupplyDrop/);
  assert.match(rules, /function\s+isValidWorkshopMap/);
  assert.match(rules, /function\s+isValidTournamentEntry/);
  assert.match(rules, /match\s+\/coopRooms\/\{roomId\}/);
  assert.match(rules, /match\s+\/players\/\{userId\}/);
  assert.match(rules, /match\s+\/drops\/\{dropId\}/);
  assert.match(rules, /match\s+\/workshopMaps\/\{mapCode\}/);
  assert.match(rules, /match\s+\/tournaments\/\{cupId\}\/entries\/\{userId\}/);
});
