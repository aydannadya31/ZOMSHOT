import { getVehicleModelSpec } from './arsenal';
import { CHUNK_SIZE, ROAD_WIDTH, seededRandom } from './cityGen';
import { getGameMapSpec, type GameMapId, type MapBiomePalette } from './maps';
import type { ProcessedSprite } from './sprites';
import type {
  ChronoWatchPickup,
  CityChunk,
  CityProp,
  CoinPickup,
  DrivableVehicle,
  ExplosiveBarrel,
  MaterialPickup,
  PlayerBarricade,
  RectObstacle,
  SurpriseChest,
  UpgradeKey,
} from './types';

/**
 * Deeper 3/4 oblique foreshortening ratio along the world Y axis (~44° camera pitch)
 * for dramatic, unmistakable 3D spatial depth while keeping combat readability sharp.
 */
export const WORLD_PERSPECTIVE_Y = 0.72;

/** Unified directional sun/moon ground shadow projection ratios (casts toward bottom-right). */
export const WORLD_SHADOW_DX = 0.62;
export const WORLD_SHADOW_DY = 0.32;

export function getBuildingExtrusionHeight(o: RectObstacle): number {
  if (o.architecture === 'container') return 42;
  if (o.architecture === 'smelter_vat') return 58;
  if (o.architecture === 'ice_bunker' || o.architecture === 'desert_ruin') return 54 + o.floors * 22;
  if (o.architecture === 'lava_tower') return 88 + o.floors * 36;
  if (o.architecture === 'jungle_banyan') return 78 + o.floors * 24;
  if (o.architecture === 'jungle_temple') return 66 + o.floors * 28;
  if (o.architecture === 'swamp_shack') return 58 + o.floors * 22;
  if (o.architecture === 'cypress_mound') return 74 + o.floors * 24;
  if (o.architecture === 'temple_obelisk') return 112 + o.floors * 32;
  if (o.architecture === 'pharaoh_sanctum') return 72 + o.floors * 28;
  if (o.architecture === 'cavern_stalagmite') return 76 + o.floors * 30;
  if (o.architecture === 'crystal_spire') return 94 + o.floors * 32;
  if (o.architecture === 'meteor_monolith') return 88 + o.floors * 30;
  if (o.architecture === 'alien_hive') return 66 + o.floors * 26;
  return 62 + o.floors * 34;
}

export function getBuildingSideSkew(extH: number): number {
  return Math.round(extH * 0.28);
}

export interface BuildingPerspective3D {
  extH: number;
  /** Signed roof X offset relative to footprint bx: <0 reveals East wall, >0 reveals West wall. */
  perspX: number;
  /** Subtle vertical perspective pitch shift relative to footprint by - extH. */
  perspY: number;
  /** Visible vertical front-facade height from ground base to roofline. */
  visExtH: number;
  /** Elevated roof top-left X in projected 2.5D space. */
  rx: number;
  /** Elevated roof top-left Y in projected 2.5D space. */
  ry: number;
  showRightWall: boolean;
  showLeftWall: boolean;
}

/**
 * Computes true real-time 2.5D perspective parallax for a 3D structure relative to the live camera.
 * As the player walks or drives past a building, its elevated roof shifts smoothly outward from the
 * camera focal center, naturally revealing its sunlit West wall or shaded East wall in real-time 3D.
 */
export function computeBuildingPerspective3D(
  o: RectObstacle,
  camX?: number,
  camY?: number
): BuildingPerspective3D {
  const S = WORLD_PERSPECTIVE_Y;
  const bx = o.x;
  const by = o.y * S;
  const bw = o.w;
  const bh = o.h * S;
  const extH = getBuildingExtrusionHeight(o);

  if (camX === undefined || camY === undefined) {
    const skewX = getBuildingSideSkew(extH);
    const perspX = -skewX;
    return {
      extH,
      perspX,
      perspY: 0,
      visExtH: extH,
      rx: bx + perspX,
      ry: by - extH,
      showRightWall: true,
      showLeftWall: false,
    };
  }

  const dx = bx + bw * 0.5 - camX;
  const dy = by + bh * 0.5 - camY * S;
  const maxSkewX = Math.max(20, extH * 0.48);
  const rawPerspX = (dx / 520) * extH * 0.48;
  const perspX = Math.max(-maxSkewX, Math.min(maxSkewX, rawPerspX));

  const rawPerspY = (dy / 560) * extH * 0.16;
  const perspY = Math.max(-extH * 0.22, Math.min(extH * 0.14, rawPerspY));
  const rx = bx + perspX;
  const ry = by - extH + perspY;
  const visExtH = Math.max(18, extH - perspY);

  return {
    extH,
    perspX,
    perspY,
    visExtH,
    rx,
    ry,
    showRightWall: perspX < -1.5,
    showLeftWall: perspX > 1.5,
  };
}

/**
 * Renders the post-apocalyptic city in a 2.5D oblique 3/4 perspective with tall multi-story
 * extruded buildings, slanted side depth walls, directional cast shadows, emerald Safe-House
 * rest buildings, 3D cars, deployable barricades, scrap material piles, and explosive barrels.
 */
export class CityRenderer {
  private asphaltPattern: CanvasPattern | null = null;
  private sidewalkPattern: CanvasPattern | null = null;
  private courtyardPattern: CanvasPattern | null = null;
  private brickOverlayPattern: CanvasPattern | null = null;
  private concreteOverlayPattern: CanvasPattern | null = null;
  private roofTarOverlayPattern: CanvasPattern | null = null;
  private groundCache = new Map<string, HTMLCanvasElement>();
  private buildingCache = new Map<
    string,
    { canvas: HTMLCanvasElement; padLeft: number; padTop: number }
  >();
  private mapId: GameMapId = 'standard';
  private palette: MapBiomePalette = getGameMapSpec('standard').palette;
  private isMobilePerfMode = false;
  private lowEffectsMode = false;
  private groundBakesThisFrame = 0;
  private buildingBakesThisFrame = 0;

  constructor() {
    this.initPatterns();
  }

  public setMobilePerfMode(enabled: boolean): void {
    if (this.isMobilePerfMode === enabled) return;
    this.isMobilePerfMode = enabled;
    this.clearCache();
  }

  public setLowEffectsMode(enabled: boolean): void {
    if (this.lowEffectsMode === enabled) return;
    this.lowEffectsMode = enabled;
    this.clearCache();
  }

  public beginFrame(): void {
    this.groundBakesThisFrame = 0;
    this.buildingBakesThisFrame = 0;
  }

  private releaseCanvas(canvas: HTMLCanvasElement | undefined): void {
    if (!canvas) return;
    canvas.width = 0;
    canvas.height = 0;
  }

  public setMapId(mapId: GameMapId): void {
    if (this.mapId === mapId) return;
    this.mapId = mapId;
    this.palette = getGameMapSpec(mapId).palette;
    this.initPatterns();
    this.clearCache();
  }

  public getMapId(): GameMapId {
    return this.mapId;
  }

  public clearCache(): void {
    for (const canvas of this.groundCache.values()) {
      this.releaseCanvas(canvas);
    }
    this.groundCache.clear();
    for (const entry of this.buildingCache.values()) {
      this.releaseCanvas(entry.canvas);
    }
    this.buildingCache.clear();
  }

  private initPatterns(): void {
    const temp = document.createElement('canvas');
    const tctx = temp.getContext('2d');
    if (!tctx) return;

    // 1. High-Detail Weathered Damp Asphalt Pattern (256x256 aggregate grain + oil sheen + tar fissures)
    const pal = this.palette;
    const asphalt = document.createElement('canvas');
    asphalt.width = 256;
    asphalt.height = 256;
    const actx = asphalt.getContext('2d')!;
    actx.fillStyle = pal.asphaltBase;
    actx.fillRect(0, 0, 256, 256);

    // Subtle damp mineral/oil patches across road surface (calmer contrast on standard city asphalt)
    const isStandardCity = this.mapId === 'standard';
    const randPatch = seededRandom(109);
    const patchCount = isStandardCity ? 8 : 14;
    for (let i = 0; i < patchCount; i++) {
      const px = randPatch() * 256;
      const py = randPatch() * 256;
      const r = 18 + randPatch() * 36;
      const grad = actx.createRadialGradient(px, py, 2, px, py, r);
      const isDark = i % 3 !== 0;
      grad.addColorStop(
        0,
        isStandardCity
          ? isDark
            ? 'rgba(10, 13, 17, 0.22)'
            : 'rgba(42, 50, 60, 0.10)'
          : isDark
            ? 'rgba(12, 15, 19, 0.34)'
            : 'rgba(54, 60, 68, 0.14)'
      );
      grad.addColorStop(1, 'rgba(12, 15, 19, 0)');
      actx.fillStyle = grad;
      actx.beginPath();
      actx.arc(px, py, r, 0, Math.PI * 2);
      actx.fill();
    }

    // Fine aggregate gravel & mineral flecks (restrained on standard city so actors pop)
    const randA = seededRandom(101);
    const grainStep = isStandardCity ? 3 : 2;
    for (let y = 0; y < 256; y += grainStep) {
      for (let x = 0; x < 256; x += grainStep) {
        const n = randA();
        if (n < (isStandardCity ? 0.10 : 0.17)) {
          actx.fillStyle = pal.asphaltDark;
          actx.fillRect(x, y, 2, 2);
        } else if (n > (isStandardCity ? 0.92 : 0.87)) {
          actx.fillStyle = pal.asphaltLight;
          actx.fillRect(x, y, 2, 2);
        } else if (!isStandardCity && n > 0.83 && n <= 0.855) {
          actx.fillStyle = pal.sidewalkDark;
          actx.fillRect(x, y, 2, 2);
        } else if (!isStandardCity && n > 0.81 && n <= 0.822) {
          actx.fillStyle = pal.asphaltLight;
          actx.fillRect(x, y, 1.5, 1.5);
        }
      }
    }

    // Organic tar-sealed pavement cracks with subtle dry-edge catchlight
    const drawCrack = (pts: Array<[number, number]>) => {
      actx.strokeStyle = isStandardCity ? 'rgba(92, 98, 106, 0.09)' : 'rgba(92, 98, 106, 0.16)';
      actx.lineWidth = isStandardCity ? 1.6 : 2.2;
      actx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? actx.moveTo(x + 1, y + 1) : actx.lineTo(x + 1, y + 1)));
      actx.stroke();

