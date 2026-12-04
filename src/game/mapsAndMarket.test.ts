import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyContinuousMissionEvent,
  buildContinuousMission,
  computeNoDamageStreakSpec,
  CONTINUOUS_MISSION_TEMPLATES,
  syncContinuousMissionContext,
} from './continuousMissions';
import {
  ALL_GAME_MAP_IDS,
  applyMapDifficultyToWave,
  computeBiomeModifiers,
  GAME_MAPS,
  getGameMapSpec,
  getPaidGameMaps,
  isMapUnlocked,
  isPointInSwampBogWater,
  isWildernessMap,
  scaleZombieStatsForMap,
  WILDERNESS_MAP_IDS,
  type GameMapId,
} from './maps';
import {
  COIN_TO_TL_BASE_RATE,
  COIN_TO_TL_MIN_CONVERT,
  COIN_TO_TL_PACKAGE_BY_ID,
  consumeOwnedExtraLife,
  convertAllCoinsToTl,
  createInitialMarketProfile,
  creditCoinVault,
  creditTurkishLira,
  deductSpentCoinsFromSources,
  getHunterStatUpgradePriceTl,
  getMarketOutfitUpgradePriceTl,
  getMarketWeaponUpgradePriceTl,
  getVehicleUpgradePriceTl,
  LV_CRYSTAL_PRICE_TL,
  MARKET_PRODUCT_BY_ID,
  mergeMarketProfiles,
  purchaseHunterStatUpgrade,
  purchaseLevelCrystal,
  purchaseMapLicense,
  purchaseMarketOutfitUpgrade,
  purchaseMarketProduct,
  purchaseMarketWeaponUpgrade,
  purchaseTlWithCoins,
  purchaseVehicleUpgrade,
  sanitizeMarketProfile,
  selectUnlockedMap,
} from './market';
import {
  computeHunterUpgradeBonus,
  getHunterBaseStats,
  getHunterEffectiveStats,
  MAX_HUNTER_STAT_LEVEL,
} from './hunters';
import {
  computeVehicleUpgradeBonus,
  MAX_VEHICLE_UPGRADE_LEVEL,
} from './vehiclesAndCorpses';
import { createInitialAccountProgression, MAX_ACCOUNT_LEVEL } from './accountLevel';
import { computeWaveDifficulty, createInitialUpgrades } from './rules';
import { sanitizeSavedRunSnapshot } from './savedRun';
import {
  createInitialOutfitLevels,
  createInitialWeaponLevels,
  isOutfitUnlocked,
  MAX_OUTFIT_UPGRADE_LEVEL,
  MAX_WEAPON_UPGRADE_LEVEL,
} from './arsenal';

test('all 10 paid arenas are strictly harder than Standard across swarm, spawn, HP, speed, and damage', () => {
  const std = getGameMapSpec('standard');
  const paid = getPaidGameMaps();
  assert.equal(GAME_MAPS.length, 11);
  assert.equal(paid.length, 10);
  assert.equal(WILDERNESS_MAP_IDS.length, 5);

  const baseWave = computeWaveDifficulty(2, 45);
  const stdWave = applyMapDifficultyToWave(baseWave, std);
  const stdZombie = scaleZombieStatsForMap('walker', 100, 90, 12, 5, 25, std);

  for (const map of paid) {
    assert.ok(map.priceTl > 0, `${map.id} must have a positive TL price`);
    assert.ok(map.zombieCountMult > std.zombieCountMult, `${map.id} zombieCountMult > standard`);
    assert.ok(map.spawnRateMult > std.spawnRateMult, `${map.id} spawnRateMult > standard`);
    assert.ok(map.zombieHpMult > std.zombieHpMult, `${map.id} zombieHpMult > standard`);
    assert.ok(map.zombieSpeedMult > std.zombieSpeedMult, `${map.id} zombieSpeedMult > standard`);
    assert.ok(map.zombieDamageMult > std.zombieDamageMult, `${map.id} zombieDamageMult > standard`);

    const mapWave = applyMapDifficultyToWave(baseWave, map);
    assert.ok(
      mapWave.maxActiveZombies > stdWave.maxActiveZombies,
      `${map.id} maxActiveZombies > standard`
    );
    assert.ok(mapWave.spawnInterval < stdWave.spawnInterval, `${map.id} spawnInterval faster`);

    const scaled = scaleZombieStatsForMap('walker', 100, 90, 12, 5, 25, map);
    assert.ok(scaled.maxHp > stdZombie.maxHp, `${map.id} HP > standard`);
    assert.ok(scaled.speed > stdZombie.speed, `${map.id} speed > standard`);
    assert.ok(scaled.damage > stdZombie.damage, `${map.id} damage > standard`);
    assert.ok(scaled.scoreValue > stdZombie.scoreValue, `${map.id} score bonus > standard`);
  }
});

