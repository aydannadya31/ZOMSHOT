import type { User } from 'firebase/auth';
import { getRealtimeDb, handleFirestoreError, isFirestoreOfflineError, OperationType } from '../firebase';
import { isGoogleAuthUser } from './accountLevel';
import { resolvePublicLeaderboardIdentity } from './cloudSave';
import type { GameMapId } from './maps';
import type { HunterId } from './types';

export interface CoopRoomInfo {
  roomCode: string;
  hostUid: string;
  hostName: string;
  mapId: GameMapId;
  worldSeed: number;
  status: 'lobby' | 'playing' | 'ended';
  maxPlayers: number;
}

export interface CoopPlayerState {
  uid: string;
  roomCode: string;
  displayName: string;
  hunterId: HunterId;
  x: number;
  y: number;
  aimAngle: number;
  hp: number;
  maxHp: number;
  downed: boolean;
  reviveRequestedBy: string;
  kills: number;
  score: number;
  ready: boolean;
}

export interface CoopSupplyDrop {
  id: string;
  roomCode: string;
  dropperUid: string;
  dropperName: string;
  x: number;
  y: number;
  claimedBy: string;
}

export const COOP_MAX_PLAYERS = 4;
export const COOP_REVIVE_RADIUS = 115;
export const COOP_SYNERGY_RADIUS = 380;
export const COOP_DOWNED_DURATION_SEC = 20;

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function generateCoopRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  }
  return code;
}

export function computeCoopSynergyMultiplier(
  playerX: number,
  playerY: number,
  teammates: CoopPlayerState[]
): { nearbyCount: number; damageMult: number } {
  let nearby = 0;
  for (const mate of teammates) {
    if (mate.downed || mate.hp <= 0) continue;
    if (Math.hypot(mate.x - playerX, mate.y - playerY) <= COOP_SYNERGY_RADIUS) {
      nearby += 1;
    }
  }
  const capped = Math.min(3, nearby);
  return {
    nearbyCount: capped,
    damageMult: Number((1 + capped * 0.1).toFixed(2)),
  };
}

export async function createCoopRoom(
  user: User | null,
  mapId: GameMapId,
  hunterId: HunterId,
  fallbackDisplayName: string
): Promise<{ ok: boolean; room?: CoopRoomInfo; error?: string }> {
  if (!user || !isGoogleAuthUser(user)) {
    return {
      ok: false,
      error: 'Gerçek zamanlı Co-Op odası kurmak için Google ile giriş yapın.',
    };
  }
  const rtDb = await getRealtimeDb();
  if (!rtDb) {
    return { ok: false, error: 'Gerçek zamanlı sunucu bağlantısı başlatılamadı.' };
  }
  const fs = await import('firebase/firestore');
  const roomCode = generateCoopRoomCode();
  const identity = resolvePublicLeaderboardIdentity(user, {
    leaderboardNickname: fallbackDisplayName,
    leaderboardShowGooglePhoto: false,
  });
  const worldSeed = Math.floor(100000 + Math.random() * 899999);
  const info: CoopRoomInfo = {
    roomCode,
    hostUid: user.uid,
    hostName: identity.displayName.slice(0, 60),
    mapId,
    worldSeed,
    status: 'lobby',
    maxPlayers: COOP_MAX_PLAYERS,
  };

  try {
    await fs.setDoc(fs.doc(rtDb, 'coopRooms', roomCode), {
      ...info,
      createdAt: fs.serverTimestamp(),
      updatedAt: fs.serverTimestamp(),
    });
    await fs.setDoc(fs.doc(rtDb, 'coopRooms', roomCode, 'players', user.uid), {
      uid: user.uid,
      roomCode,
      displayName: identity.displayName.slice(0, 60),
      hunterId,
      x: 0,
      y: 0,
      aimAngle: 0,
      hp: 100,
      maxHp: 100,
      downed: false,
      reviveRequestedBy: '',
      kills: 0,
      score: 0,
      ready: true,
      updatedAt: fs.serverTimestamp(),
    });
    return { ok: true, room: info };
  } catch (err) {
    if (!isFirestoreOfflineError(err)) {
      handleFirestoreError(err, OperationType.CREATE, `coopRooms/${roomCode}`);
    }
    return { ok: false, error: 'Oda oluşturulamadı. Bağlantınızı kontrol edin.' };
  }
}

