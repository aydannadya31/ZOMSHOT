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
} from 'firebase/firestore/lite';
import { db, handleFirestoreError, isFirestoreOfflineError, OperationType } from '../firebase';
import { isGoogleAuthUser } from './accountLevel';
import type { WeaponId } from './arsenal';
import { resolvePublicLeaderboardIdentity } from './cloudSave';
import type { GameMapId } from './maps';
import type { GameSettings } from './settings';
import type { HunterId } from './types';

export interface WeeklyChallengeSpec {
  weekId: string; // e.g. "2026-W50"
  rotationIndex: number;
  titleTr: string;
  titleEn: string;
  ruleSummaryTr: string;
  ruleSummaryEn: string;
  mapId: GameMapId;
  forcedWeaponId: WeaponId | null;
  forcedBlackout: boolean;
  zombieSpeedMult: number;
  zombieHpMult: number;
  spawnRateMult: number;
  scoreBonusMult: number;
  rewardTl: number;
}

interface WeeklyChallengeTemplate {
  titleTr: string;
  titleEn: string;
  ruleSummaryTr: string;
  ruleSummaryEn: string;
  mapId: GameMapId;
  forcedWeaponId: WeaponId | null;
  forcedBlackout: boolean;
  zombieSpeedMult: number;
  zombieHpMult: number;
  spawnRateMult: number;
  scoreBonusMult: number;
  rewardTl: number;
}

const WEEKLY_TEMPLATES: readonly WeeklyChallengeTemplate[] = [
  {
    titleTr: 'Zifiri Karanlık Devriyesi',
    titleEn: 'Pitch Black Patrol',
    ruleSummaryTr: 'Sürekli elektrik kesintisi · Sadece el feneri konisi · +%50 Puan',
    ruleSummaryEn: 'Permanent blackout · Flashlight beam only · +50% Score',
    mapId: 'standard',
    forcedWeaponId: null,
    forcedBlackout: true,
    zombieSpeedMult: 1.15,
    zombieHpMult: 1.1,
    spawnRateMult: 1.25,
    scoreBonusMult: 1.5,
    rewardTl: 30,
  },
  {
    titleTr: 'Sadece Pompalı Kuşatması',
    titleEn: 'Shotgun Only Siege',
    ruleSummaryTr: 'Kısa Pompalı sabit · Hızlı sürü dalgaları · +%45 Puan',
    ruleSummaryEn: 'Locked Trench Shotgun · Fast swarms · +45% Score',
    mapId: 'industrial_foundry',
    forcedWeaponId: 'trench_shotgun',
    forcedBlackout: false,
    zombieSpeedMult: 1.22,
    zombieHpMult: 1.0,
    spawnRateMult: 1.35,
    scoreBonusMult: 1.45,
    rewardTl: 30,
  },
  {
    titleTr: 'Hızlı Koşucu Fırtınası',
    titleEn: 'Hyper Runner Blitz',
    ruleSummaryTr: 'Zombiler %35 daha hızlı · Yüksek adrenalin · +%55 Puan',
    ruleSummaryEn: 'Zombies 35% faster · High adrenaline · +55% Score',
    mapId: 'crimson_desert',
    forcedWeaponId: null,
    forcedBlackout: false,
    zombieSpeedMult: 1.35,
    zombieHpMult: 0.9,
    spawnRateMult: 1.4,
    scoreBonusMult: 1.55,
    rewardTl: 35,
  },
  {
    titleTr: 'Keskin Nişancı Gecesi',
    titleEn: 'Sniper Midnight',
    ruleSummaryTr: 'Keskin Nişancı tüfeği + Karanlık · +%50 Puan',
    ruleSummaryEn: 'Scoped Sniper + Blackout darkness · +50% Score',
    mapId: 'frozen_outpost',
    forcedWeaponId: 'scope_sniper',
    forcedBlackout: true,
    zombieSpeedMult: 1.1,
    zombieHpMult: 1.2,
    spawnRateMult: 1.2,
    scoreBonusMult: 1.5,
    rewardTl: 35,
  },
  {
    titleTr: 'Lanetli Bataklık Hayatta Kalma',
    titleEn: 'Cursed Swamp Trial',
    ruleSummaryTr: 'Yoğun bataklık sürüsü · +%60 Puan ödülü',
    ruleSummaryEn: 'Dense cursed bog swarms · +60% Score bonus',
    mapId: 'cursed_swamp',
    forcedWeaponId: null,
    forcedBlackout: false,
    zombieSpeedMult: 1.18,
    zombieHpMult: 1.22,
    spawnRateMult: 1.35,
    scoreBonusMult: 1.6,
    rewardTl: 40,
  },
  {
    titleTr: 'Kozmik Krater Çılgınlığı',
    titleEn: 'Cosmic Crater Frenzy',
    ruleSummaryTr: 'Düşük yerçekimi + yoğun zombi dalgaları · +%65 Puan',
    ruleSummaryEn: 'Low gravity + relentless waves · +65% Score',
    mapId: 'meteor_crater',
    forcedWeaponId: null,
    forcedBlackout: false,
    zombieSpeedMult: 1.25,
    zombieHpMult: 1.2,
    spawnRateMult: 1.45,
    scoreBonusMult: 1.65,
    rewardTl: 45,
  },
];

