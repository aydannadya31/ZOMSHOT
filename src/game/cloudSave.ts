import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from 'firebase/firestore/lite';
import { db, handleFirestoreError, isFirestoreOfflineError, OperationType } from '../firebase';
import {
  MAX_DEVELOPMENT_SCORE,
  MAX_RANKING_SCORE,
  MAX_SCORE_POINTS,
  compareLeaderboardEntries,
  computeLeaderboardRanking,
  createInitialAccountProgression,
  isGoogleAuthUser,
  sanitizeAccountLevel,
  sanitizeAccountProgression,
  type AccountProgressionState,
} from './accountLevel';
import {
  createInitialAchievementsProfile,
  isValidAchievementId,
  sanitizeAchievementsProfile,
  type AchievementId,
  type AchievementsProfileState,
} from './achievements';
import { buildContinuousMission, type ContinuousMissionState } from './continuousMissions';
import {
  createInitialMarketProfile,
  sanitizeMarketProfile,
  type MarketProfileState,
} from './market';
import { sanitizeSavedRunSnapshot, type SavedRunSnapshot } from './savedRun';
import { sanitizeGameSettings, type GameSettings } from './settings';
import { isValidHunterId } from './rules';
import type { HunterId } from './types';

export interface CloudUserSave {
  uid: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  bestScore: number;
  highestRound: number;
  totalKills: number;
  savedCoins: number;
  selectedHunter: HunterId;
  characterSkinId: string;
  settings: GameSettings;
  marketProfile: MarketProfileState;
  continuousMission: ContinuousMissionState;
  savedRun: SavedRunSnapshot | null;
  achievementsProfile: AchievementsProfileState;
  accountProgression: AccountProgressionState;
  createdAt?: Timestamp;
}

