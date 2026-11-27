/**
 * Pure multi-room architectural house floorplan, collision solver,
 * Signal Tracker ("Sinyal Takip Cihazı") proximity calculator,
 * and hidden-object / visible-resident placement for Safe-House interiors.
 */

import type { HouseLootSpot } from './types';

export const HOUSE_WORLD_W = 820;
export const HOUSE_WORLD_H = 520;
export const HOUSE_PLAYER_RADIUS = 16;
export const AUTO_DISCOVER_RADIUS = 44;
export const SURVIVOR_KISS_RADIUS = 72;

export type HouseRoomKind = 'hallway' | 'living' | 'kitchen' | 'bedroom';

export interface HouseRoomZone {
  id: HouseRoomKind;
  nameTr: string;
  nameEn: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floorStyle: 'hardwood' | 'tile' | 'warm_oak' | 'parquet';
}

export interface HouseRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HouseFurnitureItem extends HouseRect {
  id: string;
  kind:
    | 'sofa'
    | 'coffee_table'
    | 'bookshelf'
    | 'tv_stand'
    | 'counter'
    | 'fridge'
    | 'dining_table'
    | 'bed'
    | 'wardrobe'
    | 'nightstand'
    | 'rug_living'
    | 'rug_bedroom'
    | 'doormat'
    | 'lamp'
    | 'plant';
  solid: boolean;
  labelTr?: string;
}

export interface HouseLampLight {
  x: number;
  y: number;
  radius: number;
  color: string;
}

export interface HiddenSpotCoord {
  spotId: string;
  roomId: HouseRoomKind;
  x: number;
  y: number;
}

export interface HouseFloorplan {
  width: number;
  height: number;
  rooms: HouseRoomZone[];
  walls: HouseRect[];
  furniture: HouseFurnitureItem[];
  lights: HouseLampLight[];
  playerSpawn: { x: number; y: number };
  survivorPos: { x: number; y: number; roomId: HouseRoomKind; roomNameTr: string };
  hiddenSpotCoords: Record<string, HiddenSpotCoord>;
  doorwayMarkers: Array<{ x: number; y: number; w: number; h: number }>;
}

export type SignalTier = 'done' | 'weak' | 'medium' | 'strong' | 'hot' | 'found';

export interface SignalReading {
  remainingCount: number;
  nearestSpotId: string | null;
  distancePx: number;
  signalPct: number; // 0..100
  bars: number; // 0..5
  tier: SignalTier;
  pulseHz: number;
  autoDiscoverSpotId: string | null;
}