export async function joinCoopRoom(
  user: User | null,
  rawCode: string,
  hunterId: HunterId,
  fallbackDisplayName: string
): Promise<{ ok: boolean; room?: CoopRoomInfo; error?: string }> {
  const roomCode = normalizeRoomCode(rawCode);
  if (roomCode.length !== 6) {
    return { ok: false, error: 'Oda kodu 6 karakter olmalıdır.' };
  }
  if (!user || !isGoogleAuthUser(user)) {
    return { ok: false, error: 'Co-Op odasına katılmak için Google ile giriş yapın.' };
  }
  const rtDb = await getRealtimeDb();
  if (!rtDb) return { ok: false, error: 'Gerçek zamanlı bağlantı kurulamadı.' };
  const fs = await import('firebase/firestore');

  try {
    const roomSnap = await fs.getDoc(fs.doc(rtDb, 'coopRooms', roomCode));
    if (!roomSnap.exists()) {
      return { ok: false, error: 'Bu kodla aktif bir oda bulunamadı.' };
    }
    const d = roomSnap.data() as Record<string, unknown>;
    if (d.status === 'ended') {
      return { ok: false, error: 'Bu Co-Op odası sona ermiş.' };
    }
    const playersSnap = await fs.getDocs(
      fs.query(fs.collection(rtDb, 'coopRooms', roomCode, 'players'), fs.limit(COOP_MAX_PLAYERS))
    );
    const alreadyIn = playersSnap.docs.some((p) => p.id === user.uid);
    if (!alreadyIn && playersSnap.size >= COOP_MAX_PLAYERS) {
      return { ok: false, error: 'Oda dolu (maksimum 4 oyuncu).' };
    }
    const identity = resolvePublicLeaderboardIdentity(user, {
      leaderboardNickname: fallbackDisplayName,
      leaderboardShowGooglePhoto: false,
    });
    await fs.setDoc(fs.doc(rtDb, 'coopRooms', roomCode, 'players', user.uid), {
      uid: user.uid,
      roomCode,
      displayName: identity.displayName.slice(0, 60),
      hunterId,
      x: 45,
      y: 45,
      aimAngle: 0,
      hp: 100,
      maxHp: 100,
      downed: false,
      reviveRequestedBy: '',
      kills: 0,
      score: 0,
      ready: true,
      updatedAt: fs.serverTimestamp(),
    });
    return {
      ok: true,
      room: {
        roomCode,
        hostUid: String(d.hostUid ?? ''),
        hostName: String(d.hostName ?? 'Host'),
        mapId: (typeof d.mapId === 'string' ? d.mapId : 'standard') as GameMapId,
        worldSeed: typeof d.worldSeed === 'number' ? d.worldSeed : 1337,
        status: (d.status === 'playing' ? 'playing' : 'lobby') as 'lobby' | 'playing',
        maxPlayers: COOP_MAX_PLAYERS,
      },
    };
  } catch (err) {
    if (!isFirestoreOfflineError(err)) {
      handleFirestoreError(err, OperationType.WRITE, `coopRooms/${roomCode}/players/${user.uid}`);
    }
    return { ok: false, error: 'Odaya katılınamadı.' };
  }
}

