import type { ZombieArchetype } from './types';

export type GameMapId =
  | 'standard'
  | 'industrial_foundry'
  | 'toxic_harbor'
  | 'frozen_outpost'
  | 'crimson_desert'
  | 'obsidian_citadel';

export interface MapBiomePalette {
  asphaltBase: string;
  asphaltDark: string;
  asphaltLight: string;
  sidewalkBase: string;
  sidewalkDark: string;
  courtyardBase: string;
  laneStripe: string;
  hazardColor: string;
  hazardGlow: string;
  buildingTint: string;
  roofTint: string;
  atmosphereTint: string;
  atmosphereAlpha: number;
  ambientSparkColor: string;
}

export interface GameMapSpec {
  id: GameMapId;
  order: number;
  nameTr: string;
  nameEn: string;
  subtitleTr: string;
  subtitleEn: string;
  difficultyLabelTr: string;
  difficultyLabelEn: string;
  difficultyStars: 1 | 2 | 3 | 4 | 5 | 6;
  priceTl: number; // 0 for standard, >0 for 5 unlockable paid arenas
  worldSeedSalt: number;
  previewImage: string | null; // null for standard (uses stylized city preview fallback), generated art for 5 paid maps
  // Multipliers strictly > 1.0 for all 5 paid arenas so every paid arena is harder than standard!
  zombieCountMult: number; // multiplies maxActiveZombies & batch spawn
  spawnRateMult: number; // multiplies spawn frequency (>1 = faster spawns)
  zombieHpMult: number;
  zombieSpeedMult: number;
  zombieDamageMult: number;
  rewardBonusPct: number; // extra coin & score percentage for surviving harder arena
  // Extra archetype weight shifts (makes each arena play noticeably differently!)
  archetypeBias: {
    walker: number;
    runner: number;
    brute: number;
    spitter: number;
  };
  buildingDensityBias: number; // [-0.15 .. +0.18]
  palette: MapBiomePalette;
}

export const ALL_GAME_MAP_IDS: readonly GameMapId[] = [
  'standard',
  'industrial_foundry',
  'toxic_harbor',
  'frozen_outpost',
  'crimson_desert',
  'obsidian_citadel',
];

