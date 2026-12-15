import type { GameMapId } from './maps';

export type BiomeBossSpecialKind =
  | 'shock_slam'
  | 'molten_wave'
  | 'toxic_barrage'
  | 'frost_nova'
  | 'sand_vortex'
  | 'obsidian_spikes'
  | 'vine_snare'
  | 'plague_miasma'
  | 'solar_beam'
  | 'crystal_prism'
  | 'meteor_rain';

export interface BiomeBossSpec {
  mapId: GameMapId;
  nameTr: string;
  nameEn: string;
  enrageTitleTr: string;
  enrageTitleEn: string;
  primarySpecial: BiomeBossSpecialKind;
  enrageSpecial: BiomeBossSpecialKind;
  accentHex: string;
  enrageAuraHex: string;
  hpMult: number;
  speedMult: number;
  enrageSpeedBonus: number; // multiplier applied in Phase 2 (<50% HP)
  enrageCooldownMult: number; // faster specials in Phase 2
  specialDescTr: string;
  specialDescEn: string;
}

export const BIOME_BOSS_SPECS: Record<GameMapId, BiomeBossSpec> = {
  standard: {
    mapId: 'standard',
    nameTr: 'Karanlık Şehir Tiranı',
    nameEn: 'Dark City Tyrant',
    enrageTitleTr: 'ÖFKELİ TİRAN (FAZ 2)',
    enrageTitleEn: 'ENRAGED TYRANT (PHASE 2)',
    primarySpecial: 'shock_slam',
    enrageSpecial: 'toxic_barrage',
    accentHex: '#FF7465',
    enrageAuraHex: '#FFC461',
    hpMult: 1.0,
    speedMult: 1.0,
    enrageSpeedBonus: 1.28,
    enrageCooldownMult: 0.72,
    specialDescTr: 'Sismik darbe & öfke fazında çoklu asit yaylımı',
    specialDescEn: 'Seismic slam & multi-acid volley in Phase 2',
  },
  industrial_foundry: {
    mapId: 'industrial_foundry',
    nameTr: 'Erimiş Döküm Devi',
    nameEn: 'Molten Foundry Colossus',
    enrageTitleTr: 'ALEVLİ DÖKÜM (FAZ 2)',
    enrageTitleEn: 'MOLTEN OVERDRIVE (PHASE 2)',
    primarySpecial: 'molten_wave',
    enrageSpecial: 'shock_slam',
    accentHex: '#FF8C42',
    enrageAuraHex: '#FFD166',
    hpMult: 1.15,
    speedMult: 0.96,
    enrageSpeedBonus: 1.26,
    enrageCooldownMult: 0.7,
    specialDescTr: 'Erimiş cüruf dalgası ve zırhlı darbe',
    specialDescEn: 'Molten slag waves and armored seismic slam',
  },
  toxic_harbor: {
    mapId: 'toxic_harbor',
    nameTr: 'Zehirli Liman Leviathanı',
    nameEn: 'Toxic Harbor Leviathan',
    enrageTitleTr: 'ASİT TAŞKINI (FAZ 2)',
    enrageTitleEn: 'ACID SURGE (PHASE 2)',
    primarySpecial: 'toxic_barrage',
    enrageSpecial: 'plague_miasma',
    accentHex: '#7BE04A',
    enrageAuraHex: '#66D9C3',
    hpMult: 1.08,
    speedMult: 1.04,
    enrageSpeedBonus: 1.3,
    enrageCooldownMult: 0.68,
    specialDescTr: '360° zehirli asit bombardımanı',
    specialDescEn: '360° toxic acid barrage and venom pools',
  },
  frozen_outpost: {
    mapId: 'frozen_outpost',
    nameTr: 'Buzul Kırıcı Alfa',
    nameEn: 'Glacier Breaker Alpha',
    enrageTitleTr: 'TİPİ ÖFKESİ (FAZ 2)',
    enrageTitleEn: 'BLIZZARD WRATH (PHASE 2)',
    primarySpecial: 'frost_nova',
    enrageSpecial: 'crystal_prism',
    accentHex: '#7BE8FF',
    enrageAuraHex: '#CFEFFF',
    hpMult: 1.12,
    speedMult: 1.02,
    enrageSpeedBonus: 1.25,
    enrageCooldownMult: 0.72,
    specialDescTr: 'Dondurucu buz halkası ve buzul şarapneli',
    specialDescEn: 'Freezing frost nova and glacier shrapnel ring',
  },
  crimson_desert: {
    mapId: 'crimson_desert',
    nameTr: 'Kızıl Kum Hükümdarı',
    nameEn: 'Crimson Dune Overlord',
    enrageTitleTr: 'KUM FIRTINASI (FAZ 2)',
    enrageTitleEn: 'SANDSTORM FURY (PHASE 2)',
    primarySpecial: 'sand_vortex',
    enrageSpecial: 'molten_wave',
    accentHex: '#F09E54',
    enrageAuraHex: '#FF7465',
    hpMult: 1.1,
    speedMult: 1.1,
    enrageSpeedBonus: 1.32,
    enrageCooldownMult: 0.68,
    specialDescTr: 'Yüksek hızlı çöl fırtınası hücumu',
    specialDescEn: 'High-speed desert vortex rush and fiery bursts',
  },
  obsidian_citadel: {
    mapId: 'obsidian_citadel',
    nameTr: 'Obsidyen Kalesi Lordu',
    nameEn: 'Obsidian Citadel Lord',
    enrageTitleTr: 'KARANLIK YARIK (FAZ 2)',
    enrageTitleEn: 'OBSIDIAN RIFT (PHASE 2)',
    primarySpecial: 'obsidian_spikes',
    enrageSpecial: 'meteor_rain',
    accentHex: '#D966FF',
    enrageAuraHex: '#FF5C8A',
    hpMult: 1.22,
    speedMult: 1.05,
    enrageSpeedBonus: 1.3,
    enrageCooldownMult: 0.66,
    specialDescTr: 'Obsidyen mızrak salvosu ve gök taşı darbesi',
    specialDescEn: 'Obsidian spike volley and meteor strikes',
  },
  ancient_jungle: {
    mapId: 'ancient_jungle',
    nameTr: 'Antik Sarmaşık İlahı',
    nameEn: 'Ancient Vine Sovereign',
    enrageTitleTr: 'SPOR PATLAMASI (FAZ 2)',
    enrageTitleEn: 'SPORE OVERBLOOM (PHASE 2)',
    primarySpecial: 'vine_snare',
    enrageSpecial: 'toxic_barrage',
    accentHex: '#66D9C3',
    enrageAuraHex: '#A6F26B',
    hpMult: 1.14,
    speedMult: 1.06,
    enrageSpeedBonus: 1.28,
    enrageCooldownMult: 0.7,
    specialDescTr: 'Zehirli sarmaşık dalgası ve spor bulutu',
    specialDescEn: 'Venomous vine wave and toxic spore bursts',
  },
  cursed_swamp: {
    mapId: 'cursed_swamp',
    nameTr: 'Lanetli Bataklık Devi',
    nameEn: 'Cursed Bog Behemoth',
    enrageTitleTr: 'VEBA SİSİ (FAZ 2)',
    enrageTitleEn: 'PLAGUE MIASMA (PHASE 2)',
    primarySpecial: 'plague_miasma',
    enrageSpecial: 'vine_snare',
    accentHex: '#7DE096',
    enrageAuraHex: '#B6FF6B',
    hpMult: 1.16,
    speedMult: 0.98,
    enrageSpeedBonus: 1.28,
    enrageCooldownMult: 0.68,
    specialDescTr: 'Geniş bataklık zehri havuzları ve hızlı çağrı',
    specialDescEn: 'Wide swamp venom pools and cursed surges',
  },
  sunken_temple: {
    mapId: 'sunken_temple',
    nameTr: 'Batık Tapınak Firavunu',
    nameEn: 'Sunken Temple Pharaoh',
    enrageTitleTr: 'GÜNEŞ LANETİ (FAZ 2)',
    enrageTitleEn: 'SOLAR CURSE (PHASE 2)',
    primarySpecial: 'solar_beam',
    enrageSpecial: 'sand_vortex',
    accentHex: '#FFC461',
    enrageAuraHex: '#FFF0A8',
    hpMult: 1.18,
    speedMult: 1.05,
    enrageSpeedBonus: 1.3,
    enrageCooldownMult: 0.68,
    specialDescTr: 'Altın güneş ışını salvosu ve kutsal şok',
    specialDescEn: 'Golden solar beam volley and sacred shockwave',
  },
  crystal_cavern: {
    mapId: 'crystal_cavern',
    nameTr: 'Rezonans Kristal Golemi',
    nameEn: 'Resonance Crystal Golem',
    enrageTitleTr: 'PRİZMA PATLAMASI (FAZ 2)',
    enrageTitleEn: 'PRISM SHATTER (PHASE 2)',
    primarySpecial: 'crystal_prism',
    enrageSpecial: 'frost_nova',
    accentHex: '#66E8FF',
    enrageAuraHex: '#D88CFF',
    hpMult: 1.24,
    speedMult: 1.0,
    enrageSpeedBonus: 1.26,
    enrageCooldownMult: 0.66,
    specialDescTr: '12 yönlü kristal prizma ışınları',
    specialDescEn: '12-way crystal prism beams and sonic shock',
  },
  meteor_crater: {
    mapId: 'meteor_crater',
    nameTr: 'Kozmik Meteor Yaratığı',
    nameEn: 'Cosmic Meteor Leviathan',
    enrageTitleTr: 'METEOR YAĞMURU (FAZ 2)',
    enrageTitleEn: 'METEOR BARRAGE (PHASE 2)',
    primarySpecial: 'meteor_rain',
    enrageSpecial: 'obsidian_spikes',
    accentHex: '#FF6B9D',
    enrageAuraHex: '#7BE8FF',
    hpMult: 1.28,
    speedMult: 1.12,
    enrageSpeedBonus: 1.34,
    enrageCooldownMult: 0.64,
    specialDescTr: 'Gökyüzünden şok dalgalı meteor yağmuru',
    specialDescEn: 'Shockwave meteor strikes from orbit',
  },
};

export function getBiomeBossSpec(mapId: GameMapId): BiomeBossSpec {
  return BIOME_BOSS_SPECS[mapId] ?? BIOME_BOSS_SPECS.standard;
}

export function isBossInEnragePhase(hp: number, maxHp: number): boolean {
  return maxHp > 0 && hp > 0 && hp / maxHp <= 0.5;
}
