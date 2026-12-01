import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CHRONO_MAGNIFIER_IMAGE,
  CHRONO_WATCH_IMAGE,
  MEGA_SURPRISE_TOTAL_COINS,
  MEGA_SURPRISE_TOTAL_LEVEL_BOOST,
  OUTFITS_CATALOG,
  VEHICLES_CATALOG,
  WEAPONS_CATALOG,
  applyWeaponPurchaseOrUpgrade,
  computeWeaponCombatStats,
  createInitialWeaponLevels,
  createZombieInspectionSession,
  getUnlockedOutfits,
  getWeaponUpgradeCost,
  isOutfitUnlocked,
  isWeaponUnlocked,
  resolveZombieInspectSpot,
} from './arsenal';
import { createInitialUpgrades } from './rules';

test('All 10 weapon, 10 outfit, 15 vehicle, and 2 chrono image files exist on disk', () => {
  assert.equal(WEAPONS_CATALOG.length, 10);
  for (const w of WEAPONS_CATALOG) {
    const abs = path.resolve(process.cwd(), 'public', w.imageUrl.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing weapon asset: ${abs}`);
  }

  assert.equal(OUTFITS_CATALOG.length, 10);
  for (const o of OUTFITS_CATALOG) {
    const abs = path.resolve(process.cwd(), 'public', o.imageUrl.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing outfit asset: ${abs}`);
  }

  assert.equal(VEHICLES_CATALOG.length, 15);
  for (const v of VEHICLES_CATALOG) {
    const abs = path.resolve(process.cwd(), 'public', v.imageUrl.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing vehicle asset: ${abs}`);
  }

  for (const asset of [CHRONO_WATCH_IMAGE, CHRONO_MAGNIFIER_IMAGE]) {
    const abs = path.resolve(process.cwd(), 'public', asset.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing chrono asset: ${abs}`);
  }
});

test('Weapons can be unlocked and upgraded independently with scaling combat stats', () => {
  let levels = createInitialWeaponLevels();
  assert.equal(isWeaponUnlocked(levels, 'pipe_pistol'), true);
  assert.equal(isWeaponUnlocked(levels, 'flare_sawnoff'), true);
  assert.equal(isWeaponUnlocked(levels, 'wasteland_ak'), false);

  // Unlock wasteland AK
  const unlockCost = getWeaponUpgradeCost('wasteland_ak', 0);
  const unlockRes = applyWeaponPurchaseOrUpgrade(unlockCost + 500, 'wasteland_ak', levels);
  assert.equal(unlockRes.success, true);
  assert.equal(unlockRes.action, 'unlock');
  assert.equal(unlockRes.levels.wasteland_ak, 1);
  assert.equal(unlockRes.levels.pipe_pistol, 1); // other weapons unaffected

  // Upgrade wasteland AK independently
  levels = unlockRes.levels;
  const lv1Stats = computeWeaponCombatStats('wasteland_ak', 1, 1, false, 'male');
  const upgRes = applyWeaponPurchaseOrUpgrade(500, 'wasteland_ak', levels);
  assert.equal(upgRes.success, true);
  assert.equal(upgRes.action, 'upgrade');
  assert.equal(upgRes.levels.wasteland_ak, 2);
  assert.equal(upgRes.levels.pipe_pistol, 1);

  const lv2Stats = computeWeaponCombatStats('wasteland_ak', 2, 1, false, 'male');
  assert.ok(lv2Stats.damage > lv1Stats.damage);
  assert.ok(lv2Stats.fireInterval < lv1Stats.fireInterval);

  // Rotary launcher has explosive splash radius
  const launcherStats = computeWeaponCombatStats('rotary_launcher', 1, 1, false, 'male');
  assert.ok(launcherStats.splashRadius >= 100);
});

test('Warrior outfits start with Lv 1 starter models and unlock higher tiers as player levels up', () => {
  const lv1 = getUnlockedOutfits(1);
  assert.equal(lv1.length, 2);
  assert.equal(isOutfitUnlocked('street_leather', 1), true);
  assert.equal(isOutfitUnlocked('plate_hoodie', 1), true);
  assert.equal(isOutfitUnlocked('camo_bandolier', 1), false);
  assert.equal(isOutfitUnlocked('camo_bandolier', 2), true);
  assert.equal(isOutfitUnlocked('juggernaut_steel', 10), false);
  assert.equal(isOutfitUnlocked('juggernaut_steel', 11), true);
  assert.equal(getUnlockedOutfits(12).length, 10);
});