export const GAME_MAPS: readonly GameMapSpec[] = [
  {
    id: 'standard',
    order: 0,
    nameTr: 'Karanlık Şehir Merkezi',
    nameEn: 'Dark City Center',
    subtitleTr: 'Standart başlangıç bölgesi · Dengeli zombi dalgaları ve geniş caddeler.',
    subtitleEn: 'Standard starter zone · Balanced zombie waves and wide avenues.',
    difficultyLabelTr: 'Standart',
    difficultyLabelEn: 'Standard',
    difficultyStars: 1,
    priceTl: 0,
    worldSeedSalt: 7391,
    previewImage: null,
    zombieCountMult: 1.0,
    spawnRateMult: 1.0,
    zombieHpMult: 1.0,
    zombieSpeedMult: 1.0,
    zombieDamageMult: 1.0,
    rewardBonusPct: 0,
    archetypeBias: { walker: 0, runner: 0, brute: 0, spitter: 0 },
    buildingDensityBias: 0,
    palette: {
      asphaltBase: '#202326',
      asphaltDark: '#17191c',
      asphaltLight: '#2b2f33',
      sidewalkBase: '#353430',
      sidewalkDark: '#2a2926',
      courtyardBase: '#2d3228',
      laneStripe: 'rgba(218, 178, 72, 0.56)',
      hazardColor: 'rgba(24, 34, 44, 0.65)',
      hazardGlow: 'rgba(85, 118, 142, 0.14)',
      buildingTint: 'rgba(0, 0, 0, 0)',
      roofTint: 'rgba(0, 0, 0, 0)',
      atmosphereTint: '#0b0f14',
      atmosphereAlpha: 0.0,
      ambientSparkColor: '#f5a642',
    },
  },
  {
    id: 'industrial_foundry',
    order: 1,
    nameTr: 'Paslı Sanayi Bölgesi',
    nameEn: 'Rusted Foundry District',
    subtitleTr: 'Erimiş cüruf havuzları, paslı fabrikalar ve yoğun Zırhlı Dev sürüsü.',
    subtitleEn: 'Molten slag pools, corroded factories, and heavy Armored Brute squads.',
    difficultyLabelTr: 'Zor · Kademe II',
    difficultyLabelEn: 'Hard · Tier II',
    difficultyStars: 2,
    priceTl: 100,
    worldSeedSalt: 19231,
    previewImage: '/src/assets/images/map_industrial_foundry_1795774432521.jpg',
    zombieCountMult: 1.35,
    spawnRateMult: 1.3,
    zombieHpMult: 1.22,
    zombieSpeedMult: 1.08,
    zombieDamageMult: 1.18,
    rewardBonusPct: 25,
    archetypeBias: { walker: -0.08, runner: 0.02, brute: 0.14, spitter: 0.02 },
    buildingDensityBias: 0.1,
    palette: {
      asphaltBase: '#241d19',
      asphaltDark: '#191310',
      asphaltLight: '#332822',
      sidewalkBase: '#3d3027',
      sidewalkDark: '#2f241d',
      courtyardBase: '#36271d',
      laneStripe: 'rgba(235, 138, 42, 0.62)',
      hazardColor: 'rgba(242, 118, 28, 0.72)',
      hazardGlow: 'rgba(255, 165, 62, 0.34)',
      buildingTint: 'rgba(138, 62, 22, 0.18)',
      roofTint: 'rgba(122, 54, 18, 0.24)',
      atmosphereTint: '#361909',
      atmosphereAlpha: 0.13,
      ambientSparkColor: '#ff9a3c',
    },
  },
  {
    id: 'toxic_harbor',
    order: 2,
    nameTr: 'Zehirli Karantina Limanı',
    nameEn: 'Toxic Quarantine Harbor',
    subtitleTr: 'Kimyasal sızıntılı rıhtımlar, konteyner dar geçitleri ve Asitçi istilası.',
    subtitleEn: 'Chemical-soaked docks, container corridors, and dense Acid Spitter packs.',
    difficultyLabelTr: 'Çok Zor · Kademe III',
    difficultyLabelEn: 'Very Hard · Tier III',
    difficultyStars: 3,
    priceTl: 175,
    worldSeedSalt: 34817,
    previewImage: '/src/assets/images/map_toxic_harbor_1795774432939.jpg',
    zombieCountMult: 1.6,
    spawnRateMult: 1.6,
    zombieHpMult: 1.36,
    zombieSpeedMult: 1.14,
    zombieDamageMult: 1.28,
    rewardBonusPct: 40,
    archetypeBias: { walker: -0.12, runner: 0.04, brute: 0.04, spitter: 0.2 },
    buildingDensityBias: 0.06,
    palette: {
      asphaltBase: '#182421',
      asphaltDark: '#111a18',
      asphaltLight: '#23332f',
      sidewalkBase: '#2a3833',
      sidewalkDark: '#1f2b27',
      courtyardBase: '#1f3026',
      laneStripe: 'rgba(116, 224, 128, 0.52)',
      hazardColor: 'rgba(66, 235, 108, 0.68)',
      hazardGlow: 'rgba(104, 255, 138, 0.34)',
      buildingTint: 'rgba(24, 92, 62, 0.18)',
      roofTint: 'rgba(32, 108, 72, 0.2)',
      atmosphereTint: '#082419',
      atmosphereAlpha: 0.15,
      ambientSparkColor: '#66f28a',
    },
  },
  {
    id: 'frozen_outpost',
    order: 3,
    nameTr: 'Buzul Kar Fırtınası Üssü',
    nameEn: 'Frozen Blizzard Outpost',
    subtitleTr: 'Donmuş askeri bulvarlar, kar tipisi ve amansız hızlı Koşucu sürüleri.',
    subtitleEn: 'Ice-cracked military avenues, freezing mist, and relentless Runner packs.',
    difficultyLabelTr: 'Tehlikeli · Kademe IV',
    difficultyLabelEn: 'Extreme · Tier IV',
    difficultyStars: 4,
    priceTl: 260,
    worldSeedSalt: 51973,
    previewImage: '/src/assets/images/map_frozen_outpost_1795774433882.jpg',
    zombieCountMult: 1.85,
    spawnRateMult: 1.95,
    zombieHpMult: 1.52,
    zombieSpeedMult: 1.22,
    zombieDamageMult: 1.38,
    rewardBonusPct: 55,
    archetypeBias: { walker: -0.14, runner: 0.22, brute: 0.05, spitter: 0.05 },
    buildingDensityBias: -0.05,
    palette: {
      asphaltBase: '#202b36',
      asphaltDark: '#17202a',
      asphaltLight: '#314252',
      sidewalkBase: '#495a69',
      sidewalkDark: '#394854',
      courtyardBase: '#5b6d7c',
      laneStripe: 'rgba(176, 225, 255, 0.62)',
      hazardColor: 'rgba(116, 198, 245, 0.62)',
      hazardGlow: 'rgba(176, 232, 255, 0.28)',
      buildingTint: 'rgba(110, 168, 218, 0.2)',
      roofTint: 'rgba(204, 228, 248, 0.34)',
      atmosphereTint: '#0e2236',
      atmosphereAlpha: 0.14,
      ambientSparkColor: '#bce8ff',
    },
  },
  {
    id: 'crimson_desert',
    order: 4,
    nameTr: 'Kızıl Çöl Cephesi',
    nameEn: 'Crimson Desert Front',
    subtitleTr: 'Kızıl kum fırtınası, harap çöl sığınakları ve sertleşmiş elit sürüler.',
    subtitleEn: 'Scorched ochre sandstorms, ruined desert bunkers, and hardened elite hordes.',
    difficultyLabelTr: 'Uzman · Kademe V',
    difficultyLabelEn: 'Expert · Tier V',
    difficultyStars: 5,
    priceTl: 360,
    worldSeedSalt: 72461,
    previewImage: '/src/assets/images/map_crimson_desert_1795774433896.jpg',
    zombieCountMult: 2.15,
    spawnRateMult: 2.35,
    zombieHpMult: 1.72,
    zombieSpeedMult: 1.28,
    zombieDamageMult: 1.5,
    rewardBonusPct: 75,
    archetypeBias: { walker: -0.16, runner: 0.14, brute: 0.14, spitter: 0.08 },
    buildingDensityBias: -0.1,
    palette: {
      asphaltBase: '#332018',
      asphaltDark: '#261711',
      asphaltLight: '#472d22',
      sidewalkBase: '#5c3b29',
      sidewalkDark: '#472d1f',
      courtyardBase: '#693d26',
      laneStripe: 'rgba(247, 198, 114, 0.56)',
      hazardColor: 'rgba(168, 66, 36, 0.62)',
      hazardGlow: 'rgba(242, 128, 68, 0.24)',
      buildingTint: 'rgba(168, 72, 34, 0.2)',
      roofTint: 'rgba(176, 94, 48, 0.26)',
      atmosphereTint: '#3d150a',
      atmosphereAlpha: 0.16,
      ambientSparkColor: '#ff7d47',
    },
  },
  {
    id: 'obsidian_citadel',
    order: 5,
    nameTr: 'Kıyamet Kalesi',
    nameEn: 'Obsidian Apocalypse Citadel',
    subtitleTr: 'Lav çatlaklı bazalt sokaklar, kapkara hisarlar ve kâbus seviyesi zombi ordusu.',
    subtitleEn: 'Magma-cracked basalt roads, dark fortresses, and nightmare zombie legions.',
    difficultyLabelTr: 'Kâbus · Kademe VI',
    difficultyLabelEn: 'Nightmare · Tier VI',
    difficultyStars: 6,
    priceTl: 500,
    worldSeedSalt: 98317,
    previewImage: '/src/assets/images/map_obsidian_citadel_1795774433687.jpg',
    zombieCountMult: 2.5,
    spawnRateMult: 2.8,
    zombieHpMult: 2.0,
    zombieSpeedMult: 1.34,
    zombieDamageMult: 1.68,
    rewardBonusPct: 100,
    archetypeBias: { walker: -0.2, runner: 0.16, brute: 0.18, spitter: 0.14 },
    buildingDensityBias: 0.14,
    palette: {
      asphaltBase: '#171418',
      asphaltDark: '#0f0c10',
      asphaltLight: '#261e24',
      sidewalkBase: '#272026',
      sidewalkDark: '#1c171c',
      courtyardBase: '#24181a',
      laneStripe: 'rgba(255, 102, 56, 0.58)',
      hazardColor: 'rgba(255, 76, 28, 0.8)',
      hazardGlow: 'rgba(255, 128, 46, 0.42)',
      buildingTint: 'rgba(92, 24, 32, 0.22)',
      roofTint: 'rgba(54, 18, 26, 0.34)',
      atmosphereTint: '#2b090e',
      atmosphereAlpha: 0.18,
      ambientSparkColor: '#ff4d2e',
    },
  },
];

