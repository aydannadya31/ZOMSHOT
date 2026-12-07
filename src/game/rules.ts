import {
  getScopedStorageItem,
  removeScopedStorageItem,
  setScopedStorageItem,
} from './accountStorage';
import type {
  BossProfile,
  CityChunk,
  Direction8,
  HunterId,
  PlayerStats,
  UpgradeKey,
  UpgradeLevels,
  UpgradeMastery,
  ZombieArchetype,
} from './types';

export interface ZombieArchetypeSpec {
  id: ZombieArchetype;
  label: string;
  badge: string;
  baseHp: number;
  baseSpeed: number;
  baseDamage: number;
  radius: number;
  scale: number;
  armor: number; // damage reduction fraction [0..0.5]
  knockbackResist: number; // multiplier on knockback impulse
  scoreValue: number;
  coinDrop: number;
  accentColor: string;
}

export const ZOMBIE_CATALOG: Record<ZombieArchetype, ZombieArchetypeSpec> = {
  walker: {
    id: 'walker',
    label: 'Yürüyen',
    badge: '',
    baseHp: 46,
    baseSpeed: 80,
    baseDamage: 13,
    radius: 17,
    scale: 1.02,
    armor: 0,
    knockbackResist: 1.0,
    scoreValue: 25,
    coinDrop: 4,
    accentColor: '#d94444',
  },
  runner: {
    id: 'runner',
    label: 'Koşucu',
    badge: 'HIZLI',
    baseHp: 32,
    baseSpeed: 150,
    baseDamage: 11,
    radius: 15,
    scale: 0.92,
    armor: 0,
    knockbackResist: 1.15,
    scoreValue: 40,
    coinDrop: 6,
    accentColor: '#ff5272',
  },
  brute: {
    id: 'brute',
    label: 'Zırhlı Dev',
    badge: 'ZIRHLI',
    baseHp: 165,
    baseSpeed: 64,
    baseDamage: 24,
    radius: 23,
    scale: 1.38,
    armor: 0.22,
    knockbackResist: 0.35,
    scoreValue: 85,
    coinDrop: 14,
    accentColor: '#f28c28',
  },
  spitter: {
    id: 'spitter',
    label: 'Asitçi',
    badge: 'ASİT',
    baseHp: 44,
    baseSpeed: 88,
    baseDamage: 14,
    radius: 16,
    scale: 0.98,
    armor: 0,
    knockbackResist: 0.9,
    scoreValue: 50,
    coinDrop: 8,
    accentColor: '#7be04a',
  },
  boss: {
    id: 'boss',
    label: 'Kıyamet Tiranı',
    badge: 'ANA BOSS',
    baseHp: 2400,
    baseSpeed: 84,
    baseDamage: 36,
    radius: 31,
    scale: 1.88,
    armor: 0.32,
    knockbackResist: 0.12,
    scoreValue: 1400,
    coinDrop: 95,
    accentColor: '#ff3d8b',
  },
};

const BOSS_TIER_TITLES: Array<{ name: string; tag: string }> = [
  { name: 'Kıyamet Tiranı', tag: 'KADEME I' },
  { name: 'Demir Yıkıcı', tag: 'KADEME II' },
  { name: 'Zehir Lordu', tag: 'KADEME III' },
  { name: 'Gölge Hükümdarı', tag: 'KADEME IV' },
  { name: 'Ebedi Kıyamet', tag: 'KADEME V' },
];

export const BASE_SHOT_UNIT = 25;
export const MAX_SHOTS_SCALING_ROUND = 7;
export const BOSS_ROUND_INTERVAL = 5;
export const MAX_LIVES = 3;

export function getZombieArchetypeSpec(archetype: ZombieArchetype): ZombieArchetypeSpec {
  return ZOMBIE_CATALOG[archetype];
}

export function isBossRound(round: number): boolean {
  const r = Math.floor(round);
  return r >= BOSS_ROUND_INTERVAL && r % BOSS_ROUND_INTERVAL === 0;
}

/**
 * Computes a challenging Main Boss profile scaled jointly by Boss tier/round AND
 * the hunter's current upgrade mastery / weapon DPS so the Boss is never trivially melted.
 */