test('zombie spawn frequency escalates monotonically from Standard through Tier VI across intervals, batches, and roaming packs', async () => {
  const { computeChunkRoamPackSize, computeMapSpawnBatch } = await import('./maps');
  const ordered = [...GAME_MAPS].sort((a, b) => a.order - b.order);
  const baseWave = computeWaveDifficulty(2, 30);

  assert.equal(ordered[0].id, 'standard');
  assert.equal(ordered[0].spawnRateMult, 1.0);

  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1];
    const curr = ordered[i];
    assert.ok(
      curr.spawnRateMult > prev.spawnRateMult,
      `${curr.id} spawnRateMult (${curr.spawnRateMult}) must exceed ${prev.id} (${prev.spawnRateMult})`
    );
    const prevWave = applyMapDifficultyToWave(baseWave, prev);
    const currWave = applyMapDifficultyToWave(baseWave, curr);
    assert.ok(
      currWave.spawnInterval < prevWave.spawnInterval,
      `${curr.id} spawnInterval (${currWave.spawnInterval}) must be faster than ${prev.id} (${prevWave.spawnInterval})`
    );
    assert.ok(
      currWave.maxActiveZombies > prevWave.maxActiveZombies,
      `${curr.id} maxActiveZombies (${currWave.maxActiveZombies}) must exceed ${prev.id} (${prevWave.maxActiveZombies})`
    );
  }

  // Average spawn batch and chunk roam pack size must be strictly higher on top tiers than Standard
  const stdBatch = computeMapSpawnBatch(ordered[0], 10, 0.2);
  const topBatch = computeMapSpawnBatch(ordered[ordered.length - 1], 10, 0.2);
  assert.ok(topBatch > stdBatch);

  const stdPack = computeChunkRoamPackSize(ordered[0], 0.8);
  const topPack = computeChunkRoamPackSize(ordered[ordered.length - 1], 0.8);
  assert.ok(topPack > stdPack);
});

test('paid maps require individual purchase in Market before selection', () => {
  let profile = createInitialMarketProfile();
  assert.equal(isMapUnlocked('standard', profile.unlockedMapIds), true);
  assert.equal(isMapUnlocked('industrial_foundry', profile.unlockedMapIds), false);

  // Blocked selection while locked
  const blockedSelect = selectUnlockedMap(profile, 'industrial_foundry');
  assert.equal(blockedSelect.ok, false);
  assert.equal(blockedSelect.profile.selectedMapId, 'standard');

  // Blocked purchase with insufficient TL
  const blockedBuy = purchaseMapLicense(profile, 'industrial_foundry');
  assert.equal(blockedBuy.ok, false);
  assert.equal(blockedBuy.reason, 'insufficient_tl');

  // Credit exact price for industrial_foundry (100 TL)
  const foundry = getGameMapSpec('industrial_foundry');
  profile = creditTurkishLira(profile, foundry.priceTl);
  const bought = purchaseMapLicense(profile, 'industrial_foundry');
  assert.equal(bought.ok, true);
  assert.equal(bought.profile.tlBalance, 0);
  assert.equal(isMapUnlocked('industrial_foundry', bought.profile.unlockedMapIds), true);

  // Other 9 paid maps MUST remain locked
  const others: GameMapId[] = [
    'toxic_harbor',
    'frozen_outpost',
    'crimson_desert',
    'obsidian_citadel',
    'ancient_jungle',
    'cursed_swamp',
    'sunken_temple',
    'crystal_cavern',
    'meteor_crater',
  ];
  for (const id of others) {
    assert.equal(isMapUnlocked(id, bought.profile.unlockedMapIds), false);
    assert.equal(selectUnlockedMap(bought.profile, id).ok, false);
  }

  // Selecting newly unlocked map succeeds
  const selected = selectUnlockedMap(bought.profile, 'industrial_foundry');
  assert.equal(selected.ok, true);
  assert.equal(selected.profile.selectedMapId, 'industrial_foundry');
});

test('Extra Life Market product respects TL price, max stock 10, and clean consumption', () => {
  const extraLifeSpec = MARKET_PRODUCT_BY_ID.extra_life;
  let profile = createInitialMarketProfile();
  assert.equal(purchaseMarketProduct(profile, 'extra_life').ok, false);

  profile = creditTurkishLira(profile, extraLifeSpec.priceTl * (extraLifeSpec.maxStock + 2));
  for (let i = 1; i <= extraLifeSpec.maxStock; i++) {
    const res = purchaseMarketProduct(profile, 'extra_life');
    assert.equal(res.ok, true);
    profile = res.profile;
    assert.equal(profile.ownedExtraLives, i);
  }

  // Buying past max stock fails with max_stock
  const over = purchaseMarketProduct(profile, 'extra_life');
  assert.equal(over.ok, false);
  assert.equal(over.reason, 'max_stock');
  assert.equal(profile.ownedExtraLives, extraLifeSpec.maxStock);

  // Consuming extra life decrements cleanly down to 0
  profile = consumeOwnedExtraLife(profile);
  assert.equal(profile.ownedExtraLives, extraLifeSpec.maxStock - 1);
  const zeroConsumed = consumeOwnedExtraLife({ ...profile, ownedExtraLives: 0 });
  assert.equal(zeroConsumed.ownedExtraLives, 0);
});

