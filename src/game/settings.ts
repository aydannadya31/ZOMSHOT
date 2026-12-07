export type GameLanguage = 'tr' | 'en' | 'de' | 'fr' | 'es';

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  code: GameLanguage;
  nativeName: string;
  shortCode: string;
}> = [
  { code: 'tr', nativeName: 'Türkçe', shortCode: 'TR' },
  { code: 'en', nativeName: 'English', shortCode: 'EN' },
  { code: 'de', nativeName: 'Deutsch', shortCode: 'DE' },
  { code: 'fr', nativeName: 'Français', shortCode: 'FR' },
  { code: 'es', nativeName: 'Español', shortCode: 'ES' },
];

export type HordeFrequency = 'low' | 'medium' | 'high';

export const HORDE_FREQUENCIES: ReadonlyArray<HordeFrequency> = ['low', 'medium', 'high'];

export type ZombieSpawnRate = 'low' | 'normal' | 'high' | 'extreme';

export const ZOMBIE_SPAWN_RATES: ReadonlyArray<ZombieSpawnRate> = [
  'low',
  'normal',
  'high',
  'extreme',
];

export interface ZombieSpawnRatePreset {
  spawnRateMult: number; // >1 spawns zombies faster, <1 spawns slower
  maxActiveMult: number; // scales active zombie population cap
  burstMult: number; // scales horde initial burst & batch sizes
}

export const ZOMBIE_SPAWN_RATE_PRESETS: Record<ZombieSpawnRate, ZombieSpawnRatePreset> = {
  low: {
    spawnRateMult: 0.65,
    maxActiveMult: 0.72,
    burstMult: 0.75,
  },
  normal: {
    spawnRateMult: 1.0,
    maxActiveMult: 1.0,
    burstMult: 1.0,
  },
  high: {
    spawnRateMult: 1.45,
    maxActiveMult: 1.35,
    burstMult: 1.3,
  },
  extreme: {
    spawnRateMult: 1.95,
    maxActiveMult: 1.7,
    burstMult: 1.6,
  },
};

export interface GameSettings {
  vibrationEnabled: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  bloodFilterEnabled: boolean;
  lowEffectsMode: boolean;
  hordeFrequency: HordeFrequency;
  zombieSpawnRate: ZombieSpawnRate;
  language: GameLanguage;
  leaderboardOptIn: boolean;
  leaderboardNickname: string;
  leaderboardShowGooglePhoto: boolean;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  vibrationEnabled: true,
  musicEnabled: true,
  sfxEnabled: true,
  bloodFilterEnabled: true,
  lowEffectsMode: false,
  hordeFrequency: 'medium',
  zombieSpawnRate: 'normal',
  language: 'tr',
  leaderboardOptIn: false,
  leaderboardNickname: '',
  leaderboardShowGooglePhoto: false,
};

const SETTINGS_STORAGE_KEY = 'zomshot_settings_v1';

export function sanitizeLeaderboardNickname(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 24 ? cleaned.slice(0, 24).trim() : cleaned;
}

export function isValidGameLanguage(value: unknown): value is GameLanguage {
  return value === 'tr' || value === 'en' || value === 'de' || value === 'fr' || value === 'es';
}

export function isValidHordeFrequency(value: unknown): value is HordeFrequency {
  return value === 'low' || value === 'medium' || value === 'high';
}

export function isValidZombieSpawnRate(value: unknown): value is ZombieSpawnRate {
  return value === 'low' || value === 'normal' || value === 'high' || value === 'extreme';
}

export function getZombieSpawnRatePreset(rate: ZombieSpawnRate): ZombieSpawnRatePreset {
  return ZOMBIE_SPAWN_RATE_PRESETS[rate] ?? ZOMBIE_SPAWN_RATE_PRESETS.normal;
}

export function sanitizeGameSettings(raw: Partial<GameSettings> | null | undefined): GameSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_GAME_SETTINGS };
  }
  return {
    vibrationEnabled:
      typeof raw.vibrationEnabled === 'boolean'
        ? raw.vibrationEnabled
        : DEFAULT_GAME_SETTINGS.vibrationEnabled,
    musicEnabled:
      typeof raw.musicEnabled === 'boolean' ? raw.musicEnabled : DEFAULT_GAME_SETTINGS.musicEnabled,
    sfxEnabled:
      typeof raw.sfxEnabled === 'boolean' ? raw.sfxEnabled : DEFAULT_GAME_SETTINGS.sfxEnabled,
    bloodFilterEnabled:
      typeof raw.bloodFilterEnabled === 'boolean'
        ? raw.bloodFilterEnabled
        : DEFAULT_GAME_SETTINGS.bloodFilterEnabled,
    lowEffectsMode:
      typeof raw.lowEffectsMode === 'boolean'
        ? raw.lowEffectsMode
        : DEFAULT_GAME_SETTINGS.lowEffectsMode,
    hordeFrequency: isValidHordeFrequency(raw.hordeFrequency)
      ? raw.hordeFrequency
      : DEFAULT_GAME_SETTINGS.hordeFrequency,
    zombieSpawnRate: isValidZombieSpawnRate(raw.zombieSpawnRate)
      ? raw.zombieSpawnRate
      : DEFAULT_GAME_SETTINGS.zombieSpawnRate,
    language: isValidGameLanguage(raw.language) ? raw.language : DEFAULT_GAME_SETTINGS.language,
    leaderboardOptIn:
      typeof raw.leaderboardOptIn === 'boolean'
        ? raw.leaderboardOptIn
        : DEFAULT_GAME_SETTINGS.leaderboardOptIn,
    leaderboardNickname: sanitizeLeaderboardNickname(raw.leaderboardNickname),
    leaderboardShowGooglePhoto:
      typeof raw.leaderboardShowGooglePhoto === 'boolean'
        ? raw.leaderboardShowGooglePhoto
        : DEFAULT_GAME_SETTINGS.leaderboardShowGooglePhoto,
  };
}

export function loadGameSettings(): GameSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_GAME_SETTINGS };
    }
    const stored = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!stored) return { ...DEFAULT_GAME_SETTINGS };
    const parsed = JSON.parse(stored) as Partial<GameSettings>;
    return sanitizeGameSettings(parsed);
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitizeGameSettings(settings)));
  } catch {
    // ignore storage restrictions
  }
}

export function triggerHaptic(pattern: number | number[], enabled: boolean): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const ua = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation;
      if (ua && ua.hasBeenActive === false) return;
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported browsers
  }
}
