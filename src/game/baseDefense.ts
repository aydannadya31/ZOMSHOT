export type DefenseTowerKind = 'auto_turret' | 'tesla_pylon' | 'mine_field' | 'flame_tower';

export interface DefenseTowerSpec {
  kind: DefenseTowerKind;
  nameTr: string;
  nameEn: string;
  hotkey: string;
  costMaterials: number;
  costCoins: number;
  maxHp: number;
  range: number;
  fireInterval: number;
  damage: number;
  accentHex: string;
}

export const DEFENSE_TOWER_SPECS: Record<DefenseTowerKind, DefenseTowerSpec> = {
  auto_turret: {
    kind: 'auto_turret',
    nameTr: 'Otomatik Taret',
    nameEn: 'Auto Turret',
    hotkey: '5',
    costMaterials: 2,
    costCoins: 80,
    maxHp: 220,
    range: 310,
    fireInterval: 0.34,
    damage: 34,
    accentHex: '#FFC461',
  },
  tesla_pylon: {
    kind: 'tesla_pylon',
    nameTr: 'Elektrikli Pilon',
    nameEn: 'Tesla Pylon',
    hotkey: '6',
    costMaterials: 3,
    costCoins: 110,
    maxHp: 260,
    range: 240,
    fireInterval: 0.95,
    damage: 48,
    accentHex: '#7BE8FF',
  },
  mine_field: {
    kind: 'mine_field',
    nameTr: 'Mayın Hattı',
    nameEn: 'Mine Field',
    hotkey: '7',
    costMaterials: 1,
    costCoins: 60,
    maxHp: 110,
    range: 72,
    fireInterval: 0.2,
    damage: 195,
    accentHex: '#FF7465',
  },
  flame_tower: {
    kind: 'flame_tower',
    nameTr: 'Alev Kulesi',
    nameEn: 'Flame Tower',
    hotkey: '8',
    costMaterials: 3,
    costCoins: 120,
    maxHp: 280,
    range: 195,
    fireInterval: 0.42,
    damage: 44,
    accentHex: '#FF8C42',
  },
};

export const DEFENSE_TOWER_ORDER: readonly DefenseTowerKind[] = [
  'auto_turret',
  'tesla_pylon',
  'mine_field',
  'flame_tower',
];

export interface PlacedDefenseTower {
  id: number;
  kind: DefenseTowerKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  level: number;
  cooldown: number;
  angle: number;
  hitFlash: number;
  pulseFx: number;
}

export interface BaseDefenseState {
  active: boolean;
  coreX: number;
  coreY: number;
  coreHp: number;
  coreMaxHp: number;
  wave: number;
  totalWaves: number;
  waveTimeRemaining: number;
  towers: PlacedDefenseTower[];
  nextTowerId: number;
  selectedTowerKind: DefenseTowerKind;
  victory: boolean;
  coreDestroyed: boolean;
}

export const BASE_DEFENSE_TOTAL_WAVES = 10;
export const BASE_DEFENSE_WAVE_DURATION = 26;
export const BASE_DEFENSE_MAX_TOWERS = 14;
export const BASE_DEFENSE_CORE_MAX_HP = 1200;
export const BASE_DEFENSE_REWARD_TL = 50;
export const BASE_DEFENSE_REWARD_CORES = 3;
export const BASE_DEFENSE_REWARD_SCORE = 4500;

export function createInitialBaseDefenseState(active: boolean): BaseDefenseState {
  return {
    active,
    coreX: 0,
    coreY: 0,
    coreHp: BASE_DEFENSE_CORE_MAX_HP,
    coreMaxHp: BASE_DEFENSE_CORE_MAX_HP,
    wave: 1,
    totalWaves: BASE_DEFENSE_TOTAL_WAVES,
    waveTimeRemaining: BASE_DEFENSE_WAVE_DURATION,
    towers: [],
    nextTowerId: 1,
    selectedTowerKind: 'auto_turret',
    victory: false,
    coreDestroyed: false,
  };
}

