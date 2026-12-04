import { getGameMapSpec, isWildernessMap, type GameMapId } from './maps';
import type {
  BiomeInteractiveZone,
  CityChunk,
  CityProp,
  ObstacleArchitecture,
  RectObstacle,
  UpgradeKey,
} from './types';

export const CHUNK_SIZE = 640; // 10 tiles x 64px
export const TILE_SIZE = 64;
export const ROAD_WIDTH = 192; // 3 full tiles wide — always open navigable avenues

export function hashCoords(cx: number, cy: number, salt = 0): number {
  let h = Math.imul(cx, 374761393) ^ Math.imul(cy, 668265263) ^ Math.imul(salt, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getChunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function worldToChunkCoord(value: number): number {
  return Math.floor(value / CHUNK_SIZE);
}

const CONTAINER_COLORS = ['#b83b2e', '#24668c', '#c98e27', '#2b7a59', '#7d4473', '#365878'];

interface CornerLotParams {
  mapId: GameMapId;
  cornerX: number;
  cornerY: number;
  blockSize: number;
  cornerIdx: number;
  cx: number;
  cy: number;
  isSafeCorner: boolean;
  buildingChance: number;
  rand: () => number;
  obstacles: RectObstacle[];
  props: CityProp[];
}

function populateMapCorner(p: CornerLotParams): void {
  const { mapId, cornerX, cornerY, blockSize, cornerIdx, cx, cy, isSafeCorner, buildingChance, rand, obstacles, props } = p;
  const inset = mapId === 'frozen_outpost' ? 40 : mapId === 'toxic_harbor' ? 26 : 34;
  const lotX = cornerX + inset;
  const lotY = cornerY + inset;
  const lotW = blockSize - inset * 2;
  const lotH = blockSize - inset * 2;
  const r = rand();

  const towardCenterX = cornerIdx % 2 === 0 ? cornerX + blockSize - 16 : cornerX + 16;
  const towardCenterY = cornerIdx < 2 ? cornerY + blockSize - 16 : cornerY + 16;

  // 1. INDUSTRIAL FOUNDRY: Heavy asymmetric foundry halls + glowing smelter vats + forge furnaces
  if (mapId === 'industrial_foundry') {
    if (isSafeCorner) {
      obstacles.push({
        x: Math.round(lotX + 6),
        y: Math.round(lotY + 8),
        w: Math.round(lotW - 12),
        h: Math.round(lotH - 16),
        kind: 'building',
        architecture: 'foundry_hall',
        accentColor: '#e87f35',
        variant: 0,
        roofTone: 1,
        floors: 2,
        isSafeHouse: true,
      });
    } else if (r < buildingChance) {
      if (rand() < 0.48) {
        // Twin smelter vats with a narrow industrial catwalk alley between them
        const vatSize = 62;
        const horizontalPair = rand() < 0.5;
        if (horizontalPair) {
          obstacles.push({
            x: Math.round(lotX + 4),
            y: Math.round(lotY + (lotH - vatSize) * 0.5),
            w: vatSize,
            h: vatSize,
            kind: 'building',
            architecture: 'smelter_vat',
            accentColor: '#ff7324',
            variant: Math.floor(rand() * 4),
            roofTone: 1,
            floors: 1,
          });
          obstacles.push({
            x: Math.round(lotX + lotW - vatSize - 4),
            y: Math.round(lotY + (lotH - vatSize) * 0.5),
            w: vatSize,
            h: vatSize,
            kind: 'building',
            architecture: 'smelter_vat',
            accentColor: '#ff9038',
            variant: Math.floor(rand() * 4),
            roofTone: 2,
            floors: 1,
          });
        } else {
          obstacles.push({
            x: Math.round(lotX + (lotW - vatSize) * 0.5),
            y: Math.round(lotY + 4),
            w: vatSize,
            h: vatSize,
            kind: 'building',
            architecture: 'smelter_vat',
            accentColor: '#ff7324',
            variant: Math.floor(rand() * 4),
            roofTone: 1,
            floors: 1,
          });
          obstacles.push({
            x: Math.round(lotX + (lotW - vatSize) * 0.5),
            y: Math.round(lotY + lotH - vatSize - 4),
            w: vatSize,
            h: vatSize,
            kind: 'building',
            architecture: 'smelter_vat',
            accentColor: '#ff9038',
            variant: Math.floor(rand() * 4),
            roofTone: 2,
            floors: 1,
          });
        }
      } else {
        // Elongated foundry hall (wide or tall steel mill shed)
        const wide = rand() < 0.55;
        const w = wide ? Math.round(lotW * 0.96) : Math.round(lotW * 0.66);
        const h = wide ? Math.round(lotH * 0.68) : Math.round(lotH * 0.94);
        obstacles.push({
          x: Math.round(lotX + (lotW - w) * 0.5),
          y: Math.round(lotY + (lotH - h) * 0.5),
          w,
          h,
          kind: 'building',
          architecture: 'foundry_hall',
          accentColor: '#d96b27',
          variant: Math.floor(rand() * 4),
          roofTone: Math.floor(rand() * 4),
          floors: 2 + Math.floor(rand() * 2),
        });
      }
    } else {
      // Slag scrapyard with steel crates & industrial barricade
      props.push({
        x: lotX + lotW * 0.5,
        y: lotY + lotH * 0.5,
        kind: 'crate_pile',
        seed: hashCoords(cx, cy * 7 + cornerIdx, 211),
      });
      obstacles.push({
        x: Math.round(lotX + 36),
        y: Math.round(lotY + lotH - 48),
        w: 68,
        h: 30,
        kind: 'barricade',
        variant: 1,
        roofTone: 0,
        floors: 1,
      });
    }

    if (rand() < 0.68) {
      props.push({
        x: towardCenterX,
        y: towardCenterY,
        kind: rand() < 0.72 ? 'barrel_fire' : 'lamp',
        seed: hashCoords(cx * 4 + cornerIdx, cy, 99),
      });
    }
    return;
  }

  // 2. TOXIC HARBOR: Shipping container terminal (2-3 staggered maritime containers per lot) + dock warehouses
  if (mapId === 'toxic_harbor') {
    if (isSafeCorner) {
      obstacles.push({
        x: Math.round(lotX + 10),
        y: Math.round(lotY + 12),
        w: Math.round(lotW - 20),
        h: Math.round(lotH - 24),
        kind: 'building',
        architecture: 'harbor_warehouse',
        accentColor: '#36c98e',
        variant: 0,
        roofTone: 2,
        floors: 2,
        isSafeHouse: true,
      });
    } else if (r < buildingChance) {
      if (rand() < 0.76) {
        // Staggered shipping container stacks with walkable dock alleys between them
        const horiz = rand() < 0.55;
        const count = rand() < 0.55 ? 2 : 3;
        if (horiz) {
          const cw = 128;
          const ch = 40;
          const spacing = count === 3 ? 56 : 78;
          const startY = lotY + (lotH - (ch + spacing * (count - 1))) * 0.5;
          for (let c = 0; c < count; c++) {
            const staggerX = (c % 2 === 0 ? -10 : 12) + Math.round((rand() - 0.5) * 14);
            const cxPos = Math.max(lotX, Math.min(lotX + lotW - cw, Math.round(lotX + (lotW - cw) * 0.5 + staggerX)));
            obstacles.push({
              x: cxPos,
              y: Math.round(startY + c * spacing),
              w: cw,
              h: ch,
              kind: 'building',
              architecture: 'container',
              accentColor: CONTAINER_COLORS[(hashCoords(cx, cy, cornerIdx * 13 + c) % CONTAINER_COLORS.length)],
              variant: c % 4,
              roofTone: c % 4,
              floors: 1,
            });
          }
        } else {
          const cw = 42;
          const ch = 126;
          const spacing = count === 3 ? 56 : 78;
          const startX = lotX + (lotW - (cw + spacing * (count - 1))) * 0.5;
          for (let c = 0; c < count; c++) {
            const staggerY = (c % 2 === 0 ? -10 : 12) + Math.round((rand() - 0.5) * 14);
            const cyPos = Math.max(lotY, Math.min(lotY + lotH - ch, Math.round(lotY + (lotH - ch) * 0.5 + staggerY)));
            obstacles.push({
              x: Math.round(startX + c * spacing),
              y: cyPos,
              w: cw,
              h: ch,
              kind: 'building',
              architecture: 'container',
              accentColor: CONTAINER_COLORS[(hashCoords(cx, cy, cornerIdx * 17 + c) % CONTAINER_COLORS.length)],
              variant: c % 4,
              roofTone: c % 4,
              floors: 1,
            });
          }
        }
      } else {
        // Large cargo warehouse
        obstacles.push({
          x: Math.round(lotX + 12),
          y: Math.round(lotY + 18),
          w: Math.round(lotW - 24),
          h: Math.round(lotH - 36),
          kind: 'building',
          architecture: 'harbor_warehouse',
          accentColor: '#3db87a',
          variant: Math.floor(rand() * 4),
          roofTone: 2,
          floors: 2,
        });
      }
    } else {
      // Open toxic spill bay with crates
      props.push({
        x: lotX + lotW * 0.45,
        y: lotY + lotH * 0.5,
        kind: 'puddle',
        seed: hashCoords(cx, cy * 9 + cornerIdx, 505),
      });
      props.push({
        x: lotX + lotW * 0.72,
        y: lotY + lotH * 0.32,
        kind: 'crate_pile',
        seed: hashCoords(cx, cy * 5 + cornerIdx, 211),
      });
    }

    if (rand() < 0.52) {
      props.push({
        x: towardCenterX,
        y: towardCenterY,
        kind: rand() < 0.65 ? 'lamp' : 'barrel_fire',
        seed: hashCoords(cx * 4 + cornerIdx, cy, 99),
      });
    }
    return;
  }

  // 3. FROZEN OUTPOST: Wide arctic snowfields, polar geodesic domes & frost-crusted ice bunkers
  if (mapId === 'frozen_outpost') {
    if (isSafeCorner) {
      const side = Math.round(Math.min(lotW, lotH) * 0.88);
      obstacles.push({
        x: Math.round(lotX + (lotW - side) * 0.5),
        y: Math.round(lotY + (lotH - side) * 0.5),
        w: side,
        h: side,
        kind: 'building',
        architecture: 'arctic_dome',
        accentColor: '#5ec9f2',
        variant: 0,
        roofTone: 0,
        floors: 2,
        isSafeHouse: true,
      });
    } else if (r < buildingChance) {
      const isDome = rand() < 0.56;
      if (isDome) {
        const side = Math.round(lotW * (0.72 + rand() * 0.16));
        obstacles.push({
          x: Math.round(lotX + (lotW - side) * 0.5),
          y: Math.round(lotY + (lotH - side) * 0.5),
          w: side,
          h: side,
          kind: 'building',
          architecture: 'arctic_dome',
          accentColor: '#66d4ff',
          variant: Math.floor(rand() * 4),
          roofTone: 0,
          floors: 1 + Math.floor(rand() * 2),
        });
      } else {
        const wide = rand() < 0.5;
        const w = wide ? Math.round(lotW * 0.88) : Math.round(lotW * 0.62);
        const h = wide ? Math.round(lotH * 0.62) : Math.round(lotH * 0.88);
        obstacles.push({
          x: Math.round(lotX + (lotW - w) * 0.5),
          y: Math.round(lotY + (lotH - h) * 0.5),
          w,
          h,
          kind: 'building',
          architecture: 'ice_bunker',
          accentColor: '#88c9e8',
          variant: Math.floor(rand() * 4),
          roofTone: 1,
          floors: 1,
        });
      }
    } else {
      // Snowy pine grove & supply crates
      props.push({
        x: lotX + lotW * (0.28 + rand() * 0.44),
        y: lotY + lotH * (0.28 + rand() * 0.44),
        kind: 'tree',
        seed: hashCoords(cx, cy * 5 + cornerIdx, 211),
      });
      if (rand() < 0.45) {
        props.push({
          x: lotX + lotW * 0.72,
          y: lotY + lotH * 0.7,
          kind: 'crate_pile',
          seed: hashCoords(cx + 3, cy * 5 + cornerIdx, 233),
        });
      }
    }

    if (rand() < 0.54) {
      props.push({
        x: towardCenterX,
        y: towardCenterY,
        kind: rand() < 0.78 ? 'lamp' : 'barrel_fire',
        seed: hashCoords(cx * 4 + cornerIdx, cy, 99),
      });
    }
    return;
  }

  // 4. CRIMSON DESERT: Fragmented L-shaped sandstone canyon ruins & fortified sandbag bunkers
  if (mapId === 'crimson_desert') {
    if (isSafeCorner) {
      obstacles.push({
        x: Math.round(lotX + 10),
        y: Math.round(lotY + 14),
        w: Math.round(lotW - 20),
        h: Math.round(lotH - 28),
        kind: 'building',
        architecture: 'sand_bunker',
        accentColor: '#e08b44',
        variant: 0,
        roofTone: 1,
        floors: 2,
        isSafeHouse: true,
      });
    } else if (r < buildingChance) {
      if (rand() < 0.62) {
        // Split L-shaped sandstone ruin compound with open courtyard path through the corner
        const wingA = {
          x: Math.round(lotX + 4),
          y: Math.round(lotY + 4),
          w: Math.round(lotW * 0.64),
          h: 52,
        };
        const wingB = {
          x: Math.round(lotX + lotW - 56),
          y: Math.round(lotY + 66),
          w: 52,
          h: Math.round(lotH - 70),
        };
        obstacles.push({
          ...wingA,
          kind: 'building',
          architecture: 'desert_ruin',
          accentColor: '#d97a3a',
          variant: Math.floor(rand() * 4),
          roofTone: 1,
          floors: 1,
        });
        obstacles.push({
          ...wingB,
          kind: 'building',
          architecture: 'desert_ruin',
          accentColor: '#c96b30',
          variant: Math.floor(rand() * 4),
          roofTone: 3,
          floors: 1 + (rand() < 0.4 ? 1 : 0),
        });
      } else {
        const w = Math.round(lotW * 0.8);
        const h = Math.round(lotH * 0.72);
        obstacles.push({
          x: Math.round(lotX + (lotW - w) * 0.5),
          y: Math.round(lotY + (lotH - h) * 0.5),
          w,
          h,
          kind: 'building',
          architecture: 'sand_bunker',
          accentColor: '#d98a4a',
          variant: Math.floor(rand() * 4),
          roofTone: 1,
          floors: 1 + Math.floor(rand() * 2),
        });
      }
    } else {
      // Open desert canyon scrub with cacti & sandbag cover
      props.push({
        x: lotX + lotW * (0.25 + rand() * 0.5),
        y: lotY + lotH * (0.25 + rand() * 0.5),
        kind: 'tree',
        seed: hashCoords(cx, cy * 5 + cornerIdx, 211),
      });
      if (rand() < 0.55) {
        obstacles.push({
          x: Math.round(lotX + 28 + rand() * 34),
          y: Math.round(lotY + 32 + rand() * 34),
          w: 62,
          h: 30,
          kind: 'barricade',
          variant: 0,
          roofTone: 0,
          floors: 1,
        });
      }
    }

    if (rand() < 0.45) {
      props.push({
        x: towardCenterX,
        y: towardCenterY,
        kind: rand() < 0.65 ? 'barrel_fire' : 'lamp',
        seed: hashCoords(cx * 4 + cornerIdx, cy, 99),
      });
    }
    return;
  }

  // 5. OBSIDIAN CITADEL: Towering volcanic obsidian bastions + flanking twin lava watchtowers
  if (mapId === 'obsidian_citadel') {
    if (isSafeCorner) {
      obstacles.push({
        x: Math.round(lotX + 8),
        y: Math.round(lotY + 8),
        w: Math.round(lotW - 16),
        h: Math.round(lotH - 16),
        kind: 'building',
        architecture: 'obsidian_bastion',
        accentColor: '#ff4f38',
        variant: 0,
        roofTone: 0,
        floors: 2,
        isSafeHouse: true,
      });
    } else if (r < buildingChance) {
      if (rand() < 0.52) {
        // Flanking twin lava watchtowers forming a dramatic fortress gauntlet
        const tw = 56;
        const th = 56;
        const diag = rand() < 0.5;
        obstacles.push({
          x: Math.round(lotX + 6),
          y: Math.round(diag ? lotY + 6 : lotY + (lotH - th) * 0.5),
          w: tw,
          h: th,
          kind: 'building',
          architecture: 'lava_tower',
          accentColor: '#ff5232',
          variant: Math.floor(rand() * 4),
          roofTone: 0,
          floors: 3,
        });
        obstacles.push({
          x: Math.round(lotX + lotW - tw - 6),
          y: Math.round(diag ? lotY + lotH - th - 6 : lotY + (lotH - th) * 0.5),
          w: tw,
          h: th,
          kind: 'building',
          architecture: 'lava_tower',
          accentColor: '#ff6a38',
          variant: Math.floor(rand() * 4),
          roofTone: 3,
          floors: 3,
        });
      } else {
        const w = Math.round(lotW * 0.88);
        const h = Math.round(lotH * 0.86);
        obstacles.push({
          x: Math.round(lotX + (lotW - w) * 0.5),
          y: Math.round(lotY + (lotH - h) * 0.5),
          w,
          h,
          kind: 'building',
          architecture: 'obsidian_bastion',
          accentColor: '#ff4232',
          variant: Math.floor(rand() * 4),
          roofTone: 0,
          floors: 3,
        });
      }
    } else {
      // Charred volcanic shrine courtyard with obsidian crystal spire
      props.push({
        x: lotX + lotW * 0.5,
        y: lotY + lotH * 0.5,
        kind: 'tree',
        seed: hashCoords(cx, cy * 5 + cornerIdx, 211),
      });
    }

    if (rand() < 0.72) {
      props.push({
        x: towardCenterX,
        y: towardCenterY,
        kind: rand() < 0.8 ? 'barrel_fire' : 'lamp',
        seed: hashCoords(cx * 4 + cornerIdx, cy, 99),
      });
    }
    return;
  }

  // 6. STANDARD CITY: Classic urban apartment blocks & overgrown residential courtyards
  if (isSafeCorner || r < buildingChance) {
    const w = isSafeCorner ? Math.round(lotW * 0.9) : Math.round(lotW * (0.78 + rand() * 0.22));
    const h = isSafeCorner ? Math.round(lotH * 0.86) : Math.round(lotH * (0.76 + rand() * 0.24));
    const bx = Math.round(lotX + (lotW - w) * 0.5);
    const by = Math.round(lotY + (lotH - h) * 0.5);

    const architecture: ObstacleArchitecture = 'apartment';
    obstacles.push({
      x: bx,
      y: by,
      w,
      h,
      kind: 'building',
      architecture,
      variant: Math.floor(rand() * 4),
      roofTone: Math.floor(rand() * 4),
      floors: isSafeCorner ? 2 : 1 + Math.floor(rand() * 3),
      isSafeHouse: isSafeCorner,
    });

    if (rand() < 0.42) {
      props.push({
        x: towardCenterX,
        y: towardCenterY,
        kind: rand() < 0.55 ? 'barrel_fire' : 'lamp',
        seed: hashCoords(cx * 4 + cornerIdx, cy, 99),
      });
    }
  } else {
    if (rand() < 0.65) {
      props.push({
        x: lotX + lotW * (0.25 + rand() * 0.5),
        y: lotY + lotH * (0.25 + rand() * 0.5),
        kind: rand() < 0.5 ? 'tree' : 'crate_pile',
        seed: hashCoords(cx, cy * 5 + cornerIdx, 211),
      });
    }
    if (rand() < 0.5) {
      obstacles.push({
        x: Math.round(lotX + 26 + rand() * 36),
        y: Math.round(lotY + 26 + rand() * 36),
        w: 58,
        h: 34,
        kind: 'barricade',
        variant: Math.floor(rand() * 2),
        roofTone: 0,
        floors: 1,
      });
    }
  }
}

/**
 * Generates a completely NON-URBAN wilderness chunk for the 5 radical new worlds
 * (ancient_jungle, cursed_swamp, sunken_temple, crystal_cavern, meteor_crater).
 * Bypasses the city 4-corner grid & roadblocks completely: uses organic radial/curved
 * clearings, unique natural/exotic structures, and interactive biomeZones while
 * preserving open border corridors along N/S/E/W so infinite travel is always seamless.
 */
function generateWildernessChunk(
  cx: number,
  cy: number,
  worldSeed: number,
  mapId: GameMapId
): CityChunk {
  const key = getChunkKey(cx, cy);
  const mapSpec = getGameMapSpec(mapId);
  const rand = seededRandom(hashCoords(cx, cy, worldSeed ^ mapSpec.worldSeedSalt));
  const ox = cx * CHUNK_SIZE;
  const oy = cy * CHUNK_SIZE;
  const midX = ox + CHUNK_SIZE * 0.5;
  const midY = oy + CHUNK_SIZE * 0.5;

  const obstacles: RectObstacle[] = [];
  const props: CityProp[] = [];
  const biomeZones: BiomeInteractiveZone[] = [];

  const isSpawnChunk = cx === 0 && cy === 0;
  const chunkHasSafeHouse = isSpawnChunk || hashCoords(cx, cy, worldSeed + 4123) % 3 === 0;

  // Keep center clearing and N/S/E/W border crossing lanes unobstructed so movement never snags
  const overlapsCorridorOrObstacle = (x: number, y: number, w: number, h: number, pad = 26): boolean => {
    const cx0 = x + w * 0.5;
    const cy0 = y + h * 0.5;
    // Center clearing around (320, 320)
    if (Math.hypot(cx0 - midX, cy0 - midY) < (isSpawnChunk ? 148 : 112) + Math.max(w, h) * 0.35) {
      return true;
    }
    // Keep all 4 cardinal border gateways clear (+/- 78px around center axis near edges)
    const lx0 = x - ox;
    const ly0 = y - oy;
    const lx1 = lx0 + w;
    const ly1 = ly0 + h;
    const inHCorridor = ly1 > 246 && ly0 < 394;
    const inVCorridor = lx1 > 246 && lx0 < 394;
    if (inHCorridor && (lx0 < 120 || lx1 > CHUNK_SIZE - 120)) return true;
    if (inVCorridor && (ly0 < 120 || ly1 > CHUNK_SIZE - 120)) return true;
    // Stay neatly inside chunk bounds
    if (lx0 < 24 || ly0 < 24 || lx1 > CHUNK_SIZE - 24 || ly1 > CHUNK_SIZE - 24) return true;
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (x < o.x + o.w + pad && x + w + pad > o.x && y < o.y + o.h + pad && y + h + pad > o.y) {
        return true;
      }
    }
    return false;
  };

  // Organic quadrant anchors (shifted non-grid positions so it NEVER looks like city blocks!)
  const organicSlots = [
    { x: ox + 52, y: oy + 46, q: 0 },
    { x: ox + 422, y: oy + 52, q: 1 },
    { x: ox + 58, y: oy + 422, q: 2 },
    { x: ox + 428, y: oy + 426, q: 3 },
  ];
  const safeSlotIdx = isSpawnChunk ? 0 : hashCoords(cx, cy, worldSeed + 7121) % 4;

  const tryPlaceStructure = (
    baseX: number,
    baseY: number,
    w: number,
    h: number,
    arch: ObstacleArchitecture,
    accentColor: string,
    floors: number,
    isSafeHouse = false
  ): boolean => {
    const jitterX = isSafeHouse ? 0 : Math.round((rand() - 0.5) * 44);
    const jitterY = isSafeHouse ? 0 : Math.round((rand() - 0.5) * 44);
    const x = Math.round(baseX + jitterX);
    const y = Math.round(baseY + jitterY);
    if (!isSafeHouse && overlapsCorridorOrObstacle(x, y, w, h, 24)) {
      return false;
    }
    obstacles.push({
      x,
      y,
      w,
      h,
      kind: 'building',
      architecture: arch,
      accentColor,
      variant: Math.floor(rand() * 4),
      roofTone: Math.floor(rand() * 4),
      floors,
      isSafeHouse,
    });
    return true;
  };

  const makeZoneId = (idx: number) => `${mapId}:${cx}:${cy}:${idx}`;

  if (mapId === 'ancient_jungle') {
    // 1. ANCIENT JUNGLE: Giant Banyan root monoliths, mossy stepped Mayan temples, & turquoise Healing Springs
    for (let i = 0; i < organicSlots.length; i++) {
      const slot = organicSlots[i];
      if (chunkHasSafeHouse && i === safeSlotIdx) {
        tryPlaceStructure(slot.x + 8, slot.y + 8, 128, 114, 'jungle_temple', '#43d69b', 2, true);
        continue;
      }
      const roll = rand();
      if (roll < 0.48) {
        // Giant sprawling banyan trunk + root cluster
        const w = 96 + Math.round(rand() * 34);
        const h = 84 + Math.round(rand() * 30);
        tryPlaceStructure(slot.x + 12, slot.y + 14, w, h, 'jungle_banyan', '#4ba856', 2);
      } else if (roll < 0.84) {
        // Stepped mossy Mayan temple ruin
        const w = 104 + Math.round(rand() * 30);
        const h = 92 + Math.round(rand() * 26);
        tryPlaceStructure(slot.x + 8, slot.y + 12, w, h, 'jungle_temple', '#7ec46b', 1 + (rand() < 0.5 ? 1 : 0));
      } else {
        // Lush palm grove clearing
        props.push({ x: slot.x + 64, y: slot.y + 62, kind: 'tree', seed: hashCoords(cx, cy, i * 19 + 31) });
        props.push({ x: slot.x + 112, y: slot.y + 94, kind: 'tree', seed: hashCoords(cx, cy, i * 29 + 53) });
      }
    }
    // Scatter tropical palm trees & jungle torches organically along clearing edges
    for (let t = 0; t < 6; t++) {
      const ang = (t / 6) * Math.PI * 2 + rand() * 0.5;
      const dist = 148 + rand() * 115;
      const px = midX + Math.cos(ang) * dist;
      const py = midY + Math.sin(ang) * dist;
      if (!pointCollidesWithObstacles(px, py, 24, obstacles)) {
        props.push({
          x: px,
          y: py,
          kind: t % 3 === 0 ? 'barrel_fire' : 'tree',
          seed: hashCoords(cx + t, cy - t, 701),
        });
      }
    }
    // Interactive Turquoise Healing Springs (guaranteed near spawn + 1-2 per chunk)
    const springCandidates = isSpawnChunk
      ? [
          { x: ox + 320 + 118, y: oy + 320 - 82 },
          { x: ox + 320 - 110, y: oy + 320 + 104 },
        ]
      : [
          { x: ox + 320 + (rand() - 0.5) * 140, y: oy + 320 + (rand() - 0.5) * 140 },
          { x: ox + 175 + rand() * 290, y: oy + 175 + rand() * 290 },
        ];
    const targetSprings = isSpawnChunk ? 2 : 1 + (rand() < 0.45 ? 1 : 0);
    for (let s = 0; s < springCandidates.length && biomeZones.length < targetSprings; s++) {
      const c = springCandidates[s];
      if (!pointCollidesWithObstacles(c.x, c.y, 44, obstacles)) {
        biomeZones.push({
          id: makeZoneId(biomeZones.length),
          kind: 'healing_spring',
          x: Math.round(c.x),
          y: Math.round(c.y),
          radius: 78,
          cooldown: 0,
          maxCooldown: 0,
          pulsePhase: rand() * Math.PI * 2,
        });
      }
    }
  } else if (mapId === 'cursed_swamp') {
    // 2. CURSED SWAMP: Raised bayou stilt shacks, gnarled cypress root islets, & explosive Spirit Wisps
    for (let i = 0; i < organicSlots.length; i++) {
      const slot = organicSlots[i];
      if (chunkHasSafeHouse && i === safeSlotIdx) {
        tryPlaceStructure(slot.x + 6, slot.y + 8, 126, 108, 'swamp_shack', '#52f0df', 2, true);
        continue;
      }
      const roll = rand();
      if (roll < 0.48) {
        const w = 96 + Math.round(rand() * 28);
        const h = 84 + Math.round(rand() * 24);
        tryPlaceStructure(slot.x + 12, slot.y + 14, w, h, 'swamp_shack', '#6ee3d2', 1);
      } else if (roll < 0.86) {
        const w = 88 + Math.round(rand() * 32);
        const h = 80 + Math.round(rand() * 28);
        tryPlaceStructure(slot.x + 14, slot.y + 14, w, h, 'cypress_mound', '#3e997f', 2);
      } else {
        props.push({ x: slot.x + 70, y: slot.y + 70, kind: 'tree', seed: hashCoords(cx, cy, i * 23 + 17) });
      }
    }
    // Weeping cypress trees & flickering swamp lanterns along the boardwalk banks
    for (let t = 0; t < 6; t++) {
      const ang = (t / 6) * Math.PI * 2 + 0.35;
      const dist = 135 + rand() * 125;
      const px = midX + Math.cos(ang) * dist;
      const py = midY + Math.sin(ang) * dist;
      if (!pointCollidesWithObstacles(px, py, 24, obstacles)) {
        props.push({
          x: px,
          y: py,
          kind: t % 2 === 0 ? 'lamp' : 'tree',
          seed: hashCoords(cx + t, cy + t, 811),
        });
      }
    }
    // Interactive Cyan Spirit Wisps (shoot or touch for AoE Spirit Nova!)
    const wispSpots = isSpawnChunk
      ? [
          { x: ox + 320 + 130, y: oy + 320 - 14 },
          { x: ox + 320 - 18, y: oy + 320 + 132 },
        ]
      : [
          { x: ox + 320 + (rand() - 0.5) * 180, y: oy + 320 + (rand() - 0.5) * 180 },
          { x: ox + 165 + rand() * 310, y: oy + 165 + rand() * 310 },
        ];
    for (let w = 0; w < wispSpots.length; w++) {
      const sp = wispSpots[w];
      if (!pointCollidesWithObstacles(sp.x, sp.y, 28, obstacles)) {
        biomeZones.push({
          id: makeZoneId(biomeZones.length),
          kind: 'spirit_wisp',
          x: Math.round(sp.x),
          y: Math.round(sp.y),
          radius: 42,
          cooldown: 0,
          maxCooldown: 16,
          pulsePhase: rand() * Math.PI * 2,
        });
      }
    }
  } else if (mapId === 'sunken_temple') {
    // 3. SUNKEN TEMPLE: Monumental Pharaoh sanctuaries, tapering golden obelisks, & Solar Altars
    for (let i = 0; i < organicSlots.length; i++) {
      const slot = organicSlots[i];
      if (chunkHasSafeHouse && i === safeSlotIdx) {
        tryPlaceStructure(slot.x + 8, slot.y + 8, 132, 114, 'pharaoh_sanctum', '#ffd266', 2, true);
        continue;
      }
      const roll = rand();
      if (roll < 0.5) {
        // Pair of slender gilded sandstone obelisks flanking the oasis approach
        tryPlaceStructure(slot.x + 18, slot.y + 22, 56, 56, 'temple_obelisk', '#f2bd49', 3);
        tryPlaceStructure(slot.x + 92, slot.y + 84, 54, 54, 'temple_obelisk', '#e5a835', 3);
      } else if (roll < 0.88) {
        const w = 114 + Math.round(rand() * 24);
        const h = 92 + Math.round(rand() * 26);
        tryPlaceStructure(slot.x + 8, slot.y + 12, w, h, 'pharaoh_sanctum', '#e8b954', 2);
      } else {
        props.push({ x: slot.x + 68, y: slot.y + 68, kind: 'tree', seed: hashCoords(cx, cy, i * 17 + 7) });
      }
    }
    // Oasis date palms & glowing golden temple fire braziers
    for (let t = 0; t < 6; t++) {
      const ang = (t / 6) * Math.PI * 2 + 0.25;
      const dist = 145 + rand() * 105;
      const px = midX + Math.cos(ang) * dist;
      const py = midY + Math.sin(ang) * dist;
      if (!pointCollidesWithObstacles(px, py, 24, obstacles)) {
        props.push({
          x: px,
          y: py,
          kind: t % 2 === 0 ? 'barrel_fire' : 'tree',
          seed: hashCoords(cx - t, cy + t, 919),
        });
      }
    }
    // Solar Altar focal point (blazes with lethal solar beams during Solar Flare cycles!)
    const altarPos = isSpawnChunk
      ? { x: ox + 320 + 124, y: oy + 320 + 4 }
      : { x: ox + 320 + (rand() - 0.5) * 90, y: oy + 320 + (rand() - 0.5) * 90 };
    if (!pointCollidesWithObstacles(altarPos.x, altarPos.y, 44, obstacles)) {
      biomeZones.push({
        id: makeZoneId(0),
        kind: 'solar_altar',
        x: Math.round(altarPos.x),
        y: Math.round(altarPos.y),
        radius: 130,
        cooldown: 0,
        maxCooldown: 16,
        pulsePhase: rand() * Math.PI * 2,
      });
    }
  } else if (mapId === 'crystal_cavern') {
    // 4. CRYSTAL CAVERN: Jagged cave stalagmite chambers, luminous crystal spires, & Resonance Crystals
    for (let i = 0; i < organicSlots.length; i++) {
      const slot = organicSlots[i];
      if (chunkHasSafeHouse && i === safeSlotIdx) {
        tryPlaceStructure(slot.x + 8, slot.y + 10, 126, 110, 'crystal_spire', '#72f2ff', 2, true);
        continue;
      }
      const roll = rand();
      if (roll < 0.52) {
        const w = 92 + Math.round(rand() * 34);
        const h = 84 + Math.round(rand() * 28);
        tryPlaceStructure(slot.x + 12, slot.y + 12, w, h, 'cavern_stalagmite', '#59618a', 2 + (rand() < 0.45 ? 1 : 0));
      } else if (roll < 0.9) {
        const w = 78 + Math.round(rand() * 28);
        const h = 76 + Math.round(rand() * 26);
        tryPlaceStructure(
          slot.x + 18,
          slot.y + 18,
          w,
          h,
          'crystal_spire',
          rand() < 0.5 ? '#b366ff' : '#52ebff',
          3
        );
      } else {
        props.push({ x: slot.x + 74, y: slot.y + 72, kind: 'tree', seed: hashCoords(cx, cy, i * 31 + 11) });
      }
    }
    // Giant glowing cavern mushrooms & crystal sconces
    for (let t = 0; t < 6; t++) {
      const ang = (t / 6) * Math.PI * 2 + 0.45;
      const dist = 140 + rand() * 110;
      const px = midX + Math.cos(ang) * dist;
      const py = midY + Math.sin(ang) * dist;
      if (!pointCollidesWithObstacles(px, py, 24, obstacles)) {
        props.push({
          x: px,
          y: py,
          kind: t % 3 === 0 ? 'lamp' : 'tree',
          seed: hashCoords(cx + t * 3, cy - t, 1021),
        });
      }
    }
    // Interactive Resonance Crystals (fighting within 165px grants +1 Pierce, Chain Lightning & 2x Shield Regen!)
    const resSpots = isSpawnChunk
      ? [{ x: ox + 320 + 96, y: oy + 320 - 84 }]
      : [
          { x: ox + 320 + (rand() - 0.5) * 140, y: oy + 320 + (rand() - 0.5) * 140 },
          { x: ox + 175 + rand() * 290, y: oy + 175 + rand() * 290 },
        ];
    const targetCrystals = isSpawnChunk ? 1 : 1 + (rand() < 0.5 ? 1 : 0);
    for (let r = 0; r < resSpots.length && biomeZones.length < targetCrystals; r++) {
      const sp = resSpots[r];
      if (!pointCollidesWithObstacles(sp.x, sp.y, 38, obstacles)) {
        biomeZones.push({
          id: makeZoneId(biomeZones.length),
          kind: 'resonance_crystal',
          x: Math.round(sp.x),
          y: Math.round(sp.y),
          radius: 165,
          cooldown: 0,
          maxCooldown: 0,
          pulsePhase: rand() * Math.PI * 2,
        });
      }
    }
  } else {
    // 5. METEOR CRATER: Levitating cosmic monoliths, pulsing alien bio-hives, & Plasma EMP Rifts
    for (let i = 0; i < organicSlots.length; i++) {
      const slot = organicSlots[i];
      if (chunkHasSafeHouse && i === safeSlotIdx) {
        tryPlaceStructure(slot.x + 8, slot.y + 8, 126, 110, 'meteor_monolith', '#58f2ff', 2, true);
        continue;
      }
      const roll = rand();
      if (roll < 0.52) {
        const w = 86 + Math.round(rand() * 32);
        const h = 80 + Math.round(rand() * 28);
        tryPlaceStructure(slot.x + 14, slot.y + 14, w, h, 'meteor_monolith', '#e55cff', 3);
      } else if (roll < 0.88) {
        const w = 96 + Math.round(rand() * 28);
        const h = 88 + Math.round(rand() * 24);
        tryPlaceStructure(slot.x + 12, slot.y + 14, w, h, 'alien_hive', '#54f0ff', 2);
      } else {
        props.push({ x: slot.x + 70, y: slot.y + 72, kind: 'tree', seed: hashCoords(cx, cy, i * 37 + 13) });
      }
    }
    // Floating alien crystals & plasma pylons
    for (let t = 0; t < 6; t++) {
      const ang = (t / 6) * Math.PI * 2 + 0.15;
      const dist = 145 + rand() * 112;
      const px = midX + Math.cos(ang) * dist;
      const py = midY + Math.sin(ang) * dist;
      if (!pointCollidesWithObstacles(px, py, 24, obstacles)) {
        props.push({
          x: px,
          y: py,
          kind: t % 2 === 0 ? 'lamp' : 'tree',
          seed: hashCoords(cx - t * 2, cy + t * 3, 1187),
        });
      }
    }
    // Interactive Plasma EMP Rifts (shoot or touch to unleash a massive EMP shockwave!)
    const riftSpots = isSpawnChunk
      ? [
          { x: ox + 320 + 136, y: oy + 320 + 10 },
          { x: ox + 320 - 128, y: oy + 320 - 96 },
        ]
      : [
          { x: ox + 320 + (rand() - 0.5) * 180, y: oy + 320 + (rand() - 0.5) * 180 },
          { x: ox + 170 + rand() * 300, y: oy + 170 + rand() * 300 },
        ];
    for (let r = 0; r < riftSpots.length; r++) {
      const sp = riftSpots[r];
      if (!pointCollidesWithObstacles(sp.x, sp.y, 32, obstacles)) {
        biomeZones.push({
          id: makeZoneId(biomeZones.length),
          kind: 'plasma_rift',
          x: Math.round(sp.x),
          y: Math.round(sp.y),
          radius: 48,
          cooldown: 0,
          maxCooldown: 18,
          pulsePhase: rand() * Math.PI * 2,
        });
      }
    }
  }

  // Natural ground puddles / mineral pools / scattered stones (NO urban manholes!)
  const detailCount = 4 + Math.floor(rand() * 3);
  for (let d = 0; d < detailCount; d++) {
    const px = ox + 56 + rand() * (CHUNK_SIZE - 112);
    const py = oy + 56 + rand() * (CHUNK_SIZE - 112);
    if (!pointCollidesWithObstacles(px, py, 20, obstacles)) {
      props.push({
        x: px,
        y: py,
        kind: rand() < 0.55 ? 'puddle' : 'rubble',
        seed: hashCoords(cx + d, cy - d, 409),
      });
    }
  }

  return {
    cx,
    cy,
    key,
    mapId,
    district: 'courtyard',
    obstacles,
    props,
    biomeZones,
    roadHorizontal: true,
    roadVertical: true,
  };
}

/**
 * Generates a deterministic city/biome chunk at any (cx, cy) coordinate.
 * Every chunk has guaranteed open avenues along its center cross (horizontal + vertical)
 * so the player can seamlessly travel in any direction infinitely without dead ends,
 * while each map generates completely distinct building structures, lot layouts, and props.
 */
export function generateCityChunk(
  cx: number,
  cy: number,
  worldSeed = 7391,
  mapId: GameMapId = 'standard'
): CityChunk {
  if (isWildernessMap(mapId)) {
    return generateWildernessChunk(cx, cy, worldSeed, mapId);
  }
  const key = getChunkKey(cx, cy);
  const mapSpec = getGameMapSpec(mapId);
  const rand = seededRandom(hashCoords(cx, cy, worldSeed ^ mapSpec.worldSeedSalt));

  const ox = cx * CHUNK_SIZE;
  const oy = cy * CHUNK_SIZE;

  const roadHorizontal = true;
  const roadVertical = true;

  const districtRoll = rand();
  let district: CityChunk['district'];
  if (cx === 0 && cy === 0) {
    district = 'avenue';
  } else if (mapId === 'industrial_foundry') {
    district = districtRoll < 0.62 ? 'industrial' : districtRoll < 0.84 ? 'avenue' : 'courtyard';
  } else if (mapId === 'toxic_harbor') {
    district = districtRoll < 0.48 ? 'industrial' : districtRoll < 0.78 ? 'avenue' : 'courtyard';
  } else if (mapId === 'frozen_outpost') {
    district = districtRoll < 0.42 ? 'avenue' : districtRoll < 0.72 ? 'courtyard' : 'residential';
  } else if (mapId === 'crimson_desert') {
    district = districtRoll < 0.5 ? 'courtyard' : districtRoll < 0.8 ? 'avenue' : 'industrial';
  } else if (mapId === 'obsidian_citadel') {
    district = districtRoll < 0.55 ? 'industrial' : districtRoll < 0.85 ? 'residential' : 'avenue';
  } else {
    district =
      districtRoll < 0.36
        ? 'residential'
        : districtRoll < 0.65
          ? 'industrial'
          : districtRoll < 0.85
            ? 'avenue'
            : 'courtyard';
  }

  const obstacles: RectObstacle[] = [];
  const props: CityProp[] = [];

  const blockSize = (CHUNK_SIZE - ROAD_WIDTH) / 2; // 224px

  const corners = [
    { x: ox, y: oy },
    { x: ox + blockSize + ROAD_WIDTH, y: oy },
    { x: ox, y: oy + blockSize + ROAD_WIDTH },
    { x: ox + blockSize + ROAD_WIDTH, y: oy + blockSize + ROAD_WIDTH },
  ];

  const isSpawnChunk = cx === 0 && cy === 0;
  const chunkHasSafeHouse = isSpawnChunk || hashCoords(cx, cy, worldSeed + 4123) % 3 === 0;
  const safeHouseCorner = isSpawnChunk ? 0 : hashCoords(cx, cy, worldSeed + 7121) % 4;

  // Deterministic impassable full-width roadblock barricades on some city road arms.
  // Checkerboard ownership (even chunks may block East arm; odd chunks may block South arm)
  // plus open 3x3 anchor intersections mathematically guarantees every intersection has
  // >= 2 open exits and global connectivity with zero trapped pockets while forcing real detours.
  const parity = (((cx + cy) % 2) + 2) % 2;
  const rbHash = hashCoords(cx, cy, worldSeed ^ mapSpec.worldSeedSalt ^ 0x51a7);
  const isAnchorIntersection = cx % 3 === 0 && cy % 3 === 0;
  const roadblockArm: 'east' | 'south' | null =
    !isSpawnChunk && !isAnchorIntersection && rbHash % 100 < 44
      ? parity === 0
        ? 'east'
        : 'south'
      : null;

  const baseBuildingChance =
    district === 'courtyard' ? 0.38 : district === 'avenue' ? 0.68 : 0.84;
  const buildingChance = Math.max(0.28, Math.min(0.94, baseBuildingChance + mapSpec.buildingDensityBias));

  for (let i = 0; i < corners.length; i++) {
    const corner = corners[i];
    const isSafeCorner = chunkHasSafeHouse && i === safeHouseCorner;
    // Guarantee solid flanking buildings on both sides of a roadblock so players cannot cut around it
    const flanksRoadblock =
      (roadblockArm === 'east' && (i === 1 || i === 3)) ||
      (roadblockArm === 'south' && (i === 2 || i === 3));
    populateMapCorner({
      mapId,
      cornerX: corner.x,
      cornerY: corner.y,
      blockSize,
      cornerIdx: i,
      cx,
      cy,
      isSafeCorner,
      buildingChance: flanksRoadblock ? 1.0 : buildingChance,
      rand,
      obstacles,
      props,
    });
  }

  // Place full-width impassable street roadblock spanning road + sidewalk margins into flanking buildings
  if (roadblockArm === 'east') {
    obstacles.push({
      x: ox + CHUNK_SIZE - 88,
      y: oy + blockSize - 38,
      w: 42,
      h: ROAD_WIDTH + 76,
      kind: 'barricade',
      isRoadblock: true,
      variant: rbHash % 3,
      roofTone: 0,
      floors: 1,
    });
  } else if (roadblockArm === 'south') {
    obstacles.push({
      x: ox + blockSize - 38,
      y: oy + CHUNK_SIZE - 88,
      w: ROAD_WIDTH + 76,
      h: 42,
      kind: 'barricade',
      isRoadblock: true,
      variant: rbHash % 3,
      roofTone: 0,
      floors: 1,
    });
  }

  // Atmospheric ground details on streets (manholes/vents, puddles/hazards, rubble)
  if (mapId !== 'crimson_desert') {
    props.push({
      x: ox + CHUNK_SIZE * 0.5 + (rand() - 0.5) * 44,
      y: oy + CHUNK_SIZE * 0.5 + (rand() - 0.5) * 44,
      kind: 'manhole',
      seed: hashCoords(cx, cy, 303),
    });
  }

  const detailCount = mapId === 'toxic_harbor' || mapId === 'obsidian_citadel' ? 5 + Math.floor(rand() * 3) : 3 + Math.floor(rand() * 4);
  for (let d = 0; d < detailCount; d++) {
    const onHoriz = rand() < 0.5;
    const px = onHoriz
      ? ox + 32 + rand() * (CHUNK_SIZE - 64)
      : ox + blockSize + 24 + rand() * (ROAD_WIDTH - 48);
    const py = onHoriz
      ? oy + blockSize + 24 + rand() * (ROAD_WIDTH - 48)
      : oy + 32 + rand() * (CHUNK_SIZE - 64);

    const puddleBias =
      mapId === 'toxic_harbor'
        ? 0.72
        : mapId === 'obsidian_citadel'
          ? 0.62
          : mapId === 'crimson_desert'
            ? 0.15
            : 0.45;

    props.push({
      x: px,
      y: py,
      kind: rand() < puddleBias ? 'puddle' : 'rubble',
      seed: hashCoords(cx + d, cy - d, 409),
    });
  }

  return {
    cx,
    cy,
    key,
    mapId,
    district,
    obstacles,
    props,
    roadHorizontal,
    roadVertical,
  };
}

/**
 * Determines whether a chunk spawns a Surprise Chest, and returns its world position and reward.
 * Guarantees at least one visible chest near the player's starting area so players discover the mechanic early.
 */
export function getChunkSurpriseChestSpec(
  cx: number,
  cy: number,
  chunk: CityChunk,
  worldSeed = 7391
): { x: number; y: number; rewardType: UpgradeKey } | null {
  const rand = seededRandom(hashCoords(cx, cy, worldSeed + 8881));

  // Spawn chunk gets a guaranteed chest just down the avenue so players see it quickly
  const isStarterNearby = (cx === 0 && cy === 0) || (cx === 1 && cy === 0);
  const spawnChance = isStarterNearby ? 1.0 : 0.42;

  if (rand() > spawnChance) return null;

  const ox = cx * CHUNK_SIZE;
  const oy = cy * CHUNK_SIZE;
  const blockSize = (CHUNK_SIZE - ROAD_WIDTH) / 2;

  const rewards: UpgradeKey[] = ['weapon', 'health', 'speed', 'shield'];
  const rewardType = rewards[Math.floor(rand() * rewards.length)];

  // Candidate spots on safe sidewalk edges / intersections (never inside a building)
  const candidates = isStarterNearby && cx === 0 && cy === 0
    ? [
        { x: ox + CHUNK_SIZE * 0.5 + 150, y: oy + CHUNK_SIZE * 0.5 - 64 },
      ]
    : [
        { x: ox + blockSize + 36, y: oy + blockSize + 36 },
        { x: ox + blockSize + ROAD_WIDTH - 36, y: oy + blockSize + 36 },
        { x: ox + blockSize + 36, y: oy + blockSize + ROAD_WIDTH - 36 },
        { x: ox + blockSize + ROAD_WIDTH - 36, y: oy + blockSize + ROAD_WIDTH - 36 },
        { x: ox + 92, y: oy + CHUNK_SIZE * 0.5 },
        { x: ox + CHUNK_SIZE - 92, y: oy + CHUNK_SIZE * 0.5 },
      ];

  const startIdx = Math.floor(rand() * candidates.length);
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[(startIdx + i) % candidates.length];
    if (!pointCollidesWithObstacles(c.x, c.y, 26, chunk.obstacles)) {
      return { x: c.x, y: c.y, rewardType };
    }
  }
  return null;
}

