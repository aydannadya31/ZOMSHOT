export type RoguelikePerkId =
  | 'chain_lightning'
  | 'corpse_detonation'
  | 'crit_shield'
  | 'vampiric_rounds'
  | 'split_barrel'
  | 'cryo_shrapnel'
  | 'incendiary_core'
  | 'adrenaline_rush'
  | 'armor_shredder'
  | 'magnet_overdrive'
  | 'heavy_impact'
  | 'drone_overclock';

export type PerkRarity = 'common' | 'rare' | 'epic';

export interface RoguelikePerkSpec {
  id: RoguelikePerkId;
  rarity: PerkRarity;
  maxStacks: number;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  accentHex: string;
  tagTr: string;
  tagEn: string;
}

export const ROGUELIKE_PERKS_CATALOG: readonly RoguelikePerkSpec[] = [
  {
    id: 'chain_lightning',
    rarity: 'epic',
    maxStacks: 3,
    nameTr: 'Zincirleme Yıldırım',
    nameEn: 'Chain Lightning',
    descTr: 'Mermiler %22 ihtimalle yakındaki 2 zombiye elektrik sıçratır (+%10 şans/yığın).',
    descEn: '22% chance for hits to arc lightning to 2 nearby zombies (+10%/stack).',
    accentHex: '#7BE8FF',
    tagTr: 'ELEKTRİK',
    tagEn: 'SHOCK',
  },
  {
    id: 'corpse_detonation',
    rarity: 'epic',
    maxStacks: 3,
    nameTr: 'Patlayan Leşler',
    nameEn: 'Volatile Corpses',
    descTr: 'Ölen zombiler patlayarak 90px alanda yakındaki düşmanlara hasar verir.',
    descEn: 'Eliminated zombies detonate in a 90px fiery blast damaging nearby foes.',
    accentHex: '#FF7465',
    tagTr: 'PATLAMA',
    tagEn: 'BLAST',
  },
  {
    id: 'crit_shield',
    rarity: 'rare',
    maxStacks: 3,
    nameTr: 'Kritik Kalkan',
    nameEn: 'Critical Aegis',
    descTr: 'Her 5. atış 2.1× kritik vurur ve +8 Kalkan yeniler.',
    descEn: 'Every 5th shot deals 2.1× critical damage and restores +8 Shield.',
    accentHex: '#66D9C3',
    tagTr: 'KRİTİK',
    tagEn: 'CRIT',
  },
  {
    id: 'vampiric_rounds',
    rarity: 'rare',
    maxStacks: 3,
    nameTr: 'Vampir Mermi',
    nameEn: 'Vampiric Rounds',
    descTr: 'Her zombi öldürmesinde +4 Can yeniler (yığınla artar).',
    descEn: 'Restores +4 HP per zombie eliminated (scales per stack).',
    accentHex: '#FF7465',
    tagTr: 'YENİLEME',
    tagEn: 'SUSTAIN',
  },
  {
    id: 'split_barrel',
    rarity: 'epic',
    maxStacks: 2,
    nameTr: 'Çift Namlu',
    nameEn: 'Split Barrel',
    descTr: 'Her atışa +1 ekstra mermi/saçma ekler.',
    descEn: 'Adds +1 extra projectile pellet to every shot.',
    accentHex: '#FFC461',
    tagTr: 'ATEŞ GÜCÜ',
    tagEn: 'FIREPOWER',
  },
  {
    id: 'cryo_shrapnel',
    rarity: 'common',
    maxStacks: 3,
    nameTr: 'Kriyo Şarapnel',
    nameEn: 'Cryo Shrapnel',
    descTr: 'İsabet alan zombiler 2.5 sn boyunca %30 yavaşlar.',
    descEn: 'Hits chill zombies, slowing their movement by 30% for 2.5s.',
    accentHex: '#7EC8F2',
    tagTr: 'BUZ',
    tagEn: 'CRYO',
  },
  {
    id: 'incendiary_core',
    rarity: 'common',
    maxStacks: 3,
    nameTr: 'Alevli Çekirdek',
    nameEn: 'Incendiary Core',
    descTr: 'Mermiler zombileri yakarak saniye başı ek ateş hasarı verir.',
    descEn: 'Rounds ignite zombies for continuous burn damage over time.',
    accentHex: '#FFA14A',
    tagTr: 'ATEŞ',
    tagEn: 'BURN',
  },
  {
    id: 'adrenaline_rush',
    rarity: 'common',
    maxStacks: 4,
    nameTr: 'Adrenalin Akışı',
    nameEn: 'Adrenaline Rush',
    descTr: '+%15 atış hızı, +%10 hareket hızı ve -%12 beceri bekleme süresi.',
    descEn: '+15% fire rate, +10% move speed, and -12% skill cooldown.',
    accentHex: '#66D9C3',
    tagTr: 'HIZ',
    tagEn: 'TEMPO',
  },
  {
    id: 'armor_shredder',
    rarity: 'rare',
    maxStacks: 3,
    nameTr: 'Zırh Kırıcı',
    nameEn: 'Armor Shredder',
    descTr: 'Boss ve Zırhlı Devlerin zırhının %35 kadarını yok sayar +1 delme.',
    descEn: 'Ignores 35% of enemy & boss armor and grants +1 bullet pierce.',
    accentHex: '#FFC461',
    tagTr: 'DELİCİ',
    tagEn: 'PIERCE',
  },
  {
    id: 'magnet_overdrive',
    rarity: 'common',
    maxStacks: 3,
    nameTr: 'Ganimet Mıknatısı',
    nameEn: 'Loot Magnet',
    descTr: 'Altın/malzeme çekim menzili +%90 ve kazanılan altın +%20 artar.',
    descEn: '+90% coin & material magnet radius and +20% bonus coin value.',
    accentHex: '#FFC461',
    tagTr: 'GANİMET',
    tagEn: 'LOOT',
  },
  {
    id: 'heavy_impact',
    rarity: 'common',
    maxStacks: 3,
    nameTr: 'Ağır Darbe',
    nameEn: 'Heavy Impact',
    descTr: '+%18 mermi hasarı ve +%55 zombi geri itme kuvveti.',
    descEn: '+18% bullet damage and +55% knockback impulse.',
    accentHex: '#F4EFE6',
    tagTr: 'GÜÇ',
    tagEn: 'IMPACT',
  },
  {
    id: 'drone_overclock',
    rarity: 'rare',
    maxStacks: 3,
    nameTr: 'Dron Aşırı Yükü',
    nameEn: 'Drone Overclock',
    descTr: 'Savaş dronunu anında aktif eder veya hasar/ateş hızını +%40 güçlendirir.',
    descEn: 'Activates combat drone immediately or boosts its DPS & fire rate by +40%.',
    accentHex: '#66D9C3',
    tagTr: 'DRON',
    tagEn: 'DRONE',
  },
];

