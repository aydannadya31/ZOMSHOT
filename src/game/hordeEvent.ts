import type { WaveDifficulty } from './rules';
import type { HordeFrequency } from './settings';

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

export const HORDE_FREQUENCY_CONFIGS: Record<HordeFrequency, HordeConfig> = {
  low: {
    firstIntervalSec: 54,
    repeatIntervalSec: 62,
    warningDurationSec: 3,
    baseDurationSec: 16,
  },
  medium: { ...DEFAULT_HORDE_CONFIG },
  high: {
    firstIntervalSec: 18,
    repeatIntervalSec: 22,
    warningDurationSec: 3,
    baseDurationSec: 16,
  },
};

export function resolveHordeConfigForFrequency(
  frequency: HordeFrequency,
  override?: Partial<HordeConfig>
): HordeConfig {
  const preset = HORDE_FREQUENCY_CONFIGS[frequency] ?? DEFAULT_HORDE_CONFIG;
  return {
    firstIntervalSec: Math.max(0.5, override?.firstIntervalSec ?? preset.firstIntervalSec),
    repeatIntervalSec: Math.max(1, override?.repeatIntervalSec ?? preset.repeatIntervalSec),
    warningDurationSec: Math.max(0.5, override?.warningDurationSec ?? preset.warningDurationSec),
    baseDurationSec: Math.max(1.5, override?.baseDurationSec ?? preset.baseDurationSec),
  };
}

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
  rewardCoins: number; // Guaranteed base survival gold payout
  estimatedRewardCoins: number; // Live dynamic estimated extra gold (base + kills + density + survival bonus)
  hordeKills: number; // Zombies eliminated during the active horde wave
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

