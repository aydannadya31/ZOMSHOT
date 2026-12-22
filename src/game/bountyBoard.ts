import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';

export const BOUNTY_BOARD_STORAGE_KEY = 'zomshot_bounty_board_v1';

export type RareMaterialId = 'titanium_alloy' | 'bio_catalyst' | 'plasma_cell';

export type RareMaterialInventory = Record<RareMaterialId, number>;

export interface RareMaterialSpec {
  id: RareMaterialId;
  nameTr: string;
  nameEn: string;
  descriptionTr: string;
  descriptionEn: string;
  rarity: 'rare' | 'epic' | 'legendary';
  accentHex: string;
}

export const RARE_MATERIAL_IDS: readonly RareMaterialId[] = [
  'titanium_alloy',
  'bio_catalyst',
  'plasma_cell',
];

export const RARE_MATERIALS_CATALOG: Record<RareMaterialId, RareMaterialSpec> = {
  titanium_alloy: {
    id: 'titanium_alloy',
    nameTr: 'Titanyum Alaşım',
    nameEn: 'Titanium Alloy',
    descriptionTr: 'Zırhlı enfektelerden ve barikat enkazlarından kurtarılan yüksek dirençli alaşım.',
    descriptionEn: 'Reinforced alloy salvaged from armored infected and fortified wreckage.',
    rarity: 'rare',
    accentHex: '#7FD1FF',
  },
  bio_catalyst: {
    id: 'bio_catalyst',
    nameTr: 'Biyo-Katalizör',
    nameEn: 'Bio-Catalyst',
    descriptionTr: 'Elit av sözleşmelerinden rafine edilen yoğun mutajenik serum kapsülü.',
    descriptionEn: 'Concentrated mutagenic serum extracted from elite bounty contracts.',
    rarity: 'epic',
    accentHex: '#66D9C3',
  },
  plasma_cell: {
    id: 'plasma_cell',
    nameTr: 'Plazma Hücresi',
    nameEn: 'Plasma Cell',
    descriptionTr: 'Yüksek seviye ödül ilanlarından elde edilen kararsız enerji çekirdeği.',
    descriptionEn: 'High-density energy cell recovered from top-tier bounty hunts.',
    rarity: 'legendary',
    accentHex: '#FFC461',
  },
};

export type BountyObjectiveKind =
  | 'kill_zombies'
  | 'kill_specials'
  | 'kill_bosses'
  | 'clear_waves'
  | 'complete_field_bounties'
  | 'explore_houses'
  | 'score_points'
  | 'complete_runs';

export type BountyDifficultyTier = 'bronze' | 'silver' | 'gold' | 'legendary';

export interface BountyRewardBundle {
  tl: number;
  coins: number;
  bossCores: number;
  seasonXp: number;
  materials: Partial<Record<RareMaterialId, number>>;
}

export interface DailyMissionItem {
  id: string;
  templateId: string;
  kind: BountyObjectiveKind;
  difficulty: BountyDifficultyTier;
  titleTr: string;
  titleEn: string;
  descriptionTr: string;
  descriptionEn: string;
  target: number;
  progress: number;
  reward: BountyRewardBundle;
  claimed: boolean;
}

export interface QuestBountyItem {
  id: string;
  kind: BountyObjectiveKind;
  titleTr: string;
  titleEn: string;
  descriptionTr: string;
  descriptionEn: string;
  tier: number; // 1..MAX_QUEST_BOUNTY_TIER
  maxTier: number;
  target: number;
  progress: number;
  reward: BountyRewardBundle;
  completedMax: boolean;
}

export interface RareMaterialForgeRecipe {
  id: string;
  titleTr: string;
  titleEn: string;
  descriptionTr: string;
  descriptionEn: string;
  cost: Partial<Record<RareMaterialId, number>>;
  reward: {
    tl: number;
    coins: number;
    bossCores: number;
    seasonXp: number;
  };
  accentHex: string;
}

export interface BountyBoardState {
  dateKey: string;
  dailyMissions: DailyMissionItem[];
  dailyBonusClaimed: boolean;
  freeRerollsLeft: number;
  rerollCountToday: number;
  questBounties: QuestBountyItem[];
  rareMaterials: RareMaterialInventory;
  totalDailyCompleted: number;
  totalQuestsCompleted: number;
  totalTlEarnedFromBoard: number;
  totalRareMaterialsEarned: number;
}

export interface BountyClaimResult {
  ok: boolean;
  reason?: 'not_found' | 'already_claimed' | 'not_ready' | 'insufficient_coins' | 'insufficient_materials';
  state: BountyBoardState;
  payout: BountyRewardBundle;
  coinsSpent?: number;
}

export const DAILY_MISSION_COUNT = 4;
export const DAILY_FREE_REROLLS = 1;
export const DAILY_PAID_REROLL_COINS = 120;
export const MAX_QUEST_BOUNTY_TIER = 5;

export const DAILY_ALL_CLEAR_REWARD: BountyRewardBundle = {
  tl: 40,
  coins: 450,
  bossCores: 2,
  seasonXp: 160,
  materials: {
    titanium_alloy: 2,
    bio_catalyst: 2,
    plasma_cell: 2,
  },
};

