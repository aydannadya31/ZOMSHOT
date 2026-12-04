import { computePlayerStats, createInitialUpgrades } from './rules';
import type { HunterId } from './types';

export interface HunterDossier {
  id: HunterId;
  name: string;
  codenameTr: string;
  codenameEn: string;
  roleTr: string;
  roleEn: string;
  signatureWeaponTr: string;
  signatureWeaponEn: string;
  perkTitleTr: string;
  perkTitleEn: string;
  perkDetailTr: string;
  perkDetailEn: string;
  bioTr: string;
  bioEn: string;
  playstyleTr: string;
  playstyleEn: string;
  strengthsTr: string[];
  strengthsEn: string[];
  accentHex: string;
}

export interface UpcomingHunterTeaser {
  id: string;
  codenameTr: string;
  codenameEn: string;
  roleTr: string;
  roleEn: string;
  teaserTr: string;
  teaserEn: string;
}

export const PLAYABLE_HUNTER_ORDER: HunterId[] = [
  'male',
  'female',
  'female2',
  'male3',
  'male2',
  'female3',
];

export const HUNTER_DOSSIERS: Record<HunterId, HunterDossier> = {
  male: {
    id: 'male',
    name: 'Kaan',
    codenameTr: 'Öncü Savunmacı',
    codenameEn: 'Vanguard Breacher',
    roleTr: 'Yakın Çatışma Uzmanı',
    roleEn: 'Close-Quarters Specialist',
    signatureWeaponTr: 'Pompalı Tüfek',
    signatureWeaponEn: 'Tactical Shotgun',
    perkTitleTr: '+10 Ekstra Kalkan · Geniş Saçma',
    perkTitleEn: '+10 Extra Shield · Wide Pellet Spread',
    perkDetailTr:
      'Her tura daha güçlü enerji kalkanıyla başlar; silahı geliştirdikçe tek atışta daha fazla saçma fırlatarak yakın mesafedeki zombi sürülerini dağıtır.',
    perkDetailEn:
      'Starts every run with reinforced shielding and unlocks wider multi-pellet shotgun blasts to clear dense close-range hordes.',
    bioTr:
      'Karantina çökmeden önce şehir içi acil müdahale ekibinde görev alan Kaan, dar sokaklarda ve barikat savunmalarında ön safta kalmak için eğitildi. Ağır teçhizatı ve soğukkanlılığı sayesinde kuşatma altında bile hattı tutar.',
    bioEn:
      'A former urban emergency responder trained for tight street breaches and barricade defense. Equipped with heavy tactical gear, Kaan holds the line even when completely surrounded.',
    playstyleTr: 'Yakın mesafe kalabalık kontrolü, yüksek dayanıklılık ve barikat savunması.',
    playstyleEn: 'Close-range crowd control, high survivability, and frontline barricade defense.',
    strengthsTr: [
      '45 Başlangıç Kalkanı (+10 daha fazla savunma)',
      'Geliştikçe 5× geniş saçma ile sürü temizliği',
      'Kuşatma ve boss saldırılarına karşı yüksek dayanım',
    ],
    strengthsEn: [
      '45 Starting Shield (+10 higher frontline protection)',
      'Scales up to 5× wide pellets for instant swarm clearing',
      'Forgiving survivability during dense horde ambushes',
    ],
    accentHex: '#f09e54',
  },
  female: {
    id: 'female',
    name: 'Elif',
    codenameTr: 'Gölge Nişancı',
    codenameEn: 'Shadow Marksman',
    roleTr: 'Keskin Nişancı',
    roleEn: 'Precision Marksman',
    signatureWeaponTr: 'Keskin Tüfek',
    signatureWeaponEn: 'Precision Rifle',
    perkTitleTr: '+15 Hareket Hızı · Zırh Delici Atış',
    perkTitleEn: '+15 Move Speed · Piercing High Damage',
    perkDetailTr:
      'Daha yüksek koşu hızıyla zombi sürülerinden kolayca sıyrılır; yüksek hızlı ve delici mermileri tek atışta arka arkaya dizilen birden fazla zombiyi vurur.',
    perkDetailEn:
      'Higher base sprint speed makes kiting effortless, while high-velocity piercing rounds punch straight through lined-up zombies and armored targets.',
    bioTr:
      'Karanlık çöktükten sonra çatı gözetleme noktalarından şehri haritalandıran Elif, hızlı hareket etmeyi ve mermiyi boşa harcamamayı ilke edindi. Uzaktan yüksek isabetli delici atışlarıyla tehlikeyi yaklaşmadan durdurur.',
    bioEn:
      'A rooftop recon specialist who mapped the ruined districts after the outbreak. Elif relies on agility and disciplined, armor-piercing shots to eliminate threats long before they close in.',
    playstyleTr: 'Hızlı konum alma, uzun menzil delici atışlar ve yüksek tek hedef hasarı.',
    playstyleEn: 'Agile repositioning, long-range piercing lanes, and high single-target burst.',
    strengthsTr: [
      '220 Başlangıç Hızı (+%7 daha çevik kaçış)',
      '28 Temel Hasar ve 920 mermi hızı ile keskin vuruş',
      'Erken seviyeden itibaren zombileri delen mermiler',
    ],
    strengthsEn: [
      '220 Starting Move Speed for superior kiting',
      '28 Base Damage & 920 velocity precision rounds',
      'Built-in bullet pierce cuts through zombie columns',
    ],
    accentHex: '#62e6bc',
  },
  female2: {
    id: 'female2',
    name: 'Asya',
    codenameTr: 'Çelik Öncü',
    codenameEn: 'Steel Vanguard',
    roleTr: 'Ağır Komando',
    roleEn: 'Armored Commando',
    signatureWeaponTr: 'Zırhlı Karabina',
    signatureWeaponEn: 'Armored Carbine',
    perkTitleTr: '+15 Can · +15 Kalkan · Zırh Delici',
    perkTitleEn: '+15 HP · +15 Shield · Armor Piercing',
    perkDetailTr:
      'Omuz ve kol plakaları sayesinde hem canı hem kalkanı yüksek başlar; zırhlı karabinası istikrarlı delici atışlarla orta menzilde tam hâkimiyet kurar.',
    perkDetailEn:
      'Reinforced steel pauldrons grant higher starting health and shields, paired with a steady armor-piercing carbine built for mid-range domination.',
    bioTr:
      'Dövme çelik omuzlukları ve çift av bıçağıyla tanınan Asya, en tehlikeli tahliye koridorlarında zırhlı devleri tek başına durdurmasıyla ün saldı. Disiplinli ateşi ve yüksek kalkan yenilemesiyle uzun turların vazgeçilmez komandosudur.',
    bioEn:
      'Known for her riveted steel armor and twin combat knives, Asya earned her reputation holding evacuation corridors single-handedly. Her balanced defense and piercing rifle excel in prolonged waves.',
    playstyleTr: 'Dengeli orta menzil ateş gücü, yüksek zırh/kalkan ve zırhlı zombilere karşı istikrar.',
    playstyleEn: 'Steady mid-range firepower, fortified HP/shield pool, and reliable armor penetration.',
    strengthsTr: [
      '115 Başlangıç Canı ve 50 Kalkan ile yüksek koruma',
      '27 Temel Hasar + delici karabina mermileri',
      'Daha hızlı kalkan yenilenmesiyle uzun çatışmalarda üstünlük',
    ],
    strengthsEn: [
      '115 Starting HP & 50 Shield for tough front-line play',
      '27 Base Damage with built-in piercing carbine rounds',
      'Faster shield regeneration during extended sieges',
    ],
    accentHex: '#8fb8d6',
  },
  male3: {
    id: 'male3',
    name: 'Demir',
    codenameTr: 'Hurda Tankı',
    codenameEn: 'Wasteland Juggernaut',
    roleTr: 'Ağır Yıkıcı',
    roleEn: 'Heavy Bruiser',
    signatureWeaponTr: 'Süngülü Pompalı',
    signatureWeaponEn: 'Bayonet Shotgun',
    perkTitleTr: '+30 Can · +20 Kalkan · Ağır Saçma',
    perkTitleEn: '+30 HP · +20 Shield · Heavy Buckshot',
    perkDetailTr:
      'Kadrodaki en yüksek can ve kalkan havuzuna sahiptir; süngülü ağır pompalısı yakın mesafedeki sürüleri parçalar ve en sert boss darbelerine göğüs gerer.',
    perkDetailEn:
      'Commands the highest starting health and shield pool on the roster, tearing through close-range hordes with heavy shotgun blasts while shrugging off boss slams.',
    bioTr:
      'Kürklü deri paltosu, omzuna kaynattığı hurda lastik zırhı ve zincirli bilekleriyle Demir, yıkıntıların yaşayan efsanesidir. Yüzündeki yara izi ilk büyük sürüden kalmadır — o günden beri tek bir adım bile geri atmadı.',
    bioEn:
      'Clad in a fur-lined trenchcoat, salvaged tire pauldron, and iron chains, Demir is a living legend of the ruins. His scar comes from the first great swarm — and he has never taken a step back since.',
    playstyleTr: 'Maksimum hayatta kalma, yakın mesafe ağır saçma patlamaları ve korkusuz cephe savaşı.',
    playstyleEn: 'Maximum durability, devastating close-range buckshot, and fearless frontline brawling.',
    strengthsTr: [
      '130 Başlangıç Canı (+30) ve 55 Kalkan (+20) ile tank dayanımı',
      '26 Temel Hasar + 5× geniş saçmaya ulaşan ağır pompalı',
      'Hızlı kalkan yenilenmesi ile kuşatma altında ayakta kalma',
    ],
    strengthsEn: [
      '130 Starting HP (+30) & 55 Shield (+20) juggernaut pool',
      '26 Base Damage heavy shotgun scaling to 5× spread',
      'Enhanced shield recharge built for relentless horde pressure',
    ],
    accentHex: '#d97b43',
  },
  male2: {
    id: 'male2',
    name: 'Tarık',
    codenameTr: 'Taktik Korucu',
    codenameEn: 'Tactical Ranger',
    roleTr: 'Saha Korucusu',
    roleEn: 'Field Ranger',
    signatureWeaponTr: 'Taktik Karabina',
    signatureWeaponEn: 'Tactical Carbine',
    perkTitleTr: '+10 Can · Hızlı Atış Ritmi · Delici',
    perkTitleEn: '+10 HP · Rapid Fire Cadence · Piercing',
    perkDetailTr:
      'Dengeli hız, ekstra can ve yüksek atış temposunu bir araya getirir; durmaksızın bastıran dalgalara karşı kesintisiz ve isabetli ateş üstünlüğü sağlar.',
    perkDetailEn:
      'Combines bonus health, brisk mobility, and a faster carbine fire rate to maintain relentless suppressive fire against nonstop waves.',
    bioTr:
      'Eski sınır devriye çavuşu Tarık, cephane kemerini hiç boş bırakmaz ve her sokağı taktik harita gibi okur. Dengeli zırhı, yüksek atış temposu ve şaşmaz nişanıyla hem yeni başlayanlara hem ustalara kusursuz uyum sağlar.',
    bioEn:
      'A veteran border patrol sergeant who reads every ruined avenue like a tactical map. With sturdy armor, fast rifle cadence, and crisp handling, Tarık excels in every combat scenario.',
    playstyleTr: 'Seri ateş, dengeli hareket ve her haritaya uyum sağlayan çok yönlü kombat.',
    playstyleEn: 'Rapid sustained rifle fire, balanced speed, and versatile all-map reliability.',
    strengthsTr: [
      '110 Can, 45 Kalkan ve 212 Hız ile kusursuz denge',
      'Daha yüksek atış hızı (2.5/sn) ile aralıksız ateş',
      '880 mermi hızı + delici vuruşlarla orta/uzak menzil hakimiyeti',
    ],
    strengthsEn: [
      '110 HP, 45 Shield & 212 Speed all-around balance',
      'Elevated fire rate (2.5/s) for constant suppressive fire',
      '880 bullet velocity with piercing mid-to-long range control',
    ],
    accentHex: '#a3be68',
  },
  female3: {
    id: 'female3',
    name: 'Mira',
    codenameTr: 'Çöl Akıncısı',
    codenameEn: 'Wasteland Raider',
    roleTr: 'Hızlı Akıncı',
    roleEn: 'High-Speed Raider',
    signatureWeaponTr: 'Akıncı Tüfeği',
    signatureWeaponEn: 'Raider Carbine',
    perkTitleTr: '+%14 Koşu Hızı · En Seri Atış · Delici',
    perkTitleEn: '+14% Move Speed · Fastest Fire Rate · Piercing',
    perkDetailTr:
      'Kadronun en hızlı koşan ve en seri ateş eden avcısıdır; düşman sürüsünün etrafında dönerek mermi yağdırır, sandıkları ve ganimetleri ışık hızında toplar.',
    perkDetailEn:
      'The fastest runner and quickest trigger on the roster — circles swarms effortlessly while unleashing rapid piercing bursts and sweeping loot across the city.',
    bioTr:
      'Pilot gözlüğü, kızıl fuları ve dikenli çelik omuzluklarıyla yıkık otoyollarda fırtına gibi esen Mira, hızın en iyi zırh olduğuna inanır. Zombiler daha dönmeden pozisyon değiştirip serisini boşaltır.',
    bioEn:
      'Sporting aviator goggles, a crimson scarf, and spiked steel pauldrons, Mira tears through ruined highways believing speed is the ultimate armor. She repositions and empties mags before zombies can react.',
    playstyleTr: 'Yüksek tempolu vur-kaç, en yüksek koşu hızı ve seri ateşle harita keşfi.',
    playstyleEn: 'High-tempo hit-and-run, top sprint speed, and rapid-fire map exploration.',
    strengthsTr: [
      '234 Başlangıç Hızı ile kadronun en çevik karakteri',
      'En yüksek temel atış hızı (2.7/sn) + delici mermiler',
      'Sandık, araç ve güvenli ev keşiflerinde rakipsiz tempo',
    ],
    strengthsEn: [
      '234 Starting Move Speed — fastest hunter on the roster',
      'Highest base fire rate (2.7/s) with piercing rounds',
      'Unmatched tempo for kiting hordes and looting the city',
    ],
    accentHex: '#e85d5d',
  },
};

