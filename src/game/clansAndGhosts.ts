import type { User } from 'firebase/auth';
import {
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
} from 'firebase/firestore/lite';
import { db, handleFirestoreError, isFirestoreOfflineError, OperationType } from '../firebase';
import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';
import { isGoogleAuthUser } from './accountLevel';
import { resolvePublicLeaderboardIdentity } from './cloudSave';
import type { GameMapId } from './maps';
import type { HunterId } from './types';

// ============================================================================
// CLAN / SQUAD SYSTEM
// ============================================================================

export interface ClanSummary {
  id: string;
  name: string;
  tag: string; // 2-5 uppercase alphanumeric
  ownerUid: string;
  ownerName: string;
  memberCount: number;
  weeklyKills: number;
  weeklyExtractions: number;
  totalScore: number;
  weeklyGoalKills: number;
}

export interface ClanMemberRecord {
  uid: string;
  clanId: string;
  displayName: string;
  role: 'owner' | 'member';
  contributedKills: number;
  contributedScore: number;
}

const MY_CLAN_STORAGE_KEY = 'zomshot_my_clan_id_v1';
const LOCAL_CLAN_CACHE_KEY = 'zomshot_local_clan_v1';
export const DEFAULT_CLAN_WEEKLY_GOAL_KILLS = 1500;

export function normalizeClanTag(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 5);
}

export function normalizeClanName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 28);
}

export function makeClanIdFromTag(tag: string): string {
  return `clan_${normalizeClanTag(tag).toLowerCase()}`;
}

export function loadSavedMyClanId(): string | null {
  try {
    const val = getScopedStorageItem(MY_CLAN_STORAGE_KEY);
    return val && val.trim().length > 0 ? val.trim() : null;
  } catch {
    return null;
  }
}

export function saveMyClanId(clanId: string | null): void {
  try {
    setScopedStorageItem(MY_CLAN_STORAGE_KEY, clanId ?? '');
  } catch {
    // ignore
  }
}

export function loadLocalFallbackClan(): ClanSummary | null {
  try {
    const raw = getScopedStorageItem(LOCAL_CLAN_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ClanSummary>;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.name !== 'string') return null;
    return {
      id: parsed.id,
      name: parsed.name,
      tag: typeof parsed.tag === 'string' ? parsed.tag : 'SQD',
      ownerUid: typeof parsed.ownerUid === 'string' ? parsed.ownerUid : 'local',
      ownerName: typeof parsed.ownerName === 'string' ? parsed.ownerName : 'Avcı',
      memberCount: typeof parsed.memberCount === 'number' ? parsed.memberCount : 1,
      weeklyKills: typeof parsed.weeklyKills === 'number' ? parsed.weeklyKills : 0,
      weeklyExtractions: typeof parsed.weeklyExtractions === 'number' ? parsed.weeklyExtractions : 0,
      totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
      weeklyGoalKills: typeof parsed.weeklyGoalKills === 'number' ? parsed.weeklyGoalKills : DEFAULT_CLAN_WEEKLY_GOAL_KILLS,
    };
  } catch {
    return null;
  }
}

export function saveLocalFallbackClan(clan: ClanSummary | null): void {
  try {
    setScopedStorageItem(LOCAL_CLAN_CACHE_KEY, clan ? JSON.stringify(clan) : '');
  } catch {
    // ignore
  }
}

export async function fetchTopClans(maxCount = 20): Promise<ClanSummary[]> {
  if (!db) {
    const local = loadLocalFallbackClan();
    return local ? [local] : [];
  }
  const safeLimit = Math.max(1, Math.min(50, Math.floor(maxCount)));
  try {
    const q = query(collection(db, 'clans'), orderBy('totalScore', 'desc'), limit(safeLimit));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        name: typeof data.name === 'string' ? data.name : 'Tim',
        tag: typeof data.tag === 'string' ? data.tag : 'ZMS',
        ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
        ownerName: typeof data.ownerName === 'string' ? data.ownerName : 'Avcı',
        memberCount: typeof data.memberCount === 'number' ? data.memberCount : 1,
        weeklyKills: typeof data.weeklyKills === 'number' ? data.weeklyKills : 0,
        weeklyExtractions: typeof data.weeklyExtractions === 'number' ? data.weeklyExtractions : 0,
        totalScore: typeof data.totalScore === 'number' ? data.totalScore : 0,
        weeklyGoalKills: typeof data.weeklyGoalKills === 'number' ? data.weeklyGoalKills : DEFAULT_CLAN_WEEKLY_GOAL_KILLS,
      };
    });
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      const local = loadLocalFallbackClan();
      return local ? [local] : [];
    }
    return [];
  }
}