export const LEADERBOARD_TOP_LIMIT = 10;
export const LEADERBOARD_ALL_LIMIT = 500;
export const LEADERBOARD_PAGE_SIZE = 50;
export const LEADERBOARD_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export function formatLeaderboardCountdown(remainingMs: number): string {
  const safeMs = Number.isFinite(remainingMs) ? Math.max(0, remainingMs) : 0;
  const totalSeconds = Math.ceil(safeMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface LeaderboardRow {
  uid: string;
  displayName: string;
  photoURL: string;
  bestScore: number;
  highestRound: number;
  totalKills: number;
  characterSkinId: string;
  equippedTitleId: AchievementId | null;
  scorePoints: number;
  accountLevel: number;
  achievementsCount: number;
  developmentScore: number;
  rankingScore: number;
}

/**
 * Pure helper: deduplicates leaderboard entries by uid, sorts by composite rankingScore
 * (via compareLeaderboardEntries), and returns strictly the Top N (default 10) players.
 */
export function selectTopLeaderboardRows(
  rows: readonly LeaderboardRow[],
  maxRows = LEADERBOARD_TOP_LIMIT
): LeaderboardRow[] {
  const safeLimit = Math.max(1, Math.min(500, Math.floor(Number.isFinite(maxRows) ? maxRows : LEADERBOARD_TOP_LIMIT)));
  return sortAllLeaderboardRows(rows).slice(0, safeLimit);
}

/**
 * Pure helper: deduplicates ALL Google-signed-in leaderboard entries by uid and sorts
 * every single player descending by calculated composite rankingScore.
 */
export function sortAllLeaderboardRows(
  rows: readonly LeaderboardRow[]
): LeaderboardRow[] {
  const byUid = new Map<string, LeaderboardRow>();
  for (const row of rows) {
    if (!row.uid) continue;
    const existing = byUid.get(row.uid);
    if (!existing || compareLeaderboardEntries(row, existing) < 0) {
      byUid.set(row.uid, row);
    }
  }
  const deduped = Array.from(byUid.values());
  deduped.sort(compareLeaderboardEntries);
  return deduped;
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function cleanStr(val: string | null | undefined, maxLen: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function cleanPhotoUrl(val: string | null | undefined): string {
  const s = (val ?? '').trim();
  if (!s.startsWith('https://')) return '';
  return s.length > 500 ? s.slice(0, 500) : s;
}

function cleanSkinId(val: string | null | undefined): string {
  const s = (val ?? 'default').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (!s) return 'default';
  return s.slice(0, 32);
}

const cachedCreatedAtByUid = new Map<string, Timestamp>();
const userWriteQueues = new Map<string, Promise<void>>();

function enqueueUserWrite(uid: string, task: () => Promise<void>): Promise<void> {
  const previous = userWriteQueues.get(uid) ?? Promise.resolve();
  const next = previous
    .catch(() => {
      // Keep queue flowing even if an earlier write failed
    })
    .then(task);
  userWriteQueues.set(uid, next);
  void next.finally(() => {
    if (userWriteQueues.get(uid) === next) {
      userWriteQueues.delete(uid);
    }
  });
  return next;
}

/**
 * Loads the signed-in user's private cloud save profile from Firestore.
 */
export async function loadUserCloudSave(user: User): Promise<CloudUserSave | null> {
  if (!db) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  const docPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return null;
    const d = snap.data();

    const createdAt = d.createdAt instanceof Timestamp ? d.createdAt : undefined;
    if (createdAt) {
      cachedCreatedAtByUid.set(user.uid, createdAt);
    }

    const marketProfile = sanitizeMarketProfile({
      tlBalance: d.tlBalance,
      coinVault: d.savedCoins,
      ownedExtraLives: d.ownedExtraLives,
      unlockedMapIds: d.unlockedMapIds,
      selectedMapId: d.selectedMapId,
      hunterUpgrades: d.hunterUpgrades,
      vehicleUpgrades: d.vehicleUpgrades,
    });

    const continuousMission = buildContinuousMission(
      clampNum(Number(d.missionIndex ?? 0), 0, 100_000),
      clampNum(Number(d.missionTotalCompleted ?? d.missionIndex ?? 0), 0, 100_000),
      clampNum(Number(d.missionTotalTlEarned ?? 0), 0, 10_000_000),
      clampNum(Number(d.missionProgress ?? 0), 0, 1000)
    );

    const savedRun = d.savedRun ? sanitizeSavedRunSnapshot(d.savedRun) : null;
    const achievementsProfile = sanitizeAchievementsProfile({
      stats: d.achievementStats ?? {
        totalKills: Number(d.totalKills ?? 0),
        highestRound: Number(d.highestRound ?? 1),
      },
      unlockedIds: d.unlockedAchievementIds,
      equippedTitleId: d.equippedTitleId,
    });

    const bestScore = clampNum(Number(d.bestScore ?? 0), 0, 100_000_000);
    const accountProgression = sanitizeAccountProgression(
      {
        scorePoints: d.scorePoints,
        accountLevel: d.accountLevel,
        totalScoreSpent: d.totalScoreSpent,
      },
      bestScore
    );

    return {
      uid: String(d.uid ?? user.uid),
      displayName: cleanStr(d.displayName, 100, user.displayName ?? 'Hunter'),
      email: typeof d.email === 'string' ? d.email : undefined,
      photoURL: cleanPhotoUrl(d.photoURL),
      bestScore,
      highestRound: clampNum(Number(d.highestRound ?? 1), 1, 1000),
      totalKills: clampNum(Number(d.totalKills ?? 0), 0, 10_000_000),
      savedCoins: clampNum(Number(d.savedCoins ?? 0), 0, 10_000_000),
      selectedHunter: isValidHunterId(d.selectedHunter) ? d.selectedHunter : 'male',
      characterSkinId: cleanSkinId(d.characterSkinId),
      settings: sanitizeGameSettings({
        language: d.language,
        vibrationEnabled: d.vibrationEnabled,
        musicEnabled: d.musicEnabled,
        sfxEnabled: d.sfxEnabled,
        bloodFilterEnabled: d.bloodFilterEnabled,
        hordeFrequency: d.hordeFrequency,
      }),
      marketProfile,
      continuousMission,
      savedRun,
      achievementsProfile,
      accountProgression,
      createdAt,
    };
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      console.warn('Cloud save unavailable while offline; continuing with local save.');
      return null;
    }
    handleFirestoreError(err, OperationType.GET, docPath);
  }
}

export interface SaveProgressInput {
  bestScore: number;
  highestRound: number;
  totalKills: number;
  savedCoins: number;
  selectedHunter: HunterId;
  characterSkinId: string;
  settings: GameSettings;
  marketProfile?: MarketProfileState;
  continuousMission?: ContinuousMissionState;
  savedRun?: SavedRunSnapshot | null;
  achievementsProfile?: AchievementsProfileState;
  accountProgression?: AccountProgressionState;
  existingCreatedAt?: Timestamp;
}

export interface CloudUserIdentity {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}

export interface CloudPayloadCompatOptions {
  omitEntityUpgrades?: boolean;
  omitHordeFrequency?: boolean;
  omitBloodFilter?: boolean;
  omitOutfitLevels?: boolean;
  omitAccountProgression?: boolean;
}

const USER_COMPAT_TIERS: readonly CloudPayloadCompatOptions[] = [
  {},
  { omitEntityUpgrades: true },
  { omitEntityUpgrades: true, omitHordeFrequency: true },
  { omitEntityUpgrades: true, omitHordeFrequency: true, omitBloodFilter: true, omitOutfitLevels: true },
  {
    omitEntityUpgrades: true,
    omitHordeFrequency: true,
    omitBloodFilter: true,
    omitOutfitLevels: true,
    omitAccountProgression: true,
  },
];

let activeUserCompatTierIndex = 0;

function isPermissionDeniedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err ?? '').toLowerCase();
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  return code.includes('permission-denied') || msg.includes('missing or insufficient permissions');
}

