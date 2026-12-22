import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_ALL_CLEAR_REWARD,
  DAILY_MISSION_COUNT,
  DAILY_PAID_REROLL_COINS,
  MAX_QUEST_BOUNTY_TIER,
  RARE_MATERIAL_FORGE_RECIPES,
  claimDailyAllClearBonus,
  claimDailyMissionReward,
  claimQuestBountyReward,
  craftRareMaterialRecipe,
  createInitialBountyBoardState,
  formatResetCountdown,
  generateDailyMissionsForDate,
  getClaimableBountyBoardCount,
  getMsUntilNextUtcReset,
  getUtcDateKey,
  isDailyAllClearReady,
  recordBountyBoardProgress,
  rerollDailyMission,
  sanitizeBountyBoardState,
  syncBountyBoardDailyReset,
} from './bountyBoard';

const DAY_1_MS = Date.UTC(2026, 4, 10, 12, 30, 0); // 2026-05-10T12:30:00Z
const DAY_2_MS = Date.UTC(2026, 4, 11, 0, 15, 0); // 2026-05-11T00:15:00Z

test('Bounty Board: generates 4 deterministic daily missions with distinct objective kinds per UTC day', () => {
  const dayKey = getUtcDateKey(DAY_1_MS);
  assert.equal(dayKey, '2026-05-10');

  const a = generateDailyMissionsForDate(dayKey);
  const b = generateDailyMissionsForDate(dayKey);
  assert.equal(a.length, DAILY_MISSION_COUNT);
  assert.deepEqual(
    a.map((m) => m.templateId),
    b.map((m) => m.templateId)
  );

  const uniqueKinds = new Set(a.map((m) => m.kind));
  assert.equal(uniqueKinds.size, DAILY_MISSION_COUNT);
});

test('Bounty Board: tracks live progress and awards bonus TL + rare materials on daily mission claim', () => {
  let state = createInitialBountyBoardState(DAY_1_MS);
  const firstDaily = state.dailyMissions[0];

  state = recordBountyBoardProgress(state, firstDaily.kind, firstDaily.target + 50, DAY_1_MS);
  assert.equal(state.dailyMissions[0].progress, firstDaily.target);
  assert.ok(getClaimableBountyBoardCount(state) >= 1);

  const claimRes = claimDailyMissionReward(state, firstDaily.id, DAY_1_MS);
  assert.equal(claimRes.ok, true);
  assert.ok(claimRes.payout.tl > 0);
  assert.equal(claimRes.state.dailyMissions[0].claimed, true);
  assert.equal(claimRes.state.totalDailyCompleted, 1);
  assert.equal(claimRes.state.totalTlEarnedFromBoard, claimRes.payout.tl);

  const gainedMats = Object.values(claimRes.payout.materials).reduce((acc, v) => acc + (v ?? 0), 0);
  assert.ok(gainedMats > 0);
  assert.equal(claimRes.state.totalRareMaterialsEarned, gainedMats);

  const doubleClaim = claimDailyMissionReward(claimRes.state, firstDaily.id, DAY_1_MS);
  assert.equal(doubleClaim.ok, false);
  assert.equal(doubleClaim.reason, 'already_claimed');
});

test('Bounty Board: unlocks Daily All-Clear Chest after claiming all 4 daily missions', () => {
  let state = createInitialBountyBoardState(DAY_1_MS);
  assert.equal(isDailyAllClearReady(state), false);

  const earlyClaim = claimDailyAllClearBonus(state, DAY_1_MS);
  assert.equal(earlyClaim.ok, false);
  assert.equal(earlyClaim.reason, 'not_ready');

  for (const m of state.dailyMissions) {
    state = recordBountyBoardProgress(state, m.kind, m.target, DAY_1_MS);
    const res = claimDailyMissionReward(state, m.id, DAY_1_MS);
    assert.equal(res.ok, true);
    state = res.state;
  }

  assert.equal(isDailyAllClearReady(state), true);
  const bonusRes = claimDailyAllClearBonus(state, DAY_1_MS);
  assert.equal(bonusRes.ok, true);
  assert.equal(bonusRes.payout.tl, DAILY_ALL_CLEAR_REWARD.tl);
  assert.equal(bonusRes.payout.bossCores, DAILY_ALL_CLEAR_REWARD.bossCores);
  assert.equal(bonusRes.state.dailyBonusClaimed, true);
  assert.ok(bonusRes.state.rareMaterials.titanium_alloy >= 2);
  assert.ok(bonusRes.state.rareMaterials.bio_catalyst >= 2);
  assert.ok(bonusRes.state.rareMaterials.plasma_cell >= 2);
});