export const UPCOMING_HUNTER_TEASERS: ReadonlyArray<UpcomingHunterTeaser> = [
  {
    id: 'upcoming_pyro',
    codenameTr: 'Yeni Avcı #7 · Yakında',
    codenameEn: 'New Hunter #7 · Coming Soon',
    roleTr: 'Ağır Destek & Patlayıcı',
    roleEn: 'Heavy Demolition',
    teaserTr:
      'Alan hasarı, yakıcı mühimmat ve geliştirilmiş barikat dayanıklılığıyla yeni bir ağır sınıf avcı yakında kadroya katılacak.',
    teaserEn:
      'A heavy demolition specialist with area damage, incendiary ordnance, and reinforced barricades is arriving in a future update.',
  },
  {
    id: 'upcoming_medic',
    codenameTr: 'Yeni Avcı #8 · Yakında',
    codenameEn: 'New Hunter #8 · Coming Soon',
    roleTr: 'Saha Teknisyeni & Destek',
    roleEn: 'Field Technician',
    teaserTr:
      'Otomatik can yenileme, hızlı kalkan dolumu ve keşif bonuslarıyla yepyeni bir destek karakteri geliştirme aşamasında.',
    teaserEn:
      'A tactical field technician specializing in rapid shield recovery, regeneration, and scavenging bonuses is currently in development.',
  },
];