export function computeBossProfile(
  round: number,
  upgrades: UpgradeLevels = createInitialUpgrades(),
  hunterId: HunterId = 'male'
): BossProfile {
  const clampedRound = Math.max(BOSS_ROUND_INTERVAL, Math.floor(round));
  const tier = Math.max(1, Math.floor(clampedRound / BOSS_ROUND_INTERVAL));
  const titleEntry = BOSS_TIER_TITLES[Math.min(BOSS_TIER_TITLES.length - 1, tier - 1)];
  const titleTag = tier > BOSS_TIER_TITLES.length ? `KADEME ${tier}` : titleEntry.tag;

  const stats = computePlayerStats(upgrades, false, false, hunterId);
  const maleStats = computePlayerStats(upgrades, false, false, 'male');
  const femaleStats = computePlayerStats(upgrades, false, false, 'female');
  const singleTargetDps = (s: PlayerStats) => {
    const effectivePellets = 1 + (s.pellets - 1) * 0.62;
    return (s.damage * effectivePellets) / Math.max(0.08, s.fireInterval);
  };
  const playerDps = Math.max(
    singleTargetDps(stats),
    (singleTargetDps(maleStats) + singleTargetDps(femaleStats)) * 0.5
  );
  const avgUpgrade =
    (upgrades.weapon + upgrades.health + upgrades.speed + upgrades.shield) / 4;
  const powerLevel = Math.max(1, Math.round(avgUpgrade + (tier - 1) * 4));

  // Armor escalates with both Boss tier and hunter weapon mastery (clamped at 0.56)
  const armor = Math.min(
    0.56,
    Number((0.3 + (tier - 1) * 0.045 + Math.max(0, upgrades.weapon - 1) * 0.0024).toFixed(3))
  );

  // Target sustained fight duration (28s..50s of active firing) so Boss feels epic and tough
  const targetFightSec =
    28 + (tier - 1) * 5.5 + Math.min(14, Math.max(0, avgUpgrade - 1) * 0.24);
  const baseTierHp = 2400 + (tier - 1) * 2200 + Math.round(Math.max(0, avgUpgrade - 1) * 280);
  const dpsScaledHp = Math.round(
    (playerDps * 0.8 * targetFightSec) / Math.max(0.42, 1 - armor)
  );
  const maxHp = Math.max(baseTierHp, dpsScaledHp);

  // Damage scales with round/tier AND hunter's total survival pool (HP + Shield)
  const survivalPool = stats.maxHp + stats.maxShield;
  const baseTierDamage = 34 + (tier - 1) * 14 + Math.floor(clampedRound * 1.1);
  const poolScaledDamage = Math.round(survivalPool * (0.16 + Math.min(0.09, (tier - 1) * 0.02)));
  const damage = Math.max(baseTierDamage, poolScaledDamage);

  // Speed & special-attack cadence tighten with Boss tier and player mobility
  const speed = Math.round(
    84 + (tier - 1) * 9 + Math.min(46, Math.max(0, upgrades.speed - 1) * 0.7)
  );
  const specialCooldown = Math.max(
    1.55,
    Number((2.55 - (tier - 1) * 0.16 - Math.min(0.45, Math.max(0, avgUpgrade - 1) * 0.012)).toFixed(2))
  );

  const coinDrop = 95 + (tier - 1) * 55 + Math.round(Math.max(0, avgUpgrade - 1) * 4);
  const scoreValue = 1400 + (tier - 1) * 850 + Math.round(Math.max(0, avgUpgrade - 1) * 45);

  return {
    tier,
    name: titleEntry.name,
    titleTag,
    maxHp,
    damage,
    armor,
    speed,
    specialCooldown,
    coinDrop,
    scoreValue,
    powerLevel,
  };
}

export function computeBossMaxHp(
  round: number,
  upgrades?: UpgradeLevels,
  hunterId?: HunterId
): number {
  return computeBossProfile(round, upgrades ?? createInitialUpgrades(), hunterId ?? 'male').maxHp;
}

/**
 * Round 1 -> 1 bullet kills standard zombies; each subsequent round adds +1 bullet
 * up to Round 7 (7 bullets). Armored Brutes take +2 extra bullets. Boss uses dedicated pool.
 */
export function computeZombieShotsToKill(round: number, archetype: ZombieArchetype): number {
  if (archetype === 'boss') {
    return Math.round(computeBossMaxHp(round) / BASE_SHOT_UNIT);
  }
  const clampedRound = Math.max(1, Math.floor(round));
  const baseShots = Math.min(MAX_SHOTS_SCALING_ROUND, clampedRound);
  return archetype === 'brute' ? baseShots + 2 : baseShots;
}

export function computeZombieMaxHp(
  round: number,
  archetype: ZombieArchetype,
  upgrades?: UpgradeLevels,
  hunterId?: HunterId
): number {
  if (archetype === 'boss') {
    return computeBossMaxHp(round, upgrades, hunterId);
  }
  return computeZombieShotsToKill(round, archetype) * BASE_SHOT_UNIT;
}

export function resolvePlayerDeathLife(currentLives: number): {
  nextLives: number;
  revived: boolean;
  gameOver: boolean;
} {
  if (currentLives > 1) {
    return { nextLives: currentLives - 1, revived: true, gameOver: false };
  }
  return { nextLives: 0, revived: false, gameOver: true };
}

export function applyDamageToZombie(
  hp: number,
  rawDamage: number,
  armor: number
): { hp: number; effectiveDamage: number; killed: boolean } {
  const clampedArmor = Math.max(0, Math.min(0.6, armor));
  const effectiveDamage = Math.max(1, Math.round(rawDamage * (1 - clampedArmor)));
  const nextHp = Math.max(0, hp - effectiveDamage);
  return {
    hp: nextHp,
    effectiveDamage,
    killed: nextHp <= 0,
  };
}

/**
 * After Round 7 (Round 8+), zombies that bite the hunter regenerate half of the HP lost by the hunter.
 */
export function applyZombieBiteLifesteal(
  zombieHp: number,
  zombieMaxHp: number,
  playerHpLost: number,
  round: number
): { hp: number; healed: number } {
  if (round <= MAX_SHOTS_SCALING_ROUND || playerHpLost <= 0 || zombieHp <= 0) {
    return { hp: zombieHp, healed: 0 };
  }
  const healAmount = Math.max(1, Math.round(playerHpLost * 0.5));
  const nextHp = Math.min(zombieMaxHp, zombieHp + healAmount);
  return {
    hp: nextHp,
    healed: Math.max(0, nextHp - zombieHp),
  };
}

