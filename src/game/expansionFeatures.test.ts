import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HUNTER_ACTIVE_SKILLS,
  createInitialActiveSkillState,
  getHunterActiveSkill,
  tickActiveSkillState,
  triggerActiveSkillState,
} from './activeSkills';
import { BIOME_BOSS_SPECS, getBiomeBossSpec, isBossInEnragePhase } from './biomeBosses';
import {
  EXTRACTION_GENERATOR_CHARGE_SEC,
  EXTRACTION_GENERATOR_COUNT,
  EXTRACTION_HOLDOUT_SEC,
  createInitialExtractionState,
  getExtractionObjectiveTarget,
  stepExtractionState,
} from './extractionMode';
import { GAME_MAPS } from './maps';
import {
  DEFAULT_MOBILE_CONTROL_LAYOUT,
  sanitizeMobileControlLayout,
  scaleHapticPattern,
} from './mobileControls';
import {
  ROGUELIKE_PERKS_CATALOG,
  applyRoguelikePerkSelection,
  computeRoguelikeModifiers,
  rollRoguelikePerkChoices,
} from './roguelikePerks';
import {
  MAX_DRONE_LEVEL,
  TACTICAL_TRAPS,
  computeDroneStats,
  createInitialDroneRuntime,
  getDroneUpgradeCost,
  stepCombatDroneMovement,
  stepManualDroneMovement,
} from './tacticalDefense';
import type { HunterId } from './types';
import {
  WEAPON_ATTACHMENTS,
  WEAPON_ELEMENTS,
  createInitialWeaponModLoadout,
  purchaseOrEquipWeaponAttachment,
  purchaseOrEquipWeaponElement,
  sanitizeWeaponModLoadout,
} from './weaponMods';
import { createInitialWeatherState, stepWeatherState } from './weatherSystem';
import { computeIsoWeekId, getActiveWeeklyChallenge } from './weeklyChallenge';

test('1. Hunter Active Skills cover all 6 hunters with trigger, cooldown, and duration ticking', () => {
  const hunters: HunterId[] = ['male', 'female', 'female2', 'male3', 'male2', 'female3'];
  for (const h of hunters) {
    const spec = getHunterActiveSkill(h);
    assert.equal(spec.hunterId, h);
    assert.ok(spec.cooldownSec >= 10);
    const initial = createInitialActiveSkillState(h);
    assert.equal(initial.ready, true);

    const trig = triggerActiveSkillState(initial, h, 0.8);
    assert.equal(trig.triggered, true);
    assert.equal(trig.next.ready, false);
    assert.ok(trig.next.cooldownRemaining < spec.cooldownSec);

    // Cannot retrigger while on cooldown
    const blocked = triggerActiveSkillState(trig.next, h, 1);
    assert.equal(blocked.triggered, false);

    // Tick down to ready
    const cooled = tickActiveSkillState(trig.next, trig.next.cooldownRemaining + 1);
    assert.equal(cooled.ready, true);
    assert.equal(cooled.activeRemaining, 0);
  }
  assert.equal(Object.keys(HUNTER_ACTIVE_SKILLS).length, 6);
});

test('2. Roguelike Perks draft 3 distinct cards, clamp maxStacks, and compute modifiers', () => {
  assert.equal(ROGUELIKE_PERKS_CATALOG.length, 12);
  const choices = rollRoguelikePerkChoices({}, 42, 3);
  assert.equal(choices.length, 3);
  assert.equal(new Set(choices.map((c) => c.id)).size, 3);

  let stacks = {};
  for (let i = 0; i < 5; i += 1) {
    stacks = applyRoguelikePerkSelection(stacks, 'split_barrel');
  }
  const mods = computeRoguelikeModifiers(stacks);
  assert.equal(mods.extraPellets, 2, 'split_barrel maxStacks must clamp at 2');

  const comboMods = computeRoguelikeModifiers({
    heavy_impact: 2,
    adrenaline_rush: 2,
    armor_shredder: 2,
    vampiric_rounds: 2,
  });
  assert.ok(comboMods.damageMult > 1.3);
  assert.ok(comboMods.fireIntervalMult < 0.8);
  assert.equal(comboMods.extraPierce, 2);
  assert.equal(comboMods.vampiricHealOnKill, 8);
});

