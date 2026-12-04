/**
 * Pure domain catalogs and rules for:
 * 1) 10 selectable & independently upgradeable weapons (w0..w9)
 * 2) 10 level-unlocked warrior outfits/armors (o0..o9)
 * 3) 15 redesigned post-apocalyptic street & war vehicles (v0..v14)
 * 4) Rare Chrono Watch ("Zaman Saati") & X-Ray Magnifier zombie body inspection (5 Super + 2 Mega surprises)
 */

import { MAX_TOTAL_UPGRADE_LEVEL } from './rules';
import type { HunterId, UpgradeKey, UpgradeLevels, ZombieArchetype, ZombieGender } from './types';

// ============================================================================
// 1. WEAPON ARSENAL (10 selectable & separately upgradeable firearms)
// ============================================================================

export type WeaponId =
  | 'pipe_pistol'
  | 'flare_sawnoff'
  | 'rust_revolver'
  | 'trench_shotgun'
  | 'scrap_smg'
  | 'lever_carbine'
  | 'heavy_shotgun'
  | 'scope_sniper'
  | 'wasteland_ak'
  | 'rotary_launcher';

export const MAX_WEAPON_UPGRADE_LEVEL = 12;

export interface WeaponSpec {
  id: WeaponId;
  index: number;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  imageUrl: string;
  unlockCost: number; // 0 = unlocked from start
  baseDamage: number;
  damagePerLevel: number;
  baseFireInterval: number; // seconds
  fireIntervalScalePerLevel: number; // e.g. 0.96 -> 4% faster per level
  minFireInterval: number;
  pellets: number;
  spreadRad: number;
  bulletSpeed: number;
  pierce: number;
  splashRadius: number; // >0 for explosive shells (rotary launcher)
  bulletColor: string;
  upgradeBaseCost: number;
  upgradeCostStep: number;
  soundStyle: 'pistol' | 'shotgun' | 'rifle' | 'smg' | 'sniper' | 'launcher';
}

export const WEAPONS_CATALOG: WeaponSpec[] = [
  {
    id: 'pipe_pistol',
    index: 0,
    nameTr: 'Boru Tabanca',
    nameEn: 'Scrap Pipe Pistol',
    descTr: 'Hafif, seri ve güvenilir başlangıç tabancası.',
    descEn: 'Light, snappy and reliable starter pistol.',
    imageUrl: './assets/aistudio/weapons/w0.png',
    unlockCost: 0,
    baseDamage: 26,
    damagePerLevel: 5.5,
    baseFireInterval: 0.28,
    fireIntervalScalePerLevel: 0.965,
    minFireInterval: 0.14,
    pellets: 1,
    spreadRad: 0.035,
    bulletSpeed: 760,
    pierce: 1,
    splashRadius: 0,
    bulletColor: '#ffe082',
    upgradeBaseCost: 22,
    upgradeCostStep: 18,
    soundStyle: 'pistol',
  },
  {
    id: 'flare_sawnoff',
    index: 1,
    nameTr: 'Kısa Namlu Fişek',
    nameEn: 'Flare Hand Cannon',
    descTr: 'Yakın mesafede 3 saçma ile güçlü darbe.',
    descEn: 'Close-range 3-pellet punchy hand cannon.',
    imageUrl: './assets/aistudio/weapons/w1.png',
    unlockCost: 0,
    baseDamage: 22,
    damagePerLevel: 4.8,
    baseFireInterval: 0.44,
    fireIntervalScalePerLevel: 0.96,
    minFireInterval: 0.22,
    pellets: 3,
    spreadRad: 0.22,
    bulletSpeed: 690,
    pierce: 1,
    splashRadius: 0,
    bulletColor: '#ffb35c',
    upgradeBaseCost: 26,
    upgradeCostStep: 20,
    soundStyle: 'shotgun',
  },
  {
    id: 'rust_revolver',
    index: 2,
    nameTr: 'Paslı Altıpatlar',
    nameEn: 'Rusty Revolver',
    descTr: 'Yüksek delici isabetli ağır altıpatlar.',
    descEn: 'Heavy revolver with crisp piercing rounds.',
    imageUrl: './assets/aistudio/weapons/w2.png',
    unlockCost: 110,
    baseDamage: 48,
    damagePerLevel: 9.5,
    baseFireInterval: 0.36,
    fireIntervalScalePerLevel: 0.96,
    minFireInterval: 0.18,
    pellets: 1,
    spreadRad: 0.02,
    bulletSpeed: 860,
    pierce: 2,
    splashRadius: 0,
    bulletColor: '#ffd166',
    upgradeBaseCost: 34,
    upgradeCostStep: 24,
    soundStyle: 'pistol',
  },
  {
    id: 'trench_shotgun',
    index: 3,
    nameTr: 'Kısa Pompalı',
    nameEn: 'Trench Shotgun',
    descTr: 'Geniş 5 saçma ile kalabalık zombi dalgalarını biçer.',
    descEn: '5-pellet wide blast built to clear zombie hordes.',
    imageUrl: './assets/aistudio/weapons/w3.png',
    unlockCost: 175,
    baseDamage: 24,
    damagePerLevel: 5.2,
    baseFireInterval: 0.52,
    fireIntervalScalePerLevel: 0.96,
    minFireInterval: 0.26,
    pellets: 5,
    spreadRad: 0.3,
    bulletSpeed: 710,
    pierce: 1,
    splashRadius: 0,
    bulletColor: '#ff9f43',
    upgradeBaseCost: 40,
    upgradeCostStep: 26,
    soundStyle: 'shotgun',
  },
  {
    id: 'scrap_smg',
    index: 4,
    nameTr: 'Hurda SMG',
    nameEn: 'Scrap SMG',
    descTr: 'Çok yüksek atış hızı ile kesintisiz mermi yağmuru.',
    descEn: 'Blazing rapid-fire submachine gun.',
    imageUrl: './assets/aistudio/weapons/w4.png',
    unlockCost: 240,
    baseDamage: 18,
    damagePerLevel: 4.2,
    baseFireInterval: 0.115,
    fireIntervalScalePerLevel: 0.97,
    minFireInterval: 0.068,
    pellets: 1,
    spreadRad: 0.095,
    bulletSpeed: 790,
    pierce: 1,
    splashRadius: 0,
    bulletColor: '#ffe999',
    upgradeBaseCost: 44,
    upgradeCostStep: 28,
    soundStyle: 'smg',
  },
  {
    id: 'lever_carbine',
    index: 5,
    nameTr: 'Manivelalı Karabina',
    nameEn: 'Lever Carbine',
    descTr: 'Uzun menzilli, yüksek hızlı delici karabina.',
    descEn: 'Long-range high-velocity piercing repeater.',
    imageUrl: './assets/aistudio/weapons/w5.png',
    unlockCost: 340,
    baseDamage: 56,
    damagePerLevel: 11.5,
    baseFireInterval: 0.34,
    fireIntervalScalePerLevel: 0.96,
    minFireInterval: 0.17,
    pellets: 1,
    spreadRad: 0.015,
    bulletSpeed: 940,
    pierce: 3,
    splashRadius: 0,
    bulletColor: '#8be9fd',
    upgradeBaseCost: 52,
    upgradeCostStep: 32,
    soundStyle: 'rifle',
  },
  {
    id: 'heavy_shotgun',
    index: 6,
    nameTr: 'Ağır Pompalı',
    nameEn: 'Heavy Pump Shotgun',
    descTr: '7 ağır saçma ile zırhlı zombileri bile geri savurur.',
    descEn: '7 heavy pellets with crushing knockback.',
    imageUrl: './assets/aistudio/weapons/w6.png',
    unlockCost: 460,
    baseDamage: 29,
    damagePerLevel: 6.4,
    baseFireInterval: 0.56,
    fireIntervalScalePerLevel: 0.96,
    minFireInterval: 0.27,
    pellets: 7,
    spreadRad: 0.34,
    bulletSpeed: 740,
    pierce: 2,
    splashRadius: 0,
    bulletColor: '#ff7b3a',
    upgradeBaseCost: 58,
    upgradeCostStep: 36,
    soundStyle: 'shotgun',
  },
  {
    id: 'scope_sniper',
    index: 7,
    nameTr: 'Keskin Nişancı',
    nameEn: 'Scoped Sniper',
    descTr: 'Devasa tek atış hasarı ve 5 zombi delen mermiler.',
    descEn: 'Massive single-shot damage piercing up to 5 zombies.',
    imageUrl: './assets/aistudio/weapons/w7.png',
    unlockCost: 600,
    baseDamage: 128,
    damagePerLevel: 24,
    baseFireInterval: 0.62,
    fireIntervalScalePerLevel: 0.955,
    minFireInterval: 0.28,
    pellets: 1,
    spreadRad: 0.005,
    bulletSpeed: 1160,
    pierce: 5,
    splashRadius: 0,
    bulletColor: '#66f0ff',
    upgradeBaseCost: 66,
    upgradeCostStep: 40,
    soundStyle: 'sniper',
  },
  {
    id: 'wasteland_ak',
    index: 8,
    nameTr: 'Kıyamet AK-47',
    nameEn: 'Wasteland AK-47',
    descTr: 'Dengeli yüksek hasarlı tam otomatik saldırı tüfeği.',
    descEn: 'High-DPS full-auto wasteland assault rifle.',
    imageUrl: './assets/aistudio/weapons/w8.png',
    unlockCost: 780,
    baseDamage: 38,
    damagePerLevel: 8.2,
    baseFireInterval: 0.14,
    fireIntervalScalePerLevel: 0.968,
    minFireInterval: 0.08,
    pellets: 1,
    spreadRad: 0.045,
    bulletSpeed: 920,
    pierce: 2,
    splashRadius: 0,
    bulletColor: '#ffd454',
    upgradeBaseCost: 74,
    upgradeCostStep: 44,
    soundStyle: 'rifle',
  },
  {
    id: 'rotary_launcher',
    index: 9,
    nameTr: 'Döner Bomba Atar',
    nameEn: 'Rotary Grenade Launcher',
    descTr: 'Patlayıcı şarapnel mermileriyle tüm grubu havaya uçurur!',
    descEn: 'Explosive shrapnel shells obliterating entire packs!',
    imageUrl: './assets/aistudio/weapons/w9.png',
    unlockCost: 1100,
    baseDamage: 115,
    damagePerLevel: 22,
    baseFireInterval: 0.68,
    fireIntervalScalePerLevel: 0.955,
    minFireInterval: 0.32,
    pellets: 1,
    spreadRad: 0.04,
    bulletSpeed: 640,
    pierce: 1,
    splashRadius: 108,
    bulletColor: '#ff5252',
    upgradeBaseCost: 90,
    upgradeCostStep: 52,
    soundStyle: 'launcher',
  },
];