export interface HunterProfile {
  id: HunterId;
  name: string;
  role: string;
  weaponLabel: string;
  perk: string;
}

export const VALID_HUNTER_IDS: readonly HunterId[] = [
  'male',
  'female',
  'female2',
  'male3',
  'male2',
  'female3',
];

export function isValidHunterId(val: unknown): val is HunterId {
  return typeof val === 'string' && (VALID_HUNTER_IDS as readonly string[]).includes(val);
}

export function isMaleHunter(hunterId: HunterId): boolean {
  return hunterId === 'male' || hunterId === 'male2' || hunterId === 'male3';
}

export function isShotgunHunter(hunterId: HunterId): boolean {
  return hunterId === 'male' || hunterId === 'male3';
}

export const HUNTER_PROFILES: Record<HunterId, HunterProfile> = {
  male: {
    id: 'male',
    name: 'Kaan',
    role: 'Yakın Çatışma',
    weaponLabel: 'Pompalı Tüfek',
    perk: '+10 Kalkan · Geniş Saçma',
  },
  female: {
    id: 'female',
    name: 'Elif',
    role: 'Keskin Nişancı',
    weaponLabel: 'Keskin Tüfek',
    perk: '+Hız · Delici Yüksek Hasar',
  },
  female2: {
    id: 'female2',
    name: 'Asya',
    role: 'Ağır Komando',
    weaponLabel: 'Zırhlı Karabina',
    perk: '+15 Can · +15 Kalkan · Delici',
  },
  male3: {
    id: 'male3',
    name: 'Demir',
    role: 'Hurda Tankı',
    weaponLabel: 'Süngülü Pompalı',
    perk: '+30 Can · +20 Kalkan · Ağır Saçma',
  },
  male2: {
    id: 'male2',
    name: 'Tarık',
    role: 'Taktik Korucu',
    weaponLabel: 'Taktik Karabina',
    perk: '+10 Can · Seri Atış · Dengeli',
  },
  female3: {
    id: 'female3',
    name: 'Mira',
    role: 'Çöl Akıncısı',
    weaponLabel: 'Akıncı Tüfeği',
    perk: '+%14 Hız · Çok Seri Delici Atış',
  },
};

export const DEFAULT_ROUND_DURATION = 120; // 2 minutes per exploration round
export const MAX_UPGRADE_LEVEL = 8; // 8 levels per prestige rank
export const MAX_STARS = 5;
export const MAX_DIAMONDS = 5;
// Base (1..8) + 5 Stars (9..48) + 5 Blue Diamonds (49..88) + Prismatic Super Orb (89)
export const MAX_TOTAL_UPGRADE_LEVEL =
  MAX_UPGRADE_LEVEL + MAX_STARS * MAX_UPGRADE_LEVEL + MAX_DIAMONDS * MAX_UPGRADE_LEVEL + 1;

export function getUpgradeMastery(totalLevel: number): UpgradeMastery {
  const lvl = Math.max(1, Math.min(MAX_TOTAL_UPGRADE_LEVEL, Math.floor(totalLevel)));

  if (lvl >= MAX_TOTAL_UPGRADE_LEVEL) {
    return {
      totalLevel: MAX_TOTAL_UPGRADE_LEVEL,
      tier: 'orb',
      marks: 1,
      subLevel: MAX_UPGRADE_LEVEL,
      isTierMax: true,
      isUltimate: true,
      nextPromotionKind: 'max',
      tierLabel: 'Süper Renkli Küre',
    };
  }

  if (lvl <= MAX_UPGRADE_LEVEL) {
    const isTierMax = lvl === MAX_UPGRADE_LEVEL;
    return {
      totalLevel: lvl,
      tier: 'base',
      marks: 0,
      subLevel: lvl,
      isTierMax,
      isUltimate: false,
      nextPromotionKind: isTierMax ? 'star' : 'level',
      tierLabel: 'Temel',
    };
  }

  const starStart = MAX_UPGRADE_LEVEL + 1; // 9
  const starSpan = MAX_STARS * MAX_UPGRADE_LEVEL; // 40 (9..48)
  if (lvl < starStart + starSpan) {
    const idx = lvl - starStart;
    const marks = Math.floor(idx / MAX_UPGRADE_LEVEL) + 1;
    const subLevel = (idx % MAX_UPGRADE_LEVEL) + 1;
    const isTierMax = subLevel === MAX_UPGRADE_LEVEL;
    return {
      totalLevel: lvl,
      tier: 'star',
      marks,
      subLevel,
      isTierMax,
      isUltimate: false,
      nextPromotionKind: isTierMax ? (marks >= MAX_STARS ? 'diamond' : 'star') : 'level',
      tierLabel: `${marks} Yıldız`,
    };
  }

  const diamondStart = starStart + starSpan; // 49
  const idx = lvl - diamondStart;
  const marks = Math.floor(idx / MAX_UPGRADE_LEVEL) + 1;
  const subLevel = (idx % MAX_UPGRADE_LEVEL) + 1;
  const isTierMax = subLevel === MAX_UPGRADE_LEVEL;
  return {
    totalLevel: lvl,
    tier: 'diamond',
    marks,
    subLevel,
    isTierMax,
    isUltimate: false,
    nextPromotionKind: isTierMax ? (marks >= MAX_DIAMONDS ? 'orb' : 'diamond') : 'level',
    tierLabel: `${marks} Mavi Elmas`,
  };
}

