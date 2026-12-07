import {
  applyLevelCrystalBoost,
  MAX_ACCOUNT_LEVEL,
  type AccountProgressionState,
} from './accountLevel';
import {
  createInitialOutfitLevels,
  createInitialWeaponLevels,
  MAX_OUTFIT_UPGRADE_LEVEL,
  MAX_WEAPON_UPGRADE_LEVEL,
  OUTFIT_MAP,
  OUTFITS_CATALOG,
  WEAPON_MAP,
  WEAPONS_CATALOG,
  type OutfitId,
  type OutfitLevelsMap,
  type WeaponId,
  type WeaponLevelsMap,
} from './arsenal';
import {
  ALL_GAME_MAP_IDS,
  GAME_MAP_BY_ID,
  isMapUnlocked,
  isValidGameMapId,
  type GameMapId,
} from './maps';
import {
  createInitialHunterUpgrades,
  HUNTER_STAT_KEYS,
  HUNTER_STAT_UPGRADE_BY_KEY,
  MAX_HUNTER_STAT_LEVEL,
  PLAYABLE_HUNTER_ORDER,
  type HunterStatKey,
  type HunterUpgradesMap,
} from './hunters';
import {
  createInitialVehicleUpgrades,
  MAX_VEHICLE_UPGRADE_LEVEL,
  VEHICLE_UPGRADE_BY_KEY,
  VEHICLE_UPGRADE_KEYS,
  type VehicleUpgradeKey,
  type VehicleUpgradeLevels,
} from './vehiclesAndCorpses';
import {
  getScopedStorageItem,
  setScopedStorageItem,
} from './accountStorage';
import type { HunterId } from './types';

export type MarketProductId = 'extra_life' | 'lv_crystal';

export interface MarketProductSpec {
  id: MarketProductId;
  nameTr: string;
  nameEn: string;
  shortDescTr: string;
  shortDescEn: string;
  detailTr: string;
  detailEn: string;
  priceTl: number;
  maxStock: number;
  category: 'survival' | 'progression';
}

export const LV_CRYSTAL_PRICE_TL = 150;

export const MARKET_PRODUCTS: readonly MarketProductSpec[] = [
  {
    id: 'lv_crystal',
    nameTr: '+LV Kristali (+1 Seviye)',
    nameEn: '+LV Crystal (+1 Level)',
    shortDescTr: 'Kalıcı Avcı Seviyeni puan harcamadan anında +1 artırır.',
    shortDescEn: 'Instantly raises your permanent Hunter Level by +1 without spending points.',
    detailTr:
      'Her +LV Kristali hesabına kalıcı +1 Seviye ekler (+12 Can, +8 Kalkan, +%4 Hasar, +%1.5 Hız, +15 Başlangıç Altını ve yeni kıyafet kilitleri).',
    detailEn:
      'Each +LV Crystal grants +1 permanent Level (+12 HP, +8 Shield, +4% Damage, +1.5% Speed, +15 Starting Gold, and higher outfit unlocks).',
    priceTl: LV_CRYSTAL_PRICE_TL,
    maxStock: MAX_ACCOUNT_LEVEL,
    category: 'progression',
  },
  {
    id: 'extra_life',
    nameTr: 'Ekstra Can Hakkı (+1 Can)',
    nameEn: 'Extra Life (+1 Heart)',
    shortDescTr: 'Oyun içinde fazladan 1 dirilme can hakkı ekler.',
    shortDescEn: 'Adds +1 extra revival heart to your combat run.',
    detailTr:
      'Satın aldığın ekstra can hakları hesabında birikir; yeni oyunda veya kaldığın yerden devam ettiğinde can haklarına doğrudan eklenir.',
    detailEn:
      'Purchased extra lives stay stocked on your profile and apply immediately to new or resumed runs.',
    priceTl: 50,
    maxStock: 10,
    category: 'survival',
  },
];

export const MARKET_PRODUCT_BY_ID: Record<MarketProductId, MarketProductSpec> = MARKET_PRODUCTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MarketProductId, MarketProductSpec>
);