function isNotFoundError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err ?? '').toLowerCase();
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  return code.includes('not-found') || msg.includes('no document to update');
}

/**
 * Pure helper constructing a schema-valid Firestore `users/{uid}` payload that strictly matches
 * `firestore.rules` `isValidUserProfile` allowlist and value bounds.
 */
export function buildUserCloudSavePayload(
  identity: CloudUserIdentity,
  input: SaveProgressInput,
  timestamps: { createdAt: unknown; updatedAt: unknown },
  compat: CloudPayloadCompatOptions = {}
): Record<string, unknown> {
  const safeSettings = sanitizeGameSettings(input.settings);
  const displayName = cleanStr(
    identity.displayName || identity.email?.split('@')[0],
    100,
    'Avcı'
  );
  const photoURL = cleanPhotoUrl(identity.photoURL);
  const email = cleanStr(identity.email, 160, '');
  const skinId = cleanSkinId(input.characterSkinId);
  const bestScore = clampNum(input.bestScore, 0, 100_000_000);
  const highestRound = clampNum(input.highestRound, 1, 1000);
  const totalKills = clampNum(input.totalKills, 0, 10_000_000);
  const savedCoins = clampNum(input.savedCoins, 0, 10_000_000);
  const selectedHunter: HunterId = isValidHunterId(input.selectedHunter) ? input.selectedHunter : 'male';
  const safeMarket = sanitizeMarketProfile(input.marketProfile ?? createInitialMarketProfile());
  const safeMission = input.continuousMission;
  const rawSavedRun = input.savedRun ? sanitizeSavedRunSnapshot(input.savedRun) : null;
  let safeSavedRun: Record<string, unknown> | null = rawSavedRun ? { ...rawSavedRun } : null;
  if (safeSavedRun && compat.omitOutfitLevels) {
    delete safeSavedRun.outfitLevels;
  }
  const safeAchievements = sanitizeAchievementsProfile(
    input.achievementsProfile ?? createInitialAchievementsProfile()
  );
  const safeProgression = sanitizeAccountProgression(
    input.accountProgression ?? createInitialAccountProgression(bestScore),
    bestScore
  );

  const userPayload: Record<string, unknown> = {
    uid: identity.uid,
    displayName,
    photoURL,
    bestScore,
    highestRound,
    totalKills,
    savedCoins,
    selectedHunter,
    characterSkinId: skinId,
    language: safeSettings.language,
    vibrationEnabled: safeSettings.vibrationEnabled,
    musicEnabled: safeSettings.musicEnabled,
    sfxEnabled: safeSettings.sfxEnabled,
    tlBalance: safeMarket.tlBalance,
    ownedExtraLives: safeMarket.ownedExtraLives,
    unlockedMapIds: safeMarket.unlockedMapIds,
    selectedMapId: safeMarket.selectedMapId,
    missionIndex: clampNum(safeMission?.missionIndex ?? 0, 0, 100_000),
    missionProgress: clampNum(safeMission?.progress ?? 0, 0, 1000),
    missionTotalCompleted: clampNum(safeMission?.totalCompleted ?? 0, 0, 100_000),
    missionTotalTlEarned: clampNum(safeMission?.totalTlEarned ?? 0, 0, 10_000_000),
    savedRun: safeSavedRun,
    achievementStats: safeAchievements.stats,
    unlockedAchievementIds: safeAchievements.unlockedIds,
    equippedTitleId: safeAchievements.equippedTitleId,
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
  };
  if (!compat.omitBloodFilter) {
    userPayload.bloodFilterEnabled = safeSettings.bloodFilterEnabled;
  }
  if (!compat.omitHordeFrequency) {
    userPayload.hordeFrequency = safeSettings.hordeFrequency;
  }
  if (!compat.omitEntityUpgrades) {
    userPayload.hunterUpgrades = safeMarket.hunterUpgrades;
    userPayload.vehicleUpgrades = safeMarket.vehicleUpgrades;
  }
  if (!compat.omitAccountProgression) {
    userPayload.scorePoints = safeProgression.scorePoints;
    userPayload.accountLevel = safeProgression.accountLevel;
    userPayload.totalScoreSpent = safeProgression.totalScoreSpent;
  }
  if (email) {
    userPayload.email = email;
  }
  return userPayload;
}