test('continuous missions pay Turkish Lira immediately and roll over to next mission without waiting', () => {
  assert.ok(CONTINUOUS_MISSION_TEMPLATES.length >= 10);
  const initial = buildContinuousMission(0, 0, 0, 0, 2);
  assert.equal(initial.missionIndex, 0);
  assert.equal(initial.target, 2);
  assert.ok(initial.rewardTl > 0);

  // Partial progress (1/2)
  const step1 = applyContinuousMissionEvent(
    initial,
    {
      type: 'zombie_killed',
      archetype: 'walker',
      hunterId: 'male',
      fromVehicleRam: false,
      combo: 1,
    },
    2
  );
  assert.equal(step1.justCompleted, false);
  assert.equal(step1.rewardTl, 0);
  assert.equal(step1.state.missionIndex, 0);
  assert.equal(step1.state.progress, 1);

  // Completion (2/2) immediately pays TL and advances to mission #2 (index 1)
  const step2 = applyContinuousMissionEvent(
    step1.state,
    {
      type: 'zombie_killed',
      archetype: 'runner',
      hunterId: 'male',
      fromVehicleRam: false,
      combo: 2,
    },
    2
  );
  assert.equal(step2.justCompleted, true);
  assert.equal(step2.rewardTl, initial.rewardTl);
  assert.equal(step2.state.missionIndex, 1);
  assert.equal(step2.state.totalCompleted, 1);
  assert.equal(step2.state.totalTlEarned, initial.rewardTl);
  assert.equal(step2.state.progress, 0);

  // Verify house_spot_found template also triggers cleanly
  const houseIdx = CONTINUOUS_MISSION_TEMPLATES.findIndex((t) => t.kind === 'house_spots');
  assert.ok(houseIdx >= 0);
  const houseMission = buildContinuousMission(houseIdx, 5, 100, 0, 1);
  const houseDone = applyContinuousMissionEvent(houseMission, { type: 'house_spot_found' });
  assert.equal(houseDone.justCompleted, true);
  assert.equal(houseDone.state.missionIndex, houseIdx + 1);
  assert.equal(houseDone.rewardTl, houseMission.rewardTl);
});

test('no_damage_streak replaces flawless round with 15s tier-1 base scaling by level and map difficulty', () => {
  const streakIdx = CONTINUOUS_MISSION_TEMPLATES.findIndex((t) => t.kind === 'no_damage_streak');
  assert.ok(streakIdx >= 0, 'no_damage_streak mission must exist');
  assert.equal(
    CONTINUOUS_MISSION_TEMPLATES.some((t) => t.id === 'flawless_rounds'),
    false,
    'old full-round flawless mission must be replaced'
  );

  // Tier 1: Level 1, Standard map, Cycle 0 -> exactly 15s ("Hasar almadan 15 saniye dayan")
  const baseSpec = computeNoDamageStreakSpec(0, { playerLevel: 1, mapId: 'standard' });
  assert.equal(baseSpec.targetSeconds, 15);
  const tier1 = buildContinuousMission(streakIdx, streakIdx, 0, 0, undefined, {
    playerLevel: 1,
    mapId: 'standard',
  });
  assert.equal(tier1.target, 15);
  assert.equal(tier1.title, 'Hasar almadan 15 saniye dayan');

  // Higher player level & harder map scale target and reward TL progressively, capped at 45s
  const midScaled = syncContinuousMissionContext(tier1, {
    playerLevel: 5,
    mapId: 'frozen_outpost',
  });
  assert.ok(midScaled.target > tier1.target && midScaled.target <= 45);
  assert.ok(midScaled.rewardTl > tier1.rewardTl);

  const highCap = computeNoDamageStreakSpec(4, { playerLevel: 20, mapId: 'obsidian_citadel' });
  assert.equal(highCap.targetSeconds, 45);

  // Progress ticks up per second, resets to 0 on damage, and completes upon reaching target
  const tick10 = applyContinuousMissionEvent(tier1, { type: 'no_damage_second', streakSeconds: 10 });
  assert.equal(tick10.changed, true);
  assert.equal(tick10.justCompleted, false);
  assert.equal(tick10.state.progress, 10);

  const hitReset = applyContinuousMissionEvent(tick10.state, { type: 'no_damage_reset' });
  assert.equal(hitReset.changed, true);
  assert.equal(hitReset.state.progress, 0);

  const completed = applyContinuousMissionEvent(hitReset.state, {
    type: 'no_damage_second',
    streakSeconds: 15,
  });
  assert.equal(completed.justCompleted, true);
  assert.equal(completed.rewardTl, tier1.rewardTl);
  assert.equal(completed.state.missionIndex, streakIdx + 1);
});

