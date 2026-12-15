import type { GameMapId } from './maps';

export const BOSS_RUSH_SEQUENCE: readonly GameMapId[] = [
  'standard',
  'industrial_foundry',
  'toxic_harbor',
  'frozen_outpost',
  'crimson_desert',
  'obsidian_citadel',
  'ancient_jungle',
  'cursed_swamp',
  'sunken_temple',
  'crystal_cavern',
  'meteor_crater',
];

export const BOSS_RUSH_REWARD_TL = 40;
export const BOSS_RUSH_REWARD_CORES = 3;
export const BOSS_RUSH_REWARD_SCORE = 5000;

export interface BossRushState {
  active: boolean;
  bossIndex: number; // 0..10
  totalBosses: number;
  elapsedSec: number;
  defeatedCount: number;
  completed: boolean;
  currentMapId: GameMapId;
  nextSpawnDelaySec: number;
}

export function createInitialBossRushState(active: boolean): BossRushState {
  return {
    active,
    bossIndex: 0,
    totalBosses: BOSS_RUSH_SEQUENCE.length,
    elapsedSec: 0,
    defeatedCount: 0,
    completed: false,
    currentMapId: BOSS_RUSH_SEQUENCE[0],
    nextSpawnDelaySec: active ? 2.5 : 0,
  };
}

export function stepBossRushTimer(state: BossRushState, dt: number): {
  state: BossRushState;
  shouldSpawnBossNow: boolean;
} {
  if (!state.active || state.completed) {
    return { state, shouldSpawnBossNow: false };
  }
  const nextElapsed = state.elapsedSec + Math.max(0, dt);
  if (state.nextSpawnDelaySec > 0) {
    const remaining = Math.max(0, state.nextSpawnDelaySec - dt);
    return {
      state: {
        ...state,
        elapsedSec: nextElapsed,
        nextSpawnDelaySec: remaining,
      },
      shouldSpawnBossNow: remaining === 0,
    };
  }
  return {
    state: {
      ...state,
      elapsedSec: nextElapsed,
    },
    shouldSpawnBossNow: false,
  };
}

export function advanceBossRushOnKill(state: BossRushState): {
  state: BossRushState;
  justCompletedAll: boolean;
  nextMapId: GameMapId | null;
} {
  if (!state.active || state.completed) {
    return { state, justCompletedAll: false, nextMapId: null };
  }
  const defeatedCount = state.defeatedCount + 1;
  if (defeatedCount >= state.totalBosses) {
    return {
      state: {
        ...state,
        defeatedCount,
        completed: true,
        nextSpawnDelaySec: 0,
      },
      justCompletedAll: true,
      nextMapId: null,
    };
  }
  const nextIndex = defeatedCount;
  const nextMapId = BOSS_RUSH_SEQUENCE[nextIndex] ?? 'meteor_crater';
  return {
    state: {
      ...state,
      bossIndex: nextIndex,
      defeatedCount,
      currentMapId: nextMapId,
      nextSpawnDelaySec: 3.0,
    },
    justCompletedAll: false,
    nextMapId,
  };
}

export function formatBossRushClock(elapsedSec: number): string {
  const safe = Math.max(0, Math.floor(elapsedSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