/**
 * Pure helper constructing a partial-update Firestore payload for existing `users/{uid}` docs.
 * Omits immutable `uid` and `createdAt` so `updateDoc` preserves server-side values verbatim.
 */
export function buildUserCloudUpdatePayload(
  identity: CloudUserIdentity,
  input: SaveProgressInput,
  updatedAt: unknown,
  compat: CloudPayloadCompatOptions = {}
): Record<string, unknown> {
  const full = buildUserCloudSavePayload(
    identity,
    input,
    {
      createdAt: null,
      updatedAt,
    },
    compat
  );
  delete full.uid;
  delete full.createdAt;
  return full;
}

/**
 * Persists private profile + market wallet + unlocked maps + continuous mission + achievements
 * + permanent account progression + optional saved run, and updates public non-PII leaderboard
 * STRICTLY for verified Google Sign-In users.
 * Writes for a given UID are serialized through a per-UID queue to eliminate concurrent
 * createdAt/update race conditions.
 */
export async function syncUserCloudSave(
  user: User,
  input: SaveProgressInput
): Promise<void> {
  if (!db) return;
  const firestore = db;
  const userPath = `users/${user.uid}`;
  const boardPath = `leaderboard/${user.uid}`;

  return enqueueUserWrite(user.uid, async () => {
    const displayName = cleanStr(user.displayName || user.email?.split('@')[0], 100, 'Avcı');
    const photoURL = cleanPhotoUrl(user.photoURL);
    const skinId = cleanSkinId(input.characterSkinId);
    const bestScore = clampNum(input.bestScore, 0, 100_000_000);
    const highestRound = clampNum(input.highestRound, 1, 1000);
    const totalKills = clampNum(input.totalKills, 0, 10_000_000);
    const safeMarket = sanitizeMarketProfile(input.marketProfile ?? createInitialMarketProfile());
    const safeAchievements = sanitizeAchievementsProfile(
      input.achievementsProfile ?? createInitialAchievementsProfile()
    );
    const safeProgression = sanitizeAccountProgression(
      input.accountProgression ?? createInitialAccountProgression(bestScore),
      bestScore
    );

    const asValidTimestamp = (val: unknown): Timestamp | null =>
      val instanceof Timestamp ? val : null;

    const readServerUserMeta = async (): Promise<{ exists: boolean; createdAt: Timestamp | null }> => {
      const userRef = doc(firestore, 'users', user.uid);
      const serverSnap = await getDoc(userRef);
      if (serverSnap.exists()) {
        return { exists: true, createdAt: asValidTimestamp(serverSnap.data()?.createdAt) };
      }
      return { exists: false, createdAt: null };
    };

    try {
      const userRef = doc(firestore, 'users', user.uid);
      let serverMeta: { exists: boolean; createdAt: Timestamp | null } | null = null;
      let usedServerTimestampForCreate = false;
      let lastError: unknown = null;
      let saved = false;

      for (let tierIdx = activeUserCompatTierIndex; tierIdx < USER_COMPAT_TIERS.length; tierIdx++) {
        const compat = USER_COMPAT_TIERS[tierIdx];
        const writeFullDoc = async (createdAtField: unknown) => {
          const fullPayload = buildUserCloudSavePayload(
            user,
            input,
            {
              createdAt: createdAtField,
              updatedAt: serverTimestamp(),
            },
            compat
          );
          await setDoc(userRef, fullPayload);
        };

        try {
          if (serverMeta === null || serverMeta.exists) {
            const updatePayload = buildUserCloudUpdatePayload(user, input, serverTimestamp(), compat);
            await updateDoc(userRef, updatePayload);
          } else {
            usedServerTimestampForCreate = true;
            await writeFullDoc(serverTimestamp());
          }
          activeUserCompatTierIndex = tierIdx;
          saved = true;
          break;
        } catch (tierErr) {
          if (isNotFoundError(tierErr)) {
            serverMeta = { exists: false, createdAt: null };
            try {
              usedServerTimestampForCreate = true;
              await writeFullDoc(serverTimestamp());
              activeUserCompatTierIndex = tierIdx;
              saved = true;
              break;
            } catch (createErr) {
              if (!isPermissionDeniedError(createErr)) {
                throw createErr;
              }
              lastError = createErr;
              continue;
            }
          }

          if (!isPermissionDeniedError(tierErr)) {
            throw tierErr;
          }

          // On permission-denied, inspect authoritative server doc once (handles non-existent doc,
          // missing createdAt/uid, or legacy extra fields) and retry full setDoc on the same tier
          // before stepping down to older-rules compatibility tiers.
          if (serverMeta === null) {
            cachedCreatedAtByUid.delete(user.uid);
            serverMeta = await readServerUserMeta();
            if (serverMeta.createdAt) {
              cachedCreatedAtByUid.set(user.uid, serverMeta.createdAt);
            }
          }

          try {
            if (serverMeta.exists && serverMeta.createdAt) {
              await writeFullDoc(serverMeta.createdAt);
            } else {
              usedServerTimestampForCreate = true;
              await writeFullDoc(serverTimestamp());
            }
            activeUserCompatTierIndex = tierIdx;
            saved = true;
            break;
          } catch (setErr) {
            if (!isPermissionDeniedError(setErr)) {
              throw setErr;
            }
            lastError = setErr;
          }
        }
      }

      if (!saved) {
        throw lastError ?? new Error('Missing or insufficient permissions.');
      }

      if (activeUserCompatTierIndex > 0) {
        console.warn(
          'Firestore rules on the active project appear older than the app schema; saved with backwards-compatible fields. Deploy the latest firestore.rules to enable all new cloud fields.'
        );
      }

      if (usedServerTimestampForCreate) {
        try {
          const freshMeta = await readServerUserMeta();
          if (freshMeta.createdAt) {
            cachedCreatedAtByUid.set(user.uid, freshMeta.createdAt);
          }
        } catch {
          // Best-effort cache warm-up
        }
      }
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        console.warn('Cloud profile sync deferred while offline.');
        return;
      }
      // Log profile error without blocking public leaderboard score calculation & sync for verified Google users
      try {
        handleFirestoreError(err, OperationType.WRITE, userPath);
      } catch (loggedErr) {
        console.warn('Cloud profile sync failed; proceeding with leaderboard sync:', loggedErr);
      }
    }

    // Strictly only Google-signed-in verified accounts can appear in the leaderboard
    if (!isGoogleAuthUser(user)) {
      return;
    }

    const effectiveHighestRound = Math.max(highestRound, safeAchievements.stats.highestRound);
    const achievementsCount = safeAchievements.unlockedIds.length;
    const effectiveScorePoints =
      safeProgression.scorePoints === 0 &&
      safeProgression.totalScoreSpent === 0 &&
      safeProgression.accountLevel === 1 &&
      bestScore > 0
        ? bestScore
        : safeProgression.scorePoints;
    const ranking = computeLeaderboardRanking({
      scorePoints: effectiveScorePoints,
      achievementsCount,
      accountLevel: safeProgression.accountLevel,
      highestRound: effectiveHighestRound,
      unlockedMapsCount: safeMarket.unlockedMapIds.length,
    });

    try {
      const boardRef = doc(firestore, 'leaderboard', user.uid);
      const baseBoardPayload: Record<string, unknown> = {
        uid: user.uid,
        displayName: displayName || 'Avcı',
        photoURL,
        bestScore,
        highestRound: effectiveHighestRound,
        totalKills,
        characterSkinId: skinId,
        updatedAt: serverTimestamp(),
      };
      const fullBoardPayload: Record<string, unknown> = {
        ...baseBoardPayload,
        equippedTitleId: safeAchievements.equippedTitleId,
        scorePoints: effectiveScorePoints,
        accountLevel: safeProgression.accountLevel,
        achievementsCount,
        developmentScore: ranking.developmentScore,
        rankingScore: ranking.rankingScore,
      };
      try {
        await setDoc(boardRef, fullBoardPayload);
      } catch (boardErr) {
        if (!isPermissionDeniedError(boardErr)) {
          throw boardErr;
        }
        try {
          await setDoc(boardRef, {
            ...baseBoardPayload,
            equippedTitleId: safeAchievements.equippedTitleId,
          });
        } catch (midErr) {
          if (!isPermissionDeniedError(midErr)) {
            throw midErr;
          }
          await setDoc(boardRef, baseBoardPayload);
        }
      }
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        console.warn('Leaderboard sync deferred while offline.');
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, boardPath);
    }
  });
}

