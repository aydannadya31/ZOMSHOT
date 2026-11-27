import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  MAX_ACCOUNT_LEVEL,
  compareLeaderboardEntries,
  computeLeaderboardRanking,
  createInitialAccountProgression,
  isGoogleAuthUser,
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

/**
 * Loads the signed-in user's private cloud save profile from Firestore.
 */
export async function loadUserCloudSave(user: User): Promise<CloudUserSave | null> {
  if (!db) return null;
  const docPath = `users/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) return null;
    const d = snap.data();

    const marketProfile = sanitizeMarketProfile({
      tlBalance: d.tlBalance,
      ownedExtraLives: d.ownedExtraLives,
      unlockedMapIds: d.unlockedMapIds,
      selectedMapId: d.selectedMapId,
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
      selectedHunter: d.selectedHunter === 'female' ? 'female' : 'male',
      characterSkinId: cleanSkinId(d.characterSkinId),
      settings: sanitizeGameSettings({
        language: d.language,
        vibrationEnabled: d.vibrationEnabled,
        musicEnabled: d.musicEnabled,
        sfxEnabled: d.sfxEnabled,
      }),
      marketProfile,
      continuousMission,
      savedRun,
      achievementsProfile,
      accountProgression,
      createdAt: d.createdAt as Timestamp | undefined,
    };
  } catch (err) {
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

/**
 * Persists private profile + market wallet + unlocked maps + continuous mission + achievements
 * + permanent account progression + optional saved run, and updates public non-PII leaderboard
 * STRICTLY for verified Google Sign-In users.
 */
export async function syncUserCloudSave(
  user: User,
  input: SaveProgressInput
): Promise<void> {
  if (!db) return;
  const userPath = `users/${user.uid}`;
  const boardPath = `leaderboard/${user.uid}`;

  const safeSettings = sanitizeGameSettings(input.settings);
  const displayName = cleanStr(user.displayName || user.email?.split('@')[0], 100, 'Avcı');
  const photoURL = cleanPhotoUrl(user.photoURL);
  const email = cleanStr(user.email, 160, '');
  const skinId = cleanSkinId(input.characterSkinId);
  const bestScore = clampNum(input.bestScore, 0, 100_000_000);
  const highestRound = clampNum(input.highestRound, 1, 1000);
  const totalKills = clampNum(input.totalKills, 0, 10_000_000);
  const savedCoins = clampNum(input.savedCoins, 0, 10_000_000);
  const selectedHunter: HunterId = input.selectedHunter === 'female' ? 'female' : 'male';
  const safeMarket = sanitizeMarketProfile(input.marketProfile ?? createInitialMarketProfile());
  const safeMission = input.continuousMission;
  const safeSavedRun = input.savedRun ? sanitizeSavedRunSnapshot(input.savedRun) : null;
  const safeAchievements = sanitizeAchievementsProfile(
    input.achievementsProfile ?? createInitialAchievementsProfile()
  );
  const safeProgression = sanitizeAccountProgression(
    input.accountProgression ?? createInitialAccountProgression(bestScore),
    bestScore
  );

  try {
    let createdAtValue: unknown = input.existingCreatedAt;
    if (!createdAtValue) {
      const existing = await getDoc(doc(db, 'users', user.uid));
      if (existing.exists() && existing.data()?.createdAt) {
        createdAtValue = existing.data().createdAt;
      } else {
        createdAtValue = serverTimestamp();
      }
    }

    const userPayload: Record<string, unknown> = {
      uid: user.uid,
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
      scorePoints: safeProgression.scorePoints,
      accountLevel: safeProgression.accountLevel,
      totalScoreSpent: safeProgression.totalScoreSpent,
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    };
    if (email) {
      userPayload.email = email;
    }

    await setDoc(doc(db, 'users', user.uid), userPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  // Strictly only Google-signed-in verified accounts can appear in the leaderboard
  if (!isGoogleAuthUser(user)) {
    return;
  }

  const effectiveHighestRound = Math.max(highestRound, safeAchievements.stats.highestRound);
  const achievementsCount = safeAchievements.unlockedIds.length;
  const ranking = computeLeaderboardRanking({
    scorePoints: safeProgression.scorePoints,
    achievementsCount,
    accountLevel: safeProgression.accountLevel,
    highestRound: effectiveHighestRound,
    unlockedMapsCount: safeMarket.unlockedMapIds.length,
  });

  try {
    const leaderboardPayload = {
      uid: user.uid,
      displayName: displayName || 'Avcı',
      photoURL,
      bestScore,
      highestRound: effectiveHighestRound,
      totalKills,
      characterSkinId: skinId,
      equippedTitleId: safeAchievements.equippedTitleId,
      scorePoints: safeProgression.scorePoints,
      accountLevel: safeProgression.accountLevel,
      achievementsCount,
      developmentScore: ranking.developmentScore,
      rankingScore: ranking.rankingScore,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'leaderboard', user.uid), leaderboardPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, boardPath);
  }
}

/**
 * Fetches Google-signed-in players from the non-PII leaderboard collection and ranks them
 * strictly by composite rankingScore (Achievements + Development + Live Score Points).
 */
export async function fetchTopLeaderboard(maxRows = 25): Promise<LeaderboardRow[]> {
  if (!db) return [];
  const boardPath = 'leaderboard';
  try {
    const q = query(
      collection(db, 'leaderboard'),
      orderBy('updatedAt', 'desc'),
      limit(Math.max(maxRows, 50))
    );
    const snap = await getDocs(q);
    const rows: LeaderboardRow[] = snap.docs.map((d) => {
      const data = d.data();
      const bestScore = clampNum(Number(data.bestScore ?? 0), 0, 100_000_000);
      const highestRound = clampNum(Number(data.highestRound ?? 1), 1, 1000);
      const scorePoints =
        data.scorePoints !== undefined && data.scorePoints !== null
          ? clampNum(Number(data.scorePoints), 0, 100_000_000)
          : bestScore;
      const accountLevel = clampNum(Number(data.accountLevel ?? 1), 1, MAX_ACCOUNT_LEVEL);
      const achievementsCount = clampNum(Number(data.achievementsCount ?? 0), 0, 16);
      const fallbackRanking = computeLeaderboardRanking({
        scorePoints,
        achievementsCount,
        accountLevel,
        highestRound,
        unlockedMapsCount: 1,
      });
      const developmentScore =
        data.developmentScore !== undefined && data.developmentScore !== null
          ? clampNum(Number(data.developmentScore), 0, 1_000_000)
          : fallbackRanking.developmentScore;
      const rankingScore =
        data.rankingScore !== undefined && data.rankingScore !== null
          ? clampNum(Number(data.rankingScore), 0, 200_000_000)
          : scorePoints + developmentScore + achievementsCount * 400;

      return {
        uid: String(data.uid ?? d.id),
        displayName: cleanStr(data.displayName, 100, 'Avcı'),
        photoURL: cleanPhotoUrl(data.photoURL),
        bestScore,
        highestRound,
        totalKills: clampNum(Number(data.totalKills ?? 0), 0, 10_000_000),
        characterSkinId: cleanSkinId(data.characterSkinId),
        equippedTitleId: isValidAchievementId(data.equippedTitleId) ? data.equippedTitleId : null,
        scorePoints,
        accountLevel,
        achievementsCount,
        developmentScore,
        rankingScore,
      };
    });

    rows.sort(compareLeaderboardEntries);
    return rows.slice(0, maxRows);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, boardPath);
  }
}