export const RARE_MATERIAL_FORGE_RECIPES: readonly RareMaterialForgeRecipe[] = [
  {
    id: 'forge_tl_voucher',
    titleTr: 'Karaborsa TL Bozdurma',
    titleEn: 'Black-Market TL Exchange',
    descriptionTr: '2 Titanyum Alaşım ve 1 Biyo-Katalizör karşılığında anında +25 ₺ kazan.',
    descriptionEn: 'Exchange 2 Titanium Alloy and 1 Bio-Catalyst for an instant +25 ₺ payout.',
    cost: {
      titanium_alloy: 2,
      bio_catalyst: 1,
    },
    reward: {
      tl: 25,
      coins: 0,
      bossCores: 0,
      seasonXp: 35,
    },
    accentHex: '#66D9C3',
  },
  {
    id: 'forge_boss_cores',
    titleTr: 'Efsanevi Çekirdek Sentezi',
    titleEn: 'Legendary Core Synthesis',
    descriptionTr: 'Nadir parçaları birleştirerek silah evrimi için +2 Boss Çekirdeği üret.',
    descriptionEn: 'Fuse rare salvage into +2 Boss Cores for Legendary weapon evolution.',
    cost: {
      titanium_alloy: 2,
      bio_catalyst: 2,
      plasma_cell: 1,
    },
    reward: {
      tl: 0,
      coins: 0,
      bossCores: 2,
      seasonXp: 60,
    },
    accentHex: '#FF7465',
  },
  {
    id: 'forge_coin_vault',
    titleTr: 'Zırhlı Coin Sevkiyatı',
    titleEn: 'Armored Coin Shipment',
    descriptionTr: '2 Biyo-Katalizör ve 1 Plazma Hücresi karşılığında kasana +800 Coin ekle.',
    descriptionEn: 'Refine 2 Bio-Catalyst and 1 Plasma Cell into +800 Coin Vault funds.',
    cost: {
      bio_catalyst: 2,
      plasma_cell: 1,
    },
    reward: {
      tl: 0,
      coins: 800,
      bossCores: 0,
      seasonXp: 45,
    },
    accentHex: '#FFC461',
  },
  {
    id: 'forge_tl_jackpot',
    titleTr: 'Yüksek Değerli TL Sandığı',
    titleEn: 'High-Value TL Lockbox',
    descriptionTr: 'Üç nadir malzemeyi rafine ederek +95 ₺ Bonus TL ve +1 Boss Çekirdeği elde et.',
    descriptionEn: 'Refine all three rare materials for +95 ₺ Bonus TL and +1 Boss Core.',
    cost: {
      titanium_alloy: 3,
      bio_catalyst: 3,
      plasma_cell: 2,
    },
    reward: {
      tl: 95,
      coins: 250,
      bossCores: 1,
      seasonXp: 120,
    },
    accentHex: '#FFC461',
  },
];

interface DailyMissionTemplate {
  templateId: string;
  kind: BountyObjectiveKind;
  difficulty: BountyDifficultyTier;
  titleTr: string;
  titleEn: string;
  descriptionTr: string;
  descriptionEn: string;
  target: number;
  reward: BountyRewardBundle;
}

