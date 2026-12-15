import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BASE_DASH_COOLDOWN,
  DASH_DURATION_SEC,
  createInitialDashState,
  createInitialMeleeState,
  isTargetInMeleeArc,
  tickDashState,
  tickMeleeState,
  triggerDash,
  triggerMelee,
} from './combatActions';
import {
  HIDEOUT_FACILITIES,
  MAX_HIDEOUT_LEVEL,
  claimHideoutPassiveCoins,
  computeHideoutBonuses,
  computePendingHideoutCoins,
  createInitialHideoutState,
  getHideoutUpgradeCost,
  upgradeHideoutFacility,
} from './hideout';
import {
  WEAPON_EVOLUTIONS,
  addBossCores,
  createInitialWeaponEvolutionState,
  evolveWeapon,
  isWeaponEvolved,
} from './weaponEvolution';
import {
  createInitialWorldEventState,
  spawnNextWorldEvent,
  stepWorldEvents,
} from './worldEvents';
import {
  BOSS_RUSH_REWARD_CORES,
  BOSS_RUSH_REWARD_SCORE,
  BOSS_RUSH_REWARD_TL,
  BOSS_RUSH_SEQUENCE,
  advanceBossRushOnKill,
  createInitialBossRushState,
  formatBossRushClock,
  stepBossRushTimer,
} from './bossRush';
import {
  BESTIARY_ENTRIES,
  computeBestiaryDamageMultiplier,
  createInitialBestiaryState,
  getBestiaryMasteryTier,
  getTotalBestiaryDiscovered,
  recordBestiaryKill,
} from './bestiary';
import {
  DAILY_STREAK_REWARDS,
  SEASON_PASS_TIERS,
  addSeasonXp,
  canClaimDailyReward,
  claimDailyLoginReward,
  claimSeasonTierReward,
  countClaimableSeasonRewards,
  createInitialSeasonPassState,
  getCurrentSeasonTier,
} from './seasonPass';
import {
  MAX_GHOST_CHECKPOINTS,
  compressGhostCheckpoints,
  interpolateGhostAtTime,
  makeClanIdFromTag,
  normalizeClanName,
  normalizeClanTag,
  sanitizeGhostRun,
} from './clansAndGhosts';
import {
  downloadRunSummaryCard,
  renderRunSummaryCardDataUrl,
} from './runCardExport';

test('Wave-2 #1: Dash & Melee combat actions respect cooldowns, i-frame duration, and 140-degree melee arc', () => {
  const dash0 = createInitialDashState(1);
  assert.equal(dash0.ready, true);
  assert.equal(dash0.maxCooldown, BASE_DASH_COOLDOWN);

  const triggered = triggerDash(dash0, 3, 4, 1);
  assert.equal(triggered.triggered, true);
  assert.equal(triggered.next.ready, false);
  assert.equal(triggered.next.activeRemaining, DASH_DURATION_SEC);
  assert.ok(Math.abs(Math.hypot(triggered.next.dirX, triggered.next.dirY) - 1) < 1e-6);

  // Cannot re-trigger while on cooldown
  const blocked = triggerDash(triggered.next, 1, 0, 1);
  assert.equal(blocked.triggered, false);

  const afterActive = tickDashState(triggered.next, DASH_DURATION_SEC + 0.05);
  assert.equal(afterActive.activeRemaining, 0);
  assert.equal(afterActive.ready, false);

  const readyAgain = tickDashState(afterActive, BASE_DASH_COOLDOWN);
  assert.equal(readyAgain.ready, true);

  const melee0 = createInitialMeleeState(1);
  const swing = triggerMelee(melee0, 0, 1);
  assert.equal(swing.triggered, true);
  assert.ok(swing.next.swingTimer > 0);
  const afterSwing = tickMeleeState(swing.next, 2.0);
  assert.equal(afterSwing.ready, true);

  // Target straight ahead within range hits; target directly behind misses; point-blank hits
  assert.equal(isTargetInMeleeArc(0, 0, 0, 80, 0, 16), true);
  assert.equal(isTargetInMeleeArc(0, 0, 0, -80, 0, 16), false);
  assert.equal(isTargetInMeleeArc(0, 0, 0, -15, 0, 10), true);
  assert.equal(isTargetInMeleeArc(0, 0, 0, 200, 0, 16), false);
});