/**
 * Returns interactive barricade material piles (scrap planks & steel) per city chunk.
 */
export function getChunkMaterialSpecs(
  cx: number,
  cy: number,
  chunk: CityChunk,
  worldSeed = 7391
): Array<{ x: number; y: number; amount: number }> {
  const rand = seededRandom(hashCoords(cx, cy, worldSeed + 5153));
  const ox = chunk.cx * CHUNK_SIZE;
  const oy = chunk.cy * CHUNK_SIZE;
  const blockSize = (CHUNK_SIZE - ROAD_WIDTH) / 2;

  const results: Array<{ x: number; y: number; amount: number }> = [];
  const isStarter = cx === 0 && cy === 0;

  if (isStarter) {
    const sx = ox + blockSize + 34;
    const sy = oy + blockSize + ROAD_WIDTH - 34;
    if (!pointCollidesWithObstacles(sx, sy, 22, chunk.obstacles)) {
      results.push({ x: sx, y: sy, amount: 2 });
    }
    return results;
  }

  if (rand() < 0.72) {
    const spots = findOpenSpotsInChunk(chunk, 1 + (rand() < 0.35 ? 1 : 0), rand, 24);
    for (const s of spots) {
      results.push({ x: s.x, y: s.y, amount: rand() < 0.45 ? 2 : 1 });
    }
  }
  return results;
}