function hashKey(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates a deterministic, walkable 4-room house floorplan with thick walls,
 * wide open doorways (always >= 84px wide so walking between rooms feels effortless),
 * rich interior furniture, 3 hidden loot coordinates (never rendered on the floor),
 * and a clearly visible resident coordinate.
 */
export function buildHouseFloorplan(
  buildingKey: string,
  spots: HouseLootSpot[]
): HouseFloorplan {
  const h = hashKey(buildingKey);
  const W = HOUSE_WORLD_W;
  const H = HOUSE_WORLD_H;
  const T = 16; // exterior & interior wall thickness

  // Vertical divider at X = 420, horizontal divider at Y = 276
  const splitX = 420;
  const splitY = 276;

  const rooms: HouseRoomZone[] = [
    {
      id: 'living',
      nameTr: 'Oturma Odası',
      nameEn: 'Living Room',
      x: T,
      y: T,
      w: splitX - T,
      h: splitY - T,
      floorStyle: 'hardwood',
    },
    {
      id: 'kitchen',
      nameTr: 'Mutfak',
      nameEn: 'Kitchen',
      x: splitX + T,
      y: T,
      w: W - splitX - T * 2,
      h: splitY - T,
      floorStyle: 'tile',
    },
    {
      id: 'hallway',
      nameTr: 'Giriş Holü',
      nameEn: 'Entrance Hall',
      x: T,
      y: splitY + T,
      w: splitX - T,
      h: H - splitY - T * 2,
      floorStyle: 'parquet',
    },
    {
      id: 'bedroom',
      nameTr: 'Yatak Odası',
      nameEn: 'Bedroom',
      x: splitX + T,
      y: splitY + T,
      w: W - splitX - T * 2,
      h: H - splitY - T * 2,
      floorStyle: 'warm_oak',
    },
  ];

  // Outer perimeter walls + interior partitions with wide 88px doorways connecting all 4 rooms:
  // - Hallway <-> Living Room doorway: X [188..282] at Y = splitY
  // - Living Room <-> Kitchen doorway: Y [118..208] at X = splitX
  // - Hallway <-> Bedroom doorway: Y [346..436] at X = splitX
  // - Kitchen <-> Bedroom doorway: X [578..668] at Y = splitY
  const walls: HouseRect[] = [
    // Perimeter
    { x: 0, y: 0, w: W, h: T },
    { x: 0, y: H - T, w: W, h: T },
    { x: 0, y: 0, w: T, h: H },
    { x: W - T, y: 0, w: T, h: H },

    // Horizontal wall between Living (top-left) and Hallway (bottom-left), doorway X [188..282]
    { x: T, y: splitY, w: 188 - T, h: T },
    { x: 282, y: splitY, w: splitX + T - 282, h: T },

    // Horizontal wall between Kitchen (top-right) and Bedroom (bottom-right), doorway X [578..668]
    { x: splitX + T, y: splitY, w: 578 - (splitX + T), h: T },
    { x: 668, y: splitY, w: W - T - 668, h: T },

    // Vertical wall between Living & Kitchen, doorway Y [118..208]
    { x: splitX, y: T, w: T, h: 118 - T },
    { x: splitX, y: 208, w: T, h: splitY - 208 + T },

    // Vertical wall between Hallway & Bedroom, doorway Y [346..436]
    { x: splitX, y: splitY + T, w: T, h: 346 - (splitY + T) },
    { x: splitX, y: 436, w: T, h: H - T - 436 },
  ];

  const doorwayMarkers = [
    { x: 188, y: splitY, w: 94, h: T },
    { x: 578, y: splitY, w: 90, h: T },
    { x: splitX, y: 118, w: T, h: 90 },
    { x: splitX, y: 346, w: T, h: 90 },
  ];

  const furniture: HouseFurnitureItem[] = [
    // Rugs & doormat (walkable decorative floor accents)
    { id: 'rug_living', kind: 'rug_living', x: 108, y: 88, w: 204, h: 122, solid: false },
    { id: 'rug_bedroom', kind: 'rug_bedroom', x: 538, y: 344, w: 170, h: 118, solid: false },
    { id: 'doormat', kind: 'doormat', x: 76, y: 448, w: 72, h: 42, solid: false },

    // Living Room furniture (top-left)
    { id: 'sofa', kind: 'sofa', x: 42, y: 92, w: 54, h: 122, solid: true, labelTr: 'Koltuk' },
    { id: 'coffee_table', kind: 'coffee_table', x: 146, y: 124, w: 74, h: 46, solid: true, labelTr: 'Sehpa' },
    { id: 'bookshelf', kind: 'bookshelf', x: 38, y: 24, w: 128, h: 30, solid: true, labelTr: 'Kitaplık' },
    { id: 'tv_stand', kind: 'tv_stand', x: 254, y: 24, w: 112, h: 28, solid: true, labelTr: 'TV Ünitesi' },
    { id: 'lamp_living', kind: 'lamp', x: 368, y: 42, w: 24, h: 24, solid: true },
    { id: 'plant_living', kind: 'plant', x: 34, y: 228, w: 26, h: 26, solid: true },

    // Kitchen furniture (top-right)
    { id: 'counter_top', kind: 'counter', x: 458, y: 22, w: 236, h: 42, solid: true, labelTr: 'Mutfak Tezgahı' },
    { id: 'fridge', kind: 'fridge', x: 724, y: 22, w: 68, h: 54, solid: true, labelTr: 'Buzdolabı' },
    { id: 'dining_table', kind: 'dining_table', x: 548, y: 130, w: 118, h: 68, solid: true, labelTr: 'Yemek Masası' },
    { id: 'plant_kitchen', kind: 'plant', x: 760, y: 218, w: 28, h: 28, solid: true },

    // Entrance Hall furniture (bottom-left)
    { id: 'hall_shelf', kind: 'bookshelf', x: 34, y: 312, w: 94, h: 30, solid: true, labelTr: 'Vestiyer' },
    { id: 'hall_lamp', kind: 'lamp', x: 366, y: 464, w: 24, h: 24, solid: true },

    // Bedroom furniture (bottom-right)
    { id: 'bed', kind: 'bed', x: 658, y: 342, w: 132, h: 124, solid: true, labelTr: 'Yatak' },
    { id: 'nightstand', kind: 'nightstand', x: 746, y: 302, w: 42, h: 32, solid: true, labelTr: 'Komodin' },
    { id: 'wardrobe', kind: 'wardrobe', x: 454, y: 462, w: 136, h: 34, solid: true, labelTr: 'Gardırop' },
    { id: 'bed_lamp', kind: 'lamp', x: 462, y: 304, w: 24, h: 24, solid: true },
  ];

  const lights: HouseLampLight[] = [
    { x: 380, y: 54, radius: 195, color: 'rgba(255, 200, 118, 0.24)' },
    { x: 606, y: 150, radius: 205, color: 'rgba(220, 240, 255, 0.18)' },
    { x: 474, y: 316, radius: 195, color: 'rgba(255, 184, 128, 0.24)' },
    { x: 378, y: 474, radius: 170, color: 'rgba(255, 206, 132, 0.20)' },
  ];

  // Player enters from the front door at Entrance Hall (bottom-left)
  const playerSpawn = { x: 112, y: 418 };

  // Candidate visible resident spots (all guaranteed clear of solid furniture & walls!)
  const survivorCandidates: Array<{ x: number; y: number; roomId: HouseRoomKind; roomNameTr: string }> = [
    { x: 312, y: 156, roomId: 'living', roomNameTr: 'Oturma Odası' },
    { x: 562, y: 392, roomId: 'bedroom', roomNameTr: 'Yatak Odası' },
    { x: 710, y: 156, roomId: 'kitchen', roomNameTr: 'Mutfak' },
  ];
  const survivorPos = survivorCandidates[h % survivorCandidates.length];

  // Candidate hidden loot spots spread across different rooms (never overlapping furniture or resident!)
  const lootPoolByRoom: Record<HouseRoomKind, Array<{ x: number; y: number }>> = {
    living: [
      { x: 108, y: 78 },
      { x: 342, y: 84 },
      { x: 120, y: 234 },
    ],
    kitchen: [
      { x: 504, y: 92 },
      { x: 742, y: 110 },
      { x: 484, y: 232 },
    ],
    bedroom: [
      { x: 518, y: 432 },
      { x: 618, y: 396 },
      { x: 710, y: 320 },
    ],
    hallway: [
      { x: 78, y: 368 },
      { x: 314, y: 462 },
    ],
  };

  // Pick 3 well-separated hidden spots across Living, Kitchen, and Bedroom (avoiding resident's exact tile)
  const roomOrder: HouseRoomKind[] = ['living', 'kitchen', 'bedroom'];
  const hiddenSpotCoords: Record<string, HiddenSpotCoord> = {};

  spots.forEach((spot, idx) => {
    const roomId = roomOrder[(idx + (h % 3)) % roomOrder.length];
    const candidates = lootPoolByRoom[roomId];
    // Pick candidate farthest from survivorPos so hidden items never sit directly on top of the resident
    let chosen = candidates[(h + idx * 7) % candidates.length];
    if (Math.hypot(chosen.x - survivorPos.x, chosen.y - survivorPos.y) < 76) {
      let bestDist = -1;
      for (const c of candidates) {
        const d = Math.hypot(c.x - survivorPos.x, c.y - survivorPos.y);
        if (d > bestDist) {
          bestDist = d;
          chosen = c;
        }
      }
    }
    hiddenSpotCoords[spot.id] = {
      spotId: spot.id,
      roomId,
      x: chosen.x,
      y: chosen.y,
    };
  });

  return {
    width: W,
    height: H,
    rooms,
    walls,
    furniture,
    lights,
    playerSpawn,
    survivorPos,
    hiddenSpotCoords,
    doorwayMarkers,
  };
}

function resolveCircleAgainstRect(
  x: number,
  y: number,
  r: number,
  rect: HouseRect
): { x: number; y: number } {
  const closestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
  const dx = x - closestX;
  const dy = y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= r * r) {
    return { x, y };
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const overlap = r - dist;
    return {
      x: x + (dx / dist) * overlap,
      y: y + (dy / dist) * overlap,
    };
  }

  // Center inside rect: push out along nearest edge
  const leftPen = x - rect.x;
  const rightPen = rect.x + rect.w - x;
  const topPen = y - rect.y;
  const bottomPen = rect.y + rect.h - y;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
  if (minPen === leftPen) return { x: rect.x - r, y };
  if (minPen === rightPen) return { x: rect.x + rect.w + r, y };
  if (minPen === topPen) return { x, y: rect.y - r };
  return { x, y: rect.y + rect.h + r };
}