export function hasSuperOrb(upgrades: UpgradeLevels): boolean {
  return (
    upgrades.weapon >= MAX_TOTAL_UPGRADE_LEVEL ||
    upgrades.health >= MAX_TOTAL_UPGRADE_LEVEL ||
    upgrades.speed >= MAX_TOTAL_UPGRADE_LEVEL ||
    upgrades.shield >= MAX_TOTAL_UPGRADE_LEVEL
  );
}

export function countMaxedUpgrades(upgrades: UpgradeLevels): number {
  let count = 0;
  if (upgrades.weapon >= MAX_TOTAL_UPGRADE_LEVEL) count += 1;
  if (upgrades.health >= MAX_TOTAL_UPGRADE_LEVEL) count += 1;
  if (upgrades.speed >= MAX_TOTAL_UPGRADE_LEVEL) count += 1;
  if (upgrades.shield >= MAX_TOTAL_UPGRADE_LEVEL) count += 1;
  return count;
}

export function hasAllFourUpgradesMaxed(upgrades: UpgradeLevels): boolean {
  return countMaxedUpgrades(upgrades) >= 4;
}

export interface UpgradeCatalogItem {
  key: UpgradeKey;
  name: string;
  shortDesc: string;
  baseCost: number;
  costStep: number;
  costMultiplier: number;
}

export const UPGRADE_CATALOG: Record<UpgradeKey, UpgradeCatalogItem> = {
  weapon: {
    key: 'weapon',
    name: 'Silah',
    shortDesc: 'Hasar, saçma sayısı ve atış hızını artırır',
    baseCost: 30,
    costStep: 20,
    costMultiplier: 1.45,
  },
  health: {
    key: 'health',
    name: 'Can',
    shortDesc: 'Maksimum canı artırır ve canını yeniler',
    baseCost: 25,
    costStep: 15,
    costMultiplier: 1.4,
  },
  speed: {
    key: 'speed',
    name: 'Hız',
    shortDesc: 'Koşu ve kaçış hızını yükseltir',
    baseCost: 25,
    costStep: 15,
    costMultiplier: 1.42,
  },
  shield: {
    key: 'shield',
    name: 'Kalkan',
    shortDesc: 'Yenilenen zırh kalkanını güçlendirir',
    baseCost: 30,
    costStep: 18,
    costMultiplier: 1.45,
  },
};

const SHOTGUN_WEAPON_NAMES = [
  'Pompalı Tüfek',
  'Ağır Pompalı',
  'Taktik Av Tüfeği',
  'Otomatik Pompalı',
  'Saldırı Tüfeği',
  'Delici Karabina',
  'Ağır Çifte Top',
  'Kıyamet Silahı',
];

const RIFLE_WEAPON_NAMES = [
  'Keskin Tüfek',
  'Dürbünlü Karabina',
  'Avcı Nişancısı',
  'Yarı Otomatik Nişancı',
  'Delici Taktik Tüfek',
  'Zırh Delici Nişancı',
  'Ağır Keskin Tüfek',
  'Kıyamet Nişancısı',
];

export function createInitialUpgrades(): UpgradeLevels {
  return {
    weapon: 1,
    health: 1,
    speed: 1,
    shield: 1,
  };
}

export function getUpgradeCost(key: UpgradeKey, currentLevel: number): number {
  if (currentLevel >= MAX_TOTAL_UPGRADE_LEVEL) return 0;
  const item = UPGRADE_CATALOG[key];
  const mastery = getUpgradeMastery(currentLevel);

  // Within Base (1..7), preserve smooth early-game curve; each Star / Blue Diamond rank scales cleanly
  if (mastery.tier === 'base' && !mastery.isTierMax) {
    const stepIndex = Math.max(0, mastery.subLevel - 1);
    const raw = item.baseCost * Math.pow(item.costMultiplier, stepIndex) + stepIndex * item.costStep;
    return Math.round(raw / 5) * 5;
  }

  const prestigeIndex =
    mastery.tier === 'base'
      ? 1
      : mastery.tier === 'star'
        ? mastery.marks + (mastery.isTierMax ? 1 : 0)
        : MAX_STARS + mastery.marks + (mastery.isTierMax ? 1 : 0);

  if (mastery.nextPromotionKind === 'orb') {
    return 950;
  }

  if (mastery.isTierMax) {
    // Promotion purchase to next Star or Blue Diamond
    const promoRaw = 240 + prestigeIndex * 65;
    return Math.round(promoRaw / 10) * 10;
  }

  // Sub-levels 1..7 inside Star / Blue Diamond tiers
  const baseTierCost = 70 + prestigeIndex * 28;
  const raw = baseTierCost + (mastery.subLevel - 1) * (18 + prestigeIndex * 5);
  return Math.round(raw / 5) * 5;
}