export const ROGUELIKE_PERK_MAP: Record<RoguelikePerkId, RoguelikePerkSpec> =
  ROGUELIKE_PERKS_CATALOG.reduce(
    (acc, perk) => {
      acc[perk.id] = perk;
      return acc;
    },
    {} as Record<RoguelikePerkId, RoguelikePerkSpec>
  );

export type RoguelikePerkStacks = Partial<Record<RoguelikePerkId, number>>;

export interface ComputedRoguelikeModifiers {
  damageMult: number;
  fireIntervalMult: number;
  moveSpeedMult: number;
  skillCooldownMult: number;
  extraPellets: number;
  extraPierce: number;
  armorIgnoreFrac: number;
  knockbackMult: number;
  chainLightningChance: number;
  chainLightningJumps: number;
  corpseExplodeDamage: number;
  corpseExplodeRadius: number;
  critEveryN: number; // 0 if inactive, 5 if active
  critDamageMult: number;
  critShieldRestore: number;
  vampiricHealOnKill: number;
  cryoSlowFrac: number;
  burnDps: number;
  magnetRadiusMult: number;
  coinValueMult: number;
  droneOverclockStacks: number;
}

export function computeRoguelikeModifiers(
  stacks: RoguelikePerkStacks
): ComputedRoguelikeModifiers {
  const s = (id: RoguelikePerkId) => Math.max(0, Math.floor(stacks[id] ?? 0));

  const lightning = s('chain_lightning');
  const corpse = s('corpse_detonation');
  const crit = s('crit_shield');
  const vamp = s('vampiric_rounds');
  const split = s('split_barrel');
  const cryo = s('cryo_shrapnel');
  const burn = s('incendiary_core');
  const rush = s('adrenaline_rush');
  const shred = s('armor_shredder');
  const magnet = s('magnet_overdrive');
  const impact = s('heavy_impact');
  const drone = s('drone_overclock');

  return {
    damageMult: 1 + impact * 0.18,
    fireIntervalMult: Math.pow(0.87, rush),
    moveSpeedMult: 1 + rush * 0.1,
    skillCooldownMult: Math.pow(0.88, rush),
    extraPellets: split,
    extraPierce: shred,
    armorIgnoreFrac: Math.min(0.85, shred * 0.35),
    knockbackMult: 1 + impact * 0.55,
    chainLightningChance: lightning > 0 ? Math.min(0.6, 0.22 + (lightning - 1) * 0.12) : 0,
    chainLightningJumps: lightning > 0 ? 1 + lightning : 0,
    corpseExplodeDamage: corpse > 0 ? 45 + (corpse - 1) * 35 : 0,
    corpseExplodeRadius: corpse > 0 ? 92 + (corpse - 1) * 18 : 0,
    critEveryN: crit > 0 ? Math.max(3, 6 - crit) : 0,
    critDamageMult: crit > 0 ? 2.1 + (crit - 1) * 0.35 : 1,
    critShieldRestore: crit * 8,
    vampiricHealOnKill: vamp * 4,
    cryoSlowFrac: cryo > 0 ? Math.min(0.55, 0.3 + (cryo - 1) * 0.1) : 0,
    burnDps: burn * 18,
    magnetRadiusMult: 1 + magnet * 0.9,
    coinValueMult: 1 + magnet * 0.2,
    droneOverclockStacks: drone,
  };
}

/**
 * Deterministically or randomly draws up to `count` (default 3) distinct eligible perk choices.
 */
export function rollRoguelikePerkChoices(
  currentStacks: RoguelikePerkStacks,
  seed: number,
  count = 3
): RoguelikePerkSpec[] {
  const eligible = ROGUELIKE_PERKS_CATALOG.filter(
    (perk) => (currentStacks[perk.id] ?? 0) < perk.maxStacks
  );
  if (eligible.length <= count) return [...eligible];

  const pool = [...eligible];
  let rng = (Math.floor(seed) ^ 0x6d2b79f5) >>> 0;
  const nextRand = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  const picked: RoguelikePerkSpec[] = [];
  while (picked.length < count && pool.length > 0) {
    const idx = Math.floor(nextRand() * pool.length);
    picked.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return picked;
}

export function applyRoguelikePerkSelection(
  currentStacks: RoguelikePerkStacks,
  perkId: RoguelikePerkId
): RoguelikePerkStacks {
  const spec = ROGUELIKE_PERK_MAP[perkId];
  if (!spec) return currentStacks;
  const nextCount = Math.min(spec.maxStacks, (currentStacks[perkId] ?? 0) + 1);
  return {
    ...currentStacks,
    [perkId]: nextCount,
  };
}
