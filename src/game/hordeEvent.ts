import type { WaveDifficulty } from './rules';

export type HordePhase = 'cooldown' | 'warning' | 'active';

export interface HordeConfig {
  firstIntervalSec: number; // Seconds from round start until first horde warning
  repeatIntervalSec: number; // Seconds between subsequent horde warnings
  warningDurationSec: number; // Pre-horde alert countdown seconds
  baseDurationSec: number; // Base active surge duration seconds
}

export const DEFAULT_HORDE_CONFIG: HordeConfig = {
  firstIntervalSec: 32,
  repeatIntervalSec: 38,
  warningDurationSec: 3,
  baseDurationSec: 16,
};

export interface HordeEventState {
  phase: HordePhase;
  waveNumber: number; // 1-based index of current/next horde wave in this round
  timer: number; // Remaining seconds in current phase
  totalPhaseDuration: number; // Full duration of current phase (for progress bars)
  rewardCoins: number; // Gold reward awaiting player upon surviving current wave
  bonusScore: number; // Extra score bonus awaiting player upon surviving current wave
}

export interface HordeHudState {
  phase: HordePhase;
  waveNumber: number;
  timeRemaining: number;
  totalDuration: number;
  survivedSeconds: number; // Elapsed survival seconds during active horde wave
  survivalProgress: number; // 0..1 completion ratio during active horde wave
  rewardCoins: number;
  bonusScore: number;
  dangerIntensity: number; // 0..1 live perimeter danger filter intensity driven by horde density
}

export interface HordeRewardToast {
  id: number;
  waveNumber: number;
  rewardCoins: number;
  bonusScore: number;
}

export interface HordeAlertToast {
  id: number;
  kind: 'warning' | 'started';
  waveNumber: number;
  burstCount: number;
  durationSec: number;
  rewardCoins: number;
}

export interface HordeStepContext {
  round: number;
  mapOrder: number;
  config?: Partial<HordeConfig>;
}

export interface HordeStepEvents {
  warningStarted: boolean;
  hordeStarted: boolean;
  burstCount: number;
  hordeSurvived: {
    waveNumber: number;
    rewardCoins: number;
    bonusScore: number;
  } | null;
}

function resolveConfig(override?: Partial<HordeConfig>): HordeConfig {
  return {
    firstIntervalSec: Math.max(0.5, override?.firstIntervalSec ?? DEFAULT_HORDE_CONFIG.firstIntervalSec),
    repeatIntervalSec: Math.max(1, override?.repeatIntervalSec ?? DEFAULT_HORDE_CONFIG.repeatIntervalSec),
    warningDurationSec: Math.max(0.5, override?.warningDurationSec ?? DEFAULT_HORDE_CONFIG.warningDurationSec),
    baseDurationSec: Math.max(1.5, override?.baseDurationSec ?? DEFAULT_HORDE_CONFIG.baseDurationSec),
  };
}

export function computeHordeDuration(round: number, config?: Partial<HordeConfig>): number {
  const cfg = resolveConfig(config);
  const safeRound = Math.max(1, Math.floor(round));
  if (config?.baseDurationSec !== undefined) {
    return cfg.baseDurationSec;
  }
  return Math.min(22, cfg.baseDurationSec + Math.floor((safeRound - 1) * 0.75));
}

export function computeHordeRewardCoins(
  round: number,
  mapOrder: number,
  waveNumber: number
): number {
  const safeRound = Math.max(1, Math.floor(round));
  const safeMapOrder = Math.max(0, Math.floor(mapOrder));
  const safeWave = Math.max(1, Math.floor(waveNumber));
  return 45 + (safeRound - 1) * 18 + safeMapOrder * 20 + (safeWave - 1) * 15;
}

export function computeHordeBonusScore(
  round: number,
  mapOrder: number,
  waveNumber: number
): number {
  const safeRound = Math.max(1, Math.floor(round));
  const safeMapOrder = Math.max(0, Math.floor(mapOrder));
  const safeWave = Math.max(1, Math.floor(waveNumber));
  return 150 + (safeRound - 1) * 45 + safeMapOrder * 60 + (safeWave - 1) * 40;
}

export function computeHordeInitialBurst(round: number, mapOrder: number): number {
  const safeRound = Math.max(1, Math.floor(round));
  const safeMapOrder = Math.max(0, Math.floor(mapOrder));
  return Math.min(14, 5 + Math.floor((safeRound - 1) / 2) + Math.min(3, safeMapOrder));
}

export function createInitialHordeState(
  round = 1,
  mapOrder = 0,
  config?: Partial<HordeConfig>
): HordeEventState {
  const cfg = resolveConfig(config);
  return {
    phase: 'cooldown',
    waveNumber: 1,
    timer: cfg.firstIntervalSec,
    totalPhaseDuration: cfg.firstIntervalSec,
    rewardCoins: computeHordeRewardCoins(round, mapOrder, 1),
    bonusScore: computeHordeBonusScore(round, mapOrder, 1),
  };
}

/**
 * Dynamically amplifies zombie density & spawn rate during an active Zombie Horde surge.
 */
export function applyHordeDifficulty(
  base: WaveDifficulty,
  hordeActive: boolean
): WaveDifficulty {
  if (!hordeActive) return base;
  return {
    ...base,
    maxActiveZombies: Math.min(68, Math.round(base.maxActiveZombies * 1.85) + 6),
    spawnInterval: Math.max(0.24, base.spawnInterval * 0.42),
    speedScale: Math.min(1.85, base.speedScale * 1.08),
    weights: {
      ...base.weights,
      walker: Math.max(0.22, base.weights.walker * 0.72),
      runner: Math.min(0.45, base.weights.runner + 0.14),
      brute: Math.min(0.28, base.weights.brute + 0.06),
      spitter: base.weights.spitter,
    },
  };
}

