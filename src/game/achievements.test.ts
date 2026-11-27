import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACHIEVEMENTS_CATALOG,
  ALL_ACHIEVEMENT_IDS,
  createInitialAchievementsProfile,
  equipAchievementTitle,
  evaluateAchievementProgress,
  formatSurvivalDuration,
  getEquippedTitleLabel,
  mergeAchievementsProfiles,
  sanitizeAchievementsProfile,
} from './achievements';

test('Achievements catalog contains 16 unique milestones across all 4 categories with valid medals & titles', () => {
  assert.equal(ACHIEVEMENTS_CATALOG.length, 16);
  assert.equal(new Set(ALL_ACHIEVEMENT_IDS).size, 16);

  const categories = new Set(ACHIEVEMENTS_CATALOG.map((a) => a.category));
  assert.deepEqual([...categories].sort(), ['combat', 'exploration', 'mastery', 'survival']);

  for (const spec of ACHIEVEMENTS_CATALOG) {
    assert.ok(spec.target >= 1, `${spec.id} target must be >= 1`);
    assert.ok(spec.nameTr.trim().length > 0, `${spec.id} nameTr required`);
    assert.ok(spec.nameEn.trim().length > 0, `${spec.id} nameEn required`);
    assert.ok(spec.titleTr.trim().length > 0, `${spec.id} titleTr required`);
    assert.ok(spec.titleEn.trim().length > 0, `${spec.id} titleEn required`);
    assert.ok(spec.rewardTl > 0, `${spec.id} rewardTl must be positive`);
  }
});

test('Reaching zombie kills, areas discovered, and survival duration milestones unlocks medals, awards TL once, and auto-equips first title', () => {
  let profile = createInitialAchievementsProfile();

  // 24 kills -> not unlocked yet
  let res = evaluateAchievementProgress(profile, { killsDelta: 24 });
  assert.equal(res.newlyUnlocked.length, 0);
  assert.equal(res.bonusTl, 0);
  assert.equal(res.profile.equippedTitleId, null);
  profile = res.profile;

  // +1 kill (25 total) -> unlocks kills_25 ("İlk Av" -> "Çaylak Avcı", +20 TL) and auto-equips it
  res = evaluateAchievementProgress(profile, { killsDelta: 1 });
  assert.deepEqual(
    res.newlyUnlocked.map((a) => a.id),
    ['kills_25']
  );
  assert.equal(res.bonusTl, 20);
  assert.equal(res.profile.equippedTitleId, 'kills_25');
  profile = res.profile;

  // Additional kills below 150 -> never double-pays kills_25
  res = evaluateAchievementProgress(profile, { killsDelta: 10 });
  assert.equal(res.newlyUnlocked.length, 0);
  assert.equal(res.bonusTl, 0);
  profile = res.profile;

  // Discover 5 areas & survive 120s -> unlocks areas_5 + survive_120s, preserves existing equipped title
  res = evaluateAchievementProgress(profile, { areasDelta: 5, survivalSecondsDelta: 120 });
  assert.deepEqual(
    res.newlyUnlocked.map((a) => a.id).sort(),
    ['areas_5', 'survive_120s']
  );
  assert.equal(res.bonusTl, 40);
  assert.equal(res.profile.equippedTitleId, 'kills_25');
  profile = res.profile;

  // Boss kill + Round 5 + 5 chests + 25 vehicle kills + 3 house discoveries
  res = evaluateAchievementProgress(profile, {
    bossKillsDelta: 1,
    roundReached: 5,
    chestsDelta: 5,
    vehicleKillsDelta: 25,
    houseDiscoveriesDelta: 3,
  });
  assert.deepEqual(
    res.newlyUnlocked.map((a) => a.id).sort(),
    ['boss_1', 'chests_5', 'houses_3', 'round_5', 'vehicle_kills_25']
  );
  assert.ok(res.bonusTl > 100);
});

test('equipAchievementTitle blocks locked titles, equips unlocked titles, and allows clearing', () => {
  const base = createInitialAchievementsProfile();
  const lockedAttempt = equipAchievementTitle(base, 'kills_150');
  assert.equal(lockedAttempt.ok, false);
  assert.equal(lockedAttempt.profile.equippedTitleId, null);

  const unlocked = evaluateAchievementProgress(base, { killsDelta: 160 }).profile;
  assert.ok(unlocked.unlockedIds.includes('kills_25'));
  assert.ok(unlocked.unlockedIds.includes('kills_150'));

  const equipRes = equipAchievementTitle(unlocked, 'kills_150');
  assert.equal(equipRes.ok, true);
  assert.equal(equipRes.profile.equippedTitleId, 'kills_150');
  assert.deepEqual(getEquippedTitleLabel(equipRes.profile.equippedTitleId, 'tr'), {
    label: 'Sokak Avcısı',
    tier: 'silver',
  });

  const clearRes = equipAchievementTitle(equipRes.profile, null);
  assert.equal(clearRes.ok, true);
  assert.equal(clearRes.profile.equippedTitleId, null);
});

test('mergeAchievementsProfiles and sanitizeAchievementsProfile preserve max progress and strip invalid IDs', () => {
  const local = evaluateAchievementProgress(createInitialAchievementsProfile(), {
    killsDelta: 30,
    areasDelta: 6,
  }).profile;
  const cloud = evaluateAchievementProgress(createInitialAchievementsProfile(), {
    killsDelta: 180,
    survivalSecondsDelta: 620,
  }).profile;

  const merged = mergeAchievementsProfiles(local, cloud);
  assert.equal(merged.stats.totalKills, 180);
  assert.equal(merged.stats.totalAreasDiscovered, 6);
  assert.equal(merged.stats.totalSurvivalSeconds, 620);
  assert.ok(merged.unlockedIds.includes('kills_150'));
  assert.ok(merged.unlockedIds.includes('areas_5'));
  assert.ok(merged.unlockedIds.includes('survive_600s'));

  const sanitized = sanitizeAchievementsProfile({
    stats: { totalKills: -5, highestRound: 0, totalSurvivalSeconds: 'bad' },
    unlockedIds: ['kills_25', 'injected_hack_id'],
    equippedTitleId: 'injected_hack_id',
  });
  assert.equal(sanitized.stats.totalKills, 0);
  assert.equal(sanitized.stats.highestRound, 1);
  assert.deepEqual(sanitized.unlockedIds, ['kills_25']);
  assert.equal(sanitized.equippedTitleId, null);

  assert.equal(formatSurvivalDuration(45, true), '45 sn');
  assert.equal(formatSurvivalDuration(130, true), '2dk 10sn');
  assert.equal(formatSurvivalDuration(3660, false), '1h 1m');
});
