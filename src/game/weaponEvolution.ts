import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';
import type { WeaponId } from './arsenal';

export interface WeaponEvolutionSpec {
  weaponId: WeaponId;
  evolvedNameTr: string;
  evolvedNameEn: string;
  perkDescTr: string;
  perkDescEn: string;
  requiredWeaponLevel: number;
  coreCost: number;
  coinCost: number;
  damageMult: number;
  fireIntervalMult: number;
  extraPellets: number;
  extraPierce: number;
  splashBonus: number;
  projectileColor: string;
}

export const WEAPON_EVOLUTIONS: Record<WeaponId, WeaponEvolutionSpec> = {
  pipe_pistol: {
    weaponId: 'pipe_pistol',
    evolvedNameTr: 'Plazma Yıldırım Tabancası',
    evolvedNameEn: 'Plasma Bolt Sidearm',
    perkDescTr: '+%40 hasar, +1 delme ve yüksek hızlı plazma atışı.',
    perkDescEn: '+40% damage, +1 pierce, and high-velocity plasma bolts.',
    requiredWeaponLevel: 3,
    coreCost: 1,
    coinCost: 220,
    damageMult: 1.4,
    fireIntervalMult: 0.88,
    extraPellets: 0,
    extraPierce: 1,
    splashBonus: 0,
    projectileColor: '#66D9C3',
  },
  flare_sawnoff: {
    weaponId: 'flare_sawnoff',
    evolvedNameTr: 'Süpernova İşaret Topu',
    evolvedNameEn: 'Supernova Flare Cannon',
    perkDescTr: '+%42 hasar, +2 saçma ve geniş yakıcı şok patlaması.',
    perkDescEn: '+42% damage, +2 pellets, and wide incendiary shockwave.',
    requiredWeaponLevel: 3,
    coreCost: 1,
    coinCost: 260,
    damageMult: 1.42,
    fireIntervalMult: 0.86,
    extraPellets: 2,
    extraPierce: 1,
    splashBonus: 34,
    projectileColor: '#FF8C42',
  },
  rust_revolver: {
    weaponId: 'rust_revolver',
    evolvedNameTr: 'Altın Yargıç Altıpatlar',
    evolvedNameEn: 'Gilded Judge Magnum',
    perkDescTr: '+%45 hasar, +2 delme ve yüksek kritik vuruş çekirdeği.',
    perkDescEn: '+45% damage, +2 pierce, and high-impact magnum rounds.',
    requiredWeaponLevel: 3,
    coreCost: 2,
    coinCost: 280,
    damageMult: 1.45,
    fireIntervalMult: 0.86,
    extraPellets: 0,
    extraPierce: 2,
    splashBonus: 0,
    projectileColor: '#FFE082',
  },
  trench_shotgun: {
    weaponId: 'trench_shotgun',
    evolvedNameTr: 'Gök Gürültüsü Saçması',
    evolvedNameEn: 'Thunderclap Scattergun',
    perkDescTr: '+2 ekstra saçma, +%32 hasar ve şok dalgalı yaylım.',
    perkDescEn: '+2 extra pellets, +32% damage, and thunder shockwave spread.',
    requiredWeaponLevel: 3,
    coreCost: 2,
    coinCost: 300,
    damageMult: 1.32,
    fireIntervalMult: 0.9,
    extraPellets: 2,
    extraPierce: 1,
    splashBonus: 24,
    projectileColor: '#FFC461',
  },
  scrap_smg: {
    weaponId: 'scrap_smg',
    evolvedNameTr: 'Fırtına Lazer SMG',
    evolvedNameEn: 'Tempest Pulse SMG',
    perkDescTr: '+%25 atış hızı, +%28 hasar ve delici seri ateş.',
    perkDescEn: '+25% fire rate, +28% damage, and piercing rapid streams.',
    requiredWeaponLevel: 3,
    coreCost: 2,
    coinCost: 320,
    damageMult: 1.28,
    fireIntervalMult: 0.78,
    extraPellets: 0,
    extraPierce: 1,
    splashBonus: 0,
    projectileColor: '#7BE8FF',
  },
  lever_carbine: {
    weaponId: 'lever_carbine',
    evolvedNameTr: 'Kıyamet Nabız Karabinası',
    evolvedNameEn: 'Apex Pulse Carbine',
    perkDescTr: '+%36 hasar, +1 ekstra namlu mermisi ve zırh delici çekirdek.',
    perkDescEn: '+36% damage, +1 twin round per shot, and piercing core.',
    requiredWeaponLevel: 3,
    coreCost: 2,
    coinCost: 360,
    damageMult: 1.36,
    fireIntervalMult: 0.86,
    extraPellets: 1,
    extraPierce: 1,
    splashBonus: 0,
    projectileColor: '#FFC461',
  },
  heavy_shotgun: {
    weaponId: 'heavy_shotgun',
    evolvedNameTr: 'Cehennem Kuşatma Pompalısı',
    evolvedNameEn: 'Hellfire Siege Breacher',
    perkDescTr: '+%38 hasar, +2 saçma ve ağır şarapnel patlaması.',
    perkDescEn: '+38% damage, +2 pellets, and heavy shrapnel blast.',
    requiredWeaponLevel: 3,
    coreCost: 3,
    coinCost: 420,
    damageMult: 1.38,
    fireIntervalMult: 0.85,
    extraPellets: 2,
    extraPierce: 1,
    splashBonus: 38,
    projectileColor: '#FF7465',
  },
  scope_sniper: {
    weaponId: 'scope_sniper',
    evolvedNameTr: 'Güneş Işını Keskin Nişancı',
    evolvedNameEn: 'Solaris Antimateriel Rifle',
    perkDescTr: '+%45 hasar, +3 delme ve isabet noktasında enerji patlaması.',
    perkDescEn: '+45% damage, +3 pierce, and localized energy detonation.',
    requiredWeaponLevel: 3,
    coreCost: 3,
    coinCost: 440,
    damageMult: 1.45,
    fireIntervalMult: 0.88,
    extraPellets: 0,
    extraPierce: 3,
    splashBonus: 42,
    projectileColor: '#FFE082',
  },
  wasteland_ak: {
    weaponId: 'wasteland_ak',
    evolvedNameTr: 'Çorak Bölge Hiper Tüfeği',
    evolvedNameEn: 'Wasteland Hyper-Assault',
    perkDescTr: '+%38 hasar, +1 ikiz atış ve durdurulamaz otomatik tempo.',
    perkDescEn: '+38% damage, +1 twin round, and relentless full-auto tempo.',
    requiredWeaponLevel: 3,
    coreCost: 3,
    coinCost: 480,
    damageMult: 1.38,
    fireIntervalMult: 0.82,
    extraPellets: 1,
    extraPierce: 2,
    splashBonus: 0,
    projectileColor: '#66D9C3',
  },
  rotary_launcher: {
    weaponId: 'rotary_launcher',
    evolvedNameTr: 'Hipernova Kıyamet Fırlatıcı',
    evolvedNameEn: 'Hypernova Cluster Launcher',
    perkDescTr: '+%50 hasar, +65px patlama yarıçapı ve çift küme roketi.',
    perkDescEn: '+50% damage, +65px blast radius, and dual cluster rockets.',
    requiredWeaponLevel: 3,
    coreCost: 4,
    coinCost: 580,
    damageMult: 1.5,
    fireIntervalMult: 0.84,
    extraPellets: 1,
    extraPierce: 0,
    splashBonus: 65,
    projectileColor: '#D966FF',
  },
};

