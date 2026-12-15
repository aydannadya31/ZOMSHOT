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
import { db, isFirestoreOfflineError } from '../firebase';
import { getScopedStorageItem, setScopedStorageItem } from './accountStorage';
import { isGoogleAuthUser } from './accountLevel';
import { resolvePublicLeaderboardIdentity } from './cloudSave';
import type { GameMapId } from './maps';

export type SandboxTileKind = 'empty' | 'building' | 'barricade' | 'barrel' | 'vehicle' | 'turret_pad';

export interface SandboxWaveDef {
  wave: number;
  zombieCount: number;
  speedMult: number;
  hasBoss: boolean;
}

export interface SandboxMapConfig {
  code: string;
  title: string;
  authorName: string;
  baseMapId: GameMapId;
  cols: number;
  rows: number;
  tiles: SandboxTileKind[]; // length = cols * rows
  waves: SandboxWaveDef[];
}

export const SANDBOX_COLS = 14;
export const SANDBOX_ROWS = 10;
export const SANDBOX_CELL_PX = 120;

const STORAGE_KEY = 'zomshot_sandbox_map_v1';
const TILE_ENCODE_MAP: Record<SandboxTileKind, string> = {
  empty: '.',
  building: 'B',
  barricade: 'W',
  barrel: 'X',
  vehicle: 'V',
  turret_pad: 'T',
};
const TILE_DECODE_MAP: Record<string, SandboxTileKind> = {
  '.': 'empty',
  B: 'building',
  W: 'barricade',
  X: 'barrel',
  V: 'vehicle',
  T: 'turret_pad',
};

export function createDefaultSandboxMap(): SandboxMapConfig {
  const tiles: SandboxTileKind[] = Array(SANDBOX_COLS * SANDBOX_ROWS).fill('empty');
  // Place a tactical courtyard starter layout around center spawn
  const set = (c: number, r: number, k: SandboxTileKind) => {
    if (c >= 0 && c < SANDBOX_COLS && r >= 0 && r < SANDBOX_ROWS) {
      tiles[r * SANDBOX_COLS + c] = k;
    }
  };
  set(3, 2, 'building');
  set(10, 2, 'building');
  set(3, 7, 'building');
  set(10, 7, 'building');
  set(5, 4, 'barricade');
  set(8, 4, 'barricade');
  set(6, 2, 'barrel');
  set(7, 7, 'barrel');
  set(2, 5, 'vehicle');
  set(11, 5, 'turret_pad');

  return {
    code: 'ZMW-STARTER1',
    title: 'Gece Avlusu Atölyesi',
    authorName: 'Avcı',
    baseMapId: 'standard',
    cols: SANDBOX_COLS,
    rows: SANDBOX_ROWS,
    tiles,
    waves: [
      { wave: 1, zombieCount: 16, speedMult: 1.0, hasBoss: false },
      { wave: 2, zombieCount: 24, speedMult: 1.1, hasBoss: false },
      { wave: 3, zombieCount: 30, speedMult: 1.2, hasBoss: true },
    ],
  };
}

export function encodeSandboxTiles(tiles: SandboxTileKind[]): string {
  return tiles.slice(0, SANDBOX_COLS * SANDBOX_ROWS).map((t) => TILE_ENCODE_MAP[t] ?? '.').join('');
}

export function decodeSandboxTiles(raw: string): SandboxTileKind[] {
  const total = SANDBOX_COLS * SANDBOX_ROWS;
  const out: SandboxTileKind[] = [];
  for (let i = 0; i < total; i++) {
    const ch = raw[i] ?? '.';
    out.push(TILE_DECODE_MAP[ch] ?? 'empty');
  }
  return out;
}