/**
 * Returns interactive shootable red explosive fuel barrels along avenues.
 */
export function getChunkExplosiveBarrelSpecs(
  cx: number,
  cy: number,
  chunk: CityChunk,
  worldSeed = 7391
): Array<{ x: number; y: number }> {
  const rand = seededRandom(hashCoords(cx, cy, worldSeed + 6427));
  const ox = chunk.cx * CHUNK_SIZE;
  const oy = chunk.cy * CHUNK_SIZE;
  const blockSize = (CHUNK_SIZE - ROAD_WIDTH) / 2;

  const out: Array<{ x: number; y: number }> = [];
  if (cx === 0 && cy === 0) {
    const bx = ox + CHUNK_SIZE * 0.5 - 145;
    const by = oy + blockSize + 36;
    if (!pointCollidesWithObstacles(bx, by, 20, chunk.obstacles)) {
      out.push({ x: bx, y: by });
    }
    return out;
  }

  if (rand() < 0.55) {
    const spots = findOpenSpotsInChunk(chunk, 1, rand, 26);
    for (const s of spots) out.push(s);
  }
  return out;
}

/**
 * Returns drivable parked street & armored war vehicles along chunk avenues,
 * spanning all 15 redesigned vehicle models (0..14).
 */
export function getChunkVehicleSpecs(
  cx: number,
  cy: number,
  chunk: CityChunk,
  worldSeed = 7391
): Array<{ x: number; y: number; angle: number; variant: number }> {
  const rand = seededRandom(hashCoords(cx, cy, worldSeed + 9277));
  const ox = chunk.cx * CHUNK_SIZE;
  const oy = chunk.cy * CHUNK_SIZE;

  const wilderness = isWildernessMap(chunk.mapId);

  if (cx === 0 && cy === 0) {
    // Starter chunk: urban maps get Turkish POLIS cruiser; wilderness maps get armored expedition 4x4 SUV
    const specs: Array<{ x: number; y: number; angle: number; variant: number }> = [];
    const sx = ox + CHUNK_SIZE * 0.5 + 104;
    const sy = oy + CHUNK_SIZE * 0.5 + 8;
    if (!pointCollidesWithObstacles(sx, sy, 44, chunk.obstacles)) {
      specs.push({ x: sx, y: sy, angle: 0, variant: wilderness ? 11 : 7 });
    }
    return specs;
  }

  // Reduced to 1/4 of original 78% spawn density (~19.5% of chunks) so streets feel less cluttered
  if (rand() > 0.195) return [];

  // Wilderness maps exclusively spawn rugged armored/off-road expedition rigs (8..14); city maps spawn full 0..14 fleet
  const distChunks = Math.abs(cx) + Math.abs(cy);
  const variant = wilderness
    ? 8 + Math.floor(rand() * 7)
    : distChunks >= 2 && rand() < 0.55
      ? 8 + Math.floor(rand() * 7) // Tactical & heavy armored war rigs (8..14)
      : Math.floor(rand() * 15); // Full 15-vehicle fleet (0..14)

  const horizontalCar = rand() < 0.55;
  if (horizontalCar) {
    const onTopLane = rand() < 0.5;
    const carY = oy + CHUNK_SIZE * 0.5 + (onTopLane ? -18 : 18);
    const carX = rand() < 0.5 ? ox + 118 : ox + CHUNK_SIZE - 118;
    const angle = onTopLane ? Math.PI : 0;
    if (!pointCollidesWithObstacles(carX, carY, 44, chunk.obstacles)) {
      return [{ x: Math.round(carX), y: Math.round(carY), angle, variant }];
    }
  } else {
    const onLeftLane = rand() < 0.5;
    const carX = ox + CHUNK_SIZE * 0.5 + (onLeftLane ? -18 : 18);
    const carY = rand() < 0.5 ? oy + 118 : oy + CHUNK_SIZE - 118;
    const angle = onLeftLane ? Math.PI * 0.5 : -Math.PI * 0.5;
    if (!pointCollidesWithObstacles(carX, carY, 44, chunk.obstacles)) {
      return [{ x: Math.round(carX), y: Math.round(carY), angle, variant }];
    }
  }
  return [];
}