test('mergeMarketProfiles unions unlocked maps and preserves highest balance/stock/arsenal levels', () => {
  const local = {
    ...createInitialMarketProfile(),
    tlBalance: 120,
    ownedExtraLives: 2,
    unlockedMapIds: ['standard', 'industrial_foundry'] as GameMapId[],
    selectedMapId: 'industrial_foundry' as GameMapId,
    weaponLevels: { ...createInitialWeaponLevels(), pipe_pistol: 4, rust_revolver: 2 },
    outfitLevels: { ...createInitialOutfitLevels(), street_leather: 3 },
  };
  const cloud = {
    ...createInitialMarketProfile(),
    tlBalance: 240,
    ownedExtraLives: 1,
    unlockedMapIds: ['standard', 'toxic_harbor'] as GameMapId[],
    selectedMapId: 'toxic_harbor' as GameMapId,
    weaponLevels: { ...createInitialWeaponLevels(), pipe_pistol: 2, scope_sniper: 1 },
    outfitLevels: { ...createInitialOutfitLevels(), plate_hoodie: 5 },
  };
  const merged = mergeMarketProfiles(local, cloud);
  assert.equal(merged.tlBalance, 240);
  assert.equal(merged.ownedExtraLives, 2);
  assert.equal(isMapUnlocked('industrial_foundry', merged.unlockedMapIds), true);
  assert.equal(isMapUnlocked('toxic_harbor', merged.unlockedMapIds), true);
  assert.equal(merged.weaponLevels.pipe_pistol, 4);
  assert.equal(merged.weaponLevels.rust_revolver, 2);
  assert.equal(merged.weaponLevels.scope_sniper, 1);
  assert.equal(merged.outfitLevels.street_leather, 3);
  assert.equal(merged.outfitLevels.plate_hoodie, 5);
});

test('Market sells individual weapon and outfit upgrades permanently in TL', () => {
  let profile = createInitialMarketProfile();

  // Insufficient TL blocks weapon unlock/upgrade
  assert.equal(purchaseMarketWeaponUpgrade(profile, 'rust_revolver').reason, 'insufficient_tl');
  assert.equal(purchaseMarketOutfitUpgrade(profile, 'juggernaut_steel').reason, 'insufficient_tl');

  // Unlock locked weapon (Lv 0 -> Lv 1) then upgrade it (Lv 1 -> Lv 2)
  const unlockPrice = getMarketWeaponUpgradePriceTl('rust_revolver', 0);
  const upgPrice = getMarketWeaponUpgradePriceTl('rust_revolver', 1);
  profile = creditTurkishLira(profile, unlockPrice + upgPrice);

  const unlocked = purchaseMarketWeaponUpgrade(profile, 'rust_revolver');
  assert.equal(unlocked.ok, true);
  assert.equal(unlocked.action, 'unlock');
  assert.equal(unlocked.newLevel, 1);
  assert.equal(unlocked.profile.weaponLevels.rust_revolver, 1);
  assert.equal(unlocked.profile.weaponLevels.pipe_pistol, 1); // other weapons untouched

  const upgraded = purchaseMarketWeaponUpgrade(unlocked.profile, 'rust_revolver');
  assert.equal(upgraded.ok, true);
  assert.equal(upgraded.action, 'upgrade');
  assert.equal(upgraded.newLevel, 2);
  assert.equal(upgraded.profile.tlBalance, 0);

  // Max weapon level blocks further purchases
  const maxedProfile = {
    ...creditTurkishLira(upgraded.profile, 5000),
    weaponLevels: { ...upgraded.profile.weaponLevels, pipe_pistol: MAX_WEAPON_UPGRADE_LEVEL },
  };
  assert.equal(purchaseMarketWeaponUpgrade(maxedProfile, 'pipe_pistol').reason, 'max_level');

  // Outfit upgrade increments target outfit permanently and unlocks it even at Lv 1
  const outfitPrice = getMarketOutfitUpgradePriceTl('juggernaut_steel', 1);
  const outfitRes = purchaseMarketOutfitUpgrade(creditTurkishLira(profile, outfitPrice), 'juggernaut_steel');
  assert.equal(outfitRes.ok, true);
  assert.equal(outfitRes.newLevel, 2);
  assert.equal(outfitRes.profile.outfitLevels.juggernaut_steel, 2);
  assert.equal(outfitRes.profile.outfitLevels.street_leather, 1);
  assert.equal(isOutfitUnlocked('juggernaut_steel', 1, outfitRes.profile.outfitLevels), true);

  // Sanitization clamps and preserves permanent weapon & outfit levels
  const sanitized = sanitizeMarketProfile({
    ...outfitRes.profile,
    weaponLevels: { pipe_pistol: 99, rust_revolver: 3 },
    outfitLevels: { juggernaut_steel: 99, street_leather: 0 },
  });
  assert.equal(sanitized.weaponLevels.pipe_pistol, MAX_WEAPON_UPGRADE_LEVEL);
  assert.equal(sanitized.weaponLevels.rust_revolver, 3);
  assert.equal(sanitized.outfitLevels.juggernaut_steel, MAX_OUTFIT_UPGRADE_LEVEL);
  assert.equal(sanitized.outfitLevels.street_leather, 1);
});