export const WEAPON_MAP: Record<WeaponId, WeaponSpec> = WEAPONS_CATALOG.reduce(
  (acc, spec) => {
    acc[spec.id] = spec;
    return acc;
  },
  {} as Record<WeaponId, WeaponSpec>
);

export type WeaponLevelsMap = Record<WeaponId, number>;

export function createInitialWeaponLevels(): WeaponLevelsMap {
  return {
    pipe_pistol: 1,
    flare_sawnoff: 1,
    rust_revolver: 0,
    trench_shotgun: 0,
    scrap_smg: 0,
    lever_carbine: 0,
    heavy_shotgun: 0,
    scope_sniper: 0,
    wasteland_ak: 0,
    rotary_launcher: 0,
  };
}

export function isWeaponUnlocked(levels: WeaponLevelsMap, id: WeaponId): boolean {
  return (levels[id] ?? 0) >= 1;
}

export function getWeaponUpgradeCost(id: WeaponId, currentLevel: number): number {
  const spec = WEAPON_MAP[id];
  if (currentLevel <= 0) return spec.unlockCost;
  return Math.round(spec.upgradeBaseCost + (currentLevel - 1) * spec.upgradeCostStep * (1 + (currentLevel - 1) * 0.08));
}

export function canAffordWeaponAction(
  coins: number,
  id: WeaponId,
  levels: WeaponLevelsMap
): boolean {
  const lv = levels[id] ?? 0;
  if (lv >= MAX_WEAPON_UPGRADE_LEVEL) return false;
  return coins >= getWeaponUpgradeCost(id, lv);
}

export function applyWeaponPurchaseOrUpgrade(
  coins: number,
  id: WeaponId,
  levels: WeaponLevelsMap
): { success: boolean; coins: number; levels: WeaponLevelsMap; action: 'unlock' | 'upgrade' | 'none' } {
  const lv = levels[id] ?? 0;
  if (lv >= MAX_WEAPON_UPGRADE_LEVEL) {
    return { success: false, coins, levels, action: 'none' };
  }
  const cost = getWeaponUpgradeCost(id, lv);
  if (coins < cost) {
    return { success: false, coins, levels, action: 'none' };
  }
  return {
    success: true,
    coins: coins - cost,
    levels: {
      ...levels,
      [id]: lv + 1,
    },
    action: lv === 0 ? 'unlock' : 'upgrade',
  };
}

export interface ComputedWeaponCombatStats {
  weaponId: WeaponId;
  weaponName: string;
  damage: number;
  fireInterval: number;
  pellets: number;
  spreadRad: number;
  bulletSpeed: number;
  pierce: number;
  splashRadius: number;
  bulletColor: string;
  soundStyle: WeaponSpec['soundStyle'];
}