/**
 * Rarely spawns a glowing Chrono Watch ("Zaman Saati") on city avenues.
 * One discoverable watch appears just outside the starter intersection so players can experience
 * the rare artifact, while deeper chunks spawn it rarely (~9% per chunk).
 */
export function getChunkChronoWatchSpec(
  cx: number,
  cy: number,
  chunk: CityChunk,
  worldSeed = 7391
): { x: number; y: number } | null {
  const ox = chunk.cx * CHUNK_SIZE;
  const oy = chunk.cy * CHUNK_SIZE;

  if (cx === 0 && cy === 1) {
    const wx = ox + CHUNK_SIZE * 0.5;
    const wy = oy + 112;
    if (!pointCollidesWithObstacles(wx, wy, 24, chunk.obstacles)) {
      return { x: wx, y: wy };
    }
  }

  if (cx === 0 && cy === 0) return null;

  const rand = seededRandom(hashCoords(cx, cy, worldSeed + 31337));
  if (rand() > 0.09) return null;

  const spots = findOpenSpotsInChunk(chunk, 1, rand, 28);
  return spots.length > 0 ? spots[0] : null;
}

/**
 * Samples random unobstructed street/courtyard coordinates within a city chunk
 * for populating newly explored districts with roaming zombie packs.
 */