const DAILY_MISSION_POOL: readonly DailyMissionTemplate[] = [
  {
    templateId: 'daily_kill_45',
    kind: 'kill_zombies',
    difficulty: 'bronze',
    titleTr: 'Sokak Temizliği',
    titleEn: 'Street Sweep',
    descriptionTr: 'Herhangi bir haritada 45 zombi avla.',
    descriptionEn: 'Eliminate 45 zombies on any map.',
    target: 45,
    reward: {
      tl: 14,
      coins: 140,
      bossCores: 0,
      seasonXp: 50,
      materials: { titanium_alloy: 2 },
    },
  },
  {
    templateId: 'daily_kill_110',
    kind: 'kill_zombies',
    difficulty: 'silver',
    titleTr: 'Sürü Kırıcı',
    titleEn: 'Horde Breaker',
    descriptionTr: 'Toplam 110 zombi indirerek karantina hattını aç.',
    descriptionEn: 'Eliminate 110 zombies to clear the quarantine line.',
    target: 110,
    reward: {
      tl: 24,
      coins: 220,
      bossCores: 0,
      seasonXp: 75,
      materials: { titanium_alloy: 2, bio_catalyst: 1 },
    },
  },
  {
    templateId: 'daily_special_10',
    kind: 'kill_specials',
    difficulty: 'silver',
    titleTr: 'Mutant İmhası',
    titleEn: 'Mutant Purge',
    descriptionTr: '10 özel enfekte (Brute, Spitter veya Patron) yok et.',
    descriptionEn: 'Eliminate 10 special infected (Brute, Spitter, or Boss).',
    target: 10,
    reward: {
      tl: 22,
      coins: 180,
      bossCores: 0,
      seasonXp: 70,
      materials: { bio_catalyst: 2 },
    },
  },
  {
    templateId: 'daily_special_22',
    kind: 'kill_specials',
    difficulty: 'gold',
    titleTr: 'Ağır Zırh Avcısı',
    titleEn: 'Heavy Armor Hunter',
    descriptionTr: '22 elit veya patron enfekte temizle.',
    descriptionEn: 'Take down 22 elite or boss infected.',
    target: 22,
    reward: {
      tl: 32,
      coins: 260,
      bossCores: 1,
      seasonXp: 95,
      materials: { bio_catalyst: 2, plasma_cell: 1 },
    },
  },
  {
    templateId: 'daily_boss_1',
    kind: 'kill_bosses',
    difficulty: 'gold',
    titleTr: 'Alfa Kelle Ödülü',
    titleEn: 'Alpha Headhunt',
    descriptionTr: '1 harita patronunu devir.',
    descriptionEn: 'Defeat 1 map boss.',
    target: 1,
    reward: {
      tl: 30,
      coins: 240,
      bossCores: 1,
      seasonXp: 90,
      materials: { plasma_cell: 2 },
    },
  },
  {
    templateId: 'daily_waves_2',
    kind: 'clear_waves',
    difficulty: 'bronze',
    titleTr: 'Gece Nöbeti',
    titleEn: 'Night Watch',
    descriptionTr: '2 dalgayı hayatta kalarak tamamla.',
    descriptionEn: 'Survive and clear 2 waves.',
    target: 2,
    reward: {
      tl: 15,
      coins: 150,
      bossCores: 0,
      seasonXp: 55,
      materials: { titanium_alloy: 1, bio_catalyst: 1 },
    },
  },
  {
    templateId: 'daily_waves_4',
    kind: 'clear_waves',
    difficulty: 'silver',
    titleTr: 'Kuşatma Dayanımı',
    titleEn: 'Siege Endurance',
    descriptionTr: 'Toplam 4 dalga temizle.',
    descriptionEn: 'Clear a total of 4 waves.',
    target: 4,
    reward: {
      tl: 26,
      coins: 240,
      bossCores: 0,
      seasonXp: 80,
      materials: { titanium_alloy: 2, plasma_cell: 1 },
    },
  },
  {
    templateId: 'daily_field_bounty_1',
    kind: 'complete_field_bounties',
    difficulty: 'silver',
    titleTr: 'Saha Sözleşmesi',
    titleEn: 'Field Contract',
    descriptionTr: 'Oyun içi 1 süreli Saha Ödülü kontratını tamamla.',
    descriptionEn: 'Complete 1 timed in-run Field Bounty contract.',
    target: 1,
    reward: {
      tl: 20,
      coins: 175,
      bossCores: 0,
      seasonXp: 65,
      materials: { bio_catalyst: 1, plasma_cell: 1 },
    },
  },
  {
    templateId: 'daily_field_bounty_3',
    kind: 'complete_field_bounties',
    difficulty: 'gold',
    titleTr: 'Usta Ödül Avcısı',
    titleEn: 'Master Bounty Hunter',
    descriptionTr: '3 Saha Ödülü kontratını başarıyla bitir.',
    descriptionEn: 'Finish 3 in-run Field Bounty contracts.',
    target: 3,
    reward: {
      tl: 34,
      coins: 290,
      bossCores: 1,
      seasonXp: 100,
      materials: { titanium_alloy: 2, plasma_cell: 2 },
    },
  },
  {
    templateId: 'daily_houses_2',
    kind: 'explore_houses',
    difficulty: 'bronze',
    titleTr: 'Güvenli Ev Keşfi',
    titleEn: 'Safe House Recon',
    descriptionTr: 'Haritada 2 ev veya sığınak içini keşfet.',
    descriptionEn: 'Explore 2 houses or safe interiors on the map.',
    target: 2,
    reward: {
      tl: 16,
      coins: 160,
      bossCores: 0,
      seasonXp: 55,
      materials: { titanium_alloy: 2 },
    },
  },
  {
    templateId: 'daily_score_2500',
    kind: 'score_points',
    difficulty: 'silver',
    titleTr: 'Yüksek Gerilim Skoru',
    titleEn: 'High-Voltage Score',
    descriptionTr: 'Seferlerde toplam 2.500 skor puanı topla.',
    descriptionEn: 'Accumulate 2,500 score points across runs.',
    target: 2500,
    reward: {
      tl: 18,
      coins: 180,
      bossCores: 0,
      seasonXp: 60,
      materials: { titanium_alloy: 1, bio_catalyst: 2 },
    },
  },
  {
    templateId: 'daily_runs_2',
    kind: 'complete_runs',
    difficulty: 'bronze',
    titleTr: 'Sahaya Çıkış',
    titleEn: 'Active Deployment',
    descriptionTr: '2 sefer tamamla (tahliye veya oyun sonu).',
    descriptionEn: 'Complete 2 runs (extraction or game over).',
    target: 2,
    reward: {
      tl: 14,
      coins: 150,
      bossCores: 0,
      seasonXp: 50,
      materials: { bio_catalyst: 1, plasma_cell: 1 },
    },
  },
];

interface QuestBountyBlueprint {
  id: string;
  kind: BountyObjectiveKind;
  titleTr: string;
  titleEn: string;
  descriptionTr: (target: number) => string;
  descriptionEn: (target: number) => string;
  tierTargets: readonly [number, number, number, number, number];
  tierRewards: readonly [
    BountyRewardBundle,
    BountyRewardBundle,
    BountyRewardBundle,
    BountyRewardBundle,
    BountyRewardBundle,
  ];
}