export function computeWeaponCombatStats(
  weaponId: WeaponId,
  weaponLevel: number,
  globalWeaponUpgradeLevel: number,
  weaponBoostActive: boolean,
  hunterId: HunterId
): ComputedWeaponCombatStats {
  const spec = WEAPON_MAP[weaponId] ?? WEAPONS_CATALOG[0];
  const lv = Math.max(1, Math.min(MAX_WEAPON_UPGRADE_LEVEL, weaponLevel || 1));
  const globalBonusMult = 1 + Math.max(0, globalWeaponUpgradeLevel - 1) * 0.06;
  const hunterDamageMult =
    hunterId === 'male' || hunterId === 'male3'
      ? 1.05
      : hunterId === 'female2'
        ? 1.04
        : 1.0;
  const hunterFireMult =
    hunterId === 'female3'
      ? 0.91
      : hunterId === 'female' || hunterId === 'male2'
        ? 0.94
        : 1.0;

  let damage = Math.round((spec.baseDamage + (lv - 1) * spec.damagePerLevel) * globalBonusMult * hunterDamageMult);
  let fireInterval = Math.max(
    spec.minFireInterval,
    spec.baseFireInterval * Math.pow(spec.fireIntervalScalePerLevel, lv - 1) * hunterFireMult
  );
  let pellets = spec.pellets + (spec.pellets >= 3 && lv >= 6 ? 1 : 0) + (spec.pellets >= 5 && lv >= 10 ? 1 : 0);
  let pierce = spec.pierce + (lv >= 5 ? 1 : 0) + (lv >= 9 ? 1 : 0);
  const splashRadius = spec.splashRadius > 0 ? spec.splashRadius + (lv - 1) * 6 : 0;

  if (weaponBoostActive) {
    damage = Math.round(damage * 1.45);
    fireInterval = Math.max(0.058, fireInterval * 0.78);
    pellets += spec.pellets >= 3 ? 1 : 0;
  }

  return {
    weaponId: spec.id,
    weaponName: spec.nameTr,
    damage,
    fireInterval: Number(fireInterval.toFixed(3)),
    pellets,
    spreadRad: spec.spreadRad,
    bulletSpeed: spec.bulletSpeed + (lv - 1) * 14,
    pierce,
    splashRadius,
    bulletColor: spec.bulletColor,
    soundStyle: spec.soundStyle,
  };
}

export type CasingShape = 'brass' | 'magnum' | 'shotgun_hull' | 'steel' | 'bottleneck' | 'grenade_hull';

export interface WeaponCasingSpec {
  weaponId: WeaponId;
  shape: CasingShape;
  length: number;
  thickness: number;
  bodyColor: string;
  rimColor: string;
  highlightColor: string;
  bandColor?: string;
  ejectSpeedMin: number;
  ejectSpeedMax: number;
  spinSpeed: number;
  smokePuff: boolean;
}

export const WEAPON_CASING_SPECS: Record<WeaponId, WeaponCasingSpec> = {
  pipe_pistol: {
    weaponId: 'pipe_pistol',
    shape: 'brass',
    length: 4.8,
    thickness: 1.9,
    bodyColor: '#e2ba4f',
    rimColor: '#b38928',
    highlightColor: '#fff4bd',
    ejectSpeedMin: 56,
    ejectSpeedMax: 88,
    spinSpeed: 16,
    smokePuff: false,
  },
  flare_sawnoff: {
    weaponId: 'flare_sawnoff',
    shape: 'shotgun_hull',
    length: 6.4,
    thickness: 3.1,
    bodyColor: '#e86824',
    rimColor: '#f0c44d',
    highlightColor: '#ffd49c',
    ejectSpeedMin: 48,
    ejectSpeedMax: 78,
    spinSpeed: 12,
    smokePuff: true,
  },
  rust_revolver: {
    weaponId: 'rust_revolver',
    shape: 'magnum',
    length: 6.0,
    thickness: 2.5,
    bodyColor: '#cc823b',
    rimColor: '#f2c16b',
    highlightColor: '#ffe3b3',
    ejectSpeedMin: 42,
    ejectSpeedMax: 68,
    spinSpeed: 11,
    smokePuff: false,
  },
  trench_shotgun: {
    weaponId: 'trench_shotgun',
    shape: 'shotgun_hull',
    length: 7.4,
    thickness: 3.0,
    bodyColor: '#c92a2a',
    rimColor: '#e6b843',
    highlightColor: '#ff8a8a',
    ejectSpeedMin: 64,
    ejectSpeedMax: 102,
    spinSpeed: 14,
    smokePuff: false,
  },
  scrap_smg: {
    weaponId: 'scrap_smg',
    shape: 'steel',
    length: 4.2,
    thickness: 1.7,
    bodyColor: '#b4c2cf',
    rimColor: '#7a8a99',
    highlightColor: '#f2f7fc',
    ejectSpeedMin: 78,
    ejectSpeedMax: 126,
    spinSpeed: 24,
    smokePuff: false,
  },
  lever_carbine: {
    weaponId: 'lever_carbine',
    shape: 'bottleneck',
    length: 7.6,
    thickness: 2.2,
    bodyColor: '#e8bf4d',
    rimColor: '#b8861e',
    highlightColor: '#fff6c7',
    ejectSpeedMin: 70,
    ejectSpeedMax: 108,
    spinSpeed: 15,
    smokePuff: false,
  },
  heavy_shotgun: {
    weaponId: 'heavy_shotgun',
    shape: 'shotgun_hull',
    length: 8.2,
    thickness: 3.4,
    bodyColor: '#286e42',
    rimColor: '#f2ca52',
    highlightColor: '#7de0a3',
    ejectSpeedMin: 66,
    ejectSpeedMax: 104,
    spinSpeed: 12,
    smokePuff: false,
  },
  scope_sniper: {
    weaponId: 'scope_sniper',
    shape: 'bottleneck',
    length: 9.8,
    thickness: 2.6,
    bodyColor: '#d49a35',
    rimColor: '#ffe07d',
    highlightColor: '#fff9d6',
    bandColor: '#7de8ff',
    ejectSpeedMin: 52,
    ejectSpeedMax: 84,
    spinSpeed: 9,
    smokePuff: false,
  },
  wasteland_ak: {
    weaponId: 'wasteland_ak',
    shape: 'bottleneck',
    length: 7.2,
    thickness: 2.3,
    bodyColor: '#69785a',
    rimColor: '#c98842',
    highlightColor: '#c3d6b2',
    ejectSpeedMin: 82,
    ejectSpeedMax: 124,
    spinSpeed: 20,
    smokePuff: false,
  },
  rotary_launcher: {
    weaponId: 'rotary_launcher',
    shape: 'grenade_hull',
    length: 10.2,
    thickness: 4.4,
    bodyColor: '#485443',
    rimColor: '#d4a644',
    highlightColor: '#98ad8f',
    bandColor: '#ff4d42',
    ejectSpeedMin: 44,
    ejectSpeedMax: 72,
    spinSpeed: 8,
    smokePuff: true,
  },
};

