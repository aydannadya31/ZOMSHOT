import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';
import type { GameMapId } from './maps';
import type { WeaponElementId } from './weaponMods';

export type BestiaryEntryId =
  | 'walker'
  | 'runner'
  | 'brute'
  | 'spitter'
  | `boss_${GameMapId}`;

export type BestiaryCategory = 'zombie' | 'boss';

export interface BestiaryEntrySpec {
  id: BestiaryEntryId;
  category: BestiaryCategory;
  nameTr: string;
  nameEn: string;
  loreTr: string;
  loreEn: string;
  weaknessElement: Exclude<WeaponElementId, 'standard'>;
  masteryThresholds: readonly [number, number, number];
}

export const BESTIARY_WEAKNESS_BONUS = 0.3; // +30% damage when weapon element matches weakness
export const BESTIARY_MASTERY_BONUSES: readonly [number, number, number, number] = [0, 0.05, 0.1, 0.15];

const ZOMBIE_THRESHOLDS: readonly [number, number, number] = [10, 40, 120];
const BOSS_THRESHOLDS: readonly [number, number, number] = [1, 3, 7];

export const BESTIARY_ENTRIES: readonly BestiaryEntrySpec[] = [
  {
    id: 'walker',
    category: 'zombie',
    nameTr: 'Yürüyen Enfekte',
    nameEn: 'Shambling Walker',
    loreTr: 'Şehir devriyelerinin ilk dalgası. Yavaş ama kalabalık gruplar halinde kuşatır.',
    loreEn: 'First wave of urban patrols. Slow alone, deadly in packs.',
    weaknessElement: 'fire',
    masteryThresholds: ZOMBIE_THRESHOLDS,
  },
  {
    id: 'runner',
    category: 'zombie',
    nameTr: 'Kuduz Koşucu',
    nameEn: 'Feral Runner',
    loreTr: 'Yüksek adrenalin mutasyonuyla ani sprint atar; buz cephanesi hızını kırar.',
    loreEn: 'Adrenal-mutated sprinter; cryo rounds shatter its momentum.',
    weaknessElement: 'ice',
    masteryThresholds: ZOMBIE_THRESHOLDS,
  },
  {
    id: 'brute',
    category: 'zombie',
    nameTr: 'Zırhlı Dev (Brute)',
    nameEn: 'Armored Brute',
    loreTr: 'Kalın kemik plakaları mermileri emer; yüksek voltajlı şok devresini çökertir.',
    loreEn: 'Dense bone plating absorbs gunfire; high-voltage arcs overload it.',
    weaknessElement: 'electric',
    masteryThresholds: ZOMBIE_THRESHOLDS,
  },
  {
    id: 'spitter',
    category: 'zombie',
    nameTr: 'Asit Tükürücü',
    nameEn: 'Acid Spitter',
    loreTr: 'Uzaktan korozif toksin fırlatır; yanıcı mühimmat asit keselerini patlatır.',
    loreEn: 'Launches corrosive venom from afar; incendiary ammo ignites its sacs.',
    weaknessElement: 'fire',
    masteryThresholds: ZOMBIE_THRESHOLDS,
  },
  {
    id: 'boss_standard',
    category: 'boss',
    nameTr: 'Gece Kuşatması Lideri',
    nameEn: 'Night Siege Alpha',
    loreTr: 'Karantina caddelerinin ilk alfa patronu. İkinci fazda sürüyü öfkelendirir.',
    loreEn: 'First alpha boss of the quarantine avenue. Enrages swarms in Phase 2.',
    weaknessElement: 'fire',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_industrial_foundry',
    category: 'boss',
    nameTr: 'Dökümhane Dev Golemi',
    nameEn: 'Foundry Slag Golem',
    loreTr: 'Erimiş cüruf zırhıyla kaplı ağır patron; buz cephanesi zırhını çatlatır.',
    loreEn: 'Armored in molten slag; cryo rounds fracture its crust.',
    weaknessElement: 'ice',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_toxic_harbor',
    category: 'boss',
    nameTr: 'Zehirli Liman Leviathanı',
    nameEn: 'Toxic Harbor Leviathan',
    loreTr: 'Kimyasal sızıntılardan beslenen mutasyon devi. Elektrik yükü dokusunu yakar.',
    loreEn: 'Mutated giant fed by chemical runoff. Electric arcs sear its tissue.',
    weaknessElement: 'electric',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_frozen_outpost',
    category: 'boss',
    nameTr: 'Buzul Karakolu Yırtıcısı',
    nameEn: 'Permafrost Stalker',
    loreTr: 'Kutup fırtınasında evrimleşmiş buz zırhlı patron; ateş en büyük zayıflığıdır.',
    loreEn: 'Arctic apex boss clad in frost armor; deeply vulnerable to fire.',
    weaknessElement: 'fire',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_crimson_desert',
    category: 'boss',
    nameTr: 'Kızıl Çöl Akrebi',
    nameEn: 'Crimson Dune Warden',
    loreTr: 'Kavurucu güneşin altında zırhlanmış çöl avcısı; dondurucu şokla yavaşlar.',
    loreEn: 'Sun-baked desert titan; cryo bursts cripple its rush.',
    weaknessElement: 'ice',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_obsidian_citadel',
    category: 'boss',
    nameTr: 'Obsidyen Hisar Hükümdarı',
    nameEn: 'Obsidian Citadel Lord',
    loreTr: 'Volkanik cam zırhlı kale komutanı; zincir şimşek eklemlerini parçalar.',
    loreEn: 'Volcanic-glass fortress tyrant; chain lightning shatters its joints.',
    weaknessElement: 'electric',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_ancient_jungle',
    category: 'boss',
    nameTr: 'Kadim Orman Spor Anası',
    nameEn: 'Ancient Jungle Broodmother',
    loreTr: 'Zehirli spor bulutları yayan devasa yaratık; alevler sporlarını kül eder.',
    loreEn: 'Colossal spore-spewing horror; fire turns its pods to ash.',
    weaknessElement: 'fire',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_cursed_swamp',
    category: 'boss',
    nameTr: 'Lanetli Bataklık Hayaleti',
    nameEn: 'Cursed Bog Wraith',
    loreTr: 'Siyah bataklık sularında elektrik yükünü ileten ıslak zırhıyla şoka açıktır.',
    loreEn: 'Waterlogged swamp terror; conductive hide takes heavy electric damage.',
    weaknessElement: 'electric',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_sunken_temple',
    category: 'boss',
    nameTr: 'Batık Tapınak Güneş Muhafızı',
    nameEn: 'Sunken Temple Solar Warden',
    loreTr: 'Güneş laneti taşıyan antik muhafız; dondurucu mermiler çekirdeğini soğutur.',
    loreEn: 'Ancient solar-cursed guardian; cryo shots cool its core.',
    weaknessElement: 'ice',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_crystal_cavern',
    category: 'boss',
    nameTr: 'Kristal Mağara Rezonatörü',
    nameEn: 'Crystal Cavern Resonator',
    loreTr: 'Prizmatik kristal kabuğu elektrik boşalmasıyla rezonansa girip çatlar.',
    loreEn: 'Prismatic crystal carapace shatters under electrical resonance.',
    weaknessElement: 'electric',
    masteryThresholds: BOSS_THRESHOLDS,
  },
  {
    id: 'boss_meteor_crater',
    category: 'boss',
    nameTr: 'Meteor Krateri Kozmik Alfa',
    nameEn: 'Meteor Crater Cosmic Alpha',
    loreTr: 'Düşük yerçekiminde mutasyona uğramış en tehlikeli çekirdek patron.',
    loreEn: 'Apex low-gravity alien mutation from the impact core.',
    weaknessElement: 'ice',
    masteryThresholds: BOSS_THRESHOLDS,
  },
];

