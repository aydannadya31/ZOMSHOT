import asyaSheetUrl from '../assets/images/hunter_asya_sheet_1796311970980.jpg';
import demirSheetUrl from '../assets/images/hunter_demir_sheet_1796311972847.jpg';
import tarikSheetUrl from '../assets/images/hunter_tarik_sheet_1796311974982.jpg';
import miraSheetUrl from '../assets/images/hunter_mira_sheet_1796311975838.jpg';
import {
  CHRONO_WATCH_IMAGE,
  VEHICLES_CATALOG,
  WEAPONS_CATALOG,
  getWeaponHandHoldSpec,
  type WeaponId,
} from './arsenal';
import type { Direction8, HunterId, ZombieArchetype, ZombieGender } from './types';
import {
  WALK_CYCLE_FRAMES,
  computeWalkPose,
  getDirectionPerspective,
  type LimbTransform,
  type WalkStyle,
} from './walkCycle';

export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  footY: number; // fraction [0..1] where feet touch the ground
}

export interface SpriteBank {
  ready: boolean;
  hunters: Record<HunterId, Record<Direction8, ProcessedSprite[]>>;
  customHunters: Record<string, Record<Direction8, ProcessedSprite[]>>;
  hunterPortraits: Record<HunterId, string | null>;
  zombies: Record<ZombieGender, Record<ZombieArchetype, Record<Direction8, ProcessedSprite[]>>>;
  extraZombies: Record<number, Record<ZombieArchetype, Record<Direction8, ProcessedSprite[]>>>;
  vehicles: Record<number, { right: ProcessedSprite; left: ProcessedSprite }>;
  weapons: Partial<Record<WeaponId, ProcessedSprite>>;
  chronoWatch: ProcessedSprite | null;
}

// Relative paths work both on localhost:3000 and GitHub Pages (/Zomshot/)
const HUNTER_SHEETS: Record<HunterId, string> = {
  male: './assets/aistudio/avc__d00e59ee.jfif',
  female: './assets/aistudio/bayan_avc__7302ef9a.jfif',
  female2: asyaSheetUrl,
  male3: demirSheetUrl,
  male2: tarikSheetUrl,
  female3: miraSheetUrl,
};

const ZOMBIE_SHEETS: Record<ZombieGender, string> = {
  male: './assets/aistudio/zombi1_a9cc522f.jfif',
  female: './assets/aistudio/bayan_zombi1_3bf11009.jfif',
};

const EXTRA_ZOMBIE_PATHS: ReadonlyArray<string> = Array.from(
  { length: 10 },
  (_, i) => `./assets/aistudio/zombies/z${i}.png`
);

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Extracts a single cell from a 3x3 sprite sheet at full native resolution so the
 * 1-2px dark pixel-art outline around the character's boots, pants, and body stays intact.
 */
