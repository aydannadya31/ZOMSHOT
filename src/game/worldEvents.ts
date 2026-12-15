export type WorldEventKind = 'airdrop' | 'radiation_zone' | 'convoy_rescue';

export interface ActiveWorldEvent {
  id: number;
  kind: WorldEventKind;
  x: number;
  y: number;
  radius: number;
  progress: number; // 0..1 capture/escort progress
  timeRemaining: number;
  totalDuration: number;
  titleTr: string;
  titleEn: string;
  rewardCoins: number;
  rewardMaterials: number;
  rewardScore: number;
  completed: boolean;
}

export interface WorldEventRuntimeState {
  activeEvent: ActiveWorldEvent | null;
  cooldownRemaining: number;
  eventCounter: number;
}

export const WORLD_EVENT_COOLDOWN_SEC = 44;

export function createInitialWorldEventState(): WorldEventRuntimeState {
  return {
    activeEvent: null,
    cooldownRemaining: 28, // first event appears ~28s into a run
    eventCounter: 0,
  };
}

export function spawnNextWorldEvent(
  counter: number,
  playerX: number,
  playerY: number,
  angleSeed: number
): ActiveWorldEvent {
  const kinds: WorldEventKind[] = ['airdrop', 'convoy_rescue', 'radiation_zone'];
  const kind = kinds[Math.abs(counter) % kinds.length];
  const dist = kind === 'radiation_zone' ? 240 : 390;
  const x = Math.round(playerX + Math.cos(angleSeed) * dist);
  const y = Math.round(playerY + Math.sin(angleSeed) * dist);

  if (kind === 'airdrop') {
    return {
      id: counter + 1,
      kind,
      x,
      y,
      radius: 86,
      progress: 0,
      timeRemaining: 35,
      totalDuration: 35,
      titleTr: 'Askeri Hava İkmal Sandığı',
      titleEn: 'Military Airdrop Crate',
      rewardCoins: 175,
      rewardMaterials: 2,
      rewardScore: 420,
      completed: false,
    };
  }
  if (kind === 'convoy_rescue') {
    return {
      id: counter + 1,
      kind,
      x,
      y,
      radius: 118,
      progress: 0,
      timeRemaining: 38,
      totalDuration: 38,
      titleTr: 'Zırhlı Konvoy Koruması',
      titleEn: 'Armored Convoy Escort',
      rewardCoins: 210,
      rewardMaterials: 3,
      rewardScore: 550,
      completed: false,
    };
  }
  return {
    id: counter + 1,
    kind,
    x,
    y,
    radius: 210,
    progress: 0,
    timeRemaining: 24,
    totalDuration: 24,
    titleTr: 'Radyasyon Bölgesi (2× Puan)',
    titleEn: 'Radiation Zone (2× Score)',
    rewardCoins: 140,
    rewardMaterials: 1,
    rewardScore: 480,
    completed: false,
  };
}

export interface WorldEventStepResult {
  next: WorldEventRuntimeState;
  justSpawned: ActiveWorldEvent | null;
  justCompleted: ActiveWorldEvent | null;
  playerInsideRadiation: boolean;
}

