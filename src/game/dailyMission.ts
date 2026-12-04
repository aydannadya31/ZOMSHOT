import { isShotgunHunter } from './rules';
import type { HunterId, ZombieArchetype } from './types';

export type DailyMissionKind =
  | 'shotgun_kills'
  | 'rifle_kills'
  | 'firearm_kills'
  | 'flawless_rounds'
  | 'vehicle_ram_kills'
  | 'special_zombie_kills'
  | 'brute_kills'
  | 'surprise_chests'
  | 'combo_streak'
  | 'explore_districts';

export interface DailyMissionDefinition {
  id: string;
  kind: DailyMissionKind;
  title: string;
  shortLabel: string;
  hint: string;
  target: number;
  rewardCoins: number;
}

export interface DailyMissionState {
  dateKey: string; // Local calendar YYYY-MM-DD
  missionId: string;
  kind: DailyMissionKind;
  title: string;
  shortLabel: string;
  hint: string;
  progress: number;
  target: number;
  rewardCoins: number;
  completed: boolean;
  claimed: boolean;
}

export type DailyMissionEvent =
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
    };

export interface DailyMissionAdvanceResult {
  state: DailyMissionState;
  changed: boolean;
  justCompleted: boolean;
  rewardCoins: number;
}

export const DAILY_MISSION_STORAGE_KEY = 'zomshot_daily_mission_v1';

export const DAILY_MISSION_POOL: readonly DailyMissionDefinition[] = [
  {
    id: 'shotgun_kills_50',
    kind: 'shotgun_kills',
    title: 'Pompalı Tüfek ile 50 zombi öldür',
    shortLabel: 'Pompalı Avı',
    hint: 'Erkek Avcı (Pompalı) ile zombileri vur',
    target: 50,
    rewardCoins: 160,
  },
  {
    id: 'flawless_rounds_3',
    kind: 'flawless_rounds',
    title: 'Hasar almadan 3 tur hayatta kal',
    shortLabel: 'Hasarsız Tur',
    hint: 'Can veya kalkan kaybetmeden 3 tur tamamla',
    target: 3,
    rewardCoins: 240,
  },
  {
    id: 'rifle_kills_50',
    kind: 'rifle_kills',
    title: 'Keskin Nişancı ile 50 zombi öldür',
    shortLabel: 'Nişancı Avı',
    hint: 'Bayan Avcı (Keskin Tüfek) ile zombileri vur',
    target: 50,
    rewardCoins: 160,
  },
  {
    id: 'vehicle_ram_20',
    kind: 'vehicle_ram_kills',
    title: 'Araçla çarparak 20 zombi ez',
    shortLabel: 'Araçla Ezme',
    hint: 'Caddedeki arabalara binip zombilere çarp',
    target: 20,
    rewardCoins: 180,
  },
  {
    id: 'special_zombies_15',
    kind: 'special_zombie_kills',
    title: '15 özel zombi (Hızlı, Zırhlı veya Asitçi) avla',
    shortLabel: 'Özel Zombi Avı',
    hint: 'Koşucu, Zırhlı Dev veya Asitçi yok et',
    target: 15,
    rewardCoins: 175,
  },
  {
    id: 'surprise_chests_4',
    kind: 'surprise_chests',
    title: 'Şehirde 4 sürpriz sandık aç',
    shortLabel: 'Sandık Avcısı',
    hint: 'Altın parıltılı sürpriz sandıkları topla',
    target: 4,
    rewardCoins: 150,
  },
  {
    id: 'combo_streak_12',
    kind: 'combo_streak',
    title: 'Tek seferde 12 kombo serisine ulaş',
    shortLabel: 'Kombo Ustası',
    hint: 'Zombileri peş peşe hızlıca indirerek kombo yap',
    target: 12,
    rewardCoins: 190,
  },
  {
    id: 'firearm_kills_60',
    kind: 'firearm_kills',
    title: 'Silahınla toplam 60 zombi yok et',
    shortLabel: 'Atış Poligonu',
    hint: 'Herhangi bir avcı silahıyla zombileri vur',
    target: 60,
    rewardCoins: 170,
  },
  {
    id: 'explore_districts_8',
    kind: 'explore_districts',
    title: 'Şehirde 8 farklı bölge keşfet',
    shortLabel: 'Şehir Kaşifi',
    hint: 'Yeni mahallelere ilerleyerek haritayı genişlet',
    target: 8,
    rewardCoins: 140,
  },
  {
    id: 'brute_kills_8',
    kind: 'brute_kills',
    title: '8 Zırhlı Dev zombiyi devir',
    shortLabel: 'Dev Avcısı',
    hint: 'Zırhlı Dev zombileri ateş veya araçla indir',
    target: 8,
    rewardCoins: 210,
  },
];

/**
 * Formats a Date into a local calendar YYYY-MM-DD key so missions rotate at local midnight.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses YYYY-MM-DD into a deterministic integer day index (days since 1970-01-01 UTC).
 */
export function dateKeyToDayNumber(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return 0;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day);
  return Math.floor(utcMs / 86_400_000);
}

/**
 * Deterministically picks one unique mission for a given calendar date.
 * Uses a coprime stride (3 vs pool length 10) so consecutive days never repeat
 * and every mission in the pool appears once every 10 days.
 */
