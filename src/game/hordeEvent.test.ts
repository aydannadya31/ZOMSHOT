import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HORDE_FREQUENCY_CONFIGS,
  applyHordeDifficulty,
  computeHordeBonusScore,
  computeHordeDangerIntensity,
  computeHordeDangerVisuals,
  computeHordeDuration,
  computeHordeEstimatedRewardCoins,
  computeHordeInitialBurst,
  computeHordeRewardCoins,
  createInitialHordeState,
  formatHordeLiveSeconds,
  resolveHordeConfigForFrequency,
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

test('computeHordeDangerVisuals scales inward blood flow monotonically and activates crimson mist strictly at >=80% density', () => {
  const zero = computeHordeDangerVisuals(0, 1.0);
  assert.equal(zero.densityPct, 0);
  assert.equal(zero.activeStreamCount, 0);
  assert.equal(zero.isPeakDanger, false);
  assert.equal(zero.mistAlpha, 0);

  const low = computeHordeDangerVisuals(0.25, 1.0);
  const mid = computeHordeDangerVisuals(0.6, 1.0);
  const subPeak = computeHordeDangerVisuals(0.79, 1.0);
  const peak80 = computeHordeDangerVisuals(0.8, 1.0);
  const peak100 = computeHordeDangerVisuals(1.0, 1.0);

  assert.equal(subPeak.isPeakDanger, false);
  assert.equal(subPeak.mistAlpha, 0, 'Crimson mist must remain 0 below 80% swarm density');

  assert.equal(peak80.densityPct, 80);
  assert.equal(peak80.isPeakDanger, true, 'Peak danger must trigger at >=80% swarm density');
  assert.ok(peak80.mistAlpha > 0, 'Crimson mist must activate at >=80% density');
  assert.ok(peak100.mistAlpha > peak80.mistAlpha, 'Crimson mist should intensify toward 100% density');

  assert.ok(mid.activeStreamCount > low.activeStreamCount);
  assert.ok(peak100.activeStreamCount >= mid.activeStreamCount);
  assert.ok(mid.inwardReachRatio > low.inwardReachRatio);
  assert.ok(peak100.inwardReachRatio <= 0.34, 'Central sightline must stay unobstructed (reach <= 0.34)');
  assert.ok(peak100.streamSpeed > mid.streamSpeed && mid.streamSpeed > low.streamSpeed);
  assert.ok(peak100.trailThickness > low.trailThickness);
  assert.ok(peak100.heartbeatPulse >= 0 && peak100.heartbeatPulse <= 1);
});

test('computeHordeEstimatedRewardCoins returns base reward on warning and dynamically scales live with kills, density, and survival progress during active horde', () => {
  const base = 60;
  assert.equal(
    computeHordeEstimatedRewardCoins({
      phase: 'warning',
      baseRewardCoins: base,
      killsDuringHorde: 5,
      dangerIntensity: 0.4,
      survivalProgress: 0.5,
    }),
    base
  );

  const startActive = computeHordeEstimatedRewardCoins({
    phase: 'active',
    baseRewardCoins: base,
    killsDuringHorde: 0,
    dangerIntensity: 0.3,
    survivalProgress: 0,
  });
  const midActive = computeHordeEstimatedRewardCoins({
    phase: 'active',
    baseRewardCoins: base,
    killsDuringHorde: 6,
    dangerIntensity: 0.65,
    survivalProgress: 0.5,
  });
  const peakActive = computeHordeEstimatedRewardCoins({
    phase: 'active',
    baseRewardCoins: base,
    killsDuringHorde: 14,
    dangerIntensity: 0.95,
    survivalProgress: 1.0,
  });

  assert.ok(startActive >= base);
  assert.ok(midActive > startActive, 'Killing horde zombies & rising density should raise live estimated gold');
  assert.ok(peakActive > midActive, 'Peak survival and kills should further raise live estimated gold');

  // Verify toHordeHudState propagates hordeKills and live estimatedRewardCoins cleanly
  const cfg = { firstIntervalSec: 1, repeatIntervalSec: 10, warningDurationSec: 1, baseDurationSec: 10 };
  let state = createInitialHordeState(1, 0, cfg);
  state = stepHordeEvent(state, 1.1, { round: 1, mapOrder: 0, config: cfg }).state; // warning
  state = stepHordeEvent(state, 1.1, { round: 1, mapOrder: 0, config: cfg }).state; // active
  state = stepHordeEvent(state, 4.0, { round: 1, mapOrder: 0, config: cfg }).state;
  const hud = toHordeHudState(state, 0.72, 8);
  assert.equal(hud.hordeKills, 8);
  assert.ok(hud.estimatedRewardCoins > hud.rewardCoins);
});