function extractBaseCell(img: HTMLImageElement, col: number, row: number): ProcessedSprite {
  const cellW = Math.floor(img.naturalWidth / 3);
  const cellH = Math.floor(img.naturalHeight / 3);

  const cropW = Math.min(cellW - 16, 250);
  const cropH = cellH - 12;
  const sx = col * cellW + Math.floor((cellW - cropW) * 0.5);
  const sy = row * cellH + 6;

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = cropW;
  rawCanvas.height = cropH;
  const rctx = rawCanvas.getContext('2d', { willReadFrequently: true })!;
  rctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, cropW, cropH);

  const imageData = rctx.getImageData(0, 0, cropW, cropH);
  const data = imageData.data;
  const total = cropW * cropH;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isOuterBlackVoid = (idx: number) => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = Math.max(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return maxC < 34 && lum < 27;
  };

  // Pass 1: Border BFS to remove outer near-black background cleanly
  const pushVoid = (x: number, y: number) => {
    const idx = y * cropW + x;
    if (!visited[idx] && isOuterBlackVoid(idx)) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < cropW; x++) {
    pushVoid(x, 0);
    pushVoid(x, cropH - 1);
  }
  for (let y = 0; y < cropH; y++) {
    pushVoid(0, y);
    pushVoid(cropW - 1, y);
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    data[idx * 4 + 3] = 0;
    const x = idx % cropW;
    const y = (idx - x) / cropW;
    if (x > 0) pushVoid(x - 1, y);
    if (x < cropW - 1) pushVoid(x + 1, y);
    if (y > 0) pushVoid(x, y - 1);
    if (y < cropH - 1) pushVoid(x, y + 1);
  }

  // Pass 2: Remove the flat brown/wooden circular medallion floor plate (including behind/between legs)
  const baseVisited = new Uint8Array(total);
  const centerX = cropW * 0.5;
  const minDiscY = Math.floor(cropH * 0.55);
  const centerLegGapY = Math.floor(cropH * 0.65);

  const isFlatFloorDiscPixel = (idx: number, x: number, y: number) => {
    const o = idx * 4;
    if (data[o + 3] === 0) return false;
    if (y < minDiscY) return false;

    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;

    if (lum < 30 || lum > 116) return false;
    if (g >= r) return false;
    if (r - g > 24) return false;
    if (b >= g) return false;

    // Protect torso/belt/backpack in upper-center zone; allow full floor cleanup between legs below hip line
    const inCenterCol = Math.abs(x - centerX) < 28;
    if (inCenterCol && y < centerLegGapY) {
      return false;
    }

    const minWarmth = inCenterCol ? 9 : 7;
    return r - b >= minWarmth && r - b <= 40;
  };

  const runFloorDiscBfs = () => {
    qHead = 0;
    qTail = 0;
    for (let y = minDiscY; y < cropH - 1; y++) {
      for (let x = 1; x < cropW - 1; x++) {
        const idx = y * cropW + x;
        if (baseVisited[idx] || data[idx * 4 + 3] === 0) continue;
        const touchesVoid =
          data[(idx - 1) * 4 + 3] === 0 ||
          data[(idx + 1) * 4 + 3] === 0 ||
          data[(idx - cropW) * 4 + 3] === 0 ||
          data[(idx + cropW) * 4 + 3] === 0;
        if (touchesVoid && isFlatFloorDiscPixel(idx, x, y)) {
          baseVisited[idx] = 1;
          queue[qTail++] = idx;
        }
      }
    }

    while (qHead < qTail) {
      const idx = queue[qHead++];
      data[idx * 4 + 3] = 0;
      const x = idx % cropW;
      const y = (idx - x) / cropW;
      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x < cropW - 1 ? idx + 1 : -1,
        y > 0 ? idx - cropW : -1,
        y < cropH - 1 ? idx + cropW : -1,
      ];
      for (let n = 0; n < 4; n++) {
        const ni = neighbors[n];
        if (ni >= 0 && !baseVisited[ni]) {
          const nx = ni % cropW;
          const ny = (ni - nx) / cropW;
          if (isFlatFloorDiscPixel(ni, nx, ny)) {
            baseVisited[ni] = 1;
            queue[qTail++] = ni;
          }
        }
      }
    }
  };

  // Run initial floor-disc flood fill from outer border
  runFloorDiscBfs();

  // Pass 2b: Bridge across thin dark wooden-plank seams inside the circular medallion and re-flood
  for (let pass = 0; pass < 2; pass++) {
    const seamSnap = new Uint8Array(total);
    for (let i = 0; i < total; i++) seamSnap[i] = data[i * 4 + 3];
    for (let y = minDiscY; y < cropH - 1; y++) {
      for (let x = 1; x < cropW - 1; x++) {
        const idx = y * cropW + x;
        if (seamSnap[idx] === 0) continue;
        if (Math.abs(x - centerX) < 26 && y < centerLegGapY) continue;
        const o = idx * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // Thin dark plank seam or shaded brown edge next to already-cleared disc
        const touchesCleared =
          (baseVisited[idx - 1] === 1 || baseVisited[idx + 1] === 1 ||
            baseVisited[idx - cropW] === 1 || baseVisited[idx + cropW] === 1);
        const oppositeIsDisc =
          (isFlatFloorDiscPixel(idx - 1, x - 1, y) || isFlatFloorDiscPixel(idx + 1, x + 1, y) ||
            isFlatFloorDiscPixel(idx - cropW, x, y - 1) || isFlatFloorDiscPixel(idx + cropW, x, y + 1));
        if (touchesCleared && oppositeIsDisc && lum < 52 && r >= b) {
          data[o + 3] = 0;
          baseVisited[idx] = 1;
        }
      }
    }
    runFloorDiscBfs();
  }

  // Pass 3: Gently clear stray 1-2px dark outer border fragments of the deleted circular disc
  const alphaSnap = new Uint8Array(total);
  for (let i = 0; i < total; i++) alphaSnap[i] = data[i * 4 + 3];

  for (let y = minDiscY; y < cropH - 1; y++) {
    for (let x = 1; x < cropW - 1; x++) {
      if (Math.abs(x - centerX) < 30 && y < cropH * 0.88) continue;
      const idx = y * cropW + x;
      if (alphaSnap[idx] === 0) continue;
      let emptyCount = 0;
      if (alphaSnap[idx - 1] === 0) emptyCount++;
      if (alphaSnap[idx + 1] === 0) emptyCount++;
      if (alphaSnap[idx - cropW] === 0) emptyCount++;
      if (alphaSnap[idx + cropW] === 0) emptyCount++;
      const o = idx * 4;
      const lum = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
      if (emptyCount >= 2 && lum < 64) {
        data[o + 3] = 0;
      }
    }
  }

  // Subtle brightness + clarity lift so sprites read cleanly against dark post-apocalyptic streets
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    data[o] = Math.min(255, Math.round(data[o] * 1.15 + 6));
    data[o + 1] = Math.min(255, Math.round(data[o + 1] * 1.15 + 6));
    data[o + 2] = Math.min(255, Math.round(data[o + 2] * 1.14 + 5));
  }

  rctx.putImageData(imageData, 0, 0);

  let minX = cropW;
  let minY = cropH;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      if (data[(y * cropW + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = cropW - 1;
    maxY = cropH - 1;
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const outScale = Math.min(1, 118 / bh);
  const outW = Math.max(16, Math.round(bw * outScale) + 4);
  const outH = Math.max(16, Math.round(bh * outScale) + 4);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d', { willReadFrequently: true })!;
  octx.drawImage(rawCanvas, minX, minY, bw, bh, 2, 2, outW - 4, outH - 4);

  return { canvas: outCanvas, width: outW, height: outH, footY: 0.91 };
}

function flipSpriteX(src: ProcessedSprite): ProcessedSprite {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src.canvas, 0, 0);
  return { canvas: c, width: src.width, height: src.height, footY: src.footY };
}

function tintSprite(
  src: ProcessedSprite,
  tint: { rMul: number; gMul: number; bMul: number; rAdd?: number; gAdd?: number; bAdd?: number }
): ProcessedSprite {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src.canvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, src.width, src.height);
  const d = imgData.data;
  const rAdd = tint.rAdd ?? 0;
  const gAdd = tint.gAdd ?? 0;
  const bAdd = tint.bAdd ?? 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    d[i] = Math.min(255, Math.max(0, Math.round(d[i] * tint.rMul + rAdd)));
    d[i + 1] = Math.min(255, Math.max(0, Math.round(d[i + 1] * tint.gMul + gAdd)));
    d[i + 2] = Math.min(255, Math.max(0, Math.round(d[i + 2] * tint.bMul + bAdd)));
  }
  ctx.putImageData(imgData, 0, 0);
  return { canvas: c, width: src.width, height: src.height, footY: src.footY };
}

