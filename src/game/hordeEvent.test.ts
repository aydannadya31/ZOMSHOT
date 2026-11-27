import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHordeDifficulty,
  computeHordeBonusScore,
  computeHordeDangerIntensity,
  computeHordeDuration,
  computeHordeInitialBurst,
  computeHordeRewardCoins,
  createInitialHordeState,
  formatHordeLiveSeconds,
  stepHordeEvent,
  toHordeHudState,
} from './hordeEvent';
import { computeWaveDifficulty } from './rules';

test('Zombie Horde cycles periodically through cooldown -> warning -> active -> survived reward -> next wave', () => {
  const cfg = {
    firstIntervalSec: 10,
    repeatIntervalSec: 15,
    warningDurationSec: 3,
    baseDurationSec: 8,
  };

  let state = createInitialHordeState(1, 0, cfg);
  assert.equal(state.phase, 'cooldown');
  assert.equal(state.waveNumber, 1);

  // Advance halfway through cooldown -> still cooldown
  let step = stepHordeEvent(state, 5, { round: 1, mapOrder: 0, config: cfg });
  state = step.state;
  assert.equal(state.phase, 'cooldown');
  assert.equal(step.events.warningStarted, false);

  // Trigger warning phase
  step = stepHordeEvent(state, 5.1, { round: 1, mapOrder: 0, config: cfg });
  state = step.state;
  assert.equal(state.phase, 'warning');
  assert.equal(step.events.warningStarted, true);
  assert.equal(step.events.hordeStarted, false);

  // Trigger active surge phase with instant burst
  step = stepHordeEvent(state, 3.1, { round: 1, mapOrder: 0, config: cfg });
  state = step.state;
  assert.equal(state.phase, 'active');
  assert.equal(step.events.hordeStarted, true);
  assert.ok(step.events.burstCount >= 5, 'Horde start should spawn an immediate burst of zombies');

  // Survive full active duration -> earn extra gold reward and schedule wave #2
  step = stepHordeEvent(state, 8.1, { round: 1, mapOrder: 0, config: cfg });
  state = step.state;
  assert.equal(state.phase, 'cooldown');
  assert.equal(state.waveNumber, 2);
  assert.ok(step.events.hordeSurvived !== null);
  assert.equal(step.events.hordeSurvived.waveNumber, 1);
  assert.equal(step.events.hordeSurvived.rewardCoins, computeHordeRewardCoins(1, 0, 1));
  assert.ok(step.events.hordeSurvived.rewardCoins >= 45);

  // Second wave pays more gold than first wave
  assert.ok(
    state.rewardCoins > step.events.hordeSurvived.rewardCoins,
    'Subsequent horde waves should grant higher gold rewards'
  );
});

test('applyHordeDifficulty markedly increases active zombie density and accelerates spawn cadence', () => {
  const normal = computeWaveDifficulty(2, 40);
  const idle = applyHordeDifficulty(normal, false);
  assert.deepEqual(idle, normal);

  const surged = applyHordeDifficulty(normal, true);
  assert.ok(
    surged.maxActiveZombies >= normal.maxActiveZombies + 10,
    'Active horde should sharply raise max active zombies'
  );
  assert.ok(
    surged.spawnInterval < normal.spawnInterval * 0.55,
    'Active horde should more than double spawn frequency'
  );
  assert.ok(surged.speedScale > normal.speedScale);
});

test('horde burst size, duration, and gold reward scale cleanly with round and map difficulty', () => {
  const r1StdCoins = computeHordeRewardCoins(1, 0, 1);
  const r4HardCoins = computeHordeRewardCoins(4, 3, 2);
  assert.ok(r4HardCoins > r1StdCoins);

  const r1Burst = computeHordeInitialBurst(1, 0);
  const r5Burst = computeHordeInitialBurst(5, 3);
  assert.ok(r5Burst > r1Burst);

  const r1Dur = computeHordeDuration(1);
  const r6Dur = computeHordeDuration(6);
  assert.ok(r6Dur > r1Dur);
});