test('Wave-2 #2: Hideout base facilities upgrade cleanly, scale bonuses, and accrue/claim capped passive coins', () => {
  assert.equal(HIDEOUT_FACILITIES.length, 4);
  const t0 = 1_700_000_000_000;
  let state = createInitialHideoutState(t0);
  const baseBonuses = computeHideoutBonuses(state);
  assert.equal(baseBonuses.damageMult, 1);
  assert.equal(baseBonuses.bonusMaxHp, 0);

  const armoryCost0 = getHideoutUpgradeCost('armory', 0);
  assert.ok(armoryCost0 > 0);

  // Insufficient coins fails safely
  const fail = upgradeHideoutFacility(state, 'armory', armoryCost0 - 1);
  assert.equal(fail.ok, false);
  assert.equal(fail.next.levels.armory, 0);

  // Sufficient coins upgrades armory and generator_room
  const up1 = upgradeHideoutFacility(state, 'armory', 5000);
  assert.equal(up1.ok, true);
  state = up1.next;
  assert.equal(state.levels.armory, 1);

  const upGen = upgradeHideoutFacility(state, 'generator_room', 5000);
  assert.equal(upGen.ok, true);
  state = upGen.next;

  const bonuses = computeHideoutBonuses(state);
  assert.ok(bonuses.damageMult > 1.05);
  assert.equal(bonuses.bonusStartMaterials, 1);
  assert.ok(bonuses.cooldownMult < 1);

  // Passive coins accumulate after 10 minutes and cap at 8h / maxBank
  const tenMinLater = t0 + 10 * 60_000;
  const pending10m = computePendingHideoutCoins(state, tenMinLater);
  assert.ok(pending10m > 0);

  const dayLater = t0 + 24 * 60 * 60_000;
  const pendingCapped = computePendingHideoutCoins(state, dayLater);
  assert.equal(pendingCapped, 600 + state.levels.generator_room * 450);

  const claimed = claimHideoutPassiveCoins(state, tenMinLater);
  assert.equal(claimed.coinsClaimed, pending10m);
  assert.equal(claimed.next.lastClaimAtMs, tenMinLater);
  assert.equal(computePendingHideoutCoins(claimed.next, tenMinLater), 0);

  // Max level guard
  assert.equal(getHideoutUpgradeCost('armory', MAX_HIDEOUT_LEVEL), 0);
});

test('Wave-2 #3: Legendary weapon evolution requires Lv3+, boss cores, and coins across all 10 weapons', () => {
  assert.equal(Object.keys(WEAPON_EVOLUTIONS).length, 10);
  let state = createInitialWeaponEvolutionState();
  assert.equal(isWeaponEvolved(state, 'pipe_pistol'), false);

  // Level too low
  const lowLv = evolveWeapon(state, 'pipe_pistol', 2, 1000);
  assert.equal(lowLv.ok, false);
  assert.equal(lowLv.reason, 'level_low');

  // Missing boss cores
  const noCores = evolveWeapon(state, 'pipe_pistol', 3, 1000);
  assert.equal(noCores.ok, false);
  assert.equal(noCores.reason, 'no_cores');

  // Add boss cores, insufficient coins
  state = addBossCores(state, 2);
  const noCoins = evolveWeapon(state, 'pipe_pistol', 3, 10);
  assert.equal(noCoins.ok, false);
  assert.equal(noCoins.reason, 'no_coins');

  // Successful evolution deducts cores and marks weapon evolved
  const ok = evolveWeapon(state, 'pipe_pistol', 3, 500);
  assert.equal(ok.ok, true);
  assert.equal(ok.coinCost, WEAPON_EVOLUTIONS.pipe_pistol.coinCost);
  assert.equal(ok.next.bossCores, 2 - WEAPON_EVOLUTIONS.pipe_pistol.coreCost);
  assert.equal(isWeaponEvolved(ok.next, 'pipe_pistol'), true);

  // Cannot evolve twice
  const dup = evolveWeapon(ok.next, 'pipe_pistol', 5, 5000);
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'already_evolved');
});