export interface MarketProfileState {
  tlBalance: number; // Turkish Lira earned from continuous missions or bought with in-game coins
  coinVault: number; // Banked in-game coins saved across runs for Coin -> TL conversion
  ownedExtraLives: number; // Extra life stock (0..10)
  unlockedMapIds: GameMapId[]; // Always includes 'standard'
  selectedMapId: GameMapId; // Always one of unlockedMapIds
  weaponLevels: WeaponLevelsMap; // Permanent weapon levels purchased in Market
  outfitLevels: OutfitLevelsMap; // Permanent outfit levels purchased in Market
  hunterUpgrades: HunterUpgradesMap; // Per-character permanent TL stat upgrades (0..10)
  vehicleUpgrades: VehicleUpgradeLevels; // Fleet-wide in-game vehicle TL upgrades (0..10)
  walletRevision: number; // Monotonic mutation counter preventing spent currency resurrection
  totalTlSpent: number; // Cumulative TL spent across purchases
  totalCoinsSpent: number; // Cumulative coins spent on Coin -> TL conversions
}

export type CoinToTlPackageId = 'tl_pack_small' | 'tl_pack_medium' | 'tl_pack_large' | 'tl_pack_mega';

export interface CoinToTlPackageSpec {
  id: CoinToTlPackageId;
  coinCost: number;
  tlAmount: number;
  bonusPct: number;
  labelTr: string;
  labelEn: string;
}

export const COIN_TO_TL_BASE_RATE = 10; // 10 in-game Coins = 1 TL
export const COIN_TO_TL_MIN_CONVERT = 100; // Minimum 100 Coins (= 10 TL) for Convert All

export const COIN_TO_TL_PACKAGES: readonly CoinToTlPackageSpec[] = [
  {
    id: 'tl_pack_small',
    coinCost: 500,
    tlAmount: 50,
    bonusPct: 0,
    labelTr: 'Başlangıç TL Paketi',
    labelEn: 'Starter TL Pack',
  },
  {
    id: 'tl_pack_medium',
    coinCost: 2000,
    tlAmount: 220,
    bonusPct: 10,
    labelTr: 'Taktik TL Paketi',
    labelEn: 'Tactical TL Pack',
  },
  {
    id: 'tl_pack_large',
    coinCost: 5000,
    tlAmount: 600,
    bonusPct: 20,
    labelTr: 'Usta TL Paketi',
    labelEn: 'Veteran TL Pack',
  },
  {
    id: 'tl_pack_mega',
    coinCost: 15000,
    tlAmount: 2000,
    bonusPct: 33,
    labelTr: 'Efsane TL Kasası',
    labelEn: 'Legend TL Vault',
  },
];

export const COIN_TO_TL_PACKAGE_BY_ID: Record<CoinToTlPackageId, CoinToTlPackageSpec> =
  COIN_TO_TL_PACKAGES.reduce(
    (acc, pack) => {
      acc[pack.id] = pack;
      return acc;
    },
    {} as Record<CoinToTlPackageId, CoinToTlPackageSpec>
  );

export const MARKET_PROFILE_STORAGE_KEY = 'zomshot_market_profile_v1';

export function createInitialMarketProfile(): MarketProfileState {
  return {
    tlBalance: 0,
    coinVault: 0,
    ownedExtraLives: 0,
    unlockedMapIds: ['standard'],
    selectedMapId: 'standard',
    weaponLevels: createInitialWeaponLevels(),
    outfitLevels: createInitialOutfitLevels(),
    hunterUpgrades: createInitialHunterUpgrades(),
    vehicleUpgrades: createInitialVehicleUpgrades(),
    walletRevision: 0,
    totalTlSpent: 0,
    totalCoinsSpent: 0,
  };
}

function sanitizeWeaponLevelsMap(raw: unknown): WeaponLevelsMap {
  const base = createInitialWeaponLevels();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  for (const spec of WEAPONS_CATALOG) {
    const val = Number(r[spec.id]);
    const minLv = spec.unlockCost === 0 ? 1 : 0;
    if (Number.isFinite(val)) {
      base[spec.id] = Math.max(minLv, Math.min(MAX_WEAPON_UPGRADE_LEVEL, Math.floor(val)));
    }
  }
  return base;
}

function sanitizeOutfitLevelsMap(raw: unknown): OutfitLevelsMap {
  const base = createInitialOutfitLevels();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  for (const spec of OUTFITS_CATALOG) {
    const val = Number(r[spec.id]);
    if (Number.isFinite(val)) {
      base[spec.id] = Math.max(1, Math.min(MAX_OUTFIT_UPGRADE_LEVEL, Math.floor(val)));
    }
  }
  return base;
}