export interface HunterStatDisplay {
  maxHp: number;
  maxShield: number;
  moveSpeed: number;
  damage: number;
  bulletSpeed: number;
  pierce: number;
  fireRatePerSec: number;
}

export type HunterStatKey = 'hp' | 'shield' | 'speed' | 'damage';

export const HUNTER_STAT_KEYS: readonly HunterStatKey[] = ['hp', 'shield', 'speed', 'damage'];

export const MAX_HUNTER_STAT_LEVEL = 10;

export type HunterStatUpgradeLevels = Record<HunterStatKey, number>;
export type HunterUpgradesMap = Record<HunterId, HunterStatUpgradeLevels>;

export interface HunterStatUpgradeSpec {
  key: HunterStatKey;
  labelTr: string;
  labelEn: string;
  shortDescTr: string;
  shortDescEn: string;
  perLevelGain: number;
  basePriceTl: number;
  priceStepTl: number;
}

export const HUNTER_STAT_UPGRADE_SPECS: readonly HunterStatUpgradeSpec[] = [
  {
    key: 'hp',
    labelTr: 'Maksimum Can',
    labelEn: 'Max Health',
    shortDescTr: 'Her seviyede kalıcı +14 Can ekler.',
    shortDescEn: 'Permanently adds +14 Max HP per level.',
    perLevelGain: 14,
    basePriceTl: 35,
    priceStepTl: 20,
  },
  {
    key: 'shield',
    labelTr: 'Enerji Kalkanı',
    labelEn: 'Energy Shield',
    shortDescTr: 'Her seviyede kalıcı +8 Kalkan ekler.',
    shortDescEn: 'Permanently adds +8 Max Shield per level.',
    perLevelGain: 8,
    basePriceTl: 35,
    priceStepTl: 20,
  },
  {
    key: 'speed',
    labelTr: 'Hareket Hızı',
    labelEn: 'Move Speed',
    shortDescTr: 'Her seviyede kalıcı +7 Koşu Hızı ekler.',
    shortDescEn: 'Permanently adds +7 Move Speed per level.',
    perLevelGain: 7,
    basePriceTl: 40,
    priceStepTl: 20,
  },
  {
    key: 'damage',
    labelTr: 'Saldırı Hasarı',
    labelEn: 'Attack Damage',
    shortDescTr: 'Her seviyede kalıcı +4 Temel Hasar ekler.',
    shortDescEn: 'Permanently adds +4 Base Damage per level.',
    perLevelGain: 4,
    basePriceTl: 45,
    priceStepTl: 25,
  },
];