/**
 * Resolves smooth sliding movement for the walking character inside the multi-room house
 * against all interior walls and solid furniture items.
 */
export function resolveHouseMovement(
  x: number,
  y: number,
  floorplan: HouseFloorplan,
  radius = HOUSE_PLAYER_RADIUS
): { x: number; y: number } {
  let rx = Math.max(16 + radius, Math.min(floorplan.width - 16 - radius, x));
  let ry = Math.max(16 + radius, Math.min(floorplan.height - 16 - radius, y));

  // Two passes guarantee smooth corner sliding without snagging on doorways or exterior walls
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < floorplan.furniture.length; i++) {
      const f = floorplan.furniture[i];
      if (!f.solid) continue;
      const p = resolveCircleAgainstRect(rx, ry, radius, f);
      rx = p.x;
      ry = p.y;
    }
    for (let i = 0; i < floorplan.walls.length; i++) {
      const p = resolveCircleAgainstRect(rx, ry, radius, floorplan.walls[i]);
      rx = p.x;
      ry = p.y;
    }
    rx = Math.max(16 + radius, Math.min(floorplan.width - 16 - radius, rx));
    ry = Math.max(16 + radius, Math.min(floorplan.height - 16 - radius, ry));
  }

  return { x: rx, y: ry };
}