export function canAffordUpgrade(
  coins: number,
  key: UpgradeKey,
  upgrades: UpgradeLevels
): boolean {
  const level = upgrades[key];
  if (level >= MAX_TOTAL_UPGRADE_LEVEL) return false;
  return coins >= getUpgradeCost(key, level);
}

export function computePlayerStats(
  upgrades: UpgradeLevels,
  weaponBoostActive = false,
  speedBoostActive = false,
  hunterId: HunterId = 'male'
): PlayerStats {
  const wTotal = Math.max(1, Math.min(MAX_TOTAL_UPGRADE_LEVEL, upgrades.weapon));
  const hTotal = Math.max(1, Math.min(MAX_TOTAL_UPGRADE_LEVEL, upgrades.health));
  const sTotal = Math.max(1, Math.min(MAX_TOTAL_UPGRADE_LEVEL, upgrades.speed));
  const shTotal = Math.max(1, Math.min(MAX_TOTAL_UPGRADE_LEVEL, upgrades.shield));

  const wM = getUpgradeMastery(wTotal);
  const hM = getUpgradeMastery(hTotal);
  const sM = getUpgradeMastery(sTotal);
  const shM = getUpgradeMastery(shTotal);

  const wBase = Math.min(MAX_UPGRADE_LEVEL, wTotal);
  const hBase = Math.min(MAX_UPGRADE_LEVEL, hTotal);
  const sBase = Math.min(MAX_UPGRADE_LEVEL, sTotal);
  const shBase = Math.min(MAX_UPGRADE_LEVEL, shTotal);

  const wExtra = Math.max(0, wTotal - MAX_UPGRADE_LEVEL);
  const hExtra = Math.max(0, hTotal - MAX_UPGRADE_LEVEL);
  const sExtra = Math.max(0, sTotal - MAX_UPGRADE_LEVEL);
  const shExtra = Math.max(0, shTotal - MAX_UPGRADE_LEVEL);

  const isMarksman = !isShotgunHunter(hunterId);

  // Per-hunter base stat calibration (preserving exact Lv.1 Kaan=25 and Elif=28 calibration)
  const hunterBaseDmg =
    hunterId === 'female'
      ? 28
      : hunterId === 'female2'
        ? 27
        : hunterId === 'male3' || hunterId === 'male2'
          ? 26
          : 25;
  const hunterBaseHp =
    hunterId === 'male3'
      ? 130
      : hunterId === 'female2'
        ? 115
        : hunterId === 'male2'
          ? 110
          : hunterId === 'female3'
            ? 95
            : 100;
  const hunterBaseShield =
    hunterId === 'male3'
      ? 55
      : hunterId === 'female2'
        ? 50
        : hunterId === 'male' || hunterId === 'male2'
          ? 45
          : 35;
  const hunterBaseSpeed =
    hunterId === 'female3'
      ? 234
      : hunterId === 'female'
        ? 220
        : hunterId === 'male2'
          ? 212
          : hunterId === 'female2'
            ? 208
            : hunterId === 'male3'
              ? 194
              : 205;
  const hunterBaseFireInterval =
    hunterId === 'female3'
      ? 0.37
      : hunterId === 'male2'
        ? 0.4
        : hunterId === 'female2'
          ? 0.43
          : hunterId === 'female'
            ? 0.46
            : hunterId === 'male3'
              ? 0.46
              : 0.44;
  const hunterBaseBulletSpeed =
    hunterId === 'female'
      ? 920
      : hunterId === 'female3'
        ? 900
        : hunterId === 'male2'
          ? 880
          : hunterId === 'female2'
            ? 850
            : hunterId === 'male3'
              ? 750
              : 760;

  const wOrbBonus = wM.isUltimate ? 48 : 0;
  const baseDamage =
    hunterBaseDmg +
    (wBase - 1) * (isMarksman ? 9 : 7) +
    Math.round(wExtra * (isMarksman ? 4.2 : 3.4)) +
    wOrbBonus;

  const baseFireInterval = Math.max(
    isMarksman ? 0.1 : 0.1,
    hunterBaseFireInterval -
      (wBase - 1) * 0.036 -
      Math.min(0.06, wExtra * (isMarksman ? 0.0014 : 0.0013)) -
      (wM.isUltimate ? 0.02 : 0)
  );

  const basePellets = isMarksman
    ? wBase >= 7 ? 3 : wBase >= 4 ? 2 : 1
    : wBase >= 7 ? 5 : wBase >= 5 ? 4 : wBase >= 3 ? 3 : wBase >= 2 ? 2 : 1;
  const prestigePellets =
    wM.tier === 'orb' ? 3 : wM.tier === 'diamond' ? 2 : wM.tier === 'star' && wM.marks >= 3 ? 1 : 0;
  const pellets = Math.min(8, basePellets + prestigePellets);

  const spreadRad = isMarksman
    ? pellets === 1 ? 0.015 : Math.min(0.18, 0.045 + (pellets - 2) * 0.022)
    : pellets === 1 ? 0.03 : Math.min(0.28, 0.09 + (pellets - 2) * 0.03);

  const basePierce = isMarksman
    ? wBase >= 5 ? 3 : wBase >= 2 ? 2 : 1
    : wBase >= 6 ? 2 : wBase >= 4 ? 1 : 0;
  const pierce = basePierce + (wM.tier === 'orb' ? 3 : wM.tier === 'diamond' ? 2 : wM.tier === 'star' ? 1 : 0);

  const maxHp = hunterBaseHp + (hBase - 1) * 25 + hExtra * 14 + (hM.isUltimate ? 160 : 0);
  const maxShield = hunterBaseShield + (shBase - 1) * 25 + shExtra * 14 + (shM.isUltimate ? 140 : 0);
  const shieldRegenRate =
    (hunterId === 'male3' || hunterId === 'female2' ? 5 : 4) +
    (shBase - 1) * 2.5 +
    shExtra * 0.65 +
    (shM.isUltimate ? 10 : 0);
  const baseMoveSpeed =
    hunterBaseSpeed + (sBase - 1) * 20 + Math.min(130, Math.round(sExtra * 1.6)) + (sM.isUltimate ? 32 : 0);

  // Higher prestige ranks grant passive zombie damage resistance (up to 35% at full Super Orb)
  const totalPrestigeRanks =
    (wM.tier === 'orb' ? 12 : wM.tier === 'diamond' ? 5 + wM.marks : wM.marks) +
    (hM.tier === 'orb' ? 12 : hM.tier === 'diamond' ? 5 + hM.marks : hM.marks) +
    (sM.tier === 'orb' ? 12 : sM.tier === 'diamond' ? 5 + sM.marks : sM.marks) +
    (shM.tier === 'orb' ? 12 : shM.tier === 'diamond' ? 5 + shM.marks : shM.marks);
  const passiveDamageReduction = Math.min(0.35, totalPrestigeRanks * 0.008);

  const weaponNames = isMarksman ? RIFLE_WEAPON_NAMES : SHOTGUN_WEAPON_NAMES;
  const weaponBaseName =
    wBase === 1 && hunterId !== 'male' && hunterId !== 'female'
      ? HUNTER_PROFILES[hunterId].weaponLabel
      : (weaponNames[wBase - 1] ?? weaponNames[weaponNames.length - 1]);
  const weaponName = wM.isUltimate
    ? 'Süper Küre Silahı'
    : wM.tier === 'diamond'
      ? `${weaponBaseName} ◆${wM.marks}`
      : wM.tier === 'star'
        ? `${weaponBaseName} ★${wM.marks}`
        : weaponBaseName;

  return {
    maxHp,
    maxShield,
    shieldRegenRate,
    moveSpeed: speedBoostActive ? Math.round(baseMoveSpeed * 1.28) : baseMoveSpeed,
    damage: weaponBoostActive ? Math.round(baseDamage * 1.35) : baseDamage,
    fireInterval: weaponBoostActive ? Math.max(0.08, baseFireInterval * 0.72) : baseFireInterval,
    pellets: weaponBoostActive ? Math.min(9, pellets + 1) : pellets,
    spreadRad,
    bulletSpeed: hunterBaseBulletSpeed + (wBase - 1) * 35 + Math.min(260, wExtra * 4),
    pierce,
    weaponName,
    passiveDamageReduction,
  };
}