test('+LV Crystal in Market grants permanent +1 Account Level without spending scorePoints', () => {
  const initialProg = { ...createInitialAccountProgression(), scorePoints: 320, accountLevel: 2 };
  let profile = createInitialMarketProfile();

  // Blocked without enough TL
  const denied = purchaseLevelCrystal(profile, initialProg);
  assert.equal(denied.ok, false);
  assert.equal(denied.reason, 'insufficient_tl');
  assert.equal(denied.progression.accountLevel, 2);

  // Purchase with exact TL raises accountLevel by +1 and keeps scorePoints intact
  profile = creditTurkishLira(profile, LV_CRYSTAL_PRICE_TL);
  const bought = purchaseLevelCrystal(profile, initialProg);
  assert.equal(bought.ok, true);
  assert.equal(bought.profile.tlBalance, 0);
  assert.equal(bought.progression.accountLevel, 3);
  assert.equal(bought.progression.scorePoints, 320);

  // Unlimited: +LV Crystal continues working cleanly past Lv.50 and Lv.100
  const atLv50 = purchaseLevelCrystal(creditTurkishLira(profile, 500), {
    ...bought.progression,
    accountLevel: 50,
  });
  assert.equal(atLv50.ok, true);
  assert.equal(atLv50.progression.accountLevel, 51);

  const atLv150 = purchaseLevelCrystal(creditTurkishLira(profile, 500), {
    ...bought.progression,
    accountLevel: 150,
  });
  assert.equal(atLv150.ok, true);
  assert.equal(atLv150.progression.accountLevel, 151);
});

test('sanitizeSavedRunSnapshot preserves valid snapshots and rejects corrupted input', () => {
  assert.equal(sanitizeSavedRunSnapshot(null), null);
  assert.equal(sanitizeSavedRunSnapshot({ round: 0 }), null);
  assert.equal(sanitizeSavedRunSnapshot({ round: 2, lives: 0 }), null);

  const valid = sanitizeSavedRunSnapshot({
    version: 1,
    savedAtMs: 1700000000000,
    mapId: 'frozen_outpost',
    worldSeed: 12345,
    hunterId: 'female',
    round: 4,
    timeRemaining: 84,
    elapsedInRound: 36,
    score: 2450,
    coins: 610,
    kills: 53,
    roundKills: 12,
    lives: 4,
    maxLives: 5,
    hp: 112,
    shield: 45,
    playerX: 480,
    playerY: 520,
    materials: 5,
    timeWatchCharges: 1,
    equippedWeaponId: 'pipe_pistol',
    weaponLevels: createInitialWeaponLevels(),
    equippedOutfitId: 'street_leather',
    highestLevelReached: 4,
    upgrades: createInitialUpgrades(),
    chunksDiscovered: 3,
  });

  assert.ok(valid !== null);
  assert.equal(valid.mapId, 'frozen_outpost');
  assert.equal(valid.hunterId, 'female');
  assert.equal(valid.round, 4);
  assert.equal(valid.lives, 4);
  assert.equal(valid.score, 2450);
  assert.ok(valid.outfitLevels, 'sanitizeSavedRunSnapshot should populate outfitLevels');
  assert.equal(valid.outfitLevels.street_leather, 1);

  // Verify custom outfitLevels persist & clamp cleanly
  const withOutfits = sanitizeSavedRunSnapshot({
    ...valid,
    outfitLevels: {
      ...valid.outfitLevels,
      street_leather: 7,
      plate_hoodie: 99,
      camo_bandolier: 0,
    },
  });
  assert.ok(withOutfits !== null);
  assert.equal(withOutfits.outfitLevels?.street_leather, 7);
  assert.equal(withOutfits.outfitLevels?.plate_hoodie, 12);
  assert.equal(withOutfits.outfitLevels?.camo_bandolier, 1);
});

