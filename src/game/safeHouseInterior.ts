import { MAX_TOTAL_UPGRADE_LEVEL } from './rules';
import type {
  HouseInteriorSession,
  HouseLootSpot,
  HouseSpotRewardKind,
  HouseSurvivorProfile,
  HunterId,
  UpgradeKey,
  UpgradeLevels,
} from './types';

export interface HouseInteriorRoomTemplate {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  spots: Array<{
    id: string;
    label: string;
    hint: string;
    xPct: number;
    yPct: number;
  }>;
}

export const HOUSE_INTERIOR_ROOMS: HouseInteriorRoomTemplate[] = [
  {
    id: 'living',
    title: 'Apartman Oturma Odası',
    subtitle: 'Mum ışığında sessiz bir sığınak — rafları ve çantaları incele.',
    imageUrl: '/src/assets/images/house_interior_living_1795702115554.jpg',
    spots: [
      {
        id: 'bookshelf',
        label: 'Eski Kitaplık',
        hint: 'Kitapların arasına gizlenmiş paket',
        xPct: 16,
        yPct: 50,
      },
      {
        id: 'coffee-table',
        label: 'Ahşap Sehpa',
        hint: 'Not defteri ve telsiz yanı',
        xPct: 52,
        yPct: 75,
      },
      {
        id: 'supply-pack',
        label: 'Sırt Çantası ve Sandık',
        hint: 'Dolap dibinde bırakılmış malzeme',
        xPct: 84,
        yPct: 68,
      },
    ],
  },
  {
    id: 'kitchen',
    title: 'Eski Mutfak Sığınağı',
    subtitle: 'Yağmur cama vururken fener ışığında erzak ve gizli eşyalar ara.',
    imageUrl: '/src/assets/images/house_interior_kitchen_1795702117516.jpg',
    spots: [
      {
        id: 'oak-cabinet',
        label: 'Mutfak Dolabı',
        hint: 'Aralık kalmış meşe kapak',
        xPct: 32,
        yPct: 69,
      },
      {
        id: 'med-pouch',
        label: 'İlk Yardım Çantası',
        hint: 'Masadaki bez sağlık çantası',
        xPct: 67,
        yPct: 73,
      },
      {
        id: 'window-pack',
        label: 'Pencere Çantası',
        hint: 'Yağmurlu pencere önündeki çanta',
        xPct: 78,
        yPct: 47,
      },
    ],
  },
  {
    id: 'bedroom',
    title: 'Çatı Katı Yatak Odası',
    subtitle: 'Sıcak lamba ışığı altında terk edilmiş dolapları ve çekmeceleri yokla.',
    imageUrl: '/src/assets/images/house_interior_bedroom_1795702119114.jpg',
    spots: [
      {
        id: 'leather-satchel',
        label: 'Deri Evrak Çantası',
        hint: 'Sandalye üzerindeki ağır çanta',
        xPct: 22,
        yPct: 69,
      },
      {
        id: 'wardrobe',
        label: 'Antika Gardırop',
        hint: 'Kilitli ahşap dolap bölmesi',
        xPct: 46,
        yPct: 47,
      },
      {
        id: 'nightstand',
        label: 'Başucu Çekmecesi',
        hint: 'Lamba altındaki gizli çekmece',
        xPct: 62,
        yPct: 57,
      },
    ],
  },
];

/**
 * 5 distinct female survivors — encountered when playing as the male hunter (Kaan).
 */