test('HORDE_FREQUENCY_CONFIGS and resolveHordeConfigForFrequency scale trigger cadence cleanly for low, medium, and high', () => {
  const low = resolveHordeConfigForFrequency('low');
  const medium = resolveHordeConfigForFrequency('medium');
  const high = resolveHordeConfigForFrequency('high');

  assert.equal(low.firstIntervalSec, HORDE_FREQUENCY_CONFIGS.low.firstIntervalSec);
  assert.ok(low.firstIntervalSec > medium.firstIntervalSec, 'Low frequency should wait longer before first horde');
  assert.ok(medium.firstIntervalSec > high.firstIntervalSec, 'High frequency should trigger sooner than medium');
  assert.ok(low.repeatIntervalSec > medium.repeatIntervalSec, 'Low frequency repeat interval should be longer');
  assert.ok(medium.repeatIntervalSec > high.repeatIntervalSec, 'High frequency repeat interval should be shorter');

  // Explicit override (e.g. URL test param) still takes precedence over frequency preset
  const overridden = resolveHordeConfigForFrequency('low', { firstIntervalSec: 4, baseDurationSec: 9 });
  assert.equal(overridden.firstIntervalSec, 4);
  assert.equal(overridden.baseDurationSec, 9);
  assert.equal(overridden.repeatIntervalSec, low.repeatIntervalSec);
});

test('applyHordeDifficulty dynamically scales enemy density with map tier, horde wave, and live surge progress', async () => {
  const { applyUserSpawnRateToWave, getGameMapSpec, applyMapDifficultyToWave } = await import('./maps');
  const { getZombieSpawnRatePreset } = await import('./settings');

  const base = computeWaveDifficulty(2, 35);
  const stdWave = applyMapDifficultyToWave(base, getGameMapSpec('standard'));
  const citadelWave = applyMapDifficultyToWave(base, getGameMapSpec('obsidian_citadel'));

  // Higher map tiers naturally spawn zombies faster and in larger active caps
  assert.ok(citadelWave.spawnInterval < stdWave.spawnInterval);
  assert.ok(citadelWave.maxActiveZombies > stdWave.maxActiveZombies);

  // Horde density scales dynamically with map tier and surge climax progress
  const earlyStdHorde = applyHordeDifficulty(stdWave, true, {
    mapOrder: 0,
    waveNumber: 1,
    survivalProgress: 0.05,
  });
  const climaxStdHorde = applyHordeDifficulty(stdWave, true, {
    mapOrder: 0,
    waveNumber: 2,
    survivalProgress: 0.7,
  });
  const climaxCitadelHorde = applyHordeDifficulty(citadelWave, true, {
    mapOrder: 5,
    waveNumber: 2,
    survivalProgress: 0.7,
  });

  assert.ok(climaxStdHorde.maxActiveZombies > earlyStdHorde.maxActiveZombies);
  assert.ok(climaxCitadelHorde.maxActiveZombies > climaxStdHorde.maxActiveZombies);
  assert.ok(climaxCitadelHorde.spawnInterval <= earlyStdHorde.spawnInterval);

  // User-configurable zombie spawn rate scales both normal wave and horde burst
  const lowWave = applyUserSpawnRateToWave(stdWave, getZombieSpawnRatePreset('low'));
  const extremeWave = applyUserSpawnRateToWave(stdWave, getZombieSpawnRatePreset('extreme'));
  assert.ok(lowWave.spawnInterval > stdWave.spawnInterval);
  assert.ok(lowWave.maxActiveZombies < stdWave.maxActiveZombies);
  assert.ok(extremeWave.spawnInterval < stdWave.spawnInterval);
  assert.ok(extremeWave.maxActiveZombies > stdWave.maxActiveZombies);
  assert.ok(
    computeHordeInitialBurst(2, 1, getZombieSpawnRatePreset('extreme').burstMult) >
      computeHordeInitialBurst(2, 1, getZombieSpawnRatePreset('low').burstMult)
  );
});

