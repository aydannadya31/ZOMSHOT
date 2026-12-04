import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROUND_DURATION,
  MAX_LIVES,
  MAX_TOTAL_UPGRADE_LEVEL,
  MAX_UPGRADE_LEVEL,
  ZOMBIE_CATALOG,
  angleToDirection8,
  applyDamageToPlayer,
  applyDamageToZombie,
  applySurpriseChestReward,
  applyUpgradePurchase,
  applyZombieBiteLifesteal,
  calculateKillScore,
  canAffordUpgrade,
  computeBossMaxHp,
  computeBossProfile,
  computePlayerStats,
  computeWaveDifficulty,
  computeZombieMaxHp,
  computeZombieShotsToKill,
  countMaxedUpgrades,
  createInitialUpgrades,
  formatTimer,
  getDistrictArchetypeWeights,
  getUpgradeCost,
  getUpgradeMastery,
  hasAllFourUpgradesMaxed,
  hasSuperOrb,
  isBossRound,
  pickZombieArchetype,
  resolvePlayerDeathLife,
} from './rules';
import { resolveMassZombieInspectSweep } from './arsenal';
import {
  BARRICADE_LONG_SIDE,
  BARRICADE_SHORT_SIDE,
  CHUNK_SIZE,
  canPlaceBarricadeAt,
  computeBarricadePlacement,
  findOpenSpotsInChunk,
  generateCityChunk,
  getChunkExplosiveBarrelSpecs,
  getChunkMaterialSpecs,
  getChunkSurpriseChestSpec,
  pointCollidesWithObstacles,
  resolveCircleObstacles,
  worldToChunkCoord,
} from './cityGen';

test('default round duration is 2 minutes (120 seconds) and formats cleanly', () => {
  assert.equal(DEFAULT_ROUND_DURATION, 120);
  assert.equal(formatTimer(120), '02:00');
  assert.equal(formatTimer(65), '01:05');
  assert.equal(formatTimer(0.2), '00:01');
  assert.equal(formatTimer(0), '00:00');
});

test('upgrade purchase deducts coins, increments level, and respects max cap', () => {
  const upgrades = createInitialUpgrades();
  const cost = getUpgradeCost('weapon', 1);
  assert.ok(cost > 0);
  assert.equal(canAffordUpgrade(cost - 1, 'weapon', upgrades), false);
  assert.equal(canAffordUpgrade(cost, 'weapon', upgrades), true);

  const failRes = applyUpgradePurchase(cost - 1, upgrades, 'weapon');
  assert.equal(failRes.ok, false);
  assert.equal(failRes.upgrades.weapon, 1);

  const okRes = applyUpgradePurchase(cost + 10, upgrades, 'weapon');
  assert.equal(okRes.ok, true);
  assert.equal(okRes.coins, 10);
  assert.equal(okRes.upgrades.weapon, 2);

  const maxed = { ...upgrades, weapon: MAX_TOTAL_UPGRADE_LEVEL };
  assert.equal(canAffordUpgrade(99999, 'weapon', maxed), false);
  assert.equal(applyUpgradePurchase(99999, maxed, 'weapon').ok, false);
});

test('player stats scale up across weapon, health, speed, and shield upgrades', () => {
  const base = computePlayerStats(createInitialUpgrades());
  const upgraded = computePlayerStats({ weapon: 4, health: 3, speed: 3, shield: 3 });

  assert.ok(upgraded.damage > base.damage);
  assert.ok(upgraded.pellets > base.pellets);
  assert.ok(upgraded.fireInterval < base.fireInterval);
  assert.ok(upgraded.maxHp > base.maxHp);
  assert.ok(upgraded.moveSpeed > base.moveSpeed);
  assert.ok(upgraded.maxShield > base.maxShield);
});

test('shield absorbs damage first before depleting HP and reaches lethal death', () => {
  const partial = applyDamageToPlayer(100, 30, 20);
  assert.equal(partial.shield, 10);
  assert.equal(partial.hp, 100);
  assert.equal(partial.absorbedByShield, 20);
  assert.equal(partial.dead, false);

  const spillover = applyDamageToPlayer(100, 15, 40);
  assert.equal(spillover.shield, 0);
  assert.equal(spillover.hp, 75);
  assert.equal(spillover.hpDamage, 25);
  assert.equal(spillover.dead, false);

  const lethal = applyDamageToPlayer(20, 10, 35);
  assert.equal(lethal.shield, 0);
  assert.equal(lethal.hp, 0);
  assert.equal(lethal.dead, true);
});