test('Wave-2 #4: Dynamic world events cycle through airdrop, convoy_rescue, and radiation_zone and award completion', () => {
  let state = createInitialWorldEventState();
  assert.equal(state.activeEvent, null);

  // Step past initial cooldown -> spawns airdrop
  const step1 = stepWorldEvents(state, 100, 100, 30, true);
  assert.ok(step1.justSpawned);
  assert.equal(step1.justSpawned.kind, 'airdrop');
  state = step1.next;

  // Standing inside airdrop zone for 3s completes it
  const ev = state.activeEvent!;
  const step2 = stepWorldEvents(state, ev.x, ev.y, 3.0, true);
  assert.ok(step2.justCompleted);
  assert.equal(step2.justCompleted.kind, 'airdrop');
  assert.equal(step2.next.activeEvent, null);

  // Check spawn sequence covers all 3 kinds
  assert.equal(spawnNextWorldEvent(0, 0, 0, 0).kind, 'airdrop');
  assert.equal(spawnNextWorldEvent(1, 0, 0, 0).kind, 'convoy_rescue');
  const rad = spawnNextWorldEvent(2, 0, 0, 0);
  assert.equal(rad.kind, 'radiation_zone');

  const radStep = stepWorldEvents(
    { activeEvent: rad, cooldownRemaining: 10, eventCounter: 3 },
    rad.x,
    rad.y,
    1.0,
    true
  );
  assert.equal(radStep.playerInsideRadiation, true);
});

test('Wave-2 #5: Boss Rush cycles through all 11 biome bosses sequentially and triggers victory at 11/11', () => {
  assert.equal(BOSS_RUSH_SEQUENCE.length, 11);
  assert.ok(BOSS_RUSH_REWARD_TL > 0 && BOSS_RUSH_REWARD_CORES > 0 && BOSS_RUSH_REWARD_SCORE > 0);

  let state = createInitialBossRushState(true);
  assert.equal(state.currentMapId, BOSS_RUSH_SEQUENCE[0]);
  assert.equal(state.defeatedCount, 0);

  const spawnTick = stepBossRushTimer(state, 3.0);
  assert.equal(spawnTick.shouldSpawnBossNow, true);
  state = spawnTick.state;

  // Defeat first 10 bosses
  for (let i = 0; i < 10; i++) {
    const adv = advanceBossRushOnKill(state);
    assert.equal(adv.justCompletedAll, false);
    assert.equal(adv.nextMapId, BOSS_RUSH_SEQUENCE[i + 1]);
    state = adv.state;
  }
  assert.equal(state.defeatedCount, 10);

  // 11th boss completes Boss Rush
  const finalAdv = advanceBossRushOnKill(state);
  assert.equal(finalAdv.justCompletedAll, true);
  assert.equal(finalAdv.state.completed, true);
  assert.equal(finalAdv.state.defeatedCount, 11);
  assert.equal(formatBossRushClock(125), '02:05');
});

test('Wave-2 #6: Bestiary tracks 4 zombies + 11 bosses, mastery tiers, and +30% elemental weakness multiplier', () => {
  assert.equal(BESTIARY_ENTRIES.length, 15);
  let state = createInitialBestiaryState();
  assert.equal(getTotalBestiaryDiscovered(state), 0);

  // Walker is weak to fire; mastery thresholds are [10, 40, 120]
  state = recordBestiaryKill(state, 'walker', 120);
  assert.equal(getTotalBestiaryDiscovered(state), 1);
  assert.equal(getBestiaryMasteryTier(state, 'walker'), 3);

  const matching = computeBestiaryDamageMultiplier(state, 'walker', 'fire');
  assert.equal(matching.weaknessTriggered, true);
  assert.equal(matching.masteryBonusPct, 15);
  assert.ok(Math.abs(matching.totalMult - 1.15 * 1.3) < 1e-6);

  const nonMatching = computeBestiaryDamageMultiplier(state, 'walker', 'ice');
  assert.equal(nonMatching.weaknessTriggered, false);
  assert.ok(Math.abs(nonMatching.totalMult - 1.15) < 1e-6);
});