test('3. Biome Bosses define unique specs for all 11 maps and trigger Phase 2 Enrage at <=50% HP', () => {
  assert.equal(Object.keys(BIOME_BOSS_SPECS).length, GAME_MAPS.length);
  for (const map of GAME_MAPS) {
    const boss = getBiomeBossSpec(map.id);
    assert.equal(boss.mapId, map.id);
    assert.ok(boss.enrageSpeedBonus > 1.2);
    assert.ok(boss.enrageCooldownMult < 0.8);
  }
  assert.equal(isBossInEnragePhase(51, 100), false);
  assert.equal(isBossInEnragePhase(50, 100), true);
  assert.equal(isBossInEnragePhase(0, 100), false);
});

test('4. Weekly Challenge produces deterministic ISO week IDs and rotating challenge rules', () => {
  const wk = computeIsoWeekId(new Date('2026-12-15T12:00:00Z'));
  assert.match(wk.weekId, /^\d{4}-W\d{2}$/);
  const challenge = getActiveWeeklyChallenge(new Date('2026-12-15T12:00:00Z'));
  assert.equal(challenge.weekId, wk.weekId);
  assert.ok(challenge.scoreBonusMult >= 1.45);
  assert.ok(challenge.rewardTl >= 30);
});

test('5 & 7. Tactical Traps and Upgradeable Combat Drone scale cleanly through Level 5 + overclock', () => {
  assert.equal(Object.keys(TACTICAL_TRAPS).length, 3);
  assert.ok(TACTICAL_TRAPS.mine.damage > TACTICAL_TRAPS.cryo.damage);
  assert.ok(TACTICAL_TRAPS.turret.radius > 200);

  const lv1 = computeDroneStats(1);
  const lv5 = computeDroneStats(MAX_DRONE_LEVEL);
  const lv5Overclock = computeDroneStats(MAX_DRONE_LEVEL, 2);
  assert.equal(lv1.active, true);
  assert.ok(lv5.damage > lv1.damage);
  assert.ok(lv5.huntRadius > lv1.huntRadius);
  assert.ok(lv5.flightSpeed > lv1.flightSpeed);
  assert.ok(lv5.lootMagnetRadius > lv1.lootMagnetRadius);
  assert.ok(lv5Overclock.damage > lv5.damage);
  assert.equal(getDroneUpgradeCost(MAX_DRONE_LEVEL), 0);

  // Aerial Combat Drone flies over walls without blocking, climbs altitude, and hunts zombies
  const drone = createInitialDroneRuntime(100, 100);
  const zombieBehindWall = { id: 99, x: 340, y: 100, alive: true };
  for (let i = 0; i < 20; i++) {
    stepCombatDroneMovement(drone, 100, 100, lv1, [zombieBehindWall], 0.05, true);
  }
  assert.equal(drone.isHunting, true);
  assert.equal(drone.isOverWall, true);
  assert.equal(drone.targetZombieId, 99);
  assert.ok(drone.x > 200, 'drone should fly across wall toward hunted zombie');
  assert.ok(drone.altitude > 58, 'drone should climb higher while crossing over walls');

  // When zombie is eliminated, drone disengages hunting and returns to orbit the player
  const deadZombie = { id: 99, x: 340, y: 100, alive: false };
  for (let i = 0; i < 25; i++) {
    stepCombatDroneMovement(drone, 100, 100, lv1, [deadZombie], 0.05, false);
  }
  assert.equal(drone.isHunting, false);
  assert.equal(drone.targetZombieId, null);
  assert.ok(Math.hypot(drone.x - 100, drone.y - 100) < 90, 'drone should return to player orbit');

  // Manual roof-rest drone piloting flies freely over walls and respects signal tether radius
  const pilotDrone = createInitialDroneRuntime(200, 200);
  let lastStep = stepManualDroneMovement(pilotDrone, 200, 200, lv1, 1, 0, 0.1, true);
  assert.equal(pilotDrone.isOverWall, true);
  assert.ok(pilotDrone.x > 220, 'manual pilot should move drone across walls');
  for (let i = 0; i < 40; i++) {
    lastStep = stepManualDroneMovement(pilotDrone, 200, 200, lv1, 1, 0, 0.1, true);
  }
  assert.equal(lastStep.atSignalEdge, true);
  assert.ok(Math.abs(lastStep.distanceFromAnchor - lastStep.maxRadius) < 1);
  assert.ok(pilotDrone.altitude > 65, 'piloted drone should fly at high wall-clearing altitude');
});