export function findOpenSpotsInChunk(
  chunk: CityChunk,
  count: number,
  rng: () => number = Math.random,
  clearanceRadius = 26
): Array<{ x: number; y: number }> {
  const ox = chunk.cx * CHUNK_SIZE;
  const oy = chunk.cy * CHUNK_SIZE;
  const spots: Array<{ x: number; y: number }> = [];
  const maxAttempts = Math.max(12, count * 8);

  for (let attempt = 0; attempt < maxAttempts && spots.length < count; attempt++) {
    const x = ox + 48 + rng() * (CHUNK_SIZE - 96);
    const y = oy + 48 + rng() * (CHUNK_SIZE - 96);

    if (pointCollidesWithObstacles(x, y, clearanceRadius, chunk.obstacles)) {
      continue;
    }

    let tooClose = false;
    for (let i = 0; i < spots.length; i++) {
      if (Math.hypot(spots[i].x - x, spots[i].y - y) < 88) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      spots.push({ x, y });
    }
  }

  return spots;
}

export function pointCollidesWithObstacles(
  x: number,
  y: number,
  radius: number,
  obstacles: RectObstacle[]
): boolean {
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const nearestX = Math.max(o.x, Math.min(x, o.x + o.w));
    const nearestY = Math.max(o.y, Math.min(y, o.y + o.h));
    const dx = x - nearestX;
    const dy = y - nearestY;
    if (dx * dx + dy * dy < radius * radius) {
      return true;
    }
  }
  return false;
}