export function applyUpgradePurchase(
  coins: number,
  upgrades: UpgradeLevels,
  key: UpgradeKey
): { ok: boolean; coins: number; upgrades: UpgradeLevels; cost: number; promotedTo?: UpgradeMastery['tier'] } {
  const current = upgrades[key];
  if (current >= MAX_TOTAL_UPGRADE_LEVEL) {
    return { ok: false, coins, upgrades, cost: 0 };
  }
  const cost = getUpgradeCost(key, current);
  if (coins < cost) {
    return { ok: false, coins, upgrades, cost };
  }
  const before = getUpgradeMastery(current);
  const nextVal = current + 1;
  const after = getUpgradeMastery(nextVal);
  const promotedTo =
    after.tier !== before.tier || after.marks !== before.marks ? after.tier : undefined;

  return {
    ok: true,
    coins: coins - cost,
    upgrades: {
      ...upgrades,
      [key]: nextVal,
    },
    cost,
    promotedTo,
  };
}

export interface DamageResult {
  hp: number;
  shield: number;
  absorbedByShield: number;
  hpDamage: number;
  dead: boolean;
}

export function applyDamageToPlayer(
  hp: number,
  shield: number,
  incomingDamage: number,
  damageReduction = 0
): DamageResult {
  const clampedRed = Math.max(0, Math.min(0.85, damageReduction));
  const dmg = Math.max(0, Math.round(incomingDamage * (1 - clampedRed)));
  const absorbedByShield = Math.min(shield, dmg);
  const remaining = dmg - absorbedByShield;
  const nextShield = Math.max(0, shield - absorbedByShield);
  const nextHp = Math.max(0, hp - remaining);
  return {
    hp: nextHp,
    shield: nextShield,
    absorbedByShield,
    hpDamage: remaining,
    dead: nextHp <= 0,
  };
}

export interface ChestRewardOutcome {
  upgrades: UpgradeLevels;
  hpHeal: number;
  shieldRestore: number;
  bonusCoins: number;
  weaponBoostDuration: number;
  speedBoostDuration: number;
  protectionDuration: number; // extra zombie protection when chest maxes / promotes an upgrade
  title: string;
  detail: string;
}

