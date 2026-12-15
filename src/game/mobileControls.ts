export type MobileHandedness = 'right' | 'left';
export type AutoAimAssistLevel = 'off' | 'normal' | 'strong';
export type HapticIntensityLevel = 'off' | 'light' | 'strong';

export interface MobileControlLayout {
  handedness: MobileHandedness;
  joystickScale: number; // 0.75 .. 1.35
  fireButtonScale: number; // 0.75 .. 1.35
  actionButtonScale: number; // 0.8 .. 1.25
  joystickOffsetX: number; // -40 .. 80 px
  joystickOffsetY: number; // -80 .. 40 px
  fireOffsetX: number; // -80 .. 40 px
  fireOffsetY: number; // -80 .. 40 px
  autoAimAssist: AutoAimAssistLevel;
  hapticIntensity: HapticIntensityLevel;
}

export const DEFAULT_MOBILE_CONTROL_LAYOUT: MobileControlLayout = {
  handedness: 'right',
  joystickScale: 1.0,
  fireButtonScale: 1.0,
  actionButtonScale: 1.0,
  joystickOffsetX: 0,
  joystickOffsetY: 0,
  fireOffsetX: 0,
  fireOffsetY: 0,
  autoAimAssist: 'normal',
  hapticIntensity: 'light',
};

const STORAGE_KEY = 'zomshot_mobile_controls_v1';

function clampFloat(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Number(Math.max(min, Math.min(max, val)).toFixed(2));
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.round(Math.max(min, Math.min(max, val)));
}

export function sanitizeMobileControlLayout(
  raw: Partial<MobileControlLayout> | null | undefined
): MobileControlLayout {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_MOBILE_CONTROL_LAYOUT };
  }
  return {
    handedness: raw.handedness === 'left' ? 'left' : 'right',
    joystickScale: clampFloat(raw.joystickScale, 0.75, 1.35, 1.0),
    fireButtonScale: clampFloat(raw.fireButtonScale, 0.75, 1.35, 1.0),
    actionButtonScale: clampFloat(raw.actionButtonScale, 0.8, 1.25, 1.0),
    joystickOffsetX: clampInt(raw.joystickOffsetX, -40, 80, 0),
    joystickOffsetY: clampInt(raw.joystickOffsetY, -80, 40, 0),
    fireOffsetX: clampInt(raw.fireOffsetX, -80, 40, 0),
    fireOffsetY: clampInt(raw.fireOffsetY, -80, 40, 0),
    autoAimAssist:
      raw.autoAimAssist === 'off' || raw.autoAimAssist === 'strong' ? raw.autoAimAssist : 'normal',
    hapticIntensity:
      raw.hapticIntensity === 'off' || raw.hapticIntensity === 'strong'
        ? raw.hapticIntensity
        : 'light',
  };
}

export function loadMobileControlLayout(): MobileControlLayout {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_MOBILE_CONTROL_LAYOUT };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MOBILE_CONTROL_LAYOUT };
    return sanitizeMobileControlLayout(JSON.parse(raw) as Partial<MobileControlLayout>);
  } catch {
    return { ...DEFAULT_MOBILE_CONTROL_LAYOUT };
  }
}

export function saveMobileControlLayout(layout: MobileControlLayout): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeMobileControlLayout(layout)));
  } catch {
    // ignore storage errors
  }
}

export function scaleHapticPattern(
  pattern: number | number[],
  intensity: HapticIntensityLevel
): number | number[] | null {
  if (intensity === 'off') return null;
  const mult = intensity === 'strong' ? 1.45 : 0.9;
  if (typeof pattern === 'number') {
    return Math.max(8, Math.round(pattern * mult));
  }
  return pattern.map((ms) => Math.max(8, Math.round(ms * mult)));
}
