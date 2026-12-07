import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';

export const MAX_ACCOUNT_LEVEL = Number.POSITIVE_INFINITY;
export const MAX_ACCOUNT_LEVEL_STORAGE_GUARD = 1_000_000;
export const MAX_SCORE_POINTS = 1_000_000_000;
export const MAX_DEVELOPMENT_SCORE = 100_000_000;
export const MAX_RANKING_SCORE = 1_100_000_000;
export const BASE_ACCOUNT_LEVEL_COST = 10_000;
export const ACCOUNT_LEVEL_COST_GROWTH = 1.13;
export const POST_50_LEVEL_COST_STEP = 250_000;
export const MAX_SINGLE_LEVEL_COST = 50_000_000;
export const ACCOUNT_PROGRESSION_STORAGE_KEY = 'zomshot_account_progression_v1';

const LEVEL_50_BASE_COST = Math.round(
  BASE_ACCOUNT_LEVEL_COST * Math.pow(ACCOUNT_LEVEL_COST_GROWTH, 49)
);

export interface AccountProgressionState {
  scorePoints: number; // Spendable score balance (increases on runs, decreases when buying levels)
  accountLevel: number; // Permanent purchased hunter level (1..∞, unlimited)
  totalScoreSpent: number; // Cumulative score spent on permanent levels
}

export interface AccountLevelBonus {
  accountLevel: number;
  bonusLevels: number;
  bonusMaxHp: number;
  bonusMaxShield: number;
  bonusDamagePct: number; // e.g., 4 => +4% weapon damage
  bonusSpeedPct: number; // e.g., 1.5 => +1.5% movement speed
  startingCoins: number;
  bonusStartingMaterials: number;
  bonusArmor: number; // fraction [0..0.35] added to passive damage reduction
}

export interface LeaderboardRankingInput {
  scorePoints: number;
  achievementsCount: number;
  accountLevel: number;
  highestRound: number;
  unlockedMapsCount: number;
}

export interface LeaderboardRankingBreakdown {
  rankingScore: number;
  pointsScore: number;
  developmentScore: number;
  achievementScore: number;
}

export interface RankableLeaderboardEntry {
  uid: string;
  displayName: string;
  scorePoints: number;
  bestScore: number;
  accountLevel: number;
  achievementsCount: number;
  developmentScore: number;
  rankingScore: number;
}