test('surprise chest grants upgrades and buffs for all 4 categories', () => {
  const base = createInitialUpgrades();

  const w = applySurpriseChestReward('weapon', base);
  assert.equal(w.upgrades.weapon, 2);
  assert.ok(w.weaponBoostDuration > 0);

  const h = applySurpriseChestReward('health', base);
  assert.equal(h.upgrades.health, 2);
  assert.ok(h.hpHeal > 0);

  const s = applySurpriseChestReward('speed', base);
  assert.equal(s.upgrades.speed, 2);
  assert.ok(s.speedBoostDuration > 0);

  const sh = applySurpriseChestReward('shield', base);
  assert.equal(sh.upgrades.shield, 2);
  assert.ok(sh.shieldRestore > 0);
});

test('infinite city generator produces deterministic chunks in all directions with open spawn crossroads', () => {
  const c0a = generateCityChunk(0, 0);
  const c0b = generateCityChunk(0, 0);
  assert.deepEqual(c0a, c0b);

  // Spawn center (320, 320) must be completely clear of obstacles
  assert.equal(pointCollidesWithObstacles(CHUNK_SIZE * 0.5, CHUNK_SIZE * 0.5, 40, c0a.obstacles), false);

  // Negative and positive coordinates in all directions generate validly
  const dirs = [
    [-3, 0],
    [4, 0],
    [0, -5],
    [0, 6],
    [-2, -2],
    [3, -4],
  ];
  for (const [cx, cy] of dirs) {
    const chunk = generateCityChunk(cx, cy);
    assert.equal(chunk.key, `${cx},${cy}`);
    assert.equal(chunk.roadHorizontal, true);
    assert.equal(chunk.roadVertical, true);
    // Center of avenue intersection must be walkable
    const centerX = cx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
    const centerY = cy * CHUNK_SIZE + CHUNK_SIZE * 0.5;
    assert.equal(pointCollidesWithObstacles(centerX, centerY, 24, chunk.obstacles), false);
  }

  // Starter chunk guarantees a nearby surprise chest in an unobstructed spot
  const starterChest = getChunkSurpriseChestSpec(0, 0, c0a);
  assert.ok(starterChest !== null);
  assert.equal(pointCollidesWithObstacles(starterChest.x, starterChest.y, 18, c0a.obstacles), false);
});

test('worldToChunkCoord handles negative coordinates cleanly and collision slides player out', () => {
  assert.equal(worldToChunkCoord(0), 0);
  assert.equal(worldToChunkCoord(639), 0);
  assert.equal(worldToChunkCoord(640), 1);
  assert.equal(worldToChunkCoord(-1), -1);
  assert.equal(worldToChunkCoord(-640), -1);
  assert.equal(worldToChunkCoord(-641), -2);

  const res = resolveCircleObstacles(105, 100, 18, [
    { x: 100, y: 80, w: 60, h: 60, kind: 'building', variant: 0, roofTone: 0, floors: 1 },
  ]);
  assert.equal(res.collided, true);
  assert.ok(res.x <= 82.1);
});

test('wave difficulty scales up across rounds and supports all 4 zombie archetypes', () => {
  const early = computeWaveDifficulty(1, 5);
  const lateR1 = computeWaveDifficulty(1, 90);
  const round3 = computeWaveDifficulty(3, 60);

  assert.ok(lateR1.maxActiveZombies > early.maxActiveZombies);
  assert.ok(round3.hpScale > lateR1.hpScale);
  assert.ok(round3.spawnInterval < early.spawnInterval);

  const seen = new Set<string>();
  for (let i = 0; i < 100; i++) {
    seen.add(pickZombieArchetype(round3.weights, i / 100));
  }
  assert.equal(seen.size, 4);
});

test('direction8 and combo kill scoring work accurately', () => {
  assert.equal(angleToDirection8(0), 'E');
  assert.equal(angleToDirection8(Math.PI / 2), 'S');
  assert.equal(angleToDirection8(Math.PI), 'W');
  assert.equal(angleToDirection8(-Math.PI / 2), 'N');

  assert.equal(calculateKillScore(100, 1), 100);
  assert.ok(calculateKillScore(100, 5) > 100);
});

