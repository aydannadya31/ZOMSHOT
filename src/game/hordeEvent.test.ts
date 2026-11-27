import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHordeDifficulty,
  computeHordeDuration,
  computeHordeInitialBurst,
  computeHordeRewardCoins,
  createInitialHordeState,
  stepHordeEvent,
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
