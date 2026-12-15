import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';

export type StoryGearSlotId = 'tactical_belt' | 'sanctuary_charm' | 'night_optics';

export interface StoryGearSpec {
  id: StoryGearSlotId;
  nameTr: string;
  nameEn: string;
  bonusTr: string;
  bonusEn: string;
  unlockedByChapter: number;
  speedMultBonus: number;
  healMultBonus: number;
  critChanceBonus: number;
  accentHex: string;
}

export const STORY_GEAR_CATALOG: readonly StoryGearSpec[] = [
  {
    id: 'tactical_belt',
    nameTr: 'Sığınak Taktik Kemeri',
    nameEn: 'Sanctuary Tactical Belt',
    bonusTr: '+%12 Hareket Hızı & +1 Başlangıç Malzemesi',
    bonusEn: '+12% Move Speed & +1 Starting Material',
    unlockedByChapter: 1,
    speedMultBonus: 0.12,
    healMultBonus: 0,
    critChanceBonus: 0,
    accentHex: '#FFC461',
  },
  {
    id: 'sanctuary_charm',
    nameTr: 'Kurtulanların Tılsımı',
    nameEn: 'Survivors Relic Charm',
    bonusTr: '+%25 Can Yenileme & Güvenli Evde Ekstra Coin',
    bonusEn: '+25% Healing Efficiency & Extra Safe House Loot',
    unlockedByChapter: 3,
    speedMultBonus: 0,
    healMultBonus: 0.25,
    critChanceBonus: 0,
    accentHex: '#66D9C3',
  },
  {
    id: 'night_optics',
    nameTr: 'Gece Devriyesi Lensi',
    nameEn: 'Night Patrol Optics',
    bonusTr: '+%12 Kritik Vuruş & Fırtınada Geniş Görüş',
    bonusEn: '+12% Crit Chance & Extended Blackout Vision',
    unlockedByChapter: 5,
    speedMultBonus: 0,
    healMultBonus: 0,
    critChanceBonus: 0.12,
    accentHex: '#7BE8FF',
  },
];

export type StoryObjectiveKind = 'houses_visited' | 'survivors_kissed' | 'zombies_slain' | 'bosses_defeated' | 'bounties_done';

export interface StoryChapterSpec {
  chapter: number;
  speakerName: string;
  titleTr: string;
  titleEn: string;
  dialogueTr: string;
  dialogueEn: string;
  objectiveKind: StoryObjectiveKind;
  targetCount: number;
  rewardTl: number;
  rewardCoins: number;
  unlocksGearId?: StoryGearSlotId;
}

