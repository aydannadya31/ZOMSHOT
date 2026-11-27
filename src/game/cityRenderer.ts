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
 * Foreshortening ratio along the world Y axis to create a genuine 3/4 oblique side-angled
 * 2.5D perspective instead of a flat top-down camera, matching the 3/4 character sprites.
 */
export const WORLD_PERSPECTIVE_Y = 0.8;

export function getBuildingExtrusionHeight(o: RectObstacle): number {
  return 44 + o.floors * 26;
}

export function getBuildingSideSkew(extH: number): number {
  return Math.round(extH * 0.18);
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
  private mapId: GameMapId = 'standard';
  private palette: MapBiomePalette = getGameMapSpec('standard').palette;

  constructor() {
    this.initPatterns();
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
    this.groundCache.clear();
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

    // Subtle damp mineral/oil patches across road surface
    const randPatch = seededRandom(109);
    for (let i = 0; i < 14; i++) {
      const px = randPatch() * 256;
      const py = randPatch() * 256;
      const r = 18 + randPatch() * 36;
      const grad = actx.createRadialGradient(px, py, 2, px, py, r);
      const isDark = i % 3 !== 0;
      grad.addColorStop(0, isDark ? 'rgba(12, 15, 19, 0.34)' : 'rgba(54, 60, 68, 0.14)');
      grad.addColorStop(1, 'rgba(12, 15, 19, 0)');
      actx.fillStyle = grad;
      actx.beginPath();
      actx.arc(px, py, r, 0, Math.PI * 2);
      actx.fill();
    }

    // Fine aggregate gravel & mineral flecks
    const randA = seededRandom(101);
    for (let y = 0; y < 256; y += 2) {
      for (let x = 0; x < 256; x += 2) {
        const n = randA();
        if (n < 0.17) {
          actx.fillStyle = pal.asphaltDark;
          actx.fillRect(x, y, 2, 2);
        } else if (n > 0.87) {
          actx.fillStyle = pal.asphaltLight;
          actx.fillRect(x, y, 2, 2);
        } else if (n > 0.83 && n <= 0.855) {
          actx.fillStyle = pal.sidewalkDark;
          actx.fillRect(x, y, 2, 2);
        } else if (n > 0.81 && n <= 0.822) {
          actx.fillStyle = pal.asphaltLight;
          actx.fillRect(x, y, 1.5, 1.5);
        }
      }
    }

    // Organic tar-sealed pavement cracks with subtle dry-edge catchlight
    const drawCrack = (pts: Array<[number, number]>) => {
      actx.strokeStyle = 'rgba(92, 98, 106, 0.16)';
      actx.lineWidth = 2.2;
      actx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? actx.moveTo(x + 1, y + 1) : actx.lineTo(x + 1, y + 1)));
      actx.stroke();

      actx.strokeStyle = '#0f1114';
      actx.lineWidth = 1.4;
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

  private getOrBakeGround(chunk: CityChunk): HTMLCanvasElement {
    const existing = this.groundCache.get(chunk.key);
    if (existing) return existing;

    if (this.groundCache.size > 48) {
      const oldestKey = this.groundCache.keys().next().value;
      if (oldestKey !== undefined) this.groundCache.delete(oldestKey);
    }

    const ox = chunk.cx * CHUNK_SIZE;
    const oy = chunk.cy * CHUNK_SIZE;
    const blockSize = (CHUNK_SIZE - ROAD_WIDTH) / 2;

    const ground = document.createElement('canvas');
    ground.width = CHUNK_SIZE;
    ground.height = CHUNK_SIZE;
    const gctx = ground.getContext('2d')!;

    gctx.fillStyle =
      chunk.district === 'courtyard'
        ? this.courtyardPattern || '#283024'
        : this.sidewalkPattern || '#353430';
    gctx.fillRect(0, 0, CHUNK_SIZE, CHUNK_SIZE);

    const corners = [
      { x: 0, y: 0 },
      { x: blockSize + ROAD_WIDTH, y: 0 },
      { x: 0, y: blockSize + ROAD_WIDTH },
      { x: blockSize + ROAD_WIDTH, y: blockSize + ROAD_WIDTH },
    ];
    for (const c of corners) {
      // Raised 3D weathered curbstone bezel + south vertical curb face
      gctx.fillStyle = '#5a554c';
      gctx.fillRect(c.x, c.y, blockSize, blockSize);
      gctx.fillStyle = this.sidewalkPattern || '#353430';
      gctx.fillRect(c.x + 3, c.y + 3, blockSize - 6, blockSize - 9);
      // Top bevel catchlight on sidewalk lip
      gctx.fillStyle = 'rgba(180, 178, 170, 0.1)';
      gctx.fillRect(c.x + 2, c.y + 2, blockSize - 4, 2);
      // Raised south curb face for 3/4 depth feel
      gctx.fillStyle = '#201e1b';
      gctx.fillRect(c.x, c.y + blockSize - 6, blockSize, 6);

      gctx.fillStyle =
        chunk.district === 'courtyard' ? this.courtyardPattern || '#2a3325' : '#2c2a26';
      gctx.fillRect(c.x + 28, c.y + 28, blockSize - 56, blockSize - 56);
      gctx.strokeStyle = 'rgba(14, 14, 13, 0.56)';
      gctx.lineWidth = 2;
      gctx.strokeRect(c.x + 29, c.y + 29, blockSize - 58, blockSize - 58);
    }

    // Main asphalt avenues
    gctx.fillStyle = this.asphaltPattern || '#202326';
    gctx.fillRect(0, blockSize, CHUNK_SIZE, ROAD_WIDTH);
    gctx.fillRect(blockSize, 0, ROAD_WIDTH, CHUNK_SIZE);

    // Realistic dual dark tire-track wear lanes along both avenues
    gctx.fillStyle = 'rgba(10, 12, 15, 0.2)';
    const laneOffsets = [ROAD_WIDTH * 0.22, ROAD_WIDTH * 0.36, ROAD_WIDTH * 0.64, ROAD_WIDTH * 0.78];
    for (const off of laneOffsets) {
      gctx.fillRect(0, blockSize + off - 4, CHUNK_SIZE, 8);
      gctx.fillRect(blockSize + off - 4, 0, 8, CHUNK_SIZE);
    }

    // Soft ambient-occlusion gutter shadows along raised curbs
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

    // Corner storm-drain steel grates nestled into gutters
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

    // Arena-styled lane dashes
    gctx.fillStyle = this.palette.laneStripe;
    const mid = blockSize + ROAD_WIDTH * 0.5;
    for (let x = 16; x < blockSize - 24; x += 48) {
      gctx.fillRect(x, mid - 2, 22, 3.5);
      gctx.fillRect(x + blockSize + ROAD_WIDTH, mid - 2, 22, 3.5);
    }
    for (let y = 16; y < blockSize - 24; y += 48) {
      gctx.fillRect(mid - 2, y, 3.5, 22);
      gctx.fillRect(mid - 2, y + blockSize + ROAD_WIDTH, 3.5, 22);
    }

    // Weathered faded crosswalk stripes with subtle wear
    gctx.fillStyle = 'rgba(196, 192, 180, 0.14)';
    for (let i = 0; i < 6; i++) {
      const offset = 18 + i * 28;
      gctx.fillRect(blockSize + offset, blockSize - 15, 13, 13);
      gctx.fillRect(blockSize + offset, blockSize + ROAD_WIDTH + 2, 13, 13);
      gctx.fillRect(blockSize - 15, blockSize + offset, 13, 13);
      gctx.fillRect(blockSize + ROAD_WIDTH + 2, blockSize + offset, 13, 13);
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

    this.groundCache.set(chunk.key, ground);
    return ground;
  }

  public renderChunkGround(ctx: CanvasRenderingContext2D, chunk: CityChunk): void {
    const ground = this.getOrBakeGround(chunk);
    ctx.drawImage(ground, chunk.cx * CHUNK_SIZE, chunk.cy * CHUNK_SIZE);
  }

  /**
   * Renders angled directional ground shadows in world-ground space (scaled by WORLD_PERSPECTIVE_Y)
   * beneath all actors so buildings & vehicles cast crisp 3D shadows across the avenues.
   */
  public renderChunkCastShadows(ctx: CanvasRenderingContext2D, chunk: CityChunk): void {
    ctx.fillStyle = 'rgba(5, 7, 9, 0.44)';
    for (let i = 0; i < chunk.obstacles.length; i++) {
      const o = chunk.obstacles[i];
      if (o.kind === 'building') {
        const ext = getBuildingExtrusionHeight(o);
        const sx = ext * 0.48;
        const sy = ext * 0.24;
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
        ctx.fillRect(o.x + 8, o.y + 8, o.w, o.h);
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
        const rx = (5 + phase * 15);
        const ry = rx * 0.55;
        ctx.strokeStyle = `rgba(148, 190, 206, ${(1 - phase) * 0.36})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(p.x + ((p.seed % 7) - 3), p.y + ((p.seed % 5) - 2), rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'manhole') {
        const puff = (time * 0.55 + p.seed * 0.23) % 1;
        ctx.fillStyle = `rgba(175, 186, 192, ${(1 - puff) * 0.14})`;
        ctx.beginPath();
        ctx.ellipse(p.x + Math.sin(time * 1.4 + p.seed) * 4, p.y - puff * 10, 7 + puff * 9, 4 + puff * 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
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
   * Renders a true 2.5D Oblique 3D multi-story building in upright 1:1 projected space
   * (baseY = o.y * WORLD_PERSPECTIVE_Y, baseH = o.h * WORLD_PERSPECTIVE_Y).
   * Features south front facade with multi-story windows & entrance, slanted darker right side wall,
   * elevated parapet roof deck, and unmistakable Emerald-Teal styling for Safe-House rest buildings.
   */
  public renderBuilding3D(
    ctx: CanvasRenderingContext2D,
    o: RectObstacle,
    time: number,
    options?: {
      fadeBehindPlayer?: boolean;
      highlightSafeHouse?: boolean;
      isRestingHere?: boolean;
    }
  ): void {
    const S = WORLD_PERSPECTIVE_Y;
    const bx = o.x;
    const by = o.y * S;
    const bw = o.w;
    const bh = o.h * S;

    const extH = getBuildingExtrusionHeight(o);
    const skewX = getBuildingSideSkew(extH);

    // Elevated roof rectangle shifted up-left by (-skewX, -extH) so Front & Right 3D walls are visible
    const rx = bx - skewX;
    const ry = by - extH;

    const isSafe = Boolean(o.isSafeHouse);
    const roofPalettes = ['#262a2f', '#2f2924', '#242d27', '#322927'];
    const trimPalettes = ['#4a4f56', '#564c42', '#424e45', '#544540'];
    const facadePalettes = ['#423c36', '#4d3930', '#384045', '#474137'];
    const sidePalettes = ['#26231f', '#2e221d', '#21272a', '#2b2721'];

    // Grounded realistic medical/military concrete emergency outpost palette for Safe-House
    const roofColor = isSafe ? '#1d4740' : roofPalettes[o.roofTone % roofPalettes.length];
    const trimColor = isSafe ? '#3c8574' : trimPalettes[o.roofTone % trimPalettes.length];
    const facadeColor = isSafe ? '#1d453d' : facadePalettes[o.variant % facadePalettes.length];
    const sideColor = isSafe ? '#122c27' : sidePalettes[o.variant % sidePalettes.length];
    const wallOverlay =
      isSafe || o.variant % 2 === 0 ? this.concreteOverlayPattern : this.brickOverlayPattern;

    ctx.save();
    if (options?.fadeBehindPlayer) {
      ctx.globalAlpha = 0.42;
    }

    // 1. Right (East) 3D Side Wall with weathered masonry/concrete texture & vertical AO shading
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(rx + bw, ry + bh);
    ctx.lineTo(rx + bw, ry);
    ctx.closePath();
    ctx.fillStyle = sideColor;
    ctx.fill();
    ctx.clip();
    if (wallOverlay) {
      ctx.fillStyle = wallOverlay;
      ctx.fillRect(rx + bw - 2, ry - 2, skewX + 4, bh + extH + 4);
    }
    const sideGrad = ctx.createLinearGradient(0, ry, 0, by + bh);
    sideGrad.addColorStop(0, 'rgba(120, 145, 175, 0.08)');
    sideGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.06)');
    sideGrad.addColorStop(1, 'rgba(5, 7, 9, 0.48)');
    ctx.fillStyle = sideGrad;
    ctx.fillRect(rx + bw - 2, ry - 2, skewX + 4, bh + extH + 4);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(rx + bw, ry + bh);
    ctx.lineTo(rx + bw, ry);
    ctx.closePath();
    ctx.strokeStyle = '#0e1013';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle horizontal floor joints on right side wall
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = 1.4;
    for (let fl = 1; fl <= o.floors; fl++) {
      const t = fl / (o.floors + 0.5);
      const yBase = by + bh * 0.15;
      const sx0 = bx + bw - skewX * t;
      const sy0 = yBase - extH * t;
      const sy1 = by + bh - extH * t;
      ctx.beginPath();
      ctx.moveTo(sx0, sy0);
      ctx.lineTo(sx0, sy1);
      ctx.stroke();
    }

    // 2. South (Front) 3D Facade Wall with procedural brick/concrete + vertical moonlight/plinth gradient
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
    if (wallOverlay) {
      ctx.fillStyle = wallOverlay;
      ctx.fillRect(rx - 2, ry + bh - 2, bw + skewX + 4, extH + 4);
    }
    const facadeGrad = ctx.createLinearGradient(0, ry + bh, 0, by + bh);
    facadeGrad.addColorStop(0, isSafe ? 'rgba(128, 224, 198, 0.14)' : 'rgba(148, 172, 200, 0.1)');
    facadeGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.04)');
    facadeGrad.addColorStop(1, 'rgba(7, 9, 12, 0.5)');
    ctx.fillStyle = facadeGrad;
    ctx.fillRect(rx - 2, ry + bh - 2, bw + skewX + 4, extH + 4);
    if (!isSafe && this.mapId !== 'standard') {
      ctx.fillStyle = this.palette.buildingTint;
      ctx.fillRect(rx - 2, ry + bh - 2, bw + skewX + 4, extH + 4);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(rx + bw, ry + bh);
    ctx.lineTo(rx, ry + bh);
    ctx.closePath();
    ctx.strokeStyle = '#0e1013';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Ground damp plinth along bottom edge
    ctx.fillStyle = 'rgba(9, 11, 13, 0.46)';
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx + bw - skewX * 0.13, by + bh - extH * 0.13);
    ctx.lineTo(bx - skewX * 0.13, by + bh - extH * 0.13);
    ctx.closePath();
    ctx.fill();

    // Multi-story recessed windows with stone sills, grime streaks, glass sheen & warm interiors
    const winCols = Math.max(2, Math.floor((bw - 24) / 34));
    const winStep = (bw - 24) / winCols;
    const rows = Math.max(1, o.floors);

    for (let row = 0; row < rows; row++) {
      const t = (row + 0.72) / (rows + 0.55);
      const rowOffsetX = -skewX * t;
      const rowY = by + bh - extH * t;

      // Subtle architectural floor cornice band with top highlight
      ctx.strokeStyle = 'rgba(12, 14, 16, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + rowOffsetX + 2, rowY + 12);
      ctx.lineTo(bx + bw + rowOffsetX - 2, rowY + 12);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200, 198, 190, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + rowOffsetX + 2, rowY + 10.5);
      ctx.lineTo(bx + bw + rowOffsetX - 2, rowY + 10.5);
      ctx.stroke();

      for (let col = 0; col < winCols; col++) {
        if (row === 0 && col === Math.floor(winCols / 2)) continue;
        const wx = Math.round(bx + 15 + col * winStep + rowOffsetX);
        const wy = Math.round(rowY - 6);
        const ww = 16;
        const wh = 15;

        // Subtle vertical rain-grime stain beneath window sill
        ctx.fillStyle = 'rgba(8, 10, 12, 0.2)';
        ctx.fillRect(wx + 1, wy + wh + 2, ww - 2, 7);

        // Recessed stone frame + bottom concrete sill
        ctx.fillStyle = '#0d1013';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = isSafe ? '#4f9c88' : '#635d54';
        ctx.fillRect(wx - 1.5, wy + wh, ww + 3, 2.5);

        const winHash = o.variant + row * 3 + col * 5;
        if (isSafe) {
          // Warm shielded medical outpost interior glow
          ctx.fillStyle = '#3ab091';
          ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
          ctx.fillStyle = 'rgba(195, 255, 236, 0.72)';
          ctx.fillRect(wx + 3, wy + 3, 4, 6);
          // Window mullion bar
          ctx.fillStyle = '#18362f';
          ctx.fillRect(wx + 2, wy + 8, ww - 4, 1.5);
        } else if (winHash % 6 === 0) {
          // Warm flickering survivor lantern behind dusty glass
          const flick = 0.68 + Math.sin(time * 5.8 + o.x * 0.1 + row * 2 + col * 3) * 0.24;
          ctx.fillStyle = `rgba(202, 134, 54, ${flick})`;
          ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
          ctx.fillStyle = `rgba(255, 212, 130, ${flick * 0.6})`;
          ctx.fillRect(wx + 4, wy + 4, 5, 5);
          ctx.fillStyle = 'rgba(18, 16, 14, 0.65)';
          ctx.fillRect(wx + ww * 0.5 - 0.5, wy + 2, 1.2, wh - 4);
        } else if (winHash % 3 === 0) {
          // Boarded-up weathered timber planks
          ctx.fillStyle = '#14191f';
          ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
          ctx.fillStyle = '#5c422c';
          ctx.fillRect(wx - 1, wy + 3, ww + 2, 3);
          ctx.fillRect(wx - 1, wy + wh - 6, ww + 2, 3);
          ctx.fillStyle = '#3b2819';
          ctx.fillRect(wx, wy + 5, ww, 1);
        } else {
          // Dark shattered/reflective night glass pane
          ctx.fillStyle = '#141c24';
          ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
          ctx.strokeStyle = 'rgba(155, 185, 215, 0.22)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(wx + 3, wy + 10);
          ctx.lineTo(wx + 11, wy + 3);
          ctx.stroke();
        }
      }
    }

    // Ground-floor recessed entrance doorway + concrete awning
    const doorX = Math.round(bx + bw * 0.5 - 11);
    const doorY = Math.round(by + bh - 24);
    ctx.fillStyle = '#0d1013';
    ctx.fillRect(doorX - 3, doorY - 4, 28, 28);
    ctx.fillStyle = isSafe ? '#2e806b' : '#33261d';
    ctx.fillRect(doorX, doorY, 22, 24);
    // Overhead concrete lintel
    ctx.fillStyle = isSafe ? '#55a892' : '#57524a';
    ctx.fillRect(doorX - 4, doorY - 4, 30, 3);
    if (isSafe) {
      ctx.fillStyle = '#a4ffe5';
      ctx.fillRect(doorX + 5, doorY + 4, 12, 7);
      // Warm doorway spill onto sidewalk
      const spill = ctx.createRadialGradient(doorX + 11, by + bh + 4, 2, doorX + 11, by + bh + 4, 36);
      spill.addColorStop(0, 'rgba(92, 232, 194, 0.24)');
      spill.addColorStop(1, 'rgba(92, 232, 194, 0)');
      ctx.fillStyle = spill;
      ctx.beginPath();
      ctx.ellipse(doorX + 11, by + bh + 5, 36, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // External galvanized steel climb ladder on Safe-House front wall
    if (isSafe) {
      const ladBotX = bx + bw - 24;
      const ladBotY = by + bh - 2;
      const ladTopX = rx + bw - 24;
      const ladTopY = ry + bh;
      // Ladder drop shadow on concrete wall
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ladBotX - 2, ladBotY);
      ctx.lineTo(ladTopX - 2, ladTopY);
      ctx.moveTo(ladBotX + 8, ladBotY);
      ctx.lineTo(ladTopX + 8, ladTopY);
      ctx.stroke();

      ctx.strokeStyle = '#c5d6d2';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ladBotX - 5, ladBotY);
      ctx.lineTo(ladTopX - 5, ladTopY);
      ctx.moveTo(ladBotX + 5, ladBotY);
      ctx.lineTo(ladTopX + 5, ladTopY);
      const rungs = 7;
      for (let r = 1; r <= rungs; r++) {
        const f = r / (rungs + 1);
        const rxp = ladBotX + (ladTopX - ladBotX) * f;
        const ryp = ladBotY + (ladTopY - ladBotY) * f;
        ctx.moveTo(rxp - 5, ryp);
        ctx.lineTo(rxp + 5, ryp);
      }
      ctx.stroke();
    }

    // 3. Elevated 3D Roof Deck with tar-felt texture & concrete parapet coping
    ctx.fillStyle = '#0d1013';
    ctx.fillRect(rx - 2, ry - 2, bw + 4, bh + 4);
    ctx.fillStyle = trimColor;
    ctx.fillRect(rx, ry, bw, bh);
    // Moonlight catchlight on north & west parapet coping
    ctx.fillStyle = isSafe ? 'rgba(165, 245, 224, 0.24)' : 'rgba(205, 215, 225, 0.14)';
    ctx.fillRect(rx, ry, bw, 2);
    ctx.fillRect(rx, ry, 2, bh);

    ctx.fillStyle = roofColor;
    ctx.fillRect(rx + 6, ry + 6, bw - 12, bh - 12);
    if (this.roofTarOverlayPattern) {
      ctx.fillStyle = this.roofTarOverlayPattern;
      ctx.fillRect(rx + 6, ry + 6, bw - 12, bh - 12);
    }
    if (!isSafe && this.mapId !== 'standard') {
      ctx.fillStyle = this.palette.roofTint;
      ctx.fillRect(rx + 6, ry + 6, bw - 12, bh - 12);
    }

    // Inner parapet drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.fillRect(rx + 6, ry + 6, bw - 12, 6);
    ctx.fillRect(rx + 6, ry + 6, 6, bh - 12);

    if (isSafe) {
      // Realistic Emergency Medical / Outpost Helipad Roof Deck
      const pulse = 0.65 + Math.sin(time * 3.6) * 0.35;
      const padCx = rx + bw * 0.5;
      const padCy = ry + bh * 0.5;

      // Painted weathered deck border & corner sandbag reinforcement blocks
      ctx.strokeStyle =
        options?.highlightSafeHouse || options?.isRestingHere
          ? `rgba(138, 250, 218, ${0.72 + pulse * 0.26})`
          : 'rgba(94, 214, 182, 0.54)';
      ctx.lineWidth = options?.highlightSafeHouse ? 2.6 : 1.8;
      ctx.strokeRect(rx + 12, ry + 12, bw - 24, bh - 24);

      // Corner sandbags
      ctx.fillStyle = '#5e5646';
      ctx.fillRect(rx + 8, ry + 8, 12, 5);
      ctx.fillRect(rx + bw - 20, ry + 8, 12, 5);

      // Weathered painted medical cross emblem
      ctx.fillStyle = 'rgba(155, 245, 220, 0.24)';
      ctx.fillRect(padCx - 16, padCy - 5, 32, 10);
      ctx.fillRect(padCx - 5, padCy - 16, 10, 32);

      // Soft warm emerald roof beacon floodlight
      const roofGlow = ctx.createRadialGradient(padCx, padCy, 4, padCx, padCy, Math.max(bw, bh) * 0.45);
      roofGlow.addColorStop(0, `rgba(110, 240, 204, ${0.12 + pulse * 0.08})`);
      roofGlow.addColorStop(1, 'rgba(110, 240, 204, 0)');
      ctx.fillStyle = roofGlow;
      ctx.fillRect(rx + 6, ry + 6, bw - 12, bh - 12);

      // Crisp rooftop label along lower parapet lip
      ctx.font = '700 12px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#071713';
      ctx.fillText('MOLA ÇATISI', padCx + 1, ry + bh - 11);
      ctx.fillStyle = '#9efce2';
      ctx.fillText('MOLA ÇATISI', padCx, ry + bh - 12);

      // Subtle glowing beacon around entrance when player can climb up
      if (options?.highlightSafeHouse && !options?.isRestingHere) {
        ctx.strokeStyle = `rgba(112, 245, 208, ${0.5 + pulse * 0.45})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(bx + bw * 0.5, by + bh + 12, 34, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (bw > 86 && bh > 56) {
      // 3D Rooftop HVAC unit with cast shadow & spinning fan blades
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fillRect(rx + 20, ry + 18, 26, 20);
      ctx.fillStyle = '#15181b';
      ctx.fillRect(rx + 16, ry + 15, 26, 22);
      ctx.fillStyle = '#4e545c';
      ctx.fillRect(rx + 17, ry + 12, 24, 18);
      ctx.fillStyle = '#68707a';
      ctx.fillRect(rx + 17, ry + 12, 24, 2);
      ctx.fillStyle = '#1d2227';
      ctx.fillRect(rx + 21, ry + 15, 16, 11);

      const fanCx = rx + 29;
      const fanCy = ry + 20.5;
      const fanAngle = time * (2.6 + (o.variant % 3) * 0.9) + o.x * 0.05;
      ctx.save();
      ctx.translate(fanCx, fanCy);
      ctx.rotate(fanAngle);
      ctx.strokeStyle = '#7e8994';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.moveTo(0, -4);
      ctx.lineTo(0, 4);
      ctx.stroke();
      ctx.restore();

      if (o.variant % 2 === 0) {
        // Skylight hatch with dark glass sheen
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.fillRect(rx + bw - 37, ry + 18, 22, 16);
        ctx.fillStyle = '#5c4636';
        ctx.fillRect(rx + bw - 40, ry + 15, 22, 16);
        ctx.fillStyle = '#1b242c';
        ctx.fillRect(rx + bw - 37, ry + 18, 16, 10);
        ctx.strokeStyle = 'rgba(155, 185, 210, 0.2)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rx + bw - 35, ry + 26);
        ctx.lineTo(rx + bw - 26, ry + 19);
        ctx.stroke();
      } else {
        // Rooftop communications box with blinking aviation warning LED
        ctx.fillStyle = '#303b2e';
        ctx.fillRect(rx + bw - 38, ry + bh - 26, 20, 12);
        const blink = Math.sin(time * 3.8 + o.y * 0.05) > 0.35;
        if (blink) {
          const ledGrad = ctx.createRadialGradient(
            rx + bw - 28,
            ry + bh - 20,
            1,
            rx + bw - 28,
            ry + bh - 20,
            12
          );
          ledGrad.addColorStop(0, 'rgba(255, 96, 68, 0.65)');
          ledGrad.addColorStop(1, 'rgba(255, 96, 68, 0)');
          ctx.fillStyle = ledGrad;
          ctx.beginPath();
          ctx.arc(rx + bw - 28, ry + bh - 20, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff7b61';
          ctx.fillRect(rx + bw - 29.5, ry + bh - 21.5, 3, 3);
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
    const ext = 14;
    const horiz = o.w > o.h;
    const bodyColors = ['#663d30', '#42524d', '#544d3b'];
    const sideColors = ['#45281f', '#2b3632', '#383327'];
    const color = bodyColors[o.variant % bodyColors.length];
    const sideColor = sideColors[o.variant % sideColors.length];

    // Lower 3D car body side facing south
    ctx.fillStyle = '#121315';
    ctx.fillRect(x - 2, y - ext - 2, w + 4, h + ext + 4);
    ctx.fillStyle = sideColor;
    ctx.fillRect(x, y + h - ext, w, ext);

    // Wheels peeking out on south face
    ctx.fillStyle = '#141618';
    if (horiz) {
      ctx.fillRect(x + 10, y + h - 7, 14, 7);
      ctx.fillRect(x + w - 24, y + h - 7, 14, 7);
    } else {
      ctx.fillRect(x + 4, y + h - 6, 9, 6);
      ctx.fillRect(x + w - 13, y + h - 6, 9, 6);
    }

    // Upper hood + roof deck
    ctx.fillStyle = color;
    ctx.fillRect(x, y - ext, w, h);

    if (horiz) {
      // 3D raised cabin
      ctx.fillStyle = '#1c2329';
      ctx.fillRect(x + 16, y - ext + 3, 12, h - 6);
      ctx.fillRect(x + w - 22, y - ext + 4, 9, h - 8);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 28, y - ext - 4, w - 50, h - 4);
      ctx.fillStyle = '#753f24';
      ctx.fillRect(x + 4, y - ext + 5, 10, 6);
    } else {
      ctx.fillStyle = '#1c2329';
      ctx.fillRect(x + 4, y - ext + 12, w - 8, 10);
      ctx.fillRect(x + 5, y - ext + h - 18, w - 10, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 4, y - ext + 22, w - 8, h - 42);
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
      0: { kind: 'sedan', base: '#6b5344', side: '#423228', roof: '#826755', accent: '#9e7c62', stripe: '#3b2e26', cabinRearRatio: 0.24, cabinFrontRatio: 0.66, bodyHeight: 10, cabinHeight: 8, wheelPairs: 2 },
      1: { kind: 'sedan', base: '#e5b62c', side: '#a37b12', roof: '#f7cc4a', accent: '#1d1f24', stripe: '#181a1f', cabinRearRatio: 0.24, cabinFrontRatio: 0.66, bodyHeight: 10, cabinHeight: 8, wheelPairs: 2, hasTaxiSign: true },
      2: { kind: 'sedan', base: '#283852', side: '#172133', roof: '#eef2f7', accent: '#5ca9ff', stripe: '#e8eef5', cabinRearRatio: 0.23, cabinFrontRatio: 0.66, bodyHeight: 10, cabinHeight: 8, wheelPairs: 2, hasLightbar: 'police' },
      3: { kind: 'bus', base: '#b5aa8e', side: '#78705b', roof: '#cdc3a8', accent: '#3d8b8c', stripe: '#c95c3e', cabinRearRatio: 0.05, cabinFrontRatio: 0.92, bodyHeight: 13, cabinHeight: 12, wheelPairs: 2, hasGraffiti: true },
      4: { kind: 'van', base: '#d9d8d0', side: '#99978e', roof: '#ebebe4', accent: '#545b63', stripe: '#70757d', cabinRearRatio: 0.08, cabinFrontRatio: 0.78, bodyHeight: 12, cabinHeight: 10, wheelPairs: 2, hasRoofRack: true },
      5: { kind: 'van', base: '#c9652c', side: '#853c15', roof: '#e6d8bd', accent: '#f0b265', stripe: '#e6d8bd', cabinRearRatio: 0.08, cabinFrontRatio: 0.78, bodyHeight: 12, cabinHeight: 10, wheelPairs: 2, hasRoofRack: true },
      6: { kind: 'sedan', base: '#b09b79', side: '#73634a', roof: '#c7b391', accent: '#6e523a', stripe: '#856c4b', cabinRearRatio: 0.24, cabinFrontRatio: 0.66, bodyHeight: 10, cabinHeight: 8, wheelPairs: 2 },
      7: { kind: 'sedan', base: '#ebf0f5', side: '#9ba8b8', roof: '#ffffff', accent: '#1d62c9', stripe: '#1a5cc4', cabinRearRatio: 0.23, cabinFrontRatio: 0.66, bodyHeight: 10, cabinHeight: 8, wheelPairs: 2, hasPolisText: true, hasLightbar: 'police' },
      8: { kind: 'van', base: '#465245', side: '#2a3329', roof: '#5a6958', accent: '#8c997a', stripe: '#2f382e', cabinRearRatio: 0.08, cabinFrontRatio: 0.77, bodyHeight: 12, cabinHeight: 10, wheelPairs: 2 },
      9: { kind: 'van', base: '#2c3138', side: '#191c21', roof: '#3e454f', accent: '#6b7785', stripe: '#525b66', cabinRearRatio: 0.08, cabinFrontRatio: 0.78, bodyHeight: 12, cabinHeight: 10, wheelPairs: 2 },
      10: { kind: 'firetruck', base: '#c92a2a', side: '#801717', roof: '#e03b3b', accent: '#f0f4f8', stripe: '#f2f5f7', cabinRearRatio: 0.06, cabinFrontRatio: 0.90, bodyHeight: 13, cabinHeight: 11, wheelPairs: 2, hasLadder: true, hasLightbar: 'fire' },
      11: { kind: 'suv', base: '#595343', side: '#363227', roof: '#706854', accent: '#c9a66b', stripe: '#2e2a21', cabinRearRatio: 0.16, cabinFrontRatio: 0.68, bodyHeight: 12, cabinHeight: 9, wheelPairs: 2, hasSpikes: true },
      12: { kind: 'pickup', base: '#7d3428', side: '#4d1d15', roof: '#994435', accent: '#b8c2cc', stripe: '#332824', cabinRearRatio: 0.42, cabinFrontRatio: 0.72, bodyHeight: 11, cabinHeight: 9, wheelPairs: 2, hasSawblades: true },
      13: { kind: 'bus', base: '#4a4f54', side: '#2b2f33', roof: '#60666e', accent: '#d98a36', stripe: '#8f4426', cabinRearRatio: 0.05, cabinFrontRatio: 0.88, bodyHeight: 14, cabinHeight: 12, wheelPairs: 2, hasWedgePlow: true, hasSpikes: true },
      14: { kind: 'apc', base: '#4a5746', side: '#2b3328', roof: '#61705c', accent: '#8ca185', stripe: '#252b23', cabinRearRatio: 0.12, cabinFrontRatio: 0.76, bodyHeight: 14, cabinHeight: 9, wheelPairs: 3 },
    };

    const theme = THEMES[spec.variant] ?? THEMES[0];
    const bodyBase = v.depleted ? '#3c3a37' : v.hitFlash > 0 ? '#e39b6d' : theme.base;
    const bodySide = v.depleted ? '#242220' : v.hitFlash > 0 ? '#b86d42' : theme.side;
    const roofColor = v.depleted ? '#4d4a46' : v.hitFlash > 0 ? '#f0b892' : theme.roof;
    const bounce = opts.isPlayerDriving && Math.abs(v.speed) > 18 ? Math.sin(time * 30) * 1.15 : 0;

    // 1. Headlight cone projected along the exact heading direction
    if (opts.isPlayerDriving && !v.depleted) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, S);
      ctx.rotate(v.angle);
      const beamGrad = ctx.createLinearGradient(halfL - 2, 0, halfL + 220, 0);
      beamGrad.addColorStop(0, 'rgba(255, 242, 190, 0.38)');
      beamGrad.addColorStop(0.55, 'rgba(255, 224, 145, 0.14)');
      beamGrad.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(halfL - 2, -halfW + 4);
      ctx.lineTo(halfL + 220, -halfW - 52);
      ctx.lineTo(halfL + 220, halfW + 52);
      ctx.lineTo(halfL - 2, halfW - 4);
      ctx.closePath();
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

    // 3. Soft directional ground contact shadow
    ctx.save();
    ctx.translate(cx + 4, cy + 7);
    ctx.scale(1, S);
    ctx.rotate(v.angle);
    ctx.fillStyle = 'rgba(4, 6, 9, 0.62)';
    ctx.beginPath();
    ctx.roundRect(-halfL - 5, -halfW - 4, v.length + 10, v.width + 8, 9);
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

    // 6. Stacked 2.5D Lower Hull Extrusion (gives true front grille / rear bumper / side door depth at every heading!)
    const hullSlices = 4;
    for (let s = 0; s < hullSlices; s++) {
      const frac = s / (hullSlices - 1);
      const liftY = -frac * theme.bodyHeight;
      ctx.save();
      ctx.translate(cx, cy + liftY + bounce);
      ctx.scale(1, S);
      ctx.rotate(v.angle);

      if (s === 0) {
        ctx.fillStyle = '#0c0e11';
        traceHullPath(2);
        ctx.fill();
      }
      ctx.fillStyle = s === hullSlices - 1 ? bodyBase : bodySide;
      traceHullPath(0);
      ctx.fill();

      // Side body detail bands & front grille / rear brake light bars baked onto vertical walls
      if (s === 1 || s === 2) {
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
    const cabSlices = 3;
    const glassColor = opts.isPlayerDriving ? '#233b4f' : '#141e27';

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

    // 9. Rotating Roof Gun Turret for armed vehicles (Turret Van, Spiked 4x4, 6x6 War APC)
    if (spec.hasTurret) {
      const turretLift = -(theme.bodyHeight + theme.cabinHeight + 4);
      const tAngle = opts.turretAngle ?? v.angle;
      ctx.save();
      ctx.translate(cx, cy + turretLift + bounce);
      ctx.scale(1, S);
      ctx.rotate(tAngle);

      // Armored turret ring & cupola
      ctx.fillStyle = '#181c1f';
      ctx.beginPath();
      ctx.arc(0, 0, spec.variant === 14 ? 12 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = spec.variant === 14 ? '#5c6b57' : '#4a5259';
      ctx.beginPath();
      ctx.arc(0, 0, spec.variant === 14 ? 9.5 : 7, 0, Math.PI * 2);
      ctx.fill();

      // Heavy machine-gun / cannon barrel(s)
      ctx.fillStyle = '#1d2126';
      if (spec.variant === 14) {
        // Dual autocannon on 6x6 APC
        ctx.fillRect(4, -4.5, 24, 3);
        ctx.fillRect(4, 1.5, 24, 3);
        ctx.fillStyle = '#8b96a3';
        ctx.fillRect(24, -4.8, 4, 3.6);
        ctx.fillRect(24, 1.2, 4, 3.6);
      } else {
        ctx.fillRect(3, -2, 22, 4);
        ctx.fillStyle = '#9aa4b0';
        ctx.fillRect(21, -2.5, 4, 5);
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
    const ext = 14;

    ctx.fillStyle = '#141517';
    ctx.fillRect(x - 2, y - ext - 2, w + 4, h + ext + 4);
    // Front 3D face
    ctx.fillStyle = '#473e30';
    ctx.fillRect(x, y + h - ext, w, ext);
    // Top face
    ctx.fillStyle = '#665a46';
    ctx.fillRect(x, y - ext, w, h);
    ctx.fillStyle = '#7d6e56';
    for (let bx = x + 3; bx < x + w - 8; bx += 14) {
      ctx.fillRect(bx, y - ext + 3, 11, 8);
      ctx.fillRect(bx + 2, y - ext + 13, 11, 8);
    }
    ctx.fillStyle = '#85512f';
    ctx.fillRect(x + 2, y + h - ext + 4, w - 4, 5);
  }

  /**
   * Renders a hunter-deployed wooden/steel 3D roadblock barricade that physically blocks zombies
   * while allowing hunter bullets to pass over it.
   */
  public renderPlayerBarricade3D(ctx: CanvasRenderingContext2D, b: PlayerBarricade): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = b.x;
    const y = b.y * S;
    const w = b.w;
    const h = b.h * S;
    const ext = 20;

    // Ground shadow
    ctx.fillStyle = 'rgba(5, 7, 9, 0.5)';
    ctx.fillRect(x + 5, y + 4, w, h);

    // Outer dark frame
    ctx.fillStyle = '#111417';
    ctx.fillRect(x - 2, y - ext - 2, w + 4, h + ext + 4);

    // Front vertical wood & steel wall
    ctx.fillStyle = b.hitFlash > 0 ? '#d98f4e' : '#6e4c2e';
    ctx.fillRect(x, y + h - ext, w, ext);

    // Steel brackets & caution stripe along front face
    ctx.fillStyle = '#333b42';
    ctx.fillRect(x + 2, y + h - ext, 6, ext);
    ctx.fillRect(x + w - 8, y + h - ext, 6, ext);

    ctx.fillStyle = '#e8b43c';
    ctx.fillRect(x + 8, y + h - ext + 5, w - 16, 6);
    ctx.fillStyle = '#1b1d20';
    for (let sx = x + 10; sx < x + w - 12; sx += 12) {
      ctx.fillRect(sx, y + h - ext + 5, 5, 6);
    }

    // Top 3D plank ledge
    ctx.fillStyle = b.hitFlash > 0 ? '#f5b878' : '#8c643f';
    ctx.fillRect(x, y - ext, w, h);
    ctx.strokeStyle = '#3d2a19';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 1, y - ext + 1, w - 2, h - 2);

    // Durability bar when damaged
    if (b.hp < b.maxHp) {
      const pct = Math.max(0, b.hp / b.maxHp);
      const bw = Math.max(28, w - 8);
      const bx = x + (w - bw) * 0.5;
      const by = y - ext - 8;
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
    const bob = Math.sin(time * 3.4 + m.pulsePhase) * 2;

    // Ground beacon ring
    ctx.fillStyle = 'rgba(72, 196, 212, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 22 + pulse * 5, (22 + pulse * 5) * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(106, 226, 240, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 18 + pulse * 4, (18 + pulse * 4) * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 3D stack of wooden planks + steel plates
    const py = cy + bob;
    ctx.fillStyle = '#0f1215';
    ctx.fillRect(cx - 15, py - 12, 30, 18);
    ctx.fillStyle = '#7c5634';
    ctx.fillRect(cx - 13, py - 10, 26, 7);
    ctx.fillStyle = '#9e7045';
    ctx.fillRect(cx - 13, py - 10, 26, 3);
    ctx.fillStyle = '#53616b';
    ctx.fillRect(cx - 11, py - 3, 22, 7);
    ctx.fillStyle = '#7ad5e6';
    ctx.fillRect(cx - 3, py - 9, 6, 12);

    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0b0e11';
    ctx.fillText(`+${m.amount} MALZEME`, cx + 1, py - 16);
    ctx.fillStyle = '#8de8f5';
    ctx.fillText(`+${m.amount} MALZEME`, cx, py - 17);
  }

  public renderExplosiveBarrel(ctx: CanvasRenderingContext2D, barrel: ExplosiveBarrel, time: number): void {
    if (barrel.exploded) return;
    const S = WORLD_PERSPECTIVE_Y;
    const x = barrel.x;
    const y = barrel.y * S;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5 + barrel.id);

    // Soft contact shadow
    ctx.fillStyle = 'rgba(5, 7, 9, 0.52)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 4, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3D cylindrical red fuel drum with metallic highlight gradient
    ctx.fillStyle = '#111315';
    ctx.fillRect(x - 12, y - 24, 24, 28);
    const cylGrad = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    cylGrad.addColorStop(0, '#781916');
    cylGrad.addColorStop(0.32, '#db3f38');
    cylGrad.addColorStop(0.68, '#a62420');
    cylGrad.addColorStop(1, '#54110f');
    ctx.fillStyle = cylGrad;
    ctx.fillRect(x - 10, y - 22, 20, 24);

    // Embossed steel rolling ribs
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(x - 10, y - 16, 20, 1.5);
    ctx.fillRect(x - 10, y - 6, 20, 1.5);

    // Yellow caution band
    ctx.fillStyle = '#ebb83f';
    ctx.fillRect(x - 10, y - 13, 20, 6);
    ctx.fillStyle = '#1a1c1e';
    ctx.fillRect(x - 6, y - 13, 4, 6);
    ctx.fillRect(x + 2, y - 13, 4, 6);

    // Top elliptical rim
    ctx.fillStyle = '#6e1916';
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 196, 86, ${0.42 + pulse * 0.45})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  public renderFireBarrel3D(ctx: CanvasRenderingContext2D, p: CityProp, time: number): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = p.x;
    const y = p.y * S;
    const flicker = 0.88 + Math.sin(time * 12 + p.seed) * 0.12 + Math.sin(time * 23 + p.seed * 2) * 0.04;
    const sway = Math.sin(time * 8 + p.seed) * 2.4;

    // Volumetric soft radial firelight pool on wet asphalt
    ctx.save();
    ctx.translate(x, y - 2);
    ctx.scale(1, 0.72);
    const fireR = 92 * flicker;
    const fireGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, fireR);
    fireGrad.addColorStop(0, 'rgba(255, 178, 72, 0.34)');
    fireGrad.addColorStop(0.32, 'rgba(232, 112, 34, 0.20)');
    fireGrad.addColorStop(0.68, 'rgba(184, 68, 22, 0.07)');
    fireGrad.addColorStop(1, 'rgba(184, 68, 22, 0)');
    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.arc(0, 0, fireR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3D rusted corrugated steel barrel body
    ctx.fillStyle = '#111214';
    ctx.fillRect(x - 10, y - 20, 20, 23);
    const bGrad = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
    bGrad.addColorStop(0, '#6e452e');
    bGrad.addColorStop(0.45, '#4d3020');
    bGrad.addColorStop(1, '#291911');
    ctx.fillStyle = bGrad;
    ctx.fillRect(x - 8, y - 18, 16, 19);
    // Glowing air vent holes near top rim
    ctx.fillStyle = '#ff9838';
    ctx.fillRect(x - 4, y - 15, 2, 2);
    ctx.fillRect(x + 2, y - 14, 2, 2);

    // Animated layered flames
    ctx.fillStyle = '#e8661e';
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 19);
    ctx.quadraticCurveTo(x - 4 + sway, y - 34 * flicker, x + sway * 0.8, y - 37 * flicker);
    ctx.quadraticCurveTo(x + 5 + sway, y - 30 * flicker, x + 7, y - 19);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 19);
    ctx.quadraticCurveTo(x + sway * 0.5, y - 29 * flicker, x + sway * 0.4, y - 31 * flicker);
    ctx.quadraticCurveTo(x + 3, y - 25 * flicker, x + 4, y - 19);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff6d6';
    ctx.beginPath();
    ctx.ellipse(x + sway * 0.2, y - 21, 3, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rising glowing ember sparks drifting into the night air
    for (let e = 0; e < 4; e++) {
      const ep = (time * 1.35 + p.seed * 0.19 + e * 0.25) % 1;
      const ex = x + Math.sin(time * 5 + e * 2.1 + p.seed) * 7;
      const ey = y - 24 - ep * 30;
      ctx.fillStyle = `rgba(255, 202, 98, ${(1 - ep) * 0.88})`;
      ctx.fillRect(ex - 1, ey - 1, 2.1, 2.1);
    }
  }

  public renderStreetLamp3D(ctx: CanvasRenderingContext2D, p: CityProp, time: number): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = p.x;
    const y = p.y * S;
    const buzz = Math.sin(time * 2.5 + p.seed);
    const on = buzz > -0.78 && Math.sin(time * 27 + p.seed * 3) > -0.92;
    const sway = Math.sin(time * 1.9 + p.seed) * 1.4;

    if (on) {
      const coneFlicker = 0.92 + Math.sin(time * 6 + p.seed) * 0.08;
      // Soft radial sodium-vapor pool on the wet street
      ctx.save();
      ctx.translate(x + 8 + sway * 1.4, y + 3);
      ctx.scale(1, 0.68);
      const r = 82 * coneFlicker;
      const lampGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
      lampGrad.addColorStop(0, 'rgba(255, 224, 148, 0.24)');
      lampGrad.addColorStop(0.45, 'rgba(224, 184, 108, 0.11)');
      lampGrad.addColorStop(1, 'rgba(224, 184, 108, 0)');
      ctx.fillStyle = lampGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle volumetric mist cone descending from lamp fixture
      const mistGrad = ctx.createLinearGradient(x + 8, y - 41, x + 8, y + 4);
      mistGrad.addColorStop(0, 'rgba(255, 232, 168, 0.18)');
      mistGrad.addColorStop(1, 'rgba(255, 224, 148, 0)');
      ctx.fillStyle = mistGrad;
      ctx.beginPath();
      ctx.moveTo(x + 5, y - 40);
      ctx.lineTo(x + 12, y - 40);
      ctx.lineTo(x + 42 + sway * 1.4, y + 4);
      ctx.lineTo(x - 24 + sway * 1.4, y + 4);
      ctx.closePath();
      ctx.fill();
    }

    // Tall galvanized 3D lamp pole + base pedestal
    ctx.fillStyle = 'rgba(6, 8, 10, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 2, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14171a';
    ctx.fillRect(x - 3, y - 46, 6, 48);
    ctx.fillStyle = '#5c646d';
    ctx.fillRect(x - 2, y - 45, 2.6, 46);
    ctx.fillRect(x - 2, y - 46, 13, 3);
    if (on) {
      ctx.fillStyle = '#fff0bd';
      ctx.fillRect(x + 6, y - 43, 6, 3.5);
      const halo = ctx.createRadialGradient(x + 9, y - 41, 1, x + 9, y - 41, 16);
      halo.addColorStop(0, 'rgba(255, 236, 170, 0.55)');
      halo.addColorStop(1, 'rgba(255, 236, 170, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x + 9, y - 41, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  public renderDeadTree3D(ctx: CanvasRenderingContext2D, p: CityProp, time = 0): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = p.x;
    const y = p.y * S;
    const windSway = Math.sin(time * 1.8 + p.seed * 0.7) * 3.4;
    const upperSway = Math.sin(time * 2.2 + p.seed * 0.7 + 0.6) * 4.6;

    ctx.fillStyle = 'rgba(6, 7, 9, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x + 6 + windSway * 0.4, y + 4, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // 3D trunk gently flexing with wind
    ctx.fillStyle = '#3b2d21';
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 2);
    ctx.lineTo(x + 4, y + 2);
    ctx.lineTo(x + 3 + windSway * 0.45, y - 22);
    ctx.lineTo(x - 3 + windSway * 0.45, y - 22);
    ctx.closePath();
    ctx.fill();
    // Layered wind-swaying canopy
    ctx.fillStyle = '#253021';
    ctx.beginPath();
    ctx.arc(x + windSway, y - 24, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#34452d';
    ctx.beginPath();
    ctx.arc(x - 4 + upperSway, y - 28, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#43593a';
    ctx.beginPath();
    ctx.arc(x + 4 + upperSway * 0.9, y - 31, 7, 0, Math.PI * 2);
    ctx.fill();

    // Occasional drifting leaf
    const leafPhase = (time * 0.45 + p.seed * 0.27) % 1;
    const lx = x + upperSway + leafPhase * 18 - 6;
    const ly = y - 24 + leafPhase * 26;
    ctx.fillStyle = `rgba(98, 130, 74, ${(1 - leafPhase) * 0.75})`;
    ctx.fillRect(lx, ly, 3, 2);
  }

  public renderCratePile3D(ctx: CanvasRenderingContext2D, p: CityProp): void {
    const S = WORLD_PERSPECTIVE_Y;
    const x = p.x;
    const y = p.y * S;
    ctx.fillStyle = '#141517';
    ctx.fillRect(x - 14, y - 22, 26, 26);
    ctx.fillStyle = '#4a3724';
    ctx.fillRect(x - 12, y - 10, 22, 12);
    ctx.fillStyle = '#634c34';
    ctx.fillRect(x - 12, y - 20, 22, 11);
    ctx.strokeStyle = '#36271a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 11, y - 19, 20, 9);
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

    // Ground beacon ellipse matching 3/4 perspective
    ctx.fillStyle = 'rgba(242, 188, 70, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, baseCy + 4, 26 + pulse * 8, (26 + pulse * 8) * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 203, 98, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, baseCy + 4, 22 + pulse * 6, (22 + pulse * 6) * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx, baseCy + 8, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const bob = Math.sin(time * 3.5 + chest.pulsePhase) * 2;
    const cy = baseCy - 6 + bob;

    // 3D extruded chest box
    ctx.fillStyle = '#0e1012';
    ctx.fillRect(cx - 17, cy - 13, 34, 26);
    ctx.fillStyle = '#4e4733';
    ctx.fillRect(cx - 15, cy - 11, 30, 22);
    ctx.fillStyle = '#6e6448';
    ctx.fillRect(cx - 15, cy - 11, 30, 9);
    ctx.fillStyle = '#25282c';
    ctx.fillRect(cx - 15, cy - 11, 5, 22);
    ctx.fillRect(cx + 10, cy - 11, 5, 22);
    ctx.fillRect(cx - 15, cy - 2, 30, 3);

    ctx.fillStyle = '#f2bc46';
    ctx.fillRect(cx - 4, cy - 5, 8, 8);
    ctx.fillStyle = accent;
    ctx.fillRect(cx - 2, cy - 3, 4, 4);

    ctx.font = '700 12px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0e1012';
    ctx.fillText('SÜRPRİZ', cx + 1, cy - 18);
    ctx.fillStyle = '#f5cb62';
    ctx.fillText('SÜRPRİZ', cx, cy - 19);
  }

  public renderCoin(ctx: CanvasRenderingContext2D, coin: CoinPickup, time: number): void {
    const S = WORLD_PERSPECTIVE_Y;
    const cx = coin.x;
    const cy = coin.y * S;
    const spin = Math.abs(Math.cos(time * 6 + coin.id));
    const rx = Math.max(2.5, 6.5 * spin);
    const bob = Math.sin(time * 5 + coin.id) * 1.8;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, 5.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#19140a';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 3 + bob, rx + 1.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e5a92e';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 3 + bob, rx, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (rx > 3.5) {
      ctx.fillStyle = '#ffe285';
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.2, cy - 4.2 + bob, rx * 0.45, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