const QUEST_BOUNTY_BLUEPRINTS: readonly QuestBountyBlueprint[] = [
  {
    id: 'quest_swarm_purge',
    kind: 'kill_zombies',
    titleTr: 'Karantina İmha Emri',
    titleEn: 'Quarantine Purge Warrant',
    descriptionTr: (n) => `Toplam ${n} zombi avlayarak bölgeyi temizle.`,
    descriptionEn: (n) => `Eliminate ${n} zombies to purge the sector.`,
    tierTargets: [75, 180, 350, 600, 1000],
    tierRewards: [
      { tl: 22, coins: 220, bossCores: 0, seasonXp: 80, materials: { titanium_alloy: 2, bio_catalyst: 1 } },
      { tl: 40, coins: 380, bossCores: 1, seasonXp: 120, materials: { titanium_alloy: 3, bio_catalyst: 2 } },
      { tl: 65, coins: 580, bossCores: 1, seasonXp: 170, materials: { titanium_alloy: 4, bio_catalyst: 2, plasma_cell: 1 } },
      { tl: 95, coins: 820, bossCores: 2, seasonXp: 230, materials: { titanium_alloy: 5, bio_catalyst: 3, plasma_cell: 2 } },
      { tl: 140, coins: 1200, bossCores: 3, seasonXp: 320, materials: { titanium_alloy: 6, bio_catalyst: 4, plasma_cell: 3 } },
    ],
  },
  {
    id: 'quest_boss_headhunt',
    kind: 'kill_bosses',
    titleTr: 'Patron Kellesi İlanı',
    titleEn: 'Apex Boss Headhunt',
    descriptionTr: (n) => `${n} harita patronunu devir ve çekirdeklerini teslim et.`,
    descriptionEn: (n) => `Defeat ${n} map bosses and turn in their cores.`,
    tierTargets: [1, 2, 4, 7, 12],
    tierRewards: [
      { tl: 45, coins: 350, bossCores: 1, seasonXp: 130, materials: { plasma_cell: 2, bio_catalyst: 1 } },
      { tl: 75, coins: 550, bossCores: 2, seasonXp: 185, materials: { plasma_cell: 3, bio_catalyst: 2 } },
      { tl: 115, coins: 800, bossCores: 2, seasonXp: 250, materials: { plasma_cell: 4, bio_catalyst: 3, titanium_alloy: 2 } },
      { tl: 165, coins: 1150, bossCores: 3, seasonXp: 340, materials: { plasma_cell: 5, bio_catalyst: 4, titanium_alloy: 3 } },
      { tl: 240, coins: 1600, bossCores: 5, seasonXp: 480, materials: { plasma_cell: 7, bio_catalyst: 5, titanium_alloy: 5 } },
    ],
  },
  {
    id: 'quest_elite_exterminator',
    kind: 'kill_specials',
    titleTr: 'Elit Mutant Sözleşmesi',
    titleEn: 'Elite Mutant Contract',
    descriptionTr: (n) => `${n} özel enfekte (Brute, Spitter veya Patron) etkisiz hale getir.`,
    descriptionEn: (n) => `Neutralize ${n} special infected (Brute, Spitter, or Boss).`,
    tierTargets: [15, 35, 70, 125, 220],
    tierRewards: [
      { tl: 28, coins: 260, bossCores: 0, seasonXp: 95, materials: { bio_catalyst: 3 } },
      { tl: 50, coins: 430, bossCores: 1, seasonXp: 140, materials: { bio_catalyst: 4, plasma_cell: 1 } },
      { tl: 80, coins: 650, bossCores: 1, seasonXp: 200, materials: { bio_catalyst: 5, plasma_cell: 2 } },
      { tl: 115, coins: 920, bossCores: 2, seasonXp: 270, materials: { bio_catalyst: 6, plasma_cell: 3, titanium_alloy: 2 } },
      { tl: 165, coins: 1350, bossCores: 3, seasonXp: 360, materials: { bio_catalyst: 8, plasma_cell: 4, titanium_alloy: 4 } },
    ],
  },
  {
    id: 'quest_wave_warden',
    kind: 'clear_waves',
    titleTr: 'Cephe Hattı Muhafızı',
    titleEn: 'Frontline Wave Warden',
    descriptionTr: (n) => `Toplam ${n} zombi dalgasını kırarak hayatta kal.`,
    descriptionEn: (n) => `Survive and break ${n} total zombie waves.`,
    tierTargets: [3, 7, 14, 24, 40],
    tierRewards: [
      { tl: 24, coins: 240, bossCores: 0, seasonXp: 85, materials: { titanium_alloy: 3 } },
      { tl: 44, coins: 400, bossCores: 1, seasonXp: 130, materials: { titanium_alloy: 4, bio_catalyst: 2 } },
      { tl: 70, coins: 600, bossCores: 1, seasonXp: 185, materials: { titanium_alloy: 5, bio_catalyst: 3, plasma_cell: 1 } },
      { tl: 105, coins: 860, bossCores: 2, seasonXp: 255, materials: { titanium_alloy: 6, bio_catalyst: 4, plasma_cell: 2 } },
      { tl: 150, coins: 1250, bossCores: 3, seasonXp: 350, materials: { titanium_alloy: 8, bio_catalyst: 5, plasma_cell: 3 } },
    ],
  },
  {
    id: 'quest_field_mercenary',
    kind: 'complete_field_bounties',
    titleTr: 'Saha Paralı Askeri',
    titleEn: 'Field Mercenary Syndicate',
    descriptionTr: (n) => `Arena içinde ${n} süreli Saha Ödülü görevini tamamla.`,
    descriptionEn: (n) => `Complete ${n} timed Field Bounty objectives in the arena.`,
    tierTargets: [2, 5, 10, 18, 30],
    tierRewards: [
      { tl: 32, coins: 300, bossCores: 1, seasonXp: 105, materials: { titanium_alloy: 2, plasma_cell: 1 } },
      { tl: 56, coins: 480, bossCores: 1, seasonXp: 155, materials: { titanium_alloy: 3, bio_catalyst: 2, plasma_cell: 2 } },
      { tl: 88, coins: 720, bossCores: 2, seasonXp: 220, materials: { titanium_alloy: 4, bio_catalyst: 3, plasma_cell: 2 } },
      { tl: 125, coins: 1000, bossCores: 2, seasonXp: 295, materials: { titanium_alloy: 5, bio_catalyst: 4, plasma_cell: 3 } },
      { tl: 180, coins: 1450, bossCores: 4, seasonXp: 400, materials: { titanium_alloy: 6, bio_catalyst: 5, plasma_cell: 5 } },
    ],
  },
  {
    id: 'quest_urban_scavenger',
    kind: 'explore_houses',
    titleTr: 'Şehir Yağma Ekibi',
    titleEn: 'Urban Scavenger Corps',
    descriptionTr: (n) => `${n} terk edilmiş ev veya sığınak içini araştır.`,
    descriptionEn: (n) => `Scout and loot ${n} abandoned houses or safe interiors.`,
    tierTargets: [3, 7, 13, 22, 35],
    tierRewards: [
      { tl: 25, coins: 260, bossCores: 0, seasonXp: 90, materials: { titanium_alloy: 2, bio_catalyst: 2 } },
      { tl: 46, coins: 420, bossCores: 1, seasonXp: 135, materials: { titanium_alloy: 3, bio_catalyst: 3 } },
      { tl: 72, coins: 640, bossCores: 1, seasonXp: 190, materials: { titanium_alloy: 4, bio_catalyst: 3, plasma_cell: 2 } },
      { tl: 108, coins: 900, bossCores: 2, seasonXp: 260, materials: { titanium_alloy: 5, bio_catalyst: 4, plasma_cell: 2 } },
      { tl: 155, coins: 1300, bossCores: 3, seasonXp: 350, materials: { titanium_alloy: 7, bio_catalyst: 6, plasma_cell: 3 } },
    ],
  },
];

