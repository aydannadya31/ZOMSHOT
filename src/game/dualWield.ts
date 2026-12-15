import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';
import type { WeaponId } from './arsenal';

export const DUAL_WIELD_COMPATIBLE_WEAPONS: readonly WeaponId[] = [
  'pipe_pistol',
  'flare_sawnoff',
  'rust_revolver',
  'scrap_smg',
];

export interface DualWieldLoadout {
  primaryWeaponId: WeaponId;
  secondaryWeaponId: WeaponId | null;
  dualWieldActive: boolean;
}

const STORAGE_KEY = 'zomshot_dual_wield_v1';

export function isDualWieldCompatible(weaponId: WeaponId | null | undefined): boolean {
  if (!weaponId) return false;
  return DUAL_WIELD_COMPATIBLE_WEAPONS.includes(weaponId);
}

export function canActivateDualWield(
  primary: WeaponId,
  secondary: WeaponId | null,
  singleWeaponLocked = false
): boolean {
  if (singleWeaponLocked) return false;
  if (!secondary || secondary === primary) return false;
  return isDualWieldCompatible(primary) && isDualWieldCompatible(secondary);
}

export function createInitialDualWieldLoadout(
  primary: WeaponId = 'pipe_pistol'
): DualWieldLoadout {
  return {
    primaryWeaponId: primary,
    secondaryWeaponId: null,
    dualWieldActive: false,
  };
}

export function sanitizeDualWieldLoadout(raw: unknown, fallbackPrimary: WeaponId = 'pipe_pistol'): DualWieldLoadout {
  if (!raw || typeof raw !== 'object') {
    return createInitialDualWieldLoadout(fallbackPrimary);
  }
  const r = raw as Partial<DualWieldLoadout>;
  const primary = typeof r.primaryWeaponId === 'string' ? (r.primaryWeaponId as WeaponId) : fallbackPrimary;
  const secondary =
    typeof r.secondaryWeaponId === 'string' && r.secondaryWeaponId !== primary
      ? (r.secondaryWeaponId as WeaponId)
      : null;
  const dualActive = Boolean(r.dualWieldActive) && canActivateDualWield(primary, secondary, false);
  return {
    primaryWeaponId: primary,
    secondaryWeaponId: secondary,
    dualWieldActive: dualActive,
  };
}

export function loadDualWieldLoadout(fallbackPrimary: WeaponId = 'pipe_pistol', scope?: string): DualWieldLoadout {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY, scope);
    if (!raw) return createInitialDualWieldLoadout(fallbackPrimary);
    return sanitizeDualWieldLoadout(JSON.parse(raw), fallbackPrimary);
  } catch {
    return createInitialDualWieldLoadout(fallbackPrimary);
  }
}

export function saveDualWieldLoadout(loadout: DualWieldLoadout, scope?: string): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(loadout), scope);
  } catch {
    // ignore storage errors
  }
}

export function assignSecondaryWeapon(
  loadout: DualWieldLoadout,
  weaponId: WeaponId | null
): DualWieldLoadout {
  const nextSecondary = weaponId && weaponId !== loadout.primaryWeaponId ? weaponId : null;
  return {
    ...loadout,
    secondaryWeaponId: nextSecondary,
    dualWieldActive: loadout.dualWieldActive && canActivateDualWield(loadout.primaryWeaponId, nextSecondary),
  };
}

export function swapPrimaryAndSecondary(
  loadout: DualWieldLoadout,
  singleWeaponLocked = false
): { swapped: boolean; next: DualWieldLoadout } {
  if (singleWeaponLocked || !loadout.secondaryWeaponId) {
    return { swapped: false, next: loadout };
  }
  return {
    swapped: true,
    next: {
      primaryWeaponId: loadout.secondaryWeaponId,
      secondaryWeaponId: loadout.primaryWeaponId,
      dualWieldActive: loadout.dualWieldActive,
    },
  };
}

export function toggleDualWieldMode(
  loadout: DualWieldLoadout,
  singleWeaponLocked = false
): { active: boolean; next: DualWieldLoadout } {
  if (loadout.dualWieldActive) {
    return {
      active: false,
      next: { ...loadout, dualWieldActive: false },
    };
  }
  if (!canActivateDualWield(loadout.primaryWeaponId, loadout.secondaryWeaponId, singleWeaponLocked)) {
    return { active: false, next: loadout };
  }
  return {
    active: true,
    next: { ...loadout, dualWieldActive: true },
  };
}

export function computeDualWieldMultipliers(active: boolean): {
  damageMultPerHand: number;
  fireIntervalMult: number;
  spreadAddRad: number;
  dualBarrels: boolean;
} {
  if (!active) {
    return {
      damageMultPerHand: 1,
      fireIntervalMult: 1,
      spreadAddRad: 0,
      dualBarrels: false,
    };
  }
  // Dual wield fires both hands simultaneously: 78% damage per hand = 156% combined output, slightly wider spread
  return {
    damageMultPerHand: 0.78,
    fireIntervalMult: 0.92,
    spreadAddRad: 0.06,
    dualBarrels: true,
  };
}
