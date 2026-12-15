import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';

export type SeasonRewardKind = 'coins' | 'tl' | 'boss_cores' | 'badge';

export interface DailyStreakReward {
  day: number; // 1..7
  kind: Exclude<SeasonRewardKind, 'badge'>;
  amount: number;
  labelTr: string;
  labelEn: string;
}

export interface SeasonTierSpec {
  tier: number; // 1..30
  xpRequired: number;
  kind: SeasonRewardKind;
  amount: number;
  labelTr: string;
  labelEn: string;
}

export const CURRENT_SEASON_ID = 'S1_GECE_DEVRIYESI';

export const DAILY_STREAK_REWARDS: readonly DailyStreakReward[] = [
  { day: 1, kind: 'coins', amount: 80, labelTr: '+80 Coin', labelEn: '+80 Coins' },
  { day: 2, kind: 'coins', amount: 140, labelTr: '+140 Coin', labelEn: '+140 Coins' },
  { day: 3, kind: 'tl', amount: 10, labelTr: '+10 TL', labelEn: '+10 TL' },
  { day: 4, kind: 'coins', amount: 220, labelTr: '+220 Coin', labelEn: '+220 Coins' },
  { day: 5, kind: 'boss_cores', amount: 1, labelTr: '+1 Boss Çekirdeği', labelEn: '+1 Boss Core' },
  { day: 6, kind: 'tl', amount: 20, labelTr: '+20 TL', labelEn: '+20 TL' },
  { day: 7, kind: 'boss_cores', amount: 2, labelTr: '+2 Çekirdek & +25 TL', labelEn: '+2 Cores & +25 TL' },
];

export const SEASON_PASS_TIERS: readonly SeasonTierSpec[] = Array.from({ length: 30 }, (_, idx) => {
  const tier = idx + 1;
  const xpRequired = tier * 200 + Math.floor((tier * (tier - 1)) * 12);
  if (tier === 30) {
    return {
      tier,
      xpRequired,
      kind: 'boss_cores',
      amount: 3,
      labelTr: 'Sezon Finali: +3 Boss Çekirdeği',
      labelEn: 'Season Finale: +3 Boss Cores',
    };
  }
  if (tier % 10 === 0) {
    return {
      tier,
      xpRequired,
      kind: 'boss_cores',
      amount: 2,
      labelTr: '+2 Boss Çekirdeği',
      labelEn: '+2 Boss Cores',
    };
  }
  if (tier % 5 === 0) {
    return {
      tier,
      xpRequired,
      kind: 'tl',
      amount: 15 + Math.floor(tier / 5) * 5,
      labelTr: `+${15 + Math.floor(tier / 5) * 5} TL`,
      labelEn: `+${15 + Math.floor(tier / 5) * 5} TL`,
    };
  }
  if (tier % 7 === 0) {
    return {
      tier,
      xpRequired,
      kind: 'badge',
      amount: 1,
      labelTr: `Gece Devriyesi Rozet #${Math.floor(tier / 7)}`,
      labelEn: `Night Patrol Badge #${Math.floor(tier / 7)}`,
    };
  }
  const coinAmt = 75 + tier * 15;
  return {
    tier,
    xpRequired,
    kind: 'coins',
    amount: coinAmt,
    labelTr: `+${coinAmt} Coin`,
    labelEn: `+${coinAmt} Coins`,
  };
});

export interface SeasonPassState {
  seasonId: string;
  xp: number;
  claimedTiers: number[];
  dailyStreak: number; // 0..7
  lastClaimDateUtc: string | null;
  badgesUnlocked: number[];
}

const STORAGE_KEY = 'zomshot_season_pass_v1';

export function getUtcDateKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getPreviousUtcDateKey(nowMs: number = Date.now()): string {
  return getUtcDateKey(nowMs - 86_400_000);
}

export function createInitialSeasonPassState(): SeasonPassState {
  return {
    seasonId: CURRENT_SEASON_ID,
    xp: 0,
    claimedTiers: [],
    dailyStreak: 0,
    lastClaimDateUtc: null,
    badgesUnlocked: [],
  };
}

export function sanitizeSeasonPassState(raw: unknown): SeasonPassState {
  const fallback = createInitialSeasonPassState();
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Record<string, unknown>;
  const seasonId = typeof r.seasonId === 'string' && r.seasonId === CURRENT_SEASON_ID ? r.seasonId : CURRENT_SEASON_ID;
  const xp = typeof r.xp === 'number' && Number.isFinite(r.xp) && r.xp >= 0 ? Math.min(9999999, Math.floor(r.xp)) : 0;
  const claimedTiers = Array.isArray(r.claimedTiers)
    ? Array.from(
        new Set(
          r.claimedTiers
            .filter((t): t is number => typeof t === 'number' && Number.isInteger(t) && t >= 1 && t <= 30)
        )
      ).sort((a, b) => a - b)
    : [];
  const dailyStreak =
    typeof r.dailyStreak === 'number' && Number.isFinite(r.dailyStreak)
      ? Math.max(0, Math.min(7, Math.floor(r.dailyStreak)))
      : 0;
  const lastClaimDateUtc =
    typeof r.lastClaimDateUtc === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.lastClaimDateUtc)
      ? r.lastClaimDateUtc
      : null;
  const badgesUnlocked = Array.isArray(r.badgesUnlocked)
    ? Array.from(new Set(r.badgesUnlocked.filter((b): b is number => typeof b === 'number' && Number.isInteger(b))))
    : [];
  return {
    seasonId,
    xp,
    claimedTiers,
    dailyStreak,
    lastClaimDateUtc,
    badgesUnlocked,
  };
}

