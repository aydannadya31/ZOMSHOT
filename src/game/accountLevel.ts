export const MAX_ACCOUNT_LEVEL = 50;
export const BASE_ACCOUNT_LEVEL_COST = 10_000;
export const ACCOUNT_LEVEL_COST_GROWTH = 1.13;
export const ACCOUNT_PROGRESSION_STORAGE_KEY = 'zomshot_account_progression_v1';

export interface AccountProgressionState {
  scorePoints: number; // Spendable score balance (increases on runs, decreases when buying levels)
  accountLevel: number; // Permanent purchased hunter level (1..50)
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
  bonusArmor: number; // fraction [0..0.2] added to passive damage reduction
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

export function createInitialAccountProgression(initialScorePoints = 0): AccountProgressionState {
  return {
    scorePoints: clampInt(initialScorePoints, 0, 100_000_000),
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
    scorePoints: clampInt(hasScorePoints ? r.scorePoints : fallbackScorePoints, 0, 100_000_000),
    accountLevel: clampInt(r.accountLevel ?? 1, 1, MAX_ACCOUNT_LEVEL),
    totalScoreSpent: clampInt(r.totalScoreSpent ?? 0, 0, 100_000_000),
  };
}

/**
 * Progressive point cost to purchase the next permanent account level.
 * Starts at 10,000 points (Lv.1 -> Lv.2) and increases by +13% per level (compounding),
 * making higher levels progressively harder to reach.
 */
export function getNextAccountLevelCost(currentLevel: number): number {
  const lv = clampInt(currentLevel, 1, MAX_ACCOUNT_LEVEL);
  if (lv >= MAX_ACCOUNT_LEVEL) return 0;
  return Math.round(BASE_ACCOUNT_LEVEL_COST * Math.pow(ACCOUNT_LEVEL_COST_GROWTH, lv - 1));
}

/**
 * Separate permanent starting advantage granted by purchased Account Levels.
 * Always applied on top of (and completely separate from) in-game W/H/S/A upgrades.
 */
export function computeAccountLevelBonus(accountLevel: number): AccountLevelBonus {
  const lv = clampInt(accountLevel, 1, MAX_ACCOUNT_LEVEL);
  const bonusLevels = Math.max(0, lv - 1);
  return {
    accountLevel: lv,
    bonusLevels,
    bonusMaxHp: bonusLevels * 12,
    bonusMaxShield: bonusLevels * 8,
    bonusDamagePct: Math.min(120, bonusLevels * 4),
    bonusSpeedPct: Math.min(30, Number((bonusLevels * 1.5).toFixed(1))),
    startingCoins: bonusLevels * 15,
    bonusStartingMaterials: Math.min(5, Math.floor(bonusLevels / 3)),
    bonusArmor: Math.min(0.2, Number((bonusLevels * 0.008).toFixed(3))),
  };
}

/**
 * Credits earned run score points into the player's spendable score pool.
 */
export function creditScorePoints(
  state: AccountProgressionState,
  delta: number
): AccountProgressionState {
  const add = clampInt(delta, 0, 100_000_000);
  if (add <= 0) return state;
  return {
    ...state,
    scorePoints: Math.min(100_000_000, state.scorePoints + add),
  };
}

/**
 * Spends scorePoints to purchase +1 permanent Account Level.
 * Deducting points reduces the player's spendable points balance (which directly affects leaderboard rank).
 */
export function purchaseAccountLevel(state: AccountProgressionState): {
  ok: boolean;
  state: AccountProgressionState;
  cost: number;
  reason?: 'insufficient_points' | 'max_level';
} {
  if (state.accountLevel >= MAX_ACCOUNT_LEVEL) {
    return { ok: false, state, cost: 0, reason: 'max_level' };
  }
  const cost = getNextAccountLevelCost(state.accountLevel);
  if (state.scorePoints < cost) {
    return { ok: false, state, cost, reason: 'insufficient_points' };
  }
  return {
    ok: true,
    cost,
    state: {
      scorePoints: state.scorePoints - cost,
      accountLevel: state.accountLevel + 1,
      totalScoreSpent: Math.min(100_000_000, state.totalScoreSpent + cost),
    },
  };
}

/**
 * Grants +1 permanent Account Level immediately when a "+LV" Crystal is purchased from the Game Market.
 * Does not deduct spendable scorePoints and respects MAX_ACCOUNT_LEVEL.
 */
export function applyLevelCrystalBoost(state: AccountProgressionState): {
  ok: boolean;
  state: AccountProgressionState;
  reason?: 'max_level';
} {
  if (state.accountLevel >= MAX_ACCOUNT_LEVEL) {
    return { ok: false, state, reason: 'max_level' };
  }
  return {
    ok: true,
    state: {
      ...state,
      accountLevel: Math.min(MAX_ACCOUNT_LEVEL, state.accountLevel + 1),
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
  const lv = clampInt(input.accountLevel, 1, MAX_ACCOUNT_LEVEL);
  const rnd = clampInt(input.highestRound, 1, 1000);
  const maps = clampInt(input.unlockedMapsCount, 1, 6);
  return Math.min(1_000_000, (lv - 1) * 2500 + (rnd - 1) * 120 + (maps - 1) * 200);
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
  const pointsScore = clampInt(input.scorePoints, 0, 100_000_000);
  const achievementScore = clampInt(input.achievementsCount, 0, 16) * 400;
  const developmentScore = computeDevelopmentScore({
    accountLevel: input.accountLevel,
    highestRound: input.highestRound,
    unlockedMapsCount: input.unlockedMapsCount,
  });
  const rankingScore = Math.min(200_000_000, pointsScore + developmentScore + achievementScore);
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
  const safe = clampInt(points, 0, 100_000_000);
  return safe.toLocaleString('tr-TR');
}

export function loadAccountProgression(fallbackScorePoints = 0): AccountProgressionState {
  if (typeof window === 'undefined') {
    return createInitialAccountProgression(fallbackScorePoints);
  }
  try {
    const raw = window.localStorage.getItem(ACCOUNT_PROGRESSION_STORAGE_KEY);
    if (!raw) return createInitialAccountProgression(fallbackScorePoints);
    return sanitizeAccountProgression(JSON.parse(raw), fallbackScorePoints);
  } catch {
    return createInitialAccountProgression(fallbackScorePoints);
  }
}

export function saveAccountProgression(state: AccountProgressionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACCOUNT_PROGRESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}