test('Chrono Watch X-Ray inspection has 5 Super + 2 Mega spots granting +5 all powers & +3000 coins', () => {
  const session = createZombieInspectionSession(42, 'walker', 'female', 2, 'Yürüyen');
  const superSpots = session.spots.filter((s) => s.kind === 'super');
  const megaSpots = session.spots.filter((s) => s.kind === 'mega');

  assert.equal(superSpots.length, 5);
  assert.equal(megaSpots.length, 2);

  let upgrades = createInitialUpgrades();
  let megaCoins = 0;
  let megaAllSteps = 0;

  for (const spot of megaSpots) {
    const res = resolveZombieInspectSpot(spot, upgrades);
    assert.equal(res.foundNow, true);
    upgrades = res.upgrades;
    megaCoins += res.coinsGained;
    megaAllSteps += res.powerStepsToAll;
  }

  assert.equal(megaAllSteps, MEGA_SURPRISE_TOTAL_LEVEL_BOOST);
  assert.equal(megaCoins, MEGA_SURPRISE_TOTAL_COINS);
  assert.equal(upgrades.weapon, 1 + 5);
  assert.equal(upgrades.health, 1 + 5);
  assert.equal(upgrades.speed, 1 + 5);
  assert.equal(upgrades.shield, 1 + 5);
});

test('Every weapon has a distinct shell casing visual spec and valid in-hand orientation spec', async () => {
  const { getWeaponCasingSpec, getWeaponHandHoldSpec } = await import('./arsenal');
  const signatures = new Set<string>();
  for (const w of WEAPONS_CATALOG) {
    const c = getWeaponCasingSpec(w.id);
    const h = getWeaponHandHoldSpec(w.id);
    assert.ok(c.length > 0 && c.thickness > 0);
    assert.ok(c.ejectSpeedMax >= c.ejectSpeedMin);
    assert.ok(h.drawLength >= 24 && h.muzzleDist >= 20);
    assert.ok(h.normalizeRad > 0 && h.normalizeRad < Math.PI / 2);
    signatures.add(`${c.shape}|${c.bodyColor}|${c.rimColor}|${c.length}`);
  }
  assert.equal(signatures.size, WEAPONS_CATALOG.length, 'Each of the 10 weapons must eject a visually distinct shell casing');
});

test('Warrior outfits can be upgraded independently up to Level 12 with scaling HP, shield, armor, and speed', async () => {
  const {
    MAX_OUTFIT_UPGRADE_LEVEL,
    applyOutfitUpgrade,
    canAffordOutfitUpgrade,
    computeOutfitStats,
    createInitialOutfitLevels,
    getOutfitUpgradeCost,
  } = await import('./arsenal');

  let levels = createInitialOutfitLevels();
  for (const outfit of OUTFITS_CATALOG) {
    assert.equal(levels[outfit.id], 1, `${outfit.id} must start at Lv 1`);
  }

  const lv1Stats = computeOutfitStats('street_leather', levels.street_leather);
  const costLv1 = getOutfitUpgradeCost('street_leather', 1);
  assert.ok(costLv1 > 0);
  assert.equal(canAffordOutfitUpgrade(costLv1 - 1, 'street_leather', levels, 1), false);
  assert.equal(canAffordOutfitUpgrade(costLv1, 'street_leather', levels, 1), true);
  // Locked outfit cannot be upgraded at player level 1
  assert.equal(canAffordOutfitUpgrade(99999, 'juggernaut_steel', levels, 1), false);

  // Insufficient coins fails cleanly without mutating levels
  const failRes = applyOutfitUpgrade(costLv1 - 1, 'street_leather', levels, 1);
  assert.equal(failRes.success, false);
  assert.equal(failRes.levels.street_leather, 1);

  // Upgrade street_leather all the way to MAX_OUTFIT_UPGRADE_LEVEL (12)
  let coins = 50000;
  for (let expectedLv = 2; expectedLv <= MAX_OUTFIT_UPGRADE_LEVEL; expectedLv++) {
    const stepCost = getOutfitUpgradeCost('street_leather', expectedLv - 1);
    const res = applyOutfitUpgrade(coins, 'street_leather', levels, 1);
    assert.equal(res.success, true);
    assert.equal(res.cost, stepCost);
    assert.equal(res.coins, coins - stepCost);
    assert.equal(res.levels.street_leather, expectedLv);
    assert.equal(res.levels.plate_hoodie, 1, 'Other outfits must remain unaffected');
    coins = res.coins;
    levels = res.levels;
  }

  // Capped at max level
  assert.equal(getOutfitUpgradeCost('street_leather', MAX_OUTFIT_UPGRADE_LEVEL), 0);
  assert.equal(canAffordOutfitUpgrade(99999, 'street_leather', levels, 12), false);
  const maxRes = applyOutfitUpgrade(99999, 'street_leather', levels, 12);
  assert.equal(maxRes.success, false);

  // Max-level outfit stats strictly exceed Level 1 stats
  const lvMaxStats = computeOutfitStats('street_leather', MAX_OUTFIT_UPGRADE_LEVEL);
  assert.ok(lvMaxStats.bonusHp > lv1Stats.bonusHp);
  assert.ok(lvMaxStats.bonusShield > lv1Stats.bonusShield);
  assert.ok(lvMaxStats.bonusArmor > lv1Stats.bonusArmor);
  assert.ok(lvMaxStats.bonusSpeedPct > lv1Stats.bonusSpeedPct);
});

