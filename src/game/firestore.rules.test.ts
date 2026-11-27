import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const BLUEPRINT_PATH = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('Firestore blueprint defines private users and non-PII leaderboard schemas', () => {
  const raw = fs.readFileSync(BLUEPRINT_PATH, 'utf8');
  const bp = JSON.parse(raw);

  assert.ok(bp.entities?.UserProfileSave, 'UserProfileSave schema must exist');
  assert.ok(bp.entities?.LeaderboardEntry, 'LeaderboardEntry schema must exist');
  assert.ok(bp.firestore?.['/users/{userId}'], '/users/{userId} path must be documented');
  assert.ok(
    bp.firestore?.['/leaderboard/{userId}'],
    '/leaderboard/{userId} path must be documented'
  );
  // Ensure PII (email) is never included in public leaderboard schema
  assert.equal(
    bp.entities.LeaderboardEntry.properties.email,
    undefined,
    'LeaderboardEntry must never contain email PII'
  );
});

test('Firestore security rules enforce strict ownership, PII isolation, and schema bounds', () => {
  assert.ok(fs.existsSync(RULES_PATH), 'Final firestore.rules must exist');
  const rules = fs.readFileSync(RULES_PATH, 'utf8');

  // Default deny & no blanket allow
  assert.doesNotMatch(rules, /allow\s+(read|write)\s*:\s*if\s+true\b/, 'Must never allow open read/write');
  assert.match(rules, /rules_version\s*=\s*'2'/, 'Must declare rules_version 2');

  // Private users collection: owner-only get, no list, verified owner writes, immutable createdAt/uid
  assert.match(rules, /match\s+\/users\/\{userId\}/);
  assert.match(rules, /allow\s+get\s*:\s*if\s+isValidId\(userId\)\s*&&\s*isOwner\(userId\)/);
  assert.match(rules, /allow\s+list\s*:\s*if\s+false/);
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /request\.resource\.data\.createdAt\s*==\s*request\.time/);
  assert.match(rules, /request\.resource\.data\.createdAt\s*==\s*resource\.data\.createdAt/);
  assert.match(rules, /request\.resource\.data\.uid\s*==\s*resource\.data\.uid/);

  // Public leaderboard collection: authenticated read, strict non-PII allowlist
  assert.match(rules, /match\s+\/leaderboard\/\{userId\}/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(\[[\s\S]*?'updatedAt'[\s\S]*?\]\)/);
  assert.match(rules, /data\.updatedAt\s*==\s*request\.time/);
});