export function sanitizeHunterUpgradesMap(raw: unknown): HunterUpgradesMap {
  const base = createInitialHunterUpgrades();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  for (const hunterId of PLAYABLE_HUNTER_ORDER) {
    const entry = r[hunterId];
    if (!entry || typeof entry !== 'object') continue;
    const er = entry as Record<string, unknown>;
    for (const statKey of HUNTER_STAT_KEYS) {
      const val = Number(er[statKey]);
      if (Number.isFinite(val)) {
        base[hunterId][statKey] = Math.max(0, Math.min(MAX_HUNTER_STAT_LEVEL, Math.floor(val)));
      }
    }
  }
  return base;
}

export function sanitizeVehicleUpgradesMap(raw: unknown): VehicleUpgradeLevels {
  const base = createInitialVehicleUpgrades();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  for (const key of VEHICLE_UPGRADE_KEYS) {
    const val = Number(r[key]);
    if (Number.isFinite(val)) {
      base[key] = Math.max(0, Math.min(MAX_VEHICLE_UPGRADE_LEVEL, Math.floor(val)));
    }
  }
  return base;
}

export function sanitizeMarketProfile(raw: unknown): MarketProfileState {
  const base = createInitialMarketProfile();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;

  const tlRaw = Number(r.tlBalance);
  const tlBalance = Number.isFinite(tlRaw) ? Math.max(0, Math.min(10_000_000, Math.floor(tlRaw))) : 0;

  const coinVaultRaw = Number(r.coinVault ?? r.savedCoins ?? 0);
  const coinVault = Number.isFinite(coinVaultRaw)
    ? Math.max(0, Math.min(10_000_000, Math.floor(coinVaultRaw)))
    : 0;

  const livesRaw = Number(r.ownedExtraLives);
  const ownedExtraLives = Number.isFinite(livesRaw)
    ? Math.max(0, Math.min(MARKET_PRODUCT_BY_ID.extra_life.maxStock, Math.floor(livesRaw)))
    : 0;

  const unlockedSet = new Set<GameMapId>(['standard']);
  if (Array.isArray(r.unlockedMapIds)) {
    for (const item of r.unlockedMapIds) {
      if (isValidGameMapId(item)) {
        unlockedSet.add(item);
      }
    }
  }
  const unlockedMapIds = ALL_GAME_MAP_IDS.filter((id) => unlockedSet.has(id));

  const candidateSelected = isValidGameMapId(r.selectedMapId) ? r.selectedMapId : 'standard';
  const selectedMapId: GameMapId = unlockedSet.has(candidateSelected) ? candidateSelected : 'standard';

  const walletRevRaw = Number(r.walletRevision);
  const walletRevision = Number.isFinite(walletRevRaw)
    ? Math.max(0, Math.min(1_000_000_000, Math.floor(walletRevRaw)))
    : 0;
  const tlSpentRaw = Number(r.totalTlSpent);
  const totalTlSpent = Number.isFinite(tlSpentRaw)
    ? Math.max(0, Math.min(1_000_000_000, Math.floor(tlSpentRaw)))
    : 0;
  const coinsSpentRaw = Number(r.totalCoinsSpent);
  const totalCoinsSpent = Number.isFinite(coinsSpentRaw)
    ? Math.max(0, Math.min(1_000_000_000, Math.floor(coinsSpentRaw)))
    : 0;

  return {
    tlBalance,
    coinVault,
    ownedExtraLives,
    unlockedMapIds,
    selectedMapId,
    weaponLevels: sanitizeWeaponLevelsMap(r.weaponLevels),
    outfitLevels: sanitizeOutfitLevelsMap(r.outfitLevels),
    hunterUpgrades: sanitizeHunterUpgradesMap(r.hunterUpgrades),
    vehicleUpgrades: sanitizeVehicleUpgradesMap(r.vehicleUpgrades),
    walletRevision,
    totalTlSpent,
    totalCoinsSpent,
  };
}

export function loadMarketProfile(scope?: string): MarketProfileState {
  if (typeof window === 'undefined') return createInitialMarketProfile();
  try {
    const raw = getScopedStorageItem(MARKET_PROFILE_STORAGE_KEY, scope);
    if (!raw) return createInitialMarketProfile();
    return sanitizeMarketProfile(JSON.parse(raw));
  } catch {
    return createInitialMarketProfile();
  }
}

export function saveMarketProfile(profile: MarketProfileState, scope?: string): void {
  if (typeof window === 'undefined') return;
  setScopedStorageItem(MARKET_PROFILE_STORAGE_KEY, JSON.stringify(profile), scope);
}

export function formatTl(amount: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  return `${safe.toLocaleString('tr-TR')} ₺`;
}