export function applySurpriseChestReward(
  rewardType: UpgradeKey,
  upgrades: UpgradeLevels
): ChestRewardOutcome {
  const nextUpgrades = { ...upgrades };
  const currentLevel = nextUpgrades[rewardType];
  const before = getUpgradeMastery(currentLevel);
  const canLevelUp = currentLevel < MAX_TOTAL_UPGRADE_LEVEL;
  if (canLevelUp) {
    nextUpgrades[rewardType] = currentLevel + 1;
  }
  const after = getUpgradeMastery(nextUpgrades[rewardType]);

  // If the chest's gift maxes out the current tier (Sv.8), promotes to Star/Diamond/Super Orb,
  // or the upgrade is already maxed, grant heavy Zombie Protection Shield (-60% incoming damage for 18s)!
  const grantsMaxProtection =
    !canLevelUp ||
    after.isTierMax ||
    after.isUltimate ||
    after.tier !== before.tier ||
    after.marks !== before.marks;
  const protectionDuration = grantsMaxProtection ? 18 : 0;

  const badgeSuffix =
    after.tier === 'orb'
      ? 'Süper Küre'
      : after.tier === 'diamond'
        ? `◆${after.marks} Sv.${after.subLevel}`
        : after.tier === 'star'
          ? `★${after.marks} Sv.${after.subLevel}`
          : `Sv.${after.subLevel}`;

  const protectionDetail = grantsMaxProtection ? ' + 18sn Süper Zombi Koruması (-%60 Hasar)' : '';

  switch (rewardType) {
    case 'weapon':
      return {
        upgrades: nextUpgrades,
        hpHeal: grantsMaxProtection ? 45 : 0,
        shieldRestore: grantsMaxProtection ? 999 : 0,
        bonusCoins: 15,
        weaponBoostDuration: 14,
        speedBoostDuration: 0,
        protectionDuration,
        title: grantsMaxProtection ? 'Sürpriz Silah + Süper Koruma!' : 'Sürpriz Silah Sandığı!',
        detail: `${canLevelUp ? `Silah ${badgeSuffix} + ` : ''}14sn Aşırı Güç${protectionDetail}`,
      };
    case 'health':
      return {
        upgrades: nextUpgrades,
        hpHeal: 999,
        shieldRestore: grantsMaxProtection ? 999 : 0,
        bonusCoins: 10,
        weaponBoostDuration: 0,
        speedBoostDuration: 0,
        protectionDuration,
        title: grantsMaxProtection ? 'Sürpriz Sağlık + Süper Koruma!' : 'Sürpriz Sağlık Sandığı!',
        detail: `${canLevelUp ? `Can ${badgeSuffix} + ` : ''}Tam İyileşme${protectionDetail}`,
      };
    case 'speed':
      return {
        upgrades: nextUpgrades,
        hpHeal: grantsMaxProtection ? 45 : 0,
        shieldRestore: grantsMaxProtection ? 999 : 0,
        bonusCoins: 10,
        weaponBoostDuration: 0,
        speedBoostDuration: 12,
        protectionDuration,
        title: grantsMaxProtection ? 'Sürpriz Hız + Süper Koruma!' : 'Sürpriz Hız Sandığı!',
        detail: `${canLevelUp ? `Hız ${badgeSuffix} + ` : ''}12sn Turbo${protectionDetail}`,
      };
    case 'shield':
      return {
        upgrades: nextUpgrades,
        hpHeal: grantsMaxProtection ? 45 : 0,
        shieldRestore: 999,
        bonusCoins: 10,
        weaponBoostDuration: 0,
        speedBoostDuration: 0,
        protectionDuration,
        title: grantsMaxProtection ? 'Sürpriz Kalkan + Süper Koruma!' : 'Sürpriz Kalkan Sandığı!',
        detail: `${canLevelUp ? `Kalkan ${badgeSuffix} + ` : ''}Tam Zırh${protectionDetail}`,
      };
  }
}

export interface WaveDifficulty {
  maxActiveZombies: number;
  spawnInterval: number;
  hpScale: number;
  speedScale: number;
  lifestealActive: boolean;
  weights: Record<ZombieArchetype, number>;
}

export function computeWaveDifficulty(round: number, elapsedInRound: number): WaveDifficulty {
  const rampFactor = Math.min(1, elapsedInRound / 95);
  const roundOffset = Math.max(0, round - 1);
  const post7 = Math.max(0, round - MAX_SHOTS_SCALING_ROUND);

  const maxActiveZombies = Math.min(
    46,
    Math.round(10 + roundOffset * 4 + rampFactor * (9 + Math.min(5, roundOffset) * 2))
  );
  const spawnInterval = Math.max(
    0.38,
    1.65 - Math.min(6, roundOffset) * 0.16 - post7 * 0.05 - rampFactor * 0.48
  );
  const hpScale = Math.min(MAX_SHOTS_SCALING_ROUND, Math.max(1, round));
  // Rounds 1-7 scale gently; after Round 7 zombies gain a sharp speed boost every round!
  const speedScale = Math.min(
    2.5,
    1 + Math.min(6, roundOffset) * 0.045 + post7 * 0.14 + rampFactor * 0.06
  );

  // All 4 zombie archetypes can spawn randomly right from Round 1, scaling up over time
  const runnerWeight = 0.22 + Math.min(6, roundOffset) * 0.025 + rampFactor * 0.04;
  const bruteWeight = 0.11 + Math.min(6, roundOffset) * 0.025 + rampFactor * 0.04;
  const spitterWeight = 0.15 + Math.min(6, roundOffset) * 0.02 + rampFactor * 0.03;
  const walkerWeight = Math.max(0.24, 1 - runnerWeight - bruteWeight - spitterWeight);

  return {
    maxActiveZombies,
    spawnInterval,
    hpScale,
    speedScale,
    lifestealActive: round > MAX_SHOTS_SCALING_ROUND,
    weights: {
      walker: walkerWeight,
      runner: runnerWeight,
      brute: bruteWeight,
      spitter: spitterWeight,
      boss: 0,
    },
  };
}

