import {
  MAX_OUTFIT_UPGRADE_LEVEL,
  MAX_WEAPON_UPGRADE_LEVEL,
  OUTFITS_CATALOG,
  OUTFIT_MAP,
  WEAPONS_CATALOG,
  WEAPON_MAP,
  createInitialOutfitLevels,
  createInitialWeaponLevels,
  type OutfitId,
  type OutfitLevelsMap,
  type WeaponId,
  type WeaponLevelsMap,
} from './arsenal';
import { isValidGameMapId, type GameMapId } from './maps';
import { DEFAULT_ROUND_DURATION, MAX_LIVES, MAX_UPGRADE_LEVEL, isValidHunterId } from './rules';
import type { HunterId, UpgradeLevels } from './types';

export interface SavedRunSnapshot {
  version: number;
  savedAtMs: number;
  mapId: GameMapId;
  worldSeed: number;
  hunterId: HunterId;
  round: number;
  timeRemaining: number;
  elapsedInRound: number;
  score: number;
  coins: number;
  kills: number;
  roundKills: number;
  lives: number;
  maxLives: number;
  hp: number;
  shield: number;
  playerX: number;
  playerY: number;
  materials: number;
  timeWatchCharges: number;
  equippedWeaponId: WeaponId;
  weaponLevels: WeaponLevelsMap;
  equippedOutfitId: OutfitId;
  outfitLevels?: OutfitLevelsMap;
  highestLevelReached: number;
  upgrades: UpgradeLevels;
  chunksDiscovered: number;
}

export const SAVED_RUN_STORAGE_KEY = 'zomshot_saved_run_v1';

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function clampFloat(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeSavedRunSnapshot(raw: unknown): SavedRunSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  const rawRound = Number(r.round);
  if (!Number.isFinite(rawRound) || rawRound < 1) return null;
  const round = clampInt(rawRound, 1, 500, 1);

  if (r.lives !== undefined) {
    const rawLives = Number(r.lives);
    if (!Number.isFinite(rawLives) || rawLives <= 0) return null;
  }

  const mapId: GameMapId = isValidGameMapId(r.mapId) ? r.mapId : 'standard';
  const hunterId: HunterId = isValidHunterId(r.hunterId) ? r.hunterId : 'male';

  const weaponLevels = createInitialWeaponLevels();
  if (r.weaponLevels && typeof r.weaponLevels === 'object') {
    const wl = r.weaponLevels as Record<string, unknown>;
    for (const w of WEAPONS_CATALOG) {
      if (w.id in wl) {
        weaponLevels[w.id] = clampInt(wl[w.id], 0, MAX_WEAPON_UPGRADE_LEVEL, weaponLevels[w.id]);
      }
    }
  }
  if (weaponLevels.pipe_pistol < 1) weaponLevels.pipe_pistol = 1;

  const outfitLevels = createInitialOutfitLevels();
  if (r.outfitLevels && typeof r.outfitLevels === 'object') {
    const ol = r.outfitLevels as Record<string, unknown>;
    for (const o of OUTFITS_CATALOG) {
      if (o.id in ol) {
        outfitLevels[o.id] = clampInt(ol[o.id], 1, MAX_OUTFIT_UPGRADE_LEVEL, 1);
      }
    }
  }

  const candidateWeapon =
    typeof r.equippedWeaponId === 'string' && r.equippedWeaponId in WEAPON_MAP
      ? (r.equippedWeaponId as WeaponId)
      : 'pipe_pistol';
  const equippedWeaponId: WeaponId =
    weaponLevels[candidateWeapon] > 0 ? candidateWeapon : 'pipe_pistol';

  const equippedOutfitId: OutfitId =
    typeof r.equippedOutfitId === 'string' && r.equippedOutfitId in OUTFIT_MAP
      ? (r.equippedOutfitId as OutfitId)
      : 'street_leather';

  const rawUpgrades = (r.upgrades && typeof r.upgrades === 'object'
    ? r.upgrades
    : {}) as Record<string, unknown>;
  const upgrades: UpgradeLevels = {
    weapon: clampInt(rawUpgrades.weapon, 1, MAX_UPGRADE_LEVEL, 1),
    health: clampInt(rawUpgrades.health, 1, MAX_UPGRADE_LEVEL, 1),
    speed: clampInt(rawUpgrades.speed, 1, MAX_UPGRADE_LEVEL, 1),
    shield: clampInt(rawUpgrades.shield, 1, MAX_UPGRADE_LEVEL, 1),
  };

  const maxLives = clampInt(r.maxLives, MAX_LIVES, 15, MAX_LIVES);
  const lives = clampInt(r.lives, 1, maxLives, MAX_LIVES);

  return {
    version: 1,
    savedAtMs: clampInt(r.savedAtMs, 0, 9_999_999_999_999, Date.now()),
    mapId,
    worldSeed: clampInt(r.worldSeed, 1, 999_999_999, 7391),
    hunterId,
    round,
    timeRemaining: clampFloat(r.timeRemaining, 1, 600, DEFAULT_ROUND_DURATION),
    elapsedInRound: clampFloat(r.elapsedInRound, 0, 600, 0),
    score: clampInt(r.score, 0, 100_000_000, 0),
    coins: clampInt(r.coins, 0, 10_000_000, 0),
    kills: clampInt(r.kills, 0, 10_000_000, 0),
    roundKills: clampInt(r.roundKills, 0, 1_000_000, 0),
    lives,
    maxLives,
    hp: clampInt(r.hp, 1, 50_000, 100),
    shield: clampInt(r.shield, 0, 50_000, 40),
    playerX: clampFloat(r.playerX, -500_000, 500_000, 320),
    playerY: clampFloat(r.playerY, -500_000, 500_000, 320),
    materials: clampInt(r.materials, 0, 999, 2),
    timeWatchCharges: clampInt(r.timeWatchCharges, 0, 99, 0),
    equippedWeaponId,
    weaponLevels,
    equippedOutfitId,
    outfitLevels,
    highestLevelReached: clampInt(r.highestLevelReached, 1, 1000, round),
    upgrades,
    chunksDiscovered: clampInt(r.chunksDiscovered, 1, 100_000, 1),
  };
}

export function loadSavedRun(): SavedRunSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SAVED_RUN_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeSavedRunSnapshot(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveSavedRun(snapshot: SavedRunSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_RUN_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage write errors
  }
}

export function clearSavedRun(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SAVED_RUN_STORAGE_KEY);
  } catch {
    // Ignore storage delete errors
  }
}