export function getDailyMissionForDate(
  dateKey: string,
  missionIdOverride?: string,
  targetOverride?: number
): DailyMissionDefinition {
  let base: DailyMissionDefinition | undefined;
  if (missionIdOverride) {
    base = DAILY_MISSION_POOL.find((m) => m.id === missionIdOverride);
  }
  if (!base) {
    const dayNum = dateKeyToDayNumber(dateKey);
    const poolLen = DAILY_MISSION_POOL.length;
    // Stride 3 is coprime with 10 -> guaranteed full non-repeating cycle
    const idx = (((dayNum * 3 + 7) % poolLen) + poolLen) % poolLen;
    base = DAILY_MISSION_POOL[idx];
  }
  if (
    targetOverride !== undefined &&
    Number.isFinite(targetOverride) &&
    targetOverride >= 1 &&
    targetOverride <= 500
  ) {
    return {
      ...base,
      target: Math.floor(targetOverride),
    };
  }
  return base;
}

export function createDailyMissionState(
  dateKey: string,
  missionIdOverride?: string,
  targetOverride?: number
): DailyMissionState {
  const def = getDailyMissionForDate(dateKey, missionIdOverride, targetOverride);
  return {
    dateKey,
    missionId: def.id,
    kind: def.kind,
    title: def.title,
    shortLabel: def.shortLabel,
    hint: def.hint,
    progress: 0,
    target: def.target,
    rewardCoins: def.rewardCoins,
    completed: false,
    claimed: false,
  };
}

/**
 * Pure reducer that applies a gameplay event to the current daily mission state.
 * Awards bonus coins exactly once on the transition from incomplete -> complete.
 */
export function applyDailyMissionEvent(
  state: DailyMissionState,
  event: DailyMissionEvent
): DailyMissionAdvanceResult {
  if (state.completed) {
    return { state, changed: false, justCompleted: false, rewardCoins: 0 };
  }

  let nextProgress = state.progress;

  switch (event.type) {
    case 'zombie_killed': {
      if (state.kind === 'shotgun_kills' && !event.fromVehicleRam && isShotgunHunter(event.hunterId)) {
        nextProgress += 1;
      } else if (state.kind === 'rifle_kills' && !event.fromVehicleRam && !isShotgunHunter(event.hunterId)) {
        nextProgress += 1;
      } else if (state.kind === 'firearm_kills' && !event.fromVehicleRam) {
        nextProgress += 1;
      } else if (state.kind === 'vehicle_ram_kills' && event.fromVehicleRam) {
        nextProgress += 1;
      } else if (
        state.kind === 'special_zombie_kills' &&
        (event.archetype === 'runner' || event.archetype === 'brute' || event.archetype === 'spitter')
      ) {
        nextProgress += 1;
      } else if (state.kind === 'brute_kills' && event.archetype === 'brute') {
        nextProgress += 1;
      } else if (state.kind === 'combo_streak') {
        nextProgress = Math.max(nextProgress, event.combo);
      }
      break;
    }
    case 'round_survived': {
      if (state.kind === 'flawless_rounds' && !event.tookDamage) {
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
  }

  nextProgress = Math.min(state.target, Math.max(0, nextProgress));
  if (nextProgress === state.progress) {
    return { state, changed: false, justCompleted: false, rewardCoins: 0 };
  }

  const justCompleted = nextProgress >= state.target;
  const nextState: DailyMissionState = {
    ...state,
    progress: nextProgress,
    completed: justCompleted,
    claimed: justCompleted ? true : state.claimed,
  };

  return {
    state: nextState,
    changed: true,
    justCompleted,
    rewardCoins: justCompleted ? state.rewardCoins : 0,
  };
}

/**
 * Formats remaining time until local midnight when tomorrow's unique mission activates.
 */
export function formatTimeUntilNextDailyReset(now: Date = new Date()): string {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  return `${String(hours).padStart(2, '0')}s ${String(mins).padStart(2, '0')}dk`;
}

/**
 * Loads today's mission progress from localStorage, automatically rolling over
 * to a fresh mission when the calendar date changes.
 */
export function loadDailyMissionState(
  dateKey: string = getLocalDateKey(),
  missionIdOverride?: string,
  targetOverride?: number
): DailyMissionState {
  const fresh = createDailyMissionState(dateKey, missionIdOverride, targetOverride);
  if (typeof window === 'undefined') return fresh;

  try {
    const raw = window.localStorage.getItem(DAILY_MISSION_STORAGE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<DailyMissionState>;
    if (
      parsed &&
      parsed.dateKey === fresh.dateKey &&
      parsed.missionId === fresh.missionId &&
      typeof parsed.progress === 'number' &&
      Number.isFinite(parsed.progress)
    ) {
      const clampedProgress = Math.max(0, Math.min(fresh.target, Math.floor(parsed.progress)));
      const completed = Boolean(parsed.completed) || clampedProgress >= fresh.target;
      return {
        ...fresh,
        progress: completed ? fresh.target : clampedProgress,
        completed,
        claimed: completed ? Boolean(parsed.claimed ?? true) : false,
      };
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }

  return fresh;
}

export function saveDailyMissionState(state: DailyMissionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_MISSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}