test('male shotgun hunter and female marksman hunter have distinct combat stats', () => {
  const upgrades = createInitialUpgrades();
  const male = computePlayerStats(upgrades, false, false, 'male');
  const female = computePlayerStats(upgrades, false, false, 'female');

  assert.equal(male.weaponName, 'Pompalı Tüfek');
  assert.equal(female.weaponName, 'Keskin Tüfek');
  assert.ok(female.damage > male.damage);
  assert.ok(female.pierce > male.pierce);
  assert.ok(female.moveSpeed > male.moveSpeed);
  assert.ok(male.maxShield > female.maxShield);
});

test('zombie archetypes have distinct speed/durability/armor traits and all spawn from Round 1', () => {
  const { walker, runner, brute, spitter } = ZOMBIE_CATALOG;
  assert.ok(runner.baseSpeed > walker.baseSpeed * 1.5);
  assert.ok(brute.baseHp > walker.baseHp * 3);
  assert.ok(brute.armor > 0);
  assert.ok(brute.knockbackResist < walker.knockbackResist);
  assert.ok(spitter.scoreValue > walker.scoreValue);

  // Armor mitigates raw damage on Brutes
  const armoredHit = applyDamageToZombie(100, 50, brute.armor);
  assert.ok(armoredHit.effectiveDamage < 50);
  assert.equal(armoredHit.hp, 100 - armoredHit.effectiveDamage);
  assert.equal(armoredHit.killed, false);

  // Early Round 1 already allows random spawning of all 4 archetypes
  const early = computeWaveDifficulty(1, 0);
  const seenEarly = new Set<string>();
  for (let i = 0; i < 100; i++) {
    seenEarly.add(pickZombieArchetype(early.weights, i / 100));
  }
  assert.equal(seenEarly.size, 4);

  // District weights amplify thematic archetypes without zeroing others
  const ind = getDistrictArchetypeWeights(early.weights, 'industrial');
  const ave = getDistrictArchetypeWeights(early.weights, 'avenue');
  const crt = getDistrictArchetypeWeights(early.weights, 'courtyard');
  assert.ok(ind.brute > early.weights.brute);
  assert.ok(ave.runner > early.weights.runner);
  assert.ok(crt.spitter > early.weights.spitter);

  // Chunk open-spot sampler returns unobstructed positions inside the chunk
  const chunk = generateCityChunk(2, -1);
  let seed = 42;
  const deterministicRng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const spots = findOpenSpotsInChunk(chunk, 3, deterministicRng);
  assert.ok(spots.length >= 2);
  for (const s of spots) {
    assert.equal(pointCollidesWithObstacles(s.x, s.y, 24, chunk.obstacles), false);
  }
});

test('zombies die in 1 bullet on Round 1, +1 bullet per round up to Round 7, then gain speed and bite lifesteal', () => {
  const upgrades = createInitialUpgrades();
  const maleLv1 = computePlayerStats(upgrades, false, false, 'male');
  const femaleLv1 = computePlayerStats(upgrades, false, false, 'female');

  // Exact 1..7 shots to kill for standard zombies across Rounds 1..7 for both hunters
  for (let round = 1; round <= 7; round++) {
    assert.equal(computeZombieShotsToKill(round, 'walker'), round);
    assert.equal(computeZombieShotsToKill(round, 'runner'), round);
    assert.equal(computeZombieShotsToKill(round, 'spitter'), round);

    const hp = computeZombieMaxHp(round, 'walker');
    assert.equal(Math.ceil(hp / maleLv1.damage), round);
    assert.equal(Math.ceil(hp / femaleLv1.damage), round);
  }

  // Round 8+ caps base shot count at 7 while increasing speed every round
  assert.equal(computeZombieShotsToKill(8, 'walker'), 7);
  assert.equal(computeZombieShotsToKill(10, 'walker'), 7);

  const d7 = computeWaveDifficulty(7, 0);
  const d8 = computeWaveDifficulty(8, 0);
  const d9 = computeWaveDifficulty(9, 0);
  assert.equal(d7.lifestealActive, false);
  assert.equal(d8.lifestealActive, true);
  assert.ok(d8.speedScale > d7.speedScale + 0.1);
  assert.ok(d9.speedScale > d8.speedScale + 0.1);

  // Bite lifesteal is inactive <= Round 7 and heals half of player HP lost on Round 8+
  const noHeal = applyZombieBiteLifesteal(80, 175, 20, 7);
  assert.equal(noHeal.healed, 0);
  assert.equal(noHeal.hp, 80);

  const healedR8 = applyZombieBiteLifesteal(80, 175, 20, 8);
  assert.equal(healedR8.healed, 10);
  assert.equal(healedR8.hp, 90);

  // Never exceeds zombie maxHp
  const capped = applyZombieBiteLifesteal(170, 175, 24, 9);
  assert.equal(capped.hp, 175);
  assert.equal(capped.healed, 5);
});