export function creditTurkishLira(
  profile: MarketProfileState,
  amount: number
): MarketProfileState {
  const add = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  if (add <= 0) return profile;
  return {
    ...profile,
    tlBalance: Math.min(10_000_000, profile.tlBalance + add),
    walletRevision: profile.walletRevision + 1,
  };
}

export function creditCoinVault(
  profile: MarketProfileState,
  coins: number
): MarketProfileState {
  const add = Math.max(0, Math.floor(Number.isFinite(coins) ? coins : 0));
  if (add <= 0) return profile;
  return {
    ...profile,
    coinVault: Math.min(10_000_000, profile.coinVault + add),
    walletRevision: profile.walletRevision + 1,
  };
}

/**
 * Splits a coin expenditure cleanly across live run coins first, then the persistent Coin Vault.
 */
export function deductSpentCoinsFromSources(
  activeRunCoins: number,
  coinVault: number,
  coinsToSpend: number
): {
  ok: boolean;
  fromRun: number;
  fromVault: number;
  nextRunCoins: number;
  nextCoinVault: number;
} {
  const safeRun = Math.max(0, Math.floor(Number.isFinite(activeRunCoins) ? activeRunCoins : 0));
  const safeVault = Math.max(0, Math.floor(Number.isFinite(coinVault) ? coinVault : 0));
  const cost = Math.max(0, Math.floor(Number.isFinite(coinsToSpend) ? coinsToSpend : 0));
  if (cost <= 0 || safeRun + safeVault < cost) {
    return {
      ok: false,
      fromRun: 0,
      fromVault: 0,
      nextRunCoins: safeRun,
      nextCoinVault: safeVault,
    };
  }
  const fromRun = Math.min(safeRun, cost);
  const fromVault = cost - fromRun;
  return {
    ok: true,
    fromRun,
    fromVault,
    nextRunCoins: safeRun - fromRun,
    nextCoinVault: safeVault - fromVault,
  };
}

/**
 * Purchases a fixed TL pack in the Market using in-game Coins (live run coins + banked Coin Vault).
 */
export function purchaseTlWithCoins(
  profile: MarketProfileState,
  activeRunCoins: number,
  packageId: CoinToTlPackageId
): {
  ok: boolean;
  profile: MarketProfileState;
  coinsSpent: number;
  fromRunCoins: number;
  tlGained: number;
  reason?: 'insufficient_coins';
} {
  const pack = COIN_TO_TL_PACKAGE_BY_ID[packageId];
  if (!pack) {
    return { ok: false, profile, coinsSpent: 0, fromRunCoins: 0, tlGained: 0, reason: 'insufficient_coins' };
  }
  const split = deductSpentCoinsFromSources(activeRunCoins, profile.coinVault, pack.coinCost);
  if (!split.ok) {
    return { ok: false, profile, coinsSpent: 0, fromRunCoins: 0, tlGained: 0, reason: 'insufficient_coins' };
  }
  return {
    ok: true,
    coinsSpent: pack.coinCost,
    fromRunCoins: split.fromRun,
    tlGained: pack.tlAmount,
    profile: {
      ...profile,
      coinVault: split.nextCoinVault,
      tlBalance: Math.min(10_000_000, profile.tlBalance + pack.tlAmount),
      walletRevision: profile.walletRevision + 1,
      totalCoinsSpent: Math.min(1_000_000_000, profile.totalCoinsSpent + pack.coinCost),
    },
  };
}

/**
 * Converts all available in-game Coins (in clean 10 Coin = 1 TL increments, minimum 100 Coins)
 * into Market TL so the player can spend it on any Market item.
 */
export function convertAllCoinsToTl(
  profile: MarketProfileState,
  activeRunCoins: number
): {
  ok: boolean;
  profile: MarketProfileState;
  coinsSpent: number;
  fromRunCoins: number;
  tlGained: number;
  reason?: 'insufficient_coins';
} {
  const safeRun = Math.max(0, Math.floor(Number.isFinite(activeRunCoins) ? activeRunCoins : 0));
  const safeVault = Math.max(0, Math.floor(Number.isFinite(profile.coinVault) ? profile.coinVault : 0));
  const totalAvailable = safeRun + safeVault;
  if (totalAvailable < COIN_TO_TL_MIN_CONVERT) {
    return { ok: false, profile, coinsSpent: 0, fromRunCoins: 0, tlGained: 0, reason: 'insufficient_coins' };
  }
  const tlGained = Math.floor(totalAvailable / COIN_TO_TL_BASE_RATE);
  const coinsSpent = tlGained * COIN_TO_TL_BASE_RATE;
  const split = deductSpentCoinsFromSources(safeRun, safeVault, coinsSpent);
  if (!split.ok || tlGained <= 0) {
    return { ok: false, profile, coinsSpent: 0, fromRunCoins: 0, tlGained: 0, reason: 'insufficient_coins' };
  }
  return {
    ok: true,
    coinsSpent,
    fromRunCoins: split.fromRun,
    tlGained,
    profile: {
      ...profile,
      coinVault: split.nextCoinVault,
      tlBalance: Math.min(10_000_000, profile.tlBalance + tlGained),
      walletRevision: profile.walletRevision + 1,
      totalCoinsSpent: Math.min(1_000_000_000, profile.totalCoinsSpent + coinsSpent),
    },
  };
}

