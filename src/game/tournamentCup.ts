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
import { db } from '../firebase';
import { isGoogleAuthUser } from './accountLevel';
import { resolvePublicLeaderboardIdentity } from './cloudSave';
import type { GameMapId } from './maps';
import type { HunterId } from './types';

export type LeagueTierId = 'bronze' | 'silver' | 'gold' | 'diamond' | 'legend';

export interface LeagueTierSpec {
  id: LeagueTierId;
  nameTr: string;
  nameEn: string;
  titleTr: string;
  titleEn: string;
  minScore: number;
  accentHex: string;
}

export const TOURNAMENT_DURATION_SEC = 300; // 5-minute fixed-seed Sprint Cup

export const LEAGUE_TIERS: readonly LeagueTierSpec[] = [
  {
    id: 'bronze',
    nameTr: 'Bronz Ligi',
    nameEn: 'Bronze League',
    titleTr: 'Kupa Adayı',
    titleEn: 'Cup Contender',
    minScore: 0,
    accentHex: '#CD7F32',
  },
  {
    id: 'silver',
    nameTr: 'Gümüş Ligi',
    nameEn: 'Silver League',
    titleTr: 'Gümüş Nişancı',
    titleEn: 'Silver Marksman',
    minScore: 2500,
    accentHex: '#CBD5E1',
  },
  {
    id: 'gold',
    nameTr: 'Altın Ligi',
    nameEn: 'Gold League',
    titleTr: 'Altın Devriye',
    titleEn: 'Gold Patrol',
    minScore: 6000,
    accentHex: '#FFC461',
  },
  {
    id: 'diamond',
    nameTr: 'Elmas Ligi',
    nameEn: 'Diamond League',
    titleTr: 'Elmas Komutan',
    titleEn: 'Diamond Commander',
    minScore: 12000,
    accentHex: '#7BE8FF',
  },
  {
    id: 'legend',
    nameTr: 'Efsane Ligi',
    nameEn: 'Legend League',
    titleTr: 'Hafta Sonu Efsanesi',
    titleEn: 'Weekend Legend',
    minScore: 22000,
    accentHex: '#66D9C3',
  },
];

export interface TournamentCupSpec {
  cupId: string; // CUP-YYYY-WXX
  titleTr: string;
  titleEn: string;
  mapId: GameMapId;
  fixedSeed: number;
  durationSec: number;
}

export interface TournamentEntry {
  uid: string;
  cupId: string;
  displayName: string;
  score: number;
  kills: number;
  league: LeagueTierId;
  hunterId: HunterId;
}

const CUP_MAPS: readonly GameMapId[] = [
  'obsidian_citadel',
  'industrial_foundry',
  'crimson_desert',
  'frozen_outpost',
  'crystal_cavern',
  'meteor_crater',
  'sunken_temple',
];

export function getIsoWeekParts(nowMs = Date.now()): { year: number; week: number } {
  const d = new Date(nowMs);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return { year: utc.getUTCFullYear(), week };
}

export function getActiveTournamentCup(nowMs = Date.now()): TournamentCupSpec {
  const { year, week } = getIsoWeekParts(nowMs);
  const cupId = `CUP-${year}-W${String(week).padStart(2, '0')}`;
  const mapId = CUP_MAPS[(year + week) % CUP_MAPS.length];
  const fixedSeed = (year * 100 + week) * 7919;
  return {
    cupId,
    titleTr: `Hafta Sonu Kupası #${week}`,
    titleEn: `Weekend Cup #${week}`,
    mapId,
    fixedSeed,
    durationSec: TOURNAMENT_DURATION_SEC,
  };
}

export function resolveLeagueTier(score: number): LeagueTierSpec {
  let best = LEAGUE_TIERS[0];
  for (const tier of LEAGUE_TIERS) {
    if (score >= tier.minScore) {
      best = tier;
    }
  }
  return best;
}

export async function submitTournamentScore(
  user: User | null,
  cupId: string,
  score: number,
  kills: number,
  hunterId: HunterId,
  fallbackDisplayName: string
): Promise<boolean> {
  if (!db || !user || !isGoogleAuthUser(user)) return false;
  const safeScore = Math.max(0, Math.round(score));
  const safeKills = Math.max(0, Math.round(kills));
  const league = resolveLeagueTier(safeScore).id;
  const identity = resolvePublicLeaderboardIdentity(user, {
    leaderboardNickname: fallbackDisplayName,
    leaderboardShowGooglePhoto: false,
  });
  try {
    const ref = doc(db, 'tournaments', cupId, 'entries', user.uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const prev = existing.data()?.score;
      if (typeof prev === 'number' && prev >= safeScore) {
        return false;
      }
    }
    await setDoc(ref, {
      uid: user.uid,
      cupId,
      displayName: identity.displayName.slice(0, 60),
      score: safeScore,
      kills: safeKills,
      league,
      hunterId,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function fetchTournamentStandings(
  cupId: string,
  maxCount = 25
): Promise<TournamentEntry[]> {
  if (!db) return [];
  try {
    const q = query(
      collection(db, 'tournaments', cupId, 'entries'),
      orderBy('score', 'desc'),
      limit(Math.max(1, Math.min(50, maxCount)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const score = typeof data.score === 'number' ? data.score : 0;
      return {
        uid: d.id,
        cupId,
        displayName: typeof data.displayName === 'string' ? data.displayName : 'Avcı',
        score,
        kills: typeof data.kills === 'number' ? data.kills : 0,
        league: resolveLeagueTier(score).id,
        hunterId: (typeof data.hunterId === 'string' ? data.hunterId : 'male') as HunterId,
      };
    });
  } catch {
    return [];
  }
}