test('starter chunk guarantees a safe-house rest building, barricade materials, and an explosive barrel', () => {
  const c0 = generateCityChunk(0, 0);
  const safeHouses = c0.obstacles.filter((o) => o.kind === 'building' && o.isSafeHouse);
  assert.equal(safeHouses.length, 1);

  const mats = getChunkMaterialSpecs(0, 0, c0);
  assert.ok(mats.length >= 1);
  assert.equal(pointCollidesWithObstacles(mats[0].x, mats[0].y, 18, c0.obstacles), false);

  const barrels = getChunkExplosiveBarrelSpecs(0, 0, c0);
  assert.ok(barrels.length >= 1);
  assert.equal(pointCollidesWithObstacles(barrels[0].x, barrels[0].y, 16, c0.obstacles), false);
});

test('prestige upgrades advance Base 1..8 -> 1..5 Stars -> 1..5 Blue Diamonds -> Prismatic Super Orb', () => {
  const baseMax = getUpgradeMastery(MAX_UPGRADE_LEVEL);
  assert.equal(baseMax.tier, 'base');
  assert.equal(baseMax.subLevel, 8);
  assert.equal(baseMax.isTierMax, true);
  assert.equal(baseMax.nextPromotionKind, 'star');

  // Promoting past Base Lv 8 grants 1 Star & re-opens Lv 1/8 with stacked power
  const promo1 = applyUpgradePurchase(5000, { weapon: 8, health: 1, speed: 1, shield: 1 }, 'weapon');
  assert.equal(promo1.ok, true);
  assert.equal(promo1.promotedTo, 'star');
  const star1 = getUpgradeMastery(promo1.upgrades.weapon);
  assert.equal(star1.tier, 'star');
  assert.equal(star1.marks, 1);
  assert.equal(star1.subLevel, 1);

  // After 5 Stars maxed (totalLevel 48), next upgrade grants 1 Blue Diamond (totalLevel 49)
  const star5Max = getUpgradeMastery(48);
  assert.equal(star5Max.tier, 'star');
  assert.equal(star5Max.marks, 5);
  assert.equal(star5Max.subLevel, 8);
  assert.equal(star5Max.nextPromotionKind, 'diamond');

  const diamond1 = getUpgradeMastery(49);
  assert.equal(diamond1.tier, 'diamond');
  assert.equal(diamond1.marks, 1);
  assert.equal(diamond1.subLevel, 1);

  // After 5 Blue Diamonds maxed (totalLevel 88), next upgrade unlocks Prismatic Super Orb (89)
  const diamond5Max = getUpgradeMastery(88);
  assert.equal(diamond5Max.tier, 'diamond');
  assert.equal(diamond5Max.marks, 5);
  assert.equal(diamond5Max.nextPromotionKind, 'orb');

  const orb = getUpgradeMastery(MAX_TOTAL_UPGRADE_LEVEL);
  assert.equal(orb.tier, 'orb');
  assert.equal(orb.isUltimate, true);
  assert.equal(orb.nextPromotionKind, 'max');
  assert.equal(hasSuperOrb({ weapon: MAX_TOTAL_UPGRADE_LEVEL, health: 1, speed: 1, shield: 1 }), true);

  // Stats monotonically increase across Base -> Star -> Blue Diamond -> Super Orb
  const sBase = computePlayerStats({ weapon: 8, health: 8, speed: 8, shield: 8 });
  const sStar = computePlayerStats({ weapon: 25, health: 25, speed: 25, shield: 25 });
  const sDiamond = computePlayerStats({ weapon: 65, health: 65, speed: 65, shield: 65 });
  const sOrb = computePlayerStats({
    weapon: MAX_TOTAL_UPGRADE_LEVEL,
    health: MAX_TOTAL_UPGRADE_LEVEL,
    speed: MAX_TOTAL_UPGRADE_LEVEL,
    shield: MAX_TOTAL_UPGRADE_LEVEL,
  });
  assert.ok(sStar.damage > sBase.damage);
  assert.ok(sDiamond.damage > sStar.damage);
  assert.ok(sOrb.damage > sDiamond.damage);
  assert.ok(sOrb.maxHp > sDiamond.maxHp);
  assert.ok(sOrb.passiveDamageReduction > 0.25);
});