export const GAME_MAP_BY_ID: Record<GameMapId, GameMapSpec> = GAME_MAPS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GameMapId, GameMapSpec>
);

export function isValidGameMapId(val: unknown): val is GameMapId {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(GAME_MAP_BY_ID, val);
}

export function getGameMapSpec(id: GameMapId | string | null | undefined): GameMapSpec {
  if (isValidGameMapId(id)) return GAME_MAP_BY_ID[id];
  return GAME_MAP_BY_ID.standard;
}

export function getPaidGameMaps(): GameMapSpec[] {
  return GAME_MAPS.filter((m) => m.priceTl > 0);
}

export function isMapUnlocked(id: GameMapId, unlockedMapIds: readonly GameMapId[]): boolean {
  if (id === 'standard') return true;
  return unlockedMapIds.includes(id);
}

/**
 * Applies arena difficulty modifiers onto base wave parameters.
 * Guarantees all 5 paid arenas spawn more zombies faster and with tougher stats than Standard.
 */
export function applyMapDifficultyToWave(
  base: {
    spawnInterval: number;
    maxActiveZombies: number;
    hpScale: number;
    speedScale: number;
    lifestealActive: boolean;
    weights: Record<ZombieArchetype, number>;
  },
  mapSpec: GameMapSpec
): {
  spawnInterval: number;
  maxActiveZombies: number;
  hpScale: number;
  speedScale: number;
  lifestealActive: boolean;
  weights: Record<ZombieArchetype, number>;
} {
  const maxActiveZombies = Math.min(
    115,
    Math.max(base.maxActiveZombies, Math.round(base.maxActiveZombies * mapSpec.zombieCountMult))
  );
  const spawnInterval = Math.max(0.16, base.spawnInterval / mapSpec.spawnRateMult);
  const hpScale = base.hpScale * mapSpec.zombieHpMult;
  const speedScale = base.speedScale * mapSpec.zombieSpeedMult;

  const rawWalker = Math.max(0.14, base.weights.walker + mapSpec.archetypeBias.walker);
  const rawRunner = Math.max(0.08, base.weights.runner + mapSpec.archetypeBias.runner);
  const rawBrute = Math.max(0.06, base.weights.brute + mapSpec.archetypeBias.brute);
  const rawSpitter = Math.max(0.06, base.weights.spitter + mapSpec.archetypeBias.spitter);
  const total = rawWalker + rawRunner + rawBrute + rawSpitter;

  return {
    spawnInterval,
    maxActiveZombies,
    hpScale,
    speedScale,
    lifestealActive: base.lifestealActive,
    weights: {
      walker: rawWalker / total,
      runner: rawRunner / total,
      brute: rawBrute / total,
      spitter: rawSpitter / total,
      boss: 0,
    },
  };
}

