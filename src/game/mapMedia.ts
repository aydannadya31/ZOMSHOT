import { useEffect, useState } from 'react';
import type { GameMapId } from './maps';

type MapAssetLoader = () => Promise<{ default: string }>;

/**
 * On-demand dynamic loaders for the 10 non-initial arena preview images.
 * Keeping these lazy ensures first-paint startup NEVER fetches 5+ MB of non-initial map artwork;
 * each arena preview is fetched only when Maps or Market opens and cached thereafter.
 */
const MAP_PREVIEW_LOADERS: Partial<Record<GameMapId, MapAssetLoader>> = {
  industrial_foundry: () => import('../assets/images/map_industrial_foundry_1795774432521.jpg'),
  toxic_harbor: () => import('../assets/images/map_toxic_harbor_1795774432939.jpg'),
  frozen_outpost: () => import('../assets/images/map_frozen_outpost_1795774433882.jpg'),
  crimson_desert: () => import('../assets/images/map_crimson_desert_1795774433896.jpg'),
  obsidian_citadel: () => import('../assets/images/map_obsidian_citadel_1795774433687.jpg'),
  ancient_jungle: () => import('../assets/images/map_ancient_jungle_1796381946372.jpg'),
  cursed_swamp: () => import('../assets/images/map_cursed_swamp_1796381948766.jpg'),
  sunken_temple: () => import('../assets/images/map_sunken_temple_1796381949152.jpg'),
  crystal_cavern: () => import('../assets/images/map_crystal_cavern_1796381950112.jpg'),
  meteor_crater: () => import('../assets/images/map_meteor_crater_1796381951257.jpg'),
};

const resolvedPreviewCache = new Map<GameMapId, string | null>();
const inflightPreviewLoads = new Map<GameMapId, Promise<string | null>>();

export function hasLazyMapPreview(mapId: GameMapId): boolean {
  return Boolean(MAP_PREVIEW_LOADERS[mapId]);
}

export function getCachedMapPreviewImage(mapId: GameMapId): string | null | undefined {
  if (mapId === 'standard') return null;
  return resolvedPreviewCache.get(mapId);
}

export function loadMapPreviewImage(mapId: GameMapId): Promise<string | null> {
  if (mapId === 'standard') {
    resolvedPreviewCache.set(mapId, null);
    return Promise.resolve(null);
  }
  if (resolvedPreviewCache.has(mapId)) {
    return Promise.resolve(resolvedPreviewCache.get(mapId) ?? null);
  }
  const existing = inflightPreviewLoads.get(mapId);
  if (existing) return existing;

  const loader = MAP_PREVIEW_LOADERS[mapId];
  if (!loader) {
    resolvedPreviewCache.set(mapId, null);
    return Promise.resolve(null);
  }

  const promise = loader()
    .then((mod) => {
      const url = typeof mod?.default === 'string' ? mod.default : null;
      resolvedPreviewCache.set(mapId, url);
      return url;
    })
    .catch(() => {
      resolvedPreviewCache.set(mapId, null);
      return null;
    })
    .finally(() => {
      inflightPreviewLoads.delete(mapId);
    });

  inflightPreviewLoads.set(mapId, promise);
  return promise;
}

/**
 * React hook that lazily loads a batch of map preview URLs only when a modal mounts.
 */
export function useLazyMapPreviews(mapIds: readonly GameMapId[]): Partial<Record<GameMapId, string | null>> {
  const [urls, setUrls] = useState<Partial<Record<GameMapId, string | null>>>(() => {
    const initial: Partial<Record<GameMapId, string | null>> = {};
    for (const id of mapIds) {
      const cached = getCachedMapPreviewImage(id);
      if (cached !== undefined) initial[id] = cached;
    }
    return initial;
  });

  const idsKey = mapIds.join(',');

  useEffect(() => {
    let cancelled = false;
    const ids = idsKey ? (idsKey.split(',') as GameMapId[]) : [];
    for (const id of ids) {
      const cached = getCachedMapPreviewImage(id);
      if (cached !== undefined) {
        setUrls((prev) => (prev[id] === cached ? prev : { ...prev, [id]: cached }));
        continue;
      }
      void loadMapPreviewImage(id).then((url) => {
        if (cancelled) return;
        setUrls((prev) => (prev[id] === url ? prev : { ...prev, [id]: url }));
      });
    }
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  return urls;
}
