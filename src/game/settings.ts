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

export interface GameSettings {
  vibrationEnabled: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  bloodFilterEnabled: boolean;
  hordeFrequency: HordeFrequency;
  language: GameLanguage;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  vibrationEnabled: true,
  musicEnabled: true,
  sfxEnabled: true,
  bloodFilterEnabled: true,
  hordeFrequency: 'medium',
  language: 'tr',
};

const SETTINGS_STORAGE_KEY = 'zomshot_settings_v1';

export function isValidGameLanguage(value: unknown): value is GameLanguage {
  return value === 'tr' || value === 'en' || value === 'de' || value === 'fr' || value === 'es';
}

export function isValidHordeFrequency(value: unknown): value is HordeFrequency {
  return value === 'low' || value === 'medium' || value === 'high';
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
    hordeFrequency: isValidHordeFrequency(raw.hordeFrequency)
      ? raw.hordeFrequency
      : DEFAULT_GAME_SETTINGS.hordeFrequency,
    language: isValidGameLanguage(raw.language) ? raw.language : DEFAULT_GAME_SETTINGS.language,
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