function clampInt(val: unknown, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function sanitizeAccountLevel(val: unknown): number {
  return clampInt(val, 1, MAX_ACCOUNT_LEVEL_STORAGE_GUARD);
}

export function createInitialAccountProgression(initialScorePoints = 0): AccountProgressionState {
  return {
    scorePoints: clampInt(initialScorePoints, 0, MAX_SCORE_POINTS),
    accountLevel: 1,
    totalScoreSpent: 0,
  };
}

export function sanitizeAccountProgression(
  raw: unknown,
  fallbackScorePoints = 0
): AccountProgressionState {
  if (!raw || typeof raw !== 'object') {
    return createInitialAccountProgression(fallbackScorePoints);
  }
  const r = raw as Record<string, unknown>;
  const hasScorePoints = r.scorePoints !== undefined && r.scorePoints !== null;
  return {
    scorePoints: clampInt(hasScorePoints ? r.scorePoints : fallbackScorePoints, 0, MAX_SCORE_POINTS),
    accountLevel: sanitizeAccountLevel(r.accountLevel ?? 1),
    totalScoreSpent: clampInt(r.totalScoreSpent ?? 0, 0, MAX_SCORE_POINTS),
  };
}

/**
 * Progressive point cost to purchase the next permanent account level (unlimited).
 * Starts at 10,000 points (Lv.1 -> Lv.2) and increases by +13% per level through Lv.50,
 * then continues linearly (+250,000 per level, capped at 50,000,000) so unlimited levels
 * remain reachable and never overflow.
 */
export function getNextAccountLevelCost(currentLevel: number): number {
  const lv = sanitizeAccountLevel(currentLevel);
  if (lv <= 50) {
    return Math.round(BASE_ACCOUNT_LEVEL_COST * Math.pow(ACCOUNT_LEVEL_COST_GROWTH, lv - 1));
  }
  const extraLevels = lv - 50;
  return Math.min(MAX_SINGLE_LEVEL_COST, LEVEL_50_BASE_COST + extraLevels * POST_50_LEVEL_COST_STEP);
}

/**
 * Separate permanent starting advantage granted by purchased Account Levels (unlimited).
 * Always applied on top of (and completely separate from) in-game W/H/S/A upgrades.
 */
export function computeAccountLevelBonus(accountLevel: number): AccountLevelBonus {
  const lv = sanitizeAccountLevel(accountLevel);
  const bonusLevels = Math.max(0, lv - 1);
  const damagePct =
    bonusLevels <= 30
      ? bonusLevels * 4
      : Math.min(10_000, 120 + (bonusLevels - 30) * 2);
  return {
    accountLevel: lv,
    bonusLevels,
    bonusMaxHp: Math.min(500_000, bonusLevels * 12),
    bonusMaxShield: Math.min(500_000, bonusLevels * 8),
    bonusDamagePct: damagePct,
    bonusSpeedPct: Math.min(45, Number((bonusLevels * 1.5).toFixed(1))),
    startingCoins: Math.min(1_000_000, bonusLevels * 15),
    bonusStartingMaterials: Math.min(20, Math.floor(bonusLevels / 3)),
    bonusArmor: Math.min(0.35, Number((bonusLevels * 0.008).toFixed(3))),
  };
}

/**
 * Credits earned run score points into the player's spendable score pool.
 */
export function creditScorePoints(
  state: AccountProgressionState,
  delta: number
): AccountProgressionState {
  const add = clampInt(delta, 0, MAX_SCORE_POINTS);
  if (add <= 0) return state;
  return {
    ...state,
    scorePoints: Math.min(MAX_SCORE_POINTS, state.scorePoints + add),
  };
}

/**
 * Spends scorePoints to purchase +1 permanent Account Level (unlimited).
 * Deducting points reduces the player's spendable points balance (which directly affects leaderboard rank).
 */
export function purchaseAccountLevel(state: AccountProgressionState): {
  ok: boolean;
  state: AccountProgressionState;
  cost: number;
  reason?: 'insufficient_points' | 'max_level';
} {
  const currentLv = sanitizeAccountLevel(state.accountLevel);
  const cost = getNextAccountLevelCost(currentLv);
  if (state.scorePoints < cost) {
    return { ok: false, state, cost, reason: 'insufficient_points' };
  }
  return {
    ok: true,
    cost,
    state: {
      scorePoints: state.scorePoints - cost,
      accountLevel: Math.min(MAX_ACCOUNT_LEVEL_STORAGE_GUARD, currentLv + 1),
      totalScoreSpent: Math.min(MAX_SCORE_POINTS, state.totalScoreSpent + cost),
    },
  };
}

/**
 * Grants +1 permanent Account Level immediately when a "+LV" Crystal is purchased from the Game Market.
 * Unlimited — does not deduct spendable scorePoints.
 */
export function applyLevelCrystalBoost(state: AccountProgressionState): {
  ok: boolean;
  state: AccountProgressionState;
  reason?: 'max_level';
} {
  const currentLv = sanitizeAccountLevel(state.accountLevel);
  return {
    ok: true,
    state: {
      ...state,
      accountLevel: Math.min(MAX_ACCOUNT_LEVEL_STORAGE_GUARD, currentLv + 1),
    },
  };
}

/**
 * Computes development score combining permanent purchased levels, highest round survived,
 * and unlocked arena maps.
 */
export function computeDevelopmentScore(input: {
  accountLevel: number;
  highestRound: number;
  unlockedMapsCount: number;
}): number {
  const lv = sanitizeAccountLevel(input.accountLevel);
  const rnd = clampInt(input.highestRound, 1, 1000);
  const maps = clampInt(input.unlockedMapsCount, 1, 6);
  return Math.min(MAX_DEVELOPMENT_SCORE, (lv - 1) * 2500 + (rnd - 1) * 120 + (maps - 1) * 200);
}

/**
 * Composite leaderboard ranking combining:
 * 1) Achievements unlocked (400 pts per medal)
 * 2) Development / Progression (permanent levels + highest round + unlocked maps)
 * 3) Live remaining spendable score points (decreases when spent on levels!)
 */
export function computeLeaderboardRanking(
  input: LeaderboardRankingInput
): LeaderboardRankingBreakdown {
  const pointsScore = clampInt(input.scorePoints, 0, MAX_SCORE_POINTS);
  const achievementScore = clampInt(input.achievementsCount, 0, 16) * 400;
  const developmentScore = computeDevelopmentScore({
    accountLevel: input.accountLevel,
    highestRound: input.highestRound,
    unlockedMapsCount: input.unlockedMapsCount,
  });
  const rankingScore = Math.min(MAX_RANKING_SCORE, pointsScore + developmentScore + achievementScore);
  return {
    rankingScore,
    pointsScore,
    developmentScore,
    achievementScore,
  };
}

/**
 * Deterministic comparator: highest composite rankingScore first, then highest achievements,
 * developmentScore, live scorePoints, bestScore, and displayName.
 */
export function compareLeaderboardEntries(
  a: RankableLeaderboardEntry,
  b: RankableLeaderboardEntry
): number {
  if (b.rankingScore !== a.rankingScore) return b.rankingScore - a.rankingScore;
  if (b.achievementsCount !== a.achievementsCount) return b.achievementsCount - a.achievementsCount;
  if (b.developmentScore !== a.developmentScore) return b.developmentScore - a.developmentScore;
  if (b.scorePoints !== a.scorePoints) return b.scorePoints - a.scorePoints;
  if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
  return a.displayName.localeCompare(b.displayName);
}

/**
 * Strict Google sign-in guard: only verified Google accounts can appear in the leaderboard.
 */
export function isGoogleAuthUser(
  user:
    | {
        isAnonymous?: boolean;
        emailVerified?: boolean;
        providerData?: Array<{ providerId?: string | null }>;
      }
    | null
    | undefined
): boolean {
  if (!user || user.isAnonymous) return false;
  if (user.emailVerified === false) return false;
  return Array.isArray(user.providerData)
    ? user.providerData.some((p) => p?.providerId === 'google.com')
    : false;
}

/**
 * Merges local and cloud progression without resurrecting spent score points.
 */
export function mergeAccountProgression(
  local: AccountProgressionState,
  cloud: AccountProgressionState
): AccountProgressionState {
  if (cloud.accountLevel !== local.accountLevel) {
    return cloud.accountLevel > local.accountLevel ? { ...cloud } : { ...local };
  }
  if (cloud.totalScoreSpent !== local.totalScoreSpent) {
    return cloud.totalScoreSpent > local.totalScoreSpent ? { ...cloud } : { ...local };
  }
  return {
    scorePoints: Math.max(local.scorePoints, cloud.scorePoints),
    accountLevel: local.accountLevel,
    totalScoreSpent: local.totalScoreSpent,
  };
}

export function formatScorePoints(points: number): string {
  const safe = clampInt(points, 0, MAX_RANKING_SCORE);
  return safe.toLocaleString('tr-TR');
}

export function loadAccountProgression(
  fallbackScorePoints = 0,
  scope?: string
): AccountProgressionState {
  if (typeof window === 'undefined') {
    return createInitialAccountProgression(fallbackScorePoints);
  }
  try {
    const raw = getScopedStorageItem(ACCOUNT_PROGRESSION_STORAGE_KEY, scope);
    if (!raw) return createInitialAccountProgression(fallbackScorePoints);
    return sanitizeAccountProgression(JSON.parse(raw), fallbackScorePoints);
  } catch {
    return createInitialAccountProgression(fallbackScorePoints);
  }
}

export function saveAccountProgression(state: AccountProgressionState, scope?: string): void {
  if (typeof window === 'undefined') return;
  setScopedStorageItem(ACCOUNT_PROGRESSION_STORAGE_KEY, JSON.stringify(state), scope);
}