test('surprise chest hitting max level grants extra zombie protection shield (-60% damage)', () => {
  // Reaching tier max (7 -> 8) grants extra protection
  const hitTierMax = applySurpriseChestReward('weapon', { weapon: 7, health: 1, speed: 1, shield: 1 });
  assert.equal(hitTierMax.upgrades.weapon, 8);
  assert.ok(hitTierMax.protectionDuration >= 15);
  assert.ok(hitTierMax.shieldRestore > 0);

  // Already at ultimate orb also grants extra protection
  const atOrb = applySurpriseChestReward('shield', {
    weapon: 1,
    health: 1,
    speed: 1,
    shield: MAX_TOTAL_UPGRADE_LEVEL,
  });
  assert.ok(atOrb.protectionDuration >= 15);

  // Damage reduction mitigates zombie damage cleanly
  const unshielded = applyDamageToPlayer(100, 0, 40, 0);
  const protectedHit = applyDamageToPlayer(100, 0, 40, 0.6);
  assert.equal(unshielded.hpDamage, 40);
  assert.equal(protectedHit.hpDamage, 16);
});

test('boss round occurs every 5 rounds and 3-lives system revives twice before game over', () => {
  assert.equal(isBossRound(1), false);
  assert.equal(isBossRound(4), false);
  assert.equal(isBossRound(5), true);
  assert.equal(isBossRound(10), true);
  assert.equal(isBossRound(15), true);
  assert.ok(computeBossMaxHp(10) > computeBossMaxHp(5));
  assert.ok(ZOMBIE_CATALOG.boss.scale > ZOMBIE_CATALOG.brute.scale);

  // 3 lives progression: 3 -> 2 (revive), 2 -> 1 (revive), 1 -> 0 (game over)
  assert.equal(MAX_LIVES, 3);
  const d1 = resolvePlayerDeathLife(3);
  assert.equal(d1.revived, true);
  assert.equal(d1.gameOver, false);
  assert.equal(d1.nextLives, 2);

  const d2 = resolvePlayerDeathLife(d1.nextLives);
  assert.equal(d2.revived, true);
  assert.equal(d2.gameOver, false);
  assert.equal(d2.nextLives, 1);

  const d3 = resolvePlayerDeathLife(d2.nextLives);
  assert.equal(d3.revived, false);
  assert.equal(d3.gameOver, true);
  assert.equal(d3.nextLives, 0);
});

test('main boss scales HP, damage, armor, speed, and titles based on both round and player upgrades', () => {
  const baseUpgrades = createInitialUpgrades();
  const midUpgrades = { weapon: 8, health: 8, speed: 6, shield: 7 };
  const starUpgrades = { weapon: 24, health: 20, speed: 18, shield: 20 };

  const r5Base = computeBossProfile(5, baseUpgrades, 'male');
  const r5Mid = computeBossProfile(5, midUpgrades, 'male');
  const r5Star = computeBossProfile(5, starUpgrades, 'male');
  const r10Mid = computeBossProfile(10, midUpgrades, 'male');
  const r15Star = computeBossProfile(15, starUpgrades, 'female');

  // Round 5 base boss is genuinely tough (> 2400 HP, >= 30% armor)
  assert.ok(r5Base.maxHp >= 2400);
  assert.ok(r5Base.armor >= 0.3);
  assert.equal(r5Base.tier, 1);

  // Higher player upgrades make the same Boss round significantly tougher so it cannot be melted
  assert.ok(r5Mid.maxHp > r5Base.maxHp * 1.8);
  assert.ok(r5Star.maxHp > r5Mid.maxHp * 1.5);
  assert.ok(r5Star.damage > r5Base.damage);
  assert.ok(r5Star.armor > r5Base.armor);
  assert.ok(r5Star.speed > r5Base.speed);

  // Higher Boss rounds have distinct escalating tiers, names, and even higher stats
  assert.equal(r10Mid.tier, 2);
  assert.notEqual(r10Mid.name, r5Base.name);
  assert.ok(r10Mid.maxHp > r5Mid.maxHp);
  assert.ok(r10Mid.damage > r5Mid.damage);
  assert.ok(r15Star.tier === 3 && r15Star.maxHp > r5Star.maxHp);
});