/**
 * TL price to unlock (Lv.0 -> Lv.1) or permanently upgrade (Lv.N -> Lv.N+1) an individual weapon in the Market.
 */
export function getMarketWeaponUpgradePriceTl(weaponId: WeaponId, currentLevel: number): number {
  const spec = WEAPON_MAP[weaponId];
  if (!spec) return 0;
  const lv = Math.max(0, Math.floor(currentLevel));
  if (lv >= MAX_WEAPON_UPGRADE_LEVEL) return 0;
  if (lv === 0) {
    // Unlocking a higher-tier weapon permanently in TL
    return Math.max(60, Math.round((spec.unlockCost * 0.45) / 5) * 5);
  }
  const base = 35 + spec.index * 15;
  const step = 20 + spec.index * 5;
  return Math.round((base + (lv - 1) * step) / 5) * 5;
}

/**
 * TL price to permanently upgrade (Lv.N -> Lv.N+1) an individual outfit in the Market.
 */
export function getMarketOutfitUpgradePriceTl(outfitId: OutfitId, currentLevel: number): number {
  const spec = OUTFIT_MAP[outfitId];
  if (!spec) return 0;
  const lv = Math.max(1, Math.floor(currentLevel));
  if (lv >= MAX_OUTFIT_UPGRADE_LEVEL) return 0;
  const base = 35 + spec.index * 14;
  const step = 18 + spec.index * 5;
  return Math.round((base + (lv - 1) * step) / 5) * 5;
}

export function purchaseMarketWeaponUpgrade(
  profile: MarketProfileState,
  weaponId: WeaponId
): {
  ok: boolean;
  profile: MarketProfileState;
  newLevel: number;
  priceTl: number;
  action: 'unlock' | 'upgrade' | 'none';
  reason?: 'insufficient_tl' | 'max_level';
} {
  const currentLv = Math.max(0, Math.floor(profile.weaponLevels[weaponId] ?? 0));
  if (currentLv >= MAX_WEAPON_UPGRADE_LEVEL) {
    return {
      ok: false,
      profile,
      newLevel: currentLv,
      priceTl: 0,
      action: 'none',
      reason: 'max_level',
    };
  }
  const priceTl = getMarketWeaponUpgradePriceTl(weaponId, currentLv);
  if (priceTl <= 0 || profile.tlBalance < priceTl) {
    return {
      ok: false,
      profile,
      newLevel: currentLv,
      priceTl,
      action: 'none',
      reason: 'insufficient_tl',
    };
  }
  const nextLv = Math.min(MAX_WEAPON_UPGRADE_LEVEL, currentLv + 1);
  return {
    ok: true,
    priceTl,
    newLevel: nextLv,
    action: currentLv === 0 ? 'unlock' : 'upgrade',
    profile: {
      ...profile,
      tlBalance: profile.tlBalance - priceTl,
      walletRevision: profile.walletRevision + 1,
      totalTlSpent: Math.min(1_000_000_000, profile.totalTlSpent + priceTl),
      weaponLevels: {
        ...profile.weaponLevels,
        [weaponId]: nextLv,
      },
    },
  };
}