function cropRegionCanvas(
  src: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  darkenFactor = 1
): HTMLCanvasElement {
  const w = Math.max(1, Math.round(sw));
  const h = Math.max(1, Math.round(sh));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: darkenFactor < 1 })!;
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
  if (darkenFactor < 1) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      d[i] = Math.round(d[i] * darkenFactor);
      d[i + 1] = Math.round(d[i + 1] * darkenFactor);
      d[i + 2] = Math.round(d[i + 2] * darkenFactor);
    }
    ctx.putImageData(imgData, 0, 0);
  }
  return c;
}

/**
 * Finds the horizontal pixel seam between left and right legs in the lower body region.
 */
function findLegSplitInfo(canvas: HTMLCanvasElement): {
  splitX: number;
  hasSeparateLegs: boolean;
  legMinX: number;
  legMaxX: number;
} {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const yStart = Math.floor(h * 0.65);
  const yEnd = Math.min(h - 1, Math.floor(h * 0.96));
  const bandH = Math.max(1, yEnd - yStart);
  const data = ctx.getImageData(0, yStart, w, bandH).data;

  let legMinX = w;
  let legMaxX = 0;
  const colCounts = new Int32Array(w);
  for (let y = 0; y < bandH; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 32) {
        colCounts[x]++;
        if (x < legMinX) legMinX = x;
        if (x > legMaxX) legMaxX = x;
      }
    }
  }

  if (legMaxX <= legMinX) {
    return { splitX: Math.floor(w * 0.5), hasSeparateLegs: false, legMinX: 0, legMaxX: w - 1 };
  }

  const searchStart = Math.max(legMinX + 3, Math.floor(legMinX + (legMaxX - legMinX) * 0.32));
  const searchEnd = Math.min(legMaxX - 3, Math.floor(legMinX + (legMaxX - legMinX) * 0.68));
  let bestX = Math.floor((legMinX + legMaxX) * 0.5);
  let bestDensity = Number.POSITIVE_INFINITY;
  for (let x = searchStart; x <= searchEnd; x++) {
    const density = colCounts[x] / bandH;
    if (density < bestDensity) {
      bestDensity = density;
      bestX = x;
    }
  }

  return {
    splitX: bestX,
    hasSeparateLegs: bestDensity < 0.62,
    legMinX,
    legMaxX,
  };
}

/**
 * Synthesizes a 9-frame articulated strip [idle, walk1..walk8] from a single directional sprite:
 * splits Head, Torso+Arms, Left Leg, and Right Leg cleanly at anatomical seams and animates
 * anti-phase alternating leg strides, knee lifts, hip bob, and secondary head motion.
 */
