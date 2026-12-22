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
  huntRadius: number;
  flightSpeed: number;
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
      huntRadius: 0,
      flightSpeed: 0,
      lootMagnetRadius: 0,
      nextUpgradeCostCoins: getDroneUpgradeCost(0),
    };
  }
  const overclockMult = 1 + overclockStacks * 0.4;
  const range = 270 + (effectiveLv - 1) * 32;
  return {
    level: Math.min(MAX_DRONE_LEVEL, effectiveLv),
    active: true,
    damage: Math.round((16 + (effectiveLv - 1) * 9) * overclockMult),
    fireInterval: Number(Math.max(0.18, (0.62 - (effectiveLv - 1) * 0.08) / overclockMult).toFixed(3)),
    range,
    huntRadius: Math.round(range * 1.55),
    flightSpeed: Math.round((330 + (effectiveLv - 1) * 38) * (1 + overclockStacks * 0.15)),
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
  altitude: number;
  isHunting: boolean;
  isOverWall: boolean;
  targetZombieId: number | null;
  targetX: number | null;
  targetY: number | null;
}

export interface DroneTargetCandidate {
  id: number;
  x: number;
  y: number;
  alive: boolean;
}

export function createInitialDroneRuntime(x: number, y: number): CombatDroneRuntime {
  return {
    x,
    y,
    orbitAngle: 0,
    fireCooldown: 0.4,
    aimAngle: 0,
    muzzleFlash: 0,
    altitude: 40,
    isHunting: false,
    isOverWall: false,
    targetZombieId: null,
    targetX: null,
    targetY: null,
  };
}

/**
 * Advances autonomous aerial Combat Drone movement.
 * Drones fly freely above walls, buildings, and barricades (ignoring ground obstacle collision)
 * to hunt zombies within `stats.huntRadius` of the player, climbing higher when crossing over walls.
 */
export function stepCombatDroneMovement(
  dr: CombatDroneRuntime,
  playerX: number,
  playerY: number,
  stats: DroneStats,
  targets: readonly DroneTargetCandidate[],
  dt: number,
  isOverObstacle: boolean
): DroneTargetCandidate | null {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  dr.orbitAngle += safeDt * 2.15;

  const leashRadius = Math.max(stats.huntRadius * 1.35, 360);
  const distToPlayer = Math.hypot(dr.x - playerX, dr.y - playerY);
  const mustReturn = distToPlayer > leashRadius;

  let locked: DroneTargetCandidate | null = null;
  if (!mustReturn) {
    // Keep current locked target if still alive and within hunt radius of player
    if (dr.targetZombieId !== null) {
      for (let i = 0; i < targets.length; i++) {
        const cand = targets[i];
        if (!cand.alive || cand.id !== dr.targetZombieId) continue;
        if (Math.hypot(cand.x - playerX, cand.y - playerY) <= stats.huntRadius * 1.1) {
          locked = cand;
        }
        break;
      }
    }

    // Otherwise acquire the best zombie within huntRadius of the player (prefers nearest to drone/player)
    if (!locked) {
      let bestScore = Infinity;
      for (let i = 0; i < targets.length; i++) {
        const cand = targets[i];
        if (!cand.alive) continue;
        const dPlayer = Math.hypot(cand.x - playerX, cand.y - playerY);
        if (dPlayer > stats.huntRadius) continue;
        const dDrone = Math.hypot(cand.x - dr.x, cand.y - dr.y);
        const score = dDrone * 0.65 + dPlayer * 0.35;
        if (score < bestScore) {
          bestScore = score;
          locked = cand;
        }
      }
    }
  }

  let destX: number;
  let destY: number;
  if (locked) {
    // Orbit around the hunted zombie at an aerial stand-off radius so it can strafe and shoot over walls
    const standoff = Math.min(92, Math.max(58, stats.range * 0.3));
    destX = locked.x + Math.cos(dr.orbitAngle * 1.25) * standoff;
    destY = locked.y + Math.sin(dr.orbitAngle * 1.25) * (standoff * 0.78);
    dr.isHunting = true;
    dr.targetZombieId = locked.id;
    dr.targetX = locked.x;
    dr.targetY = locked.y;
  } else {
    destX = playerX + Math.cos(dr.orbitAngle) * 46;
    destY = playerY - 12 + Math.sin(dr.orbitAngle) * 34;
    dr.isHunting = false;
    dr.targetZombieId = null;
    dr.targetX = null;
    dr.targetY = null;
  }

  const dx = destX - dr.x;
  const dy = destY - dr.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 0.5) {
    // Fly smoothly in a straight aerial line over any walls/buildings
    const maxStep = Math.max(120, stats.flightSpeed) * (mustReturn ? 1.45 : 1.0) * safeDt;
    const step = Math.min(dist, Math.max(maxStep, dist * Math.min(1, safeDt * 7.5)));
    dr.x += (dx / dist) * step;
    dr.y += (dy / dist) * step;
  }

  dr.isOverWall = isOverObstacle;
  const targetAltitude = isOverObstacle ? 68 : dr.isHunting ? 52 : 40;
  dr.altitude += (targetAltitude - dr.altitude) * Math.min(1, safeDt * 8.5);

  return locked;
}

export interface ManualDroneStepResult {
  distanceFromAnchor: number;
  maxRadius: number;
  atSignalEdge: boolean;
}

/**
 * Advances manual player-controlled aerial Combat Drone flight (used while resting on a safe-house roof).
 * Ignores walls, buildings, and barricades so the pilot can fly freely over rooftops to hunt zombies,
 * constrained only by the safe-house signal tether radius.
 */
export function stepManualDroneMovement(
  dr: CombatDroneRuntime,
  anchorX: number,
  anchorY: number,
  stats: DroneStats,
  moveX: number,
  moveY: number,
  dt: number,
  isOverObstacle: boolean
): ManualDroneStepResult {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  dr.orbitAngle += safeDt * 2.4;

  const maxRadius = Math.max(960, Math.round(stats.huntRadius * 2.4));
  const mag = Math.hypot(moveX, moveY);
  if (mag > 0.01) {
    const scale = mag > 1 ? 1 / mag : 1;
    const speed = Math.max(220, stats.flightSpeed * 1.24);
    dr.x += moveX * scale * speed * safeDt;
    dr.y += moveY * scale * speed * safeDt;
  }

  let dx = dr.x - anchorX;
  let dy = dr.y - anchorY;
  let dist = Math.hypot(dx, dy);
  let atSignalEdge = false;
  if (dist > maxRadius) {
    const clampedScale = maxRadius / dist;
    dr.x = anchorX + dx * clampedScale;
    dr.y = anchorY + dy * clampedScale;
    dist = maxRadius;
    atSignalEdge = true;
  }

  dr.isHunting = true;
  dr.isOverWall = isOverObstacle;
  const targetAltitude = isOverObstacle ? 72 : 56;
  dr.altitude += (targetAltitude - dr.altitude) * Math.min(1, safeDt * 9.5);

  return {
    distanceFromAnchor: dist,
    maxRadius,
    atSignalEdge,
  };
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