export function purchaseMarketOutfitUpgrade(
  profile: MarketProfileState,
  outfitId: OutfitId
): {
  ok: boolean;
  profile: MarketProfileState;
  newLevel: number;
  priceTl: number;
  reason?: 'insufficient_tl' | 'max_level';
} {
  const currentLv = Math.max(1, Math.floor(profile.outfitLevels[outfitId] ?? 1));
  if (currentLv >= MAX_OUTFIT_UPGRADE_LEVEL) {
    return {
      ok: false,
      profile,
      newLevel: currentLv,
      priceTl: 0,
      reason: 'max_level',
    };
  }
  const priceTl = getMarketOutfitUpgradePriceTl(outfitId, currentLv);
  if (priceTl <= 0 || profile.tlBalance < priceTl) {
    return {
      ok: false,
      profile,
      newLevel: currentLv,
      priceTl,
      reason: 'insufficient_tl',
    };
  }
  const nextLv = Math.min(MAX_OUTFIT_UPGRADE_LEVEL, currentLv + 1);
  return {
    ok: true,
    priceTl,
    newLevel: nextLv,
    profile: {
      ...profile,
      tlBalance: profile.tlBalance - priceTl,
      walletRevision: profile.walletRevision + 1,
      totalTlSpent: Math.min(1_000_000_000, profile.totalTlSpent + priceTl),
      outfitLevels: {
        ...profile.outfitLevels,
        [outfitId]: nextLv,
      },
    },
  };
}

export function purchaseLevelCrystal(
  profile: MarketProfileState,
  progression: AccountProgressionState
): {
  ok: boolean;
  profile: MarketProfileState;
  progression: AccountProgressionState;
  priceTl: number;
  reason?: 'insufficient_tl' | 'max_level';
} {
  const priceTl = MARKET_PRODUCT_BY_ID.lv_crystal.priceTl;
  if (progression.accountLevel >= MAX_ACCOUNT_LEVEL) {
    return { ok: false, profile, progression, priceTl, reason: 'max_level' };
  }
  if (profile.tlBalance < priceTl) {
    return { ok: false, profile, progression, priceTl, reason: 'insufficient_tl' };
  }
  const boosted = applyLevelCrystalBoost(progression);
  if (!boosted.ok) {
    return { ok: false, profile, progression, priceTl, reason: 'max_level' };
  }
  return {
    ok: true,
    priceTl,
    profile: {
      ...profile,
      tlBalance: profile.tlBalance - priceTl,
      walletRevision: profile.walletRevision + 1,
      totalTlSpent: Math.min(1_000_000_000, profile.totalTlSpent + priceTl),
    },
    progression: boosted.state,
  };
}

export function purchaseMarketProduct(
  profile: MarketProfileState,
  productId: MarketProductId
): { ok: boolean; profile: MarketProfileState; reason?: 'insufficient_tl' | 'max_stock' } {
  const spec = MARKET_PRODUCT_BY_ID[productId];
  if (!spec) return { ok: false, profile };

  if (productId === 'extra_life') {
    if (profile.ownedExtraLives >= spec.maxStock) {
      return { ok: false, profile, reason: 'max_stock' };
    }
    if (profile.tlBalance < spec.priceTl) {
      return { ok: false, profile, reason: 'insufficient_tl' };
    }
    return {
      ok: true,
      profile: {
        ...profile,
        tlBalance: profile.tlBalance - spec.priceTl,
        ownedExtraLives: profile.ownedExtraLives + 1,
        walletRevision: profile.walletRevision + 1,
        totalTlSpent: Math.min(1_000_000_000, profile.totalTlSpent + spec.priceTl),
      },
    };
  }

  return { ok: false, profile };
}

export function consumeOwnedExtraLife(profile: MarketProfileState): MarketProfileState {
  if (profile.ownedExtraLives <= 0) return profile;
  return {
    ...profile,
    ownedExtraLives: profile.ownedExtraLives - 1,
    walletRevision: profile.walletRevision + 1,
  };
}

export function purchaseMapLicense(
  profile: MarketProfileState,
  mapId: GameMapId
): {
  ok: boolean;
  profile: MarketProfileState;
  reason?: 'already_unlocked' | 'insufficient_tl';
} {
  const mapSpec = GAME_MAP_BY_ID[mapId];
  if (!mapSpec) return { ok: false, profile };
  if (isMapUnlocked(mapId, profile.unlockedMapIds)) {
    return { ok: false, profile, reason: 'already_unlocked' };
  }
  if (profile.tlBalance < mapSpec.priceTl) {
    return { ok: false, profile, reason: 'insufficient_tl' };
  }

  const nextUnlocked = ALL_GAME_MAP_IDS.filter(
    (id) => id === mapId || profile.unlockedMapIds.includes(id)
  );
  return {
    ok: true,
    profile: {
      ...profile,
      tlBalance: profile.tlBalance - mapSpec.priceTl,
      unlockedMapIds: nextUnlocked,
      walletRevision: profile.walletRevision + 1,
      totalTlSpent: Math.min(1_000_000_000, profile.totalTlSpent + mapSpec.priceTl),
    },
  };
}