test('hasClearLineOfSight blocks targeting zombies behind buildings while allowing unobstructed shots', async () => {
  const { hasClearLineOfSight } = await import('./cityGen');
  const building = {
    x: 200,
    y: 100,
    w: 140,
    h: 120,
    kind: 'building' as const,
    variant: 0,
    roofTone: 0,
    floors: 2,
  };

  // Zombie directly on the opposite side of the building -> blocked
  assert.equal(hasClearLineOfSight(120, 160, 400, 160, [building], 3), false);

  // Diagonal shot passing through the building -> blocked
  assert.equal(hasClearLineOfSight(150, 80, 380, 240, [building], 3), false);

  // Zombie in the open street above the building -> clear line of sight
  assert.equal(hasClearLineOfSight(120, 60, 400, 60, [building], 3), true);

  // Zombie standing on the same side as the player -> clear line of sight
  assert.equal(hasClearLineOfSight(120, 160, 180, 160, [building], 3), true);
});

test('vehicle spawn density is reduced to ~1/4 across world chunks and starter chunk has 1 vehicle', async () => {
  const { getChunkVehicleSpecs } = await import('./cityGen');
  const starter = generateCityChunk(0, 0);
  const starterVehicles = getChunkVehicleSpecs(0, 0, starter);
  assert.equal(starterVehicles.length, 1);

  let totalVehicles = 0;
  let checkedChunks = 0;
  for (let cx = -10; cx <= 10; cx++) {
    for (let cy = -10; cy <= 10; cy++) {
      if (cx === 0 && cy === 0) continue;
      const chunk = generateCityChunk(cx, cy);
      totalVehicles += getChunkVehicleSpecs(cx, cy, chunk).length;
      checkedChunks++;
    }
  }
  const density = totalVehicles / checkedChunks;
  // Previously ~0.78; now 1/4 (~0.195, slightly lower after roadblock avoidance)
  assert.ok(density >= 0.08 && density <= 0.28, `Expected ~1/4 vehicle density, got ${density.toFixed(3)}`);
});

test('maps generate impassable full-width roadblock barricades while keeping spawn open and >=2 exits per chunk', async () => {
  const { ROAD_WIDTH } = await import('./cityGen');

  // Spawn chunk (0,0) must have no roadblocks
  const spawn = generateCityChunk(0, 0);
  assert.equal(spawn.obstacles.some((o) => o.isRoadblock), false);

  let roadblockCount = 0;
  const blockedEast = new Set<string>();
  const blockedSouth = new Set<string>();

  for (let cx = -6; cx <= 6; cx++) {
    for (let cy = -6; cy <= 6; cy++) {
      const chunk = generateCityChunk(cx, cy);
      const rbs = chunk.obstacles.filter((o) => o.isRoadblock);
      assert.ok(rbs.length <= 1, 'Each chunk places at most 1 roadblock');
      for (const rb of rbs) {
        roadblockCount++;
        const span = Math.max(rb.w, rb.h);
        assert.ok(span >= ROAD_WIDTH, `Roadblock must span full road width (${span} >= ${ROAD_WIDTH})`);
        if (rb.h > rb.w) {
          blockedEast.add(`${cx},${cy}`);
        } else {
          blockedSouth.add(`${cx},${cy}`);
        }
      }
    }
  }

  // Meaningful number of roadblocks across the city forcing detours
  assert.ok(roadblockCount >= 20, `Expected frequent roadblocks across 13x13 grid, got ${roadblockCount}`);

  // Every interior chunk must retain at least 2 open exits (never trapped)
  for (let cx = -5; cx <= 5; cx++) {
    for (let cy = -5; cy <= 5; cy++) {
      const eastBlocked = blockedEast.has(`${cx},${cy}`);
      const southBlocked = blockedSouth.has(`${cx},${cy}`);
      const westBlocked = blockedEast.has(`${cx - 1},${cy}`);
      const northBlocked = blockedSouth.has(`${cx},${cy - 1}`);
      const openExits =
        (eastBlocked ? 0 : 1) +
        (southBlocked ? 0 : 1) +
        (westBlocked ? 0 : 1) +
        (northBlocked ? 0 : 1);
      assert.ok(openExits >= 2, `Chunk (${cx},${cy}) must have >=2 open exits, got ${openExits}`);
    }
  }
});