/**
 * Determines which room name the player is currently standing in.
 */
export function getCurrentHouseRoom(
  x: number,
  y: number,
  floorplan: HouseFloorplan
): HouseRoomZone {
  for (const room of floorplan.rooms) {
    if (x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h) {
      return room;
    }
  }
  return floorplan.rooms[2]; // Hallway fallback
}

/**
 * Computes live Signal Tracker ("Sinyal Takip Cihazı") telemetry for the nearest
 * undiscovered hidden loot object — without revealing its coordinates on screen!
 * Triggers automatic discovery (`autoDiscoverSpotId`) once player walks within `AUTO_DISCOVER_RADIUS`.
 */
export function computeSignalReading(
  playerX: number,
  playerY: number,
  spots: HouseLootSpot[],
  hiddenSpotCoords: Record<string, HiddenSpotCoord>
): SignalReading {
  let remainingCount = 0;
  let nearestSpotId: string | null = null;
  let minDist = Infinity;

  for (const spot of spots) {
    if (spot.searched) continue;
    remainingCount++;
    const coord = hiddenSpotCoords[spot.id];
    if (!coord) continue;
    const d = Math.hypot(playerX - coord.x, playerY - coord.y);
    if (d < minDist) {
      minDist = d;
      nearestSpotId = spot.id;
    }
  }

  if (remainingCount === 0 || nearestSpotId === null) {
    return {
      remainingCount: 0,
      nearestSpotId: null,
      distancePx: Infinity,
      signalPct: 0,
      bars: 0,
      tier: 'done',
      pulseHz: 0,
      autoDiscoverSpotId: null,
    };
  }

  const autoDiscoverSpotId = minDist <= AUTO_DISCOVER_RADIUS ? nearestSpotId : null;

  // Smooth curve: 0% at >= 520px, ramping sharply as player gets close to the hidden object
  const maxDetectRange = 520;
  const linear = Math.max(0, Math.min(1, 1 - (minDist - AUTO_DISCOVER_RADIUS) / (maxDetectRange - AUTO_DISCOVER_RADIUS)));
  const curved = Math.pow(linear, 1.35);
  const signalPct = autoDiscoverSpotId ? 100 : Math.max(6, Math.min(99, Math.round(curved * 100)));

  let bars = 1;
  let tier: SignalTier = 'weak';
  let pulseHz = 0.85;

  if (autoDiscoverSpotId) {
    bars = 5;
    tier = 'found';
    pulseHz = 5.5;
  } else if (signalPct >= 80) {
    bars = 5;
    tier = 'hot';
    pulseHz = 4.6;
  } else if (signalPct >= 60) {
    bars = 4;
    tier = 'strong';
    pulseHz = 3.1;
  } else if (signalPct >= 36) {
    bars = 3;
    tier = 'medium';
    pulseHz = 2.0;
  } else if (signalPct >= 18) {
    bars = 2;
    tier = 'weak';
    pulseHz = 1.25;
  }

  return {
    remainingCount,
    nearestSpotId,
    distancePx: Math.round(minDist),
    signalPct,
    bars,
    tier,
    pulseHz,
    autoDiscoverSpotId,
  };
}

export function isNearSurvivor(
  playerX: number,
  playerY: number,
  floorplan: HouseFloorplan
): boolean {
  return (
    Math.hypot(playerX - floorplan.survivorPos.x, playerY - floorplan.survivorPos.y) <=
    SURVIVOR_KISS_RADIUS
  );
}

