import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';

export type WeaponElementId = 'standard' | 'fire' | 'ice' | 'electric';
export type WeaponAttachmentId = 'none' | 'laser_sight' | 'extended_mag' | 'heavy_barrel';

export interface WeaponElementSpec {
  id: WeaponElementId;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  unlockCostCoins: number;
  bulletTint: string;
  burnDps: number;
  slowFrac: number;
  chainChance: number;
  damageMult: number;
}

export interface WeaponAttachmentSpec {
  id: WeaponAttachmentId;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  unlockCostCoins: number;
  damageMult: number;
  fireIntervalMult: number;
  extraPierce: number;
  critChanceBonus: number;
  showLaserSight: boolean;
}

export const WEAPON_ELEMENTS: readonly WeaponElementSpec[] = [
  {
    id: 'standard',
    nameTr: 'Standart Cephane',
    nameEn: 'Standard Ammo',
    descTr: 'Dengeli klasik mermi çekirdeği.',
    descEn: 'Balanced classic ballistic rounds.',
    unlockCostCoins: 0,
    bulletTint: '#FFC461',
    burnDps: 0,
    slowFrac: 0,
    chainChance: 0,
    damageMult: 1.0,
  },
  {
    id: 'fire',
    nameTr: 'Yakıcı Fişek (Ateş)',
    nameEn: 'Incendiary (Fire)',
    descTr: 'Zombileri 3 sn yakar (+24/sn ateş hasarı) ve +%10 taban hasar.',
    descEn: 'Ignites zombies for 3s (+24 burn DPS) and +10% base damage.',
    unlockCostCoins: 180,
    bulletTint: '#FF7465',
    burnDps: 24,
    slowFrac: 0,
    chainChance: 0,
    damageMult: 1.1,
  },
  {
    id: 'ice',
    nameTr: 'Kriyo Mermi (Buz)',
    nameEn: 'Cryo Rounds (Ice)',
    descTr: 'İsabet alan zombileri 2.8 sn boyunca %35 yavaşlatır.',
    descEn: 'Chills hit zombies, slowing movement by 35% for 2.8s.',
    unlockCostCoins: 180,
    bulletTint: '#7BE8FF',
    burnDps: 0,
    slowFrac: 0.35,
    chainChance: 0,
    damageMult: 1.04,
  },
  {
    id: 'electric',
    nameTr: 'Voltaj Mermi (Elektrik)',
    nameEn: 'Arc Rounds (Electric)',
    descTr: '%28 ihtimalle yakındaki 2 zombiye zincirleme şok sıçratır.',
    descEn: '28% chance to arc chain shock damage to 2 nearby zombies.',
    unlockCostCoins: 240,
    bulletTint: '#66D9C3',
    burnDps: 0,
    slowFrac: 0.1,
    chainChance: 0.28,
    damageMult: 1.06,
  },
];

export const WEAPON_ATTACHMENTS: readonly WeaponAttachmentSpec[] = [
  {
    id: 'none',
    nameTr: 'Eklenti Yok',
    nameEn: 'No Attachment',
    descTr: 'Standart namlu ve şarjör.',
    descEn: 'Standard factory barrel and magazine.',
    unlockCostCoins: 0,
    damageMult: 1.0,
    fireIntervalMult: 1.0,
    extraPierce: 0,
    critChanceBonus: 0,
    showLaserSight: false,
  },
  {
    id: 'laser_sight',
    nameTr: 'Taktik Lazer Nişangâh',
    nameEn: 'Tactical Laser Sight',
    descTr: 'Görünür nişan lazeri ve +%20 kritik vuruş şansı (1.8× hasar).',
    descEn: 'Visible aim laser beam and +20% critical strike chance (1.8× DMG).',
    unlockCostCoins: 160,
    damageMult: 1.05,
    fireIntervalMult: 0.96,
    extraPierce: 0,
    critChanceBonus: 0.2,
    showLaserSight: true,
  },
  {
    id: 'extended_mag',
    nameTr: 'Genişletilmiş Şarjör',
    nameEn: 'Extended Rapid Mag',
    descTr: 'Atış hızını +%20 artırır ve geri tepmeyi azaltır.',
    descEn: 'Boosts fire rate by +20% for relentless bullet streams.',
    unlockCostCoins: 200,
    damageMult: 1.02,
    fireIntervalMult: 0.83,
    extraPierce: 0,
    critChanceBonus: 0.05,
    showLaserSight: false,
  },
  {
    id: 'heavy_barrel',
    nameTr: 'Ağır Zırh Delici Namlu',
    nameEn: 'Heavy Piercing Barrel',
    descTr: '+%22 mermi hasarı ve +1 ekstra delme sağlar.',
    descEn: 'Adds +22% bullet damage and +1 extra pierce.',
    unlockCostCoins: 250,
    damageMult: 1.22,
    fireIntervalMult: 1.0,
    extraPierce: 1,
    critChanceBonus: 0.08,
    showLaserSight: false,
  },
];