function emptyRewardBundle(): BountyRewardBundle {
  return { tl: 0, coins: 0, bossCores: 0, seasonXp: 0, materials: {} };
}

function emptyRareMaterials(): RareMaterialInventory {
  return {
    titanium_alloy: 0,
    bio_catalyst: 0,
    plasma_cell: 0,
  };
}

function cloneReward(r: BountyRewardBundle): BountyRewardBundle {
  return {
    tl: r.tl,
    coins: r.coins,
    bossCores: r.bossCores,
    seasonXp: r.seasonXp,
    materials: { ...r.materials },
  };
}

function countRewardMaterials(materials: Partial<Record<RareMaterialId, number>>): number {
  return RARE_MATERIAL_IDS.reduce((acc, id) => acc + Math.max(0, Math.floor(materials[id] ?? 0)), 0);
}

function addRareMaterials(
  inv: RareMaterialInventory,
  delta: Partial<Record<RareMaterialId, number>>
): RareMaterialInventory {
  return {
    titanium_alloy: inv.titanium_alloy + Math.max(0, Math.floor(delta.titanium_alloy ?? 0)),
    bio_catalyst: inv.bio_catalyst + Math.max(0, Math.floor(delta.bio_catalyst ?? 0)),
    plasma_cell: inv.plasma_cell + Math.max(0, Math.floor(delta.plasma_cell ?? 0)),
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getUtcDateKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMsUntilNextUtcReset(nowMs: number = Date.now()): number {
  const d = new Date(nowMs);
  const nextMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0, 0);
  return Math.max(0, nextMidnight - nowMs);
}

export function formatResetCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildDailyMissionFromTemplate(
  dateKey: string,
  slotIndex: number,
  tpl: DailyMissionTemplate,
  suffix = ''
): DailyMissionItem {
  return {
    id: `${dateKey}_slot${slotIndex}_${tpl.templateId}${suffix}`,
    templateId: tpl.templateId,
    kind: tpl.kind,
    difficulty: tpl.difficulty,
    titleTr: tpl.titleTr,
    titleEn: tpl.titleEn,
    descriptionTr: tpl.descriptionTr,
    descriptionEn: tpl.descriptionEn,
    target: tpl.target,
    progress: 0,
    reward: cloneReward(tpl.reward),
    claimed: false,
  };
}

export function generateDailyMissionsForDate(dateKey: string): DailyMissionItem[] {
  const rng = createSeededRng(hashSeed(`zomshot_daily_bounty_${dateKey}`));
  const pool = [...DAILY_MISSION_POOL];

  // Deterministic Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  const chosen: DailyMissionTemplate[] = [];
  const usedKinds = new Set<BountyObjectiveKind>();

  // Ensure first pass picks 4 distinct objective kinds
  for (const tpl of pool) {
    if (chosen.length >= DAILY_MISSION_COUNT) break;
    if (usedKinds.has(tpl.kind)) continue;
    usedKinds.add(tpl.kind);
    chosen.push(tpl);
  }

  // Fallback fill if pool ever had fewer kinds
  for (const tpl of pool) {
    if (chosen.length >= DAILY_MISSION_COUNT) break;
    if (chosen.some((c) => c.templateId === tpl.templateId)) continue;
    chosen.push(tpl);
  }

  return chosen.map((tpl, idx) => buildDailyMissionFromTemplate(dateKey, idx, tpl));
}

function buildQuestBountyForTier(
  bp: QuestBountyBlueprint,
  tier: number,
  progress = 0,
  completedMax = false
): QuestBountyItem {
  const clampedTier = Math.max(1, Math.min(MAX_QUEST_BOUNTY_TIER, Math.floor(tier)));
  const idx = clampedTier - 1;
  const target = bp.tierTargets[idx];
  const reward = cloneReward(bp.tierRewards[idx]);
  return {
    id: bp.id,
    kind: bp.kind,
    titleTr: bp.titleTr,
    titleEn: bp.titleEn,
    descriptionTr: bp.descriptionTr(target),
    descriptionEn: bp.descriptionEn(target),
    tier: clampedTier,
    maxTier: MAX_QUEST_BOUNTY_TIER,
    target,
    progress: Math.max(0, Math.min(target, Math.floor(progress))),
    reward,
    completedMax,
  };
}

export function createInitialQuestBounties(): QuestBountyItem[] {
  return QUEST_BOUNTY_BLUEPRINTS.map((bp) => buildQuestBountyForTier(bp, 1, 0, false));
}

export function createInitialBountyBoardState(nowMs: number = Date.now()): BountyBoardState {
  const dateKey = getUtcDateKey(nowMs);
  return {
    dateKey,
    dailyMissions: generateDailyMissionsForDate(dateKey),
    dailyBonusClaimed: false,
    freeRerollsLeft: DAILY_FREE_REROLLS,
    rerollCountToday: 0,
    questBounties: createInitialQuestBounties(),
    rareMaterials: emptyRareMaterials(),
    totalDailyCompleted: 0,
    totalQuestsCompleted: 0,
    totalTlEarnedFromBoard: 0,
    totalRareMaterialsEarned: 0,
  };
}

export function syncBountyBoardDailyReset(
  state: BountyBoardState,
  nowMs: number = Date.now()
): BountyBoardState {
  const currentKey = getUtcDateKey(nowMs);
  if (state.dateKey === currentKey && state.dailyMissions.length === DAILY_MISSION_COUNT) {
    return state;
  }
  return {
    ...state,
    dateKey: currentKey,
    dailyMissions: generateDailyMissionsForDate(currentKey),
    dailyBonusClaimed: false,
    freeRerollsLeft: DAILY_FREE_REROLLS,
    rerollCountToday: 0,
  };
}

export function sanitizeBountyBoardState(
  raw: unknown,
  nowMs: number = Date.now()
): BountyBoardState {
  const fallback = createInitialBountyBoardState(nowMs);
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const rawMats = (obj.rareMaterials && typeof obj.rareMaterials === 'object'
    ? (obj.rareMaterials as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const rareMaterials: RareMaterialInventory = {
    titanium_alloy: Math.max(0, Math.floor(Number(rawMats.titanium_alloy) || 0)),
    bio_catalyst: Math.max(0, Math.floor(Number(rawMats.bio_catalyst) || 0)),
    plasma_cell: Math.max(0, Math.floor(Number(rawMats.plasma_cell) || 0)),
  };

  const rawQuests = Array.isArray(obj.questBounties) ? obj.questBounties : [];
  const questMap = new Map<string, Record<string, unknown>>();
  for (const item of rawQuests) {
    if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
      questMap.set((item as { id: string }).id, item as Record<string, unknown>);
    }
  }
  const questBounties = QUEST_BOUNTY_BLUEPRINTS.map((bp) => {
    const saved = questMap.get(bp.id);
    if (!saved) return buildQuestBountyForTier(bp, 1, 0, false);
    const tier = Math.max(1, Math.min(MAX_QUEST_BOUNTY_TIER, Math.floor(Number(saved.tier) || 1)));
    const progress = Math.max(0, Math.floor(Number(saved.progress) || 0));
    const completedMax = Boolean(saved.completedMax) && tier >= MAX_QUEST_BOUNTY_TIER;
    return buildQuestBountyForTier(bp, tier, progress, completedMax);
  });

  const savedDateKey = typeof obj.dateKey === 'string' ? obj.dateKey : '';
  const currentDateKey = getUtcDateKey(nowMs);
  const sameDay = savedDateKey === currentDateKey;

  let dailyMissions: DailyMissionItem[];
  if (sameDay && Array.isArray(obj.dailyMissions) && obj.dailyMissions.length === DAILY_MISSION_COUNT) {
    const tplById = new Map(DAILY_MISSION_POOL.map((t) => [t.templateId, t]));
    const parsed: DailyMissionItem[] = [];
    for (let i = 0; i < obj.dailyMissions.length; i += 1) {
      const m = obj.dailyMissions[i] as Record<string, unknown> | null;
      const tplId = m && typeof m.templateId === 'string' ? m.templateId : '';
      const tpl = tplById.get(tplId);
      if (!m || !tpl) {
        parsed.length = 0;
        break;
      }
      const id = typeof m.id === 'string' && m.id.length > 0 ? m.id : `${currentDateKey}_slot${i}_${tpl.templateId}`;
      const progress = Math.max(0, Math.min(tpl.target, Math.floor(Number(m.progress) || 0)));
      const claimed = Boolean(m.claimed);
      parsed.push({
        id,
        templateId: tpl.templateId,
        kind: tpl.kind,
        difficulty: tpl.difficulty,
        titleTr: tpl.titleTr,
        titleEn: tpl.titleEn,
        descriptionTr: tpl.descriptionTr,
        descriptionEn: tpl.descriptionEn,
        target: tpl.target,
        progress: claimed ? tpl.target : progress,
        reward: cloneReward(tpl.reward),
        claimed,
      });
    }
    dailyMissions = parsed.length === DAILY_MISSION_COUNT ? parsed : generateDailyMissionsForDate(currentDateKey);
  } else {
    dailyMissions = generateDailyMissionsForDate(currentDateKey);
  }

  return {
    dateKey: currentDateKey,
    dailyMissions,
    dailyBonusClaimed: sameDay ? Boolean(obj.dailyBonusClaimed) : false,
    freeRerollsLeft: sameDay
      ? Math.max(0, Math.min(DAILY_FREE_REROLLS, Math.floor(Number(obj.freeRerollsLeft) ?? DAILY_FREE_REROLLS)))
      : DAILY_FREE_REROLLS,
    rerollCountToday: sameDay ? Math.max(0, Math.floor(Number(obj.rerollCountToday) || 0)) : 0,
    questBounties,
    rareMaterials,
    totalDailyCompleted: Math.max(0, Math.floor(Number(obj.totalDailyCompleted) || 0)),
    totalQuestsCompleted: Math.max(0, Math.floor(Number(obj.totalQuestsCompleted) || 0)),
    totalTlEarnedFromBoard: Math.max(0, Math.floor(Number(obj.totalTlEarnedFromBoard) || 0)),
    totalRareMaterialsEarned: Math.max(0, Math.floor(Number(obj.totalRareMaterialsEarned) || 0)),
  };
}

export function loadBountyBoardState(nowMs: number = Date.now()): BountyBoardState {
  try {
    const raw = getScopedStorageItem(BOUNTY_BOARD_STORAGE_KEY);
    if (!raw) return createInitialBountyBoardState(nowMs);
    return sanitizeBountyBoardState(JSON.parse(raw), nowMs);
  } catch {
    return createInitialBountyBoardState(nowMs);
  }
}

export function saveBountyBoardState(state: BountyBoardState): void {
  try {
    setScopedStorageItem(BOUNTY_BOARD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function recordBountyBoardProgress(
  state: BountyBoardState,
  kind: BountyObjectiveKind,
  delta: number,
  nowMs: number = Date.now()
): BountyBoardState {
  const safeDelta = Math.floor(delta);
  if (!Number.isFinite(safeDelta) || safeDelta <= 0) return state;

  const synced = syncBountyBoardDailyReset(state, nowMs);
  let changed = synced !== state;

  const nextDaily = synced.dailyMissions.map((mission) => {
    if (mission.claimed || mission.kind !== kind || mission.progress >= mission.target) {
      return mission;
    }
    const nextProgress = Math.min(mission.target, mission.progress + safeDelta);
    if (nextProgress === mission.progress) return mission;
    changed = true;
    return { ...mission, progress: nextProgress };
  });

  const nextQuests = synced.questBounties.map((quest) => {
    if (quest.completedMax || quest.kind !== kind || quest.progress >= quest.target) {
      return quest;
    }
    const nextProgress = Math.min(quest.target, quest.progress + safeDelta);
    if (nextProgress === quest.progress) return quest;
    changed = true;
    return { ...quest, progress: nextProgress };
  });

  if (!changed) return state;
  return {
    ...synced,
    dailyMissions: nextDaily,
    questBounties: nextQuests,
  };
}

export function claimDailyMissionReward(
  state: BountyBoardState,
  missionId: string,
  nowMs: number = Date.now()
): BountyClaimResult {
  const synced = syncBountyBoardDailyReset(state, nowMs);
  const idx = synced.dailyMissions.findIndex((m) => m.id === missionId);
  if (idx === -1) {
    return { ok: false, reason: 'not_found', state: synced, payout: emptyRewardBundle() };
  }
  const mission = synced.dailyMissions[idx];
  if (mission.claimed) {
    return { ok: false, reason: 'already_claimed', state: synced, payout: emptyRewardBundle() };
  }
  if (mission.progress < mission.target) {
    return { ok: false, reason: 'not_ready', state: synced, payout: emptyRewardBundle() };
  }

  const payout = cloneReward(mission.reward);
  const nextDaily = synced.dailyMissions.map((m, i) =>
    i === idx ? { ...m, progress: m.target, claimed: true } : m
  );
  const nextMaterials = addRareMaterials(synced.rareMaterials, payout.materials);
  const gainedMaterialsCount = countRewardMaterials(payout.materials);

  const nextState: BountyBoardState = {
    ...synced,
    dailyMissions: nextDaily,
    rareMaterials: nextMaterials,
    totalDailyCompleted: synced.totalDailyCompleted + 1,
    totalTlEarnedFromBoard: synced.totalTlEarnedFromBoard + payout.tl,
    totalRareMaterialsEarned: synced.totalRareMaterialsEarned + gainedMaterialsCount,
  };

  return { ok: true, state: nextState, payout };
}

export function isDailyAllClearReady(state: BountyBoardState): boolean {
  return (
    !state.dailyBonusClaimed &&
    state.dailyMissions.length === DAILY_MISSION_COUNT &&
    state.dailyMissions.every((m) => m.claimed)
  );
}

export function claimDailyAllClearBonus(
  state: BountyBoardState,
  nowMs: number = Date.now()
): BountyClaimResult {
  const synced = syncBountyBoardDailyReset(state, nowMs);
  if (synced.dailyBonusClaimed) {
    return { ok: false, reason: 'already_claimed', state: synced, payout: emptyRewardBundle() };
  }
  if (!isDailyAllClearReady(synced)) {
    return { ok: false, reason: 'not_ready', state: synced, payout: emptyRewardBundle() };
  }

  const payout = cloneReward(DAILY_ALL_CLEAR_REWARD);
  const nextMaterials = addRareMaterials(synced.rareMaterials, payout.materials);
  const gainedMaterialsCount = countRewardMaterials(payout.materials);

  const nextState: BountyBoardState = {
    ...synced,
    dailyBonusClaimed: true,
    rareMaterials: nextMaterials,
    totalTlEarnedFromBoard: synced.totalTlEarnedFromBoard + payout.tl,
    totalRareMaterialsEarned: synced.totalRareMaterialsEarned + gainedMaterialsCount,
  };

  return { ok: true, state: nextState, payout };
}

export function claimQuestBountyReward(
  state: BountyBoardState,
  questId: string,
  nowMs: number = Date.now()
): BountyClaimResult {
  const synced = syncBountyBoardDailyReset(state, nowMs);
  const idx = synced.questBounties.findIndex((q) => q.id === questId);
  if (idx === -1) {
    return { ok: false, reason: 'not_found', state: synced, payout: emptyRewardBundle() };
  }
  const quest = synced.questBounties[idx];
  if (quest.completedMax) {
    return { ok: false, reason: 'already_claimed', state: synced, payout: emptyRewardBundle() };
  }
  if (quest.progress < quest.target) {
    return { ok: false, reason: 'not_ready', state: synced, payout: emptyRewardBundle() };
  }

  const blueprint = QUEST_BOUNTY_BLUEPRINTS.find((bp) => bp.id === quest.id);
  if (!blueprint) {
    return { ok: false, reason: 'not_found', state: synced, payout: emptyRewardBundle() };
  }

  const payout = cloneReward(quest.reward);
  const nextMaterials = addRareMaterials(synced.rareMaterials, payout.materials);
  const gainedMaterialsCount = countRewardMaterials(payout.materials);

  const isFinalTier = quest.tier >= quest.maxTier;
  const nextQuest = isFinalTier
    ? buildQuestBountyForTier(blueprint, quest.maxTier, quest.target, true)
    : buildQuestBountyForTier(blueprint, quest.tier + 1, 0, false);

  const nextQuests = synced.questBounties.map((q, i) => (i === idx ? nextQuest : q));

  const nextState: BountyBoardState = {
    ...synced,
    questBounties: nextQuests,
    rareMaterials: nextMaterials,
    totalQuestsCompleted: synced.totalQuestsCompleted + 1,
    totalTlEarnedFromBoard: synced.totalTlEarnedFromBoard + payout.tl,
    totalRareMaterialsEarned: synced.totalRareMaterialsEarned + gainedMaterialsCount,
  };

  return { ok: true, state: nextState, payout };
}

export function rerollDailyMission(
  state: BountyBoardState,
  missionId: string,
  availableCoins: number,
  nowMs: number = Date.now()
): BountyClaimResult {
  const synced = syncBountyBoardDailyReset(state, nowMs);
  const idx = synced.dailyMissions.findIndex((m) => m.id === missionId);
  if (idx === -1) {
    return { ok: false, reason: 'not_found', state: synced, payout: emptyRewardBundle() };
  }
  const targetMission = synced.dailyMissions[idx];
  if (targetMission.claimed) {
    return { ok: false, reason: 'already_claimed', state: synced, payout: emptyRewardBundle() };
  }

  const useFreeReroll = synced.freeRerollsLeft > 0;
  const coinCost = useFreeReroll ? 0 : DAILY_PAID_REROLL_COINS;
  if (!useFreeReroll && availableCoins < coinCost) {
    return { ok: false, reason: 'insufficient_coins', state: synced, payout: emptyRewardBundle() };
  }

  const otherKinds = new Set(
    synced.dailyMissions.filter((_, i) => i !== idx).map((m) => m.kind)
  );
  const activeTemplateIds = new Set(synced.dailyMissions.map((m) => m.templateId));

  // Prefer a fresh template with an unused objective kind and different templateId
  let candidates = DAILY_MISSION_POOL.filter(
    (tpl) => !otherKinds.has(tpl.kind) && !activeTemplateIds.has(tpl.templateId)
  );
  if (candidates.length === 0) {
    candidates = DAILY_MISSION_POOL.filter((tpl) => !activeTemplateIds.has(tpl.templateId));
  }
  if (candidates.length === 0) {
    candidates = [...DAILY_MISSION_POOL];
  }

  const nextRerollCount = synced.rerollCountToday + 1;
  const pickIdx =
    hashSeed(`zomshot_reroll_${synced.dateKey}_${idx}_${nextRerollCount}_${targetMission.templateId}`) %
    candidates.length;
  const chosenTpl = candidates[pickIdx];
  const replacement = buildDailyMissionFromTemplate(
    synced.dateKey,
    idx,
    chosenTpl,
    `_r${nextRerollCount}`
  );

  const nextDaily = synced.dailyMissions.map((m, i) => (i === idx ? replacement : m));

  const nextState: BountyBoardState = {
    ...synced,
    dailyMissions: nextDaily,
    freeRerollsLeft: useFreeReroll ? synced.freeRerollsLeft - 1 : synced.freeRerollsLeft,
    rerollCountToday: nextRerollCount,
  };

  return {
    ok: true,
    state: nextState,
    payout: emptyRewardBundle(),
    coinsSpent: coinCost,
  };
}

export function canCraftForgeRecipe(
  materials: RareMaterialInventory,
  recipe: RareMaterialForgeRecipe
): boolean {
  return RARE_MATERIAL_IDS.every((id) => materials[id] >= (recipe.cost[id] ?? 0));
}

export function craftRareMaterialRecipe(
  state: BountyBoardState,
  recipeId: string,
  nowMs: number = Date.now()
): BountyClaimResult {
  const synced = syncBountyBoardDailyReset(state, nowMs);
  const recipe = RARE_MATERIAL_FORGE_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) {
    return { ok: false, reason: 'not_found', state: synced, payout: emptyRewardBundle() };
  }
  if (!canCraftForgeRecipe(synced.rareMaterials, recipe)) {
    return { ok: false, reason: 'insufficient_materials', state: synced, payout: emptyRewardBundle() };
  }

  const nextMaterials: RareMaterialInventory = {
    titanium_alloy: synced.rareMaterials.titanium_alloy - (recipe.cost.titanium_alloy ?? 0),
    bio_catalyst: synced.rareMaterials.bio_catalyst - (recipe.cost.bio_catalyst ?? 0),
    plasma_cell: synced.rareMaterials.plasma_cell - (recipe.cost.plasma_cell ?? 0),
  };

  const payout: BountyRewardBundle = {
    tl: recipe.reward.tl,
    coins: recipe.reward.coins,
    bossCores: recipe.reward.bossCores,
    seasonXp: recipe.reward.seasonXp,
    materials: {},
  };

  const nextState: BountyBoardState = {
    ...synced,
    rareMaterials: nextMaterials,
    totalTlEarnedFromBoard: synced.totalTlEarnedFromBoard + payout.tl,
  };

  return { ok: true, state: nextState, payout };
}

export function getClaimableBountyBoardCount(state: BountyBoardState): number {
  let count = 0;
  for (const m of state.dailyMissions) {
    if (!m.claimed && m.progress >= m.target) count += 1;
  }
  if (isDailyAllClearReady(state)) count += 1;
  for (const q of state.questBounties) {
    if (!q.completedMax && q.progress >= q.target) count += 1;
  }
  return count;
}
