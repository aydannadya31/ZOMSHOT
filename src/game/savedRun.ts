import {
  getScopedStorageItem,
  removeScopedStorageItem,
  setScopedStorageItem,
} from './accountStorage';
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
import {
  DEFAULT_ROUND_DURATION,
  MAX_LIVES,
  MAX_TOTAL_UPGRADE_LEVEL,
  isValidHunterId,
} from './rules';
import type { HunterId, UpgradeLevels, ZombieArchetype, ZombieGender } from './types';

export interface SavedBossState {
  defeated: boolean;
  active: boolean;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  tier: number;
}

export interface SavedBarricadeState {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  horizontal: boolean;
}

export interface SavedVehicleState {
  variant: number;
  x: number;
  y: number;
  angle: number;
  fuel: number;
  maxFuel: number;
  active: boolean;
}

export interface SavedZombieState {
  archetype: Exclude<ZombieArchetype, 'boss'>;
  variant: ZombieGender;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface SavedCoinPickupState {
  x: number;
  y: number;
  value: number;
}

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
  // v2 full-world state snapshots (optional for backward compatibility with v1 saves)
  bossState?: SavedBossState | null;
  barricades?: SavedBarricadeState[];
  vehicles?: SavedVehicleState[];
  zombies?: SavedZombieState[];
  coinPickups?: SavedCoinPickupState[];
}

export const SAVED_RUN_STORAGE_KEY = 'zomshot_saved_run_v1';

const VALID_SAVED_ZOMBIE_ARCHETYPES: ReadonlySet<string> = new Set([
  'walker',
  'runner',
  'brute',
  'spitter',
]);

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

function sanitizeBossState(raw: unknown): SavedBossState | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null || typeof raw !== 'object') return null;
  const b = raw as Record<string, unknown>;
  const maxHp = clampInt(b.maxHp, 1, 10_000_000, 2400);
  const hp = clampInt(b.hp, 0, maxHp, maxHp);
  return {
    defeated: Boolean(b.defeated),
    active: Boolean(b.active) && !Boolean(b.defeated) && hp > 0,
    hp,
    maxHp,
    x: clampFloat(b.x, -500_000, 500_000, 320),
    y: clampFloat(b.y, -500_000, 500_000, 320),
    tier: clampInt(b.tier, 1, 100, 1),
  };
}

function sanitizeBarricades(raw: unknown): SavedBarricadeState[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: SavedBarricadeState[] = [];
  for (let i = 0; i < raw.length && out.length < 24; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const maxHp = clampInt(r.maxHp, 1, 50_000, 160);
    const hp = clampInt(r.hp, 1, maxHp, maxHp);
    out.push({
      x: clampFloat(r.x, -500_000, 500_000, 0),
      y: clampFloat(r.y, -500_000, 500_000, 0),
      w: clampInt(r.w, 10, 300, 74),
      h: clampInt(r.h, 10, 300, 22),
      hp,
      maxHp,
      horizontal: Boolean(r.horizontal),
    });
  }
  return out;
}

function sanitizeVehicles(raw: unknown): SavedVehicleState[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: SavedVehicleState[] = [];
  let hasActive = false;
  for (let i = 0; i < raw.length && out.length < 12; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const maxFuel = clampFloat(r.maxFuel, 10, 2000, 100);
    const fuel = clampFloat(r.fuel, 0, maxFuel, maxFuel);
    const active = Boolean(r.active) && !hasActive;
    if (active) hasActive = true;
    out.push({
      variant: clampInt(r.variant, 0, 24, 0),
      x: clampFloat(r.x, -500_000, 500_000, 0),
      y: clampFloat(r.y, -500_000, 500_000, 0),
      angle: clampFloat(r.angle, -Math.PI * 4, Math.PI * 4, 0),
      fuel,
      maxFuel,
      active,
    });
  }
  return out;
}

