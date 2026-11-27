import type { Direction8, ZombieArchetype } from './types';

export const WALK_CYCLE_FRAMES = 8;

export type WalkStyle = 'hunter' | ZombieArchetype;

export interface LimbTransform {
  dx: number;
  dy: number;
  rot: number;
  scaleX: number;
  scaleY: number;
}

export interface WalkFramePose {
  phase: number; // [0, 2*PI)
  leftLeg: LimbTransform;
  rightLeg: LimbTransform;
  torso: LimbTransform;
  head: LimbTransform;
  shadowScaleX: number;
  shadowScaleY: number;
}

interface GaitParams {
  strideX: number; // horizontal foot swing on side/diagonal views (px in base sprite space)
  liftY: number; // vertical foot lift on swing phase (px)
  legRot: number; // leg swing angle (rad)
  torsoBob: number; // vertical torso bounce (px)
  torsoSwayX: number; // side-to-side hip/shoulder shift (px)
  torsoTilt: number; // forward/side rhythmic torso tilt (rad)
  forwardLean: number; // constant forward lean while moving (rad)
  shambleAsym: number; // asymmetric limp factor for undead gait
}

const GAIT_TABLE: Record<WalkStyle, GaitParams> = {
  hunter: {
    strideX: 11.5,
    liftY: 8.5,
    legRot: 0.34,
    torsoBob: 4.5,
    torsoSwayX: 2.2,
    torsoTilt: 0.045,
    forwardLean: 0.05,
    shambleAsym: 0,
  },
  walker: {
    strideX: 9.0,
    liftY: 6.5,
    legRot: 0.28,
    torsoBob: 3.8,
    torsoSwayX: 3.4,
    torsoTilt: 0.095,
    forwardLean: 0.08,
    shambleAsym: 0.28,
  },
  runner: {
    strideX: 15.0,
    liftY: 11.0,
    legRot: 0.46,
    torsoBob: 6.2,
    torsoSwayX: 2.6,
    torsoTilt: 0.075,
    forwardLean: 0.14,
    shambleAsym: 0.08,
  },
  brute: {
    strideX: 9.5,
    liftY: 6.2,
    legRot: 0.25,
    torsoBob: 5.0,
    torsoSwayX: 4.0,
    torsoTilt: 0.085,
    forwardLean: 0.07,
    shambleAsym: 0.16,
  },
  spitter: {
    strideX: 10.5,
    liftY: 8.0,
    legRot: 0.32,
    torsoBob: 4.8,
    torsoSwayX: 3.0,
    torsoTilt: 0.08,
    forwardLean: 0.1,
    shambleAsym: 0.18,
  },
  boss: {
    strideX: 11.5,
    liftY: 7.5,
    legRot: 0.3,
    torsoBob: 5.5,
    torsoSwayX: 4.2,
    torsoTilt: 0.09,
    forwardLean: 0.09,
    shambleAsym: 0.14,
  },
};

export function getDirectionPerspective(facing: Direction8): 'side' | 'diag' | 'frontback' {
  if (facing === 'E' || facing === 'W') return 'side';
  if (facing === 'S' || facing === 'N') return 'frontback';
  return 'diag';
}

export function getFacingSignX(facing: Direction8): number {
  if (facing === 'E' || facing === 'NE' || facing === 'SE') return 1;
  if (facing === 'W' || facing === 'NW' || facing === 'SW') return -1;
  return 1;
}

/**
 * Computes articulated leg, torso, and head transforms for either the neutral idle pose
 * (frameIndex === 0) or one of the 8 smooth walk-cycle frames (frameIndex 1..8).
 */