export async function fetchClanById(clanId: string): Promise<ClanSummary | null> {
  if (!clanId) return null;
  if (!db) {
    const local = loadLocalFallbackClan();
    return local && local.id === clanId ? local : null;
  }
  try {
    const snap = await getDoc(doc(db, 'clans', clanId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      id: snap.id,
      name: typeof data.name === 'string' ? data.name : 'Tim',
      tag: typeof data.tag === 'string' ? data.tag : 'ZMS',
      ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
      ownerName: typeof data.ownerName === 'string' ? data.ownerName : 'Avcı',
      memberCount: typeof data.memberCount === 'number' ? data.memberCount : 1,
      weeklyKills: typeof data.weeklyKills === 'number' ? data.weeklyKills : 0,
      weeklyExtractions: typeof data.weeklyExtractions === 'number' ? data.weeklyExtractions : 0,
      totalScore: typeof data.totalScore === 'number' ? data.totalScore : 0,
      weeklyGoalKills: typeof data.weeklyGoalKills === 'number' ? data.weeklyGoalKills : DEFAULT_CLAN_WEEKLY_GOAL_KILLS,
    };
  } catch {
    const local = loadLocalFallbackClan();
    return local && local.id === clanId ? local : null;
  }
}

export async function createClan(
  user: User | null,
  rawName: string,
  rawTag: string,
  fallbackDisplayName: string
): Promise<{ ok: boolean; clan?: ClanSummary; error?: string }> {
  const name = normalizeClanName(rawName);
  const tag = normalizeClanTag(rawTag);
  if (name.length < 3) return { ok: false, error: 'Tim adı en az 3 karakter olmalıdır.' };
  if (tag.length < 2) return { ok: false, error: 'Tim etiketi 2-5 harf/rakam olmalıdır.' };

  const clanId = makeClanIdFromTag(tag);
  const identity = user
    ? resolvePublicLeaderboardIdentity(user, {
        leaderboardNickname: fallbackDisplayName,
        leaderboardShowGooglePhoto: false,
      })
    : { displayName: fallbackDisplayName || 'Avcı' };
  const summary: ClanSummary = {
    id: clanId,
    name,
    tag,
    ownerUid: user?.uid ?? 'local_player',
    ownerName: identity.displayName,
    memberCount: 1,
    weeklyKills: 0,
    weeklyExtractions: 0,
    totalScore: 0,
    weeklyGoalKills: DEFAULT_CLAN_WEEKLY_GOAL_KILLS,
  };

  if (!db || !user || !isGoogleAuthUser(user)) {
    saveMyClanId(clanId);
    saveLocalFallbackClan(summary);
    return { ok: true, clan: summary };
  }

  try {
    const clanRef = doc(db, 'clans', clanId);
    const existing = await getDoc(clanRef);
    if (existing.exists()) {
      return { ok: false, error: 'Bu etiketle bir tim zaten var. Başka bir etiket seçin.' };
    }
    await setDoc(clanRef, {
      ...summary,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'clans', clanId, 'members', user.uid), {
      uid: user.uid,
      clanId,
      displayName: identity.displayName,
      role: 'owner',
      contributedKills: 0,
      contributedScore: 0,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    saveMyClanId(clanId);
    saveLocalFallbackClan(summary);
    return { ok: true, clan: summary };
  } catch (err) {
    if (!isFirestoreOfflineError(err)) {
      handleFirestoreError(err, OperationType.CREATE, `clans/${clanId}`);
    }
    return { ok: false, error: 'Tim oluşturulamadı. Bağlantınızı kontrol edin.' };
  }
}

export async function joinClan(
  user: User | null,
  clan: ClanSummary,
  fallbackDisplayName: string
): Promise<{ ok: boolean; clan?: ClanSummary; error?: string }> {
  const identity = user
    ? resolvePublicLeaderboardIdentity(user, {
        leaderboardNickname: fallbackDisplayName,
        leaderboardShowGooglePhoto: false,
      })
    : { displayName: fallbackDisplayName || 'Avcı' };
  if (!db || !user || !isGoogleAuthUser(user)) {
    const joined = { ...clan, memberCount: Math.max(1, clan.memberCount + 1) };
    saveMyClanId(clan.id);
    saveLocalFallbackClan(joined);
    return { ok: true, clan: joined };
  }
  try {
    const memberRef = doc(db, 'clans', clan.id, 'members', user.uid);
    const existing = await getDoc(memberRef);
    if (!existing.exists()) {
      await setDoc(memberRef, {
        uid: user.uid,
        clanId: clan.id,
        displayName: identity.displayName,
        role: 'member',
        contributedKills: 0,
        contributedScore: 0,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'clans', clan.id), {
        memberCount: Math.min(500, clan.memberCount + 1),
        updatedAt: serverTimestamp(),
      });
    }
    const updated = { ...clan, memberCount: existing.exists() ? clan.memberCount : clan.memberCount + 1 };
    saveMyClanId(clan.id);
    saveLocalFallbackClan(updated);
    return { ok: true, clan: updated };
  } catch (err) {
    if (!isFirestoreOfflineError(err)) {
      handleFirestoreError(err, OperationType.WRITE, `clans/${clan.id}/members/${user.uid}`);
    }
    return { ok: false, error: 'Time katılınamadı.' };
  }
}

export async function leaveClan(user: User | null, clan: ClanSummary): Promise<void> {
  saveMyClanId(null);
  saveLocalFallbackClan(null);
  if (!db || !user || !isGoogleAuthUser(user)) return;
  try {
    if (clan.memberCount > 1) {
      await updateDoc(doc(db, 'clans', clan.id), {
        memberCount: Math.max(1, clan.memberCount - 1),
        updatedAt: serverTimestamp(),
      });
    }
    await deleteDoc(doc(db, 'clans', clan.id, 'members', user.uid));
  } catch {
    // non-fatal cleanup
  }
}

export async function contributeRunToClan(
  user: User | null,
  clan: ClanSummary | null,
  killsDelta: number,
  scoreDelta: number,
  extracted: boolean
): Promise<ClanSummary | null> {
  if (!clan) return null;
  const safeKills = Math.max(0, Math.floor(killsDelta));
  const safeScore = Math.max(0, Math.floor(scoreDelta));
  const safeExt = extracted ? 1 : 0;
  const updated: ClanSummary = {
    ...clan,
    weeklyKills: clan.weeklyKills + safeKills,
    weeklyExtractions: clan.weeklyExtractions + safeExt,
    totalScore: clan.totalScore + safeScore,
  };
  saveLocalFallbackClan(updated);

  if (!db || !user || !isGoogleAuthUser(user)) return updated;
  try {
    await updateDoc(doc(db, 'clans', clan.id), {
      weeklyKills: updated.weeklyKills,
      weeklyExtractions: updated.weeklyExtractions,
      totalScore: updated.totalScore,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore offline contribution failures
  }
  return updated;
}

// ============================================================================
// ASYNC GHOST REPLAY SYSTEM
// ============================================================================

export interface GhostCheckpoint {
  t: number; // seconds elapsed
  score: number;
  kills: number;
  round: number;
}

export interface GhostRunRecord {
  uid: string;
  displayName: string;
  hunterId: HunterId;
  mapId: GameMapId;
  finalScore: number;
  finalKills: number;
  finalRound: number;
  durationSec: number;
  checkpoints: GhostCheckpoint[];
}

const PERSONAL_GHOST_KEY = 'zomshot_personal_ghost_v1';
export const MAX_GHOST_CHECKPOINTS = 60;

export function compressGhostCheckpoints(points: GhostCheckpoint[]): GhostCheckpoint[] {
  if (points.length <= MAX_GHOST_CHECKPOINTS) return points;
  const stride = Math.ceil(points.length / MAX_GHOST_CHECKPOINTS);
  const out: GhostCheckpoint[] = [];
  for (let i = 0; i < points.length; i += stride) {
    out.push(points[i]);
  }
  const last = points[points.length - 1];
  if (out[out.length - 1] !== last) {
    if (out.length >= MAX_GHOST_CHECKPOINTS) {
      out[out.length - 1] = last;
    } else {
      out.push(last);
    }
  }
  return out;
}

export function sanitizeGhostRun(raw: unknown): GhostRunRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.finalScore !== 'number' || !Number.isFinite(r.finalScore)) return null;
  const checkpoints: GhostCheckpoint[] = Array.isArray(r.checkpoints)
    ? r.checkpoints
        .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object')
        .map((c) => ({
          t: typeof c.t === 'number' && Number.isFinite(c.t) ? Math.max(0, Math.round(c.t)) : 0,
          score: typeof c.score === 'number' && Number.isFinite(c.score) ? Math.max(0, Math.round(c.score)) : 0,
          kills: typeof c.kills === 'number' && Number.isFinite(c.kills) ? Math.max(0, Math.round(c.kills)) : 0,
          round: typeof c.round === 'number' && Number.isFinite(c.round) ? Math.max(1, Math.round(c.round)) : 1,
        }))
        .slice(0, MAX_GHOST_CHECKPOINTS)
    : [];
  return {
    uid: typeof r.uid === 'string' ? r.uid : 'local',
    displayName: typeof r.displayName === 'string' ? r.displayName.slice(0, 32) : 'Kişisel Rekor',
    hunterId: (typeof r.hunterId === 'string' ? r.hunterId : 'male') as HunterId,
    mapId: (typeof r.mapId === 'string' ? r.mapId : 'standard') as GameMapId,
    finalScore: Math.max(0, Math.round(r.finalScore)),
    finalKills: typeof r.finalKills === 'number' ? Math.max(0, Math.round(r.finalKills)) : 0,
    finalRound: typeof r.finalRound === 'number' ? Math.max(1, Math.round(r.finalRound)) : 1,
    durationSec: typeof r.durationSec === 'number' ? Math.max(1, Math.round(r.durationSec)) : 1,
    checkpoints,
  };
}

export function loadPersonalBestGhost(): GhostRunRecord | null {
  try {
    const raw = getScopedStorageItem(PERSONAL_GHOST_KEY);
    if (!raw) return null;
    return sanitizeGhostRun(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function savePersonalBestGhostIfHigher(candidate: GhostRunRecord): {
  saved: boolean;
  best: GhostRunRecord;
} {
  const existing = loadPersonalBestGhost();
  if (existing && existing.finalScore >= candidate.finalScore) {
    return { saved: false, best: existing };
  }
  const clean: GhostRunRecord = {
    ...candidate,
    checkpoints: compressGhostCheckpoints(candidate.checkpoints),
  };
  try {
    setScopedStorageItem(PERSONAL_GHOST_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
  return { saved: true, best: clean };
}

export function interpolateGhostAtTime(
  ghost: GhostRunRecord | null,
  elapsedSec: number
): { score: number; kills: number; round: number } | null {
  if (!ghost || ghost.checkpoints.length === 0) return null;
  const pts = ghost.checkpoints;
  if (elapsedSec <= pts[0].t) {
    const frac = pts[0].t > 0 ? Math.max(0, elapsedSec / pts[0].t) : 1;
    return {
      score: Math.round(pts[0].score * frac),
      kills: Math.round(pts[0].kills * frac),
      round: pts[0].round,
    };
  }
  const last = pts[pts.length - 1];
  if (elapsedSec >= last.t) {
    return { score: ghost.finalScore, kills: ghost.finalKills, round: ghost.finalRound };
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (elapsedSec >= a.t && elapsedSec <= b.t) {
      const span = Math.max(0.001, b.t - a.t);
      const frac = (elapsedSec - a.t) / span;
      return {
        score: Math.round(a.score + (b.score - a.score) * frac),
        kills: Math.round(a.kills + (b.kills - a.kills) * frac),
        round: Math.round(a.round + (b.round - a.round) * frac),
      };
    }
  }
  return { score: ghost.finalScore, kills: ghost.finalKills, round: ghost.finalRound };
}

export async function uploadGhostRun(
  user: User | null,
  record: GhostRunRecord,
  fallbackDisplayName: string
): Promise<boolean> {
  if (!db || !user || !isGoogleAuthUser(user)) return false;
  const identity = resolvePublicLeaderboardIdentity(user, {
    leaderboardNickname: fallbackDisplayName,
    leaderboardShowGooglePhoto: false,
  });
  const compact = compressGhostCheckpoints(record.checkpoints);
  try {
    const ref = doc(db, 'ghostRuns', user.uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const prevScore = existing.data()?.finalScore;
      if (typeof prevScore === 'number' && prevScore >= record.finalScore) {
        return false;
      }
    }
    await setDoc(ref, {
      uid: user.uid,
      displayName: identity.displayName,
      hunterId: record.hunterId,
      mapId: record.mapId,
      finalScore: Math.round(record.finalScore),
      finalKills: Math.round(record.finalKills),
      finalRound: Math.round(record.finalRound),
      durationSec: Math.max(1, Math.round(record.durationSec)),
      checkpoints: compact,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function fetchPublicGhostRuns(maxCount = 15): Promise<GhostRunRecord[]> {
  if (!db) return [];
  const safeLimit = Math.max(1, Math.min(25, Math.floor(maxCount)));
  try {
    const q = query(collection(db, 'ghostRuns'), orderBy('finalScore', 'desc'), limit(safeLimit));
    const snap = await getDocs(q);
    const results: GhostRunRecord[] = [];
    for (const d of snap.docs) {
      const parsed = sanitizeGhostRun({ ...d.data(), uid: d.id });
      if (parsed) results.push(parsed);
    }
    return results;
  } catch {
    return [];
  }
}