export const FEMALE_SURVIVORS: HouseSurvivorProfile[] = [
  {
    id: 'defne',
    gender: 'female',
    name: 'Defne',
    role: 'Mimar · Sığınak Koruyucusu',
    imageUrl: './assets/aistudio/survivors/defne.png',
    greeting:
      'Sonunda yaşayan birini görmek ne güzel... Bu binayı haftalardır güçlendiriyordum, senin için ayırdığım özel bir zırh paketim var.',
    kissReply:
      'İçim ısındı... Bu özel kalkan ve sağlık paketini al, dışarıda kendine mutlaka dikkat et!',
    giftCategory: 'shield',
    secondaryCategory: 'health',
    giftTitle: 'Defne’nin Güçlü Zırh ve Şifa Paketi',
  },
  {
    id: 'selin',
    gender: 'female',
    name: 'Selin',
    role: 'Eczacı · İlaç Uzmanı',
    imageUrl: './assets/aistudio/survivors/selin.png',
    greeting:
      'Kapıyı tıklattığında çok korktum ama sensin... Çantamda yüksek doz adrenalin ve özel can serumları sakladım.',
    kissReply:
      'Beni yalnız bırakmadığın için teşekkürler... Serumlar ve hız takviyesi artık senin!',
    giftCategory: 'health',
    secondaryCategory: 'speed',
    giftTitle: 'Selin’in Güçlü Adrenalin ve Serum Kiti',
  },
  {
    id: 'zeynep',
    gender: 'female',
    name: 'Zeynep',
    role: 'Sahra Doktoru',
    imageUrl: './assets/aistudio/survivors/zeynep.png',
    greeting:
      'Sıcak bir çay demlemiştim, tam zamanında geldin. Yaralılar için sakladığım en sağlam medikal kalkan bende.',
    kissReply:
      'Bu gece umut yeniden yeşerdi. En güçlü iyileştirme ve koruma kalkanımı sana emanet ediyorum.',
    giftCategory: 'health',
    secondaryCategory: 'shield',
    giftTitle: 'Zeynep’in Sahra Şifa ve Koruma Sandığı',
  },
  {
    id: 'aylin',
    gender: 'female',
    name: 'Aylin',
    role: 'Silah Ustası · Mekanik',
    imageUrl: './assets/aistudio/survivors/aylin.png',
    greeting:
      'Silahının sesini sokaktan duydum! Burada özel namlu parçaları ve yüksek kaliteli cephane biriktirmiştim.',
    kissReply:
      'Gülümsemen her şeye bedel... Bu özel modifiye parçalarıyla zombilere şans tanıma!',
    giftCategory: 'weapon',
    secondaryCategory: 'shield',
    giftTitle: 'Aylin’in Özel Modifiye Silah Sandığı',
  },
  {
    id: 'ece',
    gender: 'female',
    name: 'Ece',
    role: 'Şehir Kaşifi · Kurye',
    imageUrl: './assets/aistudio/survivors/ece.png',
    greeting:
      'Çatıdan indiğini görünce hemen feneri yaktım! Şehrin en gizli zulasından topladığım hız ve silah paketim hazır.',
    kissReply:
      'Tekrar karşılaşacağız, söz ver! Bu güçlü paket seni gecenin en hızlı avcısı yapacak.',
    giftCategory: 'speed',
    secondaryCategory: 'weapon',
    giftTitle: 'Ece’nin Gizli Kaşif ve Silah Zulası',
  },
];

/**
 * 5 distinct male survivors — encountered when playing as the female hunter (Elif).
 */
export const MALE_SURVIVORS: HouseSurvivorProfile[] = [
  {
    id: 'emre',
    gender: 'male',
    name: 'Emre',
    role: 'İnşaat Mühendisi · Koruyucu',
    imageUrl: './assets/aistudio/survivors/emre.png',
    greeting:
      'İyi ki geldin, günlerdir tek bir dost yüz görmemiştim. Senin için güçlendirilmiş çelik kalkan ve ilk yardım çantası hazırladım.',
    kissReply:
      'Varlığın bana yeniden güç verdi. Bu özel koruma paketiyle dışarıda hep güvende kal!',
    giftCategory: 'shield',
    secondaryCategory: 'health',
    giftTitle: 'Emre’nin Güçlü Çelik Kalkan Paketi',
  },
  {
    id: 'kerem',
    gender: 'male',
    name: 'Kerem',
    role: 'Telsizci · Gece İzcisi',
    imageUrl: './assets/aistudio/survivors/kerem.png',
    greeting:
      'Telsizde adım seslerini takip ettim, kapıyı senin için araladım. Özel keskin nişancı mühimmatım ve çeviklik ekipmanım burada.',
    kissReply:
      'Bunu hiç unutmayacağım... En özel mühimmatım ve hız ekipmanım artık seninle!',
    giftCategory: 'speed',
    secondaryCategory: 'weapon',
    giftTitle: 'Kerem’in Gece İzcisi Mühimmat Paketi',
  },
  {
    id: 'mert',
    gender: 'male',
    name: 'Mert',
    role: 'Eski Subay · Cephane Ustası',
    imageUrl: './assets/aistudio/survivors/mert.png',
    greeting:
      'Böyle cesur bir avcıyı bu dairede görmek büyük şans. Kilitli kasamda askeri sınıf silah ve zırh güçlendiricisi var.',
    kissReply:
      'Şimdi içim rahat... Bu askeri güçlendirici paketle ana boss bile karşında duramayacak!',
    giftCategory: 'weapon',
    secondaryCategory: 'shield',
    giftTitle: 'Mert’in Askeri Cephane ve Zırh Kasası',
  },
  {
    id: 'burak',
    gender: 'male',
    name: 'Burak',
    role: 'Kimyager · Tıbbi Destek',
    imageUrl: './assets/aistudio/survivors/burak.png',
    greeting:
      'Sakin ol, burası tamamen güvenli. Evdeki malzemelerle özel iyileştirme serumu ve yüksek enerjili fişek hazırladım.',
    kissReply:
      'Kalbim yerinden çıkacak gibi... Bütün formüllerim ve destek paketim senin olsun!',
    giftCategory: 'health',
    secondaryCategory: 'weapon',
    giftTitle: 'Burak’ın Özel Formül ve Silah Paketi',
  },
  {
    id: 'arda',
    gender: 'male',
    name: 'Arda',
    role: 'Kurye · Şehir Rehberi',
    imageUrl: './assets/aistudio/survivors/arda.png',
    greeting:
      'Yağmur altında çatıya çıktığını pencereden gördüm. Senin gibi biri için sakladığım en hızlı ekipman ve can kiti burada.',
    kissReply:
      'Güvende dönmeni bekleyeceğim... Bu güçlü sürpriz hediye seni sokaklarda yenilmez kılacak!',
    giftCategory: 'speed',
    secondaryCategory: 'health',
    giftTitle: 'Arda’nın Güçlü Hız ve Can Kiti',
  },
];