export async function setCoopRoomStatus(
  user: User | null,
  roomCode: string,
  status: 'lobby' | 'playing' | 'ended'
): Promise<boolean> {
  if (!user || !isGoogleAuthUser(user)) return false;
  const rtDb = await getRealtimeDb();
  if (!rtDb) return false;
  const fs = await import('firebase/firestore');
  try {
    await fs.updateDoc(fs.doc(rtDb, 'coopRooms', roomCode), {
      status,
      updatedAt: fs.serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function leaveCoopRoom(user: User | null, roomCode: string): Promise<void> {
  if (!user || !isGoogleAuthUser(user) || !roomCode) return;
  const rtDb = await getRealtimeDb();
  if (!rtDb) return;
  const fs = await import('firebase/firestore');
  try {
    await fs.deleteDoc(fs.doc(rtDb, 'coopRooms', roomCode, 'players', user.uid));
  } catch {
    // non-fatal cleanup
  }
}

export async function syncCoopPlayerState(
  user: User | null,
  roomCode: string,
  payload: {
    displayName: string;
    hunterId: HunterId;
    x: number;
    y: number;
    aimAngle: number;
    hp: number;
    maxHp: number;
    downed: boolean;
    kills: number;
    score: number;
  }
): Promise<void> {
  if (!user || !isGoogleAuthUser(user) || !roomCode) return;
  const rtDb = await getRealtimeDb();
  if (!rtDb) return;
  const fs = await import('firebase/firestore');
  try {
    await fs.updateDoc(fs.doc(rtDb, 'coopRooms', roomCode, 'players', user.uid), {
      displayName: payload.displayName.slice(0, 60),
      hunterId: payload.hunterId,
      x: Math.round(Math.max(-500000, Math.min(500000, payload.x))),
      y: Math.round(Math.max(-500000, Math.min(500000, payload.y))),
      aimAngle: Number(payload.aimAngle.toFixed(2)),
      hp: Math.max(0, Math.round(payload.hp)),
      maxHp: Math.max(1, Math.round(payload.maxHp)),
      downed: payload.downed,
      kills: Math.max(0, Math.round(payload.kills)),
      score: Math.max(0, Math.round(payload.score)),
      updatedAt: fs.serverTimestamp(),
    });
  } catch {
    // non-fatal sync drop
  }
}

export async function reviveCoopTeammate(
  user: User | null,
  roomCode: string,
  targetUid: string
): Promise<boolean> {
  if (!user || !isGoogleAuthUser(user) || !roomCode || !targetUid || targetUid === user.uid) {
    return false;
  }
  const rtDb = await getRealtimeDb();
  if (!rtDb) return false;
  const fs = await import('firebase/firestore');
  try {
    await fs.updateDoc(fs.doc(rtDb, 'coopRooms', roomCode, 'players', targetUid), {
      downed: false,
      reviveRequestedBy: user.uid,
      updatedAt: fs.serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function dropCoopSupplyCrate(
  user: User | null,
  roomCode: string,
  x: number,
  y: number,
  displayName: string
): Promise<boolean> {
  if (!user || !isGoogleAuthUser(user) || !roomCode) return false;
  const rtDb = await getRealtimeDb();
  if (!rtDb) return false;
  const fs = await import('firebase/firestore');
  const dropId = `drop_${user.uid.slice(0, 6)}_${Date.now().toString(36)}`;
  try {
    await fs.setDoc(fs.doc(rtDb, 'coopRooms', roomCode, 'drops', dropId), {
      id: dropId,
      roomCode,
      dropperUid: user.uid,
      dropperName: displayName.slice(0, 60),
      x: Math.round(x),
      y: Math.round(y),
      claimedBy: '',
      createdAt: fs.serverTimestamp(),
      updatedAt: fs.serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function claimCoopSupplyCrate(
  user: User | null,
  roomCode: string,
  dropId: string
): Promise<boolean> {
  if (!user || !isGoogleAuthUser(user) || !roomCode || !dropId) return false;
  const rtDb = await getRealtimeDb();
  if (!rtDb) return false;
  const fs = await import('firebase/firestore');
  try {
    await fs.updateDoc(fs.doc(rtDb, 'coopRooms', roomCode, 'drops', dropId), {
      claimedBy: user.uid,
      updatedAt: fs.serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export async function subscribeCoopRoom(
  roomCode: string,
  callbacks: {
    onRoom: (room: CoopRoomInfo | null) => void;
    onPlayers: (players: CoopPlayerState[]) => void;
    onDrops: (drops: CoopSupplyDrop[]) => void;
  }
): Promise<() => void> {
  const rtDb = await getRealtimeDb();
  if (!rtDb || !roomCode) return () => {};
  const fs = await import('firebase/firestore');

  const unsubRoom = fs.onSnapshot(
    fs.doc(rtDb, 'coopRooms', roomCode),
    (snap) => {
      if (!snap.exists()) {
        callbacks.onRoom(null);
        return;
      }
      const d = snap.data() as Record<string, unknown>;
      callbacks.onRoom({
        roomCode: snap.id,
        hostUid: String(d.hostUid ?? ''),
        hostName: String(d.hostName ?? 'Host'),
        mapId: (typeof d.mapId === 'string' ? d.mapId : 'standard') as GameMapId,
        worldSeed: typeof d.worldSeed === 'number' ? d.worldSeed : 1337,
        status: (d.status === 'playing' ? 'playing' : d.status === 'ended' ? 'ended' : 'lobby'),
        maxPlayers: COOP_MAX_PLAYERS,
      });
    },
    () => {
      // ignore transient listener disconnect
    }
  );

  const unsubPlayers = fs.onSnapshot(
    fs.query(fs.collection(rtDb, 'coopRooms', roomCode, 'players'), fs.limit(COOP_MAX_PLAYERS)),
    (snap) => {
      const list: CoopPlayerState[] = snap.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        return {
          uid: docSnap.id,
          roomCode,
          displayName: typeof d.displayName === 'string' ? d.displayName : 'Avcı',
          hunterId: (typeof d.hunterId === 'string' ? d.hunterId : 'male') as HunterId,
          x: typeof d.x === 'number' ? d.x : 0,
          y: typeof d.y === 'number' ? d.y : 0,
          aimAngle: typeof d.aimAngle === 'number' ? d.aimAngle : 0,
          hp: typeof d.hp === 'number' ? d.hp : 100,
          maxHp: typeof d.maxHp === 'number' ? d.maxHp : 100,
          downed: Boolean(d.downed),
          reviveRequestedBy: typeof d.reviveRequestedBy === 'string' ? d.reviveRequestedBy : '',
          kills: typeof d.kills === 'number' ? d.kills : 0,
          score: typeof d.score === 'number' ? d.score : 0,
          ready: Boolean(d.ready),
        };
      });
      callbacks.onPlayers(list);
    },
    () => {
      // ignore transient listener error
    }
  );

  const unsubDrops = fs.onSnapshot(
    fs.query(fs.collection(rtDb, 'coopRooms', roomCode, 'drops'), fs.limit(8)),
    (snap) => {
      const list: CoopSupplyDrop[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            id: docSnap.id,
            roomCode,
            dropperUid: typeof d.dropperUid === 'string' ? d.dropperUid : '',
            dropperName: typeof d.dropperName === 'string' ? d.dropperName : 'Avcı',
            x: typeof d.x === 'number' ? d.x : 0,
            y: typeof d.y === 'number' ? d.y : 0,
            claimedBy: typeof d.claimedBy === 'string' ? d.claimedBy : '',
          };
        })
        .filter((drop) => drop.claimedBy === '');
      callbacks.onDrops(list);
    },
    () => {
      // ignore transient listener error
    }
  );

  return () => {
    unsubRoom();
    unsubPlayers();
    unsubDrops();
  };
}
