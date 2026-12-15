import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';

export type HideoutFacilityId = 'armory' | 'medbay' | 'radar' | 'generator_room';

export interface HideoutFacilitySpec {
  id: HideoutFacilityId;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  baseCostCoins: number;
  costStepCoins: number;
  maxLevel: number;
  accentHex: string;
}

export const MAX_HIDEOUT_LEVEL = 5;

export const HIDEOUT_FACILITIES: readonly HideoutFacilitySpec[] = [
  {
    id: 'armory',
    nameTr: 'Cephane Atölyesi',
    nameEn: 'Armory Workshop',
    descTr: 'Her seviyede +%6 taban silah hasarı ve tura +1 ekstra malzeme ile başlama.',
    descEn: '+6% base weapon damage and +1 starting material per level.',
    baseCostCoins: 180,
    costStepCoins: 160,
    maxLevel: MAX_HIDEOUT_LEVEL,
    accentHex: '#FFC461',
  },
  {
    id: 'medbay',
    nameTr: 'Sağlık Reviri',
    nameEn: 'Medical Bay',
    descTr: 'Her seviyede +18 Maks. Can ve saniyede +0.6 pasif can yenilenmesi.',
    descEn: '+18 Max HP and +0.6 HP/sec passive regeneration per level.',
    baseCostCoins: 170,
    costStepCoins: 150,
    maxLevel: MAX_HIDEOUT_LEVEL,
    accentHex: '#FF7465',
  },
  {
    id: 'radar',
    nameTr: 'Radar Kulesi',
    nameEn: 'Radar Tower',
    descTr: 'Her seviyede +%12 altın/ganimet çekimi ve +%8 puan çarpanı.',
    descEn: '+12% loot magnet pull and +8% score multiplier per level.',
    baseCostCoins: 160,
    costStepCoins: 140,
    maxLevel: MAX_HIDEOUT_LEVEL,
    accentHex: '#66D9C3',
  },
  {
    id: 'generator_room',
    nameTr: 'Jeneratör Odası',
    nameEn: 'Generator Room',
    descTr: 'Pasif altın üretir ve her seviyede beceri/kaçınma beklemesini %5 azaltır.',
    descEn: 'Generates passive coins over time and cuts dash/skill cooldown by 5%/lv.',
    baseCostCoins: 200,
    costStepCoins: 180,
    maxLevel: MAX_HIDEOUT_LEVEL,
    accentHex: '#7BE8FF',
  },
];

export interface HideoutState {
  levels: Record<HideoutFacilityId, number>;
  lastClaimAtMs: number;
  totalPassiveCoinsClaimed: number;
}

export interface HideoutBonuses {
  damageMult: number;
  bonusStartMaterials: number;
  bonusMaxHp: number;
  passiveHpRegenPerSec: number;
  magnetMult: number;
  scoreMult: number;
  cooldownMult: number;
  passiveCoinsPerMinute: number;
}

const STORAGE_KEY = 'zomshot_hideout_v1';

export function createInitialHideoutState(nowMs = Date.now()): HideoutState {
  return {
    levels: {
      armory: 0,
      medbay: 0,
      radar: 0,
      generator_room: 0,
    },
    lastClaimAtMs: nowMs,
    totalPassiveCoinsClaimed: 0,
  };
}

export function sanitizeHideoutState(
  raw: Partial<HideoutState> | null | undefined,
  nowMs = Date.now()
): HideoutState {
  const base = createInitialHideoutState(nowMs);
  if (!raw || typeof raw !== 'object') return base;
  const clampLv = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(0, Math.min(MAX_HIDEOUT_LEVEL, Math.floor(v)))
      : 0;
  const lv = raw.levels ?? ({} as Partial<Record<HideoutFacilityId, number>>);
  return {
    levels: {
      armory: clampLv(lv.armory),
      medbay: clampLv(lv.medbay),
      radar: clampLv(lv.radar),
      generator_room: clampLv(lv.generator_room),
    },
    lastClaimAtMs:
      typeof raw.lastClaimAtMs === 'number' && Number.isFinite(raw.lastClaimAtMs) && raw.lastClaimAtMs > 0
        ? Math.min(nowMs, raw.lastClaimAtMs)
        : nowMs,
    totalPassiveCoinsClaimed:
      typeof raw.totalPassiveCoinsClaimed === 'number' && Number.isFinite(raw.totalPassiveCoinsClaimed)
        ? Math.max(0, Math.floor(raw.totalPassiveCoinsClaimed))
        : 0,
  };
}

