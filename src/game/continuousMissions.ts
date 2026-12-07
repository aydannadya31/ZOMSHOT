import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';
import { getGameMapSpec, type GameMapId } from './maps';
import type { HunterId, ZombieArchetype } from './types';

export type ContinuousMissionKind =
  | 'any_kills'
  | 'special_zombie_kills'
  | 'surprise_chests'
  | 'round_survived'
  | 'vehicle_ram_kills'
  | 'combo_streak'
  | 'brute_kills'
  | 'explore_districts'
  | 'runner_kills'
  | 'spitter_kills'
  | 'house_spots'
  | 'no_damage_streak';

export interface ContinuousMissionContext {
  playerLevel?: number;
  mapId?: GameMapId;
}

export interface ContinuousMissionTemplate {
  id: string;
  kind: ContinuousMissionKind;
  shortLabelTr: string;
  shortLabelEn: string;
  hintTr: string;
  hintEn: string;
  baseTarget: number;
  targetStepPerCycle: number;
  maxTarget: number;
  baseRewardTl: number;
  rewardStepPerCycle: number;
  formatTitleTr: (target: number) => string;
  formatTitleEn: (target: number) => string;
}

export interface ContinuousMissionState {
  missionIndex: number; // 0-based sequential mission counter (Görev #1 = index 0)
  missionId: string;
  kind: ContinuousMissionKind;
  title: string;
  titleEn: string;
  shortLabel: string;
  shortLabelEn: string;
  hint: string;
  hintEn: string;
  progress: number;
  target: number;
  rewardTl: number;
  totalCompleted: number;
  totalTlEarned: number;
}

export type ContinuousMissionEvent =
  | {
      type: 'zombie_killed';
      archetype: ZombieArchetype;
      hunterId: HunterId;
      fromVehicleRam: boolean;
      combo: number;
    }
  | {
      type: 'round_survived';
      tookDamage: boolean;
    }
  | {
      type: 'chest_opened';
    }
  | {
      type: 'district_discovered';
      totalChunks: number;
    }
  | {
      type: 'house_spot_found';
    }
  | {
      type: 'no_damage_second';
      streakSeconds: number;
    }
  | {
      type: 'no_damage_reset';
    };

export interface ContinuousMissionAdvanceResult {
  state: ContinuousMissionState;
  changed: boolean;
  justCompleted: boolean;
  completedTitle: string | null;
  rewardTl: number;
}

export const CONTINUOUS_MISSION_STORAGE_KEY = 'zomshot_continuous_mission_v1';