function sanitizeZombies(raw: unknown): SavedZombieState[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: SavedZombieState[] = [];
  for (let i = 0; i < raw.length && out.length < 40; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const arch =
      typeof r.archetype === 'string' && VALID_SAVED_ZOMBIE_ARCHETYPES.has(r.archetype)
        ? (r.archetype as Exclude<ZombieArchetype, 'boss'>)
        : 'walker';
    const maxHp = clampInt(r.maxHp, 1, 500_000, 50);
    const hp = clampInt(r.hp, 1, maxHp, maxHp);
    out.push({
      archetype: arch,
      variant: r.variant === 'female' ? 'female' : 'male',
      x: clampFloat(r.x, -500_000, 500_000, 0),
      y: clampFloat(r.y, -500_000, 500_000, 0),
      hp,
      maxHp,
    });
  }
  return out;
}

function sanitizeCoinPickups(raw: unknown): SavedCoinPickupState[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: SavedCoinPickupState[] = [];
  for (let i = 0; i < raw.length && out.length < 40; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    out.push({
      x: clampFloat(r.x, -500_000, 500_000, 0),
      y: clampFloat(r.y, -500_000, 500_000, 0),
      value: clampInt(r.value, 1, 100_000, 5),
    });
  }
  return out;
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
    weapon: clampInt(rawUpgrades.weapon, 1, MAX_TOTAL_UPGRADE_LEVEL, 1),
    health: clampInt(rawUpgrades.health, 1, MAX_TOTAL_UPGRADE_LEVEL, 1),
    speed: clampInt(rawUpgrades.speed, 1, MAX_TOTAL_UPGRADE_LEVEL, 1),
    shield: clampInt(rawUpgrades.shield, 1, MAX_TOTAL_UPGRADE_LEVEL, 1),
  };

  const maxLives = clampInt(r.maxLives, MAX_LIVES, 15, MAX_LIVES);
  const lives = clampInt(r.lives, 1, maxLives, MAX_LIVES);

  const bossState = sanitizeBossState(r.bossState);
  const barricades = sanitizeBarricades(r.barricades);
  const vehicles = sanitizeVehicles(r.vehicles);
  const zombies = sanitizeZombies(r.zombies);
  const coinPickups = sanitizeCoinPickups(r.coinPickups);
  const hasV2WorldState =
    bossState !== undefined ||
    barricades !== undefined ||
    vehicles !== undefined ||
    zombies !== undefined ||
    coinPickups !== undefined;

  const snapshot: SavedRunSnapshot = {
    version: hasV2WorldState || Number(r.version) === 2 ? 2 : 1,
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
    hp: clampInt(r.hp, 1, 500_000, 100),
    shield: clampInt(r.shield, 0, 500_000, 40),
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

  if (bossState !== undefined) snapshot.bossState = bossState;
  if (barricades !== undefined) snapshot.barricades = barricades;
  if (vehicles !== undefined) snapshot.vehicles = vehicles;
  if (zombies !== undefined) snapshot.zombies = zombies;
  if (coinPickups !== undefined) snapshot.coinPickups = coinPickups;

  return snapshot;
}

export function loadSavedRun(scope?: string): SavedRunSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = getScopedStorageItem(SAVED_RUN_STORAGE_KEY, scope);
    if (!raw) return null;
    return sanitizeSavedRunSnapshot(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveSavedRun(
  snapshot: SavedRunSnapshot,
  scope?: string
): { ok: boolean; error?: string } {
  if (typeof window === 'undefined') {
    return { ok: false, error: 'storage_unavailable' };
  }
  const clean = sanitizeSavedRunSnapshot(snapshot);
  if (!clean) {
    return { ok: false, error: 'invalid_snapshot' };
  }
  let serialized: string;
  try {
    serialized = JSON.stringify(clean);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'serialize_failed' };
  }
  return setScopedStorageItem(SAVED_RUN_STORAGE_KEY, serialized, scope);
}

export function clearSavedRun(scope?: string): void {
  if (typeof window === 'undefined') return;
  removeScopedStorageItem(SAVED_RUN_STORAGE_KEY, scope);
}