test('safe-house survivor interaction uses gift-request labels instead of kiss labels', async () => {
  const { getTranslations } = await import('./i18n');
  const tr = getTranslations('tr');
  const en = getTranslations('en');
  assert.equal(tr.kissSurvivorBtn, 'Hediye İste');
  assert.equal(tr.kissedBadge, 'Hediye Alındı');
  assert.equal(en.kissSurvivorBtn, 'Ask for Gift');
  assert.equal(en.kissedBadge, 'Gift Claimed');
});

test('hasAllFourUpgradesMaxed requires all 4 upgrades at max without altering hasSuperOrb', () => {
  const noneMax = createInitialUpgrades();
  assert.equal(countMaxedUpgrades(noneMax), 0);
  assert.equal(hasAllFourUpgradesMaxed(noneMax), false);

  const oneMax = { weapon: MAX_TOTAL_UPGRADE_LEVEL, health: 1, speed: 1, shield: 1 };
  assert.equal(countMaxedUpgrades(oneMax), 1);
  assert.equal(hasSuperOrb(oneMax), true);
  assert.equal(hasAllFourUpgradesMaxed(oneMax), false);

  const threeMax = {
    weapon: MAX_TOTAL_UPGRADE_LEVEL,
    health: MAX_TOTAL_UPGRADE_LEVEL,
    speed: MAX_TOTAL_UPGRADE_LEVEL,
    shield: MAX_TOTAL_UPGRADE_LEVEL - 1,
  };
  assert.equal(countMaxedUpgrades(threeMax), 3);
  assert.equal(hasAllFourUpgradesMaxed(threeMax), false);

  const allFourMax = {
    weapon: MAX_TOTAL_UPGRADE_LEVEL,
    health: MAX_TOTAL_UPGRADE_LEVEL,
    speed: MAX_TOTAL_UPGRADE_LEVEL,
    shield: MAX_TOTAL_UPGRADE_LEVEL,
  };
  assert.equal(countMaxedUpgrades(allFourMax), 4);
  assert.equal(hasAllFourUpgradesMaxed(allFourMax), true);
});

test('resolveMassZombieInspectSweep collects all 7 gifts (5 Super + 2 Mega = 3840 coins) per visible zombie', () => {
  const maxed = {
    weapon: MAX_TOTAL_UPGRADE_LEVEL,
    health: MAX_TOTAL_UPGRADE_LEVEL,
    speed: MAX_TOTAL_UPGRADE_LEVEL,
    shield: MAX_TOTAL_UPGRADE_LEVEL,
  };

  const empty = resolveMassZombieInspectSweep([], maxed);
  assert.equal(empty.zombiesSwept, 0);
  assert.equal(empty.totalGiftsFound, 0);
  assert.equal(empty.totalCoinsGained, 0);
  assert.equal(empty.grantsProtection, false);

  const sweep = resolveMassZombieInspectSweep(
    [
      { zombieId: 101, archetype: 'walker', variant: 'male', extraSkinIdx: -1, zombieName: 'Aylak' },
      { zombieId: 102, archetype: 'runner', variant: 'female', extraSkinIdx: 0, zombieName: 'Koşucu' },
      { zombieId: 103, archetype: 'brute', variant: 'male', extraSkinIdx: 1, zombieName: 'Zırhlı Dev' },
    ],
    maxed
  );
  assert.equal(sweep.zombiesSwept, 3);
  assert.equal(sweep.superFound, 15);
  assert.equal(sweep.megaFound, 6);
  assert.equal(sweep.totalGiftsFound, 21);
  assert.equal(sweep.totalCoinsGained, 3840 * 3);
  assert.equal(sweep.grantsProtection, true);
  assert.deepEqual(sweep.upgrades, maxed);
});