export const CONTINUOUS_MISSION_TEMPLATES: readonly ContinuousMissionTemplate[] = [
  {
    id: 'any_kills',
    kind: 'any_kills',
    shortLabelTr: 'Zombi Temizliği',
    shortLabelEn: 'Zombie Sweep',
    hintTr: 'Silah veya araçla zombileri etkisiz hale getir',
    hintEn: 'Eliminate zombies with weapons or vehicles',
    baseTarget: 15,
    targetStepPerCycle: 10,
    maxTarget: 90,
    baseRewardTl: 30,
    rewardStepPerCycle: 10,
    formatTitleTr: (n) => `${n} zombi yok et`,
    formatTitleEn: (n) => `Eliminate ${n} zombies`,
  },
  {
    id: 'surprise_chests',
    kind: 'surprise_chests',
    shortLabelTr: 'Sandık Avcısı',
    shortLabelEn: 'Chest Hunter',
    hintTr: 'Şehirdeki altın parıltılı sürpriz sandıkları aç',
    hintEn: 'Open golden surprise chests around the city',
    baseTarget: 2,
    targetStepPerCycle: 1,
    maxTarget: 8,
    baseRewardTl: 35,
    rewardStepPerCycle: 10,
    formatTitleTr: (n) => `${n} sürpriz sandık aç`,
    formatTitleEn: (n) => `Open ${n} surprise chests`,
  },
  {
    id: 'special_zombie_kills',
    kind: 'special_zombie_kills',
    shortLabelTr: 'Özel Av',
    shortLabelEn: 'Special Hunt',
    hintTr: 'Koşucu, Zırhlı Dev veya Asitçi zombileri indir',
    hintEn: 'Take down Runner, Brute, or Spitter zombies',
    baseTarget: 8,
    targetStepPerCycle: 4,
    maxTarget: 40,
    baseRewardTl: 45,
    rewardStepPerCycle: 15,
    formatTitleTr: (n) => `${n} özel zombi avla`,
    formatTitleEn: (n) => `Hunt ${n} special zombies`,
  },
  {
    id: 'combo_streak',
    kind: 'combo_streak',
    shortLabelTr: 'Kombo Serisi',
    shortLabelEn: 'Combo Streak',
    hintTr: 'Zombileri art arda hızlıca indirerek kombo yap',
    hintEn: 'Chain quick eliminations to build a combo streak',
    baseTarget: 8,
    targetStepPerCycle: 3,
    maxTarget: 28,
    baseRewardTl: 40,
    rewardStepPerCycle: 10,
    formatTitleTr: (n) => `Tek seferde ${n} komboya ulaş`,
    formatTitleEn: (n) => `Reach a ${n}x combo streak`,
  },
  {
    id: 'round_survived',
    kind: 'round_survived',
    shortLabelTr: 'Tur Hayatta Kal',
    shortLabelEn: 'Survive Rounds',
    hintTr: 'Tur süresini hayatta tamamlayarak sonraki tura geç',
    hintEn: 'Survive until the round timer completes',
    baseTarget: 1,
    targetStepPerCycle: 1,
    maxTarget: 5,
    baseRewardTl: 50,
    rewardStepPerCycle: 15,
    formatTitleTr: (n) => `${n} tur hayatta kal`,
    formatTitleEn: (n) => `Survive ${n} round${n > 1 ? 's' : ''}`,
  },
  {
    id: 'vehicle_ram_kills',
    kind: 'vehicle_ram_kills',
    shortLabelTr: 'Araçla Ezme',
    shortLabelEn: 'Roadkill',
    hintTr: 'Caddedeki araçlara binip zombilere hızla çarp',
    hintEn: 'Drive street vehicles and ram into zombies',
    baseTarget: 8,
    targetStepPerCycle: 5,
    maxTarget: 40,
    baseRewardTl: 50,
    rewardStepPerCycle: 15,
    formatTitleTr: (n) => `Araçla çarparak ${n} zombi ez`,
    formatTitleEn: (n) => `Ram ${n} zombies with a vehicle`,
  },
  {
    id: 'explore_districts',
    kind: 'explore_districts',
    shortLabelTr: 'Bölge Kaşifi',
    shortLabelEn: 'District Explorer',
    hintTr: 'Yeni sokaklara ilerleyerek haritayı keşfet',
    hintEn: 'Move into new city blocks to expand the map',
    baseTarget: 4,
    targetStepPerCycle: 2,
    maxTarget: 16,
    baseRewardTl: 35,
    rewardStepPerCycle: 10,
    formatTitleTr: (n) => `Şehirde ${n} bölge keşfet`,
    formatTitleEn: (n) => `Explore ${n} city districts`,
  },
  {
    id: 'brute_kills',
    kind: 'brute_kills',
    shortLabelTr: 'Dev Avcısı',
    shortLabelEn: 'Brute Slayer',
    hintTr: 'Zırhlı Dev zombileri ateş veya araçla devir',
    hintEn: 'Eliminate Armored Brute zombies',
    baseTarget: 4,
    targetStepPerCycle: 2,
    maxTarget: 18,
    baseRewardTl: 60,
    rewardStepPerCycle: 15,
    formatTitleTr: (n) => `${n} Zırhlı Dev zombi devir`,
    formatTitleEn: (n) => `Defeat ${n} Armored Brutes`,
  },
  {
    id: 'house_spots',
    kind: 'house_spots',
    shortLabelTr: 'Ev Keşfi',
    shortLabelEn: 'House Scavenger',
    hintTr: 'Güvenli Evlere girip sinyal takip cihazıyla eşya bul',
    hintEn: 'Enter Safe-Houses and discover hidden items via tracker',
    baseTarget: 2,
    targetStepPerCycle: 1,
    maxTarget: 6,
    baseRewardTl: 45,
    rewardStepPerCycle: 15,
    formatTitleTr: (n) => `Güvenli Evlerde ${n} gizli eşya bul`,
    formatTitleEn: (n) => `Find ${n} hidden items in Safe-Houses`,
  },
  {
    id: 'runner_kills',
    kind: 'runner_kills',
    shortLabelTr: 'Hızlı Hedef',
    shortLabelEn: 'Runner Hunter',
    hintTr: 'Hızlı koşan Koşucu zombileri vur',
    hintEn: 'Eliminate fast Runner zombies',
    baseTarget: 6,
    targetStepPerCycle: 3,
    maxTarget: 30,
    baseRewardTl: 45,
    rewardStepPerCycle: 10,
    formatTitleTr: (n) => `${n} Koşucu zombi indir`,
    formatTitleEn: (n) => `Take down ${n} Runner zombies`,
  },
  {
    id: 'spitter_kills',
    kind: 'spitter_kills',
    shortLabelTr: 'Asit Temizliği',
    shortLabelEn: 'Acid Neutralizer',
    hintTr: 'Asit tüküren Asitçi zombileri uzaktan avla',
    hintEn: 'Eliminate Acid Spitter zombies from range',
    baseTarget: 5,
    targetStepPerCycle: 3,
    maxTarget: 24,
    baseRewardTl: 50,
    rewardStepPerCycle: 15,
    formatTitleTr: (n) => `${n} Asitçi zombi yok et`,
    formatTitleEn: (n) => `Eliminate ${n} Acid Spitters`,
  },
  {
    id: 'no_damage_streak',
    kind: 'no_damage_streak',
    shortLabelTr: 'Hasarsız Dayanma',
    shortLabelEn: 'Untouched Streak',
    hintTr: 'Hasar almadan belirtilen süre boyunca çatışmada hayatta kal',
    hintEn: 'Survive in active combat without taking any damage for the target duration',
    baseTarget: 15,
    targetStepPerCycle: 5,
    maxTarget: 45,
    baseRewardTl: 55,
    rewardStepPerCycle: 15,
    formatTitleTr: (n) => `Hasar almadan ${n} saniye dayan`,
    formatTitleEn: (n) => `Survive ${n}s without taking damage`,
  },
];

