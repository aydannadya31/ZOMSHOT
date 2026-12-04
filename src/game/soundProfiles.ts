import type { HunterId, ZombieArchetype, ZombieGender } from './types';

export interface ZombieVocalProfile {
  basePitchHz: number;
  endPitchHz: number;
  raspRateHz: number;
  raspDepth: number;
  formant1Hz: number;
  formant2Hz: number;
  formant3Hz: number;
  breathNoiseMix: number;
  durationSec: number;
  gain: number;
}

export interface WeaponAcousticProfile {
  crackFreqHz: number;
  blastStartHz: number;
  blastEndHz: number;
  blastDurationSec: number;
  subStartHz: number;
  subEndHz: number;
  tailDelaySec: number;
  tailGain: number;
  hasPumpRack: boolean;
  hasBrassPing: boolean;
}

export interface SpatialAudioMix {
  pan: number; // [-0.85, 0.85]
  volume: number; // [0, 1]
  audible: boolean;
}

/**
 * Computes realistic vocal-tract formant & glottal rasp parameters per zombie archetype & gender.
 * Distinct formants (F1/F2/F3) and vocal-fry modulation give each zombie type an organic throat character.
 */
export function getZombieVocalProfile(
  archetype: ZombieArchetype,
  gender: ZombieGender,
  mood: 'ambient' | 'aggro' | 'death'
): ZombieVocalProfile {
  const femaleShift = gender === 'female' ? 1.32 : 1.0;

  let basePitchHz = 86 * femaleShift;
  let endPitchHz = 62 * femaleShift;
  let raspRateHz = 24;
  let raspDepth = 18;
  let formant1Hz = 440 * (gender === 'female' ? 1.14 : 1.0);
  let formant2Hz = 1120 * (gender === 'female' ? 1.16 : 1.0);
  let formant3Hz = 2450;
  let breathNoiseMix = 0.42;
  let durationSec = 0.62;
  let gain = 0.14;

  if (archetype === 'runner') {
    basePitchHz = 148 * femaleShift;
    endPitchHz = 112 * femaleShift;
    raspRateHz = 34;
    raspDepth = 26;
    formant1Hz = 620;
    formant2Hz = 1540;
    formant3Hz = 2850;
    breathNoiseMix = 0.56;
    durationSec = 0.42;
    gain = 0.15;
  } else if (archetype === 'brute') {
    basePitchHz = 56;
    endPitchHz = 39;
    raspRateHz = 17;
    raspDepth = 14;
    formant1Hz = 320;
    formant2Hz = 820;
    formant3Hz = 1920;
    breathNoiseMix = 0.36;
    durationSec = 0.86;
    gain = 0.2;
  } else if (archetype === 'spitter') {
    basePitchHz = 118 * femaleShift;
    endPitchHz = 88 * femaleShift;
    raspRateHz = 42; // wet bubbling throat rattle
    raspDepth = 30;
    formant1Hz = 540;
    formant2Hz = 1680;
    formant3Hz = 3100;
    breathNoiseMix = 0.64;
    durationSec = 0.54;
    gain = 0.15;
  } else if (archetype === 'boss') {
    basePitchHz = 42;
    endPitchHz = 28;
    raspRateHz = 14;
    raspDepth = 16;
    formant1Hz = 260;
    formant2Hz = 690;
    formant3Hz = 1650;
    breathNoiseMix = 0.45;
    durationSec = 1.15;
    gain = 0.26;
  }

  if (mood === 'aggro') {
    basePitchHz *= 1.16;
    endPitchHz = basePitchHz * 0.92;
    raspDepth *= 1.35;
    formant1Hz *= 1.12;
    formant2Hz *= 1.14;
    durationSec *= 0.82;
    gain *= 1.25;
  } else if (mood === 'death') {
    endPitchHz *= 0.52;
    formant1Hz *= 0.82;
    formant2Hz *= 0.78;
    breathNoiseMix = Math.min(0.8, breathNoiseMix + 0.22);
    durationSec *= 0.78;
    gain *= 1.05;
  }

  return {
    basePitchHz,
    endPitchHz,
    raspRateHz,
    raspDepth,
    formant1Hz,
    formant2Hz,
    formant3Hz,
    breathNoiseMix,
    durationSec,
    gain,
  };
}

/**
 * Computes stereo pan and smooth inverse-distance attenuation for world-positioned sound effects.
 */
