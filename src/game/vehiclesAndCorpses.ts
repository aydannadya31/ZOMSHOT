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

export type VehicleUpgradeKey = 'engine' | 'fuel' | 'ram' | 'armor' | 'turret';

export const VEHICLE_UPGRADE_KEYS: readonly VehicleUpgradeKey[] = [
  'engine',
  'fuel',
  'ram',
  'armor',
  'turret',
];

export const MAX_VEHICLE_UPGRADE_LEVEL = 10;

export type VehicleUpgradeLevels = Record<VehicleUpgradeKey, number>;

export interface VehicleUpgradeSpec {
  key: VehicleUpgradeKey;
  nameTr: string;
  nameEn: string;
  shortDescTr: string;
  shortDescEn: string;
  perLevelSummaryTr: string;
  perLevelSummaryEn: string;
  basePriceTl: number;
  priceStepTl: number;
}

export const VEHICLE_UPGRADE_SPECS: readonly VehicleUpgradeSpec[] = [
  {
    key: 'engine',
    nameTr: 'Turbo Motor',
    nameEn: 'Turbo Engine',
    shortDescTr: 'Tüm araçların azami hızını ve ivmelenmesini kalıcı olarak artırır.',
    shortDescEn: 'Permanently boosts top speed and acceleration across all vehicles.',
    perLevelSummaryTr: '+%6 Azami Hız · +%7 İvme',
    perLevelSummaryEn: '+6% Top Speed · +7% Accel',
    basePriceTl: 45,
    priceStepTl: 25,
  },
  {
    key: 'fuel',
    nameTr: 'Genişletilmiş Yakıt Tankı',
    nameEn: 'Extended Fuel Tank',
    shortDescTr: 'Depo kapasitesini büyütür ve sürüş yakıt tüketimini azaltır.',
    shortDescEn: 'Expands fuel capacity and lowers driving fuel consumption.',
    perLevelSummaryTr: '+%16 Yakıt · -%4.5 Tüketim',
    perLevelSummaryEn: '+16% Fuel · -4.5% Burn',
    basePriceTl: 40,
    priceStepTl: 25,
  },
  {
    key: 'ram',
    nameTr: 'Çelik Koçbaşı Tampon',
    nameEn: 'Steel Ramming Bumper',
    shortDescTr: 'Ezme genişliğini ve Boss çarpma hasarını yükseltir, ezme yakıtını düşürür.',
    shortDescEn: 'Widens ram hit radius, boosts Boss crash damage, and cuts ram fuel cost.',
    perLevelSummaryTr: '+%18 Boss Hasarı · +2.5px Genişlik',
    perLevelSummaryEn: '+18% Boss Dmg · +2.5px Width',
    basePriceTl: 50,
    priceStepTl: 25,
  },
  {
    key: 'armor',
    nameTr: 'Zırhlı Şasi & Ganimet',
    nameEn: 'Reinforced Chassis & Loot',
    shortDescTr: 'Çarpışmada hız korumasını güçlendirir ve araçla ezilen zombilerden ekstra altın kazandırır.',
    shortDescEn: 'Preserves speed on collisions and grants bonus coins from vehicle kills.',
    perLevelSummaryTr: '+%8 Ezme Altını · Zırhlı Gövde',
    perLevelSummaryEn: '+8% Ram Coins · Tougher Frame',
    basePriceTl: 45,
    priceStepTl: 25,
  },
  {
    key: 'turret',
    nameTr: 'Tavan Taret Sistemi',
    nameEn: 'Roof Turret System',
    shortDescTr: 'Sv.1’de TÜM araçlara otomatik tavan tareti ekler; seviye arttıkça hasar, ateş hızı ve delici güç artar.',
    shortDescEn: 'Unlocks auto roof turret on ALL vehicles at Lv.1; higher levels boost damage, fire rate, and pierce.',
    perLevelSummaryTr: '+10 Hasar · +%5.5 Atış Hızı (Sv.5 Delici)',
    perLevelSummaryEn: '+10 Dmg · +5.5% Fire Rate (Lv.5 Pierce)',
    basePriceTl: 60,
    priceStepTl: 30,
  },
];

export const VEHICLE_UPGRADE_BY_KEY: Record<VehicleUpgradeKey, VehicleUpgradeSpec> =
  VEHICLE_UPGRADE_SPECS.reduce(
    (acc, spec) => {
      acc[spec.key] = spec;
      return acc;
    },
    {} as Record<VehicleUpgradeKey, VehicleUpgradeSpec>
  );

export function createInitialVehicleUpgrades(): VehicleUpgradeLevels {
  return {
    engine: 0,
    fuel: 0,
    ram: 0,
    armor: 0,
    turret: 0,
  };
}

function clampVehicleUpgradeLevel(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(MAX_VEHICLE_UPGRADE_LEVEL, Math.floor(n)));
}

export function getVehicleTotalUpgradeLevel(levels?: Partial<VehicleUpgradeLevels>): number {
  if (!levels) return 0;
  return (
    clampVehicleUpgradeLevel(levels.engine) +
    clampVehicleUpgradeLevel(levels.fuel) +
    clampVehicleUpgradeLevel(levels.ram) +
    clampVehicleUpgradeLevel(levels.armor) +
    clampVehicleUpgradeLevel(levels.turret)
  );
}

