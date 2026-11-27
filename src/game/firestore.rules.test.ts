import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const BLUEPRINT_PATH = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('Firestore blueprint defines private users (with market/maps/savedRun) and non-PII leaderboard schemas', () => {
  const raw = fs.readFileSync(BLUEPRINT_PATH, 'utf8');
  const bp = JSON.parse(raw);

  assert.ok(bp.entities?.UserProfileSave, 'UserProfileSave schema must exist');
  assert.ok(bp.entities?.LeaderboardEntry, 'LeaderboardEntry schema must exist');
  assert.ok(bp.firestore?.['/users/{userId}'], '/users/{userId} path must be documented');
  assert.ok(
    bp.firestore?.['/leaderboard/{userId}'],
    '/leaderboard/{userId} path must be documented'
  );

  // Market, unlocked maps, continuous missions, and savedRun must be defined in UserProfileSave
  const props = bp.entities.UserProfileSave.properties;
  assert.ok(props.tlBalance, 'tlBalance must be documented');
  assert.ok(props.ownedExtraLives, 'ownedExtraLives must be documented');
  assert.ok(props.unlockedMapIds, 'unlockedMapIds must be documented');
  assert.ok(props.selectedMapId, 'selectedMapId must be documented');
  assert.ok(props.missionIndex, 'missionIndex must be documented');
  assert.ok(props.savedRun, 'savedRun native object must be documented');
  assert.equal(props.savedRun.type, 'object', 'savedRun must be stored as a native object, not JSON string');
  assert.ok(props.achievementStats, 'achievementStats native object must be documented');
  assert.equal(props.achievementStats.type, 'object', 'achievementStats must be a native Firestore map');
  assert.ok(props.unlockedAchievementIds, 'unlockedAchievementIds must be documented');
  assert.ok(props.equippedTitleId, 'equippedTitleId must be documented');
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

test('Firestore security rules enforce strict ownership, PII isolation, and bounded market/map/savedRun validation', () => {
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

  // Market, unlocked maps array guarding, native savedRun, and achievements validation
  assert.match(rules, /function\s+isValidUnlockedMaps/);
  assert.match(rules, /listVal\.size\(\)\s*<=\s*6/);
  assert.match(rules, /function\s+isValidSavedRun/);
  assert.match(rules, /run\s+is\s+map/);
  assert.match(rules, /data\.ownedExtraLives\s*<=\s*10/);
  assert.match(rules, /function\s+isValidAchievementId/);
  assert.match(rules, /function\s+isValidUnlockedAchievements/);
  assert.match(rules, /listVal\.size\(\)\s*<=\s*16/);
  assert.match(rules, /function\s+isValidAchievementStats/);

  // Public leaderboard collection: authenticated read, strict non-PII allowlist
  assert.match(rules, /match\s+\/leaderboard\/\{userId\}/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(\[[\s\S]*?'equippedTitleId'[\s\S]*?'updatedAt'[\s\S]*?\]\)/);
  assert.match(rules, /data\.updatedAt\s*==\s*request\.time/);
});
