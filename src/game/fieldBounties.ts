export type FieldBountyKind =
  | 'melee_kills'
  | 'no_damage_survive'
  | 'speed_kills'
  | 'vehicle_kills'
  | 'elemental_kills';

export interface ActiveFieldBounty {
  id: number;
  kind: FieldBountyKind;
  titleTr: string;
  titleEn: string;
  progress: number;
  target: number;
  timeRemaining: number;
  totalDuration: number;
  rewardTl: number;
  rewardCoins: number;
  rewardMaterials: number;
  completed: boolean;
}

export interface FieldBountyRuntimeState {
  activeBounty: ActiveFieldBounty | null;
  cooldownRemaining: number;
  completedCount: number;
  counter: number;
}

export const FIELD_BOUNTY_COOLDOWN_SEC = 36;

export function createInitialFieldBountyState(): FieldBountyRuntimeState {
  return {
    activeBounty: null,
    cooldownRemaining: 18,
    completedCount: 0,
    counter: 0,
  };
}

export function spawnFieldBounty(counter: number): ActiveFieldBounty {
  const templates: Array<Omit<ActiveFieldBounty, 'id' | 'progress' | 'completed'>> = [
    {
      kind: 'melee_kills',
      titleTr: 'Yakın Dövüş (F) ile 6 zombi indir',
      titleEn: 'Eliminate 6 zombies with Melee (F)',
      target: 6,
      timeRemaining: 42,
      totalDuration: 42,
      rewardTl: 8,
      rewardCoins: 160,
      rewardMaterials: 2,
    },
    {
      kind: 'no_damage_survive',
      titleTr: '28 saniye hasar almadan dayan',
      titleEn: 'Survive 28s without taking damage',
      target: 28,
      timeRemaining: 36,
      totalDuration: 36,
      rewardTl: 10,
      rewardCoins: 190,
      rewardMaterials: 2,
    },
    {
      kind: 'speed_kills',
      titleTr: '30 saniyede 20 zombi avla',
      titleEn: 'Hunt 20 zombies within 30 seconds',
      target: 20,
      timeRemaining: 30,
      totalDuration: 30,
      rewardTl: 9,
      rewardCoins: 180,
      rewardMaterials: 2,
    },
    {
      kind: 'elemental_kills',
      titleTr: 'Elemental/Kritik atışla 12 zombi indir',
      titleEn: 'Score 12 Elemental or Crit kills',
      target: 12,
      timeRemaining: 40,
      totalDuration: 40,
      rewardTl: 11,
      rewardCoins: 210,
      rewardMaterials: 3,
    },
    {
      kind: 'vehicle_kills',
      titleTr: 'Araç veya patlayıcıyla 8 zombi ez',
      titleEn: 'Eliminate 8 zombies with vehicles or blasts',
      target: 8,
      timeRemaining: 45,
      totalDuration: 45,
      rewardTl: 12,
      rewardCoins: 220,
      rewardMaterials: 3,
    },
  ];
  const tpl = templates[Math.abs(counter) % templates.length];
  return {
    id: counter + 1,
    ...tpl,
    progress: 0,
    completed: false,
  };
}

export function stepFieldBountyTimer(
  state: FieldBountyRuntimeState,
  dt: number,
  allowSpawning: boolean
): {
  next: FieldBountyRuntimeState;
  justSpawned: ActiveFieldBounty | null;
  justCompleted: ActiveFieldBounty | null;
  justExpired: boolean;
} {
  const safeDt = Math.max(0, dt);
  if (!state.activeBounty) {
    if (!allowSpawning) {
      return { next: state, justSpawned: null, justCompleted: null, justExpired: false };
    }
    const cd = state.cooldownRemaining - safeDt;
    if (cd > 0) {
      return {
        next: { ...state, cooldownRemaining: cd },
        justSpawned: null,
        justCompleted: null,
        justExpired: false,
      };
    }
    const spawned = spawnFieldBounty(state.counter);
    return {
      next: {
        ...state,
        activeBounty: spawned,
        cooldownRemaining: FIELD_BOUNTY_COOLDOWN_SEC,
        counter: state.counter + 1,
      },
      justSpawned: spawned,
      justCompleted: null,
      justExpired: false,
    };
  }

  const b = state.activeBounty;
  const nextRem = Math.max(0, b.timeRemaining - safeDt);
  let nextProg = b.progress;
  if (b.kind === 'no_damage_survive') {
    nextProg = Math.min(b.target, b.progress + safeDt);
    if (nextProg >= b.target) {
      const done: ActiveFieldBounty = { ...b, progress: b.target, completed: true };
      return {
        next: {
          ...state,
          activeBounty: null,
          cooldownRemaining: FIELD_BOUNTY_COOLDOWN_SEC,
          completedCount: state.completedCount + 1,
        },
        justSpawned: null,
        justCompleted: done,
        justExpired: false,
      };
    }
  }
  if (nextRem <= 0) {
    return {
      next: {
        ...state,
        activeBounty: null,
        cooldownRemaining: FIELD_BOUNTY_COOLDOWN_SEC,
      },
      justSpawned: null,
      justCompleted: null,
      justExpired: true,
    };
  }
  return {
    next: {
      ...state,
      activeBounty: { ...b, progress: nextProg, timeRemaining: nextRem },
    },
    justSpawned: null,
    justCompleted: null,
    justExpired: false,
  };
}

export function recordFieldBountyProgress(
  state: FieldBountyRuntimeState,
  event: 'melee_kill' | 'any_kill' | 'vehicle_or_blast_kill' | 'elemental_or_crit_kill' | 'player_damaged',
  amount = 1
): {
  next: FieldBountyRuntimeState;
  justCompleted: ActiveFieldBounty | null;
} {
  const b = state.activeBounty;
  if (!b) return { next: state, justCompleted: null };

  if (event === 'player_damaged') {
    if (b.kind === 'no_damage_survive') {
      return {
        next: { ...state, activeBounty: { ...b, progress: 0 } },
        justCompleted: null,
      };
    }
    return { next: state, justCompleted: null };
  }

  const matches =
    (b.kind === 'melee_kills' && event === 'melee_kill') ||
    (b.kind === 'speed_kills' && event === 'any_kill') ||
    (b.kind === 'vehicle_kills' && event === 'vehicle_or_blast_kill') ||
    (b.kind === 'elemental_kills' && event === 'elemental_or_crit_kill');

  if (!matches) return { next: state, justCompleted: null };

  const nextProg = Math.min(b.target, b.progress + Math.max(1, amount));
  if (nextProg >= b.target) {
    const done: ActiveFieldBounty = { ...b, progress: b.target, completed: true };
    return {
      next: {
        ...state,
        activeBounty: null,
        cooldownRemaining: FIELD_BOUNTY_COOLDOWN_SEC,
        completedCount: state.completedCount + 1,
      },
      justCompleted: done,
    };
  }
  return {
    next: {
      ...state,
      activeBounty: { ...b, progress: nextProg },
    },
    justCompleted: null,
  };
}