export function getWeaponCasingSpec(weaponId: WeaponId): WeaponCasingSpec {
  return WEAPON_CASING_SPECS[weaponId] ?? WEAPON_CASING_SPECS.pipe_pistol;
}

export interface WeaponHandHoldSpec {
  weaponId: WeaponId;
  /** Clockwise rotation (radians) needed to align the raw PNG barrel to dead horizontal +X */
  normalizeRad: number;
  /** Target rendered length (px) when held by the warrior in-game */
  drawLength: number;
  /** Anchor offset forward along aim direction from warrior torso center */
  forwardOffset: number;
  /** Muzzle tip distance from player torso center for accurate flash/bullet alignment */
  muzzleDist: number;
  /** Slight vertical grip offset so hand aligns cleanly with handle */
  gripOffsetY: number;
}

export const WEAPON_HAND_HOLD_SPECS: Record<WeaponId, WeaponHandHoldSpec> = {
  pipe_pistol: { weaponId: 'pipe_pistol', normalizeRad: 0.74, drawLength: 28, forwardOffset: 10, muzzleDist: 25, gripOffsetY: 3 },
  flare_sawnoff: { weaponId: 'flare_sawnoff', normalizeRad: 0.90, drawLength: 31, forwardOffset: 10, muzzleDist: 27, gripOffsetY: 3 },
  rust_revolver: { weaponId: 'rust_revolver', normalizeRad: 0.78, drawLength: 30, forwardOffset: 11, muzzleDist: 27, gripOffsetY: 3 },
  trench_shotgun: { weaponId: 'trench_shotgun', normalizeRad: 0.98, drawLength: 42, forwardOffset: 8, muzzleDist: 32, gripOffsetY: 2 },
  scrap_smg: { weaponId: 'scrap_smg', normalizeRad: 0.96, drawLength: 40, forwardOffset: 8, muzzleDist: 31, gripOffsetY: 3 },
  lever_carbine: { weaponId: 'lever_carbine', normalizeRad: 0.97, drawLength: 48, forwardOffset: 7, muzzleDist: 35, gripOffsetY: 2 },
  heavy_shotgun: { weaponId: 'heavy_shotgun', normalizeRad: 1.0, drawLength: 49, forwardOffset: 7, muzzleDist: 36, gripOffsetY: 2 },
  scope_sniper: { weaponId: 'scope_sniper', normalizeRad: 1.02, drawLength: 56, forwardOffset: 8, muzzleDist: 40, gripOffsetY: 2 },
  wasteland_ak: { weaponId: 'wasteland_ak', normalizeRad: 1.0, drawLength: 48, forwardOffset: 7, muzzleDist: 35, gripOffsetY: 3 },
  rotary_launcher: { weaponId: 'rotary_launcher', normalizeRad: 1.02, drawLength: 46, forwardOffset: 8, muzzleDist: 34, gripOffsetY: 3 },
};

export function getWeaponHandHoldSpec(weaponId: WeaponId): WeaponHandHoldSpec {
  return WEAPON_HAND_HOLD_SPECS[weaponId] ?? WEAPON_HAND_HOLD_SPECS.pipe_pistol;
}

// ============================================================================
// 2. WARRIOR OUTFITS / ARMOR MODELS (10 level-unlocked models, o0..o9)
// ============================================================================

export type OutfitId =
  | 'street_leather'
  | 'plate_hoodie'
  | 'camo_bandolier'
  | 'iron_apron'
  | 'merc_coat'
  | 'raider_spikes'
  | 'pauldron_vest'
  | 'commando_rig'
  | 'chain_warlord'
  | 'juggernaut_steel';

export const MAX_OUTFIT_UPGRADE_LEVEL = 12;

export type OutfitLevelsMap = Record<OutfitId, number>;

export interface OutfitSpec {
  id: OutfitId;
  index: number;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  imageUrl: string;
  unlockLevel: number; // Unlocked when player highest round/level >= unlockLevel
  upgradeBaseCost: number; // Coin cost to upgrade from Lv 1 -> Lv 2
  upgradeCostStep: number; // Additional coin cost per level
  bonusHp: number;
  bonusShield: number;
  bonusArmor: number; // fraction [0..0.38] base damage reduction
  bonusSpeedPct: number; // percentage speed boost
  hpPerLevel: number;
  shieldPerLevel: number;
  armorPerLevel: number;
  speedPctPerLevel: number;
  accentHex: string;
  trimHex: string;
}