export const BARRICADE_LONG_SIDE = 72;
export const BARRICADE_SHORT_SIDE = 26;

export interface BarricadePlacementBox {
  cx: number;
  cy: number;
  x: number;
  y: number;
  w: number;
  h: number;
  horizontal: boolean;
}

/**
 * Computes the world-space barricade rectangle centered at (targetX, targetY).
 * By default it orients perpendicular to the player->target direction so the
 * barricade forms a blocking wall across the lane; callers may override orientation.
 */
export function computeBarricadePlacement(
  targetX: number,
  targetY: number,
  playerX: number,
  playerY: number,
  orientationOverride: boolean | null = null
): BarricadePlacementBox {
  const dx = targetX - playerX;
  const dy = targetY - playerY;
  const horizontal =
    orientationOverride !== null ? orientationOverride : Math.abs(dy) >= Math.abs(dx);
  const w = horizontal ? BARRICADE_LONG_SIDE : BARRICADE_SHORT_SIDE;
  const h = horizontal ? BARRICADE_SHORT_SIDE : BARRICADE_LONG_SIDE;
  return {
    cx: targetX,
    cy: targetY,
    x: targetX - w * 0.5,
    y: targetY - h * 0.5,
    w,
    h,
    horizontal,
  };
}

/**
 * Checks whether a barricade centered at placement fits without colliding
 * with static buildings or obstacles along its center and both outer ends.
 */