export interface VehicleUpgradeBonus {
  speedMult: number;
  accelMult: number;
  maxFuelMult: number;
  fuelBurnMult: number;
  ramRadiusBonus: number;
  bossRamDamageMult: number;
  ramFuelCostMult: number;
  ramMomentumKeep: number;
  wallBounceDamp: number;
  vehicleKillCoinMult: number;
  unlockTurretAll: boolean;
  turretDamageBonus: number;
  turretFireIntervalMult: number;
  turretExtraPierce: number;
}

export function computeVehicleUpgradeBonus(
  levels?: Partial<VehicleUpgradeLevels>
): VehicleUpgradeBonus {
  const engine = clampVehicleUpgradeLevel(levels?.engine);
  const fuel = clampVehicleUpgradeLevel(levels?.fuel);
  const ram = clampVehicleUpgradeLevel(levels?.ram);
  const armor = clampVehicleUpgradeLevel(levels?.armor);
  const turret = clampVehicleUpgradeLevel(levels?.turret);

  return {
    speedMult: Number((1 + engine * 0.06).toFixed(4)),
    accelMult: Number((1 + engine * 0.07).toFixed(4)),
    maxFuelMult: Number((1 + fuel * 0.16).toFixed(4)),
    fuelBurnMult: Number(Math.max(0.55, 1 - fuel * 0.045).toFixed(4)),
    ramRadiusBonus: Number((ram * 2.5).toFixed(2)),
    bossRamDamageMult: Number((1 + ram * 0.18).toFixed(4)),
    ramFuelCostMult: Number(Math.max(0.45, 1 - ram * 0.055).toFixed(4)),
    ramMomentumKeep: Number(Math.min(0.99, 0.94 + armor * 0.005).toFixed(4)),
    wallBounceDamp: Number(Math.min(0.65, 0.2 + armor * 0.045).toFixed(4)),
    vehicleKillCoinMult: Number((1 + armor * 0.08).toFixed(4)),
    unlockTurretAll: turret >= 1,
    turretDamageBonus: turret * 10,
    turretFireIntervalMult: Number(Math.max(0.45, 1 - turret * 0.055).toFixed(4)),
    turretExtraPierce: turret >= 5 ? 1 : 0,
  };
}

export interface VehicleKinematicsInput {
  angle: number;
  vx: number;
  vy: number;
  fuel: number;
  inputX: number;
  inputY: number;
  dt: number;
  maxSpeedMult?: number;
  accelMult?: number;
  fuelBurnMult?: number;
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
  const maxSpeed = VEHICLE_MAX_SPEED * Math.max(0.5, input.maxSpeedMult ?? 1);
  const accel = VEHICLE_ACCEL * Math.max(0.5, input.accelMult ?? 1);
  const fuelBurnMult = Math.max(0.35, Math.min(2, input.fuelBurnMult ?? 1));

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
    const targetSpeed = maxSpeed * throttle;
    const targetVx = Math.cos(angle) * targetSpeed;
    const targetVy = Math.sin(angle) * targetSpeed;
    const blend = Math.min(1, (accel / maxSpeed) * dt * 2.2);
    vx += (targetVx - vx) * blend;
    vy += (targetVy - vy) * blend;

    const speed = Math.hypot(vx, vy);
    if (speed > maxSpeed) {
      vx = (vx / speed) * maxSpeed;
      vy = (vy / speed) * maxSpeed;
    }

    const burnRate =
      (VEHICLE_FUEL_BURN_IDLE + VEHICLE_FUEL_BURN_DRIVE * (0.45 + 0.55 * throttle)) * fuelBurnMult;
    fuel = Math.max(0, fuel - burnRate * dt);
  } else {
    const curSpeed = Math.hypot(vx, vy);
    const nextSpeed = Math.max(0, curSpeed - VEHICLE_FRICTION * dt);
    const ratio = curSpeed > 0.001 ? nextSpeed / curSpeed : 0;
    vx *= ratio;
    vy *= ratio;
    fuel = Math.max(0, fuel - VEHICLE_FUEL_BURN_IDLE * fuelBurnMult * dt);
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

export interface VehicleRamOptions {
  bossDamageMult?: number;
  fuelCostMult?: number;
}

/**
 * Evaluates ramming impact when a driven car strikes a zombie.
 * Standard/specialty zombies die immediately on high-speed impact; Boss zombies take heavy chunk damage.
 */
export function computeVehicleRamDamage(
  speed: number,
  isBoss: boolean,
  zombieMaxHp: number,
  opts?: VehicleRamOptions
): VehicleRamResult {
  if (speed < VEHICLE_RAM_MIN_SPEED) {
    return { canRam: false, damage: 0, instantKill: false, knockbackSpeed: 0, fuelCost: 0 };
  }

  const bossDamageMult = Math.max(0.5, opts?.bossDamageMult ?? 1);
  const fuelCostMult = Math.max(0.3, opts?.fuelCostMult ?? 1);
  const speedFactor = Math.min(1.65, speed / VEHICLE_MAX_SPEED);
  if (isBoss) {
    return {
      canRam: true,
      damage: Math.max(
        85,
        Math.round(zombieMaxHp * 0.22 * (0.75 + 0.35 * speedFactor) * bossDamageMult)
      ),
      instantKill: false,
      knockbackSpeed: 340 + speed * 0.45,
      fuelCost: Number((VEHICLE_FUEL_BURN_RAM * 2.2 * fuelCostMult).toFixed(3)),
    };
  }

  return {
    canRam: true,
    damage: Math.max(999, Math.ceil(zombieMaxHp * 4)),
    instantKill: true,
    knockbackSpeed: 420 + speed * 0.55,
    fuelCost: Number((VEHICLE_FUEL_BURN_RAM * fuelCostMult).toFixed(3)),
  };
}
