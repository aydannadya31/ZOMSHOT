/**
 * Pure simulation logic for zombie corpse remnants (hold + gradual fade)
 * and drivable street vehicles (arcade steering, fuel consumption, zombie ramming).
 */

export const CORPSE_SOLID_DURATION = 4.5; // seconds lying visibly on pavement before fading
export const CORPSE_FADE_DURATION = 2.6; // seconds spent smoothly fading out
export const CORPSE_TOTAL_LIFETIME = CORPSE_SOLID_DURATION + CORPSE_FADE_DURATION;
export const MAX_CORPSES = 48;

export const VEHICLE_MAX_FUEL = 100;
export const VEHICLE_MAX_SPEED = 415; // px/s
export const VEHICLE_ACCEL = 760; // px/s^2
export const VEHICLE_FRICTION = 520; // px/s^2 when coasting
export const VEHICLE_TURN_RATE = 7.4; // rad/s responsive arcade steering
export const VEHICLE_RAM_MIN_SPEED = 92; // px/s minimum impact speed to kill/crush zombies
export const VEHICLE_FUEL_BURN_DRIVE = 6.4; // fuel units / sec at full throttle (~15.5s active driving)
export const VEHICLE_FUEL_BURN_IDLE = 0.65; // fuel units / sec while engine idles
export const VEHICLE_FUEL_BURN_RAM = 1.6; // extra fuel spent on heavy ram impact
export const VEHICLE_ENTER_RANGE = 96; // px distance from vehicle center to enter

/**
 * Computes corpse opacity [0..1]: stays fully solid for `solidDuration`,
 * then fades out smoothly with an ease-out curve over `fadeDuration`.
 */
export function computeCorpseAlpha(
  age: number,
  solidDuration = CORPSE_SOLID_DURATION,
  fadeDuration = CORPSE_FADE_DURATION
): number {
  if (age <= 0) return 1;
  if (age <= solidDuration) return 1;
  if (fadeDuration <= 0 || age >= solidDuration + fadeDuration) return 0;
  const fadeProgress = (age - solidDuration) / fadeDuration;
  if (fadeProgress >= 1) return 0;
  const remaining = 1 - fadeProgress;
  return remaining * remaining;
}

export function isCorpseExpired(
  age: number,
  solidDuration = CORPSE_SOLID_DURATION,
  fadeDuration = CORPSE_FADE_DURATION
): boolean {
  return age >= solidDuration + fadeDuration;
}

export function canEnterVehicle(
  fuel: number,
  distToVehicle: number,
  isRestingOnRoof: boolean
): boolean {
  return !isRestingOnRoof && fuel > 0.01 && distToVehicle <= VEHICLE_ENTER_RANGE;
}

export interface VehicleKinematicsInput {
  angle: number;
  vx: number;
  vy: number;
  fuel: number;
  inputX: number;
  inputY: number;
  dt: number;
}

export interface VehicleKinematicsOutput {
  angle: number;
  vx: number;
  vy: number;
  speed: number;
  fuel: number;
  outOfFuel: boolean;
  isDriving: boolean;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Advances drivable vehicle heading, velocity, and fuel consumption for one frame.
 * Uses intuitive twin-axis arcade steering so WASD, arrow keys, and mobile joystick
 * all feel immediate and drift smoothly through city avenues.
 */
export function stepVehicleKinematics(input: VehicleKinematicsInput): VehicleKinematicsOutput {
  const dt = Math.max(0, Math.min(0.1, input.dt));
  let { angle, vx, vy, fuel } = input;

  if (fuel <= 0) {
    const curSpeed = Math.hypot(vx, vy);
    const nextSpeed = Math.max(0, curSpeed - VEHICLE_FRICTION * 1.4 * dt);
    const ratio = curSpeed > 0.001 ? nextSpeed / curSpeed : 0;
    return {
      angle,
      vx: vx * ratio,
      vy: vy * ratio,
      speed: nextSpeed,
      fuel: 0,
      outOfFuel: true,
      isDriving: false,
    };
  }

  const mag = Math.hypot(input.inputX, input.inputY);
  const hasThrottle = mag > 0.05;

  if (hasThrottle) {
    const throttle = Math.min(1, mag);
    const targetAngle = Math.atan2(input.inputY, input.inputX);
    const diff = normalizeAngle(targetAngle - angle);
    const maxTurn = VEHICLE_TURN_RATE * dt;
    if (Math.abs(diff) <= maxTurn) {
      angle = targetAngle;
    } else {
      angle = normalizeAngle(angle + Math.sign(diff) * maxTurn);
    }

    // Blend existing momentum smoothly toward desired velocity for grippy, weighty steering
    const targetSpeed = VEHICLE_MAX_SPEED * throttle;
    const targetVx = Math.cos(angle) * targetSpeed;
    const targetVy = Math.sin(angle) * targetSpeed;
    const blend = Math.min(1, (VEHICLE_ACCEL / VEHICLE_MAX_SPEED) * dt * 2.2);
    vx += (targetVx - vx) * blend;
    vy += (targetVy - vy) * blend;

    const speed = Math.hypot(vx, vy);
    if (speed > VEHICLE_MAX_SPEED) {
      vx = (vx / speed) * VEHICLE_MAX_SPEED;
      vy = (vy / speed) * VEHICLE_MAX_SPEED;
    }

    const burnRate = VEHICLE_FUEL_BURN_IDLE + VEHICLE_FUEL_BURN_DRIVE * (0.45 + 0.55 * throttle);
    fuel = Math.max(0, fuel - burnRate * dt);
  } else {
    const curSpeed = Math.hypot(vx, vy);
    const nextSpeed = Math.max(0, curSpeed - VEHICLE_FRICTION * dt);
    const ratio = curSpeed > 0.001 ? nextSpeed / curSpeed : 0;
    vx *= ratio;
    vy *= ratio;
    fuel = Math.max(0, fuel - VEHICLE_FUEL_BURN_IDLE * dt);
  }

  const finalSpeed = Math.hypot(vx, vy);
  return {
    angle,
    vx,
    vy,
    speed: finalSpeed,
    fuel,
    outOfFuel: fuel <= 0,
    isDriving: hasThrottle && fuel > 0,
  };
}

export interface VehicleRamResult {
  canRam: boolean;
  damage: number;
  instantKill: boolean;
  knockbackSpeed: number;
  fuelCost: number;
}

/**
 * Evaluates ramming impact when a driven car strikes a zombie.
 * Standard/specialty zombies die immediately on high-speed impact; Boss zombies take heavy chunk damage.
 */
export function computeVehicleRamDamage(
  speed: number,
  isBoss: boolean,
  zombieMaxHp: number
): VehicleRamResult {
  if (speed < VEHICLE_RAM_MIN_SPEED) {
    return { canRam: false, damage: 0, instantKill: false, knockbackSpeed: 0, fuelCost: 0 };
  }

  const speedFactor = Math.min(1.35, speed / VEHICLE_MAX_SPEED);
  if (isBoss) {
    return {
      canRam: true,
      damage: Math.max(85, Math.round(zombieMaxHp * 0.22 * (0.75 + 0.35 * speedFactor))),
      instantKill: false,
      knockbackSpeed: 340 + speed * 0.45,
      fuelCost: VEHICLE_FUEL_BURN_RAM * 2.2,
    };
  }

  return {
    canRam: true,
    damage: Math.max(999, Math.ceil(zombieMaxHp * 4)),
    instantKill: true,
    knockbackSpeed: 420 + speed * 0.55,
    fuelCost: VEHICLE_FUEL_BURN_RAM,
  };
}
