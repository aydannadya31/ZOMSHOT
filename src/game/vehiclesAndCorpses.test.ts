import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORPSE_FADE_DURATION,
  CORPSE_SOLID_DURATION,
  VEHICLE_MAX_FUEL,
  VEHICLE_MAX_SPEED,
  VEHICLE_RAM_MIN_SPEED,
  canEnterVehicle,
  computeCorpseAlpha,
  computeVehicleRamDamage,
  isCorpseExpired,
  stepVehicleKinematics,
} from './vehiclesAndCorpses';

test('zombie corpse stays fully visible during solid hold then smoothly fades to 0', () => {
  assert.equal(computeCorpseAlpha(0), 1);
  assert.equal(computeCorpseAlpha(CORPSE_SOLID_DURATION * 0.5), 1);
  assert.equal(computeCorpseAlpha(CORPSE_SOLID_DURATION), 1);

  const midFade = computeCorpseAlpha(CORPSE_SOLID_DURATION + CORPSE_FADE_DURATION * 0.5);
  assert.ok(midFade > 0 && midFade < 1, `Expected mid-fade alpha between 0 and 1, got ${midFade}`);

  const lateFade = computeCorpseAlpha(CORPSE_SOLID_DURATION + CORPSE_FADE_DURATION * 0.85);
  assert.ok(lateFade < midFade && lateFade > 0);

  const total = CORPSE_SOLID_DURATION + CORPSE_FADE_DURATION;
  assert.equal(computeCorpseAlpha(total), 0);
  assert.equal(computeCorpseAlpha(total + 5), 0);

  assert.equal(isCorpseExpired(CORPSE_SOLID_DURATION), false);
  assert.equal(isCorpseExpired(total - 0.01), false);
  assert.equal(isCorpseExpired(total), true);
});

test('drivable vehicle accelerates, steers, consumes fuel, and stops cleanly when fuel runs out', () => {
  let state = {
    angle: 0,
    vx: 0,
    vy: 0,
    fuel: VEHICLE_MAX_FUEL,
  };

  // Drive East for 1 second (60 steps)
  for (let i = 0; i < 60; i++) {
    const next = stepVehicleKinematics({
      ...state,
      inputX: 1,
      inputY: 0,
      dt: 1 / 60,
    });
    state = { angle: next.angle, vx: next.vx, vy: next.vy, fuel: next.fuel };
  }

  const speedAfter1s = Math.hypot(state.vx, state.vy);
  assert.ok(speedAfter1s > VEHICLE_MAX_SPEED * 0.75, `Vehicle should accelerate briskly (${speedAfter1s})`);
  assert.ok(state.fuel < VEHICLE_MAX_FUEL - 5, `Driving must burn fuel (${state.fuel})`);
  assert.ok(state.fuel > 0);

  // Keep driving until fuel depletes completely
  let depleted = false;
  for (let i = 0; i < 60 * 25; i++) {
    const next = stepVehicleKinematics({
      ...state,
      inputX: 0,
      inputY: 1,
      dt: 1 / 60,
    });
    state = { angle: next.angle, vx: next.vx, vy: next.vy, fuel: next.fuel };
    if (next.outOfFuel) {
      depleted = true;
      break;
    }
  }

  assert.equal(depleted, true, 'Vehicle must run out of fuel after sustained driving');
  assert.equal(state.fuel, 0);
  assert.equal(canEnterVehicle(state.fuel, 20, false), false, 'Empty vehicle cannot be entered');
  assert.equal(canEnterVehicle(50, 40, false), true, 'Fueled nearby vehicle can be entered');
  assert.equal(canEnterVehicle(50, 40, true), false, 'Cannot enter vehicle while resting on roof');
});

test('vehicle ramming kills normal/armored zombies at speed and chunks boss zombies', () => {
  const tooSlow = computeVehicleRamDamage(VEHICLE_RAM_MIN_SPEED - 15, false, 100);
  assert.equal(tooSlow.canRam, false);
  assert.equal(tooSlow.damage, 0);

  const normalRam = computeVehicleRamDamage(320, false, 280);
  assert.equal(normalRam.canRam, true);
  assert.equal(normalRam.instantKill, true);
  assert.ok(normalRam.damage >= 280);
  assert.ok(normalRam.knockbackSpeed > 400);
  assert.ok(normalRam.fuelCost > 0);

  const bossRam = computeVehicleRamDamage(350, true, 1600);
  assert.equal(bossRam.canRam, true);
  assert.equal(bossRam.instantKill, false);
  assert.ok(bossRam.damage >= 250 && bossRam.damage < 1600);
});

test('vehicle TL upgrade multipliers raise top speed, reduce fuel burn, and amplify boss ramming', async () => {
  const { computeVehicleUpgradeBonus } = await import('./vehiclesAndCorpses');
  const upgraded = computeVehicleUpgradeBonus({
    engine: 5,
    fuel: 5,
    ram: 5,
    armor: 5,
    turret: 5,
  });

  assert.equal(upgraded.unlockTurretAll, true);
  assert.equal(upgraded.turretExtraPierce, 1);
  assert.ok(upgraded.speedMult > 1.25);
  assert.ok(upgraded.fuelBurnMult < 0.85);

  let baseState = { angle: 0, vx: 0, vy: 0, fuel: VEHICLE_MAX_FUEL };
  let upgState = { angle: 0, vx: 0, vy: 0, fuel: VEHICLE_MAX_FUEL };
  for (let i = 0; i < 90; i++) {
    const b = stepVehicleKinematics({ ...baseState, inputX: 1, inputY: 0, dt: 1 / 60 });
    baseState = { angle: b.angle, vx: b.vx, vy: b.vy, fuel: b.fuel };
    const u = stepVehicleKinematics({
      ...upgState,
      inputX: 1,
      inputY: 0,
      dt: 1 / 60,
      maxSpeedMult: upgraded.speedMult,
      accelMult: upgraded.accelMult,
      fuelBurnMult: upgraded.fuelBurnMult,
    });
    upgState = { angle: u.angle, vx: u.vx, vy: u.vy, fuel: u.fuel };
  }

  assert.ok(
    Math.hypot(upgState.vx, upgState.vy) > Math.hypot(baseState.vx, baseState.vy) + 60,
    'Upgraded engine must exceed base vehicle top speed'
  );
  assert.ok(
    upgState.fuel > baseState.fuel,
    'Upgraded fuel tank must burn less fuel over equal drive time'
  );

  const baseBossRam = computeVehicleRamDamage(380, true, 2000);
  const upgBossRam = computeVehicleRamDamage(380, true, 2000, {
    bossDamageMult: upgraded.bossRamDamageMult,
    fuelCostMult: upgraded.ramFuelCostMult,
  });
  assert.ok(upgBossRam.damage > baseBossRam.damage * 1.5);
  assert.ok(upgBossRam.fuelCost < baseBossRam.fuelCost);
});