export function mapDocToLeaderboardRow(id: string, data: Record<string, unknown>): LeaderboardRow {
  const bestScore = clampNum(Number(data.bestScore ?? 0), 0, MAX_SCORE_POINTS);
  const highestRound = clampNum(Number(data.highestRound ?? 1), 1, 1000);
  const accountLevel = sanitizeAccountLevel(data.accountLevel ?? 1);
  const achievementsCount = clampNum(Number(data.achievementsCount ?? 0), 0, 16);
  const hasExplicitScorePoints = data.scorePoints !== undefined && data.scorePoints !== null;
  const rawScorePoints = hasExplicitScorePoints
    ? clampNum(Number(data.scorePoints), 0, MAX_SCORE_POINTS)
    : bestScore;
  // If a legacy/unmigrated Google entry has scorePoints=0 at Lv.1 despite having bestScore>0, use bestScore
  const scorePoints =
    rawScorePoints === 0 && accountLevel === 1 && bestScore > 0 ? bestScore : rawScorePoints;
  const computedRanking = computeLeaderboardRanking({
    scorePoints,
    achievementsCount,
    accountLevel,
    highestRound,
    unlockedMapsCount: 1,
  });
  const storedDevScore =
    data.developmentScore !== undefined && data.developmentScore !== null
      ? clampNum(Number(data.developmentScore), 0, MAX_DEVELOPMENT_SCORE)
      : 0;
  const developmentScore = Math.max(storedDevScore, computedRanking.developmentScore);
  const storedRankingScore =
    data.rankingScore !== undefined && data.rankingScore !== null
      ? clampNum(Number(data.rankingScore), 0, MAX_RANKING_SCORE)
      : 0;
  const recomputedScore = Math.min(
    MAX_RANKING_SCORE,
    scorePoints + developmentScore + achievementsCount * 400
  );
  const rankingScore = Math.max(storedRankingScore, recomputedScore);

  return {
    uid: String(data.uid ?? id),
    displayName: cleanStr(typeof data.displayName === 'string' ? data.displayName : undefined, 100, 'Avcı'),
    photoURL: cleanPhotoUrl(typeof data.photoURL === 'string' ? data.photoURL : undefined),
    bestScore,
    highestRound,
    totalKills: clampNum(Number(data.totalKills ?? 0), 0, 10_000_000),
    characterSkinId: cleanSkinId(typeof data.characterSkinId === 'string' ? data.characterSkinId : undefined),
    equippedTitleId: isValidAchievementId(data.equippedTitleId) ? data.equippedTitleId : null,
    scorePoints,
    accountLevel,
    achievementsCount,
    developmentScore,
    rankingScore,
  };
}