/**
 * Computes an achievable, progressive no-damage survival duration (in seconds) and TL reward
 * starting at 15 seconds on Level 1 / Standard map and scaling cleanly with player level,
 * arena map difficulty, and mission cycle (capped at 45s).
 */
export function computeNoDamageStreakSpec(
  cycle: number,
  context?: ContinuousMissionContext
): { targetSeconds: number; rewardTl: number } {
  const safeCycle = Math.max(0, Math.floor(Number.isFinite(cycle) ? cycle : 0));
  const rawLevel = context?.playerLevel ?? 1;
  const safeLevel = Math.max(1, Math.floor(Number.isFinite(rawLevel) ? rawLevel : 1));
  const mapSpec = getGameMapSpec(context?.mapId ?? 'standard');
  const mapTier = Math.max(0, mapSpec.difficultyStars - 1); // 0 for standard, 1..5 for paid arenas
  const levelBonus = Math.min(15, Math.floor((safeLevel - 1) / 2) * 3); // 0, 3, 6, 9, 12, 15
  const mapBonus = mapTier * 2; // 0..10
  const cycleBonus = safeCycle * 5;
  const targetSeconds = Math.max(15, Math.min(45, 15 + levelBonus + mapBonus + cycleBonus));
  const rewardTl = 55 + safeCycle * 15 + mapTier * 5 + Math.floor(levelBonus / 3) * 5;
  return { targetSeconds, rewardTl };
}

export function buildContinuousMission(
  missionIndex: number,
  totalCompleted = missionIndex,
  totalTlEarned = 0,
  progress = 0,
  targetOverride?: number,
  context?: ContinuousMissionContext
): ContinuousMissionState {
  const safeIndex = Math.max(0, Math.floor(Number.isFinite(missionIndex) ? missionIndex : 0));
  const poolLen = CONTINUOUS_MISSION_TEMPLATES.length;
  const cycle = Math.floor(safeIndex / poolLen);
  const template = CONTINUOUS_MISSION_TEMPLATES[safeIndex % poolLen];

  let computedTarget = Math.min(
    template.maxTarget,
    template.baseTarget + cycle * template.targetStepPerCycle
  );
  let rewardTl = template.baseRewardTl + cycle * template.rewardStepPerCycle;

  if (template.kind === 'no_damage_streak') {
    const scaled = computeNoDamageStreakSpec(cycle, context);
    computedTarget = scaled.targetSeconds;
    rewardTl = scaled.rewardTl;
  }

  const target =
    targetOverride !== undefined && Number.isFinite(targetOverride) && targetOverride >= 1
      ? Math.min(500, Math.floor(targetOverride))
      : computedTarget;

  const clampedProgress = Math.max(0, Math.min(target - 1, Math.floor(progress)));

  return {
    missionIndex: safeIndex,
    missionId: `${template.id}_c${cycle}`,
    kind: template.kind,
    title: template.formatTitleTr(target),
    titleEn: template.formatTitleEn(target),
    shortLabel: template.shortLabelTr,
    shortLabelEn: template.shortLabelEn,
    hint: template.hintTr,
    hintEn: template.hintEn,
    progress: clampedProgress,
    target,
    rewardTl,
    totalCompleted: Math.max(0, Math.floor(totalCompleted)),
    totalTlEarned: Math.max(0, Math.floor(totalTlEarned)),
  };
}

/**
 * Re-evaluates dynamic context-scaled mission targets (such as no_damage_streak)
 * when the player levels up or selects a harder arena map.
 */
