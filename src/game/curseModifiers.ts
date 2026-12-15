import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';

export type CurseModifierId =
  | 'no_shield'
  | 'fast_zombies'
  | 'single_weapon'
  | 'mega_swarm'
  | 'glass_cannon'
  | 'perpetual_night';

export interface CurseModifierSpec {
  id: CurseModifierId;
  nameTr: string;
  nameEn: string;
  effectTr: string;
  effectEn: string;
  scoreBonusPct: number;
  tlBonusPct: number;
  bonusBossCore: number;
  accentHex: string;
}

export const CURSE_MODIFIERS: readonly CurseModifierSpec[] = [
  {
    id: 'no_shield',
    nameTr: 'Kalkansız Gece',
    nameEn: 'No-Shield Night',
    effectTr: 'Maks. Kalkan 0 olur; sadece can ve kaçınma hamlesine güven.',
    effectEn: 'Max Shield drops to 0; rely purely on HP and dodge rolls.',
    scoreBonusPct: 35,
    tlBonusPct: 25,
    bonusBossCore: 0,
    accentHex: '#FF7465',
  },
  {
    id: 'fast_zombies',
    nameTr: 'Kuduz Sürat',
    nameEn: 'Feral Velocity',
    effectTr: 'Tüm zombiler +%45 daha hızlı koşar.',
    effectEn: 'All zombies sprint +45% faster.',
    scoreBonusPct: 30,
    tlBonusPct: 20,
    bonusBossCore: 0,
    accentHex: '#FFC461',
  },
  {
    id: 'single_weapon',
    nameTr: 'Tek Silah Yemini',
    nameEn: 'Single-Weapon Oath',
    effectTr: 'Tur boyunca silah değiştirme ve çift el kilitlidir.',
    effectEn: 'Weapon switching and dual wielding are locked for the run.',
    scoreBonusPct: 25,
    tlBonusPct: 20,
    bonusBossCore: 0,
    accentHex: '#66D9C3',
  },
  {
    id: 'mega_swarm',
    nameTr: 'Dev Sürüler',
    nameEn: 'Mega Swarm',
    effectTr: 'Dalgalarda +%50 daha fazla zombi doğar.',
    effectEn: '+50% more zombies spawn across every wave.',
    scoreBonusPct: 40,
    tlBonusPct: 30,
    bonusBossCore: 1,
    accentHex: '#FF7465',
  },
  {
    id: 'glass_cannon',
    nameTr: 'Cam Top',
    nameEn: 'Glass Cannon',
    effectTr: 'Maks. Can -%40, ancak tüm silah hasarı +%35 artar.',
    effectEn: 'Max HP -40%, but all weapon damage rises by +35%.',
    scoreBonusPct: 30,
    tlBonusPct: 25,
    bonusBossCore: 1,
    accentHex: '#FFC461',
  },
  {
    id: 'perpetual_night',
    nameTr: 'Karanlık Kuşatma',
    nameEn: 'Perpetual Blackout',
    effectTr: 'Harita sürekli fırtına ve dar görüş alanında kalır.',
    effectEn: 'Permanent storm blackout with narrow sightlines.',
    scoreBonusPct: 35,
    tlBonusPct: 25,
    bonusBossCore: 0,
    accentHex: '#7BE8FF',
  },
];

export interface CurseEffectSummary {
  activeIds: CurseModifierId[];
  scoreMult: number;
  tlMult: number;
  bonusBossCores: number;
  noShield: boolean;
  zombieSpeedMult: number;
  zombieCountMult: number;
  singleWeaponLocked: boolean;
  playerMaxHpMult: number;
  playerDamageMult: number;
  forceBlackout: boolean;
}

const STORAGE_KEY = 'zomshot_curse_modifiers_v1';
const VALID_CURSE_IDS = new Set<string>(CURSE_MODIFIERS.map((c) => c.id));

export function sanitizeCurseIds(raw: unknown): CurseModifierId[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(raw.filter((id): id is CurseModifierId => typeof id === 'string' && VALID_CURSE_IDS.has(id)))
  );
}

export function loadActiveCurses(scope?: string): CurseModifierId[] {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY, scope);
    if (!raw) return [];
    return sanitizeCurseIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveActiveCurses(ids: CurseModifierId[], scope?: string): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(sanitizeCurseIds(ids)), scope);
  } catch {
    // ignore storage quota errors
  }
}

export function toggleCurseModifier(
  active: CurseModifierId[],
  id: CurseModifierId
): CurseModifierId[] {
  if (active.includes(id)) {
    return active.filter((c) => c !== id);
  }
  return [...active, id];
}

export function computeCurseEffects(activeIds: CurseModifierId[]): CurseEffectSummary {
  const clean = sanitizeCurseIds(activeIds);
  let scorePct = 0;
  let tlPct = 0;
  let bonusBossCores = 0;

  for (const id of clean) {
    const spec = CURSE_MODIFIERS.find((c) => c.id === id);
    if (!spec) continue;
    scorePct += spec.scoreBonusPct;
    tlPct += spec.tlBonusPct;
    bonusBossCores += spec.bonusBossCore;
  }

  const has = (id: CurseModifierId) => clean.includes(id);

  return {
    activeIds: clean,
    scoreMult: Number((1 + scorePct / 100).toFixed(2)),
    tlMult: Number((1 + tlPct / 100).toFixed(2)),
    bonusBossCores,
    noShield: has('no_shield'),
    zombieSpeedMult: has('fast_zombies') ? 1.45 : 1,
    zombieCountMult: has('mega_swarm') ? 1.5 : 1,
    singleWeaponLocked: has('single_weapon'),
    playerMaxHpMult: has('glass_cannon') ? 0.6 : 1,
    playerDamageMult: has('glass_cannon') ? 1.35 : 1,
    forceBlackout: has('perpetual_night'),
  };
}