function synthesizeWalkCycle(
  base: ProcessedSprite,
  facing: Direction8,
  style: WalkStyle
): ProcessedSprite[] {
  const w = base.width;
  const h = base.height;
  const padX = 16;
  const padTop = 10;
  const padBottom = 6;
  const outW = w + padX * 2;
  const outH = h + padTop + padBottom;
  const outFootY = (padTop + h * base.footY) / outH;

  // Frame 0: crisp neutral idle frame aligned to exact same padded canvas & foot anchor
  const idleCanvas = document.createElement('canvas');
  idleCanvas.width = outW;
  idleCanvas.height = outH;
  const ictx = idleCanvas.getContext('2d')!;
  ictx.drawImage(base.canvas, padX, padTop);
  const frames: ProcessedSprite[] = [
    { canvas: idleCanvas, width: outW, height: outH, footY: outFootY },
  ];

  // Anatomical slice bounds (with 3-4px overlap at hip & neck sockets to eliminate gaps)
  const neckY = Math.round(h * 0.27);
  const hipY = Math.round(h * 0.59);
  const legSy = Math.max(0, hipY - 3);
  const legSh = h - legSy;

  const splitInfo = findLegSplitInfo(base.canvas);
  const persp = getDirectionPerspective(facing);
  const useSideScissor = persp === 'side' || !splitInfo.hasSeparateLegs;

  let leftLegImg: HTMLCanvasElement;
  let rightLegImg: HTMLCanvasElement;
  let leftLegPivotX: number;
  let rightLegPivotX: number;
  let leftLegDrawOffsetX: number;
  let rightLegDrawOffsetX: number;

  if (useSideScissor) {
    // Side profile: full leg silhouette duplicated into foreground + slightly darkened background scissor legs
    const legW = Math.max(8, splitInfo.legMaxX - splitInfo.legMinX + 4);
    const legSx = Math.max(0, splitInfo.legMinX - 2);
    const clampedW = Math.min(w - legSx, legW);
    leftLegImg = cropRegionCanvas(base.canvas, legSx, legSy, clampedW, legSh, 1.0);
    rightLegImg = cropRegionCanvas(base.canvas, legSx, legSy, clampedW, legSh, 0.78);
    const midHipX = legSx + clampedW * 0.5;
    leftLegPivotX = midHipX;
    rightLegPivotX = midHipX;
    leftLegDrawOffsetX = -clampedW * 0.5;
    rightLegDrawOffsetX = -clampedW * 0.5;
  } else {
    const splitX = splitInfo.splitX;
    const leftW = Math.max(4, splitX + 1);
    const rightSx = Math.max(0, splitX - 1);
    const rightW = Math.max(4, w - rightSx);
    leftLegImg = cropRegionCanvas(base.canvas, 0, legSy, leftW, legSh, 1.0);
    rightLegImg = cropRegionCanvas(base.canvas, rightSx, legSy, rightW, legSh, 0.93);
    leftLegPivotX = Math.max(4, splitX - Math.max(5, (splitX - splitInfo.legMinX) * 0.45));
    rightLegPivotX = Math.min(w - 4, splitX + Math.max(5, (splitInfo.legMaxX - splitX) * 0.45));
    leftLegDrawOffsetX = -leftLegPivotX;
    rightLegDrawOffsetX = rightSx - rightLegPivotX;
  }

  const torsoSy = Math.max(0, neckY - 2);
  const torsoSh = Math.min(h - torsoSy, hipY - torsoSy + 5);
  const torsoImg = cropRegionCanvas(base.canvas, 0, torsoSy, w, torsoSh, 1.0);
  const headImg = cropRegionCanvas(base.canvas, 0, 0, w, Math.min(h, neckY + 3), 1.0);

  const drawLeg = (
    ctx: CanvasRenderingContext2D,
    img: HTMLCanvasElement,
    pivotX: number,
    drawOffX: number,
    t: LimbTransform,
    torsoBobY: number
  ) => {
    ctx.save();
    ctx.translate(padX + pivotX + t.dx, padTop + hipY + torsoBobY * 0.35 + t.dy);
    ctx.rotate(t.rot);
    ctx.scale(t.scaleX, t.scaleY);
    ctx.drawImage(img, drawOffX, legSy - hipY);
    ctx.restore();
  };

  for (let f = 1; f <= WALK_CYCLE_FRAMES; f++) {
    const pose = computeWalkPose(f, facing, style);
    const fc = document.createElement('canvas');
    fc.width = outW;
    fc.height = outH;
    const ctx = fc.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;

    // Order back leg before front leg so stepping foot overlaps naturally
    const rightBehind = useSideScissor ? true : pose.rightLeg.dy <= pose.leftLeg.dy;
    if (rightBehind) {
      drawLeg(ctx, rightLegImg, rightLegPivotX, rightLegDrawOffsetX, pose.rightLeg, pose.torso.dy);
      drawLeg(ctx, leftLegImg, leftLegPivotX, leftLegDrawOffsetX, pose.leftLeg, pose.torso.dy);
    } else {
      drawLeg(ctx, leftLegImg, leftLegPivotX, leftLegDrawOffsetX, pose.leftLeg, pose.torso.dy);
      drawLeg(ctx, rightLegImg, rightLegPivotX, rightLegDrawOffsetX, pose.rightLeg, pose.torso.dy);
    }

    // Draw articulated torso + arms + weapon over hip socket
    ctx.save();
    ctx.translate(padX + w * 0.5 + pose.torso.dx, padTop + hipY + pose.torso.dy);
    ctx.rotate(pose.torso.rot);
    ctx.scale(pose.torso.scaleX, pose.torso.scaleY);
    ctx.drawImage(torsoImg, -w * 0.5, torsoSy - hipY);
    ctx.restore();

    // Draw head with delayed secondary motion
    ctx.save();
    ctx.translate(padX + w * 0.5 + pose.head.dx, padTop + neckY + pose.head.dy);
    ctx.rotate(pose.head.rot);
    ctx.drawImage(headImg, -w * 0.5, -neckY);
    ctx.restore();

    frames.push({ canvas: fc, width: outW, height: outH, footY: outFootY });
  }

  return frames;
}

function createFallbackSprite(colorBody: string, colorHead: string, hasGun: boolean): ProcessedSprite {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 84;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#0d0f11';
  ctx.fillRect(18, 26, 28, 36);
  ctx.fillStyle = colorBody;
  ctx.fillRect(20, 28, 24, 32);
  ctx.fillStyle = '#0d0f11';
  ctx.fillRect(21, 8, 22, 20);
  ctx.fillStyle = colorHead;
  ctx.fillRect(23, 10, 18, 16);
  ctx.fillStyle = '#242724';
  ctx.fillRect(20, 56, 10, 22);
  ctx.fillRect(34, 56, 10, 22);
  if (hasGun) {
    ctx.fillStyle = '#5f6770';
    ctx.fillRect(34, 38, 26, 7);
    ctx.fillStyle = '#6c4932';
    ctx.fillRect(26, 38, 10, 8);
  }
  return { canvas: c, width: 64, height: 84, footY: 0.92 };
}

function buildFallbackDirections(
  sprite: ProcessedSprite,
  style: WalkStyle
): Record<Direction8, ProcessedSprite[]> {
  const dirs: Direction8[] = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
  const out = {} as Record<Direction8, ProcessedSprite[]>;
  for (const d of dirs) {
    out[d] = synthesizeWalkCycle(sprite, d, style);
  }
  return out;
}

