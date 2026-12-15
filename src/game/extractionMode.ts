export type GameModeId =
  | 'survival'
  | 'extraction'
  | 'weekly_challenge'
  | 'boss_rush'
  | 'base_defense'
  | 'sandbox'
  | 'tournament';

export interface ExtractionGenerator {
  id: number;
  x: number;
  y: number;
  progress: number; // 0..1
  activated: boolean;
  labelTr: string;
  labelEn: string;
}

export interface ExtractionState {
  active: boolean;
  phase: 'generators' | 'holdout' | 'extracted';
  generators: ExtractionGenerator[];
  activatedCount: number;
  helipadX: number;
  helipadY: number;
  helipadRadius: number;
  holdoutRemaining: number;
  holdoutTotal: number;
  playerInsideHelipad: boolean;
  rewardClaimed: boolean;
}

export const EXTRACTION_GENERATOR_COUNT = 3;
export const EXTRACTION_GENERATOR_CHARGE_SEC = 5.5;
export const EXTRACTION_GENERATOR_RADIUS = 88;
export const EXTRACTION_HOLDOUT_SEC = 45;
export const EXTRACTION_HELIPAD_RADIUS = 135;
export const EXTRACTION_REWARD_COINS = 550;
export const EXTRACTION_REWARD_TL = 25;
export const EXTRACTION_REWARD_SCORE = 2800;

export function createInitialExtractionState(active: boolean, seed = 1337): ExtractionState {
  if (!active) {
    return {
      active: false,
      phase: 'generators',
      generators: [],
      activatedCount: 0,
      helipadX: 0,
      helipadY: 0,
      helipadRadius: EXTRACTION_HELIPAD_RADIUS,
      holdoutRemaining: EXTRACTION_HOLDOUT_SEC,
      holdoutTotal: EXTRACTION_HOLDOUT_SEC,
      playerInsideHelipad: false,
      rewardClaimed: false,
    };
  }

  const baseAngle = ((Math.abs(seed) % 360) * Math.PI) / 180;
  const distances = [520, 640, 740];
  const generators: ExtractionGenerator[] = distances.map((dist, idx) => {
    const angle = baseAngle + idx * ((Math.PI * 2) / 3);
    return {
      id: idx + 1,
      x: Math.round(Math.cos(angle) * dist),
      y: Math.round(Math.sin(angle) * dist),
      progress: 0,
      activated: false,
      labelTr: `Jeneratör #${idx + 1}`,
      labelEn: `Generator #${idx + 1}`,
    };
  });

  const heliAngle = baseAngle + Math.PI / 3;
  return {
    active: true,
    phase: 'generators',
    generators,
    activatedCount: 0,
    helipadX: Math.round(Math.cos(heliAngle) * 420),
    helipadY: Math.round(Math.sin(heliAngle) * 420),
    helipadRadius: EXTRACTION_HELIPAD_RADIUS,
    holdoutRemaining: EXTRACTION_HOLDOUT_SEC,
    holdoutTotal: EXTRACTION_HOLDOUT_SEC,
    playerInsideHelipad: false,
    rewardClaimed: false,
  };
}

export interface ExtractionStepResult {
  state: ExtractionState;
  generatorJustActivated: number | null;
  holdoutJustStarted: boolean;
  extractionCompleted: boolean;
}

export function stepExtractionState(
  state: ExtractionState,
  playerX: number,
  playerY: number,
  dt: number
): ExtractionStepResult {
  if (!state.active || state.phase === 'extracted') {
    return {
      state,
      generatorJustActivated: null,
      holdoutJustStarted: false,
      extractionCompleted: false,
    };
  }

  const safeDt = Math.max(0, dt);

  if (state.phase === 'generators') {
    let justActivated: number | null = null;
    let activatedCount = 0;
    const nextGenerators = state.generators.map((g) => {
      if (g.activated) {
        activatedCount += 1;
        return g;
      }
      const dist = Math.hypot(playerX - g.x, playerY - g.y);
      if (dist <= EXTRACTION_GENERATOR_RADIUS) {
        const nextProgress = Math.min(1, g.progress + safeDt / EXTRACTION_GENERATOR_CHARGE_SEC);
        if (nextProgress >= 1) {
          justActivated = g.id;
          activatedCount += 1;
          return { ...g, progress: 1, activated: true };
        }
        return { ...g, progress: nextProgress };
      }
      return g;
    });

    const holdoutJustStarted = activatedCount >= nextGenerators.length;
    return {
      state: {
        ...state,
        generators: nextGenerators,
        activatedCount,
        phase: holdoutJustStarted ? 'holdout' : 'generators',
      },
      generatorJustActivated: justActivated,
      holdoutJustStarted,
      extractionCompleted: false,
    };
  }

  // Holdout phase: player must stay inside or near the helipad to count down the helicopter arrival
  const distToPad = Math.hypot(playerX - state.helipadX, playerY - state.helipadY);
  const inside = distToPad <= state.helipadRadius;
  const nextRemaining = inside
    ? Math.max(0, state.holdoutRemaining - safeDt)
    : state.holdoutRemaining;
  const completed = inside && nextRemaining <= 0.01;

  return {
    state: {
      ...state,
      playerInsideHelipad: inside,
      holdoutRemaining: nextRemaining,
      phase: completed ? 'extracted' : 'holdout',
      rewardClaimed: completed ? true : state.rewardClaimed,
    },
    generatorJustActivated: null,
    holdoutJustStarted: false,
    extractionCompleted: completed,
  };
}

export function getExtractionObjectiveTarget(
  state: ExtractionState,
  playerX: number,
  playerY: number
): { x: number; y: number; dist: number; angle: number; labelTr: string; labelEn: string } | null {
  if (!state.active || state.phase === 'extracted') return null;

  if (state.phase === 'holdout') {
    const dx = state.helipadX - playerX;
    const dy = state.helipadY - playerY;
    return {
      x: state.helipadX,
      y: state.helipadY,
      dist: Math.hypot(dx, dy),
      angle: Math.atan2(dy, dx),
      labelTr: 'TAHLİYE HELİPEDİ',
      labelEn: 'EXTRACTION HELIPAD',
    };
  }

  let best: ExtractionGenerator | null = null;
  let bestDist = Infinity;
  for (const g of state.generators) {
    if (g.activated) continue;
    const d = Math.hypot(g.x - playerX, g.y - playerY);
    if (d < bestDist) {
      bestDist = d;
      best = g;
    }
  }
  if (!best) return null;
  return {
    x: best.x,
    y: best.y,
    dist: bestDist,
    angle: Math.atan2(best.y - playerY, best.x - playerX),
    labelTr: best.labelTr,
    labelEn: best.labelEn,
  };
}