test('computeHordeDangerIntensity scales dynamically with active/nearby zombie density and caps cleanly at 1', () => {
  const idle = computeHordeDangerIntensity({
    phase: 'cooldown',
    activeZombieCount: 25,
    nearbyZombieCount: 10,
    waveNumber: 3,
    mapOrder: 2,
  });
  assert.equal(idle, 0);

  const warn = computeHordeDangerIntensity({
    phase: 'warning',
    activeZombieCount: 4,
    nearbyZombieCount: 1,
    waveNumber: 1,
    mapOrder: 0,
  });
  assert.ok(warn > 0.15 && warn < 0.35);

  const lowDensity = computeHordeDangerIntensity({
    phase: 'active',
    activeZombieCount: 5,
    nearbyZombieCount: 1,
    waveNumber: 1,
    mapOrder: 0,
    elapsedRatio: 0.1,
  });
  const midDensity = computeHordeDangerIntensity({
    phase: 'active',
    activeZombieCount: 15,
    nearbyZombieCount: 5,
    waveNumber: 1,
    mapOrder: 0,
    elapsedRatio: 0.4,
  });
  const highDensity = computeHordeDangerIntensity({
    phase: 'active',
    activeZombieCount: 28,
    nearbyZombieCount: 12,
    waveNumber: 3,
    mapOrder: 3,
    elapsedRatio: 0.9,
  });

  assert.ok(lowDensity > warn, 'Active horde should intensify over warning phase');
  assert.ok(midDensity > lowDensity, 'Higher horde density should raise danger intensity');
  assert.ok(highDensity > midDensity, 'Peak horde swarm should maximize danger intensity');
  assert.ok(highDensity <= 1, 'Danger intensity must stay bounded within [0..1]');
});

test('toHordeHudState tracks live survival seconds, progress ratio, and exact extra reward amounts', () => {
  const cfg = {
    firstIntervalSec: 5,
    repeatIntervalSec: 20,
    warningDurationSec: 2,
    baseDurationSec: 10,
  };
  let state = createInitialHordeState(2, 1, cfg);
  const cooldownHud = toHordeHudState(state, 0);
  assert.equal(cooldownHud.survivedSeconds, 0);
  assert.equal(cooldownHud.survivalProgress, 0);
  assert.equal(cooldownHud.rewardCoins, computeHordeRewardCoins(2, 1, 1));
  assert.equal(cooldownHud.bonusScore, computeHordeBonusScore(2, 1, 1));

  // Transition to warning
  state = stepHordeEvent(state, 5.1, { round: 2, mapOrder: 1, config: cfg }).state;
  const warningHud = toHordeHudState(state, 0.22);
  assert.equal(warningHud.phase, 'warning');
  assert.equal(warningHud.survivedSeconds, 0);
  assert.equal(warningHud.survivalProgress, 0);
  assert.equal(warningHud.rewardCoins, computeHordeRewardCoins(2, 1, 1));
  assert.equal(warningHud.bonusScore, computeHordeBonusScore(2, 1, 1));

  // Transition to active
  state = stepHordeEvent(state, 2.1, { round: 2, mapOrder: 1, config: cfg }).state;
  const startActiveHud = toHordeHudState(state, 0.45);
  assert.equal(startActiveHud.phase, 'active');
  assert.equal(startActiveHud.survivedSeconds, 0);
  assert.equal(startActiveHud.survivalProgress, 0);

  // Advance 4.25 seconds inside active horde
  state = stepHordeEvent(state, 4.25, { round: 2, mapOrder: 1, config: cfg }).state;
  const midActiveHud = toHordeHudState(state, 0.72);
  assert.equal(midActiveHud.phase, 'active');
  assert.equal(midActiveHud.survivedSeconds, 4.25);
  assert.equal(midActiveHud.survivalProgress, 0.425);
  assert.equal(midActiveHud.rewardCoins, computeHordeRewardCoins(2, 1, 1));
  assert.equal(midActiveHud.bonusScore, computeHordeBonusScore(2, 1, 1));

  // Complete survival and verify awarded rewards match HUD preview exactly
  const finalStep = stepHordeEvent(state, 6, { round: 2, mapOrder: 1, config: cfg });
  assert.ok(finalStep.events.hordeSurvived !== null);
  assert.equal(finalStep.events.hordeSurvived.rewardCoins, midActiveHud.rewardCoins);
  assert.equal(finalStep.events.hordeSurvived.bonusScore, midActiveHud.bonusScore);
});

test('formatHordeLiveSeconds pads single digits and clamps invalid values cleanly', () => {
  assert.equal(formatHordeLiveSeconds(0), '00.0');
  assert.equal(formatHordeLiveSeconds(4.26), '04.3');
  assert.equal(formatHordeLiveSeconds(12.84), '12.8');
  assert.equal(formatHordeLiveSeconds(-3.5), '00.0');
  assert.equal(formatHordeLiveSeconds(Number.NaN), '00.0');
});