test('all 11 maps generate distinct outdoor structures and the 5 wilderness worlds have non-urban layouts & interactive biome zones', async () => {
  const { generateCityChunk, getChunkVehicleSpecs } = await import('./cityGen');

  const archSignatures = new Set<string>();
  for (const mapId of ALL_GAME_MAP_IDS) {
    const chunks = [
      generateCityChunk(0, 0, 4242, mapId),
      generateCityChunk(1, 0, 4242, mapId),
      generateCityChunk(0, 1, 4242, mapId),
    ];
    assert.equal(chunks[0].mapId, mapId);
    const allBuildings = chunks.flatMap((c) => c.obstacles.filter((o) => o.kind === 'building'));
    assert.ok(allBuildings.length >= 6, `${mapId} must generate structures across starter chunks`);
    const arches = Array.from(new Set(allBuildings.map((o) => o.architecture ?? 'apartment'))).sort();
    archSignatures.add(arches.join(','));

    // Spawn chunk (0, 0) must always guarantee an enterable Safe-House structure
    const safeHouses = chunks[0].obstacles.filter((o) => o.isSafeHouse);
    assert.ok(safeHouses.length >= 1, `${mapId} spawn chunk must include an enterable Safe-House`);

    if (isWildernessMap(mapId)) {
      // Every wilderness chunk must include active interactive biome zones and zero urban roadblocks/manholes
      for (const chunk of chunks) {
        assert.ok(
          (chunk.biomeZones?.length ?? 0) >= 1,
          `${mapId} chunk (${chunk.cx},${chunk.cy}) must generate at least 1 interactive biomeZone`
        );
        const roadblocks = chunk.obstacles.filter((o) => o.isRoadblock);
        assert.equal(roadblocks.length, 0, `${mapId} wilderness chunk must have zero urban roadblocks`);
        const manholes = chunk.props.filter((p) => p.kind === 'manhole');
        assert.equal(manholes.length, 0, `${mapId} wilderness chunk must have zero urban manholes`);
      }
      // Wilderness spawn vehicle must be rugged off-road variant 11
      const starterVehicles = getChunkVehicleSpecs(0, 0, chunks[0], 4242);
      assert.ok(starterVehicles.length >= 1);
      assert.equal(starterVehicles[0].variant, 11);
    }
  }

  assert.equal(
    archSignatures.size,
    ALL_GAME_MAP_IDS.length,
    'Each of the 11 maps must generate a unique combination of outdoor ObstacleArchitecture types'
  );
});

test('all 5 wilderness biome systems produce distinct active combat modifiers and swamp boardwalk geometry', () => {
  // 1. Ancient Jungle: Healing Spring restores HP & Shield
  const jungleDry = computeBiomeModifiers({ mapId: 'ancient_jungle', inHealingSpring: false });
  const jungleSpring = computeBiomeModifiers({ mapId: 'ancient_jungle', inHealingSpring: true });
  assert.equal(jungleDry.healingPerSec, 0);
  assert.ok(jungleSpring.healingPerSec >= 14);
  assert.ok(jungleSpring.shieldHealPerSec >= 12);

  // 2. Cursed Swamp: Bog water slows player & zombies, boardwalk stays dry
  const swampWater = computeBiomeModifiers({ mapId: 'cursed_swamp', inSwampWater: true });
  assert.ok(swampWater.playerSpeedMult < 1);
  assert.ok(swampWater.zombieSpeedMult < swampWater.playerSpeedMult);
  assert.equal(isPointInSwampBogWater(320, 320, 640), false, 'center pier must be dry');
  assert.equal(isPointInSwampBogWater(60, 60, 640), true, 'deep bog corner must be swamp water');

  // 3. Sunken Temple: Solar Flare boosts fire rate and doubles gold drops
  const solarActive = computeBiomeModifiers({ mapId: 'sunken_temple', solarSurgeActive: true });
  assert.ok(solarActive.fireIntervalMult < 1);
  assert.equal(solarActive.goldDropMult, 2);

  // 4. Crystal Cavern: Resonance grants pierce, 2x shield regen, and chain lightning
  const crystalNear = computeBiomeModifiers({ mapId: 'crystal_cavern', inCrystalResonance: true });
  assert.equal(crystalNear.extraPierce, 1);
  assert.equal(crystalNear.shieldRegenMult, 2);
  assert.equal(crystalNear.chainLightningActive, true);

  // 5. Meteor Crater: Permanent low gravity boosts speed, bullet speed, and knockback
  const lowGrav = computeBiomeModifiers({ mapId: 'meteor_crater' });
  assert.ok(lowGrav.playerSpeedMult > 1.1);
  assert.ok(lowGrav.bulletSpeedMult > 1.2);
  assert.ok(lowGrav.knockbackMult >= 2);
});