test('computeBarricadePlacement centers on clicked/tapped target, auto-orients perpendicular, and validates obstacle clearance', () => {
  // Click/tap north of player -> horizontal wall centered on exact target
  const north = computeBarricadePlacement(500, 320, 500, 500);
  assert.equal(north.horizontal, true);
  assert.equal(north.w, BARRICADE_LONG_SIDE);
  assert.equal(north.h, BARRICADE_SHORT_SIDE);
  assert.equal(north.cx, 500);
  assert.equal(north.cy, 320);
  assert.equal(north.x + north.w * 0.5, 500);
  assert.equal(north.y + north.h * 0.5, 320);

  // Click/tap east of player -> vertical wall centered on exact target
  const east = computeBarricadePlacement(720, 500, 500, 500);
  assert.equal(east.horizontal, false);
  assert.equal(east.w, BARRICADE_SHORT_SIDE);
  assert.equal(east.h, BARRICADE_LONG_SIDE);
  assert.equal(east.cx, 720);
  assert.equal(east.cy, 500);

  // Explicit orientation override flips horizontal/vertical cleanly
  const forcedHorizontal = computeBarricadePlacement(720, 500, 500, 500, true);
  assert.equal(forcedHorizontal.horizontal, true);
  assert.equal(forcedHorizontal.w, BARRICADE_LONG_SIDE);

  const building = {
    x: 450,
    y: 260,
    w: 120,
    h: 120,
    kind: 'building' as const,
    variant: 0,
    roofTone: 0,
    floors: 2,
  };

  // Placing directly on top of a building is rejected
  assert.equal(canPlaceBarricadeAt(north, [building]), false);

  // Placing cleanly on open street away from building is accepted
  const openRoad = computeBarricadePlacement(300, 320, 500, 500);
  assert.equal(canPlaceBarricadeAt(openRoad, [building]), true);

  // Placing so an outer end clips deep into a building wall is rejected
  const clippedEnd = computeBarricadePlacement(432, 320, 432, 500, true);
  assert.equal(canPlaceBarricadeAt(clippedEnd, [building]), false);
});

test('hunter dossiers provide rich TR/EN lore, real base stats, and upcoming character teasers', async () => {
  const {
    HUNTER_DOSSIERS,
    PLAYABLE_HUNTER_ORDER,
    UPCOMING_HUNTER_TEASERS,
    getHunterBaseStats,
  } = await import('./hunters');
  const { isMaleHunter, isShotgunHunter, isValidHunterId } = await import('./rules');

  assert.deepEqual(PLAYABLE_HUNTER_ORDER, [
    'male',
    'female',
    'female2',
    'male3',
    'male2',
    'female3',
  ]);
  assert.ok(UPCOMING_HUNTER_TEASERS.length >= 2);

  for (const id of PLAYABLE_HUNTER_ORDER) {
    assert.equal(isValidHunterId(id), true);
    const d = HUNTER_DOSSIERS[id];
    assert.ok(d.name.length > 0);
    assert.ok(d.bioTr.length > 40 && d.bioEn.length > 40);
    assert.ok(d.perkDetailTr.length > 20 && d.perkDetailEn.length > 20);
    assert.ok(d.strengthsTr.length >= 3 && d.strengthsEn.length >= 3);
  }

  assert.equal(isValidHunterId('unknown_hunter'), false);
  assert.equal(isMaleHunter('male'), true);
  assert.equal(isMaleHunter('male2'), true);
  assert.equal(isMaleHunter('male3'), true);
  assert.equal(isMaleHunter('female'), false);
  assert.equal(isMaleHunter('female2'), false);
  assert.equal(isMaleHunter('female3'), false);
  assert.equal(isShotgunHunter('male'), true);
  assert.equal(isShotgunHunter('male3'), true);
  assert.equal(isShotgunHunter('female2'), false);
  assert.equal(isShotgunHunter('male2'), false);
  assert.equal(isShotgunHunter('female3'), false);

  for (const teaser of UPCOMING_HUNTER_TEASERS) {
    assert.ok(teaser.codenameTr.length > 0 && teaser.codenameEn.length > 0);
    assert.ok(teaser.teaserTr.length > 20 && teaser.teaserEn.length > 20);
  }

  const kaanStats = getHunterBaseStats('male');
  const elifStats = getHunterBaseStats('female');
  const asyaStats = getHunterBaseStats('female2');
  const demirStats = getHunterBaseStats('male3');
  const tarikStats = getHunterBaseStats('male2');
  const miraStats = getHunterBaseStats('female3');

  assert.ok(kaanStats.maxShield > elifStats.maxShield);
  assert.ok(elifStats.moveSpeed > kaanStats.moveSpeed);
  assert.ok(elifStats.damage > kaanStats.damage);
  assert.ok(demirStats.maxHp > kaanStats.maxHp && demirStats.maxShield > kaanStats.maxShield);
  assert.ok(miraStats.moveSpeed > elifStats.moveSpeed);
  assert.ok(asyaStats.maxHp > elifStats.maxHp && asyaStats.maxShield > elifStats.maxShield);
  assert.ok(tarikStats.fireRatePerSec > kaanStats.fireRatePerSec);
});