export function getDistrictArchetypeWeights(
  baseWeights: Record<ZombieArchetype, number>,
  district: CityChunk['district']
): Record<ZombieArchetype, number> {
  switch (district) {
    case 'avenue':
      return {
        walker: baseWeights.walker,
        runner: baseWeights.runner * 1.45,
        brute: baseWeights.brute * 0.9,
        spitter: baseWeights.spitter * 1.05,
        boss: 0,
      };
    case 'industrial':
      return {
        walker: baseWeights.walker * 0.85,
        runner: baseWeights.runner,
        brute: baseWeights.brute * 1.6,
        spitter: baseWeights.spitter * 1.3,
        boss: 0,
      };
    case 'courtyard':
      return {
        walker: baseWeights.walker * 0.9,
        runner: baseWeights.runner * 1.1,
        brute: baseWeights.brute,
        spitter: baseWeights.spitter * 1.5,
        boss: 0,
      };
    case 'residential':
    default:
      return { ...baseWeights, boss: 0 };
  }
}

export function pickZombieArchetype(
  weights: Record<ZombieArchetype, number>,
  roll01: number
): ZombieArchetype {
  const total = weights.walker + weights.runner + weights.brute + weights.spitter;
  let r = roll01 * total;
  if (r < weights.walker) return 'walker';
  r -= weights.walker;
  if (r < weights.runner) return 'runner';
  r -= weights.runner;
  if (r < weights.brute) return 'brute';
  return 'spitter';
}

export function angleToDirection8(rad: number): Direction8 {
  // Canvas angle: 0 = East, PI/2 = South, PI = West, -PI/2 = North
  const norm = ((rad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const sector = Math.round(norm / (Math.PI / 4)) % 8;
  const dirs: Direction8[] = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return dirs[sector];
}

export function calculateKillScore(baseValue: number, combo: number): number {
  const multiplier = 1 + Math.min(10, Math.max(0, combo - 1)) * 0.15;
  return Math.round(baseValue * multiplier);
}

export function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatUpgradeStatPreview(
  key: UpgradeKey,
  currentLevel: number,
  hunterId: HunterId = 'male'
): { current: string; next: string } {
  const curUp: UpgradeLevels = { weapon: 1, health: 1, speed: 1, shield: 1, [key]: currentLevel };
  const nextLvl = Math.min(MAX_TOTAL_UPGRADE_LEVEL, currentLevel + 1);
  const nextUp: UpgradeLevels = { weapon: 1, health: 1, speed: 1, shield: 1, [key]: nextLvl };
  const curStats = computePlayerStats(curUp, false, false, hunterId);
  const nextStats = computePlayerStats(nextUp, false, false, hunterId);
  const isMax = currentLevel >= MAX_TOTAL_UPGRADE_LEVEL;

  switch (key) {
    case 'weapon':
      return {
        current: `${curStats.damage} Hasar · ${curStats.pellets}x`,
        next: isMax ? 'Son Seviye' : `${nextStats.damage} Hasar · ${nextStats.pellets}x`,
      };
    case 'health':
      return {
        current: `${curStats.maxHp} Can`,
        next: isMax ? 'Son Seviye' : `${nextStats.maxHp} Can`,
      };
    case 'speed':
      return {
        current: `${curStats.moveSpeed} Hız`,
        next: isMax ? 'Son Seviye' : `${nextStats.moveSpeed} Hız`,
      };
    case 'shield':
      return {
        current: `${curStats.maxShield} Zırh`,
        next: isMax ? 'Son Seviye' : `${nextStats.maxShield} Zırh`,
      };
  }
}

const BEST_SCORE_STORAGE_KEY = 'zomshot_best_score_v1';

export function loadBestScore(scope?: string): number {
  try {
    const raw = getScopedStorageItem(BEST_SCORE_STORAGE_KEY, scope);
    if (!raw) return 0;
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number, scope?: string): number {
  const rounded = Math.max(0, Math.round(score));
  try {
    const prev = loadBestScore(scope);
    const best = Math.max(prev, rounded);
    setScopedStorageItem(BEST_SCORE_STORAGE_KEY, String(best), scope);
    return best;
  } catch {
    return rounded;
  }
}

export function clearBestScore(scope?: string): void {
  removeScopedStorageItem(BEST_SCORE_STORAGE_KEY, scope);
}