export const OUTFITS_CATALOG: OutfitSpec[] = [
  {
    id: 'street_leather',
    index: 0,
    nameTr: 'Deri Sokak Ceketi',
    nameEn: 'Street Leather Jacket',
    descTr: 'Hafif başlangıç kıyafeti · +%5 Hız, +10 Can',
    descEn: 'Light starter outfit · +5% Speed, +10 HP',
    imageUrl: './assets/aistudio/outfits/o0.png',
    unlockLevel: 1,
    upgradeBaseCost: 22,
    upgradeCostStep: 16,
    bonusHp: 10,
    bonusShield: 0,
    bonusArmor: 0.03,
    bonusSpeedPct: 5,
    hpPerLevel: 8,
    shieldPerLevel: 4,
    armorPerLevel: 0.014,
    speedPctPerLevel: 1.2,
    accentHex: '#7c5c42',
    trimHex: '#d4a36a',
  },
  {
    id: 'plate_hoodie',
    index: 1,
    nameTr: 'Çelik Göğüs Kapüşon',
    nameEn: 'Plated Survivor Hoodie',
    descTr: 'Örnek başlangıç zırhı · +%7 Zırh, +18 Can',
    descEn: 'Starter plated hoodie · +7% Armor, +18 HP',
    imageUrl: './assets/aistudio/outfits/o1.png',
    unlockLevel: 1,
    upgradeBaseCost: 28,
    upgradeCostStep: 20,
    bonusHp: 18,
    bonusShield: 8,
    bonusArmor: 0.07,
    bonusSpeedPct: 2,
    hpPerLevel: 10,
    shieldPerLevel: 5,
    armorPerLevel: 0.015,
    speedPctPerLevel: 1.0,
    accentHex: '#63707a',
    trimHex: '#b4c6d4',
  },
  {
    id: 'camo_bandolier',
    index: 2,
    nameTr: 'Kamuflaj Fişeklik',
    nameEn: 'Camo Bandolier Rig',
    descTr: 'Hızlı izci kıyafeti · +%10 Zırh, +%8 Hız, +28 Can',
    descEn: 'Agile scout camo · +10% Armor, +8% Speed, +28 HP',
    imageUrl: './assets/aistudio/outfits/o2.png',
    unlockLevel: 2,
    upgradeBaseCost: 34,
    upgradeCostStep: 24,
    bonusHp: 28,
    bonusShield: 14,
    bonusArmor: 0.1,
    bonusSpeedPct: 8,
    hpPerLevel: 11,
    shieldPerLevel: 6,
    armorPerLevel: 0.015,
    speedPctPerLevel: 1.4,
    accentHex: '#4f6b47',
    trimHex: '#92b882',
  },
  {
    id: 'iron_apron',
    index: 3,
    nameTr: 'Demirci Zırh Önlük',
    nameEn: 'Blacksmith Iron Apron',
    descTr: 'Isırık korumalı ağır önlük · +%14 Zırh, +45 Can',
    descEn: 'Bite-resistant iron apron · +14% Armor, +45 HP',
    imageUrl: './assets/aistudio/outfits/o3.png',
    unlockLevel: 3,
    upgradeBaseCost: 42,
    upgradeCostStep: 28,
    bonusHp: 45,
    bonusShield: 20,
    bonusArmor: 0.14,
    bonusSpeedPct: 0,
    hpPerLevel: 14,
    shieldPerLevel: 7,
    armorPerLevel: 0.017,
    speedPctPerLevel: 0.8,
    accentHex: '#7a4d34',
    trimHex: '#c9885b',
  },
  {
    id: 'merc_coat',
    index: 4,
    nameTr: 'Paralı Asker Paltosu',
    nameEn: 'Mercenary Field Coat',
    descTr: 'Omuz zırhlı uzun palto · +%16 Zırh, +%9 Hız, +55 Can',
    descEn: 'Armored trench coat · +16% Armor, +9% Speed, +55 HP',
    imageUrl: './assets/aistudio/outfits/o4.png',
    unlockLevel: 4,
    upgradeBaseCost: 50,
    upgradeCostStep: 32,
    bonusHp: 55,
    bonusShield: 26,
    bonusArmor: 0.16,
    bonusSpeedPct: 9,
    hpPerLevel: 15,
    shieldPerLevel: 8,
    armorPerLevel: 0.017,
    speedPctPerLevel: 1.3,
    accentHex: '#596142',
    trimHex: '#c2b278',
  },
  {
    id: 'raider_spikes',
    index: 5,
    nameTr: 'Çivili Akıncı Derisi',
    nameEn: 'Spiked Raider Leather',
    descTr: 'Çivili omuz & bacak koruma · +%19 Zırh, +%11 Hız, +70 Can',
    descEn: 'Spiked raider gear · +19% Armor, +11% Speed, +70 HP',
    imageUrl: './assets/aistudio/outfits/o5.png',
    unlockLevel: 5,
    upgradeBaseCost: 58,
    upgradeCostStep: 36,
    bonusHp: 70,
    bonusShield: 32,
    bonusArmor: 0.19,
    bonusSpeedPct: 11,
    hpPerLevel: 17,
    shieldPerLevel: 9,
    armorPerLevel: 0.018,
    speedPctPerLevel: 1.4,
    accentHex: '#7d442d',
    trimHex: '#e69b5c',
  },
  {
    id: 'pauldron_vest',
    index: 6,
    nameTr: 'Demir Omuzluk Yelek',
    nameEn: 'Iron Pauldron Vest',
    descTr: 'Güçlendirilmiş demir omuzluk · +%23 Zırh, +90 Can, +42 Kalkan',
    descEn: 'Reinforced shoulder armor · +23% Armor, +90 HP, +42 Shield',
    imageUrl: './assets/aistudio/outfits/o6.png',
    unlockLevel: 6,
    upgradeBaseCost: 66,
    upgradeCostStep: 42,
    bonusHp: 90,
    bonusShield: 42,
    bonusArmor: 0.23,
    bonusSpeedPct: 6,
    hpPerLevel: 19,
    shieldPerLevel: 11,
    armorPerLevel: 0.018,
    speedPctPerLevel: 1.0,
    accentHex: '#736c54',
    trimHex: '#d9c598',
  },
  {
    id: 'commando_rig',
    index: 7,
    nameTr: 'Komando Taktik Takım',
    nameEn: 'Commando Tactical Rig',
    descTr: 'Askeri hücum donanımı · +%27 Zırh, +%10 Hız, +115 Can, +55 Kalkan',
    descEn: 'Full military rig · +27% Armor, +10% Speed, +115 HP, +55 Shield',
    imageUrl: './assets/aistudio/outfits/o7.png',
    unlockLevel: 7,
    upgradeBaseCost: 75,
    upgradeCostStep: 48,
    bonusHp: 115,
    bonusShield: 55,
    bonusArmor: 0.27,
    bonusSpeedPct: 10,
    hpPerLevel: 21,
    shieldPerLevel: 12,
    armorPerLevel: 0.019,
    speedPctPerLevel: 1.3,
    accentHex: '#3f5c43',
    trimHex: '#79c987',
  },
  {
    id: 'chain_warlord',
    index: 8,
    nameTr: 'Zincirli Kıyım Zırhı',
    nameEn: 'Chained Warlord Armor',
    descTr: 'Ağır zincirli savaş zırhı · +%32 Zırh, +145 Can, +70 Kalkan',
    descEn: 'Heavy chained plate · +32% Armor, +145 HP, +70 Shield',
    imageUrl: './assets/aistudio/outfits/o8.png',
    unlockLevel: 9,
    upgradeBaseCost: 85,
    upgradeCostStep: 54,
    bonusHp: 145,
    bonusShield: 70,
    bonusArmor: 0.32,
    bonusSpeedPct: 7,
    hpPerLevel: 23,
    shieldPerLevel: 14,
    armorPerLevel: 0.02,
    speedPctPerLevel: 1.1,
    accentHex: '#593b34',
    trimHex: '#f08c5c',
  },
  {
    id: 'juggernaut_steel',
    index: 9,
    nameTr: 'Kıyamet Juggernaut',
    nameEn: 'Apocalypse Juggernaut',
    descTr: 'Efsanevi tam çelik zırh · +%38 Zırh, +%10 Hız, +185 Can, +95 Kalkan',
    descEn: 'Legendary full steel armor · +38% Armor, +10% Speed, +185 HP, +95 Shield',
    imageUrl: './assets/aistudio/outfits/o9.png',
    unlockLevel: 11,
    upgradeBaseCost: 95,
    upgradeCostStep: 62,
    bonusHp: 185,
    bonusShield: 95,
    bonusArmor: 0.38,
    bonusSpeedPct: 10,
    hpPerLevel: 26,
    shieldPerLevel: 16,
    armorPerLevel: 0.02,
    speedPctPerLevel: 1.2,
    accentHex: '#4f5f6e',
    trimHex: '#72e3ff',
  },
];

export const OUTFIT_MAP: Record<OutfitId, OutfitSpec> = OUTFITS_CATALOG.reduce(
  (acc, spec) => {
    acc[spec.id] = spec;
    return acc;
  },
  {} as Record<OutfitId, OutfitSpec>
);

export function createInitialOutfitLevels(): OutfitLevelsMap {
  return {
    street_leather: 1,
    plate_hoodie: 1,
    camo_bandolier: 1,
    iron_apron: 1,
    merc_coat: 1,
    raider_spikes: 1,
    pauldron_vest: 1,
    commando_rig: 1,
    chain_warlord: 1,
    juggernaut_steel: 1,
  };
}

