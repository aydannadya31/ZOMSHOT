import type { ZombieArchetype } from './types';

export type GameMapId =
  | 'standard'
  | 'industrial_foundry'
  | 'toxic_harbor'
  | 'frozen_outpost'
  | 'crimson_desert'
  | 'obsidian_citadel'
  | 'ancient_jungle'
  | 'cursed_swamp'
  | 'sunken_temple'
  | 'crystal_cavern'
  | 'meteor_crater';

export type MapRealm = 'urban' | 'wilderness';

export type MapBiomeSystem =
  | 'none'
  | 'spore_bloom'
  | 'bog_tide'
  | 'solar_curse'
  | 'crystal_resonance'
  | 'low_gravity';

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
  realm: MapRealm;
  biomeSystem: MapBiomeSystem;
  systemNameTr: string;
  systemNameEn: string;
  systemDescTr: string;
  systemDescEn: string;
  safeHouseLabelTr: string;
  nameTr: string;
  nameEn: string;
  subtitleTr: string;
  subtitleEn: string;
  difficultyLabelTr: string;
  difficultyLabelEn: string;
  difficultyStars: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
  priceTl: number; // 0 for standard, >0 for 10 unlockable paid arenas
  worldSeedSalt: number;
  previewImage: string | null; // null for standard (uses stylized city preview fallback), generated art for 10 paid maps
  // Multipliers strictly > 1.0 for all paid arenas so every paid arena is harder than standard!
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
  'ancient_jungle',
  'cursed_swamp',
  'sunken_temple',
  'crystal_cavern',
  'meteor_crater',
];

export const WILDERNESS_MAP_IDS: readonly GameMapId[] = [
  'ancient_jungle',
  'cursed_swamp',
  'sunken_temple',
  'crystal_cavern',
  'meteor_crater',
];