export function selectUnlockedMap(
  profile: MarketProfileState,
  mapId: GameMapId
): { ok: boolean; profile: MarketProfileState; reason?: 'locked' } {
  if (!isMapUnlocked(mapId, profile.unlockedMapIds)) {
    return { ok: false, profile, reason: 'locked' };
  }
  if (profile.selectedMapId === mapId) {
    return { ok: true, profile };
  }
  return {
    ok: true,
    profile: {
      ...profile,
      selectedMapId: mapId,
    },
  };
}

export function getHunterStatUpgradePriceTl(
  statKey: HunterStatKey,
  currentLevel: number
): number {
  const spec = HUNTER_STAT_UPGRADE_BY_KEY[statKey];
  if (!spec) return 0;
  const lv = Math.max(0, Math.floor(currentLevel));
  if (lv >= MAX_HUNTER_STAT_LEVEL) return 0;
  return spec.basePriceTl + lv * spec.priceStepTl;
}

export function purchaseHunterStatUpgrade(
  profile: MarketProfileState,
  hunterId: HunterId,
  statKey: HunterStatKey
): {
  ok: boolean;
  profile: MarketProfileState;
  newLevel: number;
  priceTl: number;
  reason?: 'insufficient_tl' | 'max_level';
} {
  const hunterLevels = profile.hunterUpgrades?.[hunterId] ?? createInitialHunterUpgrades()[hunterId];
  const currentLv = Math.max(0, Math.floor(hunterLevels?.[statKey] ?? 0));
  if (currentLv >= MAX_HUNTER_STAT_LEVEL) {
    return {
      ok: false,
      profile,
      newLevel: currentLv,
      priceTl: 0,
      reason: 'max_level',
    };
  }
  const priceTl = getHunterStatUpgradePriceTl(statKey, currentLv);
  if (priceTl <= 0 || profile.tlBalance < priceTl) {
    return {
      ok: false,
      profile,
      newLevel: currentLv,
      priceTl,
      reason: 'insufficient_tl',
    };
  }
  const nextLv = Math.min(MAX_HUNTER_STAT_LEVEL, currentLv + 1);
  return {
    ok: true,
    priceTl,
    newLevel: nextLv,
    profile: {
      ...profile,
      tlBalance: profile.tlBalance - priceTl,
      walletRevision: profile.walletRevision + 1,
      totalTlSpent: Math.min(1_000_000_000, profile.totalTlSpent + priceTl),
      hunterUpgrades: {
        ...profile.hunterUpgrades,
        [hunterId]: {
          ...hunterLevels,
          [statKey]: nextLv,
        },
      },
    },
  };
}

export function getVehicleUpgradePriceTl(
  upgradeKey: VehicleUpgradeKey,
  currentLevel: number
): number {
  const spec = VEHICLE_UPGRADE_BY_KEY[upgradeKey];
  if (!spec) return 0;
  const lv = Math.max(0, Math.floor(currentLevel));
  if (lv >= MAX_VEHICLE_UPGRADE_LEVEL) return 0;
  return spec.basePriceTl + lv * spec.priceStepTl;
}

export function purchaseVehicleUpgrade(
  profile: MarketProfileState,
  upgradeKey: VehicleUpgradeKey
): {
  ok: boolean;
  profile: MarketProfileState;
  newLevel: number;
  priceTl: number;
  reason?: 'insufficient_tl' | 'max_level';
} {
  const currentLv = Math.max(0, Math.floor(profile.vehicleUpgrades?.[upgradeKey] ?? 0));
  if (currentLv >= MAX_VEHICLE_UPGRADE_LEVEL) {
    return {
      ok: false,
      profile,
      newLevel: currentLv,
      priceTl: 0,
      reason: 'max_level',
    };
  }
  const priceTl = getVehicleUpgradePriceTl(upgradeKey, currentLv);
  if (priceTl <= 0 || profile.tlBalance < priceTl) {
    return {
      ok: false,
      profile,
      newLevel: currentLv,
      priceTl,
      reason: 'insufficient_tl',
    };
  }
  const nextLv = Math.min(MAX_VEHICLE_UPGRADE_LEVEL, currentLv + 1);
  return {
    ok: true,
    priceTl,
    newLevel: nextLv,
    profile: {
      ...profile,
      tlBalance: profile.tlBalance - priceTl,
      walletRevision: profile.walletRevision + 1,
      totalTlSpent: Math.min(1_000_000_000, profile.totalTlSpent + priceTl),
      vehicleUpgrades: {
        ...profile.vehicleUpgrades,
        [upgradeKey]: nextLv,
      },
    },
  };
}