export function syncContinuousMissionContext(
  state: ContinuousMissionState,
  context: ContinuousMissionContext,
  targetOverride?: number
): ContinuousMissionState {
  if (state.kind !== 'no_damage_streak') return state;
  return buildContinuousMission(
    state.missionIndex,
    state.totalCompleted,
    state.totalTlEarned,
    state.progress,
    targetOverride,
    context
  );
}

/**
 * Pure reducer: advances active continuous mission; when completed, immediately
 * pays Turkish Lira (₺) and seamlessly transitions to the next mission (#N+1)!
 */
export function applyContinuousMissionEvent(
  state: ContinuousMissionState,
  event: ContinuousMissionEvent,
  targetOverride?: number,
  context?: ContinuousMissionContext
): ContinuousMissionAdvanceResult {
  let nextProgress = state.progress;

  switch (event.type) {
    case 'zombie_killed': {
      if (state.kind === 'any_kills') {
        nextProgress += 1;
      } else if (state.kind === 'vehicle_ram_kills' && event.fromVehicleRam) {
        nextProgress += 1;
      } else if (
        state.kind === 'special_zombie_kills' &&
        (event.archetype === 'runner' ||
          event.archetype === 'brute' ||
          event.archetype === 'spitter' ||
          event.archetype === 'boss')
      ) {
        nextProgress += 1;
      } else if (state.kind === 'brute_kills' && event.archetype === 'brute') {
        nextProgress += 1;
      } else if (state.kind === 'runner_kills' && event.archetype === 'runner') {
        nextProgress += 1;
      } else if (state.kind === 'spitter_kills' && event.archetype === 'spitter') {
        nextProgress += 1;
      } else if (state.kind === 'combo_streak') {
        nextProgress = Math.max(nextProgress, event.combo);
      }
      break;
    }
    case 'round_survived': {
      if (state.kind === 'round_survived') {
        nextProgress += 1;
      }
      break;
    }
    case 'chest_opened': {
      if (state.kind === 'surprise_chests') {
        nextProgress += 1;
      }
      break;
    }
    case 'district_discovered': {
      if (state.kind === 'explore_districts') {
        nextProgress = Math.max(nextProgress, event.totalChunks);
      }
      break;
    }
    case 'house_spot_found': {
      if (state.kind === 'house_spots') {
        nextProgress += 1;
      }
      break;
    }
    case 'no_damage_second': {
      if (state.kind === 'no_damage_streak') {
        nextProgress = Math.max(0, Math.floor(event.streakSeconds));
      }
      break;
    }
    case 'no_damage_reset': {
      if (state.kind === 'no_damage_streak') {
        nextProgress = 0;
      }
      break;
    }
  }

  nextProgress = Math.min(state.target, Math.max(0, nextProgress));
  if (nextProgress === state.progress) {
    return {
      state,
      changed: false,
      justCompleted: false,
      completedTitle: null,
      rewardTl: 0,
    };
  }

  if (nextProgress >= state.target) {
    const earned = state.rewardTl;
    const completedTitle = state.title;
    const nextState = buildContinuousMission(
      state.missionIndex + 1,
      state.totalCompleted + 1,
      state.totalTlEarned + earned,
      0,
      targetOverride,
      context
    );
    return {
      state: nextState,
      changed: true,
      justCompleted: true,
      completedTitle,
      rewardTl: earned,
    };
  }

  return {
    state: {
      ...state,
      progress: nextProgress,
    },
    changed: true,
    justCompleted: false,
    completedTitle: null,
    rewardTl: 0,
  };
}

export function loadContinuousMissionState(
  targetOverride?: number,
  context?: ContinuousMissionContext,
  scope?: string
): ContinuousMissionState {
  const fresh = buildContinuousMission(0, 0, 0, 0, targetOverride, context);
  if (typeof window === 'undefined') return fresh;
  try {
    const raw = getScopedStorageItem(CONTINUOUS_MISSION_STORAGE_KEY, scope);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<ContinuousMissionState>;
    if (
      parsed &&
      typeof parsed.missionIndex === 'number' &&
      Number.isFinite(parsed.missionIndex)
    ) {
      return buildContinuousMission(
        parsed.missionIndex,
        typeof parsed.totalCompleted === 'number' ? parsed.totalCompleted : parsed.missionIndex,
        typeof parsed.totalTlEarned === 'number' ? parsed.totalTlEarned : 0,
        typeof parsed.progress === 'number' ? parsed.progress : 0,
        targetOverride,
        context
      );
    }
  } catch {
    // Ignore storage read errors
  }
  return fresh;
}

export function saveContinuousMissionState(
  state: ContinuousMissionState,
  scope?: string
): void {
  if (typeof window === 'undefined') return;
  setScopedStorageItem(CONTINUOUS_MISSION_STORAGE_KEY, JSON.stringify(state), scope);
}