export function placeDefenseTower(
  state: BaseDefenseState,
  kind: DefenseTowerKind,
  x: number,
  y: number,
  materials: number,
  coins: number
): {
  ok: boolean;
  reason?: 'inactive' | 'limit' | 'too_close' | 'cost';
  materialsCost: number;
  coinsCost: number;
  next: BaseDefenseState;
  tower?: PlacedDefenseTower;
} {
  if (!state.active || state.victory || state.coreDestroyed) {
    return { ok: false, reason: 'inactive', materialsCost: 0, coinsCost: 0, next: state };
  }
  const spec = DEFENSE_TOWER_SPECS[kind];
  if (state.towers.length >= BASE_DEFENSE_MAX_TOWERS) {
    return { ok: false, reason: 'limit', materialsCost: 0, coinsCost: 0, next: state };
  }
  if (materials < spec.costMaterials || coins < spec.costCoins) {
    return { ok: false, reason: 'cost', materialsCost: spec.costMaterials, coinsCost: spec.costCoins, next: state };
  }
  // Keep clear of core center and existing towers
  if (Math.hypot(x - state.coreX, y - state.coreY) < 76) {
    return { ok: false, reason: 'too_close', materialsCost: 0, coinsCost: 0, next: state };
  }
  for (const t of state.towers) {
    if (Math.hypot(x - t.x, y - t.y) < 58) {
      return { ok: false, reason: 'too_close', materialsCost: 0, coinsCost: 0, next: state };
    }
  }
  const tower: PlacedDefenseTower = {
    id: state.nextTowerId,
    kind,
    x: Math.round(x),
    y: Math.round(y),
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    level: 1,
    cooldown: 0,
    angle: 0,
    hitFlash: 0,
    pulseFx: 0,
  };
  return {
    ok: true,
    materialsCost: spec.costMaterials,
    coinsCost: spec.costCoins,
    tower,
    next: {
      ...state,
      towers: [...state.towers, tower],
      nextTowerId: state.nextTowerId + 1,
    },
  };
}

export function repairNearestDefenseAsset(
  state: BaseDefenseState,
  playerX: number,
  playerY: number,
  materials: number
): {
  repaired: boolean;
  targetLabel: string | null;
  materialsSpent: number;
  next: BaseDefenseState;
} {
  if (!state.active || materials < 1) {
    return { repaired: false, targetLabel: null, materialsSpent: 0, next: state };
  }
  // Check core generator first if nearby & damaged
  if (
    state.coreHp < state.coreMaxHp &&
    Math.hypot(playerX - state.coreX, playerY - state.coreY) <= 135
  ) {
    const healed = Math.min(state.coreMaxHp, state.coreHp + 280);
    return {
      repaired: true,
      targetLabel: 'Ana Jeneratör (+280 HP)',
      materialsSpent: 1,
      next: { ...state, coreHp: healed },
    };
  }
  // Otherwise repair nearest damaged tower within 120px
  let bestIdx = -1;
  let bestDist = 120;
  for (let i = 0; i < state.towers.length; i++) {
    const t = state.towers[i];
    if (t.hp >= t.maxHp) continue;
    const d = Math.hypot(playerX - t.x, playerY - t.y);
    if (d <= bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  if (bestIdx < 0) {
    return { repaired: false, targetLabel: null, materialsSpent: 0, next: state };
  }
  const target = state.towers[bestIdx];
  const updated = state.towers.map((t, idx) =>
    idx === bestIdx ? { ...t, hp: t.maxHp } : t
  );
  return {
    repaired: true,
    targetLabel: `${DEFENSE_TOWER_SPECS[target.kind].nameTr} Onarıldı`,
    materialsSpent: 1,
    next: { ...state, towers: updated },
  };
}

export function stepBaseDefenseWave(
  state: BaseDefenseState,
  dt: number
): {
  next: BaseDefenseState;
  waveAdvancedTo: number | null;
  justWon: boolean;
} {
  if (!state.active || state.victory || state.coreDestroyed) {
    return { next: state, waveAdvancedTo: null, justWon: false };
  }
  const rem = state.waveTimeRemaining - Math.max(0, dt);
  if (rem > 0) {
    return {
      next: { ...state, waveTimeRemaining: rem },
      waveAdvancedTo: null,
      justWon: false,
    };
  }
  if (state.wave >= state.totalWaves) {
    return {
      next: { ...state, waveTimeRemaining: 0, victory: true },
      waveAdvancedTo: null,
      justWon: true,
    };
  }
  const nextWave = state.wave + 1;
  return {
    next: {
      ...state,
      wave: nextWave,
      waveTimeRemaining: BASE_DEFENSE_WAVE_DURATION + Math.min(12, nextWave),
    },
    waveAdvancedTo: nextWave,
    justWon: false,
  };
}

export function damageBaseCore(
  state: BaseDefenseState,
  amount: number
): { next: BaseDefenseState; justDestroyed: boolean } {
  if (!state.active || state.coreDestroyed || state.victory) {
    return { next: state, justDestroyed: false };
  }
  const nextHp = Math.max(0, state.coreHp - Math.max(0, amount));
  const destroyed = nextHp <= 0;
  return {
    next: { ...state, coreHp: nextHp, coreDestroyed: destroyed },
    justDestroyed: destroyed,
  };
}
