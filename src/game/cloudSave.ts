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
    return {
      uid: String(d.uid ?? user.uid),
      displayName: cleanStr(d.displayName, 100, user.displayName ?? 'Hunter'),
      email: typeof d.email === 'string' ? d.email : undefined,
      photoURL: cleanPhotoUrl(d.photoURL),
      bestScore: clampNum(Number(d.bestScore ?? 0), 0, 100_000_000),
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
  existingCreatedAt?: Timestamp;
}

/**
 * Persists private profile + public non-PII leaderboard entry strictly conforming
 * to firebase-blueprint.json & firestore.rules.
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

  // Sync non-PII public leaderboard entry
  try {
    const leaderboardPayload = {
      uid: user.uid,
      displayName: displayName || 'Avcı',
      photoURL,
      bestScore,
      highestRound,
      totalKills,
      characterSkinId: skinId,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'leaderboard', user.uid), leaderboardPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, boardPath);
  }
}

/**
 * Fetches top high scores from the non-PII leaderboard collection (requires signed-in user).
 */
export async function fetchTopLeaderboard(maxRows = 5): Promise<LeaderboardRow[]> {
  if (!db) return [];
  const boardPath = 'leaderboard';
  try {
    const q = query(collection(db, 'leaderboard'), orderBy('bestScore', 'desc'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        displayName: cleanStr(data.displayName, 100, 'Avcı'),
        photoURL: cleanPhotoUrl(data.photoURL),
        bestScore: clampNum(Number(data.bestScore ?? 0), 0, 100_000_000),
        highestRound: clampNum(Number(data.highestRound ?? 1), 1, 1000),
        totalKills: clampNum(Number(data.totalKills ?? 0), 0, 10_000_000),
        characterSkinId: cleanSkinId(data.characterSkinId),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, boardPath);
  }
}