export const HUNTER_STAT_UPGRADE_BY_KEY: Record<HunterStatKey, HunterStatUpgradeSpec> =
  HUNTER_STAT_UPGRADE_SPECS.reduce(
    (acc, spec) => {
      acc[spec.key] = spec;
      return acc;
    },
    {} as Record<HunterStatKey, HunterStatUpgradeSpec>
  );

export function createInitialHunterStatLevels(): HunterStatUpgradeLevels {
  return {
    hp: 0,
    shield: 0,
    speed: 0,
    damage: 0,
  };
}

export function createInitialHunterUpgrades(): HunterUpgradesMap {
  return {
    male: createInitialHunterStatLevels(),
    female: createInitialHunterStatLevels(),
    female2: createInitialHunterStatLevels(),
    male3: createInitialHunterStatLevels(),
    male2: createInitialHunterStatLevels(),
    female3: createInitialHunterStatLevels(),
  };
}

function clampHunterStatLevel(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(MAX_HUNTER_STAT_LEVEL, Math.floor(n)));
}

export function getHunterTotalUpgradeLevel(levels?: Partial<HunterStatUpgradeLevels>): number {
  if (!levels) return 0;
  return (
    clampHunterStatLevel(levels.hp) +
    clampHunterStatLevel(levels.shield) +
    clampHunterStatLevel(levels.speed) +
    clampHunterStatLevel(levels.damage)
  );
}