test('Wave-2 #7: Daily login streak (7-day UTC) and 30-tier Season Pass enforce once-per-day and dedupe tier claims', () => {
  assert.equal(DAILY_STREAK_REWARDS.length, 7);
  assert.equal(SEASON_PASS_TIERS.length, 30);

  const day1Ms = Date.UTC(2026, 6, 1, 10, 0, 0);
  const day2Ms = Date.UTC(2026, 6, 2, 12, 0, 0);
  let state = createInitialSeasonPassState();
  assert.equal(canClaimDailyReward(state, day1Ms), true);

  const claim1 = claimDailyLoginReward(state, day1Ms);
  assert.equal(claim1.ok, true);
  assert.equal(claim1.dayClaimed, 1);
  assert.equal(claim1.coinsAwarded, 80);
  state = claim1.nextState;

  // Same UTC day cannot claim again
  assert.equal(canClaimDailyReward(state, day1Ms + 3600_000), false);
  assert.equal(claimDailyLoginReward(state, day1Ms + 3600_000).ok, false);

  // Next consecutive UTC day advances streak to day 2
  const claim2 = claimDailyLoginReward(state, day2Ms);
  assert.equal(claim2.ok, true);
  assert.equal(claim2.dayClaimed, 2);
  state = claim2.nextState;

  // Add enough XP to unlock tier 1 and claim it
  state = addSeasonXp(state, SEASON_PASS_TIERS[0].xpRequired);
  assert.ok(getCurrentSeasonTier(state.xp) >= 1);
  assert.ok(countClaimableSeasonRewards(state, day2Ms) >= 1);

  const tierClaim = claimSeasonTierReward(state, 1);
  assert.equal(tierClaim.ok, true);
  assert.ok(tierClaim.coinsAwarded > 0);

  // Duplicate tier claim blocked
  const tierDup = claimSeasonTierReward(tierClaim.nextState, 1);
  assert.equal(tierDup.ok, false);
});

test('Wave-2 #8 & #9: Clan normalization and Ghost Replay checkpoint compression + interpolation', () => {
  assert.equal(normalizeClanTag(' zms-99!! '), 'ZMS99');
  assert.equal(normalizeClanName('  Gece   Avcıları  '), 'Gece Avcıları');
  assert.equal(makeClanIdFromTag('ZMS99'), 'clan_zms99');

  const rawPoints = Array.from({ length: 150 }, (_, i) => ({
    t: i * 5,
    score: i * 100,
    kills: i * 3,
    round: 1 + Math.floor(i / 20),
  }));
  const compact = compressGhostCheckpoints(rawPoints);
  assert.ok(compact.length <= MAX_GHOST_CHECKPOINTS);
  assert.equal(compact[compact.length - 1].t, rawPoints[rawPoints.length - 1].t);

  const sanitized = sanitizeGhostRun({
    uid: 'u1',
    displayName: 'Alpha',
    mapId: 'standard',
    finalScore: 5000,
    finalKills: 120,
    finalRound: 5,
    durationSec: 120,
    checkpoints: [
      { t: 10, score: 500, kills: 10, round: 1 },
      { t: 20, score: 1500, kills: 30, round: 2 },
    ],
  });
  assert.ok(sanitized);
  assert.equal(sanitized.hunterId, 'male');

  const mid = interpolateGhostAtTime(sanitized, 15);
  assert.ok(mid);
  assert.equal(mid.score, 1000);
  assert.equal(mid.kills, 20);
});

test('Wave-2 #10: Run summary card exporter degrades gracefully without DOM (SSR/Node)', () => {
  const sampleSummary = {
    score: 4250,
    bestScore: 4250,
    round: 6,
    kills: 138,
    coins: 420,
    chunksDiscovered: 12,
    isNewBest: true,
    bossCoresEarned: 2,
    seasonXpEarned: 350,
  };
  const opts = {
    playerName: 'Avcı',
    hunterName: 'Kaan',
    mapName: 'Şehir Devriyesi',
    modeLabel: 'Hayatta Kalma',
    lang: 'tr' as const,
  };
  assert.equal(renderRunSummaryCardDataUrl(sampleSummary, opts), null);
  assert.equal(downloadRunSummaryCard(sampleSummary, opts), false);
});
