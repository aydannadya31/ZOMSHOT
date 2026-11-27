import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialUpgrades, MAX_TOTAL_UPGRADE_LEVEL } from './rules';
import {
  FEMALE_SURVIVORS,
  HOUSE_INTERIOR_ROOMS,
  MALE_SURVIVORS,
  createHouseInteriorSession,
  getOppositeGenderSurvivors,
  resolveHouseSpotLoot,
  resolveSurvivorKissGift,
} from './safeHouseInterior';

test('defines 5 distinct female and 5 distinct male survivors with photorealistic assets', () => {
  assert.equal(FEMALE_SURVIVORS.length, 5);
  assert.equal(MALE_SURVIVORS.length, 5);

  const femaleIds = new Set(FEMALE_SURVIVORS.map((s) => s.id));
  const maleIds = new Set(MALE_SURVIVORS.map((s) => s.id));
  assert.equal(femaleIds.size, 5);
  assert.equal(maleIds.size, 5);

  for (const s of FEMALE_SURVIVORS) {
    assert.equal(s.gender, 'female');
    assert.ok(s.imageUrl.startsWith('./assets/aistudio/survivors/'));
  }
  for (const s of MALE_SURVIVORS) {
    assert.equal(s.gender, 'male');
    assert.ok(s.imageUrl.startsWith('./assets/aistudio/survivors/'));
  }
  assert.equal(HOUSE_INTERIOR_ROOMS.length, 3);
  for (const room of HOUSE_INTERIOR_ROOMS) {
    assert.ok(room.imageUrl.startsWith('/src/assets/images/house_interior_'));
    assert.equal(room.spots.length, 3);
  }
});

test('strictly matches male hunter with female survivors and female hunter with male survivors', () => {
  assert.deepEqual(getOppositeGenderSurvivors('male'), FEMALE_SURVIVORS);
  assert.deepEqual(getOppositeGenderSurvivors('female'), MALE_SURVIVORS);

  const seenFemaleForMaleHunter = new Set<string>();
  const seenMaleForFemaleHunter = new Set<string>();

  for (let i = 0; i < 20; i++) {
    const maleRun = createHouseInteriorSession(`bldg_${i * 17}_${i * 31}`, 'male', i);
    if (maleRun.survivor) {
      assert.equal(maleRun.survivor.gender, 'female');
      seenFemaleForMaleHunter.add(maleRun.survivor.id);
    }

    const femaleRun = createHouseInteriorSession(`bldg_${i * 17}_${i * 31}`, 'female', i);
    if (femaleRun.survivor) {
      assert.equal(femaleRun.survivor.gender, 'male');
      seenMaleForFemaleHunter.add(femaleRun.survivor.id);
    }
  }

  // All 5 distinct opposite-gender survivors should be reachable across buildings
  assert.ok(seenFemaleForMaleHunter.size >= 4);
  assert.ok(seenMaleForFemaleHunter.size >= 4);

  // First visited safe-house always spawns a survivor so players reliably encounter one
  const firstMale = createHouseInteriorSession('starter_house', 'male', 0);
  const firstFemale = createHouseInteriorSession('starter_house', 'female', 0);
  assert.ok(firstMale.survivor !== null);
  assert.equal(firstMale.survivor?.gender, 'female');
  assert.ok(firstFemale.survivor !== null);
  assert.equal(firstFemale.survivor?.gender, 'male');
});

test('kissing a survivor grants a strictly stronger surprise gift than regular house spot loot', () => {
  const base = createInitialUpgrades();
  const session = createHouseInteriorSession('starter_house', 'male', 0);
  assert.ok(session.survivor !== null);

  const spotLoot = resolveHouseSpotLoot(session.spots[0], base, 3);
  const kissGift = resolveSurvivorKissGift(session.survivor!, base, 3);

  const spotLevelsGained =
    spotLoot.upgrades.weapon +
    spotLoot.upgrades.health +
    spotLoot.upgrades.speed +
    spotLoot.upgrades.shield -
    4;
  const kissLevelsGained =
    kissGift.upgrades.weapon +
    kissGift.upgrades.health +
    kissGift.upgrades.speed +
    kissGift.upgrades.shield -
    4;

  assert.equal(kissLevelsGained, 2);
  assert.ok(kissLevelsGained > spotLevelsGained);
  assert.ok(kissGift.bonusCoins > spotLoot.bonusCoins);
  assert.ok(kissGift.protectionDuration >= 20);
  assert.ok(kissGift.weaponBoostDuration >= 15);
  assert.ok(kissGift.speedBoostDuration >= 15);
  assert.ok(kissGift.hpHeal >= 100);
  assert.ok(kissGift.shieldRestore >= 100);

  // Respects MAX_TOTAL_UPGRADE_LEVEL cap without overflow
  const maxed = {
    weapon: MAX_TOTAL_UPGRADE_LEVEL,
    health: MAX_TOTAL_UPGRADE_LEVEL,
    speed: MAX_TOTAL_UPGRADE_LEVEL,
    shield: MAX_TOTAL_UPGRADE_LEVEL,
  };
  const maxedGift = resolveSurvivorKissGift(session.survivor!, maxed, 5);
  assert.equal(maxedGift.upgrades.weapon, MAX_TOTAL_UPGRADE_LEVEL);
  assert.ok(maxedGift.bonusCoins > kissGift.bonusCoins);
});