export interface WeaponModLoadout {
  equippedElement: WeaponElementId;
  unlockedElements: WeaponElementId[];
  equippedAttachment: WeaponAttachmentId;
  unlockedAttachments: WeaponAttachmentId[];
}

const STORAGE_KEY = 'zomshot_weapon_mods_v1';

export function createInitialWeaponModLoadout(): WeaponModLoadout {
  return {
    equippedElement: 'standard',
    unlockedElements: ['standard'],
    equippedAttachment: 'none',
    unlockedAttachments: ['none'],
  };
}

export function sanitizeWeaponModLoadout(raw: Partial<WeaponModLoadout> | null | undefined): WeaponModLoadout {
  const base = createInitialWeaponModLoadout();
  if (!raw || typeof raw !== 'object') return base;

  const validElIds = new Set(WEAPON_ELEMENTS.map((e) => e.id));
  const validAttIds = new Set(WEAPON_ATTACHMENTS.map((a) => a.id));

  const unlockedElements = Array.from(
    new Set<WeaponElementId>([
      'standard',
      ...(Array.isArray(raw.unlockedElements)
        ? raw.unlockedElements.filter((id): id is WeaponElementId => validElIds.has(id))
        : []),
    ])
  );
  const unlockedAttachments = Array.from(
    new Set<WeaponAttachmentId>([
      'none',
      ...(Array.isArray(raw.unlockedAttachments)
        ? raw.unlockedAttachments.filter((id): id is WeaponAttachmentId => validAttIds.has(id))
        : []),
    ])
  );

  const equippedElement =
    raw.equippedElement && unlockedElements.includes(raw.equippedElement)
      ? raw.equippedElement
      : 'standard';
  const equippedAttachment =
    raw.equippedAttachment && unlockedAttachments.includes(raw.equippedAttachment)
      ? raw.equippedAttachment
      : 'none';

  return {
    equippedElement,
    unlockedElements,
    equippedAttachment,
    unlockedAttachments,
  };
}

export function loadWeaponModLoadout(): WeaponModLoadout {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY);
    if (!raw) return createInitialWeaponModLoadout();
    return sanitizeWeaponModLoadout(JSON.parse(raw) as Partial<WeaponModLoadout>);
  } catch {
    return createInitialWeaponModLoadout();
  }
}

export function saveWeaponModLoadout(loadout: WeaponModLoadout): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(sanitizeWeaponModLoadout(loadout)));
  } catch {
    // ignore storage errors
  }
}

export function getWeaponElementSpec(id: WeaponElementId): WeaponElementSpec {
  return WEAPON_ELEMENTS.find((e) => e.id === id) ?? WEAPON_ELEMENTS[0];
}

export function getWeaponAttachmentSpec(id: WeaponAttachmentId): WeaponAttachmentSpec {
  return WEAPON_ATTACHMENTS.find((a) => a.id === id) ?? WEAPON_ATTACHMENTS[0];
}

export function purchaseOrEquipWeaponElement(
  loadout: WeaponModLoadout,
  elementId: WeaponElementId,
  coins: number
): { ok: boolean; coins: number; loadout: WeaponModLoadout; purchased: boolean } {
  const spec = getWeaponElementSpec(elementId);
  if (loadout.unlockedElements.includes(elementId)) {
    return {
      ok: true,
      coins,
      loadout: { ...loadout, equippedElement: elementId },
      purchased: false,
    };
  }
  if (coins < spec.unlockCostCoins) {
    return { ok: false, coins, loadout, purchased: false };
  }
  return {
    ok: true,
    coins: coins - spec.unlockCostCoins,
    loadout: {
      ...loadout,
      equippedElement: elementId,
      unlockedElements: [...loadout.unlockedElements, elementId],
    },
    purchased: true,
  };
}

export function purchaseOrEquipWeaponAttachment(
  loadout: WeaponModLoadout,
  attachmentId: WeaponAttachmentId,
  coins: number
): { ok: boolean; coins: number; loadout: WeaponModLoadout; purchased: boolean } {
  const spec = getWeaponAttachmentSpec(attachmentId);
  if (loadout.unlockedAttachments.includes(attachmentId)) {
    return {
      ok: true,
      coins,
      loadout: { ...loadout, equippedAttachment: attachmentId },
      purchased: false,
    };
  }
  if (coins < spec.unlockCostCoins) {
    return { ok: false, coins, loadout, purchased: false };
  }
  return {
    ok: true,
    coins: coins - spec.unlockCostCoins,
    loadout: {
      ...loadout,
      equippedAttachment: attachmentId,
      unlockedAttachments: [...loadout.unlockedAttachments, attachmentId],
    },
    purchased: true,
  };
}