export function isOutfitUnlocked(
  outfitId: OutfitId,
  playerLevel: number,
  levels?: OutfitLevelsMap
): boolean {
  const spec = OUTFIT_MAP[outfitId];
  if (!spec) return false;
  if (playerLevel >= spec.unlockLevel) return true;
  return (levels?.[outfitId] ?? 1) > 1;
}

export function getOutfitUpgradeCost(outfitId: OutfitId, currentLevel: number): number {
  const spec = OUTFIT_MAP[outfitId];
  if (!spec) return 0;
  const lv = Math.max(1, Math.floor(currentLevel));
  if (lv >= MAX_OUTFIT_UPGRADE_LEVEL) return 0;
  return spec.upgradeBaseCost + (lv - 1) * spec.upgradeCostStep;
}

export function canAffordOutfitUpgrade(
  coins: number,
  outfitId: OutfitId,
  levels: OutfitLevelsMap,
  playerLevel: number
): boolean {
  if (!isOutfitUnlocked(outfitId, playerLevel, levels)) return false;
  const lv = Math.max(1, Math.floor(levels[outfitId] ?? 1));
  if (lv >= MAX_OUTFIT_UPGRADE_LEVEL) return false;
  const cost = getOutfitUpgradeCost(outfitId, lv);
  return cost > 0 && coins >= cost;
}

export function applyOutfitUpgrade(
  coins: number,
  outfitId: OutfitId,
  levels: OutfitLevelsMap,
  playerLevel: number
): {
  success: boolean;
  coins: number;
  levels: OutfitLevelsMap;
  newLevel: number;
  cost: number;
} {
  const lv = Math.max(1, Math.floor(levels[outfitId] ?? 1));
  if (!isOutfitUnlocked(outfitId, playerLevel, levels) || lv >= MAX_OUTFIT_UPGRADE_LEVEL) {
    return { success: false, coins, levels, newLevel: lv, cost: 0 };
  }
  const cost = getOutfitUpgradeCost(outfitId, lv);
  if (cost <= 0 || coins < cost) {
    return { success: false, coins, levels, newLevel: lv, cost };
  }
  const nextLv = Math.min(MAX_OUTFIT_UPGRADE_LEVEL, lv + 1);
  return {
    success: true,
    coins: coins - cost,
    levels: { ...levels, [outfitId]: nextLv },
    newLevel: nextLv,
    cost,
  };
}

export interface ComputedOutfitStats {
  outfitId: OutfitId;
  level: number;
  bonusHp: number;
  bonusShield: number;
  bonusArmor: number;
  bonusSpeedPct: number;
}

export function computeOutfitStats(outfitId: OutfitId, outfitLevel: number): ComputedOutfitStats {
  const spec = OUTFIT_MAP[outfitId] ?? OUTFIT_MAP.street_leather;
  const lv = Math.max(1, Math.min(MAX_OUTFIT_UPGRADE_LEVEL, Math.floor(outfitLevel || 1)));
  const extra = lv - 1;
  return {
    outfitId: spec.id,
    level: lv,
    bonusHp: Math.round(spec.bonusHp + extra * spec.hpPerLevel),
    bonusShield: Math.round(spec.bonusShield + extra * spec.shieldPerLevel),
    bonusArmor: Math.min(0.58, Number((spec.bonusArmor + extra * spec.armorPerLevel).toFixed(3))),
    bonusSpeedPct: Math.round((spec.bonusSpeedPct + extra * spec.speedPctPerLevel) * 10) / 10,
  };
}

export function getUnlockedOutfits(playerLevel: number): OutfitSpec[] {
  return OUTFITS_CATALOG.filter((o) => playerLevel >= o.unlockLevel);
}

// ============================================================================
// 3. 15 REDESIGNED VEHICLES (matching araçlar.jfif, v0..v14)
// ============================================================================

export interface VehicleModelSpec {
  variant: number;
  id: string;
  nameTr: string;
  nameEn: string;
  imageUrl: string;
  length: number;
  width: number;
  maxFuel: number;
  speedMult: number;
  ramRadiusBonus: number;
  hasTurret: boolean;
  isArmored: boolean;
  isPolice?: boolean;
}

export const VEHICLES_CATALOG: VehicleModelSpec[] = [
  { variant: 0, id: 'wreck_sedan', nameTr: 'Kurşunlu Sedan', nameEn: 'Bullet Sedan', imageUrl: './assets/aistudio/vehicles/v0.png', length: 92, width: 48, maxFuel: 100, speedMult: 1.0, ramRadiusBonus: 0, hasTurret: false, isArmored: false },
  { variant: 1, id: 'yellow_taxi', nameTr: 'Sarı Taksi', nameEn: 'Yellow Taxi', imageUrl: './assets/aistudio/vehicles/v1.png', length: 92, width: 48, maxFuel: 105, speedMult: 1.12, ramRadiusBonus: 0, hasTurret: false, isArmored: false },
  { variant: 2, id: 'police_cruiser', nameTr: 'Polis Devriye', nameEn: 'Police Cruiser', imageUrl: './assets/aistudio/vehicles/v2.png', length: 94, width: 50, maxFuel: 110, speedMult: 1.15, ramRadiusBonus: 2, hasTurret: false, isArmored: false, isPolice: true },
  { variant: 3, id: 'city_bus', nameTr: 'Grafiti Otobüs', nameEn: 'City Bus', imageUrl: './assets/aistudio/vehicles/v3.png', length: 122, width: 58, maxFuel: 140, speedMult: 0.88, ramRadiusBonus: 12, hasTurret: false, isArmored: true },
  { variant: 4, id: 'white_van', nameTr: 'Beyaz Panelvan', nameEn: 'White Panel Van', imageUrl: './assets/aistudio/vehicles/v4.png', length: 98, width: 52, maxFuel: 115, speedMult: 0.98, ramRadiusBonus: 4, hasTurret: false, isArmored: false },
  { variant: 5, id: 'orange_camper', nameTr: 'Turuncu Karavan', nameEn: 'Rusty Camper Van', imageUrl: './assets/aistudio/vehicles/v5.png', length: 100, width: 52, maxFuel: 120, speedMult: 0.96, ramRadiusBonus: 4, hasTurret: false, isArmored: false },
  { variant: 6, id: 'beige_sedan', nameTr: 'Klasik Sedan', nameEn: 'Classic Sedan', imageUrl: './assets/aistudio/vehicles/v6.png', length: 92, width: 48, maxFuel: 100, speedMult: 1.04, ramRadiusBonus: 0, hasTurret: false, isArmored: false },
  { variant: 7, id: 'polis_tr', nameTr: 'POLİS Aracı', nameEn: 'POLIS Interceptor', imageUrl: './assets/aistudio/vehicles/v7.png', length: 94, width: 50, maxFuel: 115, speedMult: 1.18, ramRadiusBonus: 4, hasTurret: false, isArmored: false, isPolice: true },
  { variant: 8, id: 'turret_van', nameTr: 'Taretli Taktik Van', nameEn: 'Turret Tactical Van', imageUrl: './assets/aistudio/vehicles/v8.png', length: 104, width: 54, maxFuel: 135, speedMult: 1.0, ramRadiusBonus: 8, hasTurret: true, isArmored: true },
  { variant: 9, id: 'dark_cargo', nameTr: 'Karanlık Kargo Van', nameEn: 'Armored Cargo Van', imageUrl: './assets/aistudio/vehicles/v9.png', length: 100, width: 52, maxFuel: 120, speedMult: 0.99, ramRadiusBonus: 5, hasTurret: false, isArmored: true },
  { variant: 10, id: 'fire_truck', nameTr: 'İtfaiye Kamyonu', nameEn: 'Fire Truck', imageUrl: './assets/aistudio/vehicles/v10.png', length: 124, width: 60, maxFuel: 150, speedMult: 0.92, ramRadiusBonus: 14, hasTurret: false, isArmored: true },
  { variant: 11, id: 'war_suv', nameTr: 'Çivili 4×4 Taret', nameEn: 'Spiked Turret 4×4', imageUrl: './assets/aistudio/vehicles/v11.png', length: 106, width: 56, maxFuel: 145, speedMult: 1.08, ramRadiusBonus: 12, hasTurret: true, isArmored: true },
  { variant: 12, id: 'saw_pickup', nameTr: 'Testereli Pikap', nameEn: 'Sawblade Pickup', imageUrl: './assets/aistudio/vehicles/v12.png', length: 108, width: 56, maxFuel: 140, speedMult: 1.1, ramRadiusBonus: 16, hasTurret: false, isArmored: true },
  { variant: 13, id: 'war_bus', nameTr: 'Zırhlı Savaş Otobüsü', nameEn: 'Plow War Bus', imageUrl: './assets/aistudio/vehicles/v13.png', length: 130, width: 62, maxFuel: 165, speedMult: 0.9, ramRadiusBonus: 18, hasTurret: false, isArmored: true },
  { variant: 14, id: 'war_apc', nameTr: '6×6 Zırhlı Savaş APC', nameEn: '6×6 War APC', imageUrl: './assets/aistudio/vehicles/v14.png', length: 128, width: 62, maxFuel: 180, speedMult: 0.98, ramRadiusBonus: 20, hasTurret: true, isArmored: true },
];

