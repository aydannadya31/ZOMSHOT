import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';

export type AchievementCategory = 'combat' | 'exploration' | 'survival' | 'mastery';

export type MedalTier = 'bronze' | 'silver' | 'gold' | 'legendary';

export type AchievementStatKey =
  | 'totalKills'
  | 'totalAreasDiscovered'
  | 'totalSurvivalSeconds'
  | 'highestRound'
  | 'bossKills'
  | 'chestsOpened'
  | 'vehicleKills'
  | 'houseDiscoveries';

export type AchievementId =
  | 'kills_25'
  | 'kills_150'
  | 'kills_500'
  | 'kills_1500'
  | 'areas_5'
  | 'areas_15'
  | 'areas_35'
  | 'areas_75'
  | 'survive_120s'
  | 'survive_600s'
  | 'survive_1800s'
  | 'round_5'
  | 'boss_1'
  | 'chests_5'
  | 'vehicle_kills_25'
  | 'houses_3';

export interface AchievementSpec {
  id: AchievementId;
  category: AchievementCategory;
  tier: MedalTier;
  statKey: AchievementStatKey;
  target: number;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  titleTr: string;
  titleEn: string;
  rewardTl: number;
}

export interface AchievementStats {
  totalKills: number;
  totalAreasDiscovered: number;
  totalSurvivalSeconds: number;
  highestRound: number;
  bossKills: number;
  chestsOpened: number;
  vehicleKills: number;
  houseDiscoveries: number;
}

export interface AchievementsProfileState {
  stats: AchievementStats;
  unlockedIds: AchievementId[];
  equippedTitleId: AchievementId | null;
}

export interface AchievementUnlockEvaluation {
  profile: AchievementsProfileState;
  newlyUnlocked: AchievementSpec[];
  bonusTl: number;
}

export const ACHIEVEMENTS_STORAGE_KEY = 'zomshot_achievements_v1';