      actx.strokeStyle = isStandardCity ? 'rgba(13, 16, 20, 0.72)' : '#0f1114';
      actx.lineWidth = 1.2;
      actx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? actx.moveTo(x, y) : actx.lineTo(x, y)));
      actx.stroke();
    };
    drawCrack([
      [18, 22],
      [34, 31],
      [48, 27],
      [63, 41],
      [75, 39],
    ]);
    drawCrack([
      [136, 94],
      [152, 110],
      [172, 118],
      [186, 134],
    ]);
    drawCrack([
      [204, 24],
      [216, 46],
      [212, 68],
      [228, 82],
    ]);
    drawCrack([
      [42, 186],
      [64, 198],
      [84, 194],
      [102, 214],
    ]);
    this.asphaltPattern = tctx.createPattern(asphalt, 'repeat');

    // 2. Weathered Concrete Sidewalk Slabs (96x96 with joints, hairline fractures & biome flecks)
    const sidewalk = document.createElement('canvas');
    sidewalk.width = 96;
    sidewalk.height = 96;
    const sctx = sidewalk.getContext('2d')!;
    sctx.fillStyle = pal.sidewalkBase;
    sctx.fillRect(0, 0, 96, 96);

    const randS = seededRandom(202);
    for (let y = 0; y < 96; y += 2) {
      for (let x = 0; x < 96; x += 2) {
        const n = randS();
        if (n < 0.16) {
          sctx.fillStyle = pal.sidewalkDark;
          sctx.fillRect(x, y, 2, 2);
        } else if (n > 0.87) {
          sctx.fillStyle = pal.asphaltLight;
          sctx.fillRect(x, y, 2, 2);
        } else if (n > 0.84 && n <= 0.86) {
          sctx.fillStyle = pal.courtyardBase;
          sctx.fillRect(x, y, 2, 2);
        }
      }
    }
    // Expansion joints with subtle bevel highlight
    for (let sy = 0; sy < 96; sy += 32) {
      for (let sx = 0; sx < 96; sx += 32) {
        sctx.strokeStyle = 'rgba(20, 19, 17, 0.72)';
        sctx.lineWidth = 1.2;
        sctx.strokeRect(sx + 0.5, sy + 0.5, 31, 31);
        sctx.strokeStyle = 'rgba(130, 125, 114, 0.11)';
        sctx.lineWidth = 1;
        sctx.beginPath();
        sctx.moveTo(sx + 2, sy + 1.5);
        sctx.lineTo(sx + 30, sy + 1.5);
        sctx.stroke();
      }
    }
    // Hairline concrete crack & crevice tint
    sctx.strokeStyle = 'rgba(18, 17, 15, 0.58)';
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.moveTo(10, 32);
    sctx.lineTo(18, 44);
    sctx.lineTo(25, 49);
    sctx.stroke();
    sctx.fillStyle = pal.hazardGlow;
    sctx.fillRect(31, 6, 2, 10);
    sctx.fillRect(63, 42, 2, 12);
    this.sidewalkPattern = tctx.createPattern(sidewalk, 'repeat');

    // 3. Overgrown Earth / Arena Courtyard Pattern (96x96)
    const yard = document.createElement('canvas');
    yard.width = 96;
    yard.height = 96;
    const yctx = yard.getContext('2d')!;
    yctx.fillStyle = pal.courtyardBase;
    yctx.fillRect(0, 0, 96, 96);
    const randY = seededRandom(303);
    for (let y = 0; y < 96; y += 2) {
      for (let x = 0; x < 96; x += 2) {
        const n = randY();
        if (n < 0.24) {
          yctx.fillStyle = pal.sidewalkDark;
          yctx.fillRect(x, y, 2, 2);
        } else if (n > 0.84) {
          yctx.fillStyle = pal.sidewalkBase;
          yctx.fillRect(x, y, 2, 2);
        } else if (n > 0.8 && n <= 0.82) {
          yctx.fillStyle = pal.asphaltLight;
          yctx.fillRect(x, y, 2, 2);
        }
      }
    }
    this.courtyardPattern = tctx.createPattern(yard, 'repeat');

    // 4. Translucent Brick Masonry Overlay Pattern (48x32) for weathered urban facades
    const brick = document.createElement('canvas');
    brick.width = 48;
    brick.height = 32;
    const bctx = brick.getContext('2d')!;
    const randB = seededRandom(404);
    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      const offset = (row % 2) * 12;
      for (let col = -1; col < 3; col++) {
        const x = col * 24 + offset;
        const tone = randB();
        if (tone < 0.35) {
          bctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
          bctx.fillRect(x + 1, y + 1, 22, 6);
        } else if (tone > 0.72) {
          bctx.fillStyle = 'rgba(255, 240, 220, 0.06)';
          bctx.fillRect(x + 1, y + 1, 22, 6);
        }
        bctx.strokeStyle = 'rgba(8, 10, 12, 0.26)';
        bctx.lineWidth = 1;
        bctx.strokeRect(x + 0.5, y + 0.5, 23, 7);
      }
    }
    this.brickOverlayPattern = tctx.createPattern(brick, 'repeat');

    // 5. Translucent Cast-Concrete Panel Overlay (64x64) with formwork seams & tie holes
    const conc = document.createElement('canvas');
    conc.width = 64;
    conc.height = 64;
    const cctx = conc.getContext('2d')!;
    const randC = seededRandom(505);
    for (let i = 0; i < 90; i++) {
      cctx.fillStyle = randC() > 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.04)';
      cctx.fillRect(randC() * 64, randC() * 64, 2, 2);
    }
    cctx.strokeStyle = 'rgba(10, 12, 14, 0.22)';
    cctx.lineWidth = 1;
    cctx.beginPath();
    cctx.moveTo(0, 31.5);
    cctx.lineTo(64, 31.5);
    cctx.moveTo(31.5, 0);
    cctx.lineTo(31.5, 64);
    cctx.stroke();
    cctx.fillStyle = 'rgba(8, 10, 12, 0.3)';
    cctx.fillRect(8, 14, 2, 2);
    cctx.fillRect(24, 14, 2, 2);
    cctx.fillRect(40, 46, 2, 2);
    cctx.fillRect(56, 46, 2, 2);
    this.concreteOverlayPattern = tctx.createPattern(conc, 'repeat');

    // 6. Gravelled Tar-Felt Roof Overlay (64x64)
    const roof = document.createElement('canvas');
    roof.width = 64;
    roof.height = 64;
    const rctx = roof.getContext('2d')!;
    const randR = seededRandom(606);
    for (let y = 0; y < 64; y += 2) {
      for (let x = 0; x < 64; x += 2) {
        const n = randR();
        if (n < 0.16) {
          rctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
          rctx.fillRect(x, y, 2, 2);
        } else if (n > 0.88) {
          rctx.fillStyle = 'rgba(210, 220, 230, 0.06)';
          rctx.fillRect(x, y, 2, 2);
        }
      }
    }
    // Bitumen rolled-felt seams
    rctx.strokeStyle = 'rgba(8, 10, 12, 0.28)';
    rctx.lineWidth = 1.2;
    rctx.beginPath();
    rctx.moveTo(0, 21);
    rctx.lineTo(64, 21);
    rctx.moveTo(0, 43);
    rctx.lineTo(64, 43);
    rctx.stroke();
    this.roofTarOverlayPattern = tctx.createPattern(roof, 'repeat');
  }

  private getOrBakeGround(chunk: CityChunk): HTMLCanvasElement | null {
    const cacheKey = `${this.mapId}:${chunk.key}`;
    const existing = this.groundCache.get(cacheKey);
    if (existing) {
      // Refresh LRU order so active viewport chunks are never evicted prematurely
      this.groundCache.delete(cacheKey);
      this.groundCache.set(cacheKey, existing);
      return existing;
    }

    // Per-frame bake budget prevents multi-chunk crossing hitches/freezes on Android WebView
    const maxBakesPerFrame = this.isMobilePerfMode ? 1 : 2;
    if (this.groundBakesThisFrame >= maxBakesPerFrame) {
      return null;
    }
    this.groundBakesThisFrame++;

    const maxGroundCache = this.isMobilePerfMode ? 16 : 36;
    while (this.groundCache.size >= maxGroundCache) {
      const oldestKey = this.groundCache.keys().next().value;
      if (oldestKey === undefined) break;
      this.releaseCanvas(this.groundCache.get(oldestKey));
      this.groundCache.delete(oldestKey);
    }

    const ox = chunk.cx * CHUNK_SIZE;
    const oy = chunk.cy * CHUNK_SIZE;
    const blockSize = (CHUNK_SIZE - ROAD_WIDTH) / 2;

    const bakeScale = this.isMobilePerfMode ? 0.75 : 1;
    const ground = document.createElement('canvas');
    ground.width = Math.round(CHUNK_SIZE * bakeScale);
    ground.height = Math.round(CHUNK_SIZE * bakeScale);
    const gctx = ground.getContext('2d')!;
    if (bakeScale !== 1) {
      gctx.scale(bakeScale, bakeScale);
    }
    const rand = seededRandom((chunk.cx * 73856093) ^ (chunk.cy * 19349663) ^ 911);

    const corners = [
      { x: 0, y: 0 },
      { x: blockSize + ROAD_WIDTH, y: 0 },
      { x: 0, y: blockSize + ROAD_WIDTH },
      { x: blockSize + ROAD_WIDTH, y: blockSize + ROAD_WIDTH },
    ];
    const mid = blockSize + ROAD_WIDTH * 0.5;

    if (this.mapId === 'industrial_foundry') {
      // INDUSTRIAL FOUNDRY: Riveted dark steel deck, yellow/black hazard lanes, glowing slag grates
      gctx.fillStyle = '#1b1411';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Corner concrete/iron foundry pads with heavy bolted plate seams
      for (const c of corners) {
        gctx.fillStyle = '#362720';
        gctx.fillRect(c.x, c.y, blockSize, blockSize);
        gctx.fillStyle = '#261c17';
        gctx.fillRect(c.x + 5, c.y + 5, blockSize - 10, blockSize - 10);
        gctx.strokeStyle = 'rgba(255, 138, 60, 0.14)';
        gctx.lineWidth = 1.5;
        for (let gx = c.x + 32; gx < c.x + blockSize; gx += 32) {
          gctx.beginPath();
          gctx.moveTo(gx, c.y + 6);
          gctx.lineTo(gx, c.y + blockSize - 6);
          gctx.stroke();
        }
        for (let gy = c.y + 32; gy < c.y + blockSize; gy += 32) {
          gctx.beginPath();
          gctx.moveTo(c.x + 6, gy);
          gctx.lineTo(c.x + blockSize - 6, gy);
          gctx.stroke();
        }
        // Corner molten slag vent grates glowing orange
        gctx.fillStyle = '#140c08';
        gctx.fillRect(c.x + 14, c.y + 14, 24, 10);
        gctx.fillStyle = 'rgba(255, 118, 38, 0.72)';
        for (let s = 2; s < 22; s += 4) {
          gctx.fillRect(c.x + 14 + s, c.y + 16, 2, 6);
        }
      }

      // Riveted iron conveyor corridors (avenues)
      gctx.fillStyle = '#1d1815';
      gctx.fillRect(0, blockSize, CHUNK_SIZE, ROAD_WIDTH);
      gctx.fillRect(blockSize, 0, ROAD_WIDTH, CHUNK_SIZE);
      gctx.strokeStyle = 'rgba(84, 68, 58, 0.45)';
      gctx.lineWidth = 1;
      for (let x = 0; x < CHUNK_SIZE; x += 32) {
        gctx.beginPath();
        gctx.moveTo(x, blockSize);
        gctx.lineTo(x, blockSize + ROAD_WIDTH);
        gctx.stroke();
      }
      for (let y = 0; y < CHUNK_SIZE; y += 32) {
        gctx.beginPath();
        gctx.moveTo(blockSize, y);
        gctx.lineTo(blockSize + ROAD_WIDTH, y);
        gctx.stroke();
      }

      // Bold yellow/black diagonal hazard stripes along road shoulders
      const drawHazardStrip = (x: number, y: number, w: number, h: number) => {
        gctx.save();
        gctx.beginPath();
        gctx.rect(x, y, w, h);
        gctx.clip();
        gctx.fillStyle = '#c98e22';
        gctx.fillRect(x, y, w, h);
        gctx.fillStyle = '#161210';
        const span = w + h;
        for (let d = -span; d < span; d += 18) {
          gctx.beginPath();
          gctx.moveTo(x + d, y);
          gctx.lineTo(x + d + 9, y);
          gctx.lineTo(x + d - h + 9, y + h);
          gctx.lineTo(x + d - h, y + h);
          gctx.closePath();
          gctx.fill();
        }
        gctx.restore();
      };
      drawHazardStrip(0, blockSize, blockSize, 9);
      drawHazardStrip(blockSize + ROAD_WIDTH, blockSize, blockSize, 9);
      drawHazardStrip(0, blockSize + ROAD_WIDTH - 9, blockSize, 9);
      drawHazardStrip(blockSize + ROAD_WIDTH, blockSize + ROAD_WIDTH - 9, blockSize, 9);
      drawHazardStrip(blockSize, 0, 9, blockSize);
      drawHazardStrip(blockSize, blockSize + ROAD_WIDTH, 9, blockSize);
      drawHazardStrip(blockSize + ROAD_WIDTH - 9, 0, 9, blockSize);
      drawHazardStrip(blockSize + ROAD_WIDTH - 9, blockSize + ROAD_WIDTH, 9, blockSize);

      // Central glowing molten conveyor trench bars
      gctx.fillStyle = 'rgba(255, 110, 32, 0.34)';
      gctx.fillRect(0, mid - 5, CHUNK_SIZE, 10);
      gctx.fillRect(mid - 5, 0, 10, CHUNK_SIZE);
      gctx.fillStyle = '#241d19';
      for (let t = 4; t < CHUNK_SIZE; t += 14) {
        gctx.fillRect(t, mid - 6, 8, 12);
        gctx.fillRect(mid - 6, t, 12, 8);
      }
    } else if (this.mapId === 'toxic_harbor') {
      // TOXIC HARBOR: Weathered concrete shipping quay, wooden pier decking & painted container bay lines
      gctx.fillStyle = '#13211e';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Corner shipping terminal bays with painted yellow container outlines
      for (let i = 0; i < corners.length; i++) {
        const c = corners[i];
        gctx.fillStyle = '#1f322d';
        gctx.fillRect(c.x, c.y, blockSize, blockSize);
        gctx.fillStyle = this.sidewalkPattern || '#192a25';
        gctx.fillRect(c.x + 4, c.y + 4, blockSize - 8, blockSize - 8);
        // Painted cargo bay border & corner L-brackets
        gctx.strokeStyle = 'rgba(130, 232, 146, 0.38)';
        gctx.lineWidth = 2;
        gctx.setLineDash([12, 8]);
        gctx.strokeRect(c.x + 16, c.y + 16, blockSize - 32, blockSize - 32);
        gctx.setLineDash([]);
        gctx.font = '700 11px "Barlow Condensed", sans-serif';
        gctx.fillStyle = 'rgba(136, 238, 152, 0.44)';
        gctx.textAlign = 'left';
        gctx.fillText(`RİHTIM-0${i + 1}`, c.x + 22, c.y + 30);
      }

      // Main dock haul-road with weathered wooden pier plank strips along both edges
      gctx.fillStyle = '#131d1b';
      gctx.fillRect(0, blockSize, CHUNK_SIZE, ROAD_WIDTH);
      gctx.fillRect(blockSize, 0, ROAD_WIDTH, CHUNK_SIZE);

      // Wooden pier plank borders
      const drawPierEdge = (x: number, y: number, w: number, h: number, horiz: boolean) => {
        gctx.fillStyle = '#332b20';
        gctx.fillRect(x, y, w, h);
        gctx.strokeStyle = '#1a150f';
        gctx.lineWidth = 1.2;
        if (horiz) {
          for (let px = x; px < x + w; px += 12) {
            gctx.beginPath();
            gctx.moveTo(px, y);
            gctx.lineTo(px, y + h);
            gctx.stroke();
          }
        } else {
          for (let py = y; py < y + h; py += 12) {
            gctx.beginPath();
            gctx.moveTo(x, py);
            gctx.lineTo(x + w, py);
            gctx.stroke();
          }
        }
      };
      drawPierEdge(0, blockSize, CHUNK_SIZE, 16, true);
      drawPierEdge(0, blockSize + ROAD_WIDTH - 16, CHUNK_SIZE, 16, true);
      drawPierEdge(blockSize, 0, 16, CHUNK_SIZE, false);
      drawPierEdge(blockSize + ROAD_WIDTH - 16, 0, 16, CHUNK_SIZE, false);

      // Quarantine bio-hazard dashed centerlines
      gctx.fillStyle = 'rgba(116, 240, 134, 0.42)';
      for (let x = 14; x < CHUNK_SIZE - 14; x += 42) {
        gctx.fillRect(x, mid - 2, 20, 4);
      }
      for (let y = 14; y < CHUNK_SIZE - 14; y += 42) {
        gctx.fillRect(mid - 2, y, 4, 20);
      }
    } else if (this.mapId === 'frozen_outpost') {
      // FROZEN OUTPOST: Bright wind-swept snowfields + glossy fractured blue ice runways + red polar markers
      gctx.fillStyle = '#9db5cc';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Soft snowdrifts & wind ripples across corners
      for (const c of corners) {
        gctx.fillStyle = '#b4c9dc';
        gctx.fillRect(c.x, c.y, blockSize, blockSize);
        gctx.fillStyle = '#cce0f0';
        gctx.beginPath();
        gctx.ellipse(c.x + blockSize * 0.42, c.y + blockSize * 0.42, blockSize * 0.44, blockSize * 0.34, 0.3, 0, Math.PI * 2);
        gctx.fill();
        // Snow wind streaks
        gctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        gctx.lineWidth = 2;
        for (let s = 0; s < 5; s++) {
          const sx = c.x + 18 + rand() * (blockSize - 60);
          const sy = c.y + 18 + s * 38;
          gctx.beginPath();
          gctx.moveTo(sx, sy);
          gctx.quadraticCurveTo(sx + 26, sy - 6, sx + 52, sy + 2);
          gctx.stroke();
        }
      }

      // Glossy frozen glacier-ice convoy avenues
      gctx.fillStyle = '#3c556e';
      gctx.fillRect(0, blockSize, CHUNK_SIZE, ROAD_WIDTH);
      gctx.fillRect(blockSize, 0, ROAD_WIDTH, CHUNK_SIZE);

      // Ice sheen highlights
      gctx.fillStyle = 'rgba(186, 232, 255, 0.14)';
      gctx.fillRect(0, blockSize + 18, CHUNK_SIZE, 36);
      gctx.fillRect(blockSize + 18, 0, 36, CHUNK_SIZE);

      // Jagged white frost fracture cracks across the ice road
      gctx.strokeStyle = 'rgba(218, 244, 255, 0.42)';
      gctx.lineWidth = 1.4;
      for (let f = 0; f < 8; f++) {
        const fx = blockSize + 20 + rand() * (ROAD_WIDTH - 40);
        const fy = 24 + rand() * (CHUNK_SIZE - 48);
        gctx.beginPath();
        gctx.moveTo(fx, fy);
        gctx.lineTo(fx + (rand() - 0.5) * 44, fy + (rand() - 0.5) * 44);
        gctx.lineTo(fx + (rand() - 0.5) * 60, fy + (rand() - 0.5) * 60);
        gctx.stroke();
      }

      // Snowbank edges softening the road border
      gctx.fillStyle = 'rgba(220, 236, 248, 0.72)';
      gctx.fillRect(0, blockSize - 4, CHUNK_SIZE, 8);
      gctx.fillRect(0, blockSize + ROAD_WIDTH - 4, CHUNK_SIZE, 8);
      gctx.fillRect(blockSize - 4, 0, 8, CHUNK_SIZE);
      gctx.fillRect(blockSize + ROAD_WIDTH - 4, 0, 8, CHUNK_SIZE);

      // Red-white polar expedition runway markers (distinct from city stripes)
      for (let x = 28; x < CHUNK_SIZE - 28; x += 64) {
        gctx.fillStyle = '#e04f4f';
        gctx.fillRect(x, mid - 3, 14, 6);
        gctx.fillStyle = '#eef8ff';
        gctx.fillRect(x + 14, mid - 3, 14, 6);
      }
      for (let y = 28; y < CHUNK_SIZE - 28; y += 64) {
        gctx.fillStyle = '#e04f4f';
        gctx.fillRect(mid - 3, y, 6, 14);
        gctx.fillStyle = '#eef8ff';
        gctx.fillRect(mid - 3, y + 14, 6, 14);
      }
    } else if (this.mapId === 'crimson_desert') {
      // CRIMSON DESERT: Sun-baked terracotta sand dunes, dry clay cracks & dusty convoy tire tracks
      gctx.fillStyle = '#784a2f';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Sweeping curved wind-blown sand dunes across entire chunk
      for (let r = 0; r < 14; r++) {
        const y0 = r * 48;
        gctx.fillStyle = r % 2 === 0 ? 'rgba(166, 102, 58, 0.28)' : 'rgba(66, 36, 20, 0.24)';
        gctx.beginPath();
        gctx.moveTo(0, y0);
        gctx.bezierCurveTo(CHUNK_SIZE * 0.33, y0 - 18, CHUNK_SIZE * 0.66, y0 + 20, CHUNK_SIZE, y0 - 6);
        gctx.lineTo(CHUNK_SIZE, y0 + 26);
        gctx.bezierCurveTo(CHUNK_SIZE * 0.66, y0 + 44, CHUNK_SIZE * 0.33, y0 + 10, 0, y0 + 24);
        gctx.closePath();
        gctx.fill();
      }

      // Corner sandstone outcrop pads with dry mud fissures
      for (const c of corners) {
        gctx.fillStyle = 'rgba(104, 61, 36, 0.65)';
        gctx.fillRect(c.x + 10, c.y + 10, blockSize - 20, blockSize - 20);
        gctx.strokeStyle = 'rgba(54, 28, 14, 0.55)';
        gctx.lineWidth = 1.4;
        for (let k = 0; k < 4; k++) {
          const cx0 = c.x + 28 + rand() * (blockSize - 64);
          const cy0 = c.y + 28 + rand() * (blockSize - 64);
          gctx.beginPath();
          gctx.moveTo(cx0, cy0);
          gctx.lineTo(cx0 + 18, cy0 + 11);
          gctx.lineTo(cx0 + 34, cy0 + 5);
          gctx.stroke();
        }
      }

      // Packed-dirt desert convoy avenues (warm ochre dust, no curbs or asphalt!)
      gctx.fillStyle = 'rgba(92, 56, 35, 0.72)';
      gctx.fillRect(0, blockSize + 8, CHUNK_SIZE, ROAD_WIDTH - 16);
      gctx.fillRect(blockSize + 8, 0, ROAD_WIDTH - 16, CHUNK_SIZE);

      // Dual deep dusty tire ruts & scattered pebbles
      gctx.fillStyle = 'rgba(52, 28, 15, 0.44)';
      for (const off of [ROAD_WIDTH * 0.28, ROAD_WIDTH * 0.42, ROAD_WIDTH * 0.58, ROAD_WIDTH * 0.72]) {
        gctx.fillRect(0, blockSize + off - 3, CHUNK_SIZE, 6);
        gctx.fillRect(blockSize + off - 3, 0, 6, CHUNK_SIZE);
      }
      for (let p = 0; p < 48; p++) {
        gctx.fillStyle = p % 2 === 0 ? 'rgba(218, 158, 102, 0.35)' : 'rgba(56, 30, 16, 0.42)';
        gctx.fillRect(rand() * CHUNK_SIZE, rand() * CHUNK_SIZE, 3 + rand() * 4, 2 + rand() * 3);
      }
    } else if (this.mapId === 'obsidian_citadel') {
      // OBSIDIAN CITADEL: Carved volcanic basalt flagstones, glowing crimson magma cracks & iron trim
      gctx.fillStyle = '#120b0d';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Corner volcanic ash & hexagonal basalt courtyards
      for (const c of corners) {
        gctx.fillStyle = '#1c1216';
        gctx.fillRect(c.x, c.y, blockSize, blockSize);
        gctx.strokeStyle = '#332028';
        gctx.lineWidth = 2;
        gctx.strokeRect(c.x + 2, c.y + 2, blockSize - 4, blockSize - 4);
        // Carved basalt stone blocks
        gctx.strokeStyle = 'rgba(8, 4, 6, 0.7)';
        gctx.lineWidth = 1.5;
        for (let gy = c.y; gy < c.y + blockSize; gy += 28) {
          for (let gx = c.x; gx < c.x + blockSize; gx += 32) {
            gctx.strokeRect(gx, gy, 32, 28);
          }
        }
        // Glowing magma fissure weaving through each corner courtyard
        gctx.strokeStyle = 'rgba(255, 76, 40, 0.58)';
        gctx.lineWidth = 3;
        gctx.beginPath();
        gctx.moveTo(c.x + 14, c.y + blockSize - 24);
        gctx.lineTo(c.x + blockSize * 0.45, c.y + blockSize * 0.55);
        gctx.lineTo(c.x + blockSize - 18, c.y + 22);
        gctx.stroke();
        gctx.strokeStyle = 'rgba(255, 198, 92, 0.75)';
        gctx.lineWidth = 1.2;
        gctx.stroke();
      }

      // Carved obsidian fortress causeways
      gctx.fillStyle = '#171014';
      gctx.fillRect(0, blockSize, CHUNK_SIZE, ROAD_WIDTH);
      gctx.fillRect(blockSize, 0, ROAD_WIDTH, CHUNK_SIZE);

      // Large monumental flagstone pavers along avenues
      gctx.strokeStyle = 'rgba(58, 36, 46, 0.52)';
      gctx.lineWidth = 1.5;
      for (let x = 0; x < CHUNK_SIZE; x += 32) {
        for (let y = blockSize; y < blockSize + ROAD_WIDTH; y += 32) {
          gctx.strokeRect(x + 1, y + 1, 30, 30);
        }
      }
      for (let y = 0; y < CHUNK_SIZE; y += 32) {
        for (let x = blockSize; x < blockSize + ROAD_WIDTH; x += 32) {
          gctx.strokeRect(x + 1, y + 1, 30, 30);
        }
      }

      // Twin glowing magma channels bordering the fortress causeways
      const drawLavaChannel = (x: number, y: number, w: number, h: number) => {
        gctx.fillStyle = 'rgba(255, 62, 34, 0.28)';
        gctx.fillRect(x - 3, y - 3, w + 6, h + 6);
        gctx.fillStyle = '#e03e22';
        gctx.fillRect(x, y, w, h);
        gctx.fillStyle = '#ffbc52';
        gctx.fillRect(x + (w > h ? 0 : 1.5), y + (h > w ? 0 : 1.5), w > h ? w : 2, h > w ? h : 2);
      };
      drawLavaChannel(0, blockSize + 8, CHUNK_SIZE, 5);
      drawLavaChannel(0, blockSize + ROAD_WIDTH - 13, CHUNK_SIZE, 5);
      drawLavaChannel(blockSize + 8, 0, 5, CHUNK_SIZE);
      drawLavaChannel(blockSize + ROAD_WIDTH - 13, 0, 5, CHUNK_SIZE);

      // Center obsidian rune medallion at intersection
      gctx.strokeStyle = 'rgba(255, 86, 52, 0.52)';
      gctx.lineWidth = 2.5;
      gctx.beginPath();
      gctx.arc(mid, mid, 34, 0, Math.PI * 2);
      gctx.stroke();
      gctx.beginPath();
      gctx.arc(mid, mid, 18, 0, Math.PI * 2);
      gctx.stroke();
    } else if (this.mapId === 'ancient_jungle') {
      // ANCIENT JUNGLE: Deep mossy rainforest floor, meandering mud trails, ferns & turquoise jungle brook (ZERO roads/asphalt!)
      gctx.fillStyle = '#19301c';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Organic dappled moss & undergrowth patches
      for (let i = 0; i < 24; i++) {
        const px = rand() * CHUNK_SIZE;
        const py = rand() * CHUNK_SIZE;
        const rx = 34 + rand() * 68;
        const ry = 24 + rand() * 52;
        gctx.fillStyle = i % 3 === 0 ? 'rgba(42, 86, 44, 0.44)' : i % 3 === 1 ? 'rgba(17, 38, 22, 0.45)' : 'rgba(62, 114, 52, 0.24)';
        gctx.beginPath();
        gctx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
        gctx.fill();
      }

      // Winding organic jungle dirt footpaths (curved bezier trails connecting N/S/E/W clearings)
      gctx.lineCap = 'round';
      gctx.strokeStyle = '#3b2b1d';
      gctx.lineWidth = 96;
      gctx.beginPath();
      gctx.moveTo(0, mid);
      gctx.bezierCurveTo(CHUNK_SIZE * 0.3, mid - 38, CHUNK_SIZE * 0.7, mid + 38, CHUNK_SIZE, mid);
      gctx.moveTo(mid, 0);
      gctx.bezierCurveTo(mid + 34, CHUNK_SIZE * 0.3, mid - 34, CHUNK_SIZE * 0.7, mid, CHUNK_SIZE);
      gctx.stroke();

      // Lighter packed clay center trail + scattered ancient mossy flagstones
      gctx.strokeStyle = '#4f3b28';
      gctx.lineWidth = 58;
      gctx.stroke();

      // Central circular forest clearing glade
      const gladeGrad = gctx.createRadialGradient(mid, mid, 18, mid, mid, 134);
      gladeGrad.addColorStop(0, '#54402b');
      gladeGrad.addColorStop(0.65, '#3b2c1e');
      gladeGrad.addColorStop(1, 'rgba(25, 48, 28, 0)');
      gctx.fillStyle = gladeGrad;
      gctx.beginPath();
      gctx.arc(mid, mid, 134, 0, Math.PI * 2);
      gctx.fill();

      // Ancient mossy temple stepping stones along trails
      for (let s = 0; s < 26; s++) {
        const sx = 32 + rand() * (CHUNK_SIZE - 64);
        const sy = 32 + rand() * (CHUNK_SIZE - 64);
        gctx.fillStyle = s % 2 === 0 ? 'rgba(116, 130, 102, 0.36)' : 'rgba(72, 140, 74, 0.34)';
        gctx.beginPath();
        gctx.ellipse(sx, sy, 8 + rand() * 8, 5 + rand() * 5, rand() * Math.PI, 0, Math.PI * 2);
        gctx.fill();
      }
      // Subtle vine & root tendrils creeping across the jungle floor
      gctx.strokeStyle = 'rgba(32, 68, 34, 0.65)';
      gctx.lineWidth = 3;
      for (let v = 0; v < 10; v++) {
        const vx = rand() * CHUNK_SIZE;
        const vy = rand() * CHUNK_SIZE;
        gctx.beginPath();
        gctx.moveTo(vx, vy);
        gctx.quadraticCurveTo(vx + (rand() - 0.5) * 70, vy + (rand() - 0.5) * 70, vx + (rand() - 0.5) * 110, vy + (rand() - 0.5) * 110);
        gctx.stroke();
      }
    } else if (this.mapId === 'cursed_swamp') {
      // CURSED SWAMP: Deep murky bayou water, mud islets, lily pads & curved raised wooden boardwalk bridges!
      gctx.fillStyle = '#0d2326';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Murky teal-emerald swamp depth currents & algae swirls
      for (let i = 0; i < 20; i++) {
        const wx = rand() * CHUNK_SIZE;
        const wy = rand() * CHUNK_SIZE;
        const r = 45 + rand() * 75;
        const wg = gctx.createRadialGradient(wx, wy, 4, wx, wy, r);
        wg.addColorStop(0, i % 2 === 0 ? 'rgba(26, 78, 76, 0.34)' : 'rgba(8, 22, 26, 0.45)');
        wg.addColorStop(1, 'rgba(13, 35, 38, 0)');
        gctx.fillStyle = wg;
        gctx.beginPath();
        gctx.arc(wx, wy, r, 0, Math.PI * 2);
        gctx.fill();
      }

      // Scattered swamp mud islets beneath corner structures
      const islets = [
        { x: 118, y: 112, rx: 94, ry: 82 },
        { x: 518, y: 114, rx: 92, ry: 80 },
        { x: 120, y: 514, rx: 92, ry: 82 },
        { x: 520, y: 516, rx: 94, ry: 82 },
      ];
      for (const isl of islets) {
        gctx.fillStyle = 'rgba(28, 68, 64, 0.52)';
        gctx.beginPath();
        gctx.ellipse(isl.x, isl.y, isl.rx + 14, isl.ry + 12, 0.2, 0, Math.PI * 2);
        gctx.fill();
        gctx.fillStyle = '#243025';
        gctx.beginPath();
        gctx.ellipse(isl.x, isl.y, isl.rx, isl.ry, 0.2, 0, Math.PI * 2);
        gctx.fill();
      }

      // Floating lily pads across the bog water
      for (let l = 0; l < 28; l++) {
        const lx = 24 + rand() * (CHUNK_SIZE - 48);
        const ly = 24 + rand() * (CHUNK_SIZE - 48);
        const lr = 6 + rand() * 7;
        const gap = rand() * Math.PI * 2;
        gctx.fillStyle = l % 3 === 0 ? '#2b6e4a' : '#1e523a';
        gctx.beginPath();
        gctx.moveTo(lx, ly);
        gctx.arc(lx, ly, lr, gap + 0.3, gap + Math.PI * 2 - 0.3);
        gctx.closePath();
        gctx.fill();
      }

      // Raised curved wooden boardwalk planks (exact match to isPointInSwampBogWater!)
      const drawBoardwalkCurve = (horizontal: boolean) => {
        const step = 12;
        for (let t = 0; t <= CHUNK_SIZE; t += step) {
          if (horizontal) {
            const cy = mid + Math.sin((t / CHUNK_SIZE) * Math.PI * 2) * 34;
            gctx.fillStyle = '#1a120b';
            gctx.fillRect(t - 1, cy - 54, step + 1, 108);
            gctx.fillStyle = (Math.floor(t / step) % 2 === 0) ? '#523c28' : '#453120';
            gctx.fillRect(t + 1, cy - 50, step - 2, 100);
            gctx.fillStyle = '#2d1f14';
            gctx.fillRect(t + 1, cy - 49, step - 2, 4);
            gctx.fillRect(t + 1, cy + 45, step - 2, 4);
          } else {
            const cx = mid + Math.cos((t / CHUNK_SIZE) * Math.PI * 2) * 34;
            gctx.fillStyle = '#1a120b';
            gctx.fillRect(cx - 54, t - 1, 108, step + 1);
            gctx.fillStyle = (Math.floor(t / step) % 2 === 0) ? '#523c28' : '#453120';
            gctx.fillRect(cx - 50, t + 1, 100, step - 2);
            gctx.fillStyle = '#2d1f14';
            gctx.fillRect(cx - 49, t + 1, 4, step - 2);
            gctx.fillRect(cx + 45, t + 1, 4, step - 2);
          }
        }
      };
      drawBoardwalkCurve(true);
      drawBoardwalkCurve(false);

      // Central octagonal wooden bayou pier hub
      gctx.fillStyle = '#1b120b';
      gctx.beginPath();
      gctx.arc(mid, mid, 92, 0, Math.PI * 2);
      gctx.fill();
      gctx.fillStyle = '#5c442d';
      gctx.beginPath();
      gctx.arc(mid, mid, 86, 0, Math.PI * 2);
      gctx.fill();
      gctx.strokeStyle = 'rgba(28, 19, 12, 0.55)';
      gctx.lineWidth = 1.5;
      for (let py = mid - 78; py <= mid + 78; py += 12) {
        gctx.beginPath();
        gctx.moveTo(mid - 74, py);
        gctx.lineTo(mid + 74, py);
        gctx.stroke();
      }
      gctx.strokeStyle = 'rgba(92, 245, 232, 0.34)';
      gctx.lineWidth = 2;
      gctx.beginPath();
      gctx.arc(mid, mid, 62, 0, Math.PI * 2);
      gctx.stroke();
    } else if (this.mapId === 'sunken_temple') {
      // SUNKEN TEMPLE: Sunlit golden limestone courtyard mosaics, wind-rippled sand & turquoise oasis canals!
      gctx.fillStyle = '#8b683b';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Sweeping golden desert sand ripples across base
      for (let r = 0; r < 12; r++) {
        const y0 = r * 56;
        gctx.fillStyle = r % 2 === 0 ? 'rgba(204, 162, 92, 0.25)' : 'rgba(94, 64, 30, 0.2)';
        gctx.beginPath();
        gctx.moveTo(0, y0);
        gctx.bezierCurveTo(CHUNK_SIZE * 0.35, y0 - 20, CHUNK_SIZE * 0.65, y0 + 22, CHUNK_SIZE, y0 - 8);
        gctx.lineTo(CHUNK_SIZE, y0 + 28);
        gctx.bezierCurveTo(CHUNK_SIZE * 0.65, y0 + 48, CHUNK_SIZE * 0.35, y0 + 12, 0, y0 + 28);
        gctx.closePath();
        gctx.fill();
      }

      // Monumental sandstone causeway avenues paved with carved limestone slabs
      gctx.fillStyle = '#ab8752';
      gctx.fillRect(0, mid - 74, CHUNK_SIZE, 148);
      gctx.fillRect(mid - 74, 0, 148, CHUNK_SIZE);
      gctx.strokeStyle = 'rgba(72, 48, 22, 0.36)';
      gctx.lineWidth = 1.4;
      for (let x = 0; x < CHUNK_SIZE; x += 32) {
        for (let y = mid - 74; y < mid + 74; y += 32) {
          gctx.strokeRect(x + 1, y + 1, 30, 30);
        }
      }
      for (let y = 0; y < CHUNK_SIZE; y += 32) {
        for (let x = mid - 74; x < mid + 74; x += 32) {
          gctx.strokeRect(x + 1, y + 1, 30, 30);
        }
      }

      // Shimmering turquoise oasis water canals bordering the temple causeways
      const drawOasisCanal = (x: number, y: number, w: number, h: number) => {
        gctx.fillStyle = '#5c4221';
        gctx.fillRect(x - 3, y - 3, w + 6, h + 6);
        gctx.fillStyle = '#1ba8a8';
        gctx.fillRect(x, y, w, h);
        gctx.fillStyle = 'rgba(156, 255, 245, 0.42)';
        gctx.fillRect(x + (w > h ? 0 : 2), y + (h > w ? 0 : 2), w > h ? w : 3, h > w ? h : 3);
      };
      drawOasisCanal(0, mid - 86, mid - 94, 12);
      drawOasisCanal(mid + 94, mid - 86, mid - 94, 12);
      drawOasisCanal(0, mid + 74, mid - 94, 12);
      drawOasisCanal(mid + 94, mid + 74, mid - 94, 12);
      drawOasisCanal(mid - 86, 0, 12, mid - 94);
      drawOasisCanal(mid - 86, mid + 94, 12, mid - 94);
      drawOasisCanal(mid + 74, 0, 12, mid - 94);
      drawOasisCanal(mid + 74, mid + 94, 12, mid - 94);

      // Grand gilded Sun-Disk Pharaoh Mosaic in the central sanctuary plaza!
      gctx.fillStyle = '#c49b5c';
      gctx.beginPath();
      gctx.arc(mid, mid, 92, 0, Math.PI * 2);
      gctx.fill();
      gctx.strokeStyle = '#f5ca5c';
      gctx.lineWidth = 4;
      gctx.beginPath();
      gctx.arc(mid, mid, 84, 0, Math.PI * 2);
      gctx.stroke();
      gctx.strokeStyle = 'rgba(255, 224, 118, 0.72)';
      gctx.lineWidth = 2;
      for (let ray = 0; ray < 12; ray++) {
        const a = (ray / 12) * Math.PI * 2;
        gctx.beginPath();
        gctx.moveTo(mid + Math.cos(a) * 28, mid + Math.sin(a) * 28);
        gctx.lineTo(mid + Math.cos(a) * 78, mid + Math.sin(a) * 78);
        gctx.stroke();
      }
      gctx.fillStyle = '#1b8a8f';
      gctx.beginPath();
      gctx.arc(mid, mid, 26, 0, Math.PI * 2);
      gctx.fill();
      gctx.strokeStyle = '#ffe078';
      gctx.lineWidth = 3;
      gctx.stroke();
    } else if (this.mapId === 'crystal_cavern') {
      // CRYSTAL CAVERN: Subterranean dark slate rock floor, terraced cavern strata & glowing cyan/amethyst mineral veins!
      gctx.fillStyle = '#111221';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Organic stepped underground rock strata ledges
      for (let i = 0; i < 16; i++) {
        const rx = rand() * CHUNK_SIZE;
        const ry = rand() * CHUNK_SIZE;
        const rad = 44 + rand() * 88;
        gctx.fillStyle = i % 2 === 0 ? 'rgba(30, 32, 58, 0.48)' : 'rgba(14, 15, 30, 0.56)';
        gctx.beginPath();
        gctx.ellipse(rx, ry, rad, rad * 0.72, rand() * Math.PI, 0, Math.PI * 2);
        gctx.fill();
        gctx.strokeStyle = 'rgba(92, 108, 172, 0.16)';
        gctx.lineWidth = 1.5;
        gctx.stroke();
      }

      // Naturally carved cavern floor chamber pathways
      gctx.lineCap = 'round';
      gctx.strokeStyle = '#1c2038';
      gctx.lineWidth = 124;
      gctx.beginPath();
      gctx.moveTo(0, mid);
      gctx.quadraticCurveTo(CHUNK_SIZE * 0.5, mid + (chunk.cx % 2 === 0 ? -24 : 24), CHUNK_SIZE, mid);
      gctx.moveTo(mid, 0);
      gctx.quadraticCurveTo(mid + (chunk.cy % 2 === 0 ? 24 : -24), CHUNK_SIZE * 0.5, mid, CHUNK_SIZE);
      gctx.stroke();

      // Luminous glowing amethyst & cyan crystal energy veins pulsing through the cave floor
      for (let v = 0; v < 9; v++) {
        const isCyan = v % 2 === 0;
        const sx = rand() * CHUNK_SIZE;
        const sy = rand() * CHUNK_SIZE;
        const mx1 = sx + (rand() - 0.5) * 140;
        const my1 = sy + (rand() - 0.5) * 140;
        const ex = mx1 + (rand() - 0.5) * 140;
        const ey = my1 + (rand() - 0.5) * 140;
        gctx.strokeStyle = isCyan ? 'rgba(72, 234, 255, 0.22)' : 'rgba(186, 88, 255, 0.24)';
        gctx.lineWidth = 9;
        gctx.beginPath();
        gctx.moveTo(sx, sy);
        gctx.lineTo(mx1, my1);
        gctx.lineTo(ex, ey);
        gctx.stroke();
        gctx.strokeStyle = isCyan ? 'rgba(154, 248, 255, 0.78)' : 'rgba(222, 148, 255, 0.78)';
        gctx.lineWidth = 2;
        gctx.stroke();
      }

      // Faceted crystalline central cavern chamber floor ring
      gctx.strokeStyle = 'rgba(116, 238, 255, 0.42)';
      gctx.lineWidth = 2.4;
      gctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const px = mid + Math.cos(a) * 86;
        const py = mid + Math.sin(a) * 86;
        if (k === 0) gctx.moveTo(px, py);
        else gctx.lineTo(px, py);
      }
      gctx.closePath();
      gctx.stroke();
    } else if (this.mapId === 'meteor_crater') {
      // METEOR CRATER: Scorched violet alien regolith, concentric impact crater rings & glowing magenta/cyan plasma fissures!
      gctx.fillStyle = '#140e21';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      // Textured cosmic basalt regolith & smaller secondary impact craters
      for (let i = 0; i < 14; i++) {
        const cx0 = rand() * CHUNK_SIZE;
        const cy0 = rand() * CHUNK_SIZE;
        const r = 18 + rand() * 44;
        gctx.fillStyle = 'rgba(10, 6, 18, 0.62)';
        gctx.beginPath();
        gctx.arc(cx0, cy0, r, 0, Math.PI * 2);
        gctx.fill();
        gctx.strokeStyle = 'rgba(128, 86, 178, 0.28)';
        gctx.lineWidth = 2.2;
        gctx.stroke();
      }

      // Grand concentric meteor impact blast basin at chunk center
      const craterGrad = gctx.createRadialGradient(mid, mid, 14, mid, mid, 235);
      craterGrad.addColorStop(0, '#2a1540');
      craterGrad.addColorStop(0.45, '#1d1230');
      craterGrad.addColorStop(0.82, '#271940');
      craterGrad.addColorStop(1, 'rgba(20, 14, 33, 0)');
      gctx.fillStyle = craterGrad;
      gctx.beginPath();
      gctx.arc(mid, mid, 235, 0, Math.PI * 2);
      gctx.fill();

      // Concentric shockwave rim rings
      for (const ringR of [78, 152, 224]) {
        gctx.strokeStyle = ringR === 152 ? 'rgba(240, 92, 255, 0.34)' : 'rgba(92, 236, 255, 0.22)';
        gctx.lineWidth = ringR === 152 ? 2.5 : 1.6;
        gctx.setLineDash(ringR === 224 ? [14, 10] : []);
        gctx.beginPath();
        gctx.arc(mid, mid, ringR, 0, Math.PI * 2);
        gctx.stroke();
      }
      gctx.setLineDash([]);

      // Radial jagged cosmic plasma fracture lines radiating from impact center
      for (let f = 0; f < 8; f++) {
        const a = (f / 8) * Math.PI * 2 + 0.22;
        const r1 = 36 + rand() * 24;
        const r2 = 165 + rand() * 120;
        const x1 = mid + Math.cos(a) * r1;
        const y1 = mid + Math.sin(a) * r1;
        const x2 = mid + Math.cos(a + 0.08) * ((r1 + r2) * 0.5);
        const y2 = mid + Math.sin(a + 0.08) * ((r1 + r2) * 0.5);
        const x3 = mid + Math.cos(a - 0.05) * r2;
        const y3 = mid + Math.sin(a - 0.05) * r2;
        gctx.strokeStyle = f % 2 === 0 ? 'rgba(244, 72, 224, 0.28)' : 'rgba(66, 244, 255, 0.24)';
        gctx.lineWidth = 7;
        gctx.beginPath();
        gctx.moveTo(x1, y1);
        gctx.lineTo(x2, y2);
        gctx.lineTo(x3, y3);
        gctx.stroke();
        gctx.strokeStyle = f % 2 === 0 ? 'rgba(255, 162, 252, 0.78)' : 'rgba(164, 252, 255, 0.76)';
        gctx.lineWidth = 1.6;
        gctx.stroke();
      }
    } else {
      // STANDARD CITY: Classic post-apocalyptic asphalt, concrete sidewalks, crosswalks & storm drains
      gctx.fillStyle =
        chunk.district === 'courtyard'
          ? this.courtyardPattern || '#283024'
          : this.sidewalkPattern || '#353430';
      gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

      for (const c of corners) {
        gctx.fillStyle = '#5a554c';
        gctx.fillRect(c.x, c.y, blockSize, blockSize);
        gctx.fillStyle = this.sidewalkPattern || '#353430';
        gctx.fillRect(c.x + 3, c.y + 3, blockSize - 6, blockSize - 9);
        gctx.fillStyle = 'rgba(180, 178, 170, 0.1)';
        gctx.fillRect(c.x + 2, c.y + 2, blockSize - 4, 2);
        gctx.fillStyle = '#201e1b';
        gctx.fillRect(c.x, c.y + blockSize - 6, blockSize, 6);

        gctx.fillStyle =
          chunk.district === 'courtyard' ? this.courtyardPattern || '#2a3325' : '#2c2a26';
        gctx.fillRect(c.x + 28, c.y + 28, blockSize - 56, blockSize - 56);
        gctx.strokeStyle = 'rgba(14, 14, 13, 0.56)';
        gctx.lineWidth = 2;
        gctx.strokeRect(c.x + 29, c.y + 29, blockSize - 58, blockSize - 58);
      }

      gctx.fillStyle = this.asphaltPattern || '#202326';
      gctx.fillRect(0, blockSize, CHUNK_SIZE, ROAD_WIDTH);
      gctx.fillRect(blockSize, 0, ROAD_WIDTH, CHUNK_SIZE);

      gctx.fillStyle = 'rgba(10, 12, 15, 0.2)';
      const laneOffsets = [ROAD_WIDTH * 0.22, ROAD_WIDTH * 0.36, ROAD_WIDTH * 0.64, ROAD_WIDTH * 0.78];
      for (const off of laneOffsets) {
        gctx.fillRect(0, blockSize + off - 4, CHUNK_SIZE, 8);
        gctx.fillRect(blockSize + off - 4, 0, 8, CHUNK_SIZE);
      }

      const drawHShadow = (x: number, y: number, w: number, h: number, topToBottom: boolean) => {
        const grad = gctx.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, topToBottom ? 'rgba(6, 8, 10, 0.68)' : 'rgba(6, 8, 10, 0)');
        grad.addColorStop(1, topToBottom ? 'rgba(6, 8, 10, 0)' : 'rgba(6, 8, 10, 0.56)');
        gctx.fillStyle = grad;
        gctx.fillRect(x, y, w, h);
      };
      const drawVShadow = (x: number, y: number, w: number, h: number, leftToRight: boolean) => {
        const grad = gctx.createLinearGradient(x, 0, x + w, 0);
        grad.addColorStop(0, leftToRight ? 'rgba(6, 8, 10, 0.62)' : 'rgba(6, 8, 10, 0)');
        grad.addColorStop(1, leftToRight ? 'rgba(6, 8, 10, 0)' : 'rgba(6, 8, 10, 0.52)');
        gctx.fillStyle = grad;
        gctx.fillRect(x, y, w, h);
      };

      drawHShadow(0, blockSize, blockSize, 13, true);
      drawHShadow(blockSize + ROAD_WIDTH, blockSize, blockSize, 13, true);
      drawHShadow(0, blockSize + ROAD_WIDTH - 9, blockSize, 9, false);
      drawHShadow(blockSize + ROAD_WIDTH, blockSize + ROAD_WIDTH - 9, blockSize, 9, false);
      drawVShadow(blockSize, 0, 11, blockSize, true);
      drawVShadow(blockSize, blockSize + ROAD_WIDTH, 11, blockSize, true);
      drawVShadow(blockSize + ROAD_WIDTH - 9, 0, 9, blockSize, false);
      drawVShadow(blockSize + ROAD_WIDTH - 9, blockSize + ROAD_WIDTH, 9, blockSize, false);

      const drawGrate = (gx: number, gy: number, horiz: boolean) => {
        gctx.fillStyle = '#111417';
        gctx.fillRect(gx, gy, horiz ? 18 : 8, horiz ? 8 : 18);
        gctx.fillStyle = '#363c42';
        for (let s = 2; s < 16; s += 3) {
          if (horiz) gctx.fillRect(gx + s, gy + 1, 1.4, 6);
          else gctx.fillRect(gx + 1, gy + s, 6, 1.4);
        }
      };
      drawGrate(blockSize - 32, blockSize + 2, true);
      drawGrate(blockSize + ROAD_WIDTH + 14, blockSize + ROAD_WIDTH - 10, true);
      drawGrate(blockSize + 2, blockSize + ROAD_WIDTH + 14, false);
      drawGrate(blockSize + ROAD_WIDTH - 10, blockSize - 32, false);

      gctx.fillStyle = this.palette.laneStripe;
      for (let x = 16; x < blockSize - 24; x += 48) {
        gctx.fillRect(x, mid - 2, 22, 3.5);
        gctx.fillRect(x + blockSize + ROAD_WIDTH, mid - 2, 22, 3.5);
      }
      for (let y = 16; y < blockSize - 24; y += 48) {
        gctx.fillRect(mid - 2, y, 3.5, 22);
        gctx.fillRect(mid - 2, y + blockSize + ROAD_WIDTH, 3.5, 22);
      }

      gctx.fillStyle = 'rgba(196, 192, 180, 0.14)';
      for (let i = 0; i < 6; i++) {
        const offset = 18 + i * 28;
        gctx.fillRect(blockSize + offset, blockSize - 15, 13, 13);
        gctx.fillRect(blockSize + offset, blockSize + ROAD_WIDTH + 2, 13, 13);
        gctx.fillRect(blockSize - 15, blockSize + offset, 13, 13);
        gctx.fillRect(blockSize + ROAD_WIDTH + 2, blockSize + offset, 13, 13);
      }
    }

    // Bake flat ground props
    gctx.save();
    gctx.translate(-ox, -oy);
    for (let i = 0; i < chunk.props.length; i++) {
      const p = chunk.props[i];
      if (p.kind === 'manhole' || p.kind === 'puddle' || p.kind === 'rubble') {
        this.renderGroundProp(gctx, p);
      }
    }
    gctx.restore();

    this.groundCache.set(cacheKey, ground);
    return ground;
  }

  private renderQuickGroundFallback(ctx: CanvasRenderingContext2D, chunk: CityChunk): void {
    const ox = chunk.cx * CHUNK_SIZE;
    const oy = chunk.cy * CHUNK_SIZE;
    if (getGameMapSpec(this.mapId).realm === 'wilderness') {
      ctx.fillStyle = this.palette.sidewalkBase;
      ctx.fillRect(ox, oy, CHUNK_SIZE, CHUNK_SIZE);
      ctx.fillStyle = this.palette.asphaltBase;
      ctx.beginPath();
      ctx.arc(ox + CHUNK_SIZE * 0.5, oy + CHUNK_SIZE * 0.5, 130, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const blockSize = (CHUNK_SIZE - ROAD_WIDTH) / 2;
    ctx.fillStyle = this.palette.sidewalkBase;
    ctx.fillRect(ox, oy, CHUNK_SIZE, CHUNK_SIZE);
    ctx.fillStyle = this.palette.asphaltBase;
    ctx.fillRect(ox, oy + blockSize, CHUNK_SIZE, ROAD_WIDTH);
    ctx.fillRect(ox + blockSize, oy, ROAD_WIDTH, CHUNK_SIZE);
  }

  public renderChunkGround(ctx: CanvasRenderingContext2D, chunk: CityChunk): void {
    const ground = this.getOrBakeGround(chunk);
    if (!ground) {
      this.renderQuickGroundFallback(ctx, chunk);
      return;
    }
    ctx.drawImage(ground, chunk.cx * CHUNK_SIZE, chunk.cy * CHUNK_SIZE, CHUNK_SIZE, CHUNK_SIZE);
  }

  /**
   * Renders multi-layered angled 3D directional ground shadows and dark base Contact Ambient Occlusion
   * in world-ground space (scaled by WORLD_PERSPECTIVE_Y) beneath all actors.
   */
  public renderChunkCastShadows(ctx: CanvasRenderingContext2D, chunk: CityChunk): void {
    // 1. Soft penumbra outer cast shadows for towering 3D buildings
    if (!this.isMobilePerfMode && !this.lowEffectsMode) {
      ctx.fillStyle = 'rgba(3, 5, 8, 0.22)';
      for (let i = 0; i < chunk.obstacles.length; i++) {
        const o = chunk.obstacles[i];
        if (o.kind !== 'building') continue;
        const ext = getBuildingExtrusionHeight(o);
        const sx = ext * WORLD_SHADOW_DX + 10;
        const sy = ext * WORLD_SHADOW_DY + 7;
        ctx.beginPath();
        ctx.moveTo(o.x - 2, o.y + o.h + 2);
        ctx.lineTo(o.x + o.w + 2, o.y + o.h + 2);
        ctx.lineTo(o.x + o.w + sx, o.y + o.h + sy);
        ctx.lineTo(o.x + o.w + sx, o.y + sy);
        ctx.lineTo(o.x + o.w + 2, o.y - 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 2. Crisp core directional shadows for buildings, wrecked cars, and static barricades
    ctx.fillStyle = 'rgba(4, 6, 10, 0.50)';
    for (let i = 0; i < chunk.obstacles.length; i++) {
      const o = chunk.obstacles[i];
      if (o.kind === 'building') {
        const ext = getBuildingExtrusionHeight(o);
        const sx = ext * WORLD_SHADOW_DX;
        const sy = ext * WORLD_SHADOW_DY;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + o.h);
        ctx.lineTo(o.x + o.w, o.y + o.h);
        ctx.lineTo(o.x + o.w + sx, o.y + o.h + sy);
        ctx.lineTo(o.x + o.w + sx, o.y + sy);
        ctx.lineTo(o.x + o.w, o.y);
        ctx.lineTo(o.x, o.y + o.h);
        ctx.closePath();
        ctx.fill();
      } else {
        const ext = o.isRoadblock ? 30 : o.kind === 'car' ? 22 : 18;
        const sx = ext * WORLD_SHADOW_DX;
        const sy = ext * WORLD_SHADOW_DY;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + o.h);
        ctx.lineTo(o.x + o.w, o.y + o.h);
        ctx.lineTo(o.x + o.w + sx, o.y + o.h + sy);
        ctx.lineTo(o.x + o.w + sx, o.y + sy);
        ctx.lineTo(o.x + o.w, o.y);
        ctx.lineTo(o.x, o.y + o.h);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 3. Tight dark Contact Ambient Occlusion (AO) collar grounding every building wall into the street
    ctx.fillStyle = 'rgba(2, 4, 7, 0.54)';
    for (let i = 0; i < chunk.obstacles.length; i++) {
      const o = chunk.obstacles[i];
      if (o.kind !== 'building') continue;
      ctx.fillRect(o.x - 4, o.y + o.h - 2, o.w + 10, 8);
      ctx.fillRect(o.x + o.w - 2, o.y - 2, 8, o.h + 8);
      ctx.fillRect(o.x - 5, o.y, 5, o.h + 4);
    }

    // 4. Long directional cast shadows for tall 3D props (streetlamps, trees, crates, fire barrels)
    ctx.fillStyle = 'rgba(4, 6, 10, 0.38)';
    for (let i = 0; i < chunk.props.length; i++) {
      const p = chunk.props[i];
      if (p.kind === 'lamp') {
        ctx.beginPath();
        ctx.moveTo(p.x - 2, p.y);
        ctx.lineTo(p.x + 3, p.y);
        ctx.lineTo(p.x + 44, p.y + 22);
        ctx.lineTo(p.x + 38, p.y + 24);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'tree') {
        ctx.beginPath();
        ctx.ellipse(p.x + 22, p.y + 12, 24, 13, 0.28, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'crate_pile') {
        ctx.beginPath();
        ctx.moveTo(p.x - 14, p.y + 4);
        ctx.lineTo(p.x + 12, p.y + 4);
        ctx.lineTo(p.x + 28, p.y + 13);
        ctx.lineTo(p.x + 2, p.y + 13);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'barrel_fire') {
        ctx.beginPath();
        ctx.ellipse(p.x + 11, p.y + 6, 14, 7, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /**
   * Animated ground-plane environmental details: concentric raindrop ripples in street puddles
   * and rising sewer steam wisps over manholes.
   */
  public renderAnimatedGroundProps(ctx: CanvasRenderingContext2D, chunk: CityChunk, time: number): void {
    for (let i = 0; i < chunk.props.length; i++) {
      const p = chunk.props[i];
      if (p.kind === 'puddle') {
        const phase = (time * 0.85 + p.seed * 0.37) % 1;
        const rx = 5 + phase * 15;
        const ry = rx * 0.55;
        const rippleColor =
          this.mapId === 'toxic_harbor'
            ? `rgba(116, 255, 136, ${(1 - phase) * 0.55})`
            : this.mapId === 'obsidian_citadel' || this.mapId === 'industrial_foundry'
              ? `rgba(255, 142, 66, ${(1 - phase) * 0.52})`
              : this.mapId === 'frozen_outpost'
                ? `rgba(204, 244, 255, ${(1 - phase) * 0.45})`
                : this.mapId === 'ancient_jungle' || this.mapId === 'cursed_swamp' || this.mapId === 'sunken_temple'
                  ? `rgba(92, 245, 232, ${(1 - phase) * 0.52})`
                  : this.mapId === 'crystal_cavern' || this.mapId === 'meteor_crater'
                    ? `rgba(232, 128, 255, ${(1 - phase) * 0.55})`
                    : `rgba(148, 190, 206, ${(1 - phase) * 0.36})`;
        ctx.strokeStyle = rippleColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(p.x + ((p.seed % 7) - 3), p.y + ((p.seed % 5) - 2), rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'manhole') {
        const puff = (time * 0.55 + p.seed * 0.23) % 1;
        const steamColor =
          this.mapId === 'toxic_harbor'
            ? `rgba(104, 232, 130, ${(1 - puff) * 0.22})`
            : this.mapId === 'industrial_foundry' || this.mapId === 'obsidian_citadel'
              ? `rgba(255, 152, 86, ${(1 - puff) * 0.22})`
              : `rgba(175, 186, 192, ${(1 - puff) * 0.14})`;
        ctx.fillStyle = steamColor;
        ctx.beginPath();
        ctx.ellipse(p.x + Math.sin(time * 1.4 + p.seed) * 4, p.y - puff * 10, 7 + puff * 9, 4 + puff * 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /**
   * Renders interactive ground-plane biome system zones for the 5 wilderness worlds:
   * Healing Springs, Spirit Wisps, Solar Altars (+ Solar Flare beams), Resonance Crystals, and Plasma Rifts.
   */
  public renderBiomeZones(
    ctx: CanvasRenderingContext2D,
    chunk: CityChunk,
    time: number,
    solarState?: { phase: 'idle' | 'warning' | 'active'; progress: number }
  ): void {
    const zones = chunk.biomeZones;
    if (!zones || zones.length === 0) return;
    const S = WORLD_PERSPECTIVE_Y;

    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      const zx = z.x;
      const zy = z.y * S;
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.6 + z.pulsePhase);
      const ready = z.cooldown <= 0;

      ctx.save();
      if (z.kind === 'healing_spring') {
        // Ancient Jungle: Luminous turquoise healing forest spring
        const rx = z.radius;
        const ry = z.radius * S;
        const grad = ctx.createRadialGradient(zx, zy, 6, zx, zy, rx);
        grad.addColorStop(0, `rgba(124, 255, 236, ${0.52 + pulse * 0.16})`);
        grad.addColorStop(0.55, `rgba(34, 196, 196, ${0.34 + pulse * 0.1})`);
        grad.addColorStop(1, 'rgba(20, 148, 138, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(zx, zy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Concentric rippling water rings + mossy rim stones
        ctx.strokeStyle = `rgba(164, 255, 240, ${0.5 + pulse * 0.35})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(zx, zy, rx * (0.48 + pulse * 0.18), ry * (0.48 + pulse * 0.18), 0, 0, Math.PI * 2);
        ctx.stroke();

        // Floating emerald-cyan healing pluses
        for (let k = 0; k < 3; k++) {
          const hp = (time * 0.7 + k * 0.33 + z.pulsePhase) % 1;
          const hx = zx + Math.cos(k * 2.1 + z.pulsePhase) * 26;
          const hy = zy - 4 - hp * 28;
          ctx.fillStyle = `rgba(178, 255, 224, ${(1 - hp) * 0.85})`;
          ctx.fillRect(hx - 4, hy - 1.2, 8, 2.4);
          ctx.fillRect(hx - 1.2, hy - 4, 2.4, 8);
        }

        ctx.font = '700 10px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#061a19';
        ctx.fillText('ŞİFA PINARI', zx + 1, zy - ry * 0.55 + 1);
        ctx.fillStyle = '#a8fff0';
        ctx.fillText('ŞİFA PINARI', zx, zy - ry * 0.55);
      } else if (z.kind === 'spirit_wisp') {
        // Cursed Swamp: Hovering ghostly cyan Spirit Wisp lantern (shoot or touch for AoE Nova!)
        const bob = Math.sin(time * 4.4 + z.pulsePhase) * 5;
        const glowR = ready ? 44 + pulse * 10 : 20;
        const g = ctx.createRadialGradient(zx, zy - 12 + bob, 2, zx, zy - 12 + bob, glowR);
        g.addColorStop(0, ready ? 'rgba(182, 255, 250, 0.92)' : 'rgba(84, 158, 162, 0.35)');
        g.addColorStop(0.45, ready ? 'rgba(48, 232, 226, 0.42)' : 'rgba(40, 96, 102, 0.12)');
        g.addColorStop(1, 'rgba(32, 180, 185, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(zx, zy - 12 + bob, glowR, 0, Math.PI * 2);
        ctx.fill();

        if (ready) {
          ctx.strokeStyle = `rgba(116, 255, 246, ${0.65 + pulse * 0.3})`;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.ellipse(zx, zy + 2, 26 + pulse * 4, (26 + pulse * 4) * S, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#e8fffd';
          ctx.beginPath();
          ctx.arc(zx, zy - 14 + bob, 8.5 + pulse * 1.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '700 10px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#071719';
          ctx.fillText('RUH FENERİ · VUR!', zx + 1, zy - 30 + bob);
          ctx.fillStyle = '#8efcf5';
          ctx.fillText('RUH FENERİ · VUR!', zx, zy - 31 + bob);
        } else {
          ctx.strokeStyle = 'rgba(104, 212, 212, 0.45)';
          ctx.lineWidth = 2;
          const pct = Math.max(0, 1 - z.cooldown / Math.max(1, z.maxCooldown));
          ctx.beginPath();
          ctx.arc(zx, zy - 8, 11, -Math.PI * 0.5, -Math.PI * 0.5 + pct * Math.PI * 2);
          ctx.stroke();
        }
      } else if (z.kind === 'solar_altar') {
        // Sunken Temple: Golden Solar Altar that blasts scorching solar beams during Solar Flare!
        const phase = solarState?.phase ?? 'idle';
        const rx = z.radius;
        const ry = z.radius * S;

        // Carved sandstone sun ring on ground
        ctx.strokeStyle =
          phase === 'active'
            ? `rgba(255, 224, 92, ${0.85 + pulse * 0.15})`
            : phase === 'warning'
              ? `rgba(255, 168, 52, ${0.55 + Math.sin(time * 18) * 0.4})`
              : 'rgba(235, 186, 84, 0.34)';
        ctx.lineWidth = phase === 'active' ? 3.5 : 2;
        ctx.beginPath();
        ctx.ellipse(zx, zy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (phase === 'warning' || phase === 'active') {
          const fillG = ctx.createRadialGradient(zx, zy, 8, zx, zy, rx);
          if (phase === 'active') {
            fillG.addColorStop(0, 'rgba(255, 248, 178, 0.62)');
            fillG.addColorStop(0.55, 'rgba(255, 186, 52, 0.34)');
            fillG.addColorStop(1, 'rgba(255, 140, 24, 0)');
          } else {
            fillG.addColorStop(0, 'rgba(255, 200, 72, 0.25)');
            fillG.addColorStop(1, 'rgba(255, 160, 42, 0)');
          }
          ctx.fillStyle = fillG;
          ctx.beginPath();
          ctx.ellipse(zx, zy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Tall vertical golden solar sunbeam pillar during active flare!
        if (phase === 'active') {
          const beamW = rx * 0.68;
          const beamG = ctx.createLinearGradient(zx - beamW, zy, zx + beamW, zy);
          beamG.addColorStop(0, 'rgba(255, 210, 72, 0)');
          beamG.addColorStop(0.35, 'rgba(255, 224, 96, 0.28)');
          beamG.addColorStop(0.5, 'rgba(255, 252, 210, 0.56)');
          beamG.addColorStop(0.65, 'rgba(255, 224, 96, 0.28)');
          beamG.addColorStop(1, 'rgba(255, 210, 72, 0)');
          ctx.fillStyle = beamG;
          ctx.fillRect(zx - beamW, zy - 260, beamW * 2, 260);
        }

        // Central golden sun pedestal
        ctx.fillStyle = '#4a3214';
        ctx.beginPath();
        ctx.ellipse(zx, zy, 18, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = phase === 'active' ? '#fff4b0' : '#f2bd49';
        ctx.beginPath();
        ctx.arc(zx, zy - 6, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '700 10px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        const lbl = phase === 'active' ? 'GÜNEŞ PATLAMASI · 2× ALTIN!' : phase === 'warning' ? 'GÜNEŞ YÜKSELİYOR...' : 'GÜNEŞ SUNAĞI';
        ctx.fillStyle = '#1a1004';
        ctx.fillText(lbl, zx + 1, zy - 22);
        ctx.fillStyle = phase === 'active' ? '#fff4a8' : '#ffd573';
        ctx.fillText(lbl, zx, zy - 23);
      } else if (z.kind === 'resonance_crystal') {
        // Crystal Cavern: Harmonic aura field (+1 Pierce, Chain Lightning & 2x Shield Regen inside!)
        const rx = z.radius;
        const ry = z.radius * S;
        const auraG = ctx.createRadialGradient(zx, zy, 12, zx, zy, rx);
        auraG.addColorStop(0, `rgba(110, 242, 255, ${0.24 + pulse * 0.1})`);
        auraG.addColorStop(0.65, `rgba(164, 92, 255, ${0.14 + pulse * 0.06})`);
        auraG.addColorStop(1, 'rgba(130, 72, 240, 0)');
        ctx.fillStyle = auraG;
        ctx.beginPath();
        ctx.ellipse(zx, zy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(126, 244, 255, ${0.48 + pulse * 0.3})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.ellipse(zx, zy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Faceted glowing floating crystal pylon at center
        const bob = Math.sin(time * 3.2 + z.pulsePhase) * 3.5;
        ctx.fillStyle = '#5eeeff';
        ctx.beginPath();
        ctx.moveTo(zx, zy - 34 + bob);
        ctx.lineTo(zx + 11, zy - 14 + bob);
        ctx.lineTo(zx, zy + 2 + bob);
        ctx.lineTo(zx - 11, zy - 14 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#d48cff';
        ctx.beginPath();
        ctx.moveTo(zx, zy - 34 + bob);
        ctx.lineTo(zx + 11, zy - 14 + bob);
        ctx.lineTo(zx, zy - 10 + bob);
        ctx.closePath();
        ctx.fill();

        ctx.font = '700 10px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#09091c';
        ctx.fillText('KRİSTAL REZONANS', zx + 1, zy - 40 + bob);
        ctx.fillStyle = '#9cf6ff';
        ctx.fillText('KRİSTAL REZONANS', zx, zy - 41 + bob);
      } else if (z.kind === 'plasma_rift') {
        // Meteor Crater: Swirling magenta-cyan Plasma EMP Rift (shoot or enter to detonate EMP!)
        const rx = ready ? 36 + pulse * 6 : 22;
        const ry = rx * S;
        const riftG = ctx.createRadialGradient(zx, zy, 3, zx, zy, rx * 1.45);
        riftG.addColorStop(0, ready ? 'rgba(255, 196, 255, 0.9)' : 'rgba(130, 74, 168, 0.32)');
        riftG.addColorStop(0.45, ready ? 'rgba(244, 68, 228, 0.52)' : 'rgba(92, 42, 128, 0.16)');
        riftG.addColorStop(1, 'rgba(62, 232, 255, 0)');
        ctx.fillStyle = riftG;
        ctx.beginPath();
        ctx.ellipse(zx, zy, rx * 1.45, ry * 1.45, 0, 0, Math.PI * 2);
        ctx.fill();

        if (ready) {
          // Orbiting cosmic plasma arcs
          for (let k = 0; k < 2; k++) {
            const a = time * 4 + k * Math.PI + z.pulsePhase;
            ctx.strokeStyle = k === 0 ? '#ff72f5' : '#66f5ff';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(zx, zy, rx, ry, 0, a, a + 1.4);
            ctx.stroke();
          }
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(zx, zy, 8, 5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '700 10px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#12061c';
          ctx.fillText('PLAZMA EMP · VUR!', zx + 1, zy - 26);
          ctx.fillStyle = '#ff9cf7';
          ctx.fillText('PLAZMA EMP · VUR!', zx, zy - 27);
        } else {
          ctx.strokeStyle = 'rgba(240, 110, 255, 0.45)';
          ctx.lineWidth = 2;
          const pct = Math.max(0, 1 - z.cooldown / Math.max(1, z.maxCooldown));
          ctx.beginPath();
          ctx.arc(zx, zy, 13, -Math.PI * 0.5, -Math.PI * 0.5 + pct * Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  private renderGroundProp(ctx: CanvasRenderingContext2D, p: CityProp): void {
    if (p.kind === 'manhole') {
      ctx.fillStyle = '#181a1c';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#33373b';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c1f22';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x - 7, p.y);
      ctx.lineTo(p.x + 7, p.y);
      ctx.moveTo(p.x, p.y - 7);
      ctx.lineTo(p.x, p.y + 7);
      ctx.stroke();
    } else if (p.kind === 'puddle') {
      const rx = 20 + (p.seed % 10);
      const ry = 11 + (p.seed % 6);
      const rot = (p.seed % 5) * 0.3;
      if (this.mapId !== 'standard') {
        ctx.fillStyle = this.palette.hazardGlow;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, rx + 7, ry + 5, rot, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = this.palette.hazardColor;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.mapId === 'standard' ? 'rgba(72, 90, 96, 0.18)' : this.palette.hazardGlow;
      ctx.beginPath();
      ctx.ellipse(p.x - 4, p.y - 2, 10, 4, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'rubble') {
      ctx.fillStyle = '#474139';
      ctx.fillRect(p.x - 8, p.y - 4, 7, 5);
      ctx.fillStyle = '#332e28';
      ctx.fillRect(p.x + 1, p.y - 1, 6, 4);
      ctx.fillStyle = '#5c4b3b';
      ctx.fillRect(p.x - 3, p.y + 2, 5, 4);
      if (p.seed % 3 === 0) {
        ctx.fillStyle = '#3a4a31';
        ctx.fillRect(p.x + 6, p.y - 5, 4, 4);
      }
    }
  }

  /**
   * Renders a true real-time 2.5D Perspective 3D multi-story building in upright 1:1 projected space
   * (baseY = o.y * WORLD_PERSPECTIVE_Y, baseH = o.h * WORLD_PERSPECTIVE_Y).
   * Features live camera-relative roof parallax revealing sunlit West or shaded East 3D side walls,
   * side-wall perspective windows, overhanging 3D cornices, recessed parapet roofs, 3D rooftop hardware,
   * and unmistakable Emerald-Teal styling for Safe-House rest buildings.
   */
  public renderBuilding3D(
    ctx: CanvasRenderingContext2D,
    o: RectObstacle,
    time: number,
    options?: {
      fadeBehindPlayer?: boolean;
      highlightSafeHouse?: boolean;
      isRestingHere?: boolean;
      camX?: number;
      camY?: number;
    }
  ): void {
    const useDynamicPerspective = options?.camX !== undefined && options?.camY !== undefined;
    const isDynamicBuilding =
      useDynamicPerspective ||
      Boolean(o.isSafeHouse) ||
      Boolean(options?.highlightSafeHouse) ||
      Boolean(options?.isRestingHere);

    if (!isDynamicBuilding && typeof document !== 'undefined') {
      const S = WORLD_PERSPECTIVE_Y;
      const bx = o.x;
      const by = o.y * S;
      const bw = o.w;
      const bh = o.h * S;
      const extH = getBuildingExtrusionHeight(o);
      const skewX = getBuildingSideSkew(extH);

      const cacheKey = `${this.mapId}:${Math.round(o.x)}:${Math.round(o.y)}:${Math.round(o.w)}:${Math.round(o.h)}:${o.floors}:${o.variant}:${o.roofTone}:${o.architecture ?? 'apartment'}:${o.accentColor ?? ''}`;
      let entry = this.buildingCache.get(cacheKey);
      if (entry) {
        this.buildingCache.delete(cacheKey);
        this.buildingCache.set(cacheKey, entry);
      } else {
        const maxBuildingBakes = this.isMobilePerfMode ? 2 : 4;
        if (this.buildingBakesThisFrame < maxBuildingBakes) {
          this.buildingBakesThisFrame++;
          const maxBuildingCache = this.isMobilePerfMode ? 32 : 64;
          while (this.buildingCache.size >= maxBuildingCache) {
            const oldestKey = this.buildingCache.keys().next().value;
            if (oldestKey === undefined) break;
            this.releaseCanvas(this.buildingCache.get(oldestKey)?.canvas);
            this.buildingCache.delete(oldestKey);
          }
          const padLeft = Math.ceil(skewX + 20);
          const padTop = Math.ceil(extH + 34);
          const padRight = 20;
          const padBottom = 20;
          const off = document.createElement('canvas');
          off.width = Math.max(1, Math.ceil(bw + padLeft + padRight));
          off.height = Math.max(1, Math.ceil(bh + padTop + padBottom));
          const bctx = off.getContext('2d');
          if (bctx) {
            bctx.translate(-bx + padLeft, -by + padTop);
            this.renderBuilding3DDirect(bctx, o, 0, undefined);
            entry = { canvas: off, padLeft, padTop };
            this.buildingCache.set(cacheKey, entry);
          }
        }
      }

      if (entry) {
        if (options?.fadeBehindPlayer) {
          ctx.save();
          ctx.globalAlpha = 0.4;
          ctx.drawImage(entry.canvas, bx - entry.padLeft, by - entry.padTop);
          ctx.restore();
        } else {
          ctx.drawImage(entry.canvas, bx - entry.padLeft, by - entry.padTop);
        }
        return;
      }
    }

    this.renderBuilding3DDirect(ctx, o, time, options);
  }

  private renderBuilding3DDirect(
    ctx: CanvasRenderingContext2D,
    o: RectObstacle,
    time: number,
    options?: {
      fadeBehindPlayer?: boolean;
      highlightSafeHouse?: boolean;
      isRestingHere?: boolean;
      camX?: number;
      camY?: number;
    }
  ): void {
    const S = WORLD_PERSPECTIVE_Y;
    const bx = o.x;
    const by = o.y * S;
    const bw = o.w;
    const bh = o.h * S;

    const persp = computeBuildingPerspective3D(o, options?.camX, options?.camY);
    const { extH, perspX, visExtH, rx, ry, showRightWall, showLeftWall } = persp;
    const fastMode = this.isMobilePerfMode;

    const isSafe = Boolean(o.isSafeHouse);
    const arch = o.architecture ?? 'apartment';
    const roofPalettes = ['#282d33', '#322b26', '#253029', '#352b29'];
    const trimPalettes = ['#525861', '#5f5448', '#48564d', '#5c4b46'];
    const facadePalettes = ['#48413a', '#553f35', '#3e484e', '#4f483d'];
    const eastSidePalettes = ['#23201c', '#2b201a', '#1e2428', '#28241e'];
    const westSidePalettes = ['#585048', '#664d41', '#4d5860', '#5e564a'];

    let roofColor = isSafe ? '#1f4f47' : roofPalettes[o.roofTone % roofPalettes.length];
    let trimColor = isSafe ? '#439683' : trimPalettes[o.roofTone % trimPalettes.length];
    let facadeColor = isSafe ? '#1f4b42' : facadePalettes[o.variant % facadePalettes.length];
    let eastSideColor = isSafe ? '#112a25' : eastSidePalettes[o.variant % eastSidePalettes.length];
    let westSideColor = isSafe ? '#2a6357' : westSidePalettes[o.variant % westSidePalettes.length];

    if (!isSafe) {
      if (arch === 'foundry_hall' || arch === 'smelter_vat') {
        roofColor = '#2f221d';
        trimColor = '#73513d';
        facadeColor = '#462e24';
        eastSideColor = '#221510';
        westSideColor = '#593b2e';
      } else if (arch === 'container') {
        const base = o.accentColor || '#b83b2e';
        roofColor = base;
        trimColor = '#20262b';
        facadeColor = base;
        eastSideColor = '#1b2024';
        westSideColor = base;
      } else if (arch === 'harbor_warehouse') {
        roofColor = '#29403d';
        trimColor = '#547f77';
        facadeColor = '#2f4544';
        eastSideColor = '#182524';
        westSideColor = '#3c5756';
      } else if (arch === 'arctic_dome' || arch === 'ice_bunker') {
        roofColor = '#d8eaf7';
        trimColor = '#9ac5e3';
        facadeColor = '#7596b2';
        eastSideColor = '#3f576c';
        westSideColor = '#93b4cf';
      } else if (arch === 'desert_ruin' || arch === 'sand_bunker') {
        roofColor = '#a87046';
        trimColor = '#d49a68';
        facadeColor = '#945c36';
        eastSideColor = '#56321a';
        westSideColor = '#b37449';
      } else if (arch === 'obsidian_bastion' || arch === 'lava_tower') {
        roofColor = '#1f151c';
        trimColor = '#4f2b37';
        facadeColor = '#261820';
        eastSideColor = '#110a0e';
        westSideColor = '#36222e';
      } else if (arch === 'jungle_banyan') {
        roofColor = '#266130';
        trimColor = '#47994b';
        facadeColor = '#523b26';
        eastSideColor = '#2b1e12';
        westSideColor = '#664a30';
      } else if (arch === 'jungle_temple') {
        roofColor = '#526149';
        trimColor = '#7f946f';
        facadeColor = '#5e6b54';
        eastSideColor = '#32392c';
        westSideColor = '#738267';
      } else if (arch === 'swamp_shack') {
        roofColor = '#374535';
        trimColor = '#66533c';
        facadeColor = '#54402b';
        eastSideColor = '#2a1f15';
        westSideColor = '#695138';
      } else if (arch === 'cypress_mound') {
        roofColor = '#1d4f41';
        trimColor = '#35785f';
        facadeColor = '#3d3326';
        eastSideColor = '#1f1912';
        westSideColor = '#4f4232';
      } else if (arch === 'temple_obelisk' || arch === 'pharaoh_sanctum') {
        roofColor = '#c49958';
        trimColor = '#f5da84';
        facadeColor = '#b3894c';
        eastSideColor = '#6e5228';
        westSideColor = '#d1a460';
      } else if (arch === 'cavern_stalagmite') {
        roofColor = '#323757';
        trimColor = '#576091';
        facadeColor = '#2a2e4a';
        eastSideColor = '#151728';
        westSideColor = '#3c4269';
      } else if (arch === 'crystal_spire') {
        roofColor = o.accentColor || '#68e8ff';
        trimColor = '#dab3ff';
        facadeColor = '#42317a';
        eastSideColor = '#201645';
        westSideColor = '#5a44a3';
      } else if (arch === 'meteor_monolith') {
        roofColor = '#30204c';
        trimColor = '#ed6eff';
        facadeColor = '#24183b';
        eastSideColor = '#110a20';
        westSideColor = '#362457';
      } else if (arch === 'alien_hive') {
        roofColor = '#30244a';
        trimColor = '#68f2ff';
        facadeColor = '#3b2654';
        eastSideColor = '#1b102b';
        westSideColor = '#4f3470';
      }
    }

    const wallOverlay =
      !fastMode &&
      (isSafe || arch === 'ice_bunker' || arch === 'arctic_dome' || arch === 'foundry_hall' || o.variant % 2 === 0
        ? this.concreteOverlayPattern
        : this.brickOverlayPattern);

    // Helper: draw perspective-mapped 3D side wall (East when perspX < 0, West when perspX > 0)
    const drawSideWall = (isLeft: boolean) => {
      const wallBaseX = isLeft ? bx : bx + bw;
      const wallRoofX = isLeft ? rx : rx + bw;
      const baseColor = isLeft ? westSideColor : eastSideColor;
      const minWallX = Math.min(wallBaseX, wallRoofX);
      const wallSpanX = Math.abs(wallRoofX - wallBaseX);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wallBaseX, by);
      ctx.lineTo(wallBaseX, by + bh);
      ctx.lineTo(wallRoofX, ry + bh);
      ctx.lineTo(wallRoofX, ry);
      ctx.closePath();
      ctx.fillStyle = baseColor;
      ctx.fill();
      ctx.clip();

      if (wallOverlay && arch !== 'container') {
        ctx.fillStyle = wallOverlay;
        ctx.fillRect(minWallX - 2, ry - 2, wallSpanX + 4, bh + visExtH + 4);
      }

      if (!fastMode) {
        const sideGrad = ctx.createLinearGradient(0, ry, 0, by + bh);
        if (isLeft) {
          sideGrad.addColorStop(0, 'rgba(215, 232, 250, 0.16)');
          sideGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.04)');
          sideGrad.addColorStop(1, 'rgba(6, 9, 13, 0.42)');
        } else {
          sideGrad.addColorStop(0, 'rgba(95, 120, 150, 0.06)');
          sideGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.14)');
          sideGrad.addColorStop(1, 'rgba(4, 6, 9, 0.56)');
        }
        ctx.fillStyle = sideGrad;
        ctx.fillRect(minWallX - 2, ry - 2, wallSpanX + 4, bh + visExtH + 4);
      } else if (!isLeft) {
        ctx.fillStyle = 'rgba(4, 6, 9, 0.24)';
        ctx.fillRect(minWallX - 2, ry - 2, wallSpanX + 4, bh + visExtH + 4);
      }

      // Perspective-sheared 3D side wall windows / architectural grooves when wide enough to read crisply
      if (wallSpanX >= 10) {
        const sRows = Math.max(1, Math.min(4, o.floors));
        if (arch === 'apartment' || arch === 'harbor_warehouse' || isSafe) {
          const depthCols = Math.max(1, Math.min(3, Math.floor(bh / 36)));
          for (let r = 0; r < sRows; r++) {
            const ft = (r + 0.65) / (sRows + 0.5);
            const wx0 = wallBaseX + perspX * ft;
            const wyBase = by - visExtH * ft;
            for (let dc = 0; dc < depthCols; dc++) {
              const df = (dc + 0.35) / (depthCols + 0.25);
              const wy0 = wyBase + bh * df;
              const wh = Math.min(13, bh / (depthCols + 1) * 0.55);
              const ww = Math.max(3, Math.min(11, wallSpanX * 0.28));
              const wHash = o.variant + r * 5 + dc * 3;
              ctx.fillStyle = isSafe
                ? '#34a386'
                : wHash % 5 === 0
                  ? 'rgba(206, 140, 58, 0.72)'
                  : '#11171f';
              ctx.beginPath();
              ctx.moveTo(wx0, wy0);
              ctx.lineTo(wx0 + (isLeft ? ww : -ww), wy0 - visExtH * (ww / Math.max(1, wallSpanX)) * 0.85);
              ctx.lineTo(wx0 + (isLeft ? ww : -ww), wy0 + wh - visExtH * (ww / Math.max(1, wallSpanX)) * 0.85);
              ctx.lineTo(wx0, wy0 + wh);
              ctx.closePath();
              ctx.fill();
            }
          }
        } else if (arch === 'obsidian_bastion' || arch === 'lava_tower' || arch === 'foundry_hall' || arch === 'smelter_vat') {
          ctx.strokeStyle =
            arch === 'obsidian_bastion' || arch === 'lava_tower'
              ? 'rgba(255, 76, 44, 0.72)'
              : 'rgba(255, 134, 48, 0.62)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(wallBaseX, by + bh * 0.5);
          ctx.lineTo(wallRoofX, ry + bh * 0.5);
          ctx.stroke();
        } else if (arch === 'temple_obelisk' || arch === 'pharaoh_sanctum') {
          ctx.strokeStyle = 'rgba(245, 204, 92, 0.65)';
          ctx.lineWidth = 2.5;
          const ft = 0.72;
          ctx.beginPath();
          ctx.moveTo(wallBaseX + perspX * ft, by - visExtH * ft);
          ctx.lineTo(wallBaseX + perspX * ft, by + bh - visExtH * ft);
          ctx.stroke();
        } else if (arch === 'crystal_spire' || arch === 'meteor_monolith' || arch === 'alien_hive') {
          ctx.strokeStyle =
            arch === 'meteor_monolith' ? 'rgba(244, 98, 255, 0.65)' : 'rgba(104, 244, 255, 0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(wallBaseX, by + bh * 0.35);
          ctx.lineTo(wallRoofX, ry + bh * 0.35);
          ctx.moveTo(wallBaseX, by + bh * 0.72);
          ctx.lineTo(wallRoofX, ry + bh * 0.72);
          ctx.stroke();
        }
      }

      // Cast underside shadow directly under the overhanging 3D roof cornice
      ctx.fillStyle = 'rgba(4, 6, 9, 0.48)';
      ctx.beginPath();
      ctx.moveTo(wallRoofX, ry);
      ctx.lineTo(wallRoofX, ry + bh);
      ctx.lineTo(wallRoofX - perspX * 0.11, ry + bh + visExtH * 0.11);
      ctx.lineTo(wallRoofX - perspX * 0.11, ry + visExtH * 0.11);
      ctx.closePath();
      ctx.fill();

      // Ground damp plinth along bottom of side wall
      ctx.fillStyle = 'rgba(6, 8, 11, 0.45)';
      ctx.beginPath();
      ctx.moveTo(wallBaseX, by);
      ctx.lineTo(wallBaseX, by + bh);
      ctx.lineTo(wallBaseX + perspX * 0.12, by + bh - visExtH * 0.12);
      ctx.lineTo(wallBaseX + perspX * 0.12, by - visExtH * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Crisp architectural outline
      ctx.beginPath();
      ctx.moveTo(wallBaseX, by);
      ctx.lineTo(wallBaseX, by + bh);
      ctx.lineTo(wallRoofX, ry + bh);
      ctx.lineTo(wallRoofX, ry);
      ctx.closePath();
      ctx.strokeStyle = '#0c0e12';
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    ctx.save();
    if (options?.fadeBehindPlayer) {
      ctx.globalAlpha = 0.4;
    }

    // 1. Visible 3D Side Wall (East when building is left of camera; Sunlit West when right of camera)
    if (showRightWall) {
      drawSideWall(false);
    }
    if (showLeftWall) {
      drawSideWall(true);
    }

    // 2. South (Front) 3D Facade Wall
    const minFrontX = Math.min(bx, rx);
    const maxFrontX = Math.max(bx + bw, rx + bw);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(rx + bw, ry + bh);
    ctx.lineTo(rx, ry + bh);
    ctx.closePath();
    ctx.fillStyle = facadeColor;
    ctx.fill();
    ctx.clip();
    if (wallOverlay && arch !== 'container') {
      ctx.fillStyle = wallOverlay;
      ctx.fillRect(minFrontX - 2, ry + bh - 2, maxFrontX - minFrontX + 4, visExtH + 4);
    }
    if (!fastMode) {
      const facadeGrad = ctx.createLinearGradient(0, ry + bh, 0, by + bh);
      facadeGrad.addColorStop(0, isSafe ? 'rgba(136, 236, 208, 0.18)' : 'rgba(165, 190, 218, 0.14)');
      facadeGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.04)');
      facadeGrad.addColorStop(1, 'rgba(6, 8, 12, 0.56)');
      ctx.fillStyle = facadeGrad;
      ctx.fillRect(minFrontX - 2, ry + bh - 2, maxFrontX - minFrontX + 4, visExtH + 4);
    }

    // Architecture-specific front facade detailing (interpolated dynamically with perspX & visExtH)
    if (arch === 'container') {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.lineWidth = 2;
      for (let gx = bx + 8; gx < bx + bw - 6; gx += 10) {
        ctx.beginPath();
        ctx.moveTo(gx, by + bh);
        ctx.lineTo(gx + perspX, ry + bh);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(rx + 6, ry + bh + 4, bw - 12, 3);
    } else if (arch === 'foundry_hall' || arch === 'smelter_vat') {
      ctx.strokeStyle = 'rgba(14, 10, 8, 0.58)';
      ctx.lineWidth = 2.4;
      for (let gx = bx + 20; gx < bx + bw - 14; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, by + bh);
        ctx.lineTo(gx + perspX, ry + bh);
        ctx.stroke();
      }
      const glow = 0.65 + Math.sin(time * 5 + o.x * 0.04) * 0.25;
      ctx.fillStyle = `rgba(255, 118, 36, ${glow})`;
      for (let vx = bx + 14; vx < bx + bw - 24; vx += 30) {
        ctx.fillRect(vx + perspX * 0.48, by + bh - visExtH * 0.48, 16, 7);
      }
    } else if (arch === 'obsidian_bastion' || arch === 'lava_tower') {
      const magmaPulse = 0.72 + Math.sin(time * 4.2 + o.y * 0.05) * 0.24;
      const cols = Math.max(1, Math.floor((bw - 18) / 28));
      const step = (bw - 18) / cols;
      for (let c = 0; c < cols; c++) {
        const baseSx = bx + 12 + c * step;
        ctx.strokeStyle = `rgba(255, 72, 42, ${magmaPulse})`;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(baseSx + perspX * 0.14, by + bh - visExtH * 0.14);
        ctx.lineTo(baseSx + perspX * 0.86, by + bh - visExtH * 0.86);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 212, 108, ${magmaPulse * 0.85})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    } else if (arch === 'arctic_dome' || arch === 'ice_bunker') {
      ctx.fillStyle = 'rgba(228, 246, 255, 0.38)';
      ctx.fillRect(rx, ry + bh, bw, 7);
      const wCols = Math.max(2, Math.floor((bw - 24) / 34));
      const wStep = (bw - 24) / wCols;
      for (let c = 0; c < wCols; c++) {
        const wx = bx + 14 + c * wStep + perspX * 0.54;
        const wy = by + bh - visExtH * 0.54;
        ctx.fillStyle = '#0e1d29';
        ctx.fillRect(wx - 2, wy - 2, 20, 12);
        ctx.fillStyle = '#6ae3ff';
        ctx.fillRect(wx, wy, 16, 8);
      }
    } else if (arch === 'desert_ruin' || arch === 'sand_bunker') {
      ctx.strokeStyle = 'rgba(54, 28, 14, 0.48)';
      ctx.lineWidth = 1.5;
      for (let row = 1; row <= 3; row++) {
        const t = row / 4;
        ctx.beginPath();
        ctx.moveTo(bx + perspX * t, by + bh - visExtH * t);
        ctx.lineTo(bx + bw + perspX * t, by + bh - visExtH * t);
        ctx.stroke();
      }
      ctx.fillStyle = '#26140b';
      const slits = Math.max(1, Math.floor((bw - 20) / 32));
      for (let s = 0; s < slits; s++) {
        const sx = bx + 14 + s * 32 + perspX * 0.5;
        ctx.fillRect(sx, by + bh - visExtH * 0.52, 14, 12);
      }
    } else if (arch === 'jungle_banyan' || arch === 'cypress_mound') {
      ctx.strokeStyle = 'rgba(24, 16, 10, 0.6)';
      ctx.lineWidth = 3.2;
      for (let gx = bx + 12; gx < bx + bw - 8; gx += 16) {
        ctx.beginPath();
        ctx.moveTo(gx, by + bh);
        ctx.quadraticCurveTo(gx + perspX * 0.45 + 6, by + bh - visExtH * 0.5, gx + perspX, ry + bh);
        ctx.stroke();
      }
      ctx.strokeStyle = arch === 'jungle_banyan' ? '#49ad52' : '#4fa88f';
      ctx.lineWidth = 2.4;
      for (let vx = rx + 10; vx < rx + bw - 10; vx += 18) {
        ctx.beginPath();
        ctx.moveTo(vx, ry + bh);
        ctx.lineTo(vx + Math.sin(vx) * 4, ry + bh + visExtH * (0.45 + (vx % 3) * 0.14));
        ctx.stroke();
      }
    } else if (arch === 'jungle_temple') {
      ctx.strokeStyle = 'rgba(20, 28, 18, 0.65)';
      ctx.lineWidth = 2.2;
      for (let tier = 1; tier <= 3; tier++) {
        const t = tier / 4;
        ctx.beginPath();
        ctx.moveTo(bx + perspX * t, by + bh - visExtH * t);
        ctx.lineTo(bx + bw + perspX * t, by + bh - visExtH * t);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(78, 158, 72, 0.48)';
      ctx.fillRect(rx + 6, ry + bh, bw * 0.42, 16);
      ctx.fillRect(rx + bw * 0.62, ry + bh + 6, bw * 0.28, 20);
    } else if (arch === 'swamp_shack') {
      ctx.fillStyle = '#1b140d';
      ctx.fillRect(bx + 6, by + bh - 20, 8, 20);
      ctx.fillRect(bx + bw - 14, by + bh - 20, 8, 20);
      ctx.strokeStyle = 'rgba(22, 14, 8, 0.55)';
      ctx.lineWidth = 1.6;
      for (let row = 1; row <= 5; row++) {
        const t = 0.25 + (row / 6) * 0.7;
        ctx.beginPath();
        ctx.moveTo(bx + perspX * t, by + bh - visExtH * t);
        ctx.lineTo(bx + bw + perspX * t, by + bh - visExtH * t);
        ctx.stroke();
      }
      ctx.fillStyle = '#6cf7eb';
      ctx.fillRect(bx + bw * 0.5 - 9 + perspX * 0.56, by + bh - visExtH * 0.56, 18, 13);
    } else if (arch === 'temple_obelisk' || arch === 'pharaoh_sanctum') {
      ctx.fillStyle = '#f5ca5c';
      ctx.fillRect(rx + 4, ry + bh + 7, bw - 8, 4.5);
      ctx.fillRect(bx + perspX * 0.35 + 6, by + bh - visExtH * 0.35, bw - 12, 3.5);
      ctx.strokeStyle = 'rgba(68, 42, 16, 0.58)';
      ctx.lineWidth = 2.2;
      for (let col = bx + 16; col < bx + bw - 12; col += 22) {
        ctx.beginPath();
        ctx.moveTo(col, by + bh);
        ctx.lineTo(col + perspX, ry + bh);
        ctx.stroke();
      }
    } else if (arch === 'cavern_stalagmite' || arch === 'crystal_spire') {
      ctx.strokeStyle = arch === 'crystal_spire' ? 'rgba(138, 248, 255, 0.72)' : 'rgba(164, 104, 255, 0.56)';
      ctx.lineWidth = 2.2;
      for (let fx = bx + 14; fx < bx + bw - 10; fx += 20) {
        ctx.beginPath();
        ctx.moveTo(fx, by + bh - 4);
        ctx.lineTo(fx + perspX * 0.55 + 4, by + bh - visExtH * 0.55);
        ctx.lineTo(fx + perspX, ry + bh + 4);
        ctx.stroke();
      }
    } else if (arch === 'meteor_monolith' || arch === 'alien_hive') {
      const pulse = 0.65 + Math.sin(time * 4.5 + o.x * 0.05) * 0.3;
      ctx.strokeStyle = arch === 'meteor_monolith' ? `rgba(244, 96, 255, ${pulse})` : `rgba(88, 244, 255, ${pulse})`;
      ctx.lineWidth = 2.6;
      for (let gx = bx + 14; gx < bx + bw - 12; gx += 22) {
        ctx.beginPath();
        ctx.moveTo(gx, by + bh - 6);
        ctx.lineTo(gx + perspX, ry + bh + 8);
        ctx.stroke();
      }
    }

    // Overhanging 3D cornice drop shadow across top of South front facade
    ctx.fillStyle = 'rgba(5, 7, 10, 0.44)';
    ctx.beginPath();
    ctx.moveTo(rx, ry + bh);
    ctx.lineTo(rx + bw, ry + bh);
    ctx.lineTo(rx + bw - perspX * 0.09, ry + bh + Math.min(10, visExtH * 0.1));
    ctx.lineTo(rx - perspX * 0.09, ry + bh + Math.min(10, visExtH * 0.1));
    ctx.closePath();
    ctx.fill();

    // Horizontal concrete story floor-slab belt ledges for unmistakable multi-story 3D relief
    if (arch === 'apartment' || arch === 'harbor_warehouse' || isSafe) {
      const ledges = Math.max(1, o.floors);
      ctx.strokeStyle = isSafe ? 'rgba(92, 184, 158, 0.35)' : 'rgba(220, 215, 205, 0.16)';
      ctx.lineWidth = 2;
      for (let l = 1; l <= ledges; l++) {
        const lt = l / (ledges + 0.55);
        ctx.beginPath();
        ctx.moveTo(bx + perspX * lt, by + bh - visExtH * lt);
        ctx.lineTo(bx + bw + perspX * lt, by + bh - visExtH * lt);
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(rx + bw, ry + bh);
    ctx.lineTo(rx, ry + bh);
    ctx.closePath();
    ctx.strokeStyle = '#0c0e12';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crisp 3D vertical corner rim highlight where sunlit wall meets darker wall
    ctx.strokeStyle = isSafe ? 'rgba(155, 250, 224, 0.38)' : 'rgba(235, 240, 248, 0.24)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (showRightWall) {
      ctx.moveTo(bx + bw, by + bh);
      ctx.lineTo(rx + bw, ry + bh);
    } else if (showLeftWall) {
      ctx.moveTo(bx, by + bh);
      ctx.lineTo(rx, ry + bh);
    }
    ctx.stroke();

    // Ground damp plinth along bottom edge
    ctx.fillStyle = 'rgba(7, 9, 12, 0.5)';
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx + bw + perspX * 0.12, by + bh - visExtH * 0.12);
    ctx.lineTo(bx + perspX * 0.12, by + bh - visExtH * 0.12);
    ctx.closePath();
    ctx.fill();

    // Classic apartment/warehouse multi-story windows (recessed with 3D sill & top lintel shadow)
    if (arch === 'apartment' || arch === 'harbor_warehouse' || isSafe) {
      const winCols = Math.max(2, Math.floor((bw - 24) / 34));
      const winStep = (bw - 24) / winCols;
      const rows = Math.max(1, o.floors);

      for (let row = 0; row < rows; row++) {
        const t = (row + 0.72) / (rows + 0.55);
        const rowOffsetX = perspX * t;
        const rowY = by + bh - visExtH * t;

        for (let col = 0; col < winCols; col++) {
          if (row === 0 && col === Math.floor(winCols / 2)) continue;
          const wx = Math.round(bx + 15 + col * winStep + rowOffsetX);
          const wy = Math.round(rowY - 8);
          const ww = 16;
          const wh = 17;

          // Deep recessed window box + 3D projecting stone sill
          ctx.fillStyle = '#0a0d11';
          ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = isSafe ? '#5ec2a8' : '#736c62';
          ctx.fillRect(wx - 2, wy + wh, ww + 4, 3);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.fillRect(wx - 1.5, wy + wh + 3, ww + 3, 2);

          const winHash = o.variant + row * 3 + col * 5;
          if (isSafe) {
            ctx.fillStyle = '#3ab091';
            ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
            ctx.fillStyle = 'rgba(195, 255, 236, 0.75)';
            ctx.fillRect(wx + 3, wy + 3, 4, 7);
          } else if (arch === 'harbor_warehouse') {
            ctx.fillStyle = '#255248';
            ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
            ctx.fillStyle = 'rgba(120, 240, 175, 0.36)';
            ctx.fillRect(wx + 3, wy + 3, ww - 6, 4);
          } else if (winHash % 6 === 0) {
            const flick = 0.68 + Math.sin(time * 5.8 + o.x * 0.1 + row * 2 + col * 3) * 0.24;
            ctx.fillStyle = `rgba(218, 148, 62, ${flick})`;
            ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
          } else if (winHash % 3 === 0) {
            ctx.fillStyle = '#14191f';
            ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
            ctx.fillStyle = '#5c422c';
            ctx.fillRect(wx - 1, wy + 3, ww + 2, 3);
            ctx.fillRect(wx - 1, wy + wh - 6, ww + 2, 3);
          } else {
            ctx.fillStyle = '#141e27';
            ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
            ctx.fillStyle = 'rgba(148, 194, 224, 0.16)';
            ctx.fillRect(wx + 3, wy + 3, 4, wh - 6);
          }
        }
      }
    }

    // Ground-floor recessed entrance doorway with 3D awning canopy
    const noDoorArch =
      arch === 'container' ||
      arch === 'smelter_vat' ||
      arch === 'jungle_banyan' ||
      arch === 'cypress_mound' ||
      arch === 'temple_obelisk' ||
      arch === 'cavern_stalagmite' ||
      arch === 'crystal_spire' ||
      arch === 'meteor_monolith' ||
      arch === 'alien_hive';
    if (!noDoorArch || isSafe) {
      const doorX = Math.round(bx + bw * 0.5 - 11);
      const doorY = Math.round(by + bh - 26);
      ctx.fillStyle = '#0b0e11';
      ctx.fillRect(doorX - 3, doorY - 4, 28, 30);
      ctx.fillStyle = isSafe ? '#2e806b' : '#33261d';
      ctx.fillRect(doorX, doorY, 22, 26);
      // 3D overhanging door awning
      ctx.fillStyle = isSafe ? '#5ec2a8' : '#686259';
      ctx.fillRect(doorX - 5, doorY - 6, 32, 4.5);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(doorX - 4, doorY - 1.5, 30, 3);
      if (isSafe) {
        ctx.fillStyle = '#a4ffe5';
        ctx.fillRect(doorX + 5, doorY + 4, 12, 8);
        const spill = ctx.createRadialGradient(doorX + 11, by + bh + 4, 2, doorX + 11, by + bh + 4, 42);
        spill.addColorStop(0, 'rgba(92, 232, 194, 0.3)');
        spill.addColorStop(1, 'rgba(92, 232, 194, 0)');
        ctx.fillStyle = spill;
        ctx.beginPath();
        ctx.ellipse(doorX + 11, by + bh + 5, 42, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // External galvanized steel climb ladder on Safe-House front wall (dynamically tracks perspX!)
    if (isSafe) {
      const ladBotX = bx + bw - 24;
      const ladBotY = by + bh - 2;
      const ladTopX = rx + bw - 24;
      const ladTopY = ry + bh;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.46)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ladBotX - 2, ladBotY);
      ctx.lineTo(ladTopX - 2, ladTopY);
      ctx.moveTo(ladBotX + 8, ladBotY);
      ctx.lineTo(ladTopX + 8, ladTopY);
      ctx.stroke();

      ctx.strokeStyle = '#cfe0dc';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ladBotX - 5, ladBotY);
      ctx.lineTo(ladTopX - 5, ladTopY);
      ctx.moveTo(ladBotX + 5, ladBotY);
      ctx.lineTo(ladTopX + 5, ladTopY);
      const rungs = 9;
      for (let r = 1; r <= rungs; r++) {
        const f = r / (rungs + 1);
        const rxp = ladBotX + (ladTopX - ladBotX) * f;
        const ryp = ladBotY + (ladTopY - ladBotY) * f;
        ctx.moveTo(rxp - 5, ryp);
        ctx.lineTo(rxp + 5, ryp);
      }
      ctx.stroke();
    }

    // 3. Elevated 3D Roof Deck with Overhanging Cornice Rim & Recessed Parapet Walls
    ctx.fillStyle = '#0b0e12';
    ctx.fillRect(rx - 3, ry - 3, bw + 6, bh + 6);
    ctx.fillStyle = trimColor;
    ctx.fillRect(rx - 1, ry - 1, bw + 2, bh + 2);
    // Sunlit top-left cornice bevel highlight
    ctx.fillStyle = isSafe ? 'rgba(175, 252, 232, 0.38)' : 'rgba(232, 240, 250, 0.24)';
    ctx.fillRect(rx - 1, ry - 1, bw + 2, 2.5);
    ctx.fillRect(rx - 1, ry - 1, 2.5, bh + 2);
    // Shaded bottom-right cornice rim
    ctx.fillStyle = 'rgba(6, 8, 11, 0.42)';
    ctx.fillRect(rx - 1, ry + bh - 1.5, bw + 2, 2.5);
    ctx.fillRect(rx + bw - 1.5, ry - 1, 2.5, bh + 2);

    ctx.fillStyle = roofColor;
    ctx.fillRect(rx + 6, ry + 6, bw - 12, bh - 12);
    if (this.roofTarOverlayPattern && arch === 'apartment' && !this.lowEffectsMode) {
      ctx.fillStyle = this.roofTarOverlayPattern;
      ctx.fillRect(rx + 7, ry + 7, bw - 14, bh - 14);
    }

    // Recessed 3D inner parapet wall shadow (top & left interior walls) + sunlit inner catchlight (bottom & right)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.fillRect(rx + 6, ry + 6, bw - 12, 6);
    ctx.fillRect(rx + 6, ry + 6, 6, bh - 12);
    ctx.fillStyle = 'rgba(225, 235, 245, 0.11)';
    ctx.fillRect(rx + 8, ry + bh - 8, bw - 14, 2);
    ctx.fillRect(rx + bw - 8, ry + 8, 2, bh - 14);

    const padCx = rx + bw * 0.5;
    const padCy = ry + bh * 0.5;
    // Perspective micro-shift for 3D rooftop sub-structures (water towers, penthouses, antennas)
    const propSkewX = perspX * 0.22;

    if (isSafe) {
      const pulse = this.lowEffectsMode ? 0.8 : 0.65 + Math.sin(time * 3.6) * 0.35;
      ctx.strokeStyle =
        options?.highlightSafeHouse || options?.isRestingHere
          ? `rgba(102, 217, 195, ${0.8 + pulse * 0.2})`
          : 'rgba(102, 217, 195, 0.68)';
      ctx.lineWidth = options?.highlightSafeHouse ? 2.8 : 2;
      ctx.strokeRect(rx + 12, ry + 12, bw - 24, bh - 24);

      ctx.fillStyle = 'rgba(102, 217, 195, 0.34)';
      ctx.fillRect(padCx - 16, padCy - 5, 32, 10);
      ctx.fillRect(padCx - 5, padCy - 16, 10, 32);

      // 4 elevated 3D corner helipad beacon stanchions
      const corners = [
        { x: rx + 11, y: ry + 11 },
        { x: rx + bw - 11, y: ry + 11 },
        { x: rx + 11, y: ry + bh - 11 },
        { x: rx + bw - 11, y: ry + bh - 11 },
      ];
      for (const c of corners) {
        ctx.fillStyle = '#0e1a18';
        ctx.fillRect(c.x - 2, c.y - 8, 4, 9);
        ctx.fillStyle = `rgba(102, 217, 195, ${0.7 + pulse * 0.3})`;
        ctx.beginPath();
        ctx.arc(c.x + propSkewX * 0.15, c.y - 9, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!this.lowEffectsMode) {
        const roofGlow = ctx.createRadialGradient(padCx, padCy, 4, padCx, padCy, Math.max(bw, bh) * 0.48);
        roofGlow.addColorStop(0, `rgba(102, 217, 195, ${0.18 + pulse * 0.1})`);
        roofGlow.addColorStop(1, 'rgba(102, 217, 195, 0)');
        ctx.fillStyle = roofGlow;
        ctx.fillRect(rx + 6, ry + 6, bw - 12, bh - 12);
      }

      const safeLabel = getGameMapSpec(this.mapId).safeHouseLabelTr || 'MOLA ÇATISI';
      ctx.font = '700 12px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#071713';
      ctx.fillText(safeLabel, padCx + 1, ry + bh - 11);
      ctx.fillStyle = '#9efce2';
      ctx.fillText(safeLabel, padCx, ry + bh - 12);

      if (options?.highlightSafeHouse && !options?.isRestingHere) {
        ctx.strokeStyle = `rgba(112, 245, 208, ${0.5 + pulse * 0.45})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(bx + bw * 0.5, by + bh + 12, 36, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (arch === 'container') {
      const horiz = bw >= bh;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.lineWidth = 2;
      if (horiz) {
        for (let cxr = rx + 10; cxr < rx + bw - 8; cxr += 10) {
          ctx.beginPath();
          ctx.moveTo(cxr, ry + 5);
          ctx.lineTo(cxr, ry + bh - 5);
          ctx.stroke();
        }
      } else {
        for (let cyr = ry + 10; cyr < ry + bh - 8; cyr += 10) {
          ctx.beginPath();
          ctx.moveTo(rx + 5, cyr);
          ctx.lineTo(rx + bw - 5, cyr);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#181d22';
      ctx.fillRect(rx + 2, ry + 2, 7, 7);
      ctx.fillRect(rx + bw - 9, ry + 2, 7, 7);
      ctx.fillRect(rx + 2, ry + bh - 9, 7, 7);
      ctx.fillRect(rx + bw - 9, ry + bh - 9, 7, 7);
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.textAlign = 'center';
      ctx.fillText(`KARGO-${(Math.abs(Math.round(o.x)) % 89) + 10}`, padCx, padCy + 3);
    } else if (arch === 'smelter_vat') {
      const vatR = Math.min(bw, bh) * 0.35;
      const pulse = 0.8 + Math.sin(time * 4.5 + o.x * 0.08) * 0.2;
      ctx.fillStyle = '#140e0a';
      ctx.beginPath();
      ctx.arc(padCx + 3, padCy + 3, vatR + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b2920';
      ctx.beginPath();
      ctx.arc(padCx, padCy - 5, vatR + 5, 0, Math.PI * 2);
      ctx.fill();
      const lavaGrad = ctx.createRadialGradient(padCx, padCy - 5, 2, padCx, padCy - 5, vatR);
      lavaGrad.addColorStop(0, '#fff29c');
      lavaGrad.addColorStop(0.55, `rgba(255, 118, 28, ${pulse})`);
      lavaGrad.addColorStop(1, '#7a1f0b');
      ctx.fillStyle = lavaGrad;
      ctx.beginPath();
      ctx.arc(padCx, padCy - 5, vatR, 0, Math.PI * 2);
      ctx.fill();
    } else if (arch === 'foundry_hall') {
      ctx.fillStyle = '#4f3a2e';
      ctx.fillRect(rx + 10, padCy - 5, bw - 20, 10);
      ctx.fillStyle = '#c98a22';
      ctx.fillRect(rx + 12, padCy - 2, bw - 24, 4);
      // Tall 3D cylindrical twin smokestacks rising above foundry roof
      for (const sx of [rx + 24, rx + bw - 26]) {
        const sy = ry + 24;
        ctx.fillStyle = 'rgba(4, 6, 9, 0.45)';
        ctx.beginPath();
        ctx.ellipse(sx + 10, sy + 5, 12, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#291f1a';
        ctx.fillRect(sx - 10, sy - 22, 20, 24);
        ctx.fillStyle = '#4a3830';
        ctx.fillRect(sx - 10, sy - 22, 8, 24);
        ctx.fillStyle = '#120e0c';
        ctx.beginPath();
        ctx.ellipse(sx + propSkewX * 0.25, sy - 22, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff7b2e';
        ctx.beginPath();
        ctx.ellipse(sx + propSkewX * 0.25, sy - 22, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === 'harbor_warehouse') {
      for (let sy = ry + 14; sy < ry + bh - 16; sy += 24) {
        ctx.fillStyle = '#172825';
        ctx.fillRect(rx + 14, sy + 4, bw - 28, 9);
        ctx.fillStyle = 'rgba(104, 232, 168, 0.26)';
        ctx.fillRect(rx + 14, sy - 2, bw - 28, 8);
        ctx.strokeStyle = '#152421';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx + 14, sy - 2, bw - 28, 8);
      }
    } else if (arch === 'arctic_dome') {
      const domeR = Math.min(bw, bh) * 0.39;
      ctx.fillStyle = 'rgba(6, 14, 24, 0.42)';
      ctx.beginPath();
      ctx.ellipse(padCx + 8, padCy + 5, domeR + 4, domeR * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#25445c';
      ctx.beginPath();
      ctx.arc(padCx, padCy - 6, domeR + 4, 0, Math.PI * 2);
      ctx.fill();
      const domeGrad = ctx.createRadialGradient(padCx - 8, padCy - 14, 3, padCx, padCy - 6, domeR);
      domeGrad.addColorStop(0, '#dcf8ff');
      domeGrad.addColorStop(0.55, '#59bae0');
      domeGrad.addColorStop(1, '#1b4766');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.arc(padCx, padCy - 6, domeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(230, 248, 255, 0.65)';
      ctx.lineWidth = 1.4;
      for (let a = 0; a < 3; a++) {
        const ang = (a * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(padCx - Math.cos(ang) * domeR, padCy - 6 - Math.sin(ang) * domeR);
        ctx.lineTo(padCx + Math.cos(ang) * domeR, padCy - 6 + Math.sin(ang) * domeR);
        ctx.stroke();
      }
      const rAng = time * 1.6 + o.x * 0.03;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(padCx, padCy - 6);
      ctx.lineTo(padCx + Math.cos(rAng) * (domeR * 0.78), padCy - 6 + Math.sin(rAng) * (domeR * 0.78));
      ctx.stroke();
    } else if (arch === 'ice_bunker') {
      ctx.fillStyle = '#e8f4fc';
      ctx.fillRect(rx + 8, ry + 8, bw - 16, 12);
      ctx.fillStyle = 'rgba(8, 18, 28, 0.35)';
      ctx.fillRect(rx + 18, padCy - 3, bw - 28, 22);
      ctx.fillStyle = '#1b3552';
      ctx.fillRect(rx + 14, padCy - 10, bw - 28, 22);
      ctx.strokeStyle = '#6ec8f2';
      ctx.lineWidth = 1;
      for (let sx = rx + 26; sx < rx + bw - 16; sx += 14) {
        ctx.beginPath();
        ctx.moveTo(sx, padCy - 10);
        ctx.lineTo(sx, padCy + 12);
        ctx.stroke();
      }
    } else if (arch === 'desert_ruin' || arch === 'sand_bunker') {
      ctx.fillStyle = '#d9a06a';
      for (let nx = rx + 6; nx < rx + bw - 10; nx += 18) {
        ctx.fillRect(nx, ry, 10, 7);
        ctx.fillRect(nx, ry + bh - 7, 10, 7);
      }
      ctx.fillStyle = 'rgba(22, 10, 4, 0.38)';
      ctx.fillRect(rx + 18, ry + 16, (bw - 24) * 0.58, bh - 24);
      ctx.fillStyle = arch === 'sand_bunker' ? '#6c6848' : '#b85c34';
      ctx.fillRect(rx + 12, ry + 8, (bw - 24) * 0.58, bh - 24);
      ctx.strokeStyle = 'rgba(42, 22, 12, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rx + 12, ry + 8, (bw - 24) * 0.58, bh - 24);
    } else if (arch === 'obsidian_bastion' || arch === 'lava_tower') {
      ctx.fillStyle = '#381e27';
      for (let nx = rx; nx < rx + bw - 8; nx += 16) {
        ctx.fillRect(nx, ry - 4, 9, 9);
        ctx.fillRect(nx, ry + bh - 6, 9, 7);
      }
      const lavaR = Math.min(bw, bh) * (arch === 'lava_tower' ? 0.35 : 0.25);
      const pulse = 0.78 + Math.sin(time * 5 + o.x * 0.06) * 0.22;
      const g = ctx.createRadialGradient(padCx, padCy, 2, padCx, padCy, lavaR * 1.45);
      g.addColorStop(0, '#ffe88a');
      g.addColorStop(0.5, `rgba(255, 68, 36, ${pulse})`);
      g.addColorStop(1, 'rgba(255, 40, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(padCx, padCy, lavaR * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff5738';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 11, ry + 11, bw - 22, bh - 22);
    } else if (arch === 'jungle_banyan' || arch === 'cypress_mound') {
      const isJungle = arch === 'jungle_banyan';
      const deepLeaf = isJungle ? '#123819' : '#0f2b25';
      const baseLeaf = isJungle ? '#1f5728' : '#18453a';
      const midLeaf = isJungle ? '#33853b' : '#286653';
      const hiLeaf = isJungle ? '#5ec252' : '#46997d';
      const rMain = Math.max(bw, bh) * 0.5;
      const lobes = [
        { dx: -rMain * 0.42, dy: -rMain * 0.22, r: rMain * 0.6, col: deepLeaf },
        { dx: rMain * 0.42, dy: -rMain * 0.14, r: rMain * 0.56, col: deepLeaf },
        { dx: 0, dy: rMain * 0.34, r: rMain * 0.58, col: baseLeaf },
        { dx: -rMain * 0.24, dy: -rMain * 0.14, r: rMain * 0.54, col: midLeaf },
        { dx: rMain * 0.24, dy: -rMain * 0.02, r: rMain * 0.5, col: midLeaf },
        { dx: -8 + propSkewX * 0.2, dy: -16, r: rMain * 0.38, col: hiLeaf },
      ];
      for (const lb of lobes) {
        ctx.fillStyle = lb.col;
        ctx.beginPath();
        ctx.arc(padCx + lb.dx, padCy + lb.dy, lb.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (isJungle) {
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(padCx - 16, padCy - 18, 3.4, 0, Math.PI * 2);
        ctx.arc(padCx + 16, padCy + 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (arch === 'jungle_temple') {
      // Multi-tier 3D stepped ziggurat pyramid rising sharply in perspective!
      ctx.fillStyle = '#384231';
      ctx.fillRect(rx + 12, ry + 10, bw - 24, bh - 18);
      ctx.fillStyle = '#5c6b52';
      ctx.fillRect(rx + 12 + propSkewX * 0.15, ry + 2, bw - 24, bh - 24);
      ctx.fillStyle = '#404a38';
      ctx.fillRect(rx + 22 + propSkewX * 0.22, ry + 4, bw - 44, bh - 34);
      ctx.fillStyle = '#7c916c';
      ctx.fillRect(rx + 22 + propSkewX * 0.3, ry - 8, bw - 44, bh - 40);
      ctx.strokeStyle = '#54f0d8';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(padCx + propSkewX * 0.3 - 12, padCy - 16, 24, 18);
    } else if (arch === 'swamp_shack') {
      ctx.fillStyle = '#2a3628';
      ctx.fillRect(rx + 4, ry + 4, bw - 8, bh - 8);
      // 3D pitched gable roof ridge raised upward
      ctx.fillStyle = '#3d4f3a';
      ctx.beginPath();
      ctx.moveTo(rx + 4, ry + 4);
      ctx.lineTo(rx + bw - 4, ry + 4);
      ctx.lineTo(rx + bw - 8 + propSkewX * 0.2, padCy - 10);
      ctx.lineTo(rx + 8 + propSkewX * 0.2, padCy - 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7d6344';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(rx + 6 + propSkewX * 0.2, padCy - 10);
      ctx.lineTo(rx + bw - 6 + propSkewX * 0.2, padCy - 10);
      ctx.stroke();
      ctx.fillStyle = '#74fff4';
      ctx.beginPath();
      ctx.arc(rx + bw - 18, ry + bh - 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (arch === 'temple_obelisk') {
      // Towering 3D golden pyramidion apex lifting upward into 3D space!
      const apexX = padCx + propSkewX * 0.5;
      const apexY = padCy - 24;
      ctx.fillStyle = '#d4a33b';
      ctx.beginPath();
      ctx.moveTo(rx + 6, ry + 6);
      ctx.lineTo(rx + bw - 6, ry + 6);
      ctx.lineTo(rx + bw - 6, ry + bh - 6);
      ctx.lineTo(rx + 6, ry + bh - 6);
      ctx.closePath();
      ctx.fill();
      // Sunlit North-West pyramidion facet
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.moveTo(rx + 6, ry + 6);
      ctx.lineTo(rx + bw - 6, ry + 6);
      ctx.lineTo(apexX, apexY);
      ctx.closePath();
      ctx.fill();
      // West facet
      ctx.fillStyle = '#f2c452';
      ctx.beginPath();
      ctx.moveTo(rx + 6, ry + 6);
      ctx.lineTo(rx + 6, ry + bh - 6);
      ctx.lineTo(apexX, apexY);
      ctx.closePath();
      ctx.fill();
      // Shaded East facet
      ctx.fillStyle = '#9e701c';
      ctx.beginPath();
      ctx.moveTo(rx + bw - 6, ry + 6);
      ctx.lineTo(rx + bw - 6, ry + bh - 6);
      ctx.lineTo(apexX, apexY);
      ctx.closePath();
      ctx.fill();
    } else if (arch === 'pharaoh_sanctum') {
      ctx.strokeStyle = '#f5ca5c';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(rx + 10, ry + 10, bw - 20, bh - 20);
      ctx.fillStyle = '#1b9496';
      ctx.beginPath();
      ctx.arc(padCx, padCy - 3, Math.min(bw, bh) * 0.29, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe588';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else if (arch === 'cavern_stalagmite') {
      const peakX = padCx + propSkewX * 0.4;
      const peakY = ry - 18;
      ctx.fillStyle = '#2c3152';
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(rx + bw - 8, padCy - 4);
      ctx.lineTo(rx + bw - 14, ry + bh - 8);
      ctx.lineTo(rx + 12, ry + bh - 10);
      ctx.lineTo(rx + 8, padCy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4a5282';
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(rx + 8, padCy - 4);
      ctx.lineTo(padCx, padCy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(134, 240, 255, 0.5)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (arch === 'crystal_spire') {
      const col = o.accentColor || '#66efff';
      const tipX = padCx + propSkewX * 0.55;
      const tipY = ry - 28;
      const g = ctx.createRadialGradient(padCx, padCy - 6, 2, padCx, padCy - 6, Math.max(bw, bh) * 0.6);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, col);
      g.addColorStop(1, 'rgba(72, 34, 148, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(padCx, padCy - 6, Math.max(bw, bh) * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(rx + bw - 10, padCy);
      ctx.lineTo(padCx, ry + bh - 6);
      ctx.lineTo(rx + 10, padCy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(rx + 10, padCy);
      ctx.lineTo(padCx, padCy);
      ctx.closePath();
      ctx.fill();
    } else if (arch === 'meteor_monolith') {
      const ringR = Math.min(bw, bh) * 0.42;
      ctx.strokeStyle = '#ff6ef5';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(padCx + propSkewX * 0.35, padCy - 12, ringR, ringR * 0.62, 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#5cf4ff';
      ctx.beginPath();
      ctx.arc(padCx + propSkewX * 0.35, padCy - 12, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (arch === 'alien_hive') {
      const domeR = Math.min(bw, bh) * 0.38;
      const pulse = 0.72 + Math.sin(time * 4.5 + o.x * 0.07) * 0.24;
      const g = ctx.createRadialGradient(padCx, padCy - 6, 3, padCx, padCy - 6, domeR * 1.3);
      g.addColorStop(0, '#c2ffff');
      g.addColorStop(0.45, `rgba(74, 238, 255, ${pulse})`);
      g.addColorStop(1, 'rgba(196, 62, 235, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(padCx, padCy - 6, domeR * 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d45cff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(padCx, padCy - 6, domeR, 0, Math.PI * 2);
      ctx.stroke();
    } else if (bw > 86 && bh > 52) {
      // Upgraded 3D extruded urban rooftop hardware: 3D HVAC unit + Stairwell Penthouse / Water Tower + Antenna Mast!
      // A. 3D Extruded HVAC box with cast shadow & side depth
      const hx = rx + 16;
      const hy = ry + 15;
      const hw = 26;
      const hh = 18;
      const hLift = 9;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(hx + 5, hy + 4, hw + 2, hh + 2);
      ctx.fillStyle = '#2d3238';
      ctx.fillRect(hx, hy + hh - hLift, hw, hLift);
      ctx.fillStyle = '#1b1f24';
      ctx.fillRect(hx + hw, hy - hLift + 2, 4, hh + hLift - 2);
      ctx.fillStyle = '#586069';
      ctx.fillRect(hx, hy - hLift, hw, hh);
      ctx.fillStyle = '#191e23';
      ctx.fillRect(hx + 4, hy - hLift + 3, hw - 8, hh - 6);

      const fanCx = hx + hw * 0.5;
      const fanCy = hy - hLift + hh * 0.5;
      const fanAngle = time * (2.6 + (o.variant % 3) * 0.9) + o.x * 0.05;
      ctx.save();
      ctx.translate(fanCx, fanCy);
      ctx.rotate(fanAngle);
      ctx.strokeStyle = '#8b97a3';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.moveTo(0, -4);
      ctx.lineTo(0, 4);
      ctx.stroke();
      ctx.restore();

      // B. Variant 3D Rooftop Water Tower OR 3D Stairwell Penthouse + Radio Mast
      if (o.variant % 2 === 0 && bw > 110) {
        // Cylindrical wooden 3D Rooftop Water Tower on steel stilts!
        const wtx = rx + bw - 28;
        const wty = ry + 26;
        const topX = wtx + propSkewX * 0.3;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(wtx + 9, wty + 5, 13, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Steel stilts
        ctx.strokeStyle = '#22262b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wtx - 7, wty + 2);
        ctx.lineTo(topX - 6, wty - 10);
        ctx.moveTo(wtx + 7, wty + 2);
        ctx.lineTo(topX + 6, wty - 10);
        ctx.stroke();
        // Cylindrical stave barrel
        ctx.fillStyle = '#5c422c';
        ctx.fillRect(topX - 10, wty - 24, 20, 16);
        ctx.fillStyle = '#7a593d';
        ctx.fillRect(topX - 10, wty - 24, 8, 16);
        // Steel tension hoops
        ctx.fillStyle = '#1f2328';
        ctx.fillRect(topX - 10, wty - 20, 20, 1.5);
        ctx.fillRect(topX - 10, wty - 13, 20, 1.5);
        // Conical pitched roof cap
        ctx.fillStyle = '#3b424a';
        ctx.beginPath();
        ctx.moveTo(topX - 12, wty - 24);
        ctx.lineTo(topX + 12, wty - 24);
        ctx.lineTo(topX, wty - 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5a6470';
        ctx.beginPath();
        ctx.moveTo(topX - 12, wty - 24);
        ctx.lineTo(topX, wty - 24);
        ctx.lineTo(topX, wty - 34);
        ctx.closePath();
        ctx.fill();
      } else {
        // 3D Stairwell Penthouse + Tall Blinking 3D Radio Mast
        const px = rx + bw - 42;
        const py = ry + bh - 26;
        const pLift = 12;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.fillRect(px + 6, py + 4, 24, 14);
        ctx.fillStyle = '#2a302d';
        ctx.fillRect(px, py + 12 - pLift, 24, pLift);
        ctx.fillStyle = '#47524c';
        ctx.fillRect(px, py - pLift, 24, 13);
        ctx.fillStyle = '#191d1b';
        ctx.fillRect(px + 8, py + 3, 7, 9);
        // Tall perspective-leaning radio mast
        const mastBaseX = px + 18;
        const mastBaseY = py - pLift + 4;
        const mastTipX = mastBaseX + propSkewX * 0.45;
        const mastTipY = mastBaseY - 26;
        ctx.strokeStyle = '#9aa5b0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(mastBaseX, mastBaseY);
        ctx.lineTo(mastTipX, mastTipY);
        ctx.stroke();
        if (Math.sin(time * 3.8 + o.y * 0.05) > 0.25) {
          ctx.fillStyle = 'rgba(255, 86, 64, 0.42)';
          ctx.beginPath();
          ctx.arc(mastTipX, mastTipY, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff7b61';
          ctx.beginPath();
          ctx.arc(mastTipX, mastTipY, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  public renderWreckedCar3D(ctx: CanvasRenderingContext2D, o: RectObstacle): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = o.x;
    const y = o.y * S;
    const w = o.w;
    const h = o.h * S;
    const ext = 20;
    const skew = 7;
    const rx = x - skew;
    const ry = y - ext;
    const horiz = o.w > o.h;
    const bodyColors = ['#6e4133', '#465953', '#5c5440'];
    const sideColors = ['#47281e', '#2c3934', '#3b3528'];
    const eastColors = ['#2b1812', '#1b2420', '#242018'];
    const color = bodyColors[o.variant % bodyColors.length];
    const sideColor = sideColors[o.variant % sideColors.length];
    const eastColor = eastColors[o.variant % eastColors.length];

    // Right (East) 3D oblique side flank
    ctx.fillStyle = eastColor;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(rx + w, ry + h);
    ctx.lineTo(rx + w, ry);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0e1013';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // South (Front) 3D car body flank
    ctx.fillStyle = sideColor;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(rx + w, ry + h);
    ctx.lineTo(rx, ry + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wheels & dark wheel wells along south face
    ctx.fillStyle = '#0f1114';
    if (horiz) {
      ctx.beginPath();
      ctx.ellipse(x + 16, y + h - 2, 8.5, 5.5, 0, 0, Math.PI * 2);
      ctx.ellipse(x + w - 18, y + h - 2, 8.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c646d';
      ctx.beginPath();
      ctx.arc(x + 16, y + h - 2, 3, 0, Math.PI * 2);
      ctx.arc(x + w - 18, y + h - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(x + 4, y + h - 7, 9, 7);
      ctx.fillRect(x + w - 13, y + h - 7, 9, 7);
    }

    // Elevated hood + trunk deck
    ctx.fillStyle = '#0e1013';
    ctx.fillRect(rx - 1.5, ry - 1.5, w + 3, h + 3);
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(rx + 2, ry + 1, w - 4, 2.5);

    // Raised 3D beveled cabin greenhouse lifted +10px above hood deck
    const cabLift = 10;
    if (horiz) {
      const cx = rx + 18;
      const cw = Math.max(18, w - 38);
      const cy = ry + 3;
      const ch = Math.max(10, h - 6);
      // Cabin south glass wall + east glass wall
      ctx.fillStyle = '#141c24';
      ctx.beginPath();
      ctx.moveTo(cx, cy + ch);
      ctx.lineTo(cx + cw, cy + ch);
      ctx.lineTo(cx + cw - 5, cy + ch - cabLift);
      ctx.lineTo(cx + 3, cy + ch - cabLift);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0c1218';
      ctx.beginPath();
      ctx.moveTo(cx + cw, cy);
      ctx.lineTo(cx + cw, cy + ch);
      ctx.lineTo(cx + cw - 5, cy + ch - cabLift);
      ctx.lineTo(cx + cw - 5, cy - cabLift + 2);
      ctx.closePath();
      ctx.fill();
      // Raised 3D roof panel
      ctx.fillStyle = color;
      ctx.fillRect(cx + 2, cy - cabLift + 1, cw - 7, ch - 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(cx + 4, cy - cabLift + 2, cw - 11, 3);
      // Hood rust patch
      ctx.fillStyle = '#7d4122';
      ctx.fillRect(rx + 4, ry + 5, 11, 6);
    } else {
      const cx = rx + 4;
      const cw = Math.max(10, w - 8);
      const cy = ry + 14;
      const ch = Math.max(16, h - 30);
      ctx.fillStyle = '#141c24';
      ctx.fillRect(cx, cy + ch - cabLift, cw, cabLift);
      ctx.fillStyle = color;
      ctx.fillRect(cx - 2, cy - cabLift, cw, ch - 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(cx, cy - cabLift + 2, cw - 4, 3);
    }
  }

  /**
   * Renders a true 360-degree directional 2.5D perspective vehicle for all 15 models (v0..v14).
   * Stacked vertical chassis & cabin extrusion aligned to `v.angle` ensures authentic front,
   * rear, and side perspectives at every travel heading (N, S, E, W, and diagonals).
   */
  public renderDrivableVehicle3D(
    ctx: CanvasRenderingContext2D,
    v: DrivableVehicle,
    time: number,
    opts: {
      isPlayerDriving: boolean;
      isNearbyPrompt: boolean;
      spritePair?: { right: ProcessedSprite; left: ProcessedSprite };
      turretAngle?: number;
      steerAngle?: number;
    }
  ): void {
    const S = WORLD_PERSPECTIVE_Y;
    const cx = v.x;
    const cy = v.y * S;
    const halfL = v.length * 0.5;
    const halfW = v.width * 0.5;
    const fuelRatio = Math.max(0, Math.min(1, v.fuel / Math.max(1, v.maxFuel)));
    const spec = getVehicleModelSpec(v.variant);
    const steer = Math.max(-0.42, Math.min(0.42, opts.steerAngle ?? 0));

    type VehicleBodyKind = 'sedan' | 'van' | 'bus' | 'pickup' | 'suv' | 'firetruck' | 'apc';
    interface VehicleVisualTheme {
      kind: VehicleBodyKind;
      base: string;
      side: string;
      roof: string;
      accent: string;
      stripe?: string;
      cabinFrontRatio: number; // fraction of length from rear where cabin ends (front windshield)
      cabinRearRatio: number;  // fraction of length from rear where cabin starts
      bodyHeight: number;
      cabinHeight: number;
      wheelPairs: 2 | 3;
      hasTaxiSign?: boolean;
      hasPolisText?: boolean;
      hasLadder?: boolean;
      hasSawblades?: boolean;
      hasWedgePlow?: boolean;
      hasSpikes?: boolean;
      hasGraffiti?: boolean;
      hasRoofRack?: boolean;
      hasLightbar?: 'police' | 'fire';
    }

    const THEMES: Record<number, VehicleVisualTheme> = {
      0: { kind: 'sedan', base: '#6b5344', side: '#423228', roof: '#826755', accent: '#9e7c62', stripe: '#3b2e26', cabinRearRatio: 0.24, cabinFrontRatio: 0.66, bodyHeight: 14, cabinHeight: 11, wheelPairs: 2 },
      1: { kind: 'sedan', base: '#e5b62c', side: '#a37b12', roof: '#f7cc4a', accent: '#1d1f24', stripe: '#181a1f', cabinRearRatio: 0.24, cabinFrontRatio: 0.66, bodyHeight: 14, cabinHeight: 11, wheelPairs: 2, hasTaxiSign: true },
      2: { kind: 'sedan', base: '#283852', side: '#172133', roof: '#eef2f7', accent: '#5ca9ff', stripe: '#e8eef5', cabinRearRatio: 0.23, cabinFrontRatio: 0.66, bodyHeight: 14, cabinHeight: 11, wheelPairs: 2, hasLightbar: 'police' },
      3: { kind: 'bus', base: '#b5aa8e', side: '#78705b', roof: '#cdc3a8', accent: '#3d8b8c', stripe: '#c95c3e', cabinRearRatio: 0.05, cabinFrontRatio: 0.92, bodyHeight: 18, cabinHeight: 16, wheelPairs: 2, hasGraffiti: true },
      4: { kind: 'van', base: '#d9d8d0', side: '#99978e', roof: '#ebebe4', accent: '#545b63', stripe: '#70757d', cabinRearRatio: 0.08, cabinFrontRatio: 0.78, bodyHeight: 16, cabinHeight: 14, wheelPairs: 2, hasRoofRack: true },
      5: { kind: 'van', base: '#c9652c', side: '#853c15', roof: '#e6d8bd', accent: '#f0b265', stripe: '#e6d8bd', cabinRearRatio: 0.08, cabinFrontRatio: 0.78, bodyHeight: 16, cabinHeight: 14, wheelPairs: 2, hasRoofRack: true },
      6: { kind: 'sedan', base: '#b09b79', side: '#73634a', roof: '#c7b391', accent: '#6e523a', stripe: '#856c4b', cabinRearRatio: 0.24, cabinFrontRatio: 0.66, bodyHeight: 14, cabinHeight: 11, wheelPairs: 2 },
      7: { kind: 'sedan', base: '#ebf0f5', side: '#9ba8b8', roof: '#ffffff', accent: '#1d62c9', stripe: '#1a5cc4', cabinRearRatio: 0.23, cabinFrontRatio: 0.66, bodyHeight: 14, cabinHeight: 11, wheelPairs: 2, hasPolisText: true, hasLightbar: 'police' },
      8: { kind: 'van', base: '#465245', side: '#2a3329', roof: '#5a6958', accent: '#8c997a', stripe: '#2f382e', cabinRearRatio: 0.08, cabinFrontRatio: 0.77, bodyHeight: 16, cabinHeight: 14, wheelPairs: 2 },
      9: { kind: 'van', base: '#2c3138', side: '#191c21', roof: '#3e454f', accent: '#6b7785', stripe: '#525b66', cabinRearRatio: 0.08, cabinFrontRatio: 0.78, bodyHeight: 16, cabinHeight: 14, wheelPairs: 2 },
      10: { kind: 'firetruck', base: '#c92a2a', side: '#801717', roof: '#e03b3b', accent: '#f0f4f8', stripe: '#f2f5f7', cabinRearRatio: 0.06, cabinFrontRatio: 0.90, bodyHeight: 18, cabinHeight: 15, wheelPairs: 2, hasLadder: true, hasLightbar: 'fire' },
      11: { kind: 'suv', base: '#595343', side: '#363227', roof: '#706854', accent: '#c9a66b', stripe: '#2e2a21', cabinRearRatio: 0.16, cabinFrontRatio: 0.68, bodyHeight: 16, cabinHeight: 13, wheelPairs: 2, hasSpikes: true },
      12: { kind: 'pickup', base: '#7d3428', side: '#4d1d15', roof: '#994435', accent: '#b8c2cc', stripe: '#332824', cabinRearRatio: 0.42, cabinFrontRatio: 0.72, bodyHeight: 15, cabinHeight: 12, wheelPairs: 2, hasSawblades: true },
      13: { kind: 'bus', base: '#4a4f54', side: '#2b2f33', roof: '#60666e', accent: '#d98a36', stripe: '#8f4426', cabinRearRatio: 0.05, cabinFrontRatio: 0.88, bodyHeight: 19, cabinHeight: 16, wheelPairs: 2, hasWedgePlow: true, hasSpikes: true },
      14: { kind: 'apc', base: '#4a5746', side: '#2b3328', roof: '#61705c', accent: '#8ca185', stripe: '#252b23', cabinRearRatio: 0.12, cabinFrontRatio: 0.76, bodyHeight: 19, cabinHeight: 13, wheelPairs: 3 },
    };

    const theme = THEMES[spec.variant] ?? THEMES[0];
    const bodyBase = v.depleted ? '#3c3a37' : v.hitFlash > 0 ? '#e39b6d' : theme.base;
    const bodySide = v.depleted ? '#242220' : v.hitFlash > 0 ? '#b86d42' : theme.side;
    const roofColor = v.depleted ? '#4d4a46' : v.hitFlash > 0 ? '#f0b892' : theme.roof;
    const bounce = opts.isPlayerDriving && Math.abs(v.speed) > 18 ? Math.sin(time * 30) * 1.15 : 0;

    // 1. Dual volumetric 3D headlight beams & rear brake reflection projected onto the tilted road plane
    if (opts.isPlayerDriving && !v.depleted) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, S);
      ctx.rotate(v.angle);
      const beamLen = 265;
      const beamGrad = ctx.createLinearGradient(halfL - 2, 0, halfL + beamLen, 0);
      beamGrad.addColorStop(0, 'rgba(255, 246, 204, 0.48)');
      beamGrad.addColorStop(0.35, 'rgba(255, 232, 162, 0.22)');
      beamGrad.addColorStop(0.75, 'rgba(255, 214, 128, 0.07)');
      beamGrad.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = beamGrad;
      for (const sideY of [-halfW + 7, halfW - 7]) {
        ctx.beginPath();
        ctx.moveTo(halfL - 2, sideY - 3);
        ctx.lineTo(halfL + beamLen, sideY - 56);
        ctx.lineTo(halfL + beamLen, sideY + 56);
        ctx.lineTo(halfL - 2, sideY + 3);
        ctx.closePath();
        ctx.fill();
      }
      // Warm crimson taillight bounce onto asphalt behind rear bumper
      const rearBounce = ctx.createRadialGradient(-halfL - 12, 0, 2, -halfL - 12, 0, 42);
      rearBounce.addColorStop(0, 'rgba(255, 42, 42, 0.28)');
      rearBounce.addColorStop(1, 'rgba(255, 42, 42, 0)');
      ctx.fillStyle = rearBounce;
      ctx.beginPath();
      ctx.arc(-halfL - 12, 0, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Nearby interactable beacon ring (oriented with vehicle heading)
    if (opts.isNearbyPrompt && !opts.isPlayerDriving && !v.depleted) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      ctx.save();
      ctx.translate(cx, cy + 2);
      ctx.scale(1, S);
      ctx.rotate(v.angle);
      ctx.strokeStyle = `rgba(247, 203, 82, ${0.55 + pulse * 0.4})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.roundRect(-halfL - 12 - pulse * 2, -halfW - 12 - pulse * 2, v.length + 24 + pulse * 4, v.width + 24 + pulse * 4, 12);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Dual-layer 3D ground shadow: long angled directional shadow + dark undercarriage Contact AO
    ctx.save();
    ctx.translate(cx + 12, cy + 10);
    ctx.scale(1, S);
    ctx.rotate(v.angle);
    ctx.fillStyle = 'rgba(4, 6, 10, 0.36)';
    ctx.beginPath();
    ctx.roundRect(-halfL - 5, -halfW - 4, v.length + 12, v.width + 10, 10);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx + 2, cy + 5);
    ctx.scale(1, S);
    ctx.rotate(v.angle);
    ctx.fillStyle = 'rgba(3, 5, 8, 0.72)';
    ctx.beginPath();
    ctx.roundRect(-halfL - 3, -halfW - 3, v.length + 6, v.width + 6, 8);
    ctx.fill();
    ctx.restore();

    // Helper: draw chassis outline path (APC gets sloped front nose, others get crisp rounded hull)
    const traceHullPath = (pad: number) => {
      const l = halfL + pad;
      const w = halfW + pad;
      ctx.beginPath();
      if (theme.kind === 'apc') {
        ctx.moveTo(-l, -w + 4);
        ctx.lineTo(l - 12, -w);
        ctx.lineTo(l, -w + 9);
        ctx.lineTo(l, w - 9);
        ctx.lineTo(l - 12, w);
        ctx.lineTo(-l, w - 4);
        ctx.closePath();
      } else {
        const radius = theme.kind === 'bus' || theme.kind === 'firetruck' ? 5 : 8;
        ctx.roundRect(-l, -w, l * 2, w * 2, radius);
      }
    };

    // 4. Tires (4 or 6 wheels; front pair visibly pivots with steering angle!)
    ctx.save();
    ctx.translate(cx, cy + 1 + bounce * 0.4);
    ctx.scale(1, S);
    ctx.rotate(v.angle);
    const wheelL = theme.kind === 'apc' || theme.kind === 'bus' || theme.kind === 'firetruck' ? 17 : 15;
    const wheelW = theme.kind === 'suv' || theme.kind === 'apc' ? 8 : 6.5;
    const axleXs =
      theme.wheelPairs === 3
        ? [-halfL + 18, 0, halfL - 18]
        : [-halfL + 17, halfL - 18];
    for (let i = 0; i < axleXs.length; i++) {
      const ax = axleXs[i];
      const isFrontAxle = i === axleXs.length - 1;
      for (const sideSign of [-1, 1]) {
        ctx.save();
        ctx.translate(ax, sideSign * (halfW + 0.5));
        if (isFrontAxle) ctx.rotate(steer);
        ctx.fillStyle = '#0c0e11';
        ctx.beginPath();
        ctx.roundRect(-wheelL * 0.5, -wheelW * 0.5, wheelL, wheelW, 2.2);
        ctx.fill();
        ctx.fillStyle = '#252930';
        ctx.fillRect(-wheelL * 0.35, -wheelW * 0.35, wheelL * 0.7, wheelW * 0.7);
        // Tread notches
        ctx.fillStyle = '#101216';
        ctx.fillRect(-wheelL * 0.2, -wheelW * 0.5, 2, wheelW);
        ctx.fillRect(wheelL * 0.12, -wheelW * 0.5, 2, wheelW);
        ctx.restore();
      }
    }
    ctx.restore();

    // 5. Front special attachments protruding from front bumper (Spinning Sawblades / Wedge Plow / Spikes)
    if (theme.hasSawblades || theme.hasWedgePlow || theme.hasSpikes) {
      ctx.save();
      ctx.translate(cx, cy - 4 + bounce);
      ctx.scale(1, S);
      ctx.rotate(v.angle);
      if (theme.hasSawblades) {
        const spin = time * (opts.isPlayerDriving ? 14 : 2.2);
        for (const sy of [-halfW * 0.55, halfW * 0.55]) {
          ctx.save();
          ctx.translate(halfL + 6, sy);
          // Steel mount arm
          ctx.fillStyle = '#333840';
          ctx.fillRect(-10, -2.5, 10, 5);
          // Spinning toothed circular blade
          ctx.rotate(spin);
          ctx.fillStyle = '#cfd6de';
          ctx.strokeStyle = '#1a1d21';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let t = 0; t < 12; t++) {
            const a1 = (t / 12) * Math.PI * 2;
            const a2 = ((t + 0.5) / 12) * Math.PI * 2;
            const rx = Math.cos(a1) * 11;
            const ry = Math.sin(a1) * 11;
            const ix = Math.cos(a2) * 7.5;
            const iy = Math.sin(a2) * 7.5;
            if (t === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
            ctx.lineTo(ix, iy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#7a2520';
          ctx.beginPath();
          ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      if (theme.hasWedgePlow) {
        ctx.fillStyle = '#23272c';
        ctx.strokeStyle = '#0c0e11';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(halfL - 2, -halfW - 3);
        ctx.lineTo(halfL + 15, 0);
        ctx.lineTo(halfL - 2, halfW + 3);
        ctx.lineTo(halfL - 6, halfW - 2);
        ctx.lineTo(halfL + 4, 0);
        ctx.lineTo(halfL - 6, -halfW + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Hazard yellow-black warning stripes on plow face
        ctx.strokeStyle = '#d9982b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(halfL + 1, -halfW + 6);
        ctx.lineTo(halfL + 9, -4);
        ctx.moveTo(halfL + 1, halfW - 6);
        ctx.lineTo(halfL + 9, 4);
        ctx.stroke();
      }
      if (theme.hasSpikes) {
        ctx.fillStyle = '#aeb6bf';
        ctx.strokeStyle = '#15181c';
        ctx.lineWidth = 1;
        for (let k = -2; k <= 2; k++) {
          const sy = k * (halfW * 0.36);
          ctx.beginPath();
          ctx.moveTo(halfL - 1, sy - 2.6);
          ctx.lineTo(halfL + 8, sy);
          ctx.lineTo(halfL - 1, sy + 2.6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 6. Smooth Stacked 3D Lower Hull Extrusion (gives true front grille / rear bumper / side door depth at every heading!)
    const hullSlices = this.isMobilePerfMode ? 5 : 7;
    for (let s = 0; s < hullSlices; s++) {
      const frac = s / (hullSlices - 1);
      const liftY = -frac * theme.bodyHeight;
      ctx.save();
      ctx.translate(cx, cy + liftY + bounce);
      ctx.scale(1, S);
      ctx.rotate(v.angle);

      if (s === 0) {
        ctx.fillStyle = '#0a0c0f';
        traceHullPath(2.2);
        ctx.fill();
      }
      ctx.fillStyle = s === hullSlices - 1 ? bodyBase : bodySide;
      traceHullPath(0);
      ctx.fill();

      // Side body detail bands & front grille / rear brake light bars baked onto vertical 3D walls
      if (s >= 1 && s <= hullSlices - 2) {
        // Front radiator grille (+X)
        ctx.fillStyle = '#14171c';
        ctx.fillRect(halfL - 2.5, -halfW + 8, 3, v.width - 16);
        // Chrome/steel front bumper bar
        ctx.fillStyle = spec.isArmored ? '#4b535c' : '#bfc7d1';
        ctx.fillRect(halfL - 1.5, -halfW + 3, 2.6, v.width - 6);
        // Rear bumper (-X)
        ctx.fillStyle = '#2d3238';
        ctx.fillRect(-halfL - 1, -halfW + 4, 2.5, v.width - 8);

        // Model-specific side liveries visible on extruded flanks
        if (!v.depleted) {
          if (theme.hasTaxiSign) {
            // Iconic black & white taxi checkered side strip
            for (let gx = -halfL + 12; gx < halfL - 14; gx += 8) {
              ctx.fillStyle = ((Math.floor(gx / 8) + s) % 2 === 0) ? '#14161a' : '#f7f8fa';
              ctx.fillRect(gx, -halfW, 4, 2.2);
              ctx.fillRect(gx, halfW - 2.2, 4, 2.2);
            }
          } else if (theme.hasPolisText || theme.hasLightbar === 'police') {
            ctx.fillStyle = theme.accent;
            ctx.fillRect(-halfL + 10, -halfW, v.length - 20, 2.5);
            ctx.fillRect(-halfL + 10, halfW - 2.5, v.length - 20, 2.5);
          } else if (theme.kind === 'firetruck') {
            ctx.fillStyle = '#e8eef5';
            ctx.fillRect(-halfL + 8, -halfW, v.length - 18, 2.8);
            ctx.fillRect(-halfL + 8, halfW - 2.8, v.length - 18, 2.8);
          } else if (theme.hasGraffiti) {
            ctx.fillStyle = '#36a6a8';
            ctx.fillRect(-halfL + 14, -halfW, 28, 2.5);
            ctx.fillRect(-halfL + 14, halfW - 2.5, 28, 2.5);
            ctx.fillStyle = '#e0693d';
            ctx.fillRect(6, -halfW, 24, 2.5);
            ctx.fillRect(6, halfW - 2.5, 24, 2.5);
          }
        }
      }
      ctx.restore();
    }

    // 7. Upper Deck Details (hood creases, pickup cargo bed, headlights, taillights, side mirrors)
    ctx.save();
    ctx.translate(cx, cy - theme.bodyHeight + bounce);
    ctx.scale(1, S);
    ctx.rotate(v.angle);

    // Metallic body top gradient
    const deckGrad = ctx.createLinearGradient(0, -halfW, 0, halfW);
    deckGrad.addColorStop(0, roofColor);
    deckGrad.addColorStop(0.42, bodyBase);
    deckGrad.addColorStop(1, bodySide);
    ctx.fillStyle = deckGrad;
    traceHullPath(0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pickup open cargo bed behind cab
    if (theme.kind === 'pickup') {
      const bedX = -halfL + 4;
      const bedW = v.length * 0.36;
      ctx.fillStyle = '#241b18';
      ctx.fillRect(bedX, -halfW + 4, bedW, v.width - 8);
      ctx.strokeStyle = '#524038';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bedX, -halfW + 4, bedW, v.width - 8);
      // Cargo planks & fuel drum in truck bed
      ctx.fillStyle = '#755336';
      ctx.fillRect(bedX + 4, -halfW + 7, bedW - 10, 5);
      ctx.fillStyle = '#a33329';
      ctx.beginPath();
      ctx.arc(bedX + bedW * 0.65, 5, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Racing/livery hood stripe
    if (!v.depleted && theme.stripe) {
      ctx.fillStyle = theme.stripe;
      ctx.globalAlpha = theme.hasPolisText ? 0.85 : 0.34;
      ctx.fillRect(halfL * 0.25, -3.5, halfL * 0.68, 7);
      ctx.globalAlpha = 1;
    }

    // Side mirrors
    const mirrorX = -halfL + v.length * theme.cabinFrontRatio + 2;
    ctx.fillStyle = bodySide;
    ctx.fillRect(mirrorX, -halfW - 4, 5, 4);
    ctx.fillRect(mirrorX, halfW, 5, 4);

    // Headlights (+X front) with halogen flares
    const headLightColor = opts.isPlayerDriving && !v.depleted ? '#fffbe0' : v.depleted ? '#2b2b2b' : '#d6c68a';
    ctx.fillStyle = headLightColor;
    ctx.fillRect(halfL - 4.5, -halfW + 4, 4.5, 7.5);
    ctx.fillRect(halfL - 4.5, halfW - 11.5, 4.5, 7.5);
    if (opts.isPlayerDriving && !v.depleted) {
      for (const ly of [-halfW + 7.5, halfW - 7.5]) {
        const g = ctx.createRadialGradient(halfL + 1, ly, 1, halfL + 1, ly, 16);
        g.addColorStop(0, 'rgba(255, 250, 210, 0.82)');
        g.addColorStop(1, 'rgba(255, 250, 210, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(halfL + 1, ly, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Taillights (-X rear) with warm red glow
    ctx.fillStyle = opts.isPlayerDriving && !v.depleted ? '#ff3d3d' : '#5e1a1a';
    ctx.fillRect(-halfL, -halfW + 4, 3.5, 7.5);
    ctx.fillRect(-halfL, halfW - 11.5, 3.5, 7.5);
    if (opts.isPlayerDriving && !v.depleted) {
      const tailGlow = ctx.createRadialGradient(-halfL - 2, 0, 2, -halfL - 2, 0, 24);
      tailGlow.addColorStop(0, 'rgba(255, 45, 45, 0.42)');
      tailGlow.addColorStop(1, 'rgba(255, 45, 45, 0)');
      ctx.fillStyle = tailGlow;
      ctx.beginPath();
      ctx.arc(-halfL - 2, 0, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 8. Tapered 3D Greenhouse / Cabin (windshield, side glass, rear glass, and elevated roof)
    const cabStart = -halfL + v.length * theme.cabinRearRatio;
    const cabEnd = -halfL + v.length * theme.cabinFrontRatio;
    const cabLen = Math.max(20, cabEnd - cabStart);
    const cabSlices = this.isMobilePerfMode ? 4 : 5;
    const glassColor = opts.isPlayerDriving ? '#274259' : '#141e27';

    for (let c = 0; c < cabSlices; c++) {
      const cf = c / (cabSlices - 1);
      const liftY = -(theme.bodyHeight + cf * theme.cabinHeight);
      const insetX = cf * (theme.kind === 'bus' || theme.kind === 'van' ? 2.2 : 5.5);
      const insetY = 2.5 + cf * (theme.kind === 'bus' || theme.kind === 'van' ? 1.8 : 4.2);

      ctx.save();
      ctx.translate(cx, cy + liftY + bounce);
      ctx.scale(1, S);
      ctx.rotate(v.angle);

      const x0 = cabStart + insetX;
      const len = Math.max(12, cabLen - insetX * 2);
      const wHalf = Math.max(8, halfW - insetY);

      if (c < cabSlices - 1) {
        // Glass cabin walls (front windshield, side windows, rear window)
        ctx.fillStyle = '#0f141a';
        ctx.beginPath();
        ctx.roundRect(x0 - 1, -wHalf - 1, len + 2, wHalf * 2 + 2, 4);
        ctx.fill();

        ctx.fillStyle = glassColor;
        ctx.beginPath();
        ctx.roundRect(x0, -wHalf, len, wHalf * 2, 3.5);
        ctx.fill();

        // Diagonal specular reflection glint on front windshield
        ctx.strokeStyle = 'rgba(186, 226, 252, 0.34)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x0 + len - 6, -wHalf + 4);
        ctx.lineTo(x0 + len - 1, -wHalf + 11);
        ctx.moveTo(x0 + len - 6, 2);
        ctx.lineTo(x0 + len - 1, 9);
        ctx.stroke();

        // Corner roof pillars & armored grates for war vehicles
        ctx.fillStyle = bodySide;
        ctx.fillRect(x0, -wHalf, 3.5, 3.5);
        ctx.fillRect(x0, wHalf - 3.5, 3.5, 3.5);
        ctx.fillRect(x0 + len - 3.5, -wHalf, 3.5, 3.5);
        ctx.fillRect(x0 + len - 3.5, wHalf - 3.5, 3.5, 3.5);
        if (spec.isArmored) {
          ctx.fillStyle = '#252a30';
          ctx.fillRect(x0 + len * 0.45, -wHalf, 3, wHalf * 2);
        }
      } else {
        // Elevated Roof Deck
        ctx.fillStyle = '#0e1116';
        ctx.beginPath();
        ctx.roundRect(x0 - 1.5, -wHalf - 1.5, len + 3, wHalf * 2 + 3, 4);
        ctx.fill();

        const rGrad = ctx.createLinearGradient(0, -wHalf, 0, wHalf);
        rGrad.addColorStop(0, roofColor);
        rGrad.addColorStop(0.55, bodyBase);
        rGrad.addColorStop(1, bodySide);
        ctx.fillStyle = rGrad;
        ctx.beginPath();
        ctx.roundRect(x0, -wHalf, len, wHalf * 2, 3);
        ctx.fill();

        // Specular roof highlight strip
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(x0 + 3, -wHalf + 2, len - 6, 3);

        // ---- Per-Model Signature Roof Hardware ----
        const midX = x0 + len * 0.5;

        if (theme.hasTaxiSign) {
          // Glowing yellow TAKSİ roof topper
          ctx.fillStyle = '#181a1f';
          ctx.fillRect(midX - 5, -9, 10, 18);
          ctx.fillStyle = v.depleted ? '#6b6030' : '#ffe159';
          ctx.fillRect(midX - 3.5, -7.5, 7, 15);
        }

        if (theme.hasPolisText) {
          // Turkish POLİS roof badge stripe
          ctx.fillStyle = '#1a5cc4';
          ctx.fillRect(x0 + 3, -wHalf + 3, len - 6, 5);
          ctx.fillRect(x0 + 3, wHalf - 8, len - 6, 5);
        }

        if (theme.hasLightbar) {
          const barX = x0 + len * 0.62;
          const phase = Math.floor(time * 10) % 2 === 0;
          ctx.fillStyle = '#15181e';
          ctx.fillRect(barX - 3.5, -wHalf + 4, 7, wHalf * 2 - 8);
          // Red & Blue (or Red & White for fire truck) siren lamps
          const leftColor = theme.hasLightbar === 'fire' ? '#ff3838' : '#ff3848';
          const rightColor = theme.hasLightbar === 'fire' ? '#ffffff' : '#3399ff';
          ctx.fillStyle = leftColor;
          ctx.fillRect(barX - 2.5, -wHalf + 5.5, 5, wHalf - 6);
          ctx.fillStyle = rightColor;
          ctx.fillRect(barX - 2.5, 1, 5, wHalf - 6);
          if (opts.isPlayerDriving && !v.depleted) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const glowY = phase ? -wHalf * 0.45 : wHalf * 0.45;
            const glowColor = phase
              ? 'rgba(255, 56, 72, 0.72)'
              : theme.hasLightbar === 'fire'
                ? 'rgba(255, 245, 220, 0.72)'
                : 'rgba(56, 156, 255, 0.72)';
            const lg = ctx.createRadialGradient(barX, glowY, 1, barX, glowY, 18);
            lg.addColorStop(0, glowColor);
            lg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.arc(barX, glowY, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        if (theme.hasLadder) {
          // Metallic extendable fire-truck roof ladder
          ctx.fillStyle = '#cfd8e3';
          ctx.fillRect(x0 + 4, -5.5, len - 12, 2.2);
          ctx.fillRect(x0 + 4, 3.3, len - 12, 2.2);
          ctx.fillStyle = '#8b97a6';
          for (let rx = x0 + 8; rx < x0 + len - 10; rx += 7) {
            ctx.fillRect(rx, -4, 1.8, 8);
          }
        }

        if (theme.hasRoofRack) {
          ctx.strokeStyle = '#383d42';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(x0 + 5, -wHalf + 4, len * 0.65, wHalf * 2 - 8);
          // Spare tire on camper roof
          if (spec.variant === 5) {
            ctx.fillStyle = '#181a1e';
            ctx.beginPath();
            ctx.arc(x0 + 18, 0, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#827768';
            ctx.beginPath();
            ctx.arc(x0 + 18, 0, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (theme.kind === 'bus' && !theme.hasWedgePlow) {
          // City bus roof AC units
          ctx.fillStyle = '#9aa3ad';
          ctx.fillRect(midX - 18, -7, 14, 14);
          ctx.fillRect(midX + 6, -7, 14, 14);
          ctx.strokeStyle = '#4e555e';
          ctx.lineWidth = 1;
          ctx.strokeRect(midX - 18, -7, 14, 14);
          ctx.strokeRect(midX + 6, -7, 14, 14);
        }
      }
      ctx.restore();
    }

    // 9. Multi-Tier 3D Rotating Roof Gun Turret for armed vehicles (Turret Van, Spiked 4x4, 6x6 War APC)
    if (spec.hasTurret) {
      const roofTopLift = -(theme.bodyHeight + theme.cabinHeight);
      const turretLift = roofTopLift - 6;
      const tAngle = opts.turretAngle ?? v.angle;

      // Cast shadow of raised turret onto vehicle roof deck
      ctx.save();
      ctx.translate(cx + 4, cy + roofTopLift + 3 + bounce);
      ctx.scale(1, S);
      ctx.rotate(tAngle);
      ctx.fillStyle = 'rgba(4, 6, 10, 0.48)';
      ctx.beginPath();
      ctx.arc(0, 0, spec.variant === 14 ? 13 : 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(4, -3.5, 22, 7);
      ctx.restore();

      // Stacked 3D armored turret pedestal & cupola
      for (let ts = 0; ts < 3; ts++) {
        ctx.save();
        ctx.translate(cx, cy + roofTopLift - ts * 2.4 + bounce);
        ctx.scale(1, S);
        ctx.rotate(tAngle);
        ctx.fillStyle = ts === 2 ? (spec.variant === 14 ? '#63735e' : '#535c64') : '#1a1f24';
        ctx.beginPath();
        ctx.arc(0, 0, (spec.variant === 14 ? 12.5 : 9.5) - ts * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cx, cy + turretLift + bounce);
      ctx.scale(1, S);
      ctx.rotate(tAngle);
      // Heavy machine-gun / cannon barrel(s) with specular top edge
      ctx.fillStyle = '#191d22';
      if (spec.variant === 14) {
        ctx.fillRect(4, -5, 26, 3.6);
        ctx.fillRect(4, 1.4, 26, 3.6);
        ctx.fillStyle = '#9aa6b5';
        ctx.fillRect(6, -4.6, 22, 1.2);
        ctx.fillRect(6, 1.8, 22, 1.2);
        ctx.fillRect(25, -5.3, 4.5, 4.2);
        ctx.fillRect(25, 1.1, 4.5, 4.2);
      } else {
        ctx.fillRect(3, -2.4, 24, 4.8);
        ctx.fillStyle = '#a4afbd';
        ctx.fillRect(5, -2, 19, 1.4);
        ctx.fillRect(22, -2.8, 4.5, 5.6);
      }
      ctx.restore();
    }

    // 10. Diegetic fuel gauge / entry prompt above vehicle
    const topLabelOffset = theme.bodyHeight + theme.cabinHeight + 18;
    if (opts.isPlayerDriving && !v.depleted) {
      const bw = 62;
      const bh = 6;
      const bx = cx - bw * 0.5;
      const by = cy - topLabelOffset;
      const lowFuel = fuelRatio < 0.25;
      const flash = lowFuel && Math.floor(time * 8) % 2 === 0;
      ctx.fillStyle = 'rgba(10, 12, 14, 0.9)';
      ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = flash ? '#ff4d4d' : lowFuel ? '#f27830' : '#f2c14e';
      ctx.fillRect(bx, by, bw * fuelRatio, bh);
    } else if (opts.isNearbyPrompt && !v.depleted) {
      const tagY = cy - topLabelOffset - 4 + Math.sin(time * 5) * 2;
      ctx.save();
      ctx.font = '700 12px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      const label = `[F] ${spec.nameTr.toUpperCase()}`;
      const tw = Math.max(106, ctx.measureText(label).width + 16);
      ctx.fillStyle = 'rgba(14, 16, 18, 0.92)';
      ctx.fillRect(cx - tw * 0.5, tagY - 12, tw, 18);
      ctx.strokeStyle = spec.isArmored ? '#66e0ff' : '#f2c85b';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(cx - tw * 0.5, tagY - 12, tw, 18);
      ctx.fillStyle = spec.isArmored ? '#aef2ff' : '#ffe58f';
      ctx.fillText(label, cx, tagY + 1);
      ctx.restore();
    } else if (v.depleted) {
      ctx.save();
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0c0d0f';
      ctx.fillText('BENZİN YOK', cx + 1, cy - topLabelOffset + 5);
      ctx.fillStyle = '#9e958a';
      ctx.fillText('BENZİN YOK', cx, cy - topLabelOffset + 4);
      ctx.restore();
    }
  }

  public renderChronoWatchPickup(
    ctx: CanvasRenderingContext2D,
    watch: ChronoWatchPickup,
    time: number,
    sprite: ProcessedSprite | null
  ): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = watch.x;
    const y = watch.y * S;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.2 + watch.pulsePhase);
    const bob = Math.sin(time * 3.4 + watch.pulsePhase) * 4.5;

    ctx.save();
    // Cyan chrono energy halo on ground
    const grad = ctx.createRadialGradient(x, y, 2, x, y, 36 + pulse * 8);
    grad.addColorStop(0, `rgba(92, 238, 255, ${0.42 + pulse * 0.2})`);
    grad.addColorStop(0.55, `rgba(42, 184, 240, ${0.16 + pulse * 0.08})`);
    grad.addColorStop(1, 'rgba(42, 184, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 38 + pulse * 7, (38 + pulse * 7) * S, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotating dashed chrono ring
    ctx.strokeStyle = `rgba(116, 244, 255, ${0.65 + pulse * 0.3})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 22 + pulse * 3, (22 + pulse * 3) * S, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (sprite) {
      const sz = 44;
      const scale = sz / Math.max(sprite.width, sprite.height);
      const dw = sprite.width * scale;
      const dh = sprite.height * scale;
      ctx.drawImage(sprite.canvas, x - dw * 0.5, y - 16 + bob - dh * 0.5, dw, dh);
    } else {
      ctx.fillStyle = '#5ef2ff';
      ctx.beginPath();
      ctx.arc(x, y - 12 + bob, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp rare item label
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#071217';
    ctx.fillText('ZAMAN SAATİ', x + 1, y - 36 + bob);
    ctx.fillStyle = '#8ef8ff';
    ctx.fillText('ZAMAN SAATİ', x, y - 37 + bob);
    ctx.restore();
  }

  public renderStaticBarricade3D(ctx: CanvasRenderingContext2D, o: RectObstacle): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = o.x;
    const y = o.y * S;
    const w = o.w;
    const h = o.h * S;

    if (o.isRoadblock) {
      const ext = 30;
      const skew = 9;
      const rx = x - skew;
      const ry = y - ext;
      const horizontal = w >= h;
      const pulse = 0.55 + 0.45 * Math.sin(performance.now() * 0.0085 + (o.x + o.y) * 0.01);

      ctx.save();
      // Right (East) 3D concrete side face
      ctx.fillStyle = '#2d3238';
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(rx + w, ry + h);
      ctx.lineTo(rx + w, ry);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0e1013';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Front 3D extruded concrete face
      ctx.fillStyle = '#525861';
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(rx + w, ry + h);
      ctx.lineTo(rx, ry + h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower concrete base plinth
      ctx.fillStyle = '#343940';
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w - skew * 0.25, y + h - ext * 0.25);
      ctx.lineTo(x - skew * 0.25, y + h - ext * 0.25);
      ctx.closePath();
      ctx.fill();

      // Elevated Top concrete Jersey barrier deck
      ctx.fillStyle = '#0e1013';
      ctx.fillRect(rx - 1.5, ry - 1.5, w + 3, h + 3);
      ctx.fillStyle = '#7b838d';
      ctx.fillRect(rx, ry, w, h);
      ctx.fillStyle = '#9aa3ad';
      if (horizontal) {
        ctx.fillRect(rx + 2, ry + 2, w - 4, Math.max(5, h * 0.36));
      } else {
        ctx.fillRect(rx + 2, ry + 2, Math.max(6, w * 0.38), h - 4);
      }

      // Concrete Jersey block vertical / horizontal segment joints
      ctx.strokeStyle = 'rgba(18, 22, 26, 0.68)';
      ctx.lineWidth = 2;
      if (horizontal) {
        for (let sx = x + 36; sx < x + w - 18; sx += 38) {
          ctx.beginPath();
          ctx.moveTo(sx - skew, ry);
          ctx.lineTo(sx - skew, ry + h);
          ctx.lineTo(sx, y + h);
          ctx.stroke();
        }
      } else {
        for (let sy = ry + 34; sy < ry + h - 18; sy += 36) {
          ctx.beginPath();
          ctx.moveTo(rx, sy);
          ctx.lineTo(rx + w, sy);
          ctx.stroke();
        }
      }

      // High-visibility diagonal yellow & black hazard caution stripes
      ctx.save();
      if (horizontal) {
        const bandY = ry + h + 5;
        const bandH = 13;
        ctx.beginPath();
        ctx.moveTo(rx + 2, bandY);
        ctx.lineTo(rx + w - 2, bandY);
        ctx.lineTo(rx + w - 2 + skew * (bandH / ext), bandY + bandH);
        ctx.lineTo(rx + 2 + skew * (bandH / ext), bandY + bandH);
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = '#f2b824';
        ctx.fillRect(rx, bandY, w + skew, bandH);
        ctx.fillStyle = '#17191c';
        for (let sx = rx - 16; sx < rx + w + 24; sx += 20) {
          ctx.beginPath();
          ctx.moveTo(sx, bandY + bandH);
          ctx.lineTo(sx + 10, bandY + bandH);
          ctx.lineTo(sx + 18, bandY);
          ctx.lineTo(sx + 8, bandY);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        const bandX = rx + 6;
        const bandW = w - 12;
        ctx.beginPath();
        ctx.rect(bandX, ry + 4, bandW, h - 8);
        ctx.clip();
        ctx.fillStyle = '#f2b824';
        ctx.fillRect(bandX, ry + 4, bandW, h - 8);
        ctx.fillStyle = '#17191c';
        for (let sy = ry - 16; sy < ry + h + 16; sy += 20) {
          ctx.beginPath();
          ctx.moveTo(bandX, sy + 10);
          ctx.lineTo(bandX, sy + 20);
          ctx.lineTo(bandX + bandW, sy + 10);
          ctx.lineTo(bandX + bandW, sy);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();

      // Elevated 3D vertical steel stanchions + barbed wire X-coils above top of barrier
      ctx.strokeStyle = '#cfd7e0';
      ctx.lineWidth = 1.5;
      if (horizontal) {
        const wireY = ry + h * 0.42 - 6;
        ctx.beginPath();
        for (let wx = rx + 10; wx < rx + w - 16; wx += 18) {
          ctx.moveTo(wx, ry + h * 0.5);
          ctx.lineTo(wx, wireY - 4);
          ctx.moveTo(wx, wireY - 5);
          ctx.lineTo(wx + 15, wireY + 6);
          ctx.moveTo(wx + 15, wireY - 5);
          ctx.lineTo(wx, wireY + 6);
        }
        ctx.stroke();
      } else {
        const wireX = rx + w * 0.5;
        ctx.beginPath();
        for (let wy = ry + 12; wy < ry + h - 16; wy += 18) {
          ctx.moveTo(wireX - 8, wy - 4);
          ctx.lineTo(wireX + 8, wy + 10);
          ctx.moveTo(wireX + 8, wy - 4);
          ctx.lineTo(wireX - 8, wy + 10);
        }
        ctx.stroke();
      }

      // Red/white road-closed warning sign plate
      const midX = rx + w * 0.5;
      const midY = ry + h * 0.5;
      ctx.fillStyle = '#1b1d21';
      ctx.fillRect(midX - 38, midY - 9, 76, 18);
      ctx.strokeStyle = '#e8483c';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(midX - 38, midY - 9, 76, 18);
      ctx.font = '800 10px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe3b3';
      ctx.fillText('YOL KAPALI', midX, midY + 0.5);

      // Pulsing amber 3D warning beacons on posts
      const beacons = horizontal
        ? [
            { bx: rx + 20, by: ry + 2 },
            { bx: rx + w - 20, by: ry + 2 },
          ]
        : [
            { bx: rx + w * 0.5, by: ry + 14 },
            { bx: rx + w * 0.5, by: ry + h - 14 },
          ];
      for (const b of beacons) {
        const grad = ctx.createRadialGradient(b.bx, b.by - 5, 1, b.bx, b.by - 5, 20);
        grad.addColorStop(0, `rgba(255, 194, 54, ${0.86 * pulse})`);
        grad.addColorStop(1, 'rgba(255, 120, 20, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.bx, b.by - 5, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1b1e22';
        ctx.fillRect(b.bx - 2.5, b.by - 5, 5, 7);
        ctx.fillStyle = '#ffd159';
        ctx.beginPath();
        ctx.arc(b.bx, b.by - 6, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      return;
    }

    // Standard 3D oblique sandbag cover barricade
    const ext = 18;
    const skew = 6;
    const rx = x - skew;
    const ry = y - ext;

    // Right 3D side wall
    ctx.fillStyle = '#30291f';
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(rx + w, ry + h);
    ctx.lineTo(rx + w, ry);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Front 3D face
    ctx.fillStyle = '#4f4535';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(rx + w, ry + h);
    ctx.lineTo(rx, ry + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top sandbag crown
    ctx.fillStyle = '#6f624c';
    ctx.fillRect(rx, ry, w, h);
    ctx.strokeRect(rx, ry, w, h);
    ctx.fillStyle = '#8b7b60';
    for (let bx = rx + 3; bx < rx + w - 8; bx += 14) {
      ctx.beginPath();
      ctx.roundRect(bx, ry + 2, 11, 7, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#995c34';
    ctx.fillRect(rx + 4, ry + h + 4, w - 8, 5);
  }

  /**
   * Renders a hunter-deployed wooden/steel 3D roadblock barricade with right 3D side face,
   * directional cast shadow, steel angle-iron brackets, and elevated barbed-wire crest.
   */
  public renderPlayerBarricade3D(ctx: CanvasRenderingContext2D, b: PlayerBarricade): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = b.x;
    const y = b.y * S;
    const w = b.w;
    const h = b.h * S;
    const ext = 26;
    const skew = 8;
    const rx = x - skew;
    const ry = y - ext;

    // Long directional 3D ground cast shadow
    ctx.fillStyle = 'rgba(4, 6, 10, 0.48)';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w + 16, y + h + 9);
    ctx.lineTo(x + w + 16, y + 9);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();

    // Right (East) 3D timber/steel side face
    ctx.fillStyle = b.hitFlash > 0 ? '#a86934' : '#402c1a';
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(rx + w, ry + h);
    ctx.lineTo(rx + w, ry);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f1215';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Front vertical wood & steel wall
    ctx.fillStyle = b.hitFlash > 0 ? '#e39652' : '#745031';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(rx + w, ry + h);
    ctx.lineTo(rx, ry + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Steel angle-iron reinforcement posts + caution stripe
    ctx.fillStyle = '#2d353c';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h);
    ctx.lineTo(x + 9, y + h);
    ctx.lineTo(rx + 9, ry + h);
    ctx.lineTo(rx + 2, ry + h);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w - 9, y + h);
    ctx.lineTo(x + w - 2, y + h);
    ctx.lineTo(rx + w - 2, ry + h);
    ctx.lineTo(rx + w - 9, ry + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f0bc42';
    ctx.fillRect(rx + 10, ry + h + 6, w - 18, 7);
    ctx.fillStyle = '#1b1d20';
    for (let sx = rx + 12; sx < rx + w - 12; sx += 12) {
      ctx.fillRect(sx, ry + h + 6, 5, 7);
    }

    // Elevated Top 3D plank ledge with sunlit bevel highlight
    ctx.fillStyle = '#0f1215';
    ctx.fillRect(rx - 1.5, ry - 1.5, w + 3, h + 3);
    ctx.fillStyle = b.hitFlash > 0 ? '#f7be80' : '#996e46';
    ctx.fillRect(rx, ry, w, h);
    ctx.fillStyle = 'rgba(255, 240, 215, 0.22)';
    ctx.fillRect(rx + 1, ry + 1, w - 2, 2.5);
    ctx.strokeStyle = '#3d2a19';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx + 1, ry + 1, w - 2, h - 2);

    // Subtle steel wire spikes across top edge
    ctx.strokeStyle = '#b9c4cf';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (w >= h) {
      for (let wx = rx + 10; wx < rx + w - 10; wx += 14) {
        ctx.moveTo(wx, ry + h * 0.5 - 3);
        ctx.lineTo(wx + 8, ry + h * 0.5 + 3);
        ctx.moveTo(wx + 8, ry + h * 0.5 - 3);
        ctx.lineTo(wx, ry + h * 0.5 + 3);
      }
    } else {
      for (let wy = ry + 10; wy < ry + h - 10; wy += 14) {
        ctx.moveTo(rx + w * 0.5 - 4, wy);
        ctx.lineTo(rx + w * 0.5 + 4, wy + 8);
      }
    }
    ctx.stroke();

    // Durability bar when damaged
    if (b.hp < b.maxHp) {
      const pct = Math.max(0, b.hp / b.maxHp);
      const bw = Math.max(28, w - 8);
      const bx = rx + (w - bw) * 0.5;
      const by = ry - 9;
      ctx.fillStyle = 'rgba(10, 12, 14, 0.85)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = pct > 0.4 ? '#52c4a0' : '#e87f35';
      ctx.fillRect(bx, by, bw * pct, 3);
    }
  }

  public renderMaterialPickup(ctx: CanvasRenderingContext2D, m: MaterialPickup, time: number): void {
    if (m.collected) return;
    const S = WORLD_PERSPECTIVE_Y;
    const cx = m.x;
    const cy = m.y * S;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.2 + m.pulsePhase);
    const lift = 6 + Math.sin(time * 3.4 + m.pulsePhase) * 3.5;
    const shadowScale = 1 - (lift - 2.5) * 0.03;

    // Ground beacon ring & dynamic height-linked shadow
    ctx.fillStyle = 'rgba(72, 196, 212, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, 23 + pulse * 5, (23 + pulse * 5) * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(106, 226, 240, 0.58)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, 19 + pulse * 4, (19 + pulse * 4) * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(4, 6, 10, 0.52)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, cy + 6, 15 * shadowScale, 6.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hovering 3D stack of wooden planks + steel plates with right side depth
    const py = cy - lift;
    ctx.fillStyle = '#0f1215';
    ctx.fillRect(cx - 15, py - 14, 32, 20);
    // Right 3D side bevel
    ctx.fillStyle = '#3b2919';
    ctx.fillRect(cx + 12, py - 12, 4, 16);
    // Front & top planks
    ctx.fillStyle = '#7c5634';
    ctx.fillRect(cx - 13, py - 12, 25, 8);
    ctx.fillStyle = '#ab7b4d';
    ctx.fillRect(cx - 13, py - 12, 25, 3.5);
    ctx.fillStyle = '#53616b';
    ctx.fillRect(cx - 11, py - 4, 23, 8);
    ctx.fillStyle = '#7ad5e6';
    ctx.fillRect(cx - 3, py - 11, 6, 14);

    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0b0e11';
    ctx.fillText(`+${m.amount} MALZEME`, cx + 1, py - 18);
    ctx.fillStyle = '#8de8f5';
    ctx.fillText(`+${m.amount} MALZEME`, cx, py - 19);
  }

  public renderExplosiveBarrel(ctx: CanvasRenderingContext2D, barrel: ExplosiveBarrel, time: number): void {
    if (barrel.exploded) return;
    const S = WORLD_PERSPECTIVE_Y;
    const x = barrel.x;
    const y = barrel.y * S;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5 + barrel.id);

    // Directional angled 3D shadow + tight contact AO
    ctx.fillStyle = 'rgba(4, 6, 10, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x + 12, y + 6, 17, 8, 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(4, 6, 9, 0.62)';
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 3, 12.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Taller 3D cylindrical red fuel drum with curved elliptical base & metallic gradient
    const h = 28;
    ctx.fillStyle = '#101215';
    ctx.fillRect(x - 12.5, y - h - 1, 25, h + 4);
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 12.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    const cylGrad = ctx.createLinearGradient(x - 11, 0, x + 11, 0);
    cylGrad.addColorStop(0, '#6e1613');
    cylGrad.addColorStop(0.28, '#e84940');
    cylGrad.addColorStop(0.58, '#b52722');
    cylGrad.addColorStop(1, '#4a0e0c');
    ctx.fillStyle = cylGrad;
    ctx.fillRect(x - 11, y - h, 22, h + 1);
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 11, 4.4, 0, 0, Math.PI);
    ctx.fill();

    // Specular metallic vertical highlight strip
    ctx.fillStyle = 'rgba(255, 220, 200, 0.24)';
    ctx.fillRect(x - 7, y - h + 2, 3, h - 3);

    // Embossed 3D curved steel rolling ribs
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y - h + 8, 11, 3.2, 0, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y - 8, 11, 3.2, 0, 0, Math.PI);
    ctx.stroke();

    // Yellow caution band
    ctx.fillStyle = '#f0be42';
    ctx.fillRect(x - 11, y - 18, 22, 7);
    ctx.fillStyle = '#1a1c1e';
    ctx.fillRect(x - 7, y - 18, 4.5, 7);
    ctx.fillRect(x + 2, y - 18, 4.5, 7);

    // Recessed 3D elliptical top lid with bung plug & glowing warning lip
    ctx.fillStyle = '#5e1412';
    ctx.beginPath();
    ctx.ellipse(x, y - h, 11, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#24292e';
    ctx.beginPath();
    ctx.ellipse(x + 3.5, y - h - 0.5, 2.2, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 202, 92, ${0.46 + pulse * 0.48})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y - h, 11, 4.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  public renderFireBarrel3D(ctx: CanvasRenderingContext2D, p: CityProp, time: number): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = p.x;
    const y = p.y * S;
    const flicker = 0.88 + Math.sin(time * 12 + p.seed) * 0.12 + Math.sin(time * 23 + p.seed * 2) * 0.04;
    const sway = Math.sin(time * 8 + p.seed) * 2.6;

    // Volumetric soft radial firelight pool on wet asphalt
    ctx.save();
    ctx.translate(x, y - 2);
    ctx.scale(1, 0.68);
    const fireR = 112 * flicker;
    const fireGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, fireR);
    fireGrad.addColorStop(0, 'rgba(255, 190, 82, 0.40)');
    fireGrad.addColorStop(0.32, 'rgba(235, 118, 36, 0.22)');
    fireGrad.addColorStop(0.68, 'rgba(184, 68, 22, 0.08)');
    fireGrad.addColorStop(1, 'rgba(184, 68, 22, 0)');
    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.arc(0, 0, fireR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Taller 3D rusted corrugated steel barrel body with elliptical bottom & open glowing rim
    const bh = 24;
    ctx.fillStyle = '#0f1012';
    ctx.fillRect(x - 11, y - bh - 1, 22, bh + 4);
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 11, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const bGrad = ctx.createLinearGradient(x - 9.5, 0, x + 9.5, 0);
    bGrad.addColorStop(0, '#784c33');
    bGrad.addColorStop(0.38, '#543523');
    bGrad.addColorStop(1, '#26170f');
    ctx.fillStyle = bGrad;
    ctx.fillRect(x - 9.5, y - bh, 19, bh + 1);
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 9.5, 4, 0, 0, Math.PI);
    ctx.fill();

    // Glowing elliptical ember mouth at top of barrel
    ctx.fillStyle = '#291208';
    ctx.beginPath();
    ctx.ellipse(x, y - bh, 9.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7b24';
    ctx.beginPath();
    ctx.ellipse(x, y - bh, 7.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing air vent holes near top rim
    ctx.fillStyle = '#ff9d3b';
    ctx.fillRect(x - 5, y - bh + 5, 2.4, 2.4);
    ctx.fillRect(x + 2, y - bh + 6, 2.4, 2.4);

    // Tall animated layered 3D flames
    ctx.fillStyle = '#ed6a1f';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - bh);
    ctx.quadraticCurveTo(x - 5 + sway, y - (bh + 18) * flicker, x + sway * 0.85, y - (bh + 23) * flicker);
    ctx.quadraticCurveTo(x + 6 + sway, y - (bh + 14) * flicker, x + 8, y - bh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd56b';
    ctx.beginPath();
    ctx.moveTo(x - 4.5, y - bh);
    ctx.quadraticCurveTo(x + sway * 0.5, y - (bh + 13) * flicker, x + sway * 0.4, y - (bh + 16) * flicker);
    ctx.quadraticCurveTo(x + 3.5, y - (bh + 9) * flicker, x + 4.5, y - bh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff8de';
    ctx.beginPath();
    ctx.ellipse(x + sway * 0.2, y - bh - 2, 3.6, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rising glowing ember sparks drifting higher into 3D space
    for (let e = 0; e < 5; e++) {
      const ep = (time * 1.35 + p.seed * 0.19 + e * 0.2) % 1;
      const ex = x + Math.sin(time * 5 + e * 2.1 + p.seed) * 8;
      const ey = y - bh - 6 - ep * 38;
      ctx.fillStyle = `rgba(255, 206, 102, ${(1 - ep) * 0.9})`;
      ctx.fillRect(ex - 1, ey - 1, 2.2, 2.2);
    }
  }

  public renderStreetLamp3D(ctx: CanvasRenderingContext2D, p: CityProp, time: number): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = p.x;
    const y = p.y * S;
    const poleH = 62;
    const buzz = Math.sin(time * 2.5 + p.seed);
    const on = buzz > -0.78 && Math.sin(time * 27 + p.seed * 3) > -0.92;
    const sway = Math.sin(time * 1.9 + p.seed) * 1.6;

    const lightRgb =
      this.mapId === 'frozen_outpost'
        ? '110, 224, 255'
        : this.mapId === 'toxic_harbor'
          ? '108, 245, 146'
          : this.mapId === 'obsidian_citadel'
            ? '255, 92, 68'
            : this.mapId === 'industrial_foundry'
              ? '255, 168, 82'
              : this.mapId === 'cursed_swamp'
                ? '92, 250, 240'
                : this.mapId === 'crystal_cavern'
                  ? '148, 226, 255'
                  : this.mapId === 'meteor_crater'
                    ? '246, 114, 255'
                    : this.mapId === 'ancient_jungle'
                      ? '216, 255, 118'
                      : '255, 196, 97';

    if (on) {
      const coneFlicker = this.lowEffectsMode ? 1 : 0.92 + Math.sin(time * 6 + p.seed) * 0.08;
      // Glowing localized elliptical light pool on the tilted wet street
      ctx.save();
      ctx.translate(x + 13 + sway * 1.6, y + 4);
      ctx.scale(1, 0.64);
      const r = (this.lowEffectsMode ? 76 : 98) * coneFlicker;
      if (this.lowEffectsMode) {
        ctx.fillStyle = `rgba(${lightRgb}, 0.16)`;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const lampGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
        lampGrad.addColorStop(0, `rgba(${lightRgb}, 0.32)`);
        lampGrad.addColorStop(0.42, `rgba(${lightRgb}, 0.13)`);
        lampGrad.addColorStop(1, `rgba(${lightRgb}, 0)`);
        ctx.fillStyle = lampGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Dramatic volumetric 3D conical light shaft descending from 62px fixture to pavement (skipped in low-effects mode)
      if (!this.lowEffectsMode) {
        const mistGrad = ctx.createLinearGradient(x + 12, y - poleH + 6, x + 12, y + 6);
        mistGrad.addColorStop(0, `rgba(${lightRgb}, 0.26)`);
        mistGrad.addColorStop(0.55, `rgba(${lightRgb}, 0.08)`);
        mistGrad.addColorStop(1, `rgba(${lightRgb}, 0)`);
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.moveTo(x + 8, y - poleH + 6);
        ctx.lineTo(x + 17, y - poleH + 6);
        ctx.lineTo(x + 56 + sway * 1.6, y + 6);
        ctx.lineTo(x - 28 + sway * 1.6, y + 6);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Cast-iron flared pedestal plinth + contact shadow
    ctx.fillStyle = 'rgba(5, 7, 10, 0.54)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 2, 9, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d2228';
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 2);
    ctx.lineTo(x + 6, y + 2);
    ctx.lineTo(x + 3.5, y - 10);
    ctx.lineTo(x - 3.5, y - 10);
    ctx.closePath();
    ctx.fill();

    // Tall tapered 3D steel pole with sunlit edge highlight
    ctx.fillStyle = '#121519';
    ctx.fillRect(x - 3.2, y - poleH, 6.4, poleH + 1);
    ctx.fillStyle = '#6c7682';
    ctx.fillRect(x - 2.2, y - poleH + 1, 2.4, poleH - 1);

    // Gooseneck curved luminaire arm + 3D hood
    ctx.strokeStyle = '#121519';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(x, y - poleH + 4);
    ctx.quadraticCurveTo(x + 3, y - poleH - 4, x + 14, y - poleH + 1);
    ctx.stroke();
    ctx.strokeStyle = '#6c7682';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 3D lamp housing + glowing lens flare
    ctx.fillStyle = '#252b33';
    ctx.beginPath();
    ctx.ellipse(x + 13, y - poleH + 2, 7.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (on) {
      ctx.fillStyle = `rgb(${lightRgb})`;
      ctx.beginPath();
      ctx.ellipse(x + 13, y - poleH + 4, 5.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      const flare = ctx.createRadialGradient(x + 13, y - poleH + 4, 1, x + 13, y - poleH + 4, 16);
      flare.addColorStop(0, `rgba(${lightRgb}, 0.72)`);
      flare.addColorStop(1, `rgba(${lightRgb}, 0)`);
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(x + 13, y - poleH + 4, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  public renderDeadTree3D(ctx: CanvasRenderingContext2D, p: CityProp, time = 0): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = p.x;
    const y = p.y * S;
    const windSway = Math.sin(time * 1.8 + p.seed * 0.7) * 3.6;
    const upperSway = Math.sin(time * 2.2 + p.seed * 0.7 + 0.6) * 5.0;

    // Ground contact AO directly under trunk base (angled canopy shadow is cast in Pass A!)
    ctx.fillStyle = 'rgba(5, 7, 10, 0.52)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 3, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.mapId === 'frozen_outpost') {
      // Tall 3D snow-covered Arctic pine tree with lit left & shaded right slopes
      ctx.fillStyle = '#3b2c22';
      ctx.fillRect(x - 3.5, y - 14, 7, 16);
      const tiers = [
        { yOff: -14, w: 23, h: 22 },
        { yOff: -30, w: 17, h: 20 },
        { yOff: -44, w: 12, h: 17 },
      ];
      for (const t of tiers) {
        const apexX = x + windSway * 0.45;
        const apexY = y + t.yOff - t.h;
        ctx.fillStyle = '#1b3b34';
        ctx.beginPath();
        ctx.moveTo(x - t.w, y + t.yOff);
        ctx.lineTo(x + t.w, y + t.yOff);
        ctx.lineTo(apexX, apexY);
        ctx.closePath();
        ctx.fill();
        // Sunlit left facet
        ctx.fillStyle = '#2d5c52';
        ctx.beginPath();
        ctx.moveTo(x - t.w, y + t.yOff);
        ctx.lineTo(x, y + t.yOff + 2);
        ctx.lineTo(apexX, apexY);
        ctx.closePath();
        ctx.fill();
        // Snow cap
        ctx.fillStyle = '#eaf7ff';
        ctx.beginPath();
        ctx.moveTo(x - t.w * 0.66, y + t.yOff - t.h * 0.36);
        ctx.lineTo(x + t.w * 0.66, y + t.yOff - t.h * 0.36);
        ctx.lineTo(apexX, apexY);
        ctx.closePath();
        ctx.fill();
      }
      return;
    }

    if (this.mapId === 'crimson_desert') {
      ctx.fillStyle = '#8a522d';
      ctx.beginPath();
      ctx.ellipse(x + 12, y - 3, 12, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b57445';
      ctx.beginPath();
      ctx.ellipse(x + 10, y - 5, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#336138';
      ctx.beginPath();
      ctx.roundRect(x - 6, y - 42, 12, 44, 6);
      ctx.roundRect(x - 16, y - 28, 12, 7, 3);
      ctx.roundRect(x - 16, y - 38, 7, 15, 3);
      ctx.roundRect(x + 5, y - 24, 12, 7, 3);
      ctx.roundRect(x + 10, y - 35, 7, 15, 3);
      ctx.fill();
      ctx.fillStyle = '#5da35a';
      ctx.fillRect(x - 3.5, y - 40, 3, 39);
      return;
    }

    if (this.mapId === 'obsidian_citadel') {
      ctx.fillStyle = '#140c10';
      ctx.beginPath();
      ctx.moveTo(x - 14, y + 2);
      ctx.lineTo(x - 5, y - 48);
      ctx.lineTo(x + 9, y - 34);
      ctx.lineTo(x + 15, y + 2);
      ctx.closePath();
      ctx.fill();
      // Sunlit crystal face
      ctx.fillStyle = '#2d1a24';
      ctx.beginPath();
      ctx.moveTo(x - 14, y + 2);
      ctx.lineTo(x - 5, y - 48);
      ctx.lineTo(x + 1, y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ff5436';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 2, y);
      ctx.lineTo(x - 4, y - 40);
      ctx.stroke();
      return;
    }

    if (this.mapId === 'ancient_jungle' || this.mapId === 'sunken_temple') {
      ctx.strokeStyle = this.mapId === 'ancient_jungle' ? '#5c4128' : '#7a5934';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x, y + 2);
      ctx.quadraticCurveTo(x + 5 + windSway * 0.4, y - 20, x + windSway, y - 44);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
      const topX = x + windSway;
      const topY = y - 44;
      const frondCol = this.mapId === 'ancient_jungle' ? '#369c42' : '#4d9948';
      for (let f = 0; f < 7; f++) {
        const a = (f / 7) * Math.PI * 2 + 0.3;
        const fx = topX + Math.cos(a) * 24;
        const fy = topY + Math.sin(a) * 14 + 6;
        ctx.strokeStyle = f % 2 === 0 ? frondCol : '#24662c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(topX + Math.cos(a) * 14, topY + Math.sin(a) * 5 - 8, fx, fy);
        ctx.stroke();
      }
      return;
    }

    if (this.mapId === 'cursed_swamp') {
      ctx.fillStyle = '#382a1e';
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 3);
      ctx.lineTo(x + 8, y + 3);
      ctx.lineTo(x + 3.5 + windSway * 0.4, y - 36);
      ctx.lineTo(x - 3.5 + windSway * 0.4, y - 36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#13332b';
      ctx.beginPath();
      ctx.arc(x + windSway, y - 36, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#23594a';
      ctx.beginPath();
      ctx.arc(x - 4 + upperSway * 0.8, y - 41, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5ab89f';
      ctx.lineWidth = 1.6;
      for (let m = -14; m <= 14; m += 7) {
        ctx.beginPath();
        ctx.moveTo(x + m + windSway * 0.8, y - 28);
        ctx.lineTo(x + m + upperSway, y - 10);
        ctx.stroke();
      }
      return;
    }

    if (this.mapId === 'crystal_cavern') {
      ctx.fillStyle = '#8b9cc4';
      ctx.fillRect(x - 4, y - 28, 8, 30);
      ctx.fillStyle = '#c4d4f5';
      ctx.fillRect(x - 4, y - 28, 3, 28);
      const capGrad = ctx.createRadialGradient(x - 4, y - 34, 2, x, y - 28, 22);
      capGrad.addColorStop(0, '#c2fcff');
      capGrad.addColorStop(0.55, '#686ef5');
      capGrad.addColorStop(1, '#2a1d63');
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.ellipse(x, y - 28, 21, 12, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c4fbff';
      ctx.beginPath();
      ctx.arc(x - 7, y - 33, 2.5, 0, Math.PI * 2);
      ctx.arc(x + 6, y - 32, 2.8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (this.mapId === 'meteor_crater') {
      const hover = Math.sin(time * 3.2 + p.seed) * 5;
      ctx.fillStyle = 'rgba(244, 96, 255, 0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 16, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d448f5';
      ctx.beginPath();
      ctx.moveTo(x, y - 48 + hover);
      ctx.lineTo(x + 12, y - 22 + hover);
      ctx.lineTo(x, y - 8 + hover);
      ctx.lineTo(x - 12, y - 22 + hover);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7ef8ff';
      ctx.beginPath();
      ctx.moveTo(x, y - 48 + hover);
      ctx.lineTo(x - 12, y - 22 + hover);
      ctx.lineTo(x, y - 19 + hover);
      ctx.closePath();
      ctx.fill();
      return;
    }

    // Standard urban 3D wind-swaying tree with cylindrical shaded trunk & 4-tier volumetric crown
    ctx.fillStyle = '#291e16';
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 2);
    ctx.lineTo(x + 5, y + 2);
    ctx.lineTo(x + 3.5 + windSway * 0.45, y - 28);
    ctx.lineTo(x - 3.5 + windSway * 0.45, y - 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4f3b2c';
    ctx.beginPath();
    ctx.moveTo(x - 4.5, y + 2);
    ctx.lineTo(x, y + 2);
    ctx.lineTo(x + windSway * 0.45, y - 28);
    ctx.lineTo(x - 3.2 + windSway * 0.45, y - 28);
    ctx.closePath();
    ctx.fill();

    // Deep shaded lower canopy
    ctx.fillStyle = '#1b2418';
    ctx.beginPath();
    ctx.arc(x + 2 + windSway, y - 28, 22, 0, Math.PI * 2);
    ctx.fill();
    // Mid foliage sphere
    ctx.fillStyle = '#2b3b25';
    ctx.beginPath();
    ctx.arc(x - 2 + windSway * 0.95, y - 32, 18, 0, Math.PI * 2);
    ctx.fill();
    // Upper lit canopy lobe
    ctx.fillStyle = '#3c5233';
    ctx.beginPath();
    ctx.arc(x - 5 + upperSway, y - 37, 13, 0, Math.PI * 2);
    ctx.fill();
    // Sunlit crown highlight
    ctx.fillStyle = '#537047';
    ctx.beginPath();
    ctx.arc(x - 7 + upperSway * 0.95, y - 41, 7.5, 0, Math.PI * 2);
    ctx.fill();

    const leafPhase = (time * 0.45 + p.seed * 0.27) % 1;
    const lx = x + upperSway + leafPhase * 18 - 6;
    const ly = y - 30 + leafPhase * 32;
    ctx.fillStyle = `rgba(98, 130, 74, ${(1 - leafPhase) * 0.78})`;
    ctx.fillRect(lx, ly, 3.2, 2.2);
  }

  public renderCratePile3D(ctx: CanvasRenderingContext2D, p: CityProp): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = p.x;
    const y = p.y * S;

    const drawCrateBox = (bx: number, by: number, bw: number, bh: number, ext: number, skew: number) => {
      const rx = bx - skew;
      const ry = by - ext;
      // Right 3D shaded wall
      ctx.fillStyle = '#362718';
      ctx.beginPath();
      ctx.moveTo(bx + bw, by);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(rx + bw, ry + bh);
      ctx.lineTo(rx + bw, ry);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111214';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Front 3D wooden face with diagonal X-brace
      ctx.fillStyle = '#59422b';
      ctx.beginPath();
      ctx.moveTo(bx, by + bh);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(rx + bw, ry + bh);
      ctx.lineTo(rx, ry + bh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#3b2a1a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + 2, by + bh - 1);
      ctx.lineTo(rx + bw - 2, ry + bh + 1);
      ctx.stroke();

      // Sunlit 3D top lid
      ctx.fillStyle = '#75593c';
      ctx.fillRect(rx, ry, bw, bh);
      ctx.fillStyle = 'rgba(255, 236, 200, 0.16)';
      ctx.fillRect(rx + 1, ry + 1, bw - 2, 2);
      ctx.strokeStyle = '#2e2014';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(rx, ry, bw, bh);
    };

    // Lower larger 3D supply crate + upper offset smaller 3D crate
    drawCrateBox(x - 14, y - 6, 26, 13, 15, 6);
    drawCrateBox(x - 9, y - 20, 17, 9, 12, 4.5);
  }

  public renderSurpriseChest(ctx: CanvasRenderingContext2D, chest: SurpriseChest, time: number): void {
    const S = WORLD_PERSPECTIVE_Y;
    const cx = chest.x;
    const baseCy = chest.y * S;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.5 + chest.pulsePhase);
    const accentByType: Record<UpgradeKey, string> = {
      weapon: '#e87f35',
      health: '#d94848',
      speed: '#3fb37f',
      shield: '#4c94d8',
    };
    const accent = accentByType[chest.rewardType];

    if (chest.opened) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, 1 - chest.openAnim * 0.65);
      ctx.fillStyle = '#141517';
      ctx.fillRect(cx - 16, baseCy - 14, 32, 20);
      ctx.fillStyle = '#3d3326';
      ctx.fillRect(cx - 14, baseCy - 12, 28, 16);
      ctx.fillStyle = '#1b1814';
      ctx.fillRect(cx - 10, baseCy - 8, 20, 8);
      ctx.restore();
      return;
    }

    const lift = 6 + Math.sin(time * 3.5 + chest.pulsePhase) * 3.2;
    const shadowScale = 1 - (lift - 3) * 0.03;

    // Ground beacon ellipse + crisp amber square loot signifier matching shape-coded HUD/minimap
    ctx.fillStyle = 'rgba(255, 196, 97, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, baseCy + 5, 26 + pulse * 6, (26 + pulse * 6) * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 196, 97, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, baseCy + 5, 22 + pulse * 4, (22 + pulse * 4) * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Directional 3D shadow beneath hovering chest
    ctx.fillStyle = 'rgba(4, 6, 10, 0.58)';
    ctx.beginPath();
    ctx.ellipse(cx + 5, baseCy + 7, 20 * shadowScale, 8 * shadowScale, 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Ascending vertical 3D golden loot beam shaft (omitted in low-effects mode)
    if (!this.lowEffectsMode) {
      const beamGrad = ctx.createLinearGradient(cx, baseCy - 72, cx, baseCy + 2);
      beamGrad.addColorStop(0, 'rgba(255, 196, 97, 0)');
      beamGrad.addColorStop(0.55, `rgba(255, 196, 97, ${0.13 + pulse * 0.07})`);
      beamGrad.addColorStop(1, `rgba(255, 196, 97, ${0.26 + pulse * 0.10})`);
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 13, baseCy - 72);
      ctx.lineTo(cx + 13, baseCy - 72);
      ctx.lineTo(cx + 20, baseCy + 4);
      ctx.lineTo(cx - 20, baseCy + 4);
      ctx.closePath();
      ctx.fill();
    }

    // True 3D oblique military supply chest (front face + right 3D side wall + beveled raised lid)
    const bx = cx - 15;
    const by = baseCy - lift;
    const bw = 30;
    const bh = 12;
    const ext = 18;
    const skew = 7;
    const rx = bx - skew * 0.5;
    const ry = by - ext;

    // Right 3D shaded wall
    ctx.fillStyle = '#332d1f';
    ctx.beginPath();
    ctx.moveTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(rx + bw, ry + bh);
    ctx.lineTo(rx + bw, ry);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0d0f12';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Front 3D chest face
    ctx.fillStyle = '#544c36';
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(rx + bw, ry + bh);
    ctx.lineTo(rx, ry + bh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Steel side straps on front
    ctx.fillStyle = '#25282c';
    ctx.fillRect(rx + 2, ry + bh, 5, ext - 2);
    ctx.fillRect(rx + bw - 7, ry + bh, 5, ext - 2);

    // Top 3D beveled lid
    ctx.fillStyle = '#786d4e';
    ctx.fillRect(rx, ry, bw, bh);
    ctx.fillStyle = 'rgba(255, 245, 210, 0.25)';
    ctx.fillRect(rx + 1, ry + 1, bw - 2, 2.5);
    ctx.strokeStyle = '#0d0f12';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(rx, ry, bw, bh);
    ctx.fillStyle = '#25282c';
    ctx.fillRect(rx + 2, ry, 5, bh);
    ctx.fillRect(rx + bw - 7, ry, 5, bh);

    // Glowing golden lock clasp + reward gem
    ctx.fillStyle = '#f5c249';
    ctx.fillRect(rx + bw * 0.5 - 4, ry + bh - 3, 8, 9);
    ctx.fillStyle = accent;
    ctx.fillRect(rx + bw * 0.5 - 2, ry + bh - 1, 4, 5);

    ctx.font = '700 12px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0e1012';
    ctx.fillText('SÜRPRİZ', cx + 1, ry - 9);
    ctx.fillStyle = '#ffe078';
    ctx.fillText('SÜRPRİZ', cx, ry - 10);
  }

  public renderCoin(ctx: CanvasRenderingContext2D, coin: CoinPickup, time: number): void {
    const S = WORLD_PERSPECTIVE_Y;
    const cx = coin.x;
    const cy = coin.y * S;
    const spin = Math.abs(Math.cos(time * 6 + coin.id));
    const rx = Math.max(2.6, 6.8 * spin);
    const lift = 6.5 + Math.sin(time * 5 + coin.id) * 2.8;
    const shadowScale = 1 - (lift - 3.7) * 0.04;

    // Ground shadow + subtle amber loot ring cue for instant readability on dark asphalt
    ctx.fillStyle = 'rgba(4, 6, 10, 0.5)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 5, 6 * shadowScale, 2.6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 196, 97, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 8.2, 4.1, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 3D metallic coin thickness rim (visible as it rotates!)
    const rimThick = (1 - spin) * 2.6 + 1.1;
    ctx.fillStyle = '#8c5f11';
    ctx.beginPath();
    ctx.ellipse(cx + rimThick, cy - lift, rx + 1.2, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#19140a';
    ctx.beginPath();
    ctx.ellipse(cx, cy - lift, rx + 1.4, 7.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ebb031';
    ctx.beginPath();
    ctx.ellipse(cx, cy - lift, rx, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (rx > 3.4) {
      ctx.fillStyle = '#fff0a6';
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.2, cy - lift - 1.4, rx * 0.48, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