export function getVehicleModelSpec(variant: number): VehicleModelSpec {
  const idx = ((Math.floor(variant) % VEHICLES_CATALOG.length) + VEHICLES_CATALOG.length) % VEHICLES_CATALOG.length;
  return VEHICLES_CATALOG[idx];
}

// ============================================================================
// 4. CHRONO WATCH ("ZAMAN SAATİ") & X-RAY MAGNIFIER ZOMBIE INSPECTION
// ============================================================================

export const CHRONO_WATCH_IMAGE = './assets/aistudio/chrono/watch.png';
export const CHRONO_MAGNIFIER_IMAGE = './assets/aistudio/chrono/magnifier.png';

export const MEGA_SURPRISE_TOTAL_LEVEL_BOOST = 5;
export const MEGA_SURPRISE_TOTAL_COINS = 3000;

export interface ZombieInspectSpot {
  id: string;
  labelTr: string;
  labelEn: string;
  xPct: number; // position over frozen zombie [0..100]
  yPct: number;
  kind: 'super' | 'mega';
  found: boolean;
  rewardCategory: UpgradeKey | 'all';
  levelGain: number; // for mega: 2 + 3 = 5 total across the 2 mega spots!
  coinGain: number; // for mega: 1500 + 1500 = 3000 total!
  rewardSummary: string | null;
}

export interface ZombieInspectionSession {
  zombieId: number;
  zombieName: string;
  archetype: ZombieArchetype;
  variant: ZombieGender;
  extraSkinIdx: number;
  zombieImageUrl: string;
  spots: ZombieInspectSpot[];
  superFound: number;
  megaFound: number;
  totalCoinsEarned: number;
  totalPowerStepsEarned: number;
  lastDiscoveryText: string | null;
  lastDiscoveryKind: 'super' | 'mega' | null;
}