/**
 * Computes a smooth multi-room waypoint list through open doorways so clicking
 * another room or clicking "Yanına Git & Öp" never snags on interior walls.
 */
export function computeHouseWaypoints(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  floorplan: HouseFloorplan
): Array<{ x: number; y: number }> {
  const startRoom = getCurrentHouseRoom(fromX, fromY, floorplan).id;
  const endRoom = getCurrentHouseRoom(toX, toY, floorplan).id;

  // East kitchen corridor clearing the dining table (x: 548..666, y: 130..198)
  const KITCHEN_EAST_CLEAR = { x: 706, y: 224 };
  const needsKitchenEastStart = startRoom === 'kitchen' && fromX > 664 && fromY < 218;
  const needsKitchenEastEnd = endRoom === 'kitchen' && toX > 664 && toY < 218;

  if (startRoom === endRoom) {
    if (startRoom === 'kitchen' && (needsKitchenEastStart !== needsKitchenEastEnd)) {
      return [KITCHEN_EAST_CLEAR, { x: toX, y: toY }];
    }
    return [{ x: toX, y: toY }];
  }

  // Open corridor hub & doorway centers guaranteed clear of all walls & furniture
  const DOOR_HALL_LIVING = { x: 235, y: 284 };
  const DOOR_LIVING_KITCHEN = { x: 428, y: 163 };
  const DOOR_HALL_BED = { x: 428, y: 391 };
  const DOOR_BED_KITCHEN = { x: 623, y: 284 };

  const ROOM_HUB: Record<HouseRoomKind, { x: number; y: number }> = {
    hallway: { x: 235, y: 388 },
    living: { x: 264, y: 186 },
    kitchen: { x: 623, y: 224 },
    bedroom: { x: 560, y: 388 },
  };

  // Explicit 1-hop and 2-hop clean doorway paths across the 4-room loop
  const routes: Record<string, Array<{ x: number; y: number }>> = {
    'hallway->living': [ROOM_HUB.hallway, DOOR_HALL_LIVING, ROOM_HUB.living],
    'living->hallway': [ROOM_HUB.living, DOOR_HALL_LIVING, ROOM_HUB.hallway],
    'hallway->bedroom': [ROOM_HUB.hallway, DOOR_HALL_BED, ROOM_HUB.bedroom],
    'bedroom->hallway': [ROOM_HUB.bedroom, DOOR_HALL_BED, ROOM_HUB.hallway],
    'living->kitchen': [ROOM_HUB.living, DOOR_LIVING_KITCHEN, ROOM_HUB.kitchen],
    'kitchen->living': [ROOM_HUB.kitchen, DOOR_LIVING_KITCHEN, ROOM_HUB.living],
    'bedroom->kitchen': [ROOM_HUB.bedroom, DOOR_BED_KITCHEN, ROOM_HUB.kitchen],
    'kitchen->bedroom': [ROOM_HUB.kitchen, DOOR_BED_KITCHEN, ROOM_HUB.bedroom],
    // Diagonal room pairs route smoothly through 2 open doorways
    'hallway->kitchen': [
      ROOM_HUB.hallway,
      DOOR_HALL_BED,
      ROOM_HUB.bedroom,
      DOOR_BED_KITCHEN,
      ROOM_HUB.kitchen,
    ],
    'kitchen->hallway': [
      ROOM_HUB.kitchen,
      DOOR_BED_KITCHEN,
      ROOM_HUB.bedroom,
      DOOR_HALL_BED,
      ROOM_HUB.hallway,
    ],
    'living->bedroom': [
      ROOM_HUB.living,
      DOOR_HALL_LIVING,
      ROOM_HUB.hallway,
      DOOR_HALL_BED,
      ROOM_HUB.bedroom,
    ],
    'bedroom->living': [
      ROOM_HUB.bedroom,
      DOOR_HALL_BED,
      ROOM_HUB.hallway,
      DOOR_HALL_LIVING,
      ROOM_HUB.living,
    ],
  };

  const mid = routes[`${startRoom}->${endRoom}`] ?? [];
  const waypoints: Array<{ x: number; y: number }> = [];
  if (needsKitchenEastStart) waypoints.push(KITCHEN_EAST_CLEAR);
  waypoints.push(...mid);
  if (needsKitchenEastEnd) waypoints.push(KITCHEN_EAST_CLEAR);
  waypoints.push({ x: toX, y: toY });
  return waypoints;
}