test('6. Weapon Elements and Attachments purchase, equip, and sanitize safely', () => {
  assert.equal(WEAPON_ELEMENTS.length, 4);
  assert.equal(WEAPON_ATTACHMENTS.length, 4);

  const init = createInitialWeaponModLoadout();
  const failBuy = purchaseOrEquipWeaponElement(init, 'fire', 50);
  assert.equal(failBuy.ok, false);

  const buyFire = purchaseOrEquipWeaponElement(init, 'fire', 250);
  assert.equal(buyFire.ok, true);
  assert.equal(buyFire.purchased, true);
  assert.equal(buyFire.loadout.equippedElement, 'fire');
  assert.equal(buyFire.coins, 70);

  const buyLaser = purchaseOrEquipWeaponAttachment(buyFire.loadout, 'laser_sight', 200);
  assert.equal(buyLaser.ok, true);
  assert.equal(buyLaser.loadout.equippedAttachment, 'laser_sight');

  const sanitized = sanitizeWeaponModLoadout({
    equippedElement: 'electric',
    unlockedElements: ['standard'],
  });
  assert.equal(sanitized.equippedElement, 'standard');
});

test('8. Extraction Mode charges 3 generators, enters holdout, and completes victory at 0s', () => {
  let state = createInitialExtractionState(true, 99);
  assert.equal(state.active, true);
  assert.equal(state.generators.length, EXTRACTION_GENERATOR_COUNT);
  assert.equal(state.phase, 'generators');

  for (let i = 0; i < state.generators.length; i += 1) {
    const gen = state.generators[i];
    const target = getExtractionObjectiveTarget(state, 0, 0);
    assert.ok(target !== null);
    const stepRes = stepExtractionState(state, gen.x, gen.y, EXTRACTION_GENERATOR_CHARGE_SEC + 0.5);
    state = stepRes.state;
    assert.equal(stepRes.generatorJustActivated, gen.id);
  }
  assert.equal(state.phase, 'holdout');
  assert.equal(state.activatedCount, 3);

  const holdTarget = getExtractionObjectiveTarget(state, 0, 0);
  assert.equal(holdTarget?.labelEn, 'EXTRACTION HELIPAD');

  const done = stepExtractionState(state, state.helipadX, state.helipadY, EXTRACTION_HOLDOUT_SEC + 1);
  assert.equal(done.extractionCompleted, true);
  assert.equal(done.state.phase, 'extracted');
  assert.equal(done.state.rewardClaimed, true);
});

test('9. Dynamic Weather rotates across cycles and enforces forced Blackout +25% bonus', () => {
  const clear = createInitialWeatherState(false);
  assert.equal(clear.kind, 'clear');
  const rotated = stepWeatherState(clear, 30, 'crimson_desert', 2, false);
  assert.equal(rotated.changed, true);
  assert.notEqual(rotated.next.kind, 'clear');

  const blackout = stepWeatherState(clear, 1, 'standard', 1, true);
  assert.equal(blackout.next.kind, 'blackout');
  assert.equal(blackout.next.scoreBonusMult, 1.25);
});

test('10. Mobile Control Layout sanitizes bounds and scales haptic patterns', () => {
  const clamped = sanitizeMobileControlLayout({
    handedness: 'left',
    joystickScale: 9.9,
    fireButtonScale: 0.1,
    joystickOffsetX: 999,
    hapticIntensity: 'strong',
  });
  assert.equal(clamped.handedness, 'left');
  assert.equal(clamped.joystickScale, 1.35);
  assert.equal(clamped.fireButtonScale, 0.75);
  assert.equal(clamped.joystickOffsetX, 80);
  assert.equal(sanitizeMobileControlLayout(null).handedness, DEFAULT_MOBILE_CONTROL_LAYOUT.handedness);

  assert.equal(scaleHapticPattern(20, 'off'), null);
  assert.equal(scaleHapticPattern(20, 'strong'), 29);
  assert.deepEqual(scaleHapticPattern([10, 20], 'light'), [9, 18]);
});