export const GAME_MAPS: readonly GameMapSpec[] = [
  {
    id: 'standard',
    order: 0,
    realm: 'urban',
    biomeSystem: 'none',
    systemNameTr: 'Klasik Şehir Savunması',
    systemNameEn: 'Classic Urban Defense',
    systemDescTr: 'Dengeli şehir sokakları, klasik barikat ve araç çatışması.',
    systemDescEn: 'Balanced city avenues with classic barricade and vehicle combat.',
    safeHouseLabelTr: 'MOLA ÇATISI',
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
      asphaltBase: '#15191E',
      asphaltDark: '#101419',
      asphaltLight: '#1D232A',
      sidewalkBase: '#20262D',
      sidewalkDark: '#191E24',
      courtyardBase: '#1C2224',
      laneStripe: 'rgba(255, 196, 97, 0.34)',
      hazardColor: 'rgba(24, 34, 44, 0.55)',
      hazardGlow: 'rgba(102, 217, 195, 0.14)',
      buildingTint: 'rgba(0, 0, 0, 0)',
      roofTint: 'rgba(0, 0, 0, 0)',
      atmosphereTint: '#0D1217',
      atmosphereAlpha: 0.0,
      ambientSparkColor: '#FFC461',
    },
  },
  {
    id: 'industrial_foundry',
    order: 1,
    realm: 'urban',
    biomeSystem: 'none',
    systemNameTr: 'Sanayi Döküm Bölgesi',
    systemNameEn: 'Foundry Industrial Grid',
    systemDescTr: 'Ağır Zırhlı Dev yoğunluğu ve erimiş cüruf hatları.',
    systemDescEn: 'Heavy Armored Brute concentration and molten slag lanes.',
    safeHouseLabelTr: 'MOLA ÇATISI',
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
      asphaltBase: '#201A17',
      asphaltDark: '#16110F',
      asphaltLight: '#2D241F',
      sidewalkBase: '#332821',
      sidewalkDark: '#261D18',
      courtyardBase: '#2E221A',
      laneStripe: 'rgba(255, 196, 97, 0.44)',
      hazardColor: 'rgba(242, 118, 28, 0.62)',
      hazardGlow: 'rgba(255, 165, 62, 0.24)',
      buildingTint: 'rgba(138, 62, 22, 0.16)',
      roofTint: 'rgba(122, 54, 18, 0.22)',
      atmosphereTint: '#2E1508',
      atmosphereAlpha: 0.06,
      ambientSparkColor: '#FFC461',
    },
  },
  {
    id: 'toxic_harbor',
    order: 2,
    realm: 'urban',
    biomeSystem: 'none',
    systemNameTr: 'Karantina Konteyner Hattı',
    systemNameEn: 'Quarantine Container Lanes',
    systemDescTr: 'Konteyner dar geçitleri ve yüksek Asitçi yoğunluğu.',
    systemDescEn: 'Tight container alleys with elevated Acid Spitter density.',
    safeHouseLabelTr: 'MOLA ÇATISI',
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
      asphaltBase: '#16211F',
      asphaltDark: '#101816',
      asphaltLight: '#20302C',
      sidewalkBase: '#25332E',
      sidewalkDark: '#1B2623',
      courtyardBase: '#1D2C24',
      laneStripe: 'rgba(102, 217, 195, 0.44)',
      hazardColor: 'rgba(66, 224, 128, 0.58)',
      hazardGlow: 'rgba(102, 217, 195, 0.24)',
      buildingTint: 'rgba(24, 92, 62, 0.16)',
      roofTint: 'rgba(32, 108, 72, 0.18)',
      atmosphereTint: '#082018',
      atmosphereAlpha: 0.07,
      ambientSparkColor: '#66D9C3',
    },
  },
  {
    id: 'frozen_outpost',
    order: 3,
    realm: 'urban',
    biomeSystem: 'none',
    systemNameTr: 'Kutup Tipi Cephesi',
    systemNameEn: 'Polar Blizzard Front',
    systemDescTr: 'Buzlu askeri pistler ve yüksek hızda Koşucu dalgaları.',
    systemDescEn: 'Icy military airstrips with high-speed Runner waves.',
    safeHouseLabelTr: 'MOLA ÇATISI',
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
      asphaltBase: '#1B2632',
      asphaltDark: '#131C25',
      asphaltLight: '#283848',
      sidewalkBase: '#334556',
      sidewalkDark: '#263544',
      courtyardBase: '#3D5164',
      laneStripe: 'rgba(176, 225, 255, 0.48)',
      hazardColor: 'rgba(116, 198, 245, 0.52)',
      hazardGlow: 'rgba(176, 232, 255, 0.22)',
      buildingTint: 'rgba(110, 168, 218, 0.16)',
      roofTint: 'rgba(182, 212, 236, 0.28)',
      atmosphereTint: '#0C1E30',
      atmosphereAlpha: 0.06,
      ambientSparkColor: '#BCE8FF',
    },
  },
  {
    id: 'crimson_desert',
    order: 4,
    realm: 'urban',
    biomeSystem: 'none',
    systemNameTr: 'Kızıl Kum Fırtınası',
    systemNameEn: 'Crimson Sandstorm',
    systemDescTr: 'Açık çöl mevzileri ve dayanıklı elit sürü akınları.',
    systemDescEn: 'Open desert bunkers under relentless elite waves.',
    safeHouseLabelTr: 'MOLA ÇATISI',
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
      asphaltBase: '#281913',
      asphaltDark: '#1D110D',
      asphaltLight: '#38231A',
      sidewalkBase: '#452C1F',
      sidewalkDark: '#332016',
      courtyardBase: '#4C2D1D',
      laneStripe: 'rgba(255, 196, 97, 0.46)',
      hazardColor: 'rgba(186, 82, 48, 0.56)',
      hazardGlow: 'rgba(242, 128, 68, 0.20)',
      buildingTint: 'rgba(168, 72, 34, 0.16)',
      roofTint: 'rgba(162, 84, 42, 0.22)',
      atmosphereTint: '#331209',
      atmosphereAlpha: 0.07,
      ambientSparkColor: '#FF945E',
    },
  },
  {
    id: 'obsidian_citadel',
    order: 5,
    realm: 'urban',
    biomeSystem: 'none',
    systemNameTr: 'Volkanik Hisar Kuşatması',
    systemNameEn: 'Volcanic Fortress Siege',
    systemDescTr: 'Lav kanallı kara kale ve kâbus seviyesi sürü baskısı.',
    systemDescEn: 'Magma-veined dark fortress with nightmare legion pressure.',
    safeHouseLabelTr: 'MOLA ÇATISI',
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
      asphaltBase: '#161318',
      asphaltDark: '#0F0C10',
      asphaltLight: '#241D24',
      sidewalkBase: '#241E24',
      sidewalkDark: '#1A151B',
      courtyardBase: '#22171A',
      laneStripe: 'rgba(255, 116, 101, 0.46)',
      hazardColor: 'rgba(255, 92, 54, 0.68)',
      hazardGlow: 'rgba(255, 128, 62, 0.28)',
      buildingTint: 'rgba(92, 24, 32, 0.18)',
      roofTint: 'rgba(54, 18, 26, 0.28)',
      atmosphereTint: '#24080D',
      atmosphereAlpha: 0.08,
      ambientSparkColor: '#FF7465',
    },
  },
  // =========================================================================
  // 5 BRAND-NEW NON-URBAN WORLDS (Unique Structures, Visuals & Active Systems)
  // =========================================================================
  {
    id: 'ancient_jungle',
    order: 6,
    realm: 'wilderness',
    biomeSystem: 'spore_bloom',
    systemNameTr: 'Şifa Pınarları & Orman Özü',
    systemNameEn: 'Healing Springs & Jungle Essence',
    systemDescTr: 'Turkuaz orman pınarları Can ve Kalkan yeniler; ölen zombiler doğa şifası bırakabilir.',
    systemDescEn: 'Turquoise forest springs restore HP & Shield; slain zombies release healing essence.',
    safeHouseLabelTr: 'ORMAN SIĞINAĞI',
    nameTr: 'Kadim Vahşi Orman',
    nameEn: 'Ancient Overgrown Jungle',
    subtitleTr: 'Şehir dışı derin yağmur ormanı · Kıvrımlı toprak patikalar, dev banyan kökleri ve Maya sunakları.',
    subtitleEn: 'Deep non-urban rainforest · Winding mud trails, giant banyan roots, and mossy Mayan altars.',
    difficultyLabelTr: 'Vahşi · Kademe VII',
    difficultyLabelEn: 'Wild · Tier VII',
    difficultyStars: 7,
    priceTl: 620,
    worldSeedSalt: 124907,
    previewImage: '/src/assets/images/map_ancient_jungle_1796381946372.jpg',
    zombieCountMult: 2.85,
    spawnRateMult: 3.2,
    zombieHpMult: 2.25,
    zombieSpeedMult: 1.39,
    zombieDamageMult: 1.82,
    rewardBonusPct: 120,
    archetypeBias: { walker: -0.18, runner: 0.2, brute: 0.12, spitter: 0.14 },
    buildingDensityBias: -0.06,
    palette: {
      asphaltBase: '#2F2419',
      asphaltDark: '#201810',
      asphaltLight: '#3F3122',
      sidewalkBase: '#1A301F',
      sidewalkDark: '#122215',
      courtyardBase: '#1E3823',
      laneStripe: 'rgba(102, 217, 195, 0.34)',
      hazardColor: 'rgba(54, 206, 198, 0.62)',
      hazardGlow: 'rgba(102, 217, 195, 0.28)',
      buildingTint: 'rgba(26, 98, 48, 0.18)',
      roofTint: 'rgba(42, 118, 52, 0.24)',
      atmosphereTint: '#092011',
      atmosphereAlpha: 0.06,
      ambientSparkColor: '#B8F27C',
    },
  },
  {
    id: 'cursed_swamp',
    order: 7,
    realm: 'wilderness',
    biomeSystem: 'bog_tide',
    systemNameTr: 'Bataklık Suyu & Ruh Feneri Patlaması',
    systemNameEn: 'Murky Bog Mire & Spirit Wisp Nova',
    systemDescTr: 'Tahta köprü dışındaki sular zombileri %28 yavaşlatır; uçan Ruh Fenerlerini vurarak alan patlaması tetikle.',
    systemDescEn: 'Deep bog water off the wooden boardwalk slows zombies by 28%; shoot or touch Spirit Wisps for AoE blasts.',
    safeHouseLabelTr: 'KAZIKLI KULÜBE',
    nameTr: 'Lanetli Sis Bataklığı',
    nameEn: 'Cursed Mist Bayou',
    subtitleTr: 'Sular altında kalmış bataklık adaları · Ahşap köprü geçitleri, kazıklı kulübeler ve hayalet fenerler.',
    subtitleEn: 'Submerged cypress marshland · Elevated wooden boardwalks, stilt cabins, and glowing spirit wisps.',
    difficultyLabelTr: 'Lanetli · Kademe VIII',
    difficultyLabelEn: 'Cursed · Tier VIII',
    difficultyStars: 8,
    priceTl: 760,
    worldSeedSalt: 158323,
    previewImage: '/src/assets/images/map_cursed_swamp_1796381948766.jpg',
    zombieCountMult: 3.2,
    spawnRateMult: 3.65,
    zombieHpMult: 2.52,
    zombieSpeedMult: 1.44,
    zombieDamageMult: 1.98,
    rewardBonusPct: 140,
    archetypeBias: { walker: -0.14, runner: 0.14, brute: 0.14, spitter: 0.22 },
    buildingDensityBias: -0.08,
    palette: {
      asphaltBase: '#403020',
      asphaltDark: '#281D13',
      asphaltLight: '#543F2B',
      sidewalkBase: '#102628',
      sidewalkDark: '#0A1A1C',
      courtyardBase: '#152F30',
      laneStripe: 'rgba(102, 217, 195, 0.34)',
      hazardColor: 'rgba(48, 212, 206, 0.58)',
      hazardGlow: 'rgba(102, 217, 195, 0.28)',
      buildingTint: 'rgba(18, 76, 82, 0.18)',
      roofTint: 'rgba(32, 74, 68, 0.22)',
      atmosphereTint: '#081C21',
      atmosphereAlpha: 0.07,
      ambientSparkColor: '#66D9C3',
    },
  },
  {
    id: 'sunken_temple',
    order: 8,
    realm: 'wilderness',
    biomeSystem: 'solar_curse',
    systemNameTr: 'Güneş Patlaması & 2× Firavun Altını',
    systemNameEn: 'Solar Flare Cycle & 2× Pharaoh Gold',
    systemDescTr: 'Her 16 sn güneş ışını zombileri yakarken atış hızın +%25 artar ve zombiler 2× Altın bırakır.',
    systemDescEn: 'Every 16s solar beams scorch zombies while boosting your fire rate +25% and doubling gold drops.',
    safeHouseLabelTr: 'VAHA TAPINAĞI',
    nameTr: 'Batık Kum Tapınağı',
    nameEn: 'Sunken Pharaoh Sanctuary',
    subtitleTr: 'Antik çöl vahası ve firavun tapınakları · Mozaik avlular, turkuaz su kanalları ve dikilitaşlar.',
    subtitleEn: 'Ancient desert oasis necropolis · Gold-inlaid mosaics, turquoise canals, and towering obelisks.',
    difficultyLabelTr: 'Antik · Kademe IX',
    difficultyLabelEn: 'Ancient · Tier IX',
    difficultyStars: 9,
    priceTl: 920,
    worldSeedSalt: 197419,
    previewImage: '/src/assets/images/map_sunken_temple_1796381949152.jpg',
    zombieCountMult: 3.6,
    spawnRateMult: 4.15,
    zombieHpMult: 2.82,
    zombieSpeedMult: 1.49,
    zombieDamageMult: 2.16,
    rewardBonusPct: 165,
    archetypeBias: { walker: -0.2, runner: 0.18, brute: 0.2, spitter: 0.14 },
    buildingDensityBias: -0.02,
    palette: {
      asphaltBase: '#69502D',
      asphaltDark: '#4D391F',
      asphaltLight: '#826338',
      sidewalkBase: '#523D22',
      sidewalkDark: '#3B2B17',
      courtyardBase: '#604829',
      laneStripe: 'rgba(255, 196, 97, 0.48)',
      hazardColor: 'rgba(42, 186, 182, 0.62)',
      hazardGlow: 'rgba(255, 196, 97, 0.28)',
      buildingTint: 'rgba(168, 122, 48, 0.16)',
      roofTint: 'rgba(196, 152, 72, 0.20)',
      atmosphereTint: '#2E1E08',
      atmosphereAlpha: 0.06,
      ambientSparkColor: '#FFC461',
    },
  },
  {
    id: 'crystal_cavern',
    order: 9,
    realm: 'wilderness',
    biomeSystem: 'crystal_resonance',
    systemNameTr: 'Kristal Rezonans & Zincir Şimşek',
    systemNameEn: 'Crystal Resonance & Chain Lightning',
    systemDescTr: 'Rezonans kristallerinin yanında mermilerin +1 delme ve yakındaki zombiye elektrik zinciri kazanır; kalkan 2× hızla dolar.',
    systemDescEn: 'Fighting near Resonance Crystals grants +1 pierce, chain lightning arcs on hit, and 2× shield regen.',
    safeHouseLabelTr: 'MAĞARA ÜSSÜ',
    nameTr: 'Derin Kristal Mağarası',
    nameEn: 'Abyssal Crystal Cavern',
    subtitleTr: 'Yeraltının derinliklerinde parlayan ametist mağaraları · Sarkıt kayalar, dev mantarlar ve enerji damarları.',
    subtitleEn: 'Deep subterranean crystal chambers · Jagged stalagmites, giant glow-mushrooms, and arcane mineral veins.',
    difficultyLabelTr: 'Derin · Kademe X',
    difficultyLabelEn: 'Abyssal · Tier X',
    difficultyStars: 10,
    priceTl: 1100,
    worldSeedSalt: 241867,
    previewImage: '/src/assets/images/map_crystal_cavern_1796381950112.jpg',
    zombieCountMult: 4.05,
    spawnRateMult: 4.7,
    zombieHpMult: 3.15,
    zombieSpeedMult: 1.54,
    zombieDamageMult: 2.36,
    rewardBonusPct: 190,
    archetypeBias: { walker: -0.22, runner: 0.18, brute: 0.22, spitter: 0.18 },
    buildingDensityBias: 0.04,
    palette: {
      asphaltBase: '#181A2B',
      asphaltDark: '#10121F',
      asphaltLight: '#262A44',
      sidewalkBase: '#131424',
      sidewalkDark: '#0B0C17',
      courtyardBase: '#1C1832',
      laneStripe: 'rgba(102, 217, 195, 0.40)',
      hazardColor: 'rgba(176, 92, 245, 0.62)',
      hazardGlow: 'rgba(102, 217, 195, 0.30)',
      buildingTint: 'rgba(116, 62, 198, 0.18)',
      roofTint: 'rgba(72, 174, 224, 0.20)',
      atmosphereTint: '#100A26',
      atmosphereAlpha: 0.07,
      ambientSparkColor: '#8CF2FF',
    },
  },
  {
    id: 'meteor_crater',
    order: 10,
    realm: 'wilderness',
    biomeSystem: 'low_gravity',
    systemNameTr: 'Düşük Yerçekimi & Plazma EMP Yarığı',
    systemNameEn: 'Low Gravity & Plasma EMP Rifts',
    systemDescTr: 'Avcı hızı +%18, mermi hızı +%25 ve itme gücü 2× artar; Plazma Yarıklarını tetikleyerek dev EMP patlaması yarat.',
    systemDescEn: 'Hunter speed +18%, bullet velocity +25%, and 2× knockback; trigger Plasma Rifts for massive EMP blasts.',
    safeHouseLabelTr: 'YÖRÜNGE KAPSÜLÜ',
    nameTr: 'Uzaylı Meteor Krateri',
    nameEn: 'Alien Meteor Crater',
    subtitleTr: 'Dünya dışı krater çölü · Havada süzülen anti-yerçekimi kayalar, plazma yarıkları ve kozmik fırtına.',
    subtitleEn: 'Extraterrestrial impact wasteland · Levitating monoliths, glowing plasma rifts, and cosmic dust storms.',
    difficultyLabelTr: 'Kozmik · Kademe XI',
    difficultyLabelEn: 'Cosmic · Tier XI',
    difficultyStars: 11,
    priceTl: 1350,
    worldSeedSalt: 299113,
    previewImage: '/src/assets/images/map_meteor_crater_1796381951257.jpg',
    zombieCountMult: 4.55,
    spawnRateMult: 5.3,
    zombieHpMult: 3.55,
    zombieSpeedMult: 1.6,
    zombieDamageMult: 2.6,
    rewardBonusPct: 225,
    archetypeBias: { walker: -0.24, runner: 0.24, brute: 0.24, spitter: 0.2 },
    buildingDensityBias: -0.05,
    palette: {
      asphaltBase: '#181326',
      asphaltDark: '#100B19',
      asphaltLight: '#281F3D',
      sidewalkBase: '#140F20',
      sidewalkDark: '#0B0813',
      courtyardBase: '#1F142E',
      laneStripe: 'rgba(232, 118, 245, 0.42)',
      hazardColor: 'rgba(236, 84, 218, 0.64)',
      hazardGlow: 'rgba(102, 217, 195, 0.30)',
      buildingTint: 'rgba(162, 54, 198, 0.18)',
      roofTint: 'rgba(84, 188, 242, 0.20)',
      atmosphereTint: '#160721',
      atmosphereAlpha: 0.07,
      ambientSparkColor: '#FF82F4',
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

export function isWildernessMap(id: GameMapId | string | null | undefined): boolean {
  return getGameMapSpec(id).realm === 'wilderness';
}

export function getPaidGameMaps(): GameMapSpec[] {
  return GAME_MAPS.filter((m) => m.priceTl > 0);
}

export function isMapUnlocked(id: GameMapId, unlockedMapIds: readonly GameMapId[]): boolean {
  if (id === 'standard') return true;
  return unlockedMapIds.includes(id);
}

/**
 * Pure helper describing active gameplay modifiers for the 5 non-urban biome systems.
 * Used by both GameEngine simulation and automated unit tests.
 */
export interface BiomeCombatModifiers {
  playerSpeedMult: number;
  zombieSpeedMult: number;
  fireIntervalMult: number;
  bulletSpeedMult: number;
  knockbackMult: number;
  extraPierce: number;
  shieldRegenMult: number;
  goldDropMult: number;
  chainLightningActive: boolean;
  healingPerSec: number;
  shieldHealPerSec: number;
}

export function computeBiomeModifiers(params: {
  mapId: GameMapId;
  inHealingSpring?: boolean;
  inSwampWater?: boolean;
  solarSurgeActive?: boolean;
  inCrystalResonance?: boolean;
}): BiomeCombatModifiers {
  const spec = getGameMapSpec(params.mapId);
  const out: BiomeCombatModifiers = {
    playerSpeedMult: 1,
    zombieSpeedMult: 1,
    fireIntervalMult: 1,
    bulletSpeedMult: 1,
    knockbackMult: 1,
    extraPierce: 0,
    shieldRegenMult: 1,
    goldDropMult: 1,
    chainLightningActive: false,
    healingPerSec: 0,
    shieldHealPerSec: 0,
  };

  if (spec.biomeSystem === 'spore_bloom') {
    if (params.inHealingSpring) {
      out.healingPerSec = 14;
      out.shieldHealPerSec = 12;
    }
  } else if (spec.biomeSystem === 'bog_tide') {
    if (params.inSwampWater) {
      out.playerSpeedMult = 0.85;
      out.zombieSpeedMult = 0.72;
    }
  } else if (spec.biomeSystem === 'solar_curse') {
    if (params.solarSurgeActive) {
      out.fireIntervalMult = 0.78;
      out.goldDropMult = 2;
    }
  } else if (spec.biomeSystem === 'crystal_resonance') {
    if (params.inCrystalResonance) {
      out.extraPierce = 1;
      out.shieldRegenMult = 2;
      out.chainLightningActive = true;
    }
  } else if (spec.biomeSystem === 'low_gravity') {
    out.playerSpeedMult = 1.18;
    out.bulletSpeedMult = 1.25;
    out.knockbackMult = 2.1;
  }

  return out;
}

/**
 * Pure helper determining whether a point in Cursed Swamp sits on a raised dry wooden boardwalk
 * or mud island (false = deep bog mire water).
 */
export function isPointInSwampBogWater(worldX: number, worldY: number, chunkSize = 640): boolean {
  const lx = ((worldX % chunkSize) + chunkSize) % chunkSize;
  const ly = ((worldY % chunkSize) + chunkSize) % chunkSize;
  const mid = chunkSize * 0.5;
  // Curved wooden boardwalk causeway paths (sinusoidal bridge crossing horizontally & vertically)
  const horizCenterY = mid + Math.sin((lx / chunkSize) * Math.PI * 2) * 34;
  const vertCenterX = mid + Math.cos((ly / chunkSize) * Math.PI * 2) * 34;
  if (Math.abs(ly - horizCenterY) <= 58 || Math.abs(lx - vertCenterX) <= 58) {
    return false;
  }
  // Central wooden pier platform at intersection
  if (Math.hypot(lx - mid, ly - mid) <= 92) {
    return false;
  }
  return true;
}

/**
 * Applies arena difficulty modifiers onto base wave parameters.
 * Guarantees all paid arenas spawn more zombies faster and with tougher stats than Standard.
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
    130,
    Math.max(base.maxActiveZombies, Math.round(base.maxActiveZombies * mapSpec.zombieCountMult))
  );
  const spawnInterval = Math.max(0.14, base.spawnInterval / mapSpec.spawnRateMult);
  const hpScale = base.hpScale * mapSpec.zombieHpMult;
  const speedScale = base.speedScale * mapSpec.zombieSpeedMult;

  const rawWalker = Math.max(0.12, base.weights.walker + mapSpec.archetypeBias.walker);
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
    spawnInterval: Math.max(0.11, Math.min(3.5, wave.spawnInterval / rateMult)),
    maxActiveZombies: Math.max(4, Math.min(140, Math.round(wave.maxActiveZombies * capMult))),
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
  if (activeCount < 4) return mapSpec.order >= 6 ? 4 : mapSpec.order >= 4 ? 3 : 2;
  if (mapSpec.order <= 0) return 1;
  if (mapSpec.order === 1) return roll < 0.25 ? 2 : 1;
  if (mapSpec.order === 2) return roll < 0.48 ? 2 : 1;
  if (mapSpec.order === 3) return roll < 0.72 ? 2 : 1;
  if (mapSpec.order === 4) return roll < 0.4 ? 3 : 2;
  if (mapSpec.order === 5) return roll < 0.65 ? 3 : 2;
  if (mapSpec.order === 6) return roll < 0.78 ? 3 : 2;
  if (mapSpec.order === 7) return roll < 0.3 ? 4 : 3;
  if (mapSpec.order === 8) return roll < 0.5 ? 4 : 3;
  if (mapSpec.order === 9) return roll < 0.7 ? 4 : 3;
  return roll < 0.85 ? 4 : 3; // Tier XI (Meteor Crater)
}

/**
 * Returns how many roaming zombies populate a newly entered chunk based on map tier.
 */
export function computeChunkRoamPackSize(mapSpec: GameMapSpec, roll: number): number {
  if (mapSpec.order <= 0) return 1 + (roll < 0.65 ? 1 : 0);
  if (mapSpec.order === 1) return 2;
  if (mapSpec.order === 2) return 2 + (roll < 0.55 ? 1 : 0);
  if (mapSpec.order === 3) return 3;
  if (mapSpec.order === 4) return 3 + (roll < 0.6 ? 1 : 0);
  if (mapSpec.order === 5) return 4;
  if (mapSpec.order <= 7) return 4 + (roll < 0.5 ? 1 : 0);
  if (mapSpec.order <= 9) return 5;
  return 5 + (roll < 0.6 ? 1 : 0);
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