export function computeHordeInitialBurst(
  round: number,
  mapOrder: number,
  userBurstMult = 1
): number {
  const safeRound = Math.max(1, Math.floor(round));
  const safeMapOrder = Math.max(0, Math.floor(mapOrder));
  const safeMult = Number.isFinite(userBurstMult) && userBurstMult > 0 ? userBurstMult : 1;
  const raw = (5 + Math.floor((safeRound - 1) / 2) + Math.min(4, safeMapOrder)) * safeMult;
  return Math.max(3, Math.min(20, Math.round(raw)));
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

export interface HordeDynamicScaleOptions {
  mapOrder?: number;
  waveNumber?: number;
  survivalProgress?: number; // 0..1 progress inside active horde wave
}

/**
 * Dynamically amplifies zombie density & spawn rate during an active Zombie Horde surge,
 * scaling with map tier, consecutive horde wave number, and live surge escalation.
 */
export function applyHordeDifficulty(
  base: WaveDifficulty,
  hordeActive: boolean,
  options?: HordeDynamicScaleOptions
): WaveDifficulty {
  if (!hordeActive) return base;
  const safeMapOrder = Math.max(0, Math.min(6, Math.floor(options?.mapOrder ?? 0)));
  const safeWave = Math.max(1, Math.floor(options?.waveNumber ?? 1));
  const progress = Math.max(0, Math.min(1, options?.survivalProgress ?? 0.5));

  // Dynamic surge ramp: climbs from 0.90x at breach up to 1.18x during peak climax (~65% through)
  const surgeCurve = 0.9 + 0.28 * Math.sin(Math.min(1, progress * 1.18) * Math.PI * 0.65);
  const tierDensityBoost = 1 + safeMapOrder * 0.08 + Math.min(0.24, (safeWave - 1) * 0.06);
  const densityMult = 1.85 * tierDensityBoost * surgeCurve;
  const intervalScale = Math.max(0.24, 0.42 / (1 + safeMapOrder * 0.07 + (surgeCurve - 0.9) * 0.4));

  return {
    ...base,
    maxActiveZombies: Math.min(96, Math.round(base.maxActiveZombies * densityMult) + 6 + safeMapOrder),
    spawnInterval: Math.max(0.14, base.spawnInterval * intervalScale),
    speedScale: Math.min(1.95, base.speedScale * (1.08 + safeMapOrder * 0.015)),
    weights: {
      ...base.weights,
      walker: Math.max(0.2, base.weights.walker * 0.72),
      runner: Math.min(0.46, base.weights.runner + 0.14),
      brute: Math.min(0.3, base.weights.brute + 0.06),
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

export interface HordeDangerVisuals {
  densityPct: number; // 0..100 integer density percentage
  vignetteAlpha: number; // 0..0.85 deep dark crimson vignette strength
  inwardReachRatio: number; // 0..0.34 how far thick blood trails creep from screen edges toward center
  streamSpeed: number; // 0..1.9 inward flow animation velocity scaling with swarm density
  activeStreamCount: number; // 0..18 number of active perimeter-to-center blood flow streams
  trailThickness: number; // 0..1.85 thick horror blood trail width scale
  isPeakDanger: boolean; // true when densityPct >= 80
  mistAlpha: number; // 0..0.64 encroaching crimson fog/mist strictly above 80% density
  heartbeatPulse: number; // 0..1 cardiac double-beat pulse envelope (intensifies above 80%)
}

/**
 * Computes deterministic horror-themed danger filter visual parameters driven directly
 * by live Zombie Horde density percentage (0%..100%) and worldTime.
 * Keeps the central combat sightline clear while intensifying thick inward blood trails,
 * dark crimson vignette, and >=80% crimson mist + heartbeat vignette.
 */
export function computeHordeDangerVisuals(
  dangerIntensity: number,
  worldTime: number
): HordeDangerVisuals {
  const clamped = Number.isFinite(dangerIntensity)
    ? Math.max(0, Math.min(1, dangerIntensity))
    : 0;
  const densityPct = Math.round(clamped * 100);
  if (clamped <= 0.015) {
    return {
      densityPct: 0,
      vignetteAlpha: 0,
      inwardReachRatio: 0,
      streamSpeed: 0,
      activeStreamCount: 0,
      trailThickness: 0,
      isPeakDanger: false,
      mistAlpha: 0,
      heartbeatPulse: 0,
    };
  }

  const t = Number.isFinite(worldTime) ? Math.max(0, worldTime) : 0;
  const isPeakDanger = densityPct >= 80;
  // Peak swarm (>80%) ramps crimson mist & cardiac urgency smoothly from 0..1 across 80%..100%
  const peakFactor = isPeakDanger ? Math.min(1, (clamped - 0.8) / 0.2) : 0;

  // Realistic double-beat ("lub-dub") heartbeat envelope that accelerates with swarm density
  const bpmHz = 1.05 + clamped * 0.72 + peakFactor * 0.45;
  const cycle = (t * bpmHz) % 1;
  const lub = Math.exp(-Math.pow((cycle - 0.14) / 0.065, 2));
  const dub = 0.72 * Math.exp(-Math.pow((cycle - 0.31) / 0.075, 2));
  const rawBeat = Math.min(1, lub + dub);
  const beatWeight = 0.28 + clamped * 0.37 + peakFactor * 0.35;
  const heartbeatPulse = Number(Math.min(1, rawBeat * beatWeight).toFixed(3));

  const vignetteAlpha = Number(
    Math.min(0.86, 0.24 + clamped * 0.46 + peakFactor * 0.16 + heartbeatPulse * 0.12).toFixed(3)
  );
  const inwardReachRatio = Number(
    Math.min(0.34, 0.08 + Math.pow(clamped, 1.08) * 0.21 + peakFactor * 0.05).toFixed(3)
  );
  const streamSpeed = Number((0.28 + clamped * 1.15 + peakFactor * 0.45).toFixed(3));
  const activeStreamCount = Math.min(18, Math.max(4, Math.round(4 + clamped * 14)));
  const trailThickness = Number((0.95 + clamped * 0.65 + peakFactor * 0.25).toFixed(3));
  const mistAlpha = isPeakDanger
    ? Number(Math.min(0.64, 0.16 + peakFactor * 0.42 + heartbeatPulse * 0.08).toFixed(3))
    : 0;

  return {
    densityPct,
    vignetteAlpha,
    inwardReachRatio,
    streamSpeed,
    activeStreamCount,
    trailThickness,
    isPeakDanger,
    mistAlpha,
    heartbeatPulse,
  };
}

/**
 * Computes the live dynamic estimated extra gold reward for surviving the current Zombie Horde.
 * Starts at the guaranteed base payout and escalates dynamically as the player slays horde zombies,
 * endures peak swarm density, and advances through the survival countdown.
 */
export function computeHordeEstimatedRewardCoins(input: {
  phase: HordePhase;
  baseRewardCoins: number;
  killsDuringHorde: number;
  dangerIntensity: number;
  survivalProgress: number;
}): number {
  const base = Math.max(0, Math.round(Number.isFinite(input.baseRewardCoins) ? input.baseRewardCoins : 0));
  if (input.phase !== 'active') return base;

  const kills = Math.max(0, Math.floor(Number.isFinite(input.killsDuringHorde) ? input.killsDuringHorde : 0));
  const density = Math.max(0, Math.min(1, Number.isFinite(input.dangerIntensity) ? input.dangerIntensity : 0));
  const progress = Math.max(0, Math.min(1, Number.isFinite(input.survivalProgress) ? input.survivalProgress : 0));

  const killBonus = Math.min(240, kills * 3);
  const densityBonus = Math.round(base * density * 0.25);
  const survivalBonus = Math.round(base * progress * 0.15);

  return Math.max(base, Math.round(base + killBonus + densityBonus + survivalBonus));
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
  dangerIntensity = 0,
  killsDuringHorde = 0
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
  const clampedDanger = Math.max(0, Math.min(1, Number(dangerIntensity.toFixed(3))));
  const safeKills = state.phase === 'active' ? Math.max(0, Math.floor(killsDuringHorde)) : 0;
  const estimatedRewardCoins = computeHordeEstimatedRewardCoins({
    phase: state.phase,
    baseRewardCoins: state.rewardCoins,
    killsDuringHorde: safeKills,
    dangerIntensity: clampedDanger,
    survivalProgress,
  });

  return {
    phase: state.phase,
    waveNumber: state.waveNumber,
    timeRemaining,
    totalDuration,
    survivedSeconds,
    survivalProgress,
    rewardCoins: state.rewardCoins,
    estimatedRewardCoins,
    hordeKills: safeKills,
    bonusScore: state.bonusScore,
    dangerIntensity: clampedDanger,
  };
}