export interface HunterUpgradeBonus {
  hpBonus: number;
  shieldBonus: number;
  speedBonus: number;
  damageBonus: number;
}

export function computeHunterUpgradeBonus(
  levels?: Partial<HunterStatUpgradeLevels>
): HunterUpgradeBonus {
  const hpLv = clampHunterStatLevel(levels?.hp);
  const shieldLv = clampHunterStatLevel(levels?.shield);
  const speedLv = clampHunterStatLevel(levels?.speed);
  const damageLv = clampHunterStatLevel(levels?.damage);
  return {
    hpBonus: hpLv * HUNTER_STAT_UPGRADE_BY_KEY.hp.perLevelGain,
    shieldBonus: shieldLv * HUNTER_STAT_UPGRADE_BY_KEY.shield.perLevelGain,
    speedBonus: speedLv * HUNTER_STAT_UPGRADE_BY_KEY.speed.perLevelGain,
    damageBonus: damageLv * HUNTER_STAT_UPGRADE_BY_KEY.damage.perLevelGain,
  };
}

export function getHunterBaseStats(hunterId: HunterId): HunterStatDisplay {
  const stats = computePlayerStats(createInitialUpgrades(), false, false, hunterId);
  return {
    maxHp: stats.maxHp,
    maxShield: stats.maxShield,
    moveSpeed: stats.moveSpeed,
    damage: stats.damage,
    bulletSpeed: stats.bulletSpeed,
    pierce: stats.pierce,
    fireRatePerSec: Number((1 / Math.max(0.05, stats.fireInterval)).toFixed(1)),
  };
}

export function getHunterEffectiveStats(
  hunterId: HunterId,
  levels?: Partial<HunterStatUpgradeLevels>
): HunterStatDisplay {
  const base = getHunterBaseStats(hunterId);
  const bonus = computeHunterUpgradeBonus(levels);
  return {
    ...base,
    maxHp: base.maxHp + bonus.hpBonus,
    maxShield: base.maxShield + bonus.shieldBonus,
    moveSpeed: base.moveSpeed + bonus.speedBonus,
    damage: base.damage + bonus.damageBonus,
  };
}