test('Bounty Board: auto-rotates daily missions at UTC midnight while preserving rare materials and quest bounties', () => {
  let state = createInitialBountyBoardState(DAY_1_MS);
  const firstDaily = state.dailyMissions[0];
  state = recordBountyBoardProgress(state, firstDaily.kind, firstDaily.target, DAY_1_MS);
  state = claimDailyMissionReward(state, firstDaily.id, DAY_1_MS).state;
  state = recordBountyBoardProgress(state, 'kill_bosses', 1, DAY_1_MS);

  const savedMats = { ...state.rareMaterials };
  const bossQuestBefore = state.questBounties.find((q) => q.id === 'quest_boss_headhunt');
  assert.equal(bossQuestBefore?.progress, 1);

  const rolled = syncBountyBoardDailyReset(state, DAY_2_MS);
  assert.equal(rolled.dateKey, '2026-05-11');
  assert.equal(
    rolled.dailyMissions.every((m) => !m.claimed && m.progress === 0),
    true
  );
  assert.equal(rolled.freeRerollsLeft, 1);
  assert.deepEqual(rolled.rareMaterials, savedMats);
  assert.equal(
    rolled.questBounties.find((q) => q.id === 'quest_boss_headhunt')?.progress,
    1
  );
});

test('Bounty Board: escalates Quest Bounties Tier 1 through Tier 5 with increasing TL & material payouts', () => {
  let state = createInitialBountyBoardState(DAY_1_MS);
  let prevTl = 0;

  for (let tier = 1; tier <= MAX_QUEST_BOUNTY_TIER; tier += 1) {
    const quest = state.questBounties.find((q) => q.id === 'quest_boss_headhunt')!;
    assert.equal(quest.tier, tier);
    state = recordBountyBoardProgress(state, 'kill_bosses', quest.target, DAY_1_MS);
    const res = claimQuestBountyReward(state, 'quest_boss_headhunt', DAY_1_MS);
    assert.equal(res.ok, true);
    assert.ok(res.payout.tl > prevTl);
    prevTl = res.payout.tl;
    state = res.state;
  }

  const finalQuest = state.questBounties.find((q) => q.id === 'quest_boss_headhunt')!;
  assert.equal(finalQuest.completedMax, true);
  assert.equal(finalQuest.tier, MAX_QUEST_BOUNTY_TIER);

  const extraClaim = claimQuestBountyReward(state, 'quest_boss_headhunt', DAY_1_MS);
  assert.equal(extraClaim.ok, false);
  assert.equal(extraClaim.reason, 'already_claimed');
});

test('Bounty Board: supports 1 free daily reroll and subsequent paid Coin rerolls', () => {
  const state = createInitialBountyBoardState(DAY_1_MS);
  const original = state.dailyMissions[0];

  const freeRes = rerollDailyMission(state, original.id, 0, DAY_1_MS);
  assert.equal(freeRes.ok, true);
  assert.equal(freeRes.coinsSpent, 0);
  assert.equal(freeRes.state.freeRerollsLeft, 0);
  assert.notEqual(freeRes.state.dailyMissions[0].templateId, original.templateId);

  const secondId = freeRes.state.dailyMissions[0].id;
  const failRes = rerollDailyMission(
    freeRes.state,
    secondId,
    DAILY_PAID_REROLL_COINS - 1,
    DAY_1_MS
  );
  assert.equal(failRes.ok, false);
  assert.equal(failRes.reason, 'insufficient_coins');

  const paidRes = rerollDailyMission(
    freeRes.state,
    secondId,
    DAILY_PAID_REROLL_COINS + 50,
    DAY_1_MS
  );
  assert.equal(paidRes.ok, true);
  assert.equal(paidRes.coinsSpent, DAILY_PAID_REROLL_COINS);
});

test('Bounty Board: refines rare materials in the Forge into Bonus TL, Boss Cores, and Coins', () => {
  let state = createInitialBountyBoardState(DAY_1_MS);
  const tlRecipe = RARE_MATERIAL_FORGE_RECIPES[0];

  const failCraft = craftRareMaterialRecipe(state, tlRecipe.id, DAY_1_MS);
  assert.equal(failCraft.ok, false);
  assert.equal(failCraft.reason, 'insufficient_materials');

  state = {
    ...state,
    rareMaterials: {
      titanium_alloy: 3,
      bio_catalyst: 2,
      plasma_cell: 1,
    },
  };
  const okCraft = craftRareMaterialRecipe(state, tlRecipe.id, DAY_1_MS);
  assert.equal(okCraft.ok, true);
  assert.equal(okCraft.payout.tl, tlRecipe.reward.tl);
  assert.equal(okCraft.state.rareMaterials.titanium_alloy, 1);
  assert.equal(okCraft.state.rareMaterials.bio_catalyst, 1);
});

test('Bounty Board: sanitizes persisted payloads and formats UTC reset countdown accurately', () => {
  const state = createInitialBountyBoardState(DAY_1_MS);
  const roundTripped = sanitizeBountyBoardState(JSON.parse(JSON.stringify(state)), DAY_1_MS);
  assert.equal(roundTripped.dateKey, state.dateKey);
  assert.equal(roundTripped.dailyMissions.length, DAILY_MISSION_COUNT);
  assert.equal(roundTripped.questBounties.length, state.questBounties.length);

  const msLeft = getMsUntilNextUtcReset(Date.UTC(2026, 4, 10, 23, 58, 30));
  assert.equal(msLeft, 90_000);
  assert.equal(formatResetCountdown(msLeft), '00:01:30');
});