export function generateWorkshopCode(title: string): string {
  const clean = title.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'MAP';
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ZMW-${clean}${rand}`.slice(0, 12);
}

export function encodeShareableSandboxString(config: SandboxMapConfig): string {
  const tileStr = encodeSandboxTiles(config.tiles);
  const waveStr = config.waves
    .slice(0, 8)
    .map((w) => `${w.zombieCount}:${Math.round(w.speedMult * 100)}:${w.hasBoss ? 1 : 0}`)
    .join(',');
  return `ZMW1|${config.baseMapId}|${config.title.replace(/\|/g, '').slice(0, 28)}|${tileStr}|${waveStr}`;
}

export function decodeShareableSandboxString(input: string): SandboxMapConfig | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith('ZMW1|')) return null;
  const parts = trimmed.split('|');
  if (parts.length < 5) return null;
  const baseMapId = (parts[1] || 'standard') as GameMapId;
  const title = (parts[2] || 'Özel Harita').slice(0, 28);
  const tiles = decodeSandboxTiles(parts[3] || '');
  const waves: SandboxWaveDef[] = (parts[4] || '')
    .split(',')
    .filter(Boolean)
    .slice(0, 8)
    .map((seg, idx) => {
      const [cnt, spd, boss] = seg.split(':');
      return {
        wave: idx + 1,
        zombieCount: Math.max(5, Math.min(80, Number(cnt) || 18)),
        speedMult: Math.max(0.7, Math.min(2.0, (Number(spd) || 100) / 100)),
        hasBoss: boss === '1',
      };
    });
  if (waves.length === 0) {
    waves.push({ wave: 1, zombieCount: 18, speedMult: 1, hasBoss: false });
  }
  return {
    code: generateWorkshopCode(title),
    title,
    authorName: 'Atölye',
    baseMapId,
    cols: SANDBOX_COLS,
    rows: SANDBOX_ROWS,
    tiles,
    waves,
  };
}

export function loadSavedSandboxMap(scope?: string): SandboxMapConfig {
  try {
    const raw = getScopedStorageItem(STORAGE_KEY, scope);
    if (!raw) return createDefaultSandboxMap();
    const parsed = JSON.parse(raw) as Partial<SandboxMapConfig>;
    if (!parsed || !Array.isArray(parsed.tiles) || !Array.isArray(parsed.waves)) {
      return createDefaultSandboxMap();
    }
    return {
      code: typeof parsed.code === 'string' ? parsed.code : 'ZMW-LOCAL1',
      title: typeof parsed.title === 'string' ? parsed.title.slice(0, 28) : 'Özel Harita',
      authorName: typeof parsed.authorName === 'string' ? parsed.authorName.slice(0, 32) : 'Avcı',
      baseMapId: (typeof parsed.baseMapId === 'string' ? parsed.baseMapId : 'standard') as GameMapId,
      cols: SANDBOX_COLS,
      rows: SANDBOX_ROWS,
      tiles: decodeSandboxTiles(encodeSandboxTiles(parsed.tiles as SandboxTileKind[])),
      waves: parsed.waves.slice(0, 8),
    };
  } catch {
    return createDefaultSandboxMap();
  }
}

export function saveSandboxMapLocal(config: SandboxMapConfig, scope?: string): void {
  try {
    setScopedStorageItem(STORAGE_KEY, JSON.stringify(config), scope);
  } catch {
    // ignore storage errors
  }
}

export function sandboxCellToWorld(col: number, row: number): { x: number; y: number } {
  const halfW = (SANDBOX_COLS * SANDBOX_CELL_PX) / 2;
  const halfH = (SANDBOX_ROWS * SANDBOX_CELL_PX) / 2;
  return {
    x: Math.round((col + 0.5) * SANDBOX_CELL_PX - halfW),
    y: Math.round((row + 0.5) * SANDBOX_CELL_PX - halfH),
  };
}

export async function publishWorkshopMap(
  user: User | null,
  config: SandboxMapConfig,
  fallbackDisplayName: string
): Promise<{ ok: boolean; code: string; error?: string }> {
  const code = config.code.replace(/[^A-Z0-9-]/g, '').slice(0, 12) || generateWorkshopCode(config.title);
  if (!db || !user || !isGoogleAuthUser(user)) {
    saveSandboxMapLocal({ ...config, code });
    return { ok: true, code };
  }
  const identity = resolvePublicLeaderboardIdentity(user, {
    leaderboardNickname: fallbackDisplayName,
    leaderboardShowGooglePhoto: false,
  });
  try {
    await setDoc(doc(db, 'workshopMaps', code), {
      code,
      title: config.title.trim().slice(0, 28) || 'Özel Harita',
      authorUid: user.uid,
      authorName: identity.displayName.slice(0, 60),
      baseMapId: config.baseMapId,
      tileString: encodeSandboxTiles(config.tiles),
      waveCount: Math.max(1, Math.min(8, config.waves.length)),
      waveSummary: config.waves
        .slice(0, 8)
        .map((w) => `${w.zombieCount}:${Math.round(w.speedMult * 100)}:${w.hasBoss ? 1 : 0}`)
        .join(','),
      updatedAt: serverTimestamp(),
    });
    saveSandboxMapLocal({ ...config, code, authorName: identity.displayName });
    return { ok: true, code };
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      return { ok: true, code };
    }
    return { ok: false, code, error: 'Atölye haritası yayınlanamadı.' };
  }
}

export async function fetchWorkshopMapByCode(rawCode: string): Promise<SandboxMapConfig | null> {
  // Support direct pasted share strings offline as well as cloud codes
  if (rawCode.trim().startsWith('ZMW1|')) {
    return decodeShareableSandboxString(rawCode);
  }
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
  if (!code || !db) return null;
  try {
    const snap = await getDoc(doc(db, 'workshopMaps', code));
    if (!snap.exists()) return null;
    const d = snap.data() as Record<string, unknown>;
    const reconstructed = decodeShareableSandboxString(
      `ZMW1|${String(d.baseMapId ?? 'standard')}|${String(d.title ?? 'Atölye')}|${String(d.tileString ?? '')}|${String(d.waveSummary ?? '')}`
    );
    if (!reconstructed) return null;
    return {
      ...reconstructed,
      code: snap.id,
      authorName: typeof d.authorName === 'string' ? d.authorName : 'Atölye',
    };
  } catch {
    return null;
  }
}

export async function fetchRecentWorkshopMaps(maxCount = 12): Promise<SandboxMapConfig[]> {
  if (!db) return [];
  try {
    const q = query(
      collection(db, 'workshopMaps'),
      orderBy('updatedAt', 'desc'),
      limit(Math.max(1, Math.min(20, maxCount)))
    );
    const snap = await getDocs(q);
    const out: SandboxMapConfig[] = [];
    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      const parsed = decodeShareableSandboxString(
        `ZMW1|${String(data.baseMapId ?? 'standard')}|${String(data.title ?? 'Atölye')}|${String(data.tileString ?? '')}|${String(data.waveSummary ?? '')}`
      );
      if (parsed) {
        out.push({
          ...parsed,
          code: d.id,
          authorName: typeof data.authorName === 'string' ? data.authorName : 'Atölye',
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}