export function canPlaceBarricadeAt(
  placement: BarricadePlacementBox,
  obstacles: RectObstacle[]
): boolean {
  if (pointCollidesWithObstacles(placement.cx, placement.cy, 15, obstacles)) {
    return false;
  }
  const endOffset = (BARRICADE_LONG_SIDE - BARRICADE_SHORT_SIDE) * 0.5;
  if (placement.horizontal) {
    if (pointCollidesWithObstacles(placement.cx - endOffset, placement.cy, 11, obstacles)) {
      return false;
    }
    if (pointCollidesWithObstacles(placement.cx + endOffset, placement.cy, 11, obstacles)) {
      return false;
    }
  } else {
    if (pointCollidesWithObstacles(placement.cx, placement.cy - endOffset, 11, obstacles)) {
      return false;
    }
    if (pointCollidesWithObstacles(placement.cx, placement.cy + endOffset, 11, obstacles)) {
      return false;
    }
  }
  return true;
}

/**
 * Resolves circle-vs-AABB collision smoothly so player and zombies slide along walls
 * without snagging on building corners.
 */
export function resolveCircleObstacles(
  x: number,
  y: number,
  radius: number,
  obstacles: RectObstacle[]
): { x: number; y: number; collided: boolean } {
  let rx = x;
  let ry = y;
  let collided = false;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      const nearestX = Math.max(o.x, Math.min(rx, o.x + o.w));
      const nearestY = Math.max(o.y, Math.min(ry, o.y + o.h));
      const dx = rx - nearestX;
      const dy = ry - nearestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < radius * radius) {
        collided = true;
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          ry += (dy / dist) * overlap;
        } else {
          // Center inside rect — push out along shallowest axis
          const leftPen = rx - o.x;
          const rightPen = o.x + o.w - rx;
          const topPen = ry - o.y;
          const bottomPen = o.y + o.h - ry;
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) rx = o.x - radius;
          else if (minPen === rightPen) rx = o.x + o.w + radius;
          else if (minPen === topPen) ry = o.y - radius;
          else ry = o.y + o.h + radius;
        }
      }
    }
  }

  return { x: rx, y: ry, collided };
}