function deterministicHash(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function getZombieInspectionImageUrl(
  extraSkinIdx: number,
  variant: ZombieGender
): string {
  if (extraSkinIdx >= 0 && extraSkinIdx < 10) {
    return `./assets/aistudio/zombies/z${extraSkinIdx}.png`;
  }
  return variant === 'female'
    ? './assets/aistudio/zombies/z0.png'
    : './assets/aistudio/zombies/z3.png';
}

/**
 * Creates a Time-Freeze X-Ray Inspection session for a chosen frozen zombie.
 * Guarantees EXACTLY 5 Super Surprise body spots + 2 Mega Surprise body spots.
 * Uncovering the 2 Mega Surprise spots grants +5 levels to ALL 4 powers and +3000 coins!
 */
export function createZombieInspectionSession(
  zombieId: number,
  archetype: ZombieArchetype,
  variant: ZombieGender,
  extraSkinIdx: number,
  zombieName: string
): ZombieInspectionSession {
  const h = deterministicHash(zombieId * 37 + (extraSkinIdx + 11) * 19);
  const jitter = (shift: number, amp: number) =>
    ((((h >>> shift) & 15) / 15) - 0.5) * 2 * amp;

  const spots: ZombieInspectSpot[] = [
    // 5 Super Surprise points across distinct clothing/body pockets
    {
      id: 'super_collar',
      labelTr: 'Yaka İçi Kese',
      labelEn: 'Collar Lining Pouch',
      xPct: Math.round(49 + jitter(0, 4)),
      yPct: Math.round(23 + jitter(2, 2)),
      kind: 'super',
      found: false,
      rewardCategory: 'weapon',
      levelGain: 1,
      coinGain: 160,
      rewardSummary: null,
    },
    {
      id: 'super_left_pocket',
      labelTr: 'Sol Üst Cep',
      labelEn: 'Left Jacket Pocket',
      xPct: Math.round(37 + jitter(4, 3)),
      yPct: Math.round(39 + jitter(6, 3)),
      kind: 'super',
      found: false,
      rewardCategory: 'health',
      levelGain: 1,
      coinGain: 160,
      rewardSummary: null,
    },
    {
      id: 'super_right_sleeve',
      labelTr: 'Sağ Kol Gizli Bölme',
      labelEn: 'Right Sleeve Stash',
      xPct: Math.round(64 + jitter(8, 3)),
      yPct: Math.round(42 + jitter(10, 3)),
      kind: 'super',
      found: false,
      rewardCategory: 'speed',
      levelGain: 1,
      coinGain: 160,
      rewardSummary: null,
    },
    {
      id: 'super_belt',
      labelTr: 'Kemer Çantası',
      labelEn: 'Belt Holster',
      xPct: Math.round(44 + jitter(12, 4)),
      yPct: Math.round(58 + jitter(14, 2)),
      kind: 'super',
      found: false,
      rewardCategory: 'shield',
      levelGain: 1,
      coinGain: 180,
      rewardSummary: null,
    },
    {
      id: 'super_boot',
      labelTr: 'Bot İçi Zula',
      labelEn: 'Boot Secret Stash',
      xPct: Math.round(56 + jitter(16, 4)),
      yPct: Math.round(80 + jitter(18, 3)),
      kind: 'super',
      found: false,
      rewardCategory: 'weapon',
      levelGain: 1,
      coinGain: 180,
      rewardSummary: null,
    },
    // 2 Mega Surprise points deep inside clothing lining (+2 & +3 to ALL powers = +5 total, +1500 & +1500 = +3000 coins!)
    {
      id: 'mega_chest_core',
      labelTr: 'İç Göğüs Astarı (MEGA)',
      labelEn: 'Inner Chest Core (MEGA)',
      xPct: Math.round(52 + jitter(20, 3)),
      yPct: Math.round(33 + jitter(22, 2)),
      kind: 'mega',
      found: false,
      rewardCategory: 'all',
      levelGain: 2,
      coinGain: 1500,
      rewardSummary: null,
    },
    {
      id: 'mega_waist_vault',
      labelTr: 'Gizli Bel Kapsülü (MEGA)',
      labelEn: 'Hidden Waist Vault (MEGA)',
      xPct: Math.round(54 + jitter(24, 3)),
      yPct: Math.round(64 + jitter(26, 2)),
      kind: 'mega',
      found: false,
      rewardCategory: 'all',
      levelGain: 3,
      coinGain: 1500,
      rewardSummary: null,
    },
  ];

  return {
    zombieId,
    zombieName,
    archetype,
    variant,
    extraSkinIdx,
    zombieImageUrl: getZombieInspectionImageUrl(extraSkinIdx, variant),
    spots,
    superFound: 0,
    megaFound: 0,
    totalCoinsEarned: 0,
    totalPowerStepsEarned: 0,
    lastDiscoveryText: null,
    lastDiscoveryKind: null,
  };
}

export interface InspectSpotResolution {
  foundNow: boolean;
  spot: ZombieInspectSpot | null;
  upgrades: UpgradeLevels;
  coinsGained: number;
  powerStepsToAll: number;
  summary: string;
}

/**
 * Resolves uncovering one of the 7 X-Ray spots on the frozen zombie.
 * - Super spot: +1 upgrade level in its category + bonus coins
 * - Mega spot: raises ALL 4 powers (+2 on 1st Mega, +3 on 2nd Mega => +5 total) and awards +1500 coins each (+3000 total!)
 */
export function resolveZombieInspectSpot(
  spot: ZombieInspectSpot,
  currentUpgrades: UpgradeLevels
): InspectSpotResolution {
  if (spot.found) {
    return {
      foundNow: false,
      spot,
      upgrades: { ...currentUpgrades },
      coinsGained: 0,
      powerStepsToAll: 0,
      summary: spot.rewardSummary ?? '',
    };
  }

  const nextUpgrades: UpgradeLevels = { ...currentUpgrades };

  if (spot.kind === 'mega') {
    const step = spot.levelGain;
    nextUpgrades.weapon = Math.min(MAX_TOTAL_UPGRADE_LEVEL, nextUpgrades.weapon + step);
    nextUpgrades.health = Math.min(MAX_TOTAL_UPGRADE_LEVEL, nextUpgrades.health + step);
    nextUpgrades.speed = Math.min(MAX_TOTAL_UPGRADE_LEVEL, nextUpgrades.speed + step);
    nextUpgrades.shield = Math.min(MAX_TOTAL_UPGRADE_LEVEL, nextUpgrades.shield + step);

    const summary = `MEGA SÜRPRİZ! Tüm Güçler +${step} Basamak · +${spot.coinGain} Altın!`;
    return {
      foundNow: true,
      spot: { ...spot, found: true, rewardSummary: summary },
      upgrades: nextUpgrades,
      coinsGained: spot.coinGain,
      powerStepsToAll: step,
      summary,
    };
  }

  const cat = spot.rewardCategory === 'all' ? 'weapon' : spot.rewardCategory;
  nextUpgrades[cat] = Math.min(MAX_TOTAL_UPGRADE_LEVEL, nextUpgrades[cat] + spot.levelGain);
  const catNames: Record<UpgradeKey, string> = {
    weapon: 'Silah',
    health: 'Can',
    speed: 'Hız',
    shield: 'Kalkan',
  };
  const summary = `SÜPER SÜRPRİZ! ${catNames[cat]} +${spot.levelGain} · +${spot.coinGain} Altın`;
  return {
    foundNow: true,
    spot: { ...spot, found: true, rewardSummary: summary },
    upgrades: nextUpgrades,
    coinsGained: spot.coinGain,
    powerStepsToAll: 0,
    summary,
  };
}

export interface MassZombieSweepTarget {
  zombieId: number;
  archetype: ZombieArchetype;
  variant: ZombieGender;
  extraSkinIdx: number;
  zombieName: string;
}

export interface MassZombieSweepSummary {
  zombiesSwept: number;
  totalGiftsFound: number;
  superFound: number;
  megaFound: number;
  totalCoinsGained: number;
  grantsProtection: boolean;
  upgrades: UpgradeLevels;
}

/**
 * Resolves an instant, zero-selection mass X-Ray gift sweep over every visible zombie
 * when the player has unlocked the 4/4 Mastery Gift.
 * Uses the exact same 7-spot (5 Super + 2 Mega) inspection loot table per zombie.
 */
export function resolveMassZombieInspectSweep(
  targets: readonly MassZombieSweepTarget[],
  currentUpgrades: UpgradeLevels
): MassZombieSweepSummary {
  let upgrades: UpgradeLevels = { ...currentUpgrades };
  let totalGiftsFound = 0;
  let superFound = 0;
  let megaFound = 0;
  let totalCoinsGained = 0;

  for (const target of targets) {
    const session = createZombieInspectionSession(
      target.zombieId,
      target.archetype,
      target.variant,
      target.extraSkinIdx,
      target.zombieName
    );
    for (const spot of session.spots) {
      const res = resolveZombieInspectSpot(spot, upgrades);
      if (!res.foundNow) continue;
      upgrades = res.upgrades;
      totalGiftsFound += 1;
      if (spot.kind === 'mega') {
        megaFound += 1;
      } else {
        superFound += 1;
      }
      totalCoinsGained += res.coinsGained;
    }
  }

  return {
    zombiesSwept: targets.length,
    totalGiftsFound,
    superFound,
    megaFound,
    totalCoinsGained,
    grantsProtection: targets.length > 0 && megaFound > 0,
    upgrades,
  };
}

