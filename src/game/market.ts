import {
  ALL_GAME_MAP_IDS,
  GAME_MAP_BY_ID,
  isMapUnlocked,
  isValidGameMapId,
  type GameMapId,
} from './maps';

export type MarketProductId = 'extra_life';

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
  category: 'survival';
}

export const MARKET_PRODUCTS: readonly MarketProductSpec[] = [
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
  tlBalance: number; // Turkish Lira earned from continuous missions
  ownedExtraLives: number; // Extra life stock (0..10)
  unlockedMapIds: GameMapId[]; // Always includes 'standard'
  selectedMapId: GameMapId; // Always one of unlockedMapIds
}

export const MARKET_PROFILE_STORAGE_KEY = 'zomshot_market_profile_v1';

export function createInitialMarketProfile(): MarketProfileState {
  return {
    tlBalance: 0,
    ownedExtraLives: 0,
    unlockedMapIds: ['standard'],
    selectedMapId: 'standard',
  };
}

export function sanitizeMarketProfile(raw: unknown): MarketProfileState {
  const base = createInitialMarketProfile();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;

  const tlRaw = Number(r.tlBalance);
  const tlBalance = Number.isFinite(tlRaw) ? Math.max(0, Math.min(10_000_000, Math.floor(tlRaw))) : 0;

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

  return {
    tlBalance,
    ownedExtraLives,
    unlockedMapIds,
    selectedMapId,
  };
}

export function loadMarketProfile(): MarketProfileState {
  if (typeof window === 'undefined') return createInitialMarketProfile();
  try {
    const raw = window.localStorage.getItem(MARKET_PROFILE_STORAGE_KEY);
    if (!raw) return createInitialMarketProfile();
    return sanitizeMarketProfile(JSON.parse(raw));
  } catch {
    return createInitialMarketProfile();
  }
}

export function saveMarketProfile(profile: MarketProfileState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MARKET_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage write errors in restricted environments
  }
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

  return {
    tlBalance: Math.max(localProfile.tlBalance, cloudProfile.tlBalance),
    ownedExtraLives: Math.max(localProfile.ownedExtraLives, cloudProfile.ownedExtraLives),
    unlockedMapIds,
    selectedMapId,
  };
}