test('in-game coins and coinVault convert to TL in Market and bought TL can purchase Market items', () => {
  let profile = createInitialMarketProfile();
  assert.equal(profile.coinVault, 0);

  // Bank leftover coins from a completed run
  profile = creditCoinVault(profile, 350);
  assert.equal(profile.coinVault, 350);

  // Insufficient combined coins (350 vault + 100 run = 450 < 500) fails cleanly
  const deniedPack = purchaseTlWithCoins(profile, 100, 'tl_pack_small');
  assert.equal(deniedPack.ok, false);
  assert.equal(deniedPack.reason, 'insufficient_coins');
  assert.equal(deniedPack.profile.tlBalance, 0);

  // Buying 50 TL pack (500 coins) with 200 live run coins + 350 vault coins spends run coins first, then vault
  const boughtPack = purchaseTlWithCoins(profile, 200, 'tl_pack_small');
  assert.equal(boughtPack.ok, true);
  assert.equal(boughtPack.coinsSpent, 500);
  assert.equal(boughtPack.fromRunCoins, 200);
  assert.equal(boughtPack.tlGained, COIN_TO_TL_PACKAGE_BY_ID.tl_pack_small.tlAmount);
  assert.equal(boughtPack.profile.coinVault, 50);
  assert.equal(boughtPack.profile.tlBalance, 50);

  // Larger pack grants bonus TL (2,000 coins -> 220 TL)
  const bigPack = purchaseTlWithCoins(creditCoinVault(boughtPack.profile, 2_000), 0, 'tl_pack_medium');
  assert.equal(bigPack.ok, true);
  assert.equal(bigPack.tlGained, 220);
  assert.equal(bigPack.profile.tlBalance, 270);

  // Immediately spend the newly purchased TL on an Extra Life AND a paid Map in the Market!
  const boughtLife = purchaseMarketProduct(bigPack.profile, 'extra_life');
  assert.equal(boughtLife.ok, true);
  assert.equal(boughtLife.profile.ownedExtraLives, 1);

  const foundry = getGameMapSpec('industrial_foundry');
  const boughtMap = purchaseMapLicense(boughtLife.profile, 'industrial_foundry');
  assert.equal(boughtMap.ok, true);
  assert.equal(isMapUnlocked('industrial_foundry', boughtMap.profile.unlockedMapIds), true);
  assert.equal(
    boughtMap.profile.tlBalance,
    270 - MARKET_PRODUCT_BY_ID.extra_life.priceTl - foundry.priceTl
  );

  // convertAllCoinsToTl requires at least COIN_TO_TL_MIN_CONVERT (100) coins and preserves remainder
  const tooFew = convertAllCoinsToTl(createInitialMarketProfile(), COIN_TO_TL_MIN_CONVERT - 1);
  assert.equal(tooFew.ok, false);
  assert.equal(tooFew.reason, 'insufficient_coins');

  const convProfile = creditCoinVault(createInitialMarketProfile(), 145);
  const converted = convertAllCoinsToTl(convProfile, 23); // 168 total -> 160 spent -> +16 TL, 8 left in vault
  assert.equal(converted.ok, true);
  assert.equal(converted.coinsSpent, 160);
  assert.equal(converted.tlGained, 160 / COIN_TO_TL_BASE_RATE);
  assert.equal(converted.fromRunCoins, 23);
  assert.equal(converted.profile.coinVault, 8);
  assert.equal(converted.profile.tlBalance, 16);

  // deductSpentCoinsFromSources helper drains run coins before vault coins
  const split = deductSpentCoinsFromSources(120, 400, 300);
  assert.deepEqual(split, {
    ok: true,
    fromRun: 120,
    fromVault: 180,
    nextRunCoins: 0,
    nextCoinVault: 220,
  });

  // Sanitization & cloud merge preserve coinVault (and legacy savedCoins field)
  const hydrated = sanitizeMarketProfile({ savedCoins: 777, tlBalance: 40 });
  assert.equal(hydrated.coinVault, 777);
  const merged = mergeMarketProfiles(
    creditCoinVault(createInitialMarketProfile(), 400),
    creditCoinVault(createInitialMarketProfile(), 950)
  );
  assert.equal(merged.coinVault, 950);
});