function buildFallbackBank(): SpriteBank {
  const maleHunterFb = createFallbackSprite('#3e4e38', '#d4a17e', true);
  const femaleHunterFb = createFallbackSprite('#374b3e', '#deb292', true);
  const female2HunterFb = createFallbackSprite('#465242', '#d9a787', true);
  const male3HunterFb = createFallbackSprite('#5c412d', '#cfa080', true);
  const male2HunterFb = createFallbackSprite('#45513c', '#d1a07e', true);
  const female3HunterFb = createFallbackSprite('#4f573d', '#deb192', true);

  const palette: Record<ZombieArchetype, [string, string]> = {
    walker: ['#3d4a3a', '#7c8f76'],
    runner: ['#5e302c', '#987c74'],
    brute: ['#3f3f36', '#697a63'],
    spitter: ['#315238', '#7ba868'],
    boss: ['#5e1c38', '#d6526d'],
  };

  const makeZombieFallback = () => {
    const z = {} as Record<ZombieArchetype, Record<Direction8, ProcessedSprite[]>>;
    for (const arch of ['walker', 'runner', 'brute', 'spitter', 'boss'] as ZombieArchetype[]) {
      const fb = createFallbackSprite(palette[arch][0], palette[arch][1], false);
      z[arch] = buildFallbackDirections(fb, arch);
    }
    return z;
  };

  return {
    ready: false,
    hunters: {
      male: buildFallbackDirections(maleHunterFb, 'hunter'),
      female: buildFallbackDirections(femaleHunterFb, 'hunter'),
      female2: buildFallbackDirections(female2HunterFb, 'hunter'),
      male3: buildFallbackDirections(male3HunterFb, 'hunter'),
      male2: buildFallbackDirections(male2HunterFb, 'hunter'),
      female3: buildFallbackDirections(female3HunterFb, 'hunter'),
    },
    customHunters: {},
    hunterPortraits: {
      male: null,
      female: null,
      female2: null,
      male3: null,
      male2: null,
      female3: null,
    },
    zombies: {
      male: makeZombieFallback(),
      female: makeZombieFallback(),
    },
    extraZombies: {},
    vehicles: {},
    weapons: {},
    chronoWatch: null,
  };
}

/**
 * Extracts a clean transparent in-game character sprite from a user-uploaded portrait card
 * using chroma-aware border BFS so near-black display box backgrounds vanish completely
 * while blue denim, dark boots, hair, and tools remain 100% solid.
 */
function extractUploadedCharacterSprite(img: HTMLImageElement): ProcessedSprite {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = w;
  rawCanvas.height = h;
  const rctx = rawCanvas.getContext('2d', { willReadFrequently: true })!;
  rctx.drawImage(img, 0, 0);

  const imageData = rctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isDarkNeutralBg = (idx: number) => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // Neutral dark box backdrop (never eats colored denim or warm skin tones)
    return lum < 29 && maxC < 36 && sat < 11;
  };

  const push = (x: number, y: number) => {
    const idx = y * w + x;
    if (!visited[idx] && isDarkNeutralBg(idx)) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Subtle brightness lift + 1px anti-halo edge feathering
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    data[o] = Math.min(255, Math.round(data[o] * 1.12 + 8));
    data[o + 1] = Math.min(255, Math.round(data[o + 1] * 1.12 + 8));
    data[o + 2] = Math.min(255, Math.round(data[o + 2] * 1.1 + 7));
  }

  rctx.putImageData(imageData, 0, 0);

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const outScale = Math.min(1, 118 / bh);
  const outW = Math.max(16, Math.round(bw * outScale) + 4);
  const outH = Math.max(16, Math.round(bh * outScale) + 4);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d', { willReadFrequently: true })!;
  octx.drawImage(rawCanvas, minX, minY, bw, bh, 2, 2, outW - 4, outH - 4);

  return { canvas: outCanvas, width: outW, height: outH, footY: 0.93 };
}

/**
 * Extracts a clean transparent sprite for vehicles and world pickups from pitch-black studio frames.
 */
function extractItemCutout(img: HTMLImageElement, maxDim: number): ProcessedSprite {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = w;
  rawCanvas.height = h;
  const rctx = rawCanvas.getContext('2d', { willReadFrequently: true })!;
  rctx.drawImage(img, 0, 0);

  const imageData = rctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isBg = (idx: number) => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum < 25 && maxC < 34 && maxC - minC < 14;
  };

  const push = (x: number, y: number) => {
    const idx = y * w + x;
    if (!visited[idx] && isBg(idx)) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Slight contrast & brightness lift for street readability
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    data[o] = Math.min(255, Math.round(data[o] * 1.12 + 6));
    data[o + 1] = Math.min(255, Math.round(data[o + 1] * 1.12 + 6));
    data[o + 2] = Math.min(255, Math.round(data[o + 2] * 1.12 + 6));
  }

  rctx.putImageData(imageData, 0, 0);

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const scale = Math.min(1, maxDim / Math.max(bw, bh));
  const outW = Math.max(24, Math.round(bw * scale) + 4);
  const outH = Math.max(24, Math.round(bh * scale) + 4);
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d', { willReadFrequently: true })!;
  octx.drawImage(rawCanvas, minX, minY, bw, bh, 2, 2, outW - 4, outH - 4);
  return { canvas: outCanvas, width: outW, height: outH, footY: 0.5 };
}

/**
 * Extracts a weapon PNG (which sits diagonally up-right on a dark frame), removes
 * the dark backdrop & bottom stand shadow, rotates it by `normalizeRad` so the barrel
 * points dead straight right (+X), and crops tightly for crisp in-hand rendering.
 */