export const ACHIEVEMENTS_CATALOG: readonly AchievementSpec[] = [
  // Combat — Zombie Kills
  {
    id: 'kills_25',
    category: 'combat',
    tier: 'bronze',
    statKey: 'totalKills',
    target: 25,
    nameTr: 'İlk Av',
    nameEn: 'First Hunt',
    descTr: 'Toplam 25 zombi öldür.',
    descEn: 'Eliminate 25 zombies in total.',
    titleTr: 'Çaylak Avcı',
    titleEn: 'Rookie Hunter',
    rewardTl: 20,
  },
  {
    id: 'kills_150',
    category: 'combat',
    tier: 'silver',
    statKey: 'totalKills',
    target: 150,
    nameTr: 'Sokak Temizleyici',
    nameEn: 'Street Sweeper',
    descTr: 'Toplam 150 zombi öldür.',
    descEn: 'Eliminate 150 zombies in total.',
    titleTr: 'Sokak Avcısı',
    titleEn: 'Street Slayer',
    rewardTl: 40,
  },
  {
    id: 'kills_500',
    category: 'combat',
    tier: 'gold',
    statKey: 'totalKills',
    target: 500,
    nameTr: 'Zombi Kıyımı',
    nameEn: 'Undead Reaper',
    descTr: 'Toplam 500 zombi öldür.',
    descEn: 'Eliminate 500 zombies in total.',
    titleTr: 'Ölüm Makinesi',
    titleEn: 'Death Machine',
    rewardTl: 75,
  },
  {
    id: 'kills_1500',
    category: 'combat',
    tier: 'legendary',
    statKey: 'totalKills',
    target: 1500,
    nameTr: 'Kıyamet Efsanesi',
    nameEn: 'Apocalypse Legend',
    descTr: 'Toplam 1.500 zombi öldür.',
    descEn: 'Eliminate 1,500 zombies in total.',
    titleTr: 'Kıyamet Lordu',
    titleEn: 'Lord of Ruin',
    rewardTl: 150,
  },

  // Exploration — Discovered Areas
  {
    id: 'areas_5',
    category: 'exploration',
    tier: 'bronze',
    statKey: 'totalAreasDiscovered',
    target: 5,
    nameTr: 'Harita Kaşifi',
    nameEn: 'Map Scout',
    descTr: 'Şehirde toplam 5 alan keşfet.',
    descEn: 'Discover 5 city districts.',
    titleTr: 'Mahalle Gözcüsü',
    titleEn: 'Block Scout',
    rewardTl: 20,
  },
  {
    id: 'areas_15',
    category: 'exploration',
    tier: 'silver',
    statKey: 'totalAreasDiscovered',
    target: 15,
    nameTr: 'Şehir Gezgini',
    nameEn: 'City Wanderer',
    descTr: 'Şehirde toplam 15 alan keşfet.',
    descEn: 'Discover 15 city districts.',
    titleTr: 'Bölge Kaşifi',
    titleEn: 'Zone Explorer',
    rewardTl: 45,
  },
  {
    id: 'areas_35',
    category: 'exploration',
    tier: 'gold',
    statKey: 'totalAreasDiscovered',
    target: 35,
    nameTr: 'Büyük Keşifçi',
    nameEn: 'Grand Pathfinder',
    descTr: 'Şehirde toplam 35 alan keşfet.',
    descEn: 'Discover 35 city districts.',
    titleTr: 'Sonsuz Gezgin',
    titleEn: 'Endless Nomad',
    rewardTl: 80,
  },
  {
    id: 'areas_75',
    category: 'exploration',
    tier: 'legendary',
    statKey: 'totalAreasDiscovered',
    target: 75,
    nameTr: 'Uçsuz Bucaksız',
    nameEn: 'Master of the Ruins',
    descTr: 'Şehirde toplam 75 alan keşfet.',
    descEn: 'Discover 75 city districts.',
    titleTr: 'Şehrin Efendisi',
    titleEn: 'Sovereign of Ruins',
    rewardTl: 140,
  },

  // Survival — Survival Time & Rounds
  {
    id: 'survive_120s',
    category: 'survival',
    tier: 'bronze',
    statKey: 'totalSurvivalSeconds',
    target: 120,
    nameTr: 'İlk Gece',
    nameEn: 'First Night',
    descTr: 'Toplam 2 dakika (120 sn) hayatta kal.',
    descEn: 'Survive for 2 minutes (120s) total.',
    titleTr: 'Gece Nöbetçisi',
    titleEn: 'Night Watch',
    rewardTl: 20,
  },
  {
    id: 'survive_600s',
    category: 'survival',
    tier: 'silver',
    statKey: 'totalSurvivalSeconds',
    target: 600,
    nameTr: 'Dayanıklı Savaşçı',
    nameEn: 'Resilient Fighter',
    descTr: 'Toplam 10 dakika hayatta kal.',
    descEn: 'Survive for 10 minutes total.',
    titleTr: 'Demir İrade',
    titleEn: 'Iron Will',
    rewardTl: 45,
  },
  {
    id: 'survive_1800s',
    category: 'survival',
    tier: 'gold',
    statKey: 'totalSurvivalSeconds',
    target: 1800,
    nameTr: 'Yılmaz Hayatta Kalan',
    nameEn: 'Unbreakable Survivor',
    descTr: 'Toplam 30 dakika hayatta kal.',
    descEn: 'Survive for 30 minutes total.',
    titleTr: 'Ölümsüz Gazi',
    titleEn: 'Immortal Veteran',
    rewardTl: 90,
  },
  {
    id: 'round_5',
    category: 'survival',
    tier: 'gold',
    statKey: 'highestRound',
    target: 5,
    nameTr: 'Beşinci Dalga',
    nameEn: 'Fifth Wave',
    descTr: '5. tura kadar hayatta kalmayı başar.',
    descEn: 'Reach Round 5 in any arena.',
    titleTr: '5. Tur Kahramanı',
    titleEn: 'Wave V Hero',
    rewardTl: 60,
  },

  // Mastery — Special Milestones
  {
    id: 'boss_1',
    category: 'mastery',
    tier: 'silver',
    statKey: 'bossKills',
    target: 1,
    nameTr: 'Dev Devirici',
    nameEn: 'Tyrant Breaker',
    descTr: 'Bir Ana Boss zombiyi etkisiz hale getir.',
    descEn: 'Defeat a Main Boss zombie.',
    titleTr: 'Boss Katili',
    titleEn: 'Boss Slayer',
    rewardTl: 55,
  },
  {
    id: 'chests_5',
    category: 'mastery',
    tier: 'bronze',
    statKey: 'chestsOpened',
    target: 5,
    nameTr: 'Hazine Avcısı',
    nameEn: 'Treasure Seeker',
    descTr: 'Toplam 5 sürpriz sandık aç.',
    descEn: 'Open 5 surprise chests.',
    titleTr: 'Ganimet Ustası',
    titleEn: 'Loot Master',
    rewardTl: 25,
  },
  {
    id: 'vehicle_kills_25',
    category: 'mastery',
    tier: 'silver',
    statKey: 'vehicleKills',
    target: 25,
    nameTr: 'Asfalt Fırtınası',
    nameEn: 'Asphalt Storm',
    descTr: 'Araç sürerek toplam 25 zombi ez.',
    descEn: 'Ram and eliminate 25 zombies using vehicles.',
    titleTr: 'Yol Savaşçısı',
    titleEn: 'Road Warrior',
    rewardTl: 40,
  },
  {
    id: 'houses_3',
    category: 'mastery',
    tier: 'bronze',
    statKey: 'houseDiscoveries',
    target: 3,
    nameTr: 'Sığınak Dostu',
    nameEn: 'Shelter Ally',
    descTr: 'Güvenli evlerde 3 gizli eşya veya hediye bul.',
    descEn: 'Discover 3 hidden items or gifts inside Safe-Houses.',
    titleTr: 'Evlerin Koruyucusu',
    titleEn: 'House Guardian',
    rewardTl: 30,
  },
];

