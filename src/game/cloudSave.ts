import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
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
import {
  sanitizeGameSettings,
  sanitizeLeaderboardNickname,
  type GameSettings,
} from './settings';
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

export type LeaderboardLoadStatus = 'loading' | 'ready' | 'empty' | 'offline' | 'error';

export interface LeaderboardSnapshotResult {
  status: Exclude<LeaderboardLoadStatus, 'loading'>;
  rows: LeaderboardRow[];
  myRow: LeaderboardRow | null;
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
 * Generates a deterministic, non-PII hunter callsign from UID (e.g. "Avcı #4821")
 * so the public leaderboard NEVER falls back to Google real name or email prefix.
 */
export function buildDefaultLeaderboardNickname(uid: string): string {
  let hash = 2166136261;
  for (let i = 0; i < uid.length; i++) {
    hash ^= uid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = String((Math.abs(hash) % 9000) + 1000);
  return `Avcı #${code}`;
}

/**
 * Resolves privacy-safe public leaderboard identity:
 * - Always uses user's chosen game nickname or non-PII UID callsign (never email prefix or real name)
 * - Only shares Google photoURL when the user explicitly opted into `leaderboardShowGooglePhoto`.
 */
export function resolvePublicLeaderboardIdentity(
  identity: CloudUserIdentity,
  settings: Pick<GameSettings, 'leaderboardNickname' | 'leaderboardShowGooglePhoto'>
): { displayName: string; photoURL: string } {
  const customNick = sanitizeLeaderboardNickname(settings.leaderboardNickname);
  const displayName = customNick || buildDefaultLeaderboardNickname(identity.uid);
  const photoURL = settings.leaderboardShowGooglePhoto ? cleanPhotoUrl(identity.photoURL) : '';
  return { displayName, photoURL };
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
      walletRevision: d.walletRevision,
      totalTlSpent: d.totalTlSpent,
      totalCoinsSpent: d.totalCoinsSpent,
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
        lowEffectsMode: d.lowEffectsMode,
        hordeFrequency: d.hordeFrequency,
        leaderboardOptIn: d.leaderboardOptIn,
        leaderboardNickname: d.leaderboardNickname,
        leaderboardShowGooglePhoto: d.leaderboardShowGooglePhoto,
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
  omitAuditV2Fields?: boolean;
  omitEntityUpgrades?: boolean;
  omitHordeFrequency?: boolean;
  omitBloodFilter?: boolean;
  omitOutfitLevels?: boolean;
  omitAccountProgression?: boolean;
}

const USER_COMPAT_TIERS: readonly CloudPayloadCompatOptions[] = [
  {},
  { omitAuditV2Fields: true },
  { omitAuditV2Fields: true, omitEntityUpgrades: true },
  { omitAuditV2Fields: true, omitEntityUpgrades: true, omitHordeFrequency: true },
  {
    omitAuditV2Fields: true,
    omitEntityUpgrades: true,
    omitHordeFrequency: true,
    omitBloodFilter: true,
    omitOutfitLevels: true,
  },
  {
    omitAuditV2Fields: true,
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
    identity.displayName || buildDefaultLeaderboardNickname(identity.uid),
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
  if (safeSavedRun && compat.omitAuditV2Fields) {
    safeSavedRun.version = 1;
    delete safeSavedRun.bossState;
    delete safeSavedRun.barricades;
    delete safeSavedRun.vehicles;
    delete safeSavedRun.zombies;
    delete safeSavedRun.coinPickups;
  }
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
  if (!compat.omitAuditV2Fields) {
    userPayload.walletRevision = safeMarket.walletRevision;
    userPayload.totalTlSpent = safeMarket.totalTlSpent;
    userPayload.totalCoinsSpent = safeMarket.totalCoinsSpent;
    userPayload.lowEffectsMode = safeSettings.lowEffectsMode;
    userPayload.leaderboardOptIn = safeSettings.leaderboardOptIn;
    userPayload.leaderboardNickname = safeSettings.leaderboardNickname;
    userPayload.leaderboardShowGooglePhoto = safeSettings.leaderboardShowGooglePhoto;
  }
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
    const safeSettings = sanitizeGameSettings(input.settings);
    const publicIdentity = resolvePublicLeaderboardIdentity(user, safeSettings);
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

    // Strictly only Google-signed-in verified accounts who explicitly opted in appear in the public leaderboard
    if (!isGoogleAuthUser(user) || !safeSettings.leaderboardOptIn) {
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
        displayName: publicIdentity.displayName,
        photoURL: publicIdentity.photoURL,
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

/**
 * Deletes the signed-in Google user's public leaderboard entry immediately.
 */
export async function removeUserFromLeaderboard(user: User): Promise<boolean> {
  if (!db || !isGoogleAuthUser(user)) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  const firestore = db;
  try {
    await enqueueUserWrite(user.uid, async () => {
      const boardRef = doc(firestore, 'leaderboard', user.uid);
      await deleteDoc(boardRef);
    });
    return true;
  } catch (err) {
    if (isFirestoreOfflineError(err) || isNotFoundError(err)) {
      return false;
    }
    console.warn('Leaderboard entry deletion failed:', err);
    return false;
  }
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
 * Fetches the signed-in user's own leaderboard entry directly (1 read) so players outside
 * the Top 50 can still see their published score.
 */
export async function fetchUserLeaderboardEntry(uid: string): Promise<LeaderboardRow | null> {
  if (!db || !uid) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const snap = await getDoc(doc(db, 'leaderboard', uid));
    if (!snap.exists()) return null;
    return mapDocToLeaderboardRow(snap.id, snap.data() as Record<string, unknown>);
  } catch {
    return null;
  }
}

/**
 * Fetches the Top N (up to 50) leaderboard players using a single indexed server-side query
 * ordered by `rankingScore DESC` (with graceful fallback to `bestScore DESC` / `updatedAt DESC`
 * for legacy collections), plus the signed-in user's own row when outside the Top N.
 * Returns an explicit status so the UI never displays a false empty state while loading/offline/error.
 */
export async function fetchLeaderboardSnapshot(
  userUid?: string | null,
  maxRows = LEADERBOARD_PAGE_SIZE
): Promise<LeaderboardSnapshotResult> {
  if (!db) {
    return { status: 'error', rows: [], myRow: null };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline', rows: [], myRow: null };
  }

  const safeLimit = Math.max(1, Math.min(LEADERBOARD_PAGE_SIZE, Math.floor(maxRows)));
  const sortFields: Array<'rankingScore' | 'bestScore' | 'updatedAt'> = [
    'rankingScore',
    'bestScore',
    'updatedAt',
  ];

  let collected: LeaderboardRow[] = [];
  let fetched = false;

  for (const field of sortFields) {
    try {
      const q = query(collection(db, 'leaderboard'), orderBy(field, 'desc'), limit(safeLimit));
      const snap = await getDocs(q);
      collected = snap.docs.map((d) =>
        mapDocToLeaderboardRow(d.id, d.data() as Record<string, unknown>)
      );
      fetched = true;
      // If `rankingScore` returned 0 docs, check `bestScore` once in case legacy docs lack rankingScore
      if (collected.length > 0 || field === 'updatedAt') {
        break;
      }
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        return { status: 'offline', rows: [], myRow: null };
      }
      if (field === 'updatedAt') {
        console.warn('Leaderboard query failed:', err);
        return { status: 'error', rows: [], myRow: null };
      }
    }
  }

  if (!fetched) {
    return { status: 'error', rows: [], myRow: null };
  }

  const rows = selectTopLeaderboardRows(collected, safeLimit);
  let myRow: LeaderboardRow | null = null;
  if (userUid) {
    myRow = rows.find((r) => r.uid === userUid) ?? (await fetchUserLeaderboardEntry(userUid));
  }

  return {
    status: rows.length > 0 ? 'ready' : 'empty',
    rows,
    myRow,
  };
}

/**
 * Legacy helper retained for callers/tests expecting `LeaderboardRow[]` directly.
 * Uses the indexed top-50 query instead of scanning 500 recent updates.
 */
export async function fetchAllLeaderboardEntries(
  maxPages = 1
): Promise<LeaderboardRow[]> {
  if (!db) return [];
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return [];
  const safeLimit = Math.max(
    1,
    Math.min(LEADERBOARD_PAGE_SIZE, Math.floor(maxPages) * LEADERBOARD_PAGE_SIZE)
  );
  const snap = await fetchLeaderboardSnapshot(null, safeLimit);
  return snap.rows;
}

export async function fetchTopLeaderboard(
  maxRows = LEADERBOARD_TOP_LIMIT
): Promise<LeaderboardRow[]> {
  const snap = await fetchLeaderboardSnapshot(null, Math.min(LEADERBOARD_PAGE_SIZE, maxRows));
  return selectTopLeaderboardRows(snap.rows, maxRows);
}