/**
 * Applies the player's configurable Zombie Spawn Rate setting on top of map-scaled wave difficulty,
 * allowing players to either reduce or amplify enemy spawn frequency & population cap at any time.
 */
export function applyUserSpawnRateToWave<
  T extends {
    spawnInterval: number;
    maxActiveZombies: number;
  },
>(
  wave: T,
  preset: { spawnRateMult: number; maxActiveMult: number }
): T {
  const rateMult = Number.isFinite(preset.spawnRateMult) && preset.spawnRateMult > 0 ? preset.spawnRateMult : 1;
  const capMult = Number.isFinite(preset.maxActiveMult) && preset.maxActiveMult > 0 ? preset.maxActiveMult : 1;
  return {
    ...wave,
    spawnInterval: Math.max(0.12, Math.min(3.5, wave.spawnInterval / rateMult)),
    maxActiveZombies: Math.max(4, Math.min(130, Math.round(wave.maxActiveZombies * capMult))),
  };
}

/**
 * Returns how many zombies spawn per off-screen spawn tick based on map tier.
 * Standard (order 0) uses normal single spawns; higher map tiers increasingly emit multi-zombie batches.
 */
export function computeMapSpawnBatch(
  mapSpec: GameMapSpec,
  activeCount: number,
  roll: number
): number {
  if (activeCount < 4) return mapSpec.order >= 4 ? 3 : 2;
  if (mapSpec.order <= 0) return 1;
  if (mapSpec.order === 1) return roll < 0.25 ? 2 : 1;
  if (mapSpec.order === 2) return roll < 0.48 ? 2 : 1;
  if (mapSpec.order === 3) return roll < 0.72 ? 2 : 1;
  if (mapSpec.order === 4) return roll < 0.4 ? 3 : 2;
  return roll < 0.65 ? 3 : 2; // Tier VI (Obsidian Citadel)
}