/**
 * Merges local and cloud market profiles for the SAME user scope:
 * - Monotonic unlocks & permanent upgrades use Math.max / union.
 * - Spendable balances (tlBalance, coinVault, ownedExtraLives) follow the higher
 *   `walletRevision` (or higher cumulative spend when revisions tie) so spent currency
 *   or consumed extra lives are never resurrected by stale cloud/local snapshots.
 */
export function mergeMarketProfiles(
  localProfile: MarketProfileState,
  cloudProfile: MarketProfileState
): MarketProfileState {
  const unlockedSet = new Set<GameMapId>([
    'standard',
    ...localProfile.unlockedMapIds,
    ...cloudProfile.unlockedMapIds,
  ]);
  const unlockedMapIds = ALL_GAME_MAP_IDS.filter((id) => unlockedSet.has(id));
  const selectedMapId = unlockedSet.has(cloudProfile.selectedMapId)
    ? cloudProfile.selectedMapId
    : unlockedSet.has(localProfile.selectedMapId)
      ? localProfile.selectedMapId
      : 'standard';

  const weaponLevels = createInitialWeaponLevels();
  for (const spec of WEAPONS_CATALOG) {
    weaponLevels[spec.id] = Math.max(
      localProfile.weaponLevels?.[spec.id] ?? weaponLevels[spec.id],
      cloudProfile.weaponLevels?.[spec.id] ?? weaponLevels[spec.id]
    );
  }
  const outfitLevels = createInitialOutfitLevels();
  for (const spec of OUTFITS_CATALOG) {
    outfitLevels[spec.id] = Math.max(
      localProfile.outfitLevels?.[spec.id] ?? 1,
      cloudProfile.outfitLevels?.[spec.id] ?? 1
    );
  }
  const hunterUpgrades = createInitialHunterUpgrades();
  for (const hunterId of PLAYABLE_HUNTER_ORDER) {
    for (const statKey of HUNTER_STAT_KEYS) {
      hunterUpgrades[hunterId][statKey] = Math.max(
        localProfile.hunterUpgrades?.[hunterId]?.[statKey] ?? 0,
        cloudProfile.hunterUpgrades?.[hunterId]?.[statKey] ?? 0
      );
    }
  }
  const vehicleUpgrades = createInitialVehicleUpgrades();
  for (const key of VEHICLE_UPGRADE_KEYS) {
    vehicleUpgrades[key] = Math.max(
      localProfile.vehicleUpgrades?.[key] ?? 0,
      cloudProfile.vehicleUpgrades?.[key] ?? 0
    );
  }

  const localRev = localProfile.walletRevision ?? 0;
  const cloudRev = cloudProfile.walletRevision ?? 0;
  const localSpent = (localProfile.totalTlSpent ?? 0) + (localProfile.totalCoinsSpent ?? 0);
  const cloudSpent = (cloudProfile.totalTlSpent ?? 0) + (cloudProfile.totalCoinsSpent ?? 0);

  let authoritativeWallet: MarketProfileState | null = null;
  if (localRev !== cloudRev) {
    authoritativeWallet = localRev > cloudRev ? localProfile : cloudProfile;
  } else if (localSpent !== cloudSpent) {
    authoritativeWallet = localSpent > cloudSpent ? localProfile : cloudProfile;
  }

  return {
    tlBalance: authoritativeWallet
      ? authoritativeWallet.tlBalance
      : Math.max(localProfile.tlBalance, cloudProfile.tlBalance),
    coinVault: authoritativeWallet
      ? authoritativeWallet.coinVault
      : Math.max(localProfile.coinVault, cloudProfile.coinVault),
    ownedExtraLives: authoritativeWallet
      ? authoritativeWallet.ownedExtraLives
      : Math.max(localProfile.ownedExtraLives, cloudProfile.ownedExtraLives),
    unlockedMapIds,
    selectedMapId,
    weaponLevels,
    outfitLevels,
    hunterUpgrades,
    vehicleUpgrades,
    walletRevision: Math.max(localRev, cloudRev),
    totalTlSpent: Math.max(localProfile.totalTlSpent ?? 0, cloudProfile.totalTlSpent ?? 0),
    totalCoinsSpent: Math.max(localProfile.totalCoinsSpent ?? 0, cloudProfile.totalCoinsSpent ?? 0),
  };
}