export function computeWalkPose(
  frameIndex: number,
  facing: Direction8,
  style: WalkStyle
): WalkFramePose {
  const neutral: LimbTransform = { dx: 0, dy: 0, rot: 0, scaleX: 1, scaleY: 1 };
  if (frameIndex <= 0) {
    return {
      phase: 0,
      leftLeg: { ...neutral },
      rightLeg: { ...neutral },
      torso: { ...neutral },
      head: { ...neutral },
      shadowScaleX: 1,
      shadowScaleY: 1,
    };
  }

  const stepIdx = (frameIndex - 1) % WALK_CYCLE_FRAMES;
  const phase = (stepIdx / WALK_CYCLE_FRAMES) * Math.PI * 2;
  const g = GAIT_TABLE[style];
  const persp = getDirectionPerspective(facing);
  const signX = getFacingSignX(facing);

  const horizFactor = persp === 'side' ? 1.0 : persp === 'diag' ? 0.72 : 0.22;
  const rotFactor = persp === 'side' ? 1.0 : persp === 'diag' ? 0.78 : 0.36;
  const liftFactor = persp === 'frontback' ? 1.15 : 1.0;

  const computeLeg = (legPhase: number, isLimpingLeg: boolean): LimbTransform => {
    const limpMul = isLimpingLeg ? 1 - g.shambleAsym * 0.5 : 1 + g.shambleAsym * 0.25;
    const s = Math.sin(legPhase); // forward (+1) / backward (-1)
    const swingLift = Math.max(0, Math.cos(legPhase)); // foot rises smoothly during passing phase
    const plantPress = Math.max(0, -Math.cos(legPhase)); // slight ground compression on stance

    const dx = s * g.strideX * horizFactor * signX * limpMul;
    const dy =
      -swingLift * g.liftY * liftFactor * limpMul +
      (persp === 'frontback' ? s * 3.2 : 0) +
      plantPress * 1.4;
    const rot = -s * g.legRot * rotFactor * signX * limpMul;
    const scaleY = 1 - swingLift * 0.14 + plantPress * 0.03;
    const scaleX = 1 + swingLift * 0.05;

    return { dx, dy, rot, scaleX, scaleY };
  };

  const leftLeg = computeLeg(phase, false);
  const rightLeg = computeLeg(phase + Math.PI, true);

  // Double-frequency vertical bounce: highest at passing (cos=±1), lowest at contact (sin=±1)
  const strideWave = Math.abs(Math.sin(phase));
  const torsoDy = -(1 - strideWave) * g.torsoBob + strideWave * (g.torsoBob * 0.35);
  const torsoDx =
    Math.sin(phase) * g.torsoSwayX * (persp === 'frontback' ? 1.0 : 0.45) +
    (persp === 'side' ? signX * 1.2 : 0);
  const torsoRot =
    Math.sin(phase) * g.torsoTilt +
    (persp !== 'frontback' ? g.forwardLean * signX : 0) +
    g.shambleAsym * 0.08;

  // Secondary delayed head bob for lifelike weight
  const headDy = torsoDy * 1.18 - Math.sin(phase * 2 - 0.5) * 1.2;
  const headDx = torsoDx * 1.15;
  const headRot = torsoRot * 0.65 - Math.sin(phase - 0.4) * 0.035;

  const shadowScaleX = 1 + strideWave * 0.12;
  const shadowScaleY = 1 - (1 - strideWave) * 0.06;

  return {
    phase,
    leftLeg,
    rightLeg,
    torso: {
      dx: torsoDx,
      dy: torsoDy,
      rot: torsoRot,
      scaleX: 1 + strideWave * 0.03,
      scaleY: 1 - strideWave * 0.025,
    },
    head: {
      dx: headDx,
      dy: headDy,
      rot: headRot,
      scaleX: 1,
      scaleY: 1,
    },
    shadowScaleX,
    shadowScaleY,
  };
}

/**
 * Maps accumulated ground travel distance to frame index:
 * 0 = neutral idle pose, 1..8 = continuous articulated 8-frame walk cycle.
 */
export function getWalkFrameIndex(
  walkDist: number,
  isMoving: boolean,
  stridePixels = 92
): number {
  if (!isMoving) return 0;
  const cyclePos = ((walkDist % stridePixels) + stridePixels) % stridePixels;
  const idx = Math.floor((cyclePos / stridePixels) * WALK_CYCLE_FRAMES) % WALK_CYCLE_FRAMES;
  return idx + 1;
}

/**
 * Returns stride length (in world pixels per complete 2-step cycle) tailored per character/archetype
 * so feet match actual ground velocity without sliding.
 */
export function getStridePixels(style: WalkStyle): number {
  switch (style) {
    case 'hunter':
      return 88;
    case 'runner':
      return 104;
    case 'brute':
      return 78;
    case 'boss':
      return 118;
    case 'spitter':
      return 84;
    case 'walker':
    default:
      return 74;
  }
}