export function stepWorldEvents(
  state: WorldEventRuntimeState,
  playerX: number,
  playerY: number,
  dt: number,
  allowSpawning: boolean
): WorldEventStepResult {
  const safeDt = Math.max(0, dt);

  if (!state.activeEvent) {
    if (!allowSpawning) {
      return {
        next: state,
        justSpawned: null,
        justCompleted: null,
        playerInsideRadiation: false,
      };
    }
    const nextCd = state.cooldownRemaining - safeDt;
    if (nextCd > 0) {
      return {
        next: { ...state, cooldownRemaining: nextCd },
        justSpawned: null,
        justCompleted: null,
        playerInsideRadiation: false,
      };
    }
    const angle = ((state.eventCounter * 137.5) % 360) * (Math.PI / 180);
    const spawned = spawnNextWorldEvent(state.eventCounter, playerX, playerY, angle);
    return {
      next: {
        activeEvent: spawned,
        cooldownRemaining: WORLD_EVENT_COOLDOWN_SEC,
        eventCounter: state.eventCounter + 1,
      },
      justSpawned: spawned,
      justCompleted: null,
      playerInsideRadiation: false,
    };
  }

  const ev = state.activeEvent;
  const dist = Math.hypot(playerX - ev.x, playerY - ev.y);
  const inside = dist <= ev.radius;
  const nextRem = Math.max(0, ev.timeRemaining - safeDt);

  if (ev.kind === 'airdrop') {
    const nextProg = inside ? Math.min(1, ev.progress + safeDt / 2.6) : ev.progress;
    if (nextProg >= 1) {
      const done: ActiveWorldEvent = { ...ev, progress: 1, completed: true };
      return {
        next: { ...state, activeEvent: null, cooldownRemaining: WORLD_EVENT_COOLDOWN_SEC },
        justSpawned: null,
        justCompleted: done,
        playerInsideRadiation: false,
      };
    }
    if (nextRem <= 0) {
      return {
        next: { ...state, activeEvent: null, cooldownRemaining: WORLD_EVENT_COOLDOWN_SEC },
        justSpawned: null,
        justCompleted: null,
        playerInsideRadiation: false,
      };
    }
    return {
      next: { ...state, activeEvent: { ...ev, progress: nextProg, timeRemaining: nextRem } },
      justSpawned: null,
      justCompleted: null,
      playerInsideRadiation: false,
    };
  }

  if (ev.kind === 'convoy_rescue') {
    const nextProg = inside ? Math.min(1, ev.progress + safeDt / 12) : ev.progress;
    if (nextProg >= 1) {
      const done: ActiveWorldEvent = { ...ev, progress: 1, completed: true };
      return {
        next: { ...state, activeEvent: null, cooldownRemaining: WORLD_EVENT_COOLDOWN_SEC },
        justSpawned: null,
        justCompleted: done,
        playerInsideRadiation: false,
      };
    }
    if (nextRem <= 0) {
      return {
        next: { ...state, activeEvent: null, cooldownRemaining: WORLD_EVENT_COOLDOWN_SEC },
        justSpawned: null,
        justCompleted: null,
        playerInsideRadiation: false,
      };
    }
    return {
      next: { ...state, activeEvent: { ...ev, progress: nextProg, timeRemaining: nextRem } },
      justSpawned: null,
      justCompleted: null,
      playerInsideRadiation: false,
    };
  }

  // radiation_zone shrinks slowly over time; staying inside charges risk-reward bonus
  const shrinkFrac = Math.max(0.45, nextRem / Math.max(1, ev.totalDuration));
  const currentRadius = Math.round(210 * shrinkFrac);
  const insideRad = dist <= currentRadius;
  const nextProg = insideRad ? Math.min(1, ev.progress + safeDt / 10) : ev.progress;
  if (nextProg >= 1) {
    const done: ActiveWorldEvent = { ...ev, progress: 1, completed: true };
    return {
      next: { ...state, activeEvent: null, cooldownRemaining: WORLD_EVENT_COOLDOWN_SEC },
      justSpawned: null,
      justCompleted: done,
      playerInsideRadiation: insideRad,
    };
  }
  if (nextRem <= 0) {
    return {
      next: { ...state, activeEvent: null, cooldownRemaining: WORLD_EVENT_COOLDOWN_SEC },
      justSpawned: null,
      justCompleted: null,
      playerInsideRadiation: false,
    };
  }
  return {
    next: {
      ...state,
      activeEvent: { ...ev, radius: currentRadius, progress: nextProg, timeRemaining: nextRem },
    },
    justSpawned: null,
    justCompleted: null,
    playerInsideRadiation: insideRad,
  };
}