export const SAFEHOUSE_STORY_CHAPTERS: readonly StoryChapterSpec[] = [
  {
    chapter: 1,
    speakerName: 'Dr. Selin',
    titleTr: 'Bölüm 1: İlk Sığınak İşareti',
    titleEn: 'Chapter 1: First Sanctuary Beacon',
    dialogueTr: 'Dışarıdaki fırtına büyüyor. Güvenli evleri kontrol et; kurtulanlara hâlâ umut olduğunu göster.',
    dialogueEn: 'The storm outside is worsening. Sweep safe houses and show the survivors hope still stands.',
    objectiveKind: 'houses_visited',
    targetCount: 2,
    rewardTl: 15,
    rewardCoins: 200,
    unlocksGearId: 'tactical_belt',
  },
  {
    chapter: 2,
    speakerName: 'Kaptan Emre',
    titleTr: 'Bölüm 2: Moral Hattı',
    titleEn: 'Chapter 2: Morale Lifeline',
    dialogueTr: 'Güvenli evlerdeki yoldaşların morali yüksek kalırsa bize gizli mühimmat zulalarını açarlar.',
    dialogueEn: 'Keep morale alive with safe house allies and they will share hidden ammo caches.',
    objectiveKind: 'survivors_kissed',
    targetCount: 2,
    rewardTl: 20,
    rewardCoins: 260,
  },
  {
    chapter: 3,
    speakerName: 'Leyla',
    titleTr: 'Bölüm 3: Kuşatmayı Kır',
    titleEn: 'Chapter 3: Break the Siege',
    dialogueTr: 'Mahalle çevresinde sürü yoğunlaştı. 120 enfekteyi temizle ki sığınak konvoyu geçiş yapabilsin.',
    dialogueEn: 'Swarms are choking the district. Clear 120 infected so our sanctuary convoy can pass.',
    objectiveKind: 'zombies_slain',
    targetCount: 120,
    rewardTl: 25,
    rewardCoins: 340,
    unlocksGearId: 'sanctuary_charm',
  },
  {
    chapter: 4,
    speakerName: 'Teknisyen Bora',
    titleTr: 'Bölüm 4: Saha Kontratçısı',
    titleEn: 'Chapter 4: Field Contractor',
    dialogueTr: 'Radyo kulesinden gelen anlık saha kontratlarını tamamla; sığınağa yeni jeneratör parçaları lazım.',
    dialogueEn: 'Complete live radio field bounties; the shelter needs fresh generator relays.',
    objectiveKind: 'bounties_done',
    targetCount: 2,
    rewardTl: 30,
    rewardCoins: 420,
  },
  {
    chapter: 5,
    speakerName: 'Komutan Aylin',
    titleTr: 'Bölüm 5: Alfa Tehdidi',
    titleEn: 'Chapter 5: Alpha Threat',
    dialogueTr: 'Biyom patronları sığınak ağımızı tehdit ediyor. 2 Patron devir ve Gece Devriyesi Lensini kuşan.',
    dialogueEn: 'Biome bosses threaten our entire shelter network. Down 2 bosses to claim Night Patrol Optics.',
    objectiveKind: 'bosses_defeated',
    targetCount: 2,
    rewardTl: 45,
    rewardCoins: 600,
    unlocksGearId: 'night_optics',
  },
];

export interface SafeHouseStoryState {
  counters: Record<StoryObjectiveKind, number>;
  claimedChapters: number[];
  equippedGearIds: StoryGearSlotId[];
}

export interface StoryGearBonuses {
  speedMultBonus: number;
  healMultBonus: number;
  critChanceBonus: number;
  bonusStartMaterials: number;
  extraVisionPx: number;
}

const STORAGE_KEY = 'zomshot_safehouse_story_v1';

export function createInitialStoryState(): SafeHouseStoryState {
  return {
    counters: {
      houses_visited: 0,
      survivors_kissed: 0,
      zombies_slain: 0,
      bosses_defeated: 0,
      bounties_done: 0,
    },
    claimedChapters: [],
    equippedGearIds: [],
  };
}

export function sanitizeStoryState(raw: unknown): SafeHouseStoryState {
  const base = createInitialStoryState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<SafeHouseStoryState>;
  const c = (r.counters ?? {}) as Partial<Record<StoryObjectiveKind, unknown>>;
  const clamp = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(999999, Math.floor(v))) : 0;
  const claimed = Array.isArray(r.claimedChapters)
    ? Array.from(
        new Set(
          r.claimedChapters.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 5)
        )
      ).sort((a, b) => a - b)
    : [];
  const validGearIds = new Set<StoryGearSlotId>(STORY_GEAR_CATALOG.map((g) => g.id));
  const unlockedGear = new Set<StoryGearSlotId>(
    STORY_GEAR_CATALOG.filter((g) => claimed.includes(g.unlockedByChapter)).map((g) => g.id)
  );
  const equipped = Array.isArray(r.equippedGearIds)
    ? Array.from(
        new Set(
          r.equippedGearIds.filter(
            (id): id is StoryGearSlotId =>
              typeof id === 'string' && validGearIds.has(id as StoryGearSlotId) && unlockedGear.has(id as StoryGearSlotId)
          )
        )
      )
    : [];
  return {
    counters: {
      houses_visited: clamp(c.houses_visited),
      survivors_kissed: clamp(c.survivors_kissed),
      zombies_slain: clamp(c.zombies_slain),
      bosses_defeated: clamp(c.bosses_defeated),
      bounties_done: clamp(c.bounties_done),
    },
    claimedChapters: claimed,
    equippedGearIds: equipped,
  };
}