const BESTIARY_MAP = new Map<BestiaryEntryId, BestiaryEntrySpec>(
  BESTIARY_ENTRIES.map((e) => [e.id, e])
);

export interface BestiaryState {
  kills: Partial<Record<BestiaryEntryId, number>>;
}

const STORAGE_KEY = 'zomshot_bestiary_v1';

export function createInitialBestiaryState(): BestiaryState {
  return { kills: {} };
}

export function sanitizeBestiaryState(raw: unknown): BestiaryState {
  if (!raw || typeof raw !== 'object') return createInitialBestiaryState();
  const rec = raw as { kills?: unknown };
  const kills: Partial<Record<BestiaryEntryId, number>> = {};
  if (rec.kills && typeof rec.kills === 'object') {
    const src = rec.kills as Record<string, unknown>;
    for (const entry of BESTIARY_ENTRIES) {
      const val = src[entry.id];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        kills[entry.id] = Math.min(999999, Math.floor(val));
      }
    }
  }
  return { kills };
}

export function loadBestiaryState(): BestiaryState {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY);
    if (!raw) return createInitialBestiaryState();
    return sanitizeBestiaryState(JSON.parse(raw));
  } catch {
    return createInitialBestiaryState();
  }
}

export function saveBestiaryState(state: BestiaryState): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(sanitizeBestiaryState(state)));
  } catch {
    // ignore storage quota errors
  }
}