export function computeIsoWeekId(date = new Date()): { weekId: string; weekIndex: number } {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const weekId = `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  const weekIndex = utc.getUTCFullYear() * 53 + weekNo;
  return { weekId, weekIndex };
}

export function getActiveWeeklyChallenge(date = new Date()): WeeklyChallengeSpec {
  const { weekId, weekIndex } = computeIsoWeekId(date);
  const rotationIndex = Math.abs(weekIndex) % WEEKLY_TEMPLATES.length;
  const tpl = WEEKLY_TEMPLATES[rotationIndex];
  return {
    weekId,
    rotationIndex,
    ...tpl,
  };
}

export interface WeeklyChallengeEntry {
  uid: string;
  weekId: string;
  displayName: string;
  score: number;
  round: number;
  kills: number;
  hunterId: HunterId;
  mapId: GameMapId;
}

export async function submitWeeklyChallengeScore(
  user: User,
  settings: Pick<GameSettings, 'leaderboardOptIn' | 'leaderboardNickname' | 'leaderboardShowGooglePhoto'>,
  payload: {
    weekId: string;
    score: number;
    round: number;
    kills: number;
    hunterId: HunterId;
    mapId: GameMapId;
  }
): Promise<boolean> {
  if (!db || !isGoogleAuthUser(user) || !settings.leaderboardOptIn) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  if (!/^\d{4}-W\d{2}$/.test(payload.weekId)) return false;

  const entryPath = `weeklyChallenges/${payload.weekId}/entries/${user.uid}`;
  const ref = doc(db, 'weeklyChallenges', payload.weekId, 'entries', user.uid);
  const safeScore = Math.max(0, Math.min(100_000_000, Math.floor(payload.score)));
  const safeRound = Math.max(1, Math.min(1000, Math.floor(payload.round)));
  const safeKills = Math.max(0, Math.min(10_000_000, Math.floor(payload.kills)));
  const identity = resolvePublicLeaderboardIdentity(user, settings);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const prevScore = Number(existing.data()?.score ?? 0);
      if (prevScore >= safeScore) return true;
    }
    await setDoc(ref, {
      uid: user.uid,
      weekId: payload.weekId,
      displayName: identity.displayName.slice(0, 100),
      score: safeScore,
      round: safeRound,
      kills: safeKills,
      hunterId: payload.hunterId,
      mapId: payload.mapId,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    if (isFirestoreOfflineError(err)) return false;
    try {
      handleFirestoreError(err, OperationType.WRITE, entryPath);
    } catch {
      console.warn('Weekly challenge score submit failed:', err);
    }
    return false;
  }
}

export async function fetchWeeklyChallengeLeaderboard(
  weekId: string,
  maxRows = 25
): Promise<{ status: 'ready' | 'empty' | 'offline' | 'error'; rows: WeeklyChallengeEntry[] }> {
  if (!db) return { status: 'error', rows: [] };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { status: 'offline', rows: [] };
  }
  if (!/^\d{4}-W\d{2}$/.test(weekId)) {
    return { status: 'empty', rows: [] };
  }

  const safeLimit = Math.max(1, Math.min(50, Math.floor(maxRows)));
  try {
    const q = query(
      collection(db, 'weeklyChallenges', weekId, 'entries'),
      orderBy('score', 'desc'),
      limit(safeLimit)
    );
    const snap = await getDocs(q);
    const rows: WeeklyChallengeEntry[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        weekId: String(data.weekId ?? weekId),
        displayName: String(data.displayName ?? 'Avcı').slice(0, 100),
        score: Math.max(0, Math.floor(Number(data.score ?? 0))),
        round: Math.max(1, Math.floor(Number(data.round ?? 1))),
        kills: Math.max(0, Math.floor(Number(data.kills ?? 0))),
        hunterId: (data.hunterId as HunterId) ?? 'male',
        mapId: (data.mapId as GameMapId) ?? 'standard',
      };
    });
    return { status: rows.length > 0 ? 'ready' : 'empty', rows };
  } catch (err) {
    if (isFirestoreOfflineError(err)) return { status: 'offline', rows: [] };
    console.warn('Weekly challenge leaderboard fetch failed:', err);
    return { status: 'error', rows: [] };
  }
}
