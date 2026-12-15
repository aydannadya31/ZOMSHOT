import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';
import type { HunterId } from './types';

// ============================================================================
// 1. DEPLOYABLE TACTICAL TRAPS & TURRETS (Feature #5)
// ============================================================================

export type TacticalTrapKind = 'mine' | 'cryo' | 'turret';

export interface TacticalTrapSpec {
  kind: TacticalTrapKind;
  nameTr: string;
  nameEn: string;
  shortTr: string;
  shortEn: string;
  materialCost: number;
  coinFallbackCost: number; // usable if materials === 0
  radius: number;
  durationSec: number;
  damage: number;
  accentHex: string;
}

export const TACTICAL_TRAPS: Record<TacticalTrapKind, TacticalTrapSpec> = {
  mine: {
    kind: 'mine',
    nameTr: 'Yakınlık Mayını',
    nameEn: 'Proximity Mine',
    shortTr: 'Mayın',
    shortEn: 'Mine',
    materialCost: 1,
    coinFallbackCost: 35,
    radius: 108,
    durationSec: 60,
    damage: 165,
    accentHex: '#FF7465',
  },
  cryo: {
    kind: 'cryo',
    nameTr: 'Kriyo Dondurucu Tuzak',
    nameEn: 'Cryo Freeze Trap',
    shortTr: 'Buz Tuzağı',
    shortEn: 'Cryo Trap',
    materialCost: 1,
    coinFallbackCost: 40,
    radius: 132,
    durationSec: 10,
    damage: 28,
    accentHex: '#7BE8FF',
  },
  turret: {
    kind: 'turret',
    nameTr: 'Otomatik Savunma Tareti',
    nameEn: 'Auto Defense Turret',
    shortTr: 'Taret',
    shortEn: 'Turret',
    materialCost: 2,
    coinFallbackCost: 85,
    radius: 310,
    durationSec: 22,
    damage: 34,
    accentHex: '#66D9C3',
  },
};

export interface DeployedTrapEntity {
  id: number;
  kind: TacticalTrapKind;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  fireCooldown: number;
  aimAngle: number;
  armed: boolean;
  pulsePhase: number;
}

// ============================================================================
// 2. UPGRADEABLE COMBAT DRONE & AI COMPANION HUNTER (Feature #7)
// ============================================================================

export const MAX_DRONE_LEVEL = 5;

export interface DroneStats {
  level: number;
  active: boolean;
  damage: number;
  fireInterval: number;
  range: number;
  lootMagnetRadius: number;
  nextUpgradeCostCoins: number;
}

export interface CompanionConfig {
  droneLevel: number; // 0..5 (0 = locked, 1..5 active combat drone)
  allyHunterId: HunterId | null; // optional AI squadmate hunter
}

const COMPANION_STORAGE_KEY = 'zomshot_companion_cfg_v1';

export function createInitialCompanionConfig(): CompanionConfig {
  return {
    droneLevel: 1, // Starter Scout Drone Lv.1 ready immediately, upgradeable to Lv.5!
    allyHunterId: null,
  };
}

export function loadCompanionConfig(): CompanionConfig {
  try {
    const raw = getScopedStorageItem(COMPANION_STORAGE_KEY);
    if (!raw) return createInitialCompanionConfig();
    const parsed = JSON.parse(raw) as Partial<CompanionConfig>;
    const lv =
      typeof parsed.droneLevel === 'number' && Number.isFinite(parsed.droneLevel)
        ? Math.max(0, Math.min(MAX_DRONE_LEVEL, Math.floor(parsed.droneLevel)))
        : 1;
    const validHunters: HunterId[] = ['male', 'female', 'female2', 'male3', 'male2', 'female3'];
    const allyHunterId =
      parsed.allyHunterId && validHunters.includes(parsed.allyHunterId)
        ? parsed.allyHunterId
        : null;
    return { droneLevel: lv, allyHunterId };
  } catch {
    return createInitialCompanionConfig();
  }
}

export function saveCompanionConfig(cfg: CompanionConfig): void {
  try {
    setScopedStorageItem(COMPANION_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage restrictions
  }
}

export function getDroneUpgradeCost(currentLevel: number): number {
  const lv = Math.max(0, Math.floor(currentLevel));
  if (lv >= MAX_DRONE_LEVEL) return 0;
  return 120 + lv * 110;
}

export function computeDroneStats(level: number, overclockStacks = 0): DroneStats {
  const effectiveLv = Math.max(0, Math.min(MAX_DRONE_LEVEL, Math.floor(level))) + (level === 0 && overclockStacks > 0 ? 1 : 0);
  if (effectiveLv <= 0) {
    return {
      level: 0,
      active: false,
      damage: 0,
      fireInterval: 1,
      range: 0,
      lootMagnetRadius: 0,
      nextUpgradeCostCoins: getDroneUpgradeCost(0),
    };
  }
  const overclockMult = 1 + overclockStacks * 0.4;
  return {
    level: Math.min(MAX_DRONE_LEVEL, effectiveLv),
    active: true,
    damage: Math.round((16 + (effectiveLv - 1) * 9) * overclockMult),
    fireInterval: Number(Math.max(0.18, (0.62 - (effectiveLv - 1) * 0.08) / overclockMult).toFixed(3)),
    range: 270 + (effectiveLv - 1) * 32,
    lootMagnetRadius: 110 + (effectiveLv - 1) * 35,
    nextUpgradeCostCoins: getDroneUpgradeCost(level),
  };
}

export interface CombatDroneRuntime {
  x: number;
  y: number;
  orbitAngle: number;
  fireCooldown: number;
  aimAngle: number;
  muzzleFlash: number;
}

export interface AiAllyRuntime {
  hunterId: HunterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  aimAngle: number;
  fireCooldown: number;
  walkDist: number;
  muzzleFlash: number;
}