export function recordBestiaryKill(
  state: BestiaryState,
  entryId: BestiaryEntryId,
  amount = 1
): BestiaryState {
  if (!BESTIARY_MAP.has(entryId)) return state;
  const current = state.kills[entryId] ?? 0;
  return {
    kills: {
      ...state.kills,
      [entryId]: Math.min(999999, current + Math.max(1, Math.floor(amount))),
    },
  };
}

export function getBestiarySpec(entryId: BestiaryEntryId): BestiaryEntrySpec | null {
  return BESTIARY_MAP.get(entryId) ?? null;
}

export function getBestiaryMasteryTier(state: BestiaryState, entryId: BestiaryEntryId): 0 | 1 | 2 | 3 {
  const spec = BESTIARY_MAP.get(entryId);
  if (!spec) return 0;
  const count = state.kills[entryId] ?? 0;
  const [t1, t2, t3] = spec.masteryThresholds;
  if (count >= t3) return 3;
  if (count >= t2) return 2;
  if (count >= t1) return 1;
  return 0;
}

export function computeBestiaryDamageMultiplier(
  state: BestiaryState,
  entryId: BestiaryEntryId,
  equippedElement: WeaponElementId
): {
  totalMult: number;
  weaknessTriggered: boolean;
  masteryTier: 0 | 1 | 2 | 3;
  masteryBonusPct: number;
} {
  const spec = BESTIARY_MAP.get(entryId);
  if (!spec) {
    return { totalMult: 1, weaknessTriggered: false, masteryTier: 0, masteryBonusPct: 0 };
  }
  const masteryTier = getBestiaryMasteryTier(state, entryId);
  const masteryBonus = BESTIARY_MASTERY_BONUSES[masteryTier];
  const weaknessTriggered = equippedElement !== 'standard' && equippedElement === spec.weaknessElement;
  const weaknessBonus = weaknessTriggered ? BESTIARY_WEAKNESS_BONUS : 0;
  return {
    totalMult: (1 + masteryBonus) * (1 + weaknessBonus),
    weaknessTriggered,
    masteryTier,
    masteryBonusPct: Math.round(masteryBonus * 100),
  };
}

export function getTotalBestiaryDiscovered(state: BestiaryState): number {
  let count = 0;
  for (const entry of BESTIARY_ENTRIES) {
    if ((state.kills[entry.id] ?? 0) > 0) count += 1;
  }
  return count;
}
