import type { GameMapId } from './maps';

export type WeatherKind = 'clear' | 'rain' | 'fog' | 'sandstorm' | 'blackout';

export interface WeatherRuntimeState {
  kind: WeatherKind;
  intensity: number; // 0..1 smooth blend
  timeRemaining: number;
  totalDuration: number;
  scoreBonusMult: number; // 1.25 during blackout darkness wave
  labelTr: string;
  labelEn: string;
  accentHex: string;
}

const WEATHER_LABELS: Record<
  WeatherKind,
  { tr: string; en: string; accent: string; scoreMult: number }
> = {
  clear: { tr: 'Açık Gece', en: 'Clear Night', accent: '#B6B0A4', scoreMult: 1.0 },
  rain: { tr: 'Sağanak Yağmur', en: 'Heavy Rain', accent: '#7EC8F2', scoreMult: 1.08 },
  fog: { tr: 'Yoğun Sis', en: 'Dense Fog', accent: '#A8C5C0', scoreMult: 1.1 },
  sandstorm: { tr: 'Kum Fırtınası', en: 'Sandstorm', accent: '#FFC461', scoreMult: 1.12 },
  blackout: { tr: 'Elektrik Kesintisi · Fener', en: 'Blackout · Flashlight', accent: '#FFC461', scoreMult: 1.25 },
};

export function getAllowedWeathersForMap(mapId: GameMapId): WeatherKind[] {
  if (mapId === 'crimson_desert' || mapId === 'sunken_temple') {
    return ['clear', 'sandstorm', 'blackout', 'fog'];
  }
  if (mapId === 'frozen_outpost' || mapId === 'cursed_swamp' || mapId === 'crystal_cavern') {
    return ['clear', 'fog', 'blackout', 'rain'];
  }
  return ['clear', 'rain', 'fog', 'blackout'];
}

export function createInitialWeatherState(forcedBlackout = false): WeatherRuntimeState {
  const kind: WeatherKind = forcedBlackout ? 'blackout' : 'clear';
  const meta = WEATHER_LABELS[kind];
  return {
    kind,
    intensity: forcedBlackout ? 1 : 0,
    timeRemaining: forcedBlackout ? 999 : 26,
    totalDuration: forcedBlackout ? 999 : 26,
    scoreBonusMult: meta.scoreMult,
    labelTr: meta.tr,
    labelEn: meta.en,
    accentHex: meta.accent,
  };
}

export function stepWeatherState(
  state: WeatherRuntimeState,
  dt: number,
  mapId: GameMapId,
  round: number,
  forcedBlackout = false
): { next: WeatherRuntimeState; changed: boolean } {
  const safeDt = Math.max(0, dt);

  if (forcedBlackout) {
    const meta = WEATHER_LABELS.blackout;
    return {
      next: {
        kind: 'blackout',
        intensity: Math.min(1, state.intensity + safeDt * 1.4),
        timeRemaining: 999,
        totalDuration: 999,
        scoreBonusMult: meta.scoreMult,
        labelTr: meta.tr,
        labelEn: meta.en,
        accentHex: meta.accent,
      },
      changed: state.kind !== 'blackout',
    };
  }

  const nextRem = state.timeRemaining - safeDt;
  const targetIntensity = state.kind === 'clear' ? 0 : 1;
  const blendStep = safeDt * 0.65;
  const nextIntensity =
    state.intensity < targetIntensity
      ? Math.min(targetIntensity, state.intensity + blendStep)
      : Math.max(targetIntensity, state.intensity - blendStep);

  if (nextRem > 0) {
    return {
      next: {
        ...state,
        intensity: nextIntensity,
        timeRemaining: nextRem,
      },
      changed: false,
    };
  }

  // Rotate to next weather state
  const allowed = getAllowedWeathersForMap(mapId);
  const currentIdx = allowed.indexOf(state.kind);
  // Alternate between atmospheric weather and clear spells so gameplay stays crisp
  const nextKind: WeatherKind =
    state.kind !== 'clear'
      ? 'clear'
      : allowed[(Math.max(1, currentIdx + round) % (allowed.length - 1)) + 1] ?? 'rain';
  const duration = nextKind === 'clear' ? 24 : nextKind === 'blackout' ? 20 : 22;
  const meta = WEATHER_LABELS[nextKind];

  return {
    changed: nextKind !== state.kind,
    next: {
      kind: nextKind,
      intensity: nextKind === 'clear' ? nextIntensity : Math.max(0.15, nextIntensity),
      timeRemaining: duration,
      totalDuration: duration,
      scoreBonusMult: meta.scoreMult,
      labelTr: meta.tr,
      labelEn: meta.en,
      accentHex: meta.accent,
    },
  };
}