export const ALL_ACHIEVEMENT_IDS: readonly AchievementId[] = ACHIEVEMENTS_CATALOG.map((a) => a.id);

export const ACHIEVEMENT_BY_ID: Record<AchievementId, AchievementSpec> = ACHIEVEMENTS_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AchievementId, AchievementSpec>
);

export function isValidAchievementId(val: unknown): val is AchievementId {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(ACHIEVEMENT_BY_ID, val);
}

export function createInitialAchievementStats(): AchievementStats {
  return {
    totalKills: 0,
    totalAreasDiscovered: 0,
    totalSurvivalSeconds: 0,
    highestRound: 1,
    bossKills: 0,
    chestsOpened: 0,
    vehicleKills: 0,
    houseDiscoveries: 0,
  };
}

export function createInitialAchievementsProfile(): AchievementsProfileState {
  return {
    stats: createInitialAchievementStats(),
    unlockedIds: [],
    equippedTitleId: null,
  };
}

function clampStat(v: unknown, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function sanitizeAchievementStats(raw: unknown): AchievementStats {
  const base = createInitialAchievementStats();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  return {
    totalKills: clampStat(r.totalKills, 0, 10_000_000),
    totalAreasDiscovered: clampStat(r.totalAreasDiscovered, 0, 1_000_000),
    totalSurvivalSeconds: clampStat(r.totalSurvivalSeconds, 0, 100_000_000),
    highestRound: clampStat(r.highestRound, 1, 1_000),
    bossKills: clampStat(r.bossKills, 0, 100_000),
    chestsOpened: clampStat(r.chestsOpened, 0, 100_000),
    vehicleKills: clampStat(r.vehicleKills, 0, 10_000_000),
    houseDiscoveries: clampStat(r.houseDiscoveries, 0, 100_000),
  };
}

export function sanitizeAchievementsProfile(raw: unknown): AchievementsProfileState {
  const base = createInitialAchievementsProfile();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;

  const stats = sanitizeAchievementStats(r.stats);
  const unlockedSet = new Set<AchievementId>();
  if (Array.isArray(r.unlockedIds)) {
    for (const item of r.unlockedIds) {
      if (isValidAchievementId(item)) {
        unlockedSet.add(item);
      }
    }
  }
  // Also auto-include any achievement already satisfied by stats
  for (const spec of ACHIEVEMENTS_CATALOG) {
    if (stats[spec.statKey] >= spec.target) {
      unlockedSet.add(spec.id);
    }
  }
  const unlockedIds = ALL_ACHIEVEMENT_IDS.filter((id) => unlockedSet.has(id));
  const candidateTitle = isValidAchievementId(r.equippedTitleId) ? r.equippedTitleId : null;
  const equippedTitleId = candidateTitle && unlockedSet.has(candidateTitle) ? candidateTitle : null;

  return {
    stats,
    unlockedIds,
    equippedTitleId,
  };
}

/**
 * Pure evaluator: applies stat deltas / maxima, unlocks any newly reached achievements,
 * calculates bonus TL for first-time unlocks, and auto-equips the first title if none is equipped yet.
 */
export function evaluateAchievementProgress(
  profile: AchievementsProfileState,
  delta: Partial<{
    killsDelta: number;
    areasDelta: number;
    survivalSecondsDelta: number;
    roundReached: number;
    bossKillsDelta: number;
    chestsDelta: number;
    vehicleKillsDelta: number;
    houseDiscoveriesDelta: number;
  }>
): AchievementUnlockEvaluation {
  const nextStats: AchievementStats = {
    totalKills: clampStat(profile.stats.totalKills + Math.max(0, delta.killsDelta ?? 0), 0, 10_000_000),
    totalAreasDiscovered: clampStat(
      profile.stats.totalAreasDiscovered + Math.max(0, delta.areasDelta ?? 0),
      0,
      1_000_000
    ),
    totalSurvivalSeconds: clampStat(
      profile.stats.totalSurvivalSeconds + Math.max(0, delta.survivalSecondsDelta ?? 0),
      0,
      100_000_000
    ),
    highestRound: clampStat(
      Math.max(profile.stats.highestRound, delta.roundReached ?? 1),
      1,
      1_000
    ),
    bossKills: clampStat(profile.stats.bossKills + Math.max(0, delta.bossKillsDelta ?? 0), 0, 100_000),
    chestsOpened: clampStat(
      profile.stats.chestsOpened + Math.max(0, delta.chestsDelta ?? 0),
      0,
      100_000
    ),
    vehicleKills: clampStat(
      profile.stats.vehicleKills + Math.max(0, delta.vehicleKillsDelta ?? 0),
      0,
      10_000_000
    ),
    houseDiscoveries: clampStat(
      profile.stats.houseDiscoveries + Math.max(0, delta.houseDiscoveriesDelta ?? 0),
      0,
      100_000
    ),
  };

  const prevSet = new Set<AchievementId>(profile.unlockedIds);
  const newlyUnlocked: AchievementSpec[] = [];
  let bonusTl = 0;

  for (const spec of ACHIEVEMENTS_CATALOG) {
    if (!prevSet.has(spec.id) && nextStats[spec.statKey] >= spec.target) {
      prevSet.add(spec.id);
      newlyUnlocked.push(spec);
      bonusTl += spec.rewardTl;
    }
  }

  const unlockedIds = ALL_ACHIEVEMENT_IDS.filter((id) => prevSet.has(id));
  const equippedTitleId =
    profile.equippedTitleId && prevSet.has(profile.equippedTitleId)
      ? profile.equippedTitleId
      : newlyUnlocked.length > 0
        ? newlyUnlocked[0].id
        : null;

  return {
    profile: {
      stats: nextStats,
      unlockedIds,
      equippedTitleId,
    },
    newlyUnlocked,
    bonusTl,
  };
}

export function equipAchievementTitle(
  profile: AchievementsProfileState,
  titleId: AchievementId | null
): { ok: boolean; profile: AchievementsProfileState } {
  if (titleId === null) {
    return {
      ok: true,
      profile: {
        ...profile,
        equippedTitleId: null,
      },
    };
  }
  if (!profile.unlockedIds.includes(titleId)) {
    return { ok: false, profile };
  }
  return {
    ok: true,
    profile: {
      ...profile,
      equippedTitleId: titleId,
    },
  };
}

export function mergeAchievementsProfiles(
  local: AchievementsProfileState,
  cloud: AchievementsProfileState
): AchievementsProfileState {
  const stats: AchievementStats = {
    totalKills: Math.max(local.stats.totalKills, cloud.stats.totalKills),
    totalAreasDiscovered: Math.max(local.stats.totalAreasDiscovered, cloud.stats.totalAreasDiscovered),
    totalSurvivalSeconds: Math.max(local.stats.totalSurvivalSeconds, cloud.stats.totalSurvivalSeconds),
    highestRound: Math.max(local.stats.highestRound, cloud.stats.highestRound),
    bossKills: Math.max(local.stats.bossKills, cloud.stats.bossKills),
    chestsOpened: Math.max(local.stats.chestsOpened, cloud.stats.chestsOpened),
    vehicleKills: Math.max(local.stats.vehicleKills, cloud.stats.vehicleKills),
    houseDiscoveries: Math.max(local.stats.houseDiscoveries, cloud.stats.houseDiscoveries),
  };

  const unlockedSet = new Set<AchievementId>([...local.unlockedIds, ...cloud.unlockedIds]);
  for (const spec of ACHIEVEMENTS_CATALOG) {
    if (stats[spec.statKey] >= spec.target) {
      unlockedSet.add(spec.id);
    }
  }
  const unlockedIds = ALL_ACHIEVEMENT_IDS.filter((id) => unlockedSet.has(id));
  const candidateTitle = cloud.equippedTitleId ?? local.equippedTitleId;
  const equippedTitleId = candidateTitle && unlockedSet.has(candidateTitle) ? candidateTitle : null;

  return {
    stats,
    unlockedIds,
    equippedTitleId,
  };
}

export function getEquippedTitleLabel(
  titleId: AchievementId | string | null | undefined,
  language: string
): { label: string; tier: MedalTier } | null {
  if (!isValidAchievementId(titleId)) return null;
  const spec = ACHIEVEMENT_BY_ID[titleId];
  return {
    label: language === 'tr' ? spec.titleTr : spec.titleEn,
    tier: spec.tier,
  };
}

export function formatSurvivalDuration(totalSeconds: number, isTr: boolean): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return isTr ? `${hours}sa ${mins}dk` : `${hours}h ${mins}m`;
  }
  if (mins > 0) {
    return isTr ? `${mins}dk ${secs.toString().padStart(2, '0')}sn` : `${mins}m ${secs.toString().padStart(2, '0')}s`;
  }
  return isTr ? `${secs} sn` : `${secs}s`;
}

export function loadAchievementsProfile(scope?: string): AchievementsProfileState {
  if (typeof window === 'undefined') return createInitialAchievementsProfile();
  try {
    const raw = getScopedStorageItem(ACHIEVEMENTS_STORAGE_KEY, scope);
    if (!raw) return createInitialAchievementsProfile();
    return sanitizeAchievementsProfile(JSON.parse(raw));
  } catch {
    return createInitialAchievementsProfile();
  }
}

export function saveAchievementsProfile(
  profile: AchievementsProfileState,
  scope?: string
): void {
  if (typeof window === 'undefined') return;
  setScopedStorageItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(profile), scope);
}