/**
 * Pure simulation tick for the periodic Zombie Horde state machine.
 */
export function stepHordeEvent(
  current: HordeEventState,
  dt: number,
  ctx: HordeStepContext
): { state: HordeEventState; events: HordeStepEvents } {
  const events: HordeStepEvents = {
    warningStarted: false,
    hordeStarted: false,
    burstCount: 0,
    hordeSurvived: null,
  };

  if (!Number.isFinite(dt) || dt <= 0) {
    return { state: current, events };
  }

  const cfg = resolveConfig(ctx.config);
  const nextTimer = current.timer - dt;

  if (nextTimer > 0) {
    return {
      state: { ...current, timer: nextTimer },
      events,
    };
  }

  if (current.phase === 'cooldown') {
    const rewardCoins = computeHordeRewardCoins(ctx.round, ctx.mapOrder, current.waveNumber);
    const bonusScore = computeHordeBonusScore(ctx.round, ctx.mapOrder, current.waveNumber);
    events.warningStarted = true;
    return {
      state: {
        phase: 'warning',
        waveNumber: current.waveNumber,
        timer: cfg.warningDurationSec,
        totalPhaseDuration: cfg.warningDurationSec,
        rewardCoins,
        bonusScore,
      },
      events,
    };
  }

  if (current.phase === 'warning') {
    const activeDur = computeHordeDuration(ctx.round, ctx.config);
    const rewardCoins = computeHordeRewardCoins(ctx.round, ctx.mapOrder, current.waveNumber);
    const bonusScore = computeHordeBonusScore(ctx.round, ctx.mapOrder, current.waveNumber);
    events.hordeStarted = true;
    events.burstCount = computeHordeInitialBurst(ctx.round, ctx.mapOrder);
    return {
      state: {
        phase: 'active',
        waveNumber: current.waveNumber,
        timer: activeDur,
        totalPhaseDuration: activeDur,
        rewardCoins,
        bonusScore,
      },
      events,
    };
  }

  // Active phase finished -> player survived the Zombie Horde!
  const completedWave = current.waveNumber;
  const rewardCoins = current.rewardCoins;
  const bonusScore =
    current.bonusScore > 0
      ? current.bonusScore
      : computeHordeBonusScore(ctx.round, ctx.mapOrder, completedWave);
  events.hordeSurvived = {
    waveNumber: completedWave,
    rewardCoins,
    bonusScore,
  };

  const nextWave = completedWave + 1;
  return {
    state: {
      phase: 'cooldown',
      waveNumber: nextWave,
      timer: cfg.repeatIntervalSec,
      totalPhaseDuration: cfg.repeatIntervalSec,
      rewardCoins: computeHordeRewardCoins(ctx.round, ctx.mapOrder, nextWave),
      bonusScore: computeHordeBonusScore(ctx.round, ctx.mapOrder, nextWave),
    },
    events,
  };
}

/**
 * Computes normalized [0..1] danger filter intensity driven by live Zombie Horde density,
 * nearby zombie proximity, wave escalation, and map difficulty.
 */
export function computeHordeDangerIntensity(input: {
  phase: HordePhase;
  activeZombieCount: number;
  nearbyZombieCount: number;
  waveNumber: number;
  mapOrder: number;
  elapsedRatio?: number;
}): number {
  if (input.phase === 'cooldown') return 0;

  const safeWave = Math.max(1, Math.floor(input.waveNumber));
  const safeMap = Math.max(0, Math.floor(input.mapOrder));

  if (input.phase === 'warning') {
    const baseWarn = 0.18 + Math.min(0.1, (safeWave - 1) * 0.025 + safeMap * 0.015);
    return Number(Math.min(0.32, baseWarn).toFixed(3));
  }

  const activeCount = Math.max(0, input.activeZombieCount);
  const nearbyCount = Math.max(0, input.nearbyZombieCount);
  const elapsedRatio = Math.max(0, Math.min(1, input.elapsedRatio ?? 0));

  const baseSurge = 0.3;
  const mapDensityScore = Math.min(1, activeCount / 26) * 0.34;
  const closeThreatScore = Math.min(1, nearbyCount / 11) * 0.24;
  const escalationScore = Math.min(0.14, (safeWave - 1) * 0.045 + safeMap * 0.022);
  const peakRampScore = elapsedRatio * 0.08;

  const total = Math.max(
    0.3,
    Math.min(1, baseSurge + mapDensityScore + closeThreatScore + escalationScore + peakRampScore)
  );
  return Number(total.toFixed(3));
}

/**
 * Formats a live horde duration / survival counter with 1 decimal place (e.g. "04.2").
 */
export function formatHordeLiveSeconds(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return safe < 10 ? `0${safe.toFixed(1)}` : safe.toFixed(1);
}

export function toHordeHudState(
  state: HordeEventState,
  dangerIntensity = 0
): HordeHudState {
  const totalDuration = Math.max(0.1, state.totalPhaseDuration);
  const timeRemaining = Math.max(0, Math.min(totalDuration, state.timer));
  const survivedSeconds =
    state.phase === 'active'
      ? Number(Math.max(0, totalDuration - timeRemaining).toFixed(2))
      : 0;
  const survivalProgress =
    state.phase === 'active'
      ? Number(Math.max(0, Math.min(1, survivedSeconds / totalDuration)).toFixed(3))
      : 0;

  return {
    phase: state.phase,
    waveNumber: state.waveNumber,
    timeRemaining,
    totalDuration,
    survivedSeconds,
    survivalProgress,
    rewardCoins: state.rewardCoins,
    bonusScore: state.bonusScore,
    dangerIntensity: Math.max(0, Math.min(1, Number(dangerIntensity.toFixed(3)))),
  };
}