const UPGRADE_LABELS_TR: Record<UpgradeKey, string> = {
  weapon: 'Silah',
  health: 'Can',
  speed: 'Hız',
  shield: 'Kalkan',
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Enforces strict opposite-gender survivor matching:
 * Male hunter (Kaan) -> Female survivors; Female hunter (Elif) -> Male survivors.
 */
export function getOppositeGenderSurvivors(hunterId: HunterId): HouseSurvivorProfile[] {
  return hunterId === 'male' ? FEMALE_SURVIVORS : MALE_SURVIVORS;
}

/**
 * Deterministically creates a Safe-House interior session for a specific building.
 * The first building entered in a run (`visitIndex === 0`) always contains a living
 * survivor so players experience the survivor encounter right away; subsequent houses
 * have a ~72% chance and cycle cleanly across all 5 opposite-gender survivors.
 */
export function createHouseInteriorSession(
  buildingKey: string,
  hunterId: HunterId,
  visitIndex: number
): HouseInteriorSession {
  const seed = hashString(`${buildingKey}:${hunterId}`);
  const room = HOUSE_INTERIOR_ROOMS[seed % HOUSE_INTERIOR_ROOMS.length];

  const spotKindsPool: HouseSpotRewardKind[] = [
    'weapon',
    'health',
    'speed',
    'shield',
    'coins',
    'materials',
  ];

  // Guarantee at least one direct upgrade gift + coin/material variety across the 3 spots
  const spots: HouseLootSpot[] = room.spots.map((tpl, idx) => {
    let rewardKind: HouseSpotRewardKind;
    if (idx === 0) {
      const upgradeKeys: UpgradeKey[] = ['weapon', 'health', 'speed', 'shield'];
      rewardKind = upgradeKeys[(seed + visitIndex) % upgradeKeys.length];
    } else if (idx === 1) {
      rewardKind = (seed + idx) % 2 === 0 ? 'coins' : 'materials';
    } else {
      rewardKind = spotKindsPool[(seed + idx * 5 + visitIndex) % spotKindsPool.length];
    }
    return {
      ...tpl,
      rewardKind,
      searched: false,
      rewardSummary: null,
    };
  });

  const hasSurvivor = visitIndex === 0 ? true : (seed % 100) < 72;
  let survivor: HouseInteriorSession['survivor'] = null;
  if (hasSurvivor) {
    const roster = getOppositeGenderSurvivors(hunterId);
    const chosen = roster[(visitIndex + (seed % roster.length)) % roster.length];
    survivor = {
      ...chosen,
      kissed: false,
      rewardSummary: null,
    };
  }

  return {
    buildingKey,
    roomId: room.id,
    roomTitle: room.title,
    roomSubtitle: room.subtitle,
    imageUrl: room.imageUrl,
    spots,
    survivor,
    lastEventText: null,
    lastEventKind: null,
  };
}

export interface HouseLootOutcome {
  upgrades: UpgradeLevels;
  bonusCoins: number;
  hpHeal: number;
  shieldRestore: number;
  materialsGain: number;
  weaponBoostDuration: number;
  speedBoostDuration: number;
  protectionDuration: number;
  summaryText: string;
  toastType: UpgradeKey;
}

/**
 * Resolves a regular searchable hiding spot inside a Safe-House.
 */
export function resolveHouseSpotLoot(
  spot: HouseLootSpot,
  upgrades: UpgradeLevels,
  round: number
): HouseLootOutcome {
  const next: UpgradeLevels = { ...upgrades };
  const clampedRound = Math.max(1, Math.floor(round));

  if (spot.rewardKind === 'coins') {
    const bonusCoins = 28 + clampedRound * 7;
    return {
      upgrades: next,
      bonusCoins,
      hpHeal: 0,
      shieldRestore: 0,
      materialsGain: 0,
      weaponBoostDuration: 0,
      speedBoostDuration: 0,
      protectionDuration: 0,
      summaryText: `+${bonusCoins} Coin bulundu`,
      toastType: 'weapon',
    };
  }

  if (spot.rewardKind === 'materials') {
    const bonusCoins = 14 + clampedRound * 3;
    return {
      upgrades: next,
      bonusCoins,
      hpHeal: 25,
      shieldRestore: 15,
      materialsGain: 2,
      weaponBoostDuration: 0,
      speedBoostDuration: 0,
      protectionDuration: 0,
      summaryText: `+2 Barikat Malzemesi · +${bonusCoins} Coin · +25 Can`,
      toastType: 'shield',
    };
  }

  const key: UpgradeKey = spot.rewardKind;
  const upgraded = next[key] < MAX_TOTAL_UPGRADE_LEVEL;
  if (upgraded) {
    next[key] += 1;
  }
  const bonusCoins = upgraded ? 16 + clampedRound * 4 : 42 + clampedRound * 6;
  const hpHeal = key === 'health' ? 45 : 15;
  const shieldRestore = key === 'shield' ? 35 : 0;

  return {
    upgrades: next,
    bonusCoins,
    hpHeal,
    shieldRestore,
    materialsGain: 0,
    weaponBoostDuration: key === 'weapon' ? 10 : 0,
    speedBoostDuration: key === 'speed' ? 10 : 0,
    protectionDuration: upgraded ? 0 : 12,
    summaryText: upgraded
      ? `${UPGRADE_LABELS_TR[key]} +1 Seviye · +${bonusCoins} Coin`
      : `${UPGRADE_LABELS_TR[key]} Zirvede · +${bonusCoins} Coin · 12sn Koruma`,
    toastType: key,
  };
}

/**
 * Resolves the stronger surprise gift earned by kissing a sheltering survivor.
 * Strictly stronger than normal room loot: grants +2 upgrade levels across two stats,
 * generous bonus coins, full heal + shield refill, materials, and extended combat/protection buffs.
 */
export function resolveSurvivorKissGift(
  survivor: HouseSurvivorProfile,
  upgrades: UpgradeLevels,
  round: number
): HouseLootOutcome {
  const next: UpgradeLevels = { ...upgrades };
  const clampedRound = Math.max(1, Math.floor(round));
  const upgradedParts: string[] = [];

  const keys: UpgradeKey[] = [survivor.giftCategory, survivor.secondaryCategory];
  for (const k of keys) {
    if (next[k] < MAX_TOTAL_UPGRADE_LEVEL) {
      next[k] += 1;
      upgradedParts.push(`${UPGRADE_LABELS_TR[k]} +1`);
    }
  }

  const bonusCoins = 75 + clampedRound * 15 + (2 - upgradedParts.length) * 35;
  const upgradeText =
    upgradedParts.length > 0 ? `${upgradedParts.join(' & ')} · ` : 'Tam Zirve Bonus · ';

  return {
    upgrades: next,
    bonusCoins,
    hpHeal: 200,
    shieldRestore: 160,
    materialsGain: 2,
    weaponBoostDuration: 20,
    speedBoostDuration: 20,
    protectionDuration: 24,
    summaryText: `${upgradeText}+${bonusCoins} Coin · Tam Can/Kalkan · 24sn Süper Koruma`,
    toastType: survivor.giftCategory,
  };
}