function extractNormalizedWeaponSprite(
  img: HTMLImageElement,
  normalizeRad: number,
  maxWidth: number
): ProcessedSprite {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = w;
  rawCanvas.height = h;
  const rctx = rawCanvas.getContext('2d', { willReadFrequently: true })!;
  rctx.drawImage(img, 0, 0);

  const imageData = rctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isBg = (idx: number, y: number) => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // Slightly more aggressive on bottom 14% to strip the dark display stand pedestal
    if (y > h * 0.86 && lum < 52 && maxC - minC < 16) return true;
    return lum < 32 && maxC < 42 && maxC - minC < 15;
  };

  const push = (x: number, y: number) => {
    const idx = y * w + x;
    if (!visited[idx] && isBg(idx, y)) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Lift metal/wood contrast slightly so the held weapon reads crisply on street asphalt
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    data[o] = Math.min(255, Math.round(data[o] * 1.24 + 14));
    data[o + 1] = Math.min(255, Math.round(data[o + 1] * 1.22 + 12));
    data[o + 2] = Math.min(255, Math.round(data[o + 2] * 1.2 + 10));
  }
  rctx.putImageData(imageData, 0, 0);

  // Rotate onto an oversized square canvas so the barrel points horizontally right (+X)
  const diag = Math.ceil(Math.hypot(w, h));
  const rotCanvas = document.createElement('canvas');
  rotCanvas.width = diag;
  rotCanvas.height = diag;
  const rotCtx = rotCanvas.getContext('2d', { willReadFrequently: true })!;
  rotCtx.translate(diag * 0.5, diag * 0.5);
  rotCtx.rotate(normalizeRad);
  rotCtx.drawImage(rawCanvas, -w * 0.5, -h * 0.5);

  const rotData = rotCtx.getImageData(0, 0, diag, diag).data;
  let minX = diag;
  let minY = diag;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < diag; y++) {
    for (let x = 0; x < diag; x++) {
      if (rotData[(y * diag + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = diag - 1;
    maxY = diag - 1;
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const scale = Math.min(1, maxWidth / Math.max(bw, 1));
  const outW = Math.max(24, Math.round(bw * scale) + 4);
  const outH = Math.max(16, Math.round(bh * scale) + 4);
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d', { willReadFrequently: true })!;
  // Crisp dark drop-silhouette halo so weapon stands out sharply against any character outfit
  octx.shadowColor = 'rgba(8, 10, 14, 0.85)';
  octx.shadowBlur = 2.5;
  octx.drawImage(rotCanvas, minX, minY, bw, bh, 2, 2, outW - 4, outH - 4);
  return { canvas: outCanvas, width: outW, height: outH, footY: 0.5 };
}

function mapHunterSheet(
  img: HTMLImageElement,
  isFemale: boolean
): {
  dirs: Record<Direction8, ProcessedSprite[]>;
  portraitUrl: string;
} {
  const h00 = extractBaseCell(img, 0, 0);
  const h10 = extractBaseCell(img, 1, 0);
  const h01 = extractBaseCell(img, 0, 1);
  const h21 = extractBaseCell(img, 2, 1);
  const h02 = extractBaseCell(img, 0, 2);
  const h12 = extractBaseCell(img, 1, 2);
  const h22 = extractBaseCell(img, 2, 2);

  // Clean 1:1 directional base poses (no jarring angle-snapping mid-stride!)
  const basePoses: Record<Direction8, ProcessedSprite> = isFemale
    ? {
        S: h10,
        SE: h00,
        SW: flipSpriteX(h00),
        W: h01,
        E: h21,
        NW: h02,
        N: h12,
        NE: h22,
      }
    : {
        S: h10,
        SE: h00,
        SW: h01,
        W: h21,
        E: flipSpriteX(h21),
        NW: h02,
        N: h12,
        NE: flipSpriteX(h02),
      };

  const dirs = {} as Record<Direction8, ProcessedSprite[]>;
  for (const d of Object.keys(basePoses) as Direction8[]) {
    dirs[d] = synthesizeWalkCycle(basePoses[d], d, 'hunter');
  }

  return {
    dirs,
    portraitUrl: h10.canvas.toDataURL('image/png'),
  };
}

/**
 * Extracts a single cell from a clean 3x3 generated hunter turnaround sheet (black, dark charcoal,
 * or pure white background) using corner-sampled border BFS + anti-halo feathering.
 */
function extractAdaptiveGridCell(
  img: HTMLImageElement,
  col: number,
  row: number
): ProcessedSprite {
  const cellW = Math.floor(img.naturalWidth / 3);
  const cellH = Math.floor(img.naturalHeight / 3);
  const padX = Math.max(4, Math.floor(cellW * 0.03));
  const padY = Math.max(4, Math.floor(cellH * 0.02));
  const cropW = Math.max(16, cellW - padX * 2);
  const cropH = Math.max(16, cellH - padY * 2);
  const sx = col * cellW + padX;
  const sy = row * cellH + padY;

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = cropW;
  rawCanvas.height = cropH;
  const rctx = rawCanvas.getContext('2d', { willReadFrequently: true })!;
  rctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, cropW, cropH);

  const imageData = rctx.getImageData(0, 0, cropW, cropH);
  const data = imageData.data;
  const total = cropW * cropH;

  // Sample 4 cell corners to auto-detect dark vs pure-white backdrop
  const cornerCoords = [
    [2, 2],
    [cropW - 3, 2],
    [2, cropH - 3],
    [cropW - 3, cropH - 3],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [cx, cy] of cornerCoords) {
    const o = (cy * cropW + cx) * 4;
    sumR += data[o];
    sumG += data[o + 1];
    sumB += data[o + 2];
  }
  const bgR = sumR / 4;
  const bgG = sumG / 4;
  const bgB = sumB / 4;
  const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
  const isLightBg = bgLum > 180;

  const isBgPixel = (idx: number) => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (isLightBg) {
      return lum > 226 && sat < 24;
    }
    const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
    return dist < 48 && lum < 44 && sat < 18;
  };

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const push = (x: number, y: number) => {
    const idx = y * cropW + x;
    if (!visited[idx] && isBgPixel(idx)) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < cropW; x++) {
    push(x, 0);
    push(x, cropH - 1);
  }
  for (let y = 0; y < cropH; y++) {
    push(0, y);
    push(cropW - 1, y);
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    data[idx * 4 + 3] = 0;
    const x = idx % cropW;
    const y = (idx - x) / cropW;
    if (x > 0) push(x - 1, y);
    if (x < cropW - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < cropH - 1) push(x, y + 1);
  }

  // Strip 1px anti-aliasing halo on light-background sheets (e.g., Tarik's white studio sheet)
  if (isLightBg) {
    const snap = new Uint8Array(total);
    for (let i = 0; i < total; i++) snap[i] = data[i * 4 + 3];
    for (let y = 1; y < cropH - 1; y++) {
      for (let x = 1; x < cropW - 1; x++) {
        const idx = y * cropW + x;
        if (snap[idx] === 0) continue;
        const touchesBg =
          snap[idx - 1] === 0 ||
          snap[idx + 1] === 0 ||
          snap[idx - cropW] === 0 ||
          snap[idx + cropW] === 0;
        if (!touchesBg) continue;
        const o = idx * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 185 && sat < 28) {
          data[o + 3] = 0;
        }
      }
    }
  }

  // Subtle brightness/clarity lift so all hunters read sharply on dark streets
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    data[o] = Math.min(255, Math.round(data[o] * 1.12 + 5));
    data[o + 1] = Math.min(255, Math.round(data[o + 1] * 1.12 + 5));
    data[o + 2] = Math.min(255, Math.round(data[o + 2] * 1.1 + 4));
  }

  rctx.putImageData(imageData, 0, 0);

  let minX = cropW;
  let minY = cropH;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      if (data[(y * cropW + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = cropW - 1;
    maxY = cropH - 1;
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const outScale = Math.min(1, 118 / bh);
  const outW = Math.max(16, Math.round(bw * outScale) + 4);
  const outH = Math.max(16, Math.round(bh * outScale) + 4);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d', { willReadFrequently: true })!;
  octx.drawImage(rawCanvas, minX, minY, bw, bh, 2, 2, outW - 4, outH - 4);

  return { canvas: outCanvas, width: outW, height: outH, footY: 0.92 };
}

function mapGeneratedHunterSheet(img: HTMLImageElement): {
  dirs: Record<Direction8, ProcessedSprite[]>;
  portraitUrl: string;
} {
  const c00 = extractAdaptiveGridCell(img, 0, 0); // SE (front-right)
  const c10 = extractAdaptiveGridCell(img, 1, 0); // S  (front)
  const c20 = extractAdaptiveGridCell(img, 2, 0); // SW (front-left)
  const c01 = extractAdaptiveGridCell(img, 0, 1); // E  (right profile)
  const c21 = extractAdaptiveGridCell(img, 2, 1); // W  (left profile)
  const c02 = extractAdaptiveGridCell(img, 0, 2); // NE (back-right)
  const c12 = extractAdaptiveGridCell(img, 1, 2); // N  (back)
  const c22 = extractAdaptiveGridCell(img, 2, 2); // NW (back-left)

  const basePoses: Record<Direction8, ProcessedSprite> = {
    S: c10,
    SE: c00,
    SW: c20,
    E: c01,
    W: c21,
    NE: c02,
    N: c12,
    NW: c22,
  };

  const dirs = {} as Record<Direction8, ProcessedSprite[]>;
  for (const d of Object.keys(basePoses) as Direction8[]) {
    dirs[d] = synthesizeWalkCycle(basePoses[d], d, 'hunter');
  }

  return {
    dirs,
    portraitUrl: c10.canvas.toDataURL('image/png'),
  };
}

const ARCHETYPE_TINTS: Record<
  ZombieArchetype,
  { rMul: number; gMul: number; bMul: number; rAdd?: number; gAdd?: number; bAdd?: number } | undefined
> = {
  walker: undefined,
  runner: { rMul: 1.44, gMul: 0.76, bMul: 0.78, rAdd: 24 },
  brute: { rMul: 1.14, gMul: 0.96, bMul: 0.74, rAdd: 16, gAdd: 8 },
  spitter: { rMul: 0.68, gMul: 1.46, bMul: 0.64, gAdd: 24 },
  boss: { rMul: 1.56, gMul: 0.56, bMul: 1.08, rAdd: 36, bAdd: 22 },
};

function mapZombieSheet(
  img: HTMLImageElement,
  hasRightProfileAt21: boolean
): Record<ZombieArchetype, Record<Direction8, ProcessedSprite[]>> {
  const zCells = [
    extractBaseCell(img, 0, 0), // 0: S1
    extractBaseCell(img, 1, 0), // 1: S2
    extractBaseCell(img, 2, 0), // 2: S3
    extractBaseCell(img, 0, 1), // 3: SW / Left
    extractBaseCell(img, 1, 1), // 4: N2
    extractBaseCell(img, 2, 1), // 5: W (male) or E (female)
    extractBaseCell(img, 0, 2), // 6: NW
    extractBaseCell(img, 1, 2), // 7: N1
    extractBaseCell(img, 2, 2), // 8: NE
  ];

  const out = {} as Record<ZombieArchetype, Record<Direction8, ProcessedSprite[]>>;

  for (const arch of ['walker', 'runner', 'brute', 'spitter', 'boss'] as ZombieArchetype[]) {
    const tint = ARCHETYPE_TINTS[arch];
    const cells = tint ? zCells.map((c) => tintSprite(c, tint)) : zCells;
    const zSE = hasRightProfileAt21 ? cells[5] : flipSpriteX(cells[3]);
    const zE = hasRightProfileAt21 ? cells[5] : flipSpriteX(cells[5]);
    const zW = hasRightProfileAt21 ? cells[3] : cells[5];
    const zNE = hasRightProfileAt21 ? cells[8] : flipSpriteX(cells[6]);

    const basePoses: Record<Direction8, ProcessedSprite> = {
      S: cells[1],
      SW: cells[3],
      SE: zSE,
      W: zW,
      E: zE,
      NW: cells[6],
      NE: zNE,
      N: cells[7],
    };

    const dirStrips = {} as Record<Direction8, ProcessedSprite[]>;
    for (const d of Object.keys(basePoses) as Direction8[]) {
      dirStrips[d] = synthesizeWalkCycle(basePoses[d], d, arch);
    }
    out[arch] = dirStrips;
  }
  return out;
}

function buildExtraZombieArchetypes(
  img: HTMLImageElement
): Record<ZombieArchetype, Record<Direction8, ProcessedSprite[]>> {
  const base = extractUploadedCharacterSprite(img);
  const out = {} as Record<ZombieArchetype, Record<Direction8, ProcessedSprite[]>>;

  for (const arch of ['walker', 'runner', 'brute', 'spitter', 'boss'] as ZombieArchetype[]) {
    const tint = ARCHETYPE_TINTS[arch];
    const tinted = tint ? tintSprite(base, tint) : base;
    const flipped = flipSpriteX(tinted);
    const basePoses: Record<Direction8, ProcessedSprite> = {
      S: tinted,
      SE: tinted,
      E: tinted,
      NE: tinted,
      N: tinted,
      NW: flipped,
      W: flipped,
      SW: flipped,
    };
    const dirStrips = {} as Record<Direction8, ProcessedSprite[]>;
    for (const d of Object.keys(basePoses) as Direction8[]) {
      dirStrips[d] = synthesizeWalkCycle(basePoses[d], d, arch);
    }
    out[arch] = dirStrips;
  }
  return out;
}

export function createInitialSpriteBank(): SpriteBank {
  return buildFallbackBank();
}

export async function loadSpriteBank(): Promise<SpriteBank> {
  const bank = buildFallbackBank();
  try {
    const [maleHunterImg, femaleHunterImg, maleZombieImg, femaleZombieImg] = await Promise.all([
      loadImage(HUNTER_SHEETS.male),
      loadImage(HUNTER_SHEETS.female),
      loadImage(ZOMBIE_SHEETS.male),
      loadImage(ZOMBIE_SHEETS.female),
    ]);

    const maleMapped = mapHunterSheet(maleHunterImg, false);
    const femaleMapped = mapHunterSheet(femaleHunterImg, true);
    bank.hunters.male = maleMapped.dirs;
    bank.hunters.female = femaleMapped.dirs;
    bank.hunterPortraits.male = maleMapped.portraitUrl;
    bank.hunterPortraits.female = femaleMapped.portraitUrl;

    bank.zombies.male = mapZombieSheet(maleZombieImg, false);
    bank.zombies.female = mapZombieSheet(femaleZombieImg, true);

    const extraHunterIds: HunterId[] = ['female2', 'male3', 'male2', 'female3'];

    // Load 4 new playable hunters, 10 extra zombie sprites, 15 redesigned vehicles, weapons, and Chrono Watch in parallel
    await Promise.all([
      ...extraHunterIds.map(async (hid) => {
        try {
          const img = await loadImage(HUNTER_SHEETS[hid]);
          const mapped = mapGeneratedHunterSheet(img);
          bank.hunters[hid] = mapped.dirs;
          bank.hunterPortraits[hid] = mapped.portraitUrl;
        } catch (err) {
          console.warn(`Could not load hunter sprite sheet ${hid}:`, err);
        }
      }),
      ...EXTRA_ZOMBIE_PATHS.map(async (src, idx) => {
        try {
          const img = await loadImage(src);
          bank.extraZombies[idx] = buildExtraZombieArchetypes(img);
        } catch (err) {
          console.warn(`Could not load extra zombie sprite ${idx}:`, err);
        }
      }),
      ...VEHICLES_CATALOG.map(async (veh) => {
        try {
          const img = await loadImage(veh.imageUrl);
          const left = extractItemCutout(img, veh.length > 115 ? 168 : 136);
          const right = flipSpriteX(left);
          bank.vehicles[veh.variant] = { right, left };
        } catch (err) {
          console.warn(`Could not load vehicle sprite ${veh.variant}:`, err);
        }
      }),
      ...WEAPONS_CATALOG.map(async (weapon) => {
        try {
          const img = await loadImage(weapon.imageUrl);
          const hold = getWeaponHandHoldSpec(weapon.id);
          bank.weapons[weapon.id] = extractNormalizedWeaponSprite(img, hold.normalizeRad, 112);
        } catch (err) {
          console.warn(`Could not load weapon sprite ${weapon.id}:`, err);
        }
      }),
      (async () => {
        try {
          const img = await loadImage(CHRONO_WATCH_IMAGE);
          bank.chronoWatch = extractItemCutout(img, 58);
        } catch (err) {
          console.warn('Could not load chrono watch sprite:', err);
        }
      })(),
    ]);

    bank.ready = true;
  } catch (err) {
    console.warn('Sprite sheet loading fell back to procedural silhouettes:', err);
  }
  return bank;
}

