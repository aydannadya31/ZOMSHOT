export interface DashRuntimeState {
  cooldownRemaining: number;
  maxCooldown: number;
  activeRemaining: number;
  dirX: number;
  dirY: number;
  ready: boolean;
}

export interface MeleeRuntimeState {
  cooldownRemaining: number;
  maxCooldown: number;
  swingTimer: number; // >0 while arc VFX is visible
  swingAngle: number;
  ready: boolean;
}

export const BASE_DASH_COOLDOWN = 3.2;
export const DASH_DURATION_SEC = 0.28;
export const DASH_SPEED_MULT = 2.95;

export const BASE_MELEE_COOLDOWN = 1.45;
export const MELEE_SWING_DURATION = 0.24;
export const MELEE_ARC_RADIUS = 104;
export const MELEE_HALF_ARC_RAD = (70 * Math.PI) / 180; // 140-degree frontal sweep
export const MELEE_BASE_DAMAGE = 68;
export const MELEE_KNOCKBACK = 440;

export function createInitialDashState(cooldownMult = 1): DashRuntimeState {
  const maxCd = Math.max(1.2, Number((BASE_DASH_COOLDOWN * cooldownMult).toFixed(2)));
  return {
    cooldownRemaining: 0,
    maxCooldown: maxCd,
    activeRemaining: 0,
    dirX: 1,
    dirY: 0,
    ready: true,
  };
}

export function createInitialMeleeState(cooldownMult = 1): MeleeRuntimeState {
  const maxCd = Math.max(0.65, Number((BASE_MELEE_COOLDOWN * cooldownMult).toFixed(2)));
  return {
    cooldownRemaining: 0,
    maxCooldown: maxCd,
    swingTimer: 0,
    swingAngle: 0,
    ready: true,
  };
}

export function triggerDash(
  state: DashRuntimeState,
  dirX: number,
  dirY: number,
  cooldownMult = 1
): { triggered: boolean; next: DashRuntimeState } {
  if (state.cooldownRemaining > 0.01 || state.activeRemaining > 0.01) {
    return { triggered: false, next: state };
  }
  const len = Math.hypot(dirX, dirY);
  const nx = len > 0.001 ? dirX / len : 1;
  const ny = len > 0.001 ? dirY / len : 0;
  const maxCd = Math.max(1.2, Number((BASE_DASH_COOLDOWN * cooldownMult).toFixed(2)));
  return {
    triggered: true,
    next: {
      cooldownRemaining: maxCd,
      maxCooldown: maxCd,
      activeRemaining: DASH_DURATION_SEC,
      dirX: nx,
      dirY: ny,
      ready: false,
    },
  };
}

export function tickDashState(state: DashRuntimeState, dt: number): DashRuntimeState {
  const safeDt = Math.max(0, dt);
  const nextCd = Math.max(0, state.cooldownRemaining - safeDt);
  const nextActive = Math.max(0, state.activeRemaining - safeDt);
  return {
    ...state,
    cooldownRemaining: nextCd,
    activeRemaining: nextActive,
    ready: nextCd <= 0.01 && nextActive <= 0.01,
  };
}

export function triggerMelee(
  state: MeleeRuntimeState,
  aimAngle: number,
  cooldownMult = 1
): { triggered: boolean; next: MeleeRuntimeState } {
  if (state.cooldownRemaining > 0.01) {
    return { triggered: false, next: state };
  }
  const maxCd = Math.max(0.65, Number((BASE_MELEE_COOLDOWN * cooldownMult).toFixed(2)));
  return {
    triggered: true,
    next: {
      cooldownRemaining: maxCd,
      maxCooldown: maxCd,
      swingTimer: MELEE_SWING_DURATION,
      swingAngle: aimAngle,
      ready: false,
    },
  };
}

export function tickMeleeState(state: MeleeRuntimeState, dt: number): MeleeRuntimeState {
  const safeDt = Math.max(0, dt);
  const nextCd = Math.max(0, state.cooldownRemaining - safeDt);
  const nextSwing = Math.max(0, state.swingTimer - safeDt);
  return {
    ...state,
    cooldownRemaining: nextCd,
    swingTimer: nextSwing,
    ready: nextCd <= 0.01,
  };
}

export function isTargetInMeleeArc(
  originX: number,
  originY: number,
  aimAngle: number,
  targetX: number,
  targetY: number,
  targetRadius: number
): boolean {
  const dx = targetX - originX;
  const dy = targetY - originY;
  const dist = Math.hypot(dx, dy);
  if (dist > MELEE_ARC_RADIUS + targetRadius) return false;
  if (dist < 28) return true; // Point-blank always hits
  let diff = Math.atan2(dy, dx) - aimAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= MELEE_HALF_ARC_RAD;
}