test('per-character TL stat upgrades boost effective hunter stats independently and persist across merge/sanitize', () => {
  let profile = createInitialMarketProfile();
  const baseKaan = getHunterBaseStats('male');
  const baseMira = getHunterBaseStats('female3');

  // Insufficient TL blocks stat upgrade
  const denied = purchaseHunterStatUpgrade(profile, 'male', 'hp');
  assert.equal(denied.ok, false);
  assert.equal(denied.reason, 'insufficient_tl');

  // Upgrade Kaan's HP (Lv.0->Lv.2) and Damage (Lv.0->Lv.1) using TL
  const hpCost0 = getHunterStatUpgradePriceTl('hp', 0);
  const hpCost1 = getHunterStatUpgradePriceTl('hp', 1);
  const dmgCost0 = getHunterStatUpgradePriceTl('damage', 0);
  profile = creditTurkishLira(profile, hpCost0 + hpCost1 + dmgCost0);

  const up1 = purchaseHunterStatUpgrade(profile, 'male', 'hp');
  assert.equal(up1.ok, true);
  assert.equal(up1.newLevel, 1);

  const up2 = purchaseHunterStatUpgrade(up1.profile, 'male', 'hp');
  assert.equal(up2.ok, true);
  assert.equal(up2.newLevel, 2);

  const up3 = purchaseHunterStatUpgrade(up2.profile, 'male', 'damage');
  assert.equal(up3.ok, true);
  assert.equal(up3.newLevel, 1);
  assert.equal(up3.profile.tlBalance, 0);

  // Verify effective stats for Kaan increase while Mira stays untouched
  const kaanBonus = computeHunterUpgradeBonus(up3.profile.hunterUpgrades.male);
  assert.equal(kaanBonus.hpBonus, 28);
  assert.equal(kaanBonus.damageBonus, 4);

  const effKaan = getHunterEffectiveStats('male', up3.profile.hunterUpgrades.male);
  assert.equal(effKaan.maxHp, baseKaan.maxHp + 28);
  assert.equal(effKaan.damage, baseKaan.damage + 4);
  const effMira = getHunterEffectiveStats('female3', up3.profile.hunterUpgrades.female3);
  assert.equal(effMira.maxHp, baseMira.maxHp);
  assert.equal(effMira.damage, baseMira.damage);

  // Max level cap is enforced
  const maxed = {
    ...creditTurkishLira(up3.profile, 5000),
    hunterUpgrades: {
      ...up3.profile.hunterUpgrades,
      male: { ...up3.profile.hunterUpgrades.male, hp: MAX_HUNTER_STAT_LEVEL },
    },
  };
  assert.equal(purchaseHunterStatUpgrade(maxed, 'male', 'hp').reason, 'max_level');

  // Sanitization clamps out-of-range values and cloud merge keeps highest per character/stat
  const sanitized = sanitizeMarketProfile({
    hunterUpgrades: {
      male: { hp: 99, shield: -5, speed: 3.9, damage: 2 },
    },
  });
  assert.equal(sanitized.hunterUpgrades.male.hp, MAX_HUNTER_STAT_LEVEL);
  assert.equal(sanitized.hunterUpgrades.male.shield, 0);
  assert.equal(sanitized.hunterUpgrades.male.speed, 3);
  assert.equal(sanitized.hunterUpgrades.male.damage, 2);

  const merged = mergeMarketProfiles(up3.profile, sanitized);
  assert.equal(merged.hunterUpgrades.male.hp, MAX_HUNTER_STAT_LEVEL);
  assert.equal(merged.hunterUpgrades.male.speed, 3);
  assert.equal(merged.hunterUpgrades.male.damage, 2);
});

test('vehicle TL upgrades unlock all-vehicle roof turret, boost fleet bonuses, and persist cleanly', () => {
  let profile = createInitialMarketProfile();
  assert.equal(purchaseVehicleUpgrade(profile, 'turret').reason, 'insufficient_tl');

  const engineCost0 = getVehicleUpgradePriceTl('engine', 0);
  const turretCost0 = getVehicleUpgradePriceTl('turret', 0);
  const fuelCost0 = getVehicleUpgradePriceTl('fuel', 0);
  profile = creditTurkishLira(profile, engineCost0 + turretCost0 + fuelCost0);

  const eng = purchaseVehicleUpgrade(profile, 'engine');
  assert.equal(eng.ok, true);
  assert.equal(eng.newLevel, 1);

  const tur = purchaseVehicleUpgrade(eng.profile, 'turret');
  assert.equal(tur.ok, true);
  assert.equal(tur.newLevel, 1);

  const fuel = purchaseVehicleUpgrade(tur.profile, 'fuel');
  assert.equal(fuel.ok, true);
  assert.equal(fuel.newLevel, 1);
  assert.equal(fuel.profile.tlBalance, 0);

  const bonus = computeVehicleUpgradeBonus(fuel.profile.vehicleUpgrades);
  assert.ok(bonus.speedMult > 1);
  assert.ok(bonus.maxFuelMult > 1);
  assert.ok(bonus.fuelBurnMult < 1);
  assert.equal(bonus.unlockTurretAll, true);
  assert.equal(bonus.turretDamageBonus, 10);

  const maxed = {
    ...creditTurkishLira(fuel.profile, 5000),
    vehicleUpgrades: { ...fuel.profile.vehicleUpgrades, engine: MAX_VEHICLE_UPGRADE_LEVEL },
  };
  assert.equal(purchaseVehicleUpgrade(maxed, 'engine').reason, 'max_level');

  const sanitized = sanitizeMarketProfile({
    vehicleUpgrades: { engine: 99, fuel: -2, ram: 4, armor: 5, turret: 6 },
  });
  assert.equal(sanitized.vehicleUpgrades.engine, MAX_VEHICLE_UPGRADE_LEVEL);
  assert.equal(sanitized.vehicleUpgrades.fuel, 0);
  assert.equal(sanitized.vehicleUpgrades.ram, 4);
  assert.equal(sanitized.vehicleUpgrades.turret, 6);

  const merged = mergeMarketProfiles(fuel.profile, sanitized);
  assert.equal(merged.vehicleUpgrades.engine, MAX_VEHICLE_UPGRADE_LEVEL);
  assert.equal(merged.vehicleUpgrades.fuel, 1);
  assert.equal(merged.vehicleUpgrades.turret, 6);
});