export function loadHideoutState(scope?: string): HideoutState {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY, scope);
    if (!raw) return createInitialHideoutState();
    return sanitizeHideoutState(JSON.parse(raw) as Partial<HideoutState>);
  } catch {
    return createInitialHideoutState();
  }
}

export function saveHideoutState(state: HideoutState, scope?: string): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(sanitizeHideoutState(state)), scope);
  } catch {
    // ignore storage errors
  }
}

export function getHideoutUpgradeCost(facilityId: HideoutFacilityId, currentLevel: number): number {
  const spec = HIDEOUT_FACILITIES.find((f) => f.id === facilityId);
  if (!spec) return 0;
  const lv = Math.max(0, Math.floor(currentLevel));
  if (lv >= spec.maxLevel) return 0;
  return spec.baseCostCoins + lv * spec.costStepCoins;
}

export function computeHideoutBonuses(state: HideoutState): HideoutBonuses {
  const { armory, medbay, radar, generator_room } = state.levels;
  return {
    damageMult: Number((1 + armory * 0.06).toFixed(3)),
    bonusStartMaterials: armory,
    bonusMaxHp: medbay * 18,
    passiveHpRegenPerSec: Number((medbay * 0.6).toFixed(2)),
    magnetMult: Number((1 + radar * 0.12).toFixed(3)),
    scoreMult: Number((1 + radar * 0.08).toFixed(3)),
    cooldownMult: Number(Math.max(0.7, 1 - generator_room * 0.05).toFixed(3)),
    passiveCoinsPerMinute: 12 + generator_room * 18 + armory * 4 + radar * 4,
  };
}

export function computePendingHideoutCoins(state: HideoutState, nowMs = Date.now()): number {
  const bonuses = computeHideoutBonuses(state);
  const elapsedMin = Math.max(0, (nowMs - state.lastClaimAtMs) / 60_000);
  // Cap accumulation at 8 hours so passive rewards stay balanced
  const cappedMin = Math.min(480, elapsedMin);
  const maxBank = 600 + state.levels.generator_room * 450;
  return Math.min(maxBank, Math.floor(cappedMin * bonuses.passiveCoinsPerMinute));
}

export function claimHideoutPassiveCoins(
  state: HideoutState,
  nowMs = Date.now()
): { coinsClaimed: number; next: HideoutState } {
  const pending = computePendingHideoutCoins(state, nowMs);
  if (pending <= 0) {
    return { coinsClaimed: 0, next: state };
  }
  return {
    coinsClaimed: pending,
    next: {
      ...state,
      lastClaimAtMs: nowMs,
      totalPassiveCoinsClaimed: state.totalPassiveCoinsClaimed + pending,
    },
  };
}

export function upgradeHideoutFacility(
  state: HideoutState,
  facilityId: HideoutFacilityId,
  availableCoins: number
): { ok: boolean; cost: number; next: HideoutState } {
  const curLv = state.levels[facilityId] ?? 0;
  if (curLv >= MAX_HIDEOUT_LEVEL) return { ok: false, cost: 0, next: state };
  const cost = getHideoutUpgradeCost(facilityId, curLv);
  if (availableCoins < cost) return { ok: false, cost, next: state };
  return {
    ok: true,
    cost,
    next: {
      ...state,
      levels: {
        ...state.levels,
        [facilityId]: curLv + 1,
      },
    },
  };
}
