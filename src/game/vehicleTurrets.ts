import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';

export type VehicleTurretModuleId = 'minigun' | 'flamer' | 'shock_coil';

export interface VehicleTurretSpec {
  id: VehicleTurretModuleId;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  unlockCostTl: number;
  range: number;
  fireInterval: number;
  baseDamage: number;
  accentHex: string;
}

export const VEHICLE_TURRET_MODULES: Record<VehicleTurretModuleId, VehicleTurretSpec> = {
  minigun: {
    id: 'minigun',
    nameTr: '360° Ağır Makineli Taret',
    nameEn: '360° Heavy Minigun Turret',
    descTr: 'Sürüş sırasında en yakın hedefe yüksek tempolu mermi yağdırır.',
    descEn: 'Auto-tracks nearby zombies with rapid kinetic fire while driving.',
    unlockCostTl: 0,
    range: 330,
    fireInterval: 0.22,
    baseDamage: 24,
    accentHex: '#FFC461',
  },
  flamer: {
    id: 'flamer',
    nameTr: 'Tavan Alev Topu Tareti',
    nameEn: 'Roof Incendiary Flamer',
    descTr: 'Aracın etrafına patlayıcı ateş topları fırlatır ve zombileri yakar.',
    descEn: 'Launches burning fireballs around the chassis that ignite crowds.',
    unlockCostTl: 45,
    range: 265,
    fireInterval: 0.55,
    baseDamage: 48,
    accentHex: '#FF7465',
  },
  shock_coil: {
    id: 'shock_coil',
    nameTr: 'Tesla Şok Bobini Tareti',
    nameEn: 'Tesla Shock Coil Turret',
    descTr: 'Çevredeki 3 zombiye birden zincir elektrik sıçratıp sersemletir.',
    descEn: 'Arcs high-voltage lightning across up to 3 nearby zombies with stun.',
    unlockCostTl: 65,
    range: 280,
    fireInterval: 0.72,
    baseDamage: 54,
    accentHex: '#7BE8FF',
  },
};

export interface VehicleTurretLoadout {
  equippedModule: VehicleTurretModuleId;
  unlockedModules: VehicleTurretModuleId[];
}

export interface VehicleNitroState {
  activeRemaining: number;
  cooldownRemaining: number;
  maxCooldown: number;
  ready: boolean;
}

export const VEHICLE_NITRO_DURATION_SEC = 3.5;
export const VEHICLE_NITRO_COOLDOWN_SEC = 9.0;
export const VEHICLE_NITRO_SPEED_MULT = 1.55;
export const VEHICLE_NITRO_RAM_MULT = 2.2;

const STORAGE_KEY = 'zomshot_vehicle_turret_v1';

export function createInitialVehicleTurretLoadout(): VehicleTurretLoadout {
  return {
    equippedModule: 'minigun',
    unlockedModules: ['minigun'],
  };
}

export function sanitizeVehicleTurretLoadout(raw: unknown): VehicleTurretLoadout {
  if (!raw || typeof raw !== 'object') return createInitialVehicleTurretLoadout();
  const r = raw as Partial<VehicleTurretLoadout>;
  const validIds: VehicleTurretModuleId[] = ['minigun', 'flamer', 'shock_coil'];
  const unlocked = Array.isArray(r.unlockedModules)
    ? Array.from(
        new Set<VehicleTurretModuleId>([
          'minigun',
          ...r.unlockedModules.filter((m): m is VehicleTurretModuleId => validIds.includes(m as VehicleTurretModuleId)),
        ])
      )
    : (['minigun'] as VehicleTurretModuleId[]);
  const equipped =
    typeof r.equippedModule === 'string' && unlocked.includes(r.equippedModule as VehicleTurretModuleId)
      ? (r.equippedModule as VehicleTurretModuleId)
      : 'minigun';
  return { equippedModule: equipped, unlockedModules: unlocked };
}

export function loadVehicleTurretLoadout(scope?: string): VehicleTurretLoadout {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY, scope);
    if (!raw) return createInitialVehicleTurretLoadout();
    return sanitizeVehicleTurretLoadout(JSON.parse(raw));
  } catch {
    return createInitialVehicleTurretLoadout();
  }
}

export function saveVehicleTurretLoadout(loadout: VehicleTurretLoadout, scope?: string): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(sanitizeVehicleTurretLoadout(loadout)), scope);
  } catch {
    // ignore storage errors
  }
}

export function unlockVehicleTurretModule(
  loadout: VehicleTurretLoadout,
  moduleId: VehicleTurretModuleId,
  availableTl: number
): { ok: boolean; tlCost: number; next: VehicleTurretLoadout } {
  if (loadout.unlockedModules.includes(moduleId)) {
    return {
      ok: true,
      tlCost: 0,
      next: { ...loadout, equippedModule: moduleId },
    };
  }
  const spec = VEHICLE_TURRET_MODULES[moduleId];
  if (availableTl < spec.unlockCostTl) {
    return { ok: false, tlCost: spec.unlockCostTl, next: loadout };
  }
  return {
    ok: true,
    tlCost: spec.unlockCostTl,
    next: {
      equippedModule: moduleId,
      unlockedModules: [...loadout.unlockedModules, moduleId],
    },
  };
}

export function createInitialVehicleNitroState(): VehicleNitroState {
  return {
    activeRemaining: 0,
    cooldownRemaining: 0,
    maxCooldown: VEHICLE_NITRO_COOLDOWN_SEC,
    ready: true,
  };
}

export function triggerVehicleNitro(state: VehicleNitroState): {
  triggered: boolean;
  next: VehicleNitroState;
} {
  if (state.cooldownRemaining > 0.01 || state.activeRemaining > 0.01) {
    return { triggered: false, next: state };
  }
  return {
    triggered: true,
    next: {
      activeRemaining: VEHICLE_NITRO_DURATION_SEC,
      cooldownRemaining: VEHICLE_NITRO_COOLDOWN_SEC,
      maxCooldown: VEHICLE_NITRO_COOLDOWN_SEC,
      ready: false,
    },
  };
}

export function tickVehicleNitro(state: VehicleNitroState, dt: number): VehicleNitroState {
  const safeDt = Math.max(0, dt);
  const nextActive = Math.max(0, state.activeRemaining - safeDt);
  const nextCd = Math.max(0, state.cooldownRemaining - safeDt);
  return {
    ...state,
    activeRemaining: nextActive,
    cooldownRemaining: nextCd,
    ready: nextCd <= 0.01 && nextActive <= 0.01,
  };
}