export interface WeaponEvolutionState {
  bossCores: number;
  evolvedWeapons: WeaponId[];
}

const STORAGE_KEY = 'zomshot_weapon_evolution_v1';

export function createInitialWeaponEvolutionState(): WeaponEvolutionState {
  return {
    bossCores: 0,
    evolvedWeapons: [],
  };
}

export function sanitizeWeaponEvolutionState(
  raw: Partial<WeaponEvolutionState> | null | undefined
): WeaponEvolutionState {
  if (!raw || typeof raw !== 'object') return createInitialWeaponEvolutionState();
  const validIds = new Set(Object.keys(WEAPON_EVOLUTIONS));
  return {
    bossCores:
      typeof raw.bossCores === 'number' && Number.isFinite(raw.bossCores)
        ? Math.max(0, Math.min(9999, Math.floor(raw.bossCores)))
        : 0,
    evolvedWeapons: Array.isArray(raw.evolvedWeapons)
      ? Array.from(
          new Set(
            raw.evolvedWeapons.filter((id): id is WeaponId => typeof id === 'string' && validIds.has(id))
          )
        )
      : [],
  };
}

export function loadWeaponEvolutionState(scope?: string): WeaponEvolutionState {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY, scope);
    if (!raw) return createInitialWeaponEvolutionState();
    return sanitizeWeaponEvolutionState(JSON.parse(raw) as Partial<WeaponEvolutionState>);
  } catch {
    return createInitialWeaponEvolutionState();
  }
}

export function saveWeaponEvolutionState(state: WeaponEvolutionState, scope?: string): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(sanitizeWeaponEvolutionState(state)), scope);
  } catch {
    // ignore storage errors
  }
}

export function addBossCores(state: WeaponEvolutionState, amount: number): WeaponEvolutionState {
  const safe = Math.max(0, Math.floor(amount));
  if (safe <= 0) return state;
  return {
    ...state,
    bossCores: Math.min(9999, state.bossCores + safe),
  };
}

export function isWeaponEvolved(state: WeaponEvolutionState, weaponId: WeaponId): boolean {
  return state.evolvedWeapons.includes(weaponId);
}

export function evolveWeapon(
  state: WeaponEvolutionState,
  weaponId: WeaponId,
  weaponLevel: number,
  availableCoins: number
): { ok: boolean; reason?: 'already_evolved' | 'level_low' | 'no_cores' | 'no_coins'; coinCost: number; next: WeaponEvolutionState } {
  const spec = WEAPON_EVOLUTIONS[weaponId];
  if (!spec) return { ok: false, coinCost: 0, next: state };
  if (state.evolvedWeapons.includes(weaponId)) {
    return { ok: false, reason: 'already_evolved', coinCost: 0, next: state };
  }
  if (weaponLevel < spec.requiredWeaponLevel) {
    return { ok: false, reason: 'level_low', coinCost: spec.coinCost, next: state };
  }
  if (state.bossCores < spec.coreCost) {
    return { ok: false, reason: 'no_cores', coinCost: spec.coinCost, next: state };
  }
  if (availableCoins < spec.coinCost) {
    return { ok: false, reason: 'no_coins', coinCost: spec.coinCost, next: state };
  }
  return {
    ok: true,
    coinCost: spec.coinCost,
    next: {
      bossCores: state.bossCores - spec.coreCost,
      evolvedWeapons: [...state.evolvedWeapons, weaponId],
    },
  };
}