/**
 * Returns how many roaming zombies populate a newly entered city chunk based on map tier.
 */
export function computeChunkRoamPackSize(mapSpec: GameMapSpec, roll: number): number {
  if (mapSpec.order <= 0) return 1 + (roll < 0.65 ? 1 : 0);
  if (mapSpec.order === 1) return 2;
  if (mapSpec.order === 2) return 2 + (roll < 0.55 ? 1 : 0);
  if (mapSpec.order === 3) return 3;
  if (mapSpec.order === 4) return 3 + (roll < 0.6 ? 1 : 0);
  return 4;
}

export function scaleZombieStatsForMap(
  archetype: ZombieArchetype,
  baseMaxHp: number,
  baseSpeed: number,
  baseDamage: number,
  baseCoins: number,
  baseScore: number,
  mapSpec: GameMapSpec
): {
  maxHp: number;
  speed: number;
  damage: number;
  coinDrop: number;
  scoreValue: number;
} {
  const bonusMult = 1 + mapSpec.rewardBonusPct / 100;
  const bossHpAdj = archetype === 'boss' ? 1 + (mapSpec.zombieHpMult - 1) * 0.65 : mapSpec.zombieHpMult;
  return {
    maxHp: Math.max(1, Math.round(baseMaxHp * bossHpAdj)),
    speed: Math.round(baseSpeed * mapSpec.zombieSpeedMult),
    damage: Math.max(1, Math.round(baseDamage * mapSpec.zombieDamageMult)),
    coinDrop: Math.max(1, Math.round(baseCoins * bonusMult)),
    scoreValue: Math.max(1, Math.round(baseScore * bonusMult)),
  };
}