export function loadStoryState(scope?: string): SafeHouseStoryState {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY, scope);
    if (!raw) return createInitialStoryState();
    return sanitizeStoryState(JSON.parse(raw));
  } catch {
    return createInitialStoryState();
  }
}

export function saveStoryState(state: SafeHouseStoryState, scope?: string): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(sanitizeStoryState(state)), scope);
  } catch {
    // ignore storage errors
  }
}

export function recordStoryProgress(
  state: SafeHouseStoryState,
  kind: StoryObjectiveKind,
  delta = 1
): SafeHouseStoryState {
  const safe = Math.max(1, Math.floor(delta));
  return {
    ...state,
    counters: {
      ...state.counters,
      [kind]: Math.min(999999, (state.counters[kind] ?? 0) + safe),
    },
  };
}

export function canClaimStoryChapter(state: SafeHouseStoryState, chapter: number): boolean {
  const spec = SAFEHOUSE_STORY_CHAPTERS.find((c) => c.chapter === chapter);
  if (!spec) return false;
  if (state.claimedChapters.includes(chapter)) return false;
  return (state.counters[spec.objectiveKind] ?? 0) >= spec.targetCount;
}

export function claimStoryChapter(
  state: SafeHouseStoryState,
  chapter: number
): {
  ok: boolean;
  rewardTl: number;
  rewardCoins: number;
  unlockedGearId?: StoryGearSlotId;
  next: SafeHouseStoryState;
} {
  if (!canClaimStoryChapter(state, chapter)) {
    return { ok: false, rewardTl: 0, rewardCoins: 0, next: state };
  }
  const spec = SAFEHOUSE_STORY_CHAPTERS.find((c) => c.chapter === chapter)!;
  const nextClaimed = [...state.claimedChapters, chapter].sort((a, b) => a - b);
  const nextEquipped =
    spec.unlocksGearId && !state.equippedGearIds.includes(spec.unlocksGearId)
      ? [...state.equippedGearIds, spec.unlocksGearId]
      : state.equippedGearIds;
  return {
    ok: true,
    rewardTl: spec.rewardTl,
    rewardCoins: spec.rewardCoins,
    unlockedGearId: spec.unlocksGearId,
    next: {
      ...state,
      claimedChapters: nextClaimed,
      equippedGearIds: nextEquipped,
    },
  };
}

export function toggleStoryGear(
  state: SafeHouseStoryState,
  gearId: StoryGearSlotId
): SafeHouseStoryState {
  const spec = STORY_GEAR_CATALOG.find((g) => g.id === gearId);
  if (!spec || !state.claimedChapters.includes(spec.unlockedByChapter)) {
    return state;
  }
  const has = state.equippedGearIds.includes(gearId);
  return {
    ...state,
    equippedGearIds: has
      ? state.equippedGearIds.filter((id) => id !== gearId)
      : [...state.equippedGearIds, gearId],
  };
}

export function computeStoryGearBonuses(state: SafeHouseStoryState): StoryGearBonuses {
  let speedMultBonus = 0;
  let healMultBonus = 0;
  let critChanceBonus = 0;
  let bonusStartMaterials = 0;
  let extraVisionPx = 0;
  for (const id of state.equippedGearIds) {
    const spec = STORY_GEAR_CATALOG.find((g) => g.id === id);
    if (!spec) continue;
    speedMultBonus += spec.speedMultBonus;
    healMultBonus += spec.healMultBonus;
    critChanceBonus += spec.critChanceBonus;
    if (id === 'tactical_belt') bonusStartMaterials += 1;
    if (id === 'night_optics') extraVisionPx += 110;
  }
  return {
    speedMultBonus: Number(speedMultBonus.toFixed(3)),
    healMultBonus: Number(healMultBonus.toFixed(3)),
    critChanceBonus: Number(critChanceBonus.toFixed(3)),
    bonusStartMaterials,
    extraVisionPx,
  };
}