/**
 * Exact Liang-Barsky / slab intersection test between a 2D line segment (x1,y1)->(x2,y2)
 * and an axis-aligned rectangle expanded by `padding`.
 */
export function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: { x: number; y: number; w: number; h: number },
  padding = 0
): boolean {
  const minX = rect.x - padding;
  const maxX = rect.x + rect.w + padding;
  const minY = rect.y - padding;
  const maxY = rect.y + rect.h + padding;

  const dx = x2 - x1;
  const dy = y2 - y1;

  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (x1 < minX || x1 > maxX) return false;
  } else {
    const invD = 1 / dx;
    let t1 = (minX - x1) * invD;
    let t2 = (maxX - x1) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dy) < 1e-8) {
    if (y1 < minY || y1 > maxY) return false;
  } else {
    const invD = 1 / dy;
    let t1 = (minY - y1) * invD;
    let t2 = (maxY - y1) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  return tMax >= tMin && tMax >= 0 && tMin <= 1;
}

/**
 * Returns true only if a bullet traveling from (x1, y1) to (x2, y2) is NOT blocked
 * by any solid building or map obstacle along the path.
 */
export function hasClearLineOfSight(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: RectObstacle[],
  padding = 2
): boolean {
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (segmentIntersectsRect(x1, y1, x2, y2, o, padding)) {
      return false;
    }
  }
  return true;
}