export function computeSpatialAudioMix(
  sourceX: number,
  sourceY: number,
  listenerX: number,
  listenerY: number,
  maxAudibleDist = 780
): SpatialAudioMix {
  const dx = sourceX - listenerX;
  const dy = sourceY - listenerY;
  const dist = Math.hypot(dx, dy);
  if (dist >= maxAudibleDist) {
    return { pan: 0, volume: 0, audible: false };
  }

  const normalized = 1 - dist / maxAudibleDist;
  // Smooth quadratic falloff feels natural in open city streets
  const volume = Math.max(0, Math.min(1, normalized * normalized));
  const rawPan = dx / Math.max(220, maxAudibleDist * 0.52);
  const pan = Math.max(-0.85, Math.min(0.85, rawPan));

  return {
    pan,
    volume,
    audible: volume > 0.03,
  };
}

/**
 * Acoustic firearm layering parameters for Male Hunter's heavy tactical shotgun
 * vs Female Hunter's crisp high-velocity marksman rifle.
 */
export function getWeaponAcousticProfile(
  hunterId: HunterId,
  weaponLevel: number
): WeaponAcousticProfile {
  const lvlBonus = Math.min(1, Math.max(0, (weaponLevel - 1) / 14));
  if (hunterId !== 'male' && hunterId !== 'male3') {
    return {
      crackFreqHz: 3400 - lvlBonus * 450,
      blastStartHz: 2100 - lvlBonus * 260,
      blastEndHz: 340,
      blastDurationSec: 0.14,
      subStartHz: 185,
      subEndHz: 48,
      tailDelaySec: 0.055,
      tailGain: 0.11,
      hasPumpRack: false,
      hasBrassPing: true,
    };
  }
  return {
    crackFreqHz: 2350 - lvlBonus * 350,
    blastStartHz: 1380 - lvlBonus * 240,
    blastEndHz: 190,
    blastDurationSec: 0.21,
    subStartHz: 145,
    subEndHz: 34,
    tailDelaySec: 0.072,
    tailGain: 0.15,
    hasPumpRack: true,
    hasBrassPing: false,
  };
}

/**
 * Throttles ambient zombie growls so nearby hordes sound eerie and natural without audio spam.
 */
export function shouldTriggerAmbientGrowl(
  timeSinceLastGrowl: number,
  nearbyZombieCount: number,
  rngValue: number
): boolean {
  if (nearbyZombieCount <= 0) return false;
  const minInterval = nearbyZombieCount >= 6 ? 1.55 : nearbyZombieCount >= 3 ? 2.1 : 2.9;
  if (timeSinceLastGrowl < minInterval) return false;
  const probability = Math.min(0.85, 0.22 + nearbyZombieCount * 0.08);
  return rngValue < probability;
}

export interface HordeAlarmProfile {
  bpm: number;
  pulseIntervalSec: number;
  sirenLowHz: number;
  sirenHighHz: number;
  dissonanceRatio: number; // tritone (~1.414) for maximum urgency/tension
  klaxonGain: number;
  heartbeatGain: number;
  pingFreqHz: number;
  filterCutoffHz: number;
}

/**
 * Computes dynamic high-tempo, tense industrial quarantine alarm parameters
 * for both the Horde 'warning' countdown and 'active' surge phases.
 * Tempo and pitch urgency escalate smoothly with live dangerIntensity & waveNumber.
 */
export function getHordeAlarmProfile(
  phase: 'warning' | 'active',
  dangerIntensity = 0.5,
  waveNumber = 1
): HordeAlarmProfile {
  const danger = Math.max(0, Math.min(1, Number.isFinite(dangerIntensity) ? dangerIntensity : 0));
  const waveBoost = Math.min(1, Math.max(0, (Math.max(1, waveNumber) - 1) / 6));

  if (phase === 'warning') {
    const bpm = Math.round(150 + waveBoost * 12 + danger * 8);
    return {
      bpm,
      pulseIntervalSec: Number((60 / bpm).toFixed(3)),
      sirenLowHz: Math.round(540 + waveBoost * 40),
      sirenHighHz: Math.round(820 + waveBoost * 55),
      dissonanceRatio: 1.414,
      klaxonGain: Number((0.125 + waveBoost * 0.02).toFixed(3)),
      heartbeatGain: Number((0.16 + waveBoost * 0.03).toFixed(3)),
      pingFreqHz: 1480,
      filterCutoffHz: 1750,
    };
  }

  const bpm = Math.round(168 + danger * 24 + waveBoost * 10);
  return {
    bpm,
    pulseIntervalSec: Number((60 / bpm).toFixed(3)),
    sirenLowHz: Math.round(610 + danger * 95 + waveBoost * 35),
    sirenHighHz: Math.round(940 + danger * 150 + waveBoost * 45),
    dissonanceRatio: 1.414,
    klaxonGain: Number(Math.min(0.19, 0.135 + danger * 0.045 + waveBoost * 0.01).toFixed(3)),
    heartbeatGain: Number(Math.min(0.24, 0.18 + danger * 0.055).toFixed(3)),
    pingFreqHz: Math.round(1660 + danger * 220),
    filterCutoffHz: Math.round(1950 + danger * 650),
  };
}