export function loadSeasonPassState(): SeasonPassState {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY);
    if (!raw) return createInitialSeasonPassState();
    return sanitizeSeasonPassState(JSON.parse(raw));
  } catch {
    return createInitialSeasonPassState();
  }
}

export function saveSeasonPassState(state: SeasonPassState): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(sanitizeSeasonPassState(state)));
  } catch {
    // ignore
  }
}

export function addSeasonXp(state: SeasonPassState, xpAmount: number): SeasonPassState {
  if (!Number.isFinite(xpAmount) || xpAmount <= 0) return state;
  return {
    ...state,
    xp: Math.min(9999999, state.xp + Math.floor(xpAmount)),
  };
}

export function getCurrentSeasonTier(xp: number): number {
  let tier = 0;
  for (const spec of SEASON_PASS_TIERS) {
    if (xp >= spec.xpRequired) {
      tier = spec.tier;
    } else {
      break;
    }
  }
  return tier;
}

export function canClaimDailyReward(state: SeasonPassState, nowMs: number = Date.now()): boolean {
  const today = getUtcDateKey(nowMs);
  return state.lastClaimDateUtc !== today;
}

export function getNextDailyStreakDay(state: SeasonPassState, nowMs: number = Date.now()): number {
  const today = getUtcDateKey(nowMs);
  if (state.lastClaimDateUtc === today) {
    return Math.max(1, state.dailyStreak);
  }
  const yesterday = getPreviousUtcDateKey(nowMs);
  if (state.lastClaimDateUtc === yesterday) {
    return state.dailyStreak >= 7 ? 1 : state.dailyStreak + 1;
  }
  return 1;
}

export function claimDailyLoginReward(
  state: SeasonPassState,
  nowMs: number = Date.now()
): {
  ok: boolean;
  nextState: SeasonPassState;
  coinsAwarded: number;
  tlAwarded: number;
  coresAwarded: number;
  dayClaimed: number;
} {
  if (!canClaimDailyReward(state, nowMs)) {
    return {
      ok: false,
      nextState: state,
      coinsAwarded: 0,
      tlAwarded: 0,
      coresAwarded: 0,
      dayClaimed: state.dailyStreak,
    };
  }
  const day = getNextDailyStreakDay(state, nowMs);
  const spec = DAILY_STREAK_REWARDS[day - 1] ?? DAILY_STREAK_REWARDS[0];
  let coinsAwarded = 0;
  let tlAwarded = 0;
  let coresAwarded = 0;
  if (spec.kind === 'coins') coinsAwarded = spec.amount;
  if (spec.kind === 'tl') tlAwarded = spec.amount;
  if (spec.kind === 'boss_cores') {
    coresAwarded = spec.amount;
    if (day === 7) tlAwarded = 25;
  }
  const today = getUtcDateKey(nowMs);
  return {
    ok: true,
    nextState: {
      ...state,
      dailyStreak: day,
      lastClaimDateUtc: today,
      xp: state.xp + 120,
    },
    coinsAwarded,
    tlAwarded,
    coresAwarded,
    dayClaimed: day,
  };
}

export function claimSeasonTierReward(
  state: SeasonPassState,
  tier: number
): {
  ok: boolean;
  nextState: SeasonPassState;
  coinsAwarded: number;
  tlAwarded: number;
  coresAwarded: number;
  badgeUnlocked: boolean;
} {
  const spec = SEASON_PASS_TIERS.find((t) => t.tier === tier);
  if (!spec) {
    return { ok: false, nextState: state, coinsAwarded: 0, tlAwarded: 0, coresAwarded: 0, badgeUnlocked: false };
  }
  const unlockedTier = getCurrentSeasonTier(state.xp);
  if (tier > unlockedTier || state.claimedTiers.includes(tier)) {
    return { ok: false, nextState: state, coinsAwarded: 0, tlAwarded: 0, coresAwarded: 0, badgeUnlocked: false };
  }
  const nextClaimed = [...state.claimedTiers, tier].sort((a, b) => a - b);
  const nextBadges =
    spec.kind === 'badge'
      ? Array.from(new Set([...state.badgesUnlocked, tier]))
      : state.badgesUnlocked;
  return {
    ok: true,
    nextState: {
      ...state,
      claimedTiers: nextClaimed,
      badgesUnlocked: nextBadges,
    },
    coinsAwarded: spec.kind === 'coins' ? spec.amount : 0,
    tlAwarded: spec.kind === 'tl' ? spec.amount : 0,
    coresAwarded: spec.kind === 'boss_cores' ? spec.amount : 0,
    badgeUnlocked: spec.kind === 'badge',
  };
}

export function countClaimableSeasonRewards(state: SeasonPassState, nowMs: number = Date.now()): number {
  const currentTier = getCurrentSeasonTier(state.xp);
  let claimable = canClaimDailyReward(state, nowMs) ? 1 : 0;
  for (let t = 1; t <= currentTier; t++) {
    if (!state.claimedTiers.includes(t)) claimable += 1;
  }
  return claimable;
}
