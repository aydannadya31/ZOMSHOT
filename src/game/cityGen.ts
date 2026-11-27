import { getGameMapSpec, type GameMapId } from './maps';
import type { CityChunk, CityProp, RectObstacle, UpgradeKey } from './types';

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

/**
 * Generates a deterministic post-apocalyptic city chunk at any (cx, cy) coordinate.
 * Every chunk has guaranteed open avenues along its center cross (horizontal + vertical)
 * so the player can seamlessly travel in any direction infinitely without dead ends.
 */
export function generateCityChunk(
  cx: number,
  cy: number,
  worldSeed = 7391,
  mapId: GameMapId = 'standard'
): CityChunk {
  const key = getChunkKey(cx, cy);
  const mapSpec = getGameMapSpec(mapId);
  const rand = seededRandom(hashCoords(cx, cy, worldSeed ^ mapSpec.worldSeedSalt));

  const ox = cx * CHUNK_SIZE;
  const oy = cy * CHUNK_SIZE;

  // Every chunk has an avenue running through the middle so adjoining chunks always connect cleanly.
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

  // The central road band occupies [roadMin, roadMax] in local chunk coordinates:
  // CHUNK_SIZE = 640, ROAD_WIDTH = 192 -> road sits at [224, 416]
  // That leaves 4 corner building blocks per chunk: [0..224] and [416..640]
  const blockSize = (CHUNK_SIZE - ROAD_WIDTH) / 2; // 224px
  const sidewalkInset = 34; // sidewalk strip around each block

  const corners = [
    { x: ox, y: oy },
    { x: ox + blockSize + ROAD_WIDTH, y: oy },
    { x: ox, y: oy + blockSize + ROAD_WIDTH },
    { x: ox + blockSize + ROAD_WIDTH, y: oy + blockSize + ROAD_WIDTH },
  ];

  const isSpawnChunk = cx === 0 && cy === 0;
  const chunkHasSafeHouse = isSpawnChunk || hashCoords(cx, cy, worldSeed + 4123) % 3 === 0;
  const safeHouseCorner = isSpawnChunk ? 0 : hashCoords(cx, cy, worldSeed + 7121) % 4;

  for (let i = 0; i < corners.length; i++) {
    const corner = corners[i];
    const r = rand();

    // Inner buildable lot inside the sidewalk
    const lotX = corner.x + sidewalkInset;
    const lotY = corner.y + sidewalkInset;
    const lotW = blockSize - sidewalkInset * 2; // 156px
    const lotH = blockSize - sidewalkInset * 2; // 156px

    const isSafeCorner = chunkHasSafeHouse && i === safeHouseCorner;

    // Keep spawn crossroads slightly roomier while still framing it with atmospheric ruined buildings
    const baseBuildingChance =
      district === 'courtyard' ? 0.38 : district === 'avenue' ? 0.68 : 0.84;
    const buildingChance = Math.max(0.24, Math.min(0.94, baseBuildingChance + mapSpec.buildingDensityBias));

    if (isSafeCorner || r < buildingChance) {
      const w = isSafeCorner ? Math.round(lotW * 0.9) : Math.round(lotW * (0.78 + rand() * 0.22));
      const h = isSafeCorner ? Math.round(lotH * 0.86) : Math.round(lotH * (0.76 + rand() * 0.24));
      const bx = Math.round(lotX + (lotW - w) * 0.5);
      const by = Math.round(lotY + (lotH - h) * 0.5);

      obstacles.push({
        x: bx,
        y: by,
        w,
        h,
        kind: 'building',
        variant: Math.floor(rand() * 4),
        roofTone: Math.floor(rand() * 4),
        floors: isSafeCorner ? 2 : 1 + Math.floor(rand() * 3),
        isSafeHouse: isSafeCorner,
      });

      // Occasional sidewalk barrel fire or lamp near building corner
      if (rand() < 0.42) {
        const towardCenterX = i % 2 === 0 ? corner.x + blockSize - 16 : corner.x + 16;
        const towardCenterY = i < 2 ? corner.y + blockSize - 16 : corner.y + 16;
        props.push({
          x: towardCenterX,
          y: towardCenterY,
          kind: rand() < 0.55 ? 'barrel_fire' : 'lamp',
          seed: hashCoords(cx * 4 + i, cy, 99),
        });
      }
    } else {
      // Open courtyard / overgrown lot with crates, dead trees, or barricade
      if (rand() < 0.65) {
        props.push({
          x: lotX + lotW * (0.25 + rand() * 0.5),
          y: lotY + lotH * (0.25 + rand() * 0.5),
          kind: rand() < 0.5 ? 'tree' : 'crate_pile',
          seed: hashCoords(cx, cy * 5 + i, 211),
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

  // Street cars are spawned dynamically as interactive drivable vehicles via getChunkVehicleSpecs().

  // Atmospheric ground details on streets (manholes, puddles, rubble)
  props.push({
    x: ox + CHUNK_SIZE * 0.5 + (rand() - 0.5) * 44,
    y: oy + CHUNK_SIZE * 0.5 + (rand() - 0.5) * 44,
    kind: 'manhole',
    seed: hashCoords(cx, cy, 303),
  });

  const detailCount = 3 + Math.floor(rand() * 4);
  for (let d = 0; d < detailCount; d++) {
    const onHoriz = rand() < 0.5;
    const px = onHoriz
      ? ox + 32 + rand() * (CHUNK_SIZE - 64)
      : ox + blockSize + 24 + rand() * (ROAD_WIDTH - 48);
    const py = onHoriz
      ? oy + blockSize + 24 + rand() * (ROAD_WIDTH - 48)
      : oy + 32 + rand() * (CHUNK_SIZE - 64);

    props.push({
      x: px,
      y: py,
      kind: rand() < 0.45 ? 'puddle' : 'rubble',
      seed: hashCoords(cx + d, cy - d, 409),
    });
  }

  return {
    cx,
    cy,
    key,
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

  if (cx === 0 && cy === 0) {
    // Starter chunk features the Turkish POLIS cruiser on the eastbound avenue & a Yellow Taxi south
    const specs: Array<{ x: number; y: number; angle: number; variant: number }> = [];
    const sx = ox + CHUNK_SIZE * 0.5 + 104;
    const sy = oy + CHUNK_SIZE * 0.5 + 8;
    if (!pointCollidesWithObstacles(sx, sy, 44, chunk.obstacles)) {
      specs.push({ x: sx, y: sy, angle: 0, variant: 7 }); // POLİS Aracı
    }
    const tx = ox + CHUNK_SIZE * 0.5 - 122;
    const ty = oy + CHUNK_SIZE * 0.5 + 16;
    if (!pointCollidesWithObstacles(tx, ty, 44, chunk.obstacles)) {
      specs.push({ x: tx, y: ty, angle: Math.PI, variant: 1 }); // Sarı Taksi
    }
    return specs;
  }

  if (rand() > 0.78) return [];

  // Higher chunk distance unlocks more heavy armored war rigs (variants 8..14) alongside street vehicles (0..7)
  const distChunks = Math.abs(cx) + Math.abs(cy);
  const variant =
    distChunks >= 2 && rand() < 0.55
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