/**
 * Fetches ALL Google-signed-in players from the public non-PII `leaderboard` collection using
 * bounded pages of 50 (`firestore.rules` compliant), computes every player's composite rankingScore
 * (even legacy docs lacking `rankingScore`), deduplicates by uid, and returns the full ranked list.
 */
export async function fetchAllLeaderboardEntries(
  maxPages = 10
): Promise<LeaderboardRow[]> {
  if (!db) return [];
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return [];
  const boardPath = 'leaderboard';
  const collected: LeaderboardRow[] = [];
  const safePages = Math.max(1, Math.min(20, Math.floor(maxPages)));

  try {
    let lastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
    for (let page = 0; page < safePages; page++) {
      const pageQuery: Query<DocumentData> = lastDoc
        ? query(
            collection(db, 'leaderboard'),
            orderBy('updatedAt', 'desc'),
            startAfter(lastDoc),
            limit(LEADERBOARD_PAGE_SIZE)
          )
        : query(
            collection(db, 'leaderboard'),
            orderBy('updatedAt', 'desc'),
            limit(LEADERBOARD_PAGE_SIZE)
          );
      const snap: QuerySnapshot<DocumentData> = await getDocs(pageQuery);
      for (const d of snap.docs) {
        collected.push(mapDocToLeaderboardRow(d.id, d.data() as Record<string, unknown>));
      }
      if (snap.docs.length < LEADERBOARD_PAGE_SIZE) {
        break;
      }
      lastDoc = snap.docs[snap.docs.length - 1];
    }

    return sortAllLeaderboardRows(collected);
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      console.warn('Leaderboard fetch deferred while offline.');
      return [];
    }
    handleFirestoreError(err, OperationType.LIST, boardPath);
  }
}

/**
 * Fetches Google-signed-in players from the non-PII leaderboard collection and ranks them
 * strictly by composite rankingScore (Achievements + Development + Live Score Points),
 * returning up to `maxRows` players (defaults to LEADERBOARD_TOP_LIMIT).
 */
export async function fetchTopLeaderboard(
  maxRows = LEADERBOARD_TOP_LIMIT
): Promise<LeaderboardRow[]> {
  const all = await fetchAllLeaderboardEntries(
    Math.max(1, Math.ceil(Math.min(LEADERBOARD_ALL_LIMIT, maxRows) / LEADERBOARD_PAGE_SIZE))
  );
  return selectTopLeaderboardRows(all, maxRows);
}
