import * as THREE from 'three';
import {
  getWeaponHandHoldSpec,
  OUTFIT_MAP,
  WEAPON_MAP,
  getVehicleModelSpec,
  type OutfitId,
  type WeaponId,
} from './arsenal';
import {
  getWeaponElementSpec,
  type WeaponAttachmentId,
  type WeaponElementId,
} from './weaponMods';
import type { HunterId } from './types';
import { createChamferedBoxGeometry } from './realistic3dHelpers';

export type PhotoSculptKind = 'weapon' | 'outfit' | 'vehicle' | 'hunter';

export interface PhotoSculptRequest {
  kind: PhotoSculptKind;
  weaponId?: WeaponId;
  weaponLevel?: number;
  attachmentId?: WeaponAttachmentId;
  elementId?: WeaponElementId;
  evolved?: boolean;
  outfitId?: OutfitId;
  outfitLevel?: number;
  vehicleVariant?: number;
  hunterId?: HunterId;
  hunterTotalUpgradeLevel?: number;
  locked?: boolean;
  isSoftwareGl?: boolean;
}

interface PreparedImageSurface {
  width: number;
  height: number;
  albedoCanvas: HTMLCanvasElement;
  backAlbedoCanvas?: HTMLCanvasElement;
  mask: Uint8Array; // 1 = solid foreground, 0 = background
  softAlpha: Float32Array; // 0..1 smooth anti-aliased foreground alpha
  luma: Float32Array; // 0..1 luminance per pixel
  rgba: Uint8ClampedArray;
}

const IMAGE_CACHE = new Map<string, Promise<HTMLImageElement | null>>();

function resolvePublicAssetUrl(url: string): string {
  if (!url) return url;
  if (/^(https?:|data:|blob:|\/)/i.test(url)) return url;
  if (typeof document !== 'undefined' && document.baseURI) {
    try {
      return new URL(url, document.baseURI).href;
    } catch {
      return url;
    }
  }
  return url;
}

function loadImageElement(rawUrl: string): Promise<HTMLImageElement | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  const url = resolvePublicAssetUrl(rawUrl);
  const existing = IMAGE_CACHE.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
  IMAGE_CACHE.set(url, promise);
  return promise;
}

/**
 * Flood-fills from all 4 borders through near-black studio backdrop pixels so interior
 * dark gunmetal, black tires, and shadowed leather stay 100% solid.
 * Optionally removes faint dark-grey concrete floor haze along the bottom edge (e.g. Mira).
 */
function buildBorderFloodMask(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  blackThreshold: number,
  removeStudioFloor = false
): Uint8Array {
  const total = w * h;
  const bg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const floorStartY = Math.floor(h * 0.83);

  const isBgColor = (idx: number, y: number): boolean => {
    const o = idx * 4;
    const a = data[o + 3];
    if (a < 28) return true;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
    if (mx <= blackThreshold) return true;
    if (removeStudioFloor && y >= floorStartY) {
      const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
      const chroma = mx - mn;
      if (mx <= 68 && chroma <= 13) return true;
    }
    return false;
  };

  const enqueue = (idx: number, y: number) => {
    if (bg[idx] === 0 && isBgColor(idx, y)) {
      bg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue((h - 1) * w + x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueue(y * w, y);
    enqueue(y * w + (w - 1), y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) enqueue(cur - 1, cy);
    if (cx < w - 1) enqueue(cur + 1, cy);
    if (cy > 0) enqueue(cur - w, cy - 1);
    if (cy < h - 1) enqueue(cur + w, cy + 1);
  }

  const mask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    mask[i] = bg[i] ? 0 : 1;
  }

  // Detect internal pitch-black cutouts (between legs, under armpits, inside trigger guards)
  const visited = new Uint8Array(total);
  const patchBuf = new Int32Array(total);
  for (let i = 0; i < total; i++) {
    if (mask[i] === 0 || visited[i]) continue;
    const o = i * 4;
    const mx = Math.max(data[o], data[o + 1], data[o + 2]);
    if (mx > 9) continue;

    let pHead = 0;
    let pTail = 0;
    visited[i] = 1;
    patchBuf[pTail++] = i;
    while (pHead < pTail) {
      const cur = patchBuf[pHead++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const tryPush = (ni: number) => {
        if (mask[ni] === 1 && !visited[ni]) {
          const no = ni * 4;
          if (Math.max(data[no], data[no + 1], data[no + 2]) <= 11) {
            visited[ni] = 1;
            patchBuf[pTail++] = ni;
          }
        }
      };
      if (cx > 0) tryPush(cur - 1);
      if (cx < w - 1) tryPush(cur + 1);
      if (cy > 0) tryPush(cur - w);
      if (cy < h - 1) tryPush(cur + w);
    }

    if (pTail >= 26) {
      for (let k = 0; k < pTail; k++) {
        mask[patchBuf[k]] = 0;
      }
    }
  }

  // Morphological 1px despeckle: remove isolated stray 1-2px background noise dots and fill 1px pinholes
  const cleaned = new Uint8Array(mask);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const nSum =
        mask[i - w - 1] +
        mask[i - w] +
        mask[i - w + 1] +
        mask[i - 1] +
        mask[i + 1] +
        mask[i + w - 1] +
        mask[i + w] +
        mask[i + w + 1];
      if (mask[i] === 1 && nSum <= 2) {
        cleaned[i] = 0;
      } else if (mask[i] === 0 && nSum >= 7) {
        cleaned[i] = 1;
      }
    }
  }

  return cleaned;
}

/**
 * Dilates foreground RGB colors outward by several pixels into background pixels
 * so WebGL bilinear sampling never pulls dark black halo fringes along silhouette edges,
 * while preserving the crisp alpha channel separately.
 */
function dilateEdgeColorsPreserveAlpha(
  rgba: Uint8ClampedArray,
  mask: Uint8Array,
  w: number,
  h: number,
  passes = 6
): void {
  let active = new Uint8Array(mask);
  const nextActive = new Uint8Array(mask.length);
  const nextRgba = new Uint8ClampedArray(rgba);

  for (let p = 0; p < passes; p++) {
    nextActive.set(active);
    nextRgba.set(rgba);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (active[idx]) continue;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            const nIdx = ny * w + nx;
            if (active[nIdx]) {
              const no = nIdx * 4;
              rSum += rgba[no];
              gSum += rgba[no + 1];
              bSum += rgba[no + 2];
              count++;
            }
          }
        }
        if (count > 0) {
          const o = idx * 4;
          nextRgba[o] = Math.round(rSum / count);
          nextRgba[o + 1] = Math.round(gSum / count);
          nextRgba[o + 2] = Math.round(bSum / count);
          // Keep original alpha channel intact!
          nextActive[idx] = 1;
        }
      }
    }
    rgba.set(nextRgba);
    active = new Uint8Array(nextActive);
  }
}

/**
 * Computes a smooth 1-pixel anti-aliased alpha mask from the binary foreground mask
 * so alpha-tested silhouette boundaries are razor-crisp with zero jagged sawtooth triangles.
 */
function buildSoftAlphaMask(mask: Uint8Array, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      let sum = mask[idx] * 4;
      let weight = 4;
      if (x > 0) {
        sum += mask[idx - 1] * 2;
        weight += 2;
      }
      if (x < w - 1) {
        sum += mask[idx + 1] * 2;
        weight += 2;
      }
      if (y > 0) {
        sum += mask[idx - w] * 2;
        weight += 2;
      }
      if (y < h - 1) {
        sum += mask[idx + w] * 2;
        weight += 2;
      }
      if (x > 0 && y > 0) {
        sum += mask[idx - w - 1];
        weight += 1;
      }
      if (x < w - 1 && y > 0) {
        sum += mask[idx - w + 1];
        weight += 1;
      }
      if (x > 0 && y < h - 1) {
        sum += mask[idx + w - 1];
        weight += 1;
      }
      if (x < w - 1 && y < h - 1) {
        sum += mask[idx + w + 1];
        weight += 1;
      }
      out[idx] = sum / weight;
    }
  }
  return out;
}

/**
 * Prepares a cropped, background-segmented, color-dilated, alpha-crisp canvas from an image.
 */
function prepareImageSurface(
  img: HTMLImageElement,
  opts: {
    rotateRad?: number;
    blackThreshold?: number;
    removeStudioFloor?: boolean;
    synthesizeHunterBack?: boolean;
    maxDim?: number;
    tileCrop?: { col: number; row: number; cols: number; rows: number; trimBottomRatio?: number };
    locked?: boolean;
  }
): PreparedImageSurface | null {
  if (typeof document === 'undefined') return null;

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (srcW < 8 || srcH < 8) return null;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;
  if (opts.tileCrop) {
    const tc = opts.tileCrop;
    sw = Math.floor(srcW / tc.cols);
    sh = Math.floor(srcH / tc.rows);
    sx = tc.col * sw + 4;
    sy = tc.row * sh + 4;
    sw = Math.max(8, sw - 8);
    sh = Math.max(8, Math.floor((sh - 8) * (1 - (tc.trimBottomRatio ?? 0))));
  }

  const maxDim = opts.maxDim ?? 540;
  const rot = opts.rotateRad ?? 0;
  const diag = rot !== 0 ? Math.ceil(Math.hypot(sw, sh)) : Math.max(sw, sh);
  const scale = Math.min(1, maxDim / Math.max(1, diag));
  const workW = Math.max(24, Math.round((rot !== 0 ? diag : sw) * scale));
  const workH = Math.max(24, Math.round((rot !== 0 ? diag : sh) * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = workW;
  workCanvas.height = workH;
  const wctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!wctx) return null;

  wctx.fillStyle = '#000000';
  wctx.fillRect(0, 0, workW, workH);
  wctx.save();
  wctx.translate(workW * 0.5, workH * 0.5);
  if (rot !== 0) {
    wctx.rotate(rot);
  }
  const drawW = sw * scale;
  const drawH = sh * scale;
  wctx.drawImage(img, sx, sy, sw, sh, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  wctx.restore();

  const imgData = wctx.getImageData(0, 0, workW, workH);
  const rawMask = buildBorderFloodMask(
    imgData.data,
    workW,
    workH,
    opts.blackThreshold ?? 22,
    Boolean(opts.removeStudioFloor)
  );

  // Tight bounding box around foreground pixels
  let minX = workW;
  let minY = workH;
  let maxX = 0;
  let maxY = 0;
  let solidCount = 0;
  for (let y = 0; y < workH; y++) {
    for (let x = 0; x < workW; x++) {
      if (rawMask[y * workW + x]) {
        solidCount++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (solidCount < 60 || maxX <= minX || maxY <= minY) return null;

  const pad = 6;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(workW - 1, maxX + pad);
  maxY = Math.min(workH - 1, maxY + pad);
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = cw;
  outCanvas.height = ch;
  const octx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!octx) return null;

  const outData = octx.createImageData(cw, ch);
  const mask = new Uint8Array(cw * ch);
  const luma = new Float32Array(cw * ch);
  const fade = opts.locked ? 0.74 : 1.0;

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = (minY + y) * workW + (minX + x);
      const di = y * cw + x;
      const so = si * 4;
      const doff = di * 4;
      const r = Math.min(255, Math.round(imgData.data[so] * fade));
      const g = Math.min(255, Math.round(imgData.data[so + 1] * fade));
      const b = Math.min(255, Math.round(imgData.data[so + 2] * fade));
      outData.data[doff] = r;
      outData.data[doff + 1] = g;
      outData.data[doff + 2] = b;
      mask[di] = rawMask[si];
      luma[di] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    }
  }

  const softAlpha = buildSoftAlphaMask(mask, cw, ch);
  for (let i = 0; i < cw * ch; i++) {
    outData.data[i * 4 + 3] = Math.round(softAlpha[i] * 255);
  }

  // Dilate real foreground RGB colors outward while keeping crisp anti-aliased alpha intact!
  dilateEdgeColorsPreserveAlpha(outData.data, mask, cw, ch, 6);
  octx.putImageData(outData, 0, 0);

  let backAlbedoCanvas: HTMLCanvasElement | undefined;
  if (opts.synthesizeHunterBack) {
    backAlbedoCanvas = buildHunterBackAlbedoCanvas(outData.data, mask, softAlpha, cw, ch);
  }

  return {
    width: cw,
    height: ch,
    albedoCanvas: outCanvas,
    backAlbedoCanvas,
    mask,
    softAlpha,
    luma,
    rgba: outData.data,
  };
}

/**
 * Separable 2D box blur on an RGBA buffer (RGB channels only) for smooth fabric/back blending.
 */
function blurRgbBuffer(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number
): Uint8ClampedArray {
  const tmp = new Uint8ClampedArray(src.length);
  const dst = new Uint8ClampedArray(src.length);
  const span = radius * 2 + 1;

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let k = -radius; k <= radius; k++) {
        const sx = x + k < 0 ? 0 : x + k >= w ? w - 1 : x + k;
        const o = (rowOff + sx) * 4;
        r += src[o];
        g += src[o + 1];
        b += src[o + 2];
      }
      const doff = (rowOff + x) * 4;
      tmp[doff] = Math.round(r / span);
      tmp[doff + 1] = Math.round(g / span);
      tmp[doff + 2] = Math.round(b / span);
      tmp[doff + 3] = src[doff + 3];
    }
  }

  // Vertical pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let k = -radius; k <= radius; k++) {
        const sy = y + k < 0 ? 0 : y + k >= h ? h - 1 : y + k;
        const o = (sy * w + x) * 4;
        r += tmp[o];
        g += tmp[o + 1];
        b += tmp[o + 2];
      }
      const doff = (y * w + x) * 4;
      dst[doff] = Math.round(r / span);
      dst[doff + 1] = Math.round(g / span);
      dst[doff + 2] = Math.round(b / span);
      dst[doff + 3] = src[doff + 3];
    }
  }
  return dst;
}

/**
 * Synthesizes a clean, natural rear-view hunter texture directly from the hunter's
 * photographed hair, jacket/coat, and pants colors with auto-detected neck height,
 * blurred rear torso (no front weapon/hands ghosting!), and seamless rim feathering.
 */
function buildHunterBackAlbedoCanvas(
  rgba: Uint8ClampedArray,
  mask: Uint8Array,
  softAlpha: Float32Array,
  w: number,
  h: number
): HTMLCanvasElement {
  const backCanvas = document.createElement('canvas');
  backCanvas.width = w;
  backCanvas.height = h;
  const bctx = backCanvas.getContext('2d')!;
  const backData = bctx.createImageData(w, h);
  backData.data.set(rgba);

  // Auto-detect neck pinch row (narrowest solid horizontal width between 11% and 24% height)
  let neckY = Math.floor(h * 0.18);
  let minSpanW = w;
  const neckMinY = Math.floor(h * 0.11);
  const neckMaxY = Math.floor(h * 0.24);
  for (let y = neckMinY; y <= neckMaxY; y++) {
    let solidW = 0;
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) solidW++;
    }
    if (solidW > w * 0.06 && solidW < minSpanW) {
      minSpanW = solidW;
      neckY = y;
    }
  }

  // Sample average crown hair/cap color from top 6% of foreground
  let hairR = 54;
  let hairG = 42;
  let hairB = 34;
  const crownMaxY = Math.max(4, Math.floor(neckY * 0.38));
  let hrSum = 0;
  let hgSum = 0;
  let hbSum = 0;
  let hairCount = 0;
  for (let y = 0; y < crownMaxY; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (!mask[idx]) continue;
      const o = idx * 4;
      hrSum += rgba[o];
      hgSum += rgba[o + 1];
      hbSum += rgba[o + 2];
      hairCount++;
    }
  }
  if (hairCount > 12) {
    hairR = Math.round((hrSum / hairCount) * 0.86);
    hairG = Math.round((hgSum / hairCount) * 0.86);
    hairB = Math.round((hbSum / hairCount) * 0.86);
  }

  // Sample average jacket/coat tone from upper shoulders
  let coatR = 56;
  let coatG = 62;
  let coatB = 48;
  let crSum = 0;
  let cgSum = 0;
  let cbSum = 0;
  let coatCount = 0;
  const shMinY = Math.min(h - 1, neckY + Math.floor(h * 0.02));
  const shMaxY = Math.min(h - 1, neckY + Math.floor(h * 0.17));
  for (let y = shMinY; y < shMaxY; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (!mask[idx]) continue;
      const o = idx * 4;
      const r = rgba[o];
      const g = rgba[o + 1];
      const b = rgba[o + 2];
      if (r > g + 24 && r > 120) continue;
      crSum += r;
      cgSum += g;
      cbSum += b;
      coatCount++;
    }
  }
  if (coatCount > 24) {
    coatR = Math.round((crSum / coatCount) * 0.84);
    coatG = Math.round((cgSum / coatCount) * 0.84);
    coatB = Math.round((cbSum / coatCount) * 0.84);
  }

  // Blur front RGB smoothly so rear torso has zero sharp weapon/hands ghosting
  const blurredRgb = blurRgbBuffer(rgba, w, h, Math.max(4, Math.round(w * 0.018)));
  const distPx = computeDistanceField(mask, w, h);
  const edgeBlendReach = Math.max(6, w * 0.032);
  const collarFeather = Math.max(8, Math.floor(h * 0.035));
  const torsoEndY = Math.floor(h * 0.56);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;
      const origR = rgba[o];
      const origG = rgba[o + 1];
      const origB = rgba[o + 2];
      const blurR = blurredRgb[o];
      const blurG = blurredRgb[o + 1];
      const blurB = blurredRgb[o + 2];

      // Keep outer rim pixels smoothly blended with original edge colors so side seam is invisible!
      const interiorWeight = Math.min(1, distPx[idx] / edgeBlendReach);

      let tr = origR;
      let tg = origG;
      let tb = origB;

      if (y < neckY + collarFeather) {
        // Smooth vertical feather between back of head hair and collar/shoulders
        const neckT = Math.max(0, Math.min(1, (y - (neckY - collarFeather * 0.5)) / (collarFeather * 1.5)));
        const crownShade = 0.84 + 0.16 * (1 - Math.min(1, y / Math.max(1, neckY)));
        const subtleGrain = 0.94 + 0.06 * Math.sin(x * 0.35 + y * 0.08);
        const hR = hairR * crownShade * subtleGrain;
        const hG = hairG * crownShade * subtleGrain;
        const hB = hairB * crownShade * subtleGrain;
        const cR = (blurR * 0.35 + coatR * 0.65) * 0.86;
        const cG = (blurG * 0.35 + coatG * 0.65) * 0.86;
        const cB = (blurB * 0.35 + coatB * 0.65) * 0.86;
        tr = hR * (1 - neckT) + cR * neckT;
        tg = hG * (1 - neckT) + cG * neckT;
        tb = hB * (1 - neckT) + cB * neckT;
      } else if (y < torsoEndY) {
        // Soft shaded rear jacket/backpack surface (zero sharp weapon or hand outlines)
        const fold = 0.93 + 0.07 * Math.sin(x * 0.09 + y * 0.04);
        tr = (blurR * 0.42 + coatR * 0.58) * 0.86 * fold;
        tg = (blurG * 0.42 + coatG * 0.58) * 0.86 * fold;
        tb = (blurB * 0.42 + coatB * 0.58) * 0.86 * fold;
      } else {
        // Soft shaded rear cargo pants & boots
        tr = (blurR * 0.65 + origR * 0.35) * 0.84;
        tg = (blurG * 0.65 + origG * 0.35) * 0.84;
        tb = (blurB * 0.65 + origB * 0.35) * 0.84;
      }

      backData.data[o] = Math.min(255, Math.max(0, Math.round(origR * (1 - interiorWeight) + tr * interiorWeight)));
      backData.data[o + 1] = Math.min(255, Math.max(0, Math.round(origG * (1 - interiorWeight) + tg * interiorWeight)));
      backData.data[o + 2] = Math.min(255, Math.max(0, Math.round(origB * (1 - interiorWeight) + tb * interiorWeight)));
      backData.data[o + 3] = Math.round(softAlpha[idx] * 255);
    }
  }

  dilateEdgeColorsPreserveAlpha(backData.data, mask, w, h, 5);
  bctx.putImageData(backData, 0, 0);
  return backCanvas;
}

/**
 * Computes a fast 2-pass Chamfer Euclidean Distance Transform (distance in grid cells
 * from each interior cell to the nearest silhouette boundary).
 */
function computeDistanceField(gridMask: Uint8Array, cols: number, rows: number): Float32Array {
  const n = cols * rows;
  const dist = new Float32Array(n);
  const INF = 1e6;
  for (let i = 0; i < n; i++) {
    dist[i] = gridMask[i] ? INF : 0;
  }

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (dist[i] === 0) continue;
      let d = dist[i];
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) d = Math.min(d, dist[i - cols] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[i - cols - 1] + 1.414);
      if (x < cols - 1 && y > 0) d = Math.min(d, dist[i - cols + 1] + 1.414);
      dist[i] = d;
    }
  }

  for (let y = rows - 1; y >= 0; y--) {
    for (let x = cols - 1; x >= 0; x--) {
      const i = y * cols + x;
      if (dist[i] === 0) continue;
      let d = dist[i];
      if (x < cols - 1) d = Math.min(d, dist[i + 1] + 1);
      if (y < rows - 1) d = Math.min(d, dist[i + cols] + 1);
      if (x < cols - 1 && y < rows - 1) d = Math.min(d, dist[i + cols + 1] + 1.414);
      if (x > 0 && y < rows - 1) d = Math.min(d, dist[i + cols - 1] + 1.414);
      dist[i] = d;
    }
  }

  return dist;
}

/**
 * Separable 2D Gaussian-like box blur on a Float32Array scalar field while pinning
 * silhouette boundary vertices to 0 so the 3D shell stays 100% watertight and silky smooth.
 */
function smoothInteriorScalarField(
  src: Float32Array,
  mask: Uint8Array,
  dist: Float32Array,
  cols: number,
  rows: number,
  radius: number,
  passes = 2
): Float32Array {
  let cur = new Float32Array(src);
  const tmp = new Float32Array(src.length);
  const next = new Float32Array(src.length);

  for (let p = 0; p < passes; p++) {
    // Horizontal pass
    for (let y = 0; y < rows; y++) {
      const rowOff = y * cols;
      for (let x = 0; x < cols; x++) {
        const i = rowOff + x;
        if (!mask[i] || dist[i] <= 1.05) {
          tmp[i] = 0;
          continue;
        }
        let sum = 0;
        let wSum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sx = x + k;
          if (sx < 0 || sx >= cols) continue;
          const wt = radius + 1 - Math.abs(k);
          sum += cur[rowOff + sx] * wt;
          wSum += wt;
        }
        tmp[i] = wSum > 0 ? sum / wSum : cur[i];
      }
    }
    // Vertical pass
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (!mask[i] || dist[i] <= 1.05) {
          next[i] = 0;
          continue;
        }
        let sum = 0;
        let wSum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sy = y + k;
          if (sy < 0 || sy >= rows) continue;
          const wt = radius + 1 - Math.abs(k);
          sum += tmp[sy * cols + x] * wt;
          wSum += wt;
        }
        next[i] = wSum > 0 ? sum / wSum : tmp[i];
      }
    }
    cur = new Float32Array(next);
  }

  return cur;
}

/**
 * Generates clean denoised Normal, Roughness, and Metalness maps calibrated to physical
 * materials (matte skin/cloth/wood vs. specular steel/gunmetal) without grainy JPEG noise
 * or plastic/chrome artifacts on human skin & beards!
 */
function createDerivedPbrMaps(
  surface: PreparedImageSurface,
  isSoftwareGl: boolean,
  kind: PhotoSculptKind
): {
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
} {
  const { width: w, height: h, luma, rgba } = surface;
  const aniso = isSoftwareGl ? 1 : 8;
  const isOrganic = kind === 'hunter' || kind === 'outfit';

  const albedoMap = new THREE.CanvasTexture(surface.albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = aniso;
  albedoMap.needsUpdate = true;

  // Pre-smooth luminance (3x3 Gaussian) so JPEG compression & brushstroke grain don't create noisy normal bumps
  const smoothLuma = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const ym = y > 0 ? y - 1 : 0;
    const yp = y < h - 1 ? y + 1 : h - 1;
    for (let x = 0; x < w; x++) {
      const xm = x > 0 ? x - 1 : 0;
      const xp = x < w - 1 ? x + 1 : w - 1;
      smoothLuma[y * w + x] =
        (luma[ym * w + xm] +
          2 * luma[ym * w + x] +
          luma[ym * w + xp] +
          2 * luma[y * w + xm] +
          4 * luma[y * w + x] +
          2 * luma[y * w + xp] +
          luma[yp * w + xm] +
          2 * luma[yp * w + x] +
          luma[yp * w + xp]) /
        16;
    }
  }

  const normCanvas = document.createElement('canvas');
  normCanvas.width = w;
  normCanvas.height = h;
  const nctx = normCanvas.getContext('2d')!;
  const nImg = nctx.createImageData(w, h);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d')!;
  const rImg = rctx.createImageData(w, h);

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = w;
  metalCanvas.height = h;
  const mctx = metalCanvas.getContext('2d')!;
  const mImg = mctx.createImageData(w, h);

  // Clean subtle physical normal strength (zero crusty embossed-coin distortion on faces!)
  const normalStrength = isOrganic ? 0.62 : 1.05;
  const sampleL = (x: number, y: number): number => {
    const cx = x < 0 ? 0 : x >= w ? w - 1 : x;
    const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
    return smoothLuma[cy * w + cx];
  };

  for (let y = 0; y < h; y++) {
    const vFrac = y / Math.max(1, h - 1);
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;

      const tl = sampleL(x - 1, y - 1);
      const t = sampleL(x, y - 1);
      const tr = sampleL(x + 1, y - 1);
      const l = sampleL(x - 1, y);
      const r = sampleL(x + 1, y);
      const bl = sampleL(x - 1, y + 1);
      const b = sampleL(x, y + 1);
      const br = sampleL(x + 1, y + 1);

      // Keep face region (top 19% on hunters) ultra-smooth so skin never looks bumpy or carved!
      const localNormalStr =
        kind === 'hunter' && vFrac < 0.19 ? normalStrength * 0.35 : normalStrength;

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * localNormalStr;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * localNormalStr;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      nImg.data[o] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nImg.data[o + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      nImg.data[o + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      nImg.data[o + 3] = 255;

      // Physically calibrated material classification
      const cr = rgba[o] / 255;
      const cg = rgba[o + 1] / 255;
      const cb = rgba[o + 2] / 255;
      const mx = Math.max(cr, cg, cb);
      const mn = Math.min(cr, cg, cb);
      const sat = mx > 0.001 ? (mx - mn) / mx : 0;
      const lum = smoothLuma[idx];

      // Detect warm organic tones (skin, brown leather, walnut wood, hair, olive cloth)
      const isWarmOrganic = cr > cb + 0.045 || cg > cb + 0.04;
      const isHeadZone = kind === 'hunter' && vFrac < 0.2;

      let metalFactor = 0.04;
      let roughFactor = 0.78;

      if (kind === 'weapon') {
        // Cool grey/steel weapon barrels & receivers gleam; warm wood stocks & wraps stay satin-matte
        if (!isWarmOrganic && sat < 0.22 && lum > 0.16) {
          metalFactor = Math.min(0.84, 0.42 + lum * 0.52);
          roughFactor = Math.max(0.24, 0.52 - lum * 0.28);
        } else {
          metalFactor = 0.06;
          roughFactor = 0.62;
        }
      } else if (isOrganic) {
        // Hunters & Outfits: ONLY cool steel armor plates/gun barrels get metallic sheen (NEVER faces, hair, or fabric!)
        if (!isHeadZone && !isWarmOrganic && sat < 0.16 && lum > 0.28 && lum < 0.88) {
          metalFactor = Math.min(0.68, 0.28 + lum * 0.46);
          roughFactor = Math.max(0.3, 0.58 - lum * 0.28);
        } else {
          metalFactor = 0.03;
          roughFactor = isHeadZone ? 0.72 : 0.78;
        }
      } else {
        // Vehicles
        metalFactor = !isWarmOrganic && sat < 0.2 ? 0.55 : 0.28;
        roughFactor = 0.48;
      }

      const rv = Math.round(roughFactor * 255);
      rImg.data[o] = rv;
      rImg.data[o + 1] = rv;
      rImg.data[o + 2] = rv;
      rImg.data[o + 3] = 255;

      const mv = Math.round(metalFactor * 255);
      mImg.data[o] = mv;
      mImg.data[o + 1] = mv;
      mImg.data[o + 2] = mv;
      mImg.data[o + 3] = 255;
    }
  }

  nctx.putImageData(nImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  mctx.putImageData(mImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.anisotropy = aniso;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = aniso;
  roughnessMap.needsUpdate = true;

  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  metalnessMap.anisotropy = aniso;
  metalnessMap.needsUpdate = true;

  return { albedoMap, normalMap, roughnessMap, metalnessMap };
}

/**
 * Builds a single closed, watertight, distortion-free 3D volumetric BufferGeometry
 * using a continuous 2D Gaussian-smoothed Elliptical Distance Field (ZERO horizontal
 * banding cliffs, ZERO lumpy melted-wax faces, ZERO jagged sawtooth boundary spikes!).
 */
function buildVolumetricReliefGeometry(
  surface: PreparedImageSurface,
  worldW: number,
  worldH: number,
  maxHalfDepth: number,
  gridRes = 136,
  isHuman = false
): THREE.BufferGeometry {
  const aspect = surface.width / Math.max(1, surface.height);
  const cols = aspect >= 1 ? gridRes : Math.max(44, Math.round(gridRes * aspect));
  const rows = aspect >= 1 ? Math.max(44, Math.round(gridRes / aspect)) : gridRes;

  const vCols = cols + 1;
  const vRows = rows + 1;
  const vCount = vCols * vRows;

  // Sample mask & soft alpha onto vertex grid
  const vMask = new Uint8Array(vCount);
  const vSoft = new Float32Array(vCount);
  const vLuma = new Float32Array(vCount);
  for (let gy = 0; gy < vRows; gy++) {
    const sy = Math.min(surface.height - 1, Math.round((gy / rows) * (surface.height - 1)));
    for (let gx = 0; gx < vCols; gx++) {
      const sx = Math.min(surface.width - 1, Math.round((gx / cols) * (surface.width - 1)));
      const vi = gy * vCols + gx;
      const si = sy * surface.width + sx;
      vMask[vi] = surface.mask[si];
      vSoft[vi] = surface.softAlpha[si];
      vLuma[vi] = surface.luma[si];
    }
  }

  // Continuous 2D Euclidean Distance Field (100% continuous in X and Y — zero horizontal cliffs!)
  const dist = computeDistanceField(vMask, vCols, vRows);
  let maxDist = 1;
  for (let i = 0; i < vCount; i++) {
    if (dist[i] > maxDist) maxDist = dist[i];
  }

  // Smooth circular/elliptical 2D relief profile proportional to local 2D thickness
  const rawZ = new Float32Array(vCount);
  const bevelReach = Math.max(4.0, Math.min(maxDist, gridRes * (isHuman ? 0.16 : 0.13)));
  for (let i = 0; i < vCount; i++) {
    if (!vMask[i]) {
      rawZ[i] = 0;
      continue;
    }
    const dNorm = Math.min(1, dist[i] / bevelReach);
    // True circular/elliptical bevel cross-section: sqrt(1 - (1 - dNorm)^2)
    const inv = 1 - dNorm;
    const circularBevel = Math.sqrt(Math.max(0, 1 - inv * inv));
    // Broad organic core fullness proportional to overall 2D thickness
    const broadBulk = 0.64 + 0.36 * Math.pow(Math.min(1, dist[i] / Math.max(1, maxDist * 0.72)), 0.75);
    // Ultra-subtle luminance micro-relief (±3% max — zero melted-wax distortion on faces or gun barrels!)
    const subtleMicro = 0.97 + 0.06 * vLuma[i];
    rawZ[i] = maxHalfDepth * circularBevel * broadBulk * subtleMicro;
  }

  // Separable 2D Gaussian-weighted interior smoothing (eliminates all ripples, ridges, and pinches!)
  const smoothZ = smoothInteriorScalarField(
    rawZ,
    vMask,
    dist,
    vCols,
    vRows,
    isHuman ? 4 : 3,
    2
  );

  // Build front (+Z) and back (-Z) vertices
  const positions = new Float32Array(vCount * 2 * 3);
  const uvs = new Float32Array(vCount * 2 * 2);

  for (let gy = 0; gy < vRows; gy++) {
    const vFrac = gy / rows;
    const wy = (0.5 - vFrac) * worldH;
    const uvY = 1 - vFrac;
    for (let gx = 0; gx < vCols; gx++) {
      const uFrac = gx / cols;
      const wx = (uFrac - 0.5) * worldW;
      const vi = gy * vCols + gx;
      const z = smoothZ[vi];

      const fPos = vi * 3;
      positions[fPos] = wx;
      positions[fPos + 1] = wy;
      positions[fPos + 2] = z;

      const fUv = vi * 2;
      uvs[fUv] = uFrac;
      uvs[fUv + 1] = uvY;

      const bi = vCount + vi;
      const bPos = bi * 3;
      positions[bPos] = wx;
      positions[bPos + 1] = wy;
      positions[bPos + 2] = -z;

      const bUv = bi * 2;
      uvs[bUv] = uFrac;
      uvs[bUv + 1] = uvY;
    }
  }

  // Emit triangles covering every cell that touches the foreground; high-res alphaTest clips
  // exact sub-pixel curves cleanly so silhouette edges have ZERO jagged stair-step polygons!
  const frontIndices: number[] = [];
  const backIndices: number[] = [];
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const i00 = gy * vCols + gx;
      const i10 = i00 + 1;
      const i01 = i00 + vCols;
      const i11 = i01 + 1;

      const anySolid =
        vMask[i00] ||
        vMask[i10] ||
        vMask[i01] ||
        vMask[i11] ||
        vSoft[i00] > 0.15 ||
        vSoft[i10] > 0.15 ||
        vSoft[i01] > 0.15 ||
        vSoft[i11] > 0.15;
      if (!anySolid) continue;

      frontIndices.push(i00, i01, i10);
      frontIndices.push(i10, i01, i11);
      backIndices.push(vCount + i00, vCount + i10, vCount + i01);
      backIndices.push(vCount + i10, vCount + i11, vCount + i01);
    }
  }

  const allIndices = new Uint32Array(frontIndices.length + backIndices.length);
  allIndices.set(frontIndices, 0);
  allIndices.set(backIndices, frontIndices.length);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(new THREE.BufferAttribute(allIndices, 1));
  geom.addGroup(0, frontIndices.length, 0);
  geom.addGroup(frontIndices.length, backIndices.length, 1);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Finds the exact lowest solid foreground world-Y coordinate at a given world-X column
 * so weapon exhibition cradle forks physically touch and support the weapon with zero floating gap!
 */
function sampleWeaponBottomYAtX(
  surface: PreparedImageSurface,
  worldW: number,
  worldH: number,
  worldX: number,
  fallbackY: number
): number {
  const u = Math.max(0.04, Math.min(0.96, worldX / Math.max(0.01, worldW) + 0.5));
  const cx = Math.round(u * (surface.width - 1));
  const halfSearch = Math.max(3, Math.round(surface.width * 0.025));
  let lowestRow = -1;

  for (let dx = -halfSearch; dx <= halfSearch; dx++) {
    const x = Math.max(0, Math.min(surface.width - 1, cx + dx));
    for (let y = surface.height - 1; y >= 0; y--) {
      if (surface.mask[y * surface.width + x]) {
        if (y > lowestRow) lowestRow = y;
        break;
      }
    }
  }
  if (lowestRow < 0) return fallbackY;
  const vFrac = lowestRow / Math.max(1, surface.height - 1);
  return (0.5 - vFrac) * worldH;
}

/**
 * Adds live 3D weapon attachments, elemental coils, evolution halo, and flush-seated cradle pins
 * directly onto a photo-sculpted 3D weapon!
 */
function decoratePhotoSculptedWeapon(
  root: THREE.Group,
  body: THREE.Group,
  surface: PreparedImageSurface,
  worldW: number,
  worldH: number,
  req: PhotoSculptRequest
): void {
  const halfW = worldW * 0.5;
  const barrelY = worldH * 0.14;
  const muzzleX = halfW * 0.9;
  const magX = worldW * 0.04;
  const magY = -worldH * 0.24;

  const elemSpec = getWeaponElementSpec(req.elementId ?? 'standard');
  const elemColor = new THREE.Color(elemSpec.bulletTint);
  const trimMat = new THREE.MeshStandardMaterial({
    color: req.evolved ? '#ffd66b' : '#c99b4a',
    metalness: 0.9,
    roughness: 0.24,
    emissive: req.evolved ? '#7a4b09' : '#000000',
    emissiveIntensity: req.evolved ? 0.35 : 0,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: '#262d36',
    metalness: 0.86,
    roughness: 0.34,
  });
  const brightSteelMat = new THREE.MeshStandardMaterial({
    color: '#9aa6b4',
    metalness: 0.92,
    roughness: 0.22,
  });

  const attachment = req.attachmentId ?? 'none';
  if (attachment === 'laser_sight') {
    const laserGroup = new THREE.Group();
    laserGroup.name = 'mod_laser_sight';
    const lx = halfW * 0.52;
    const ly = barrelY - 0.08;
    const box = new THREE.Mesh(createChamferedBoxGeometry(0.22, 0.075, 0.14, 0.012), darkSteelMat);
    box.position.set(lx, ly, 0.04);
    laserGroup.add(box);
    const beamLen = 0.9;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, beamLen, 8),
      new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.82 })
    );
    beam.position.set(lx + 0.12 + beamLen * 0.5, ly, 0.04);
    beam.rotation.z = -Math.PI / 2;
    laserGroup.add(beam);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff5a52 })
    );
    dot.position.set(lx + 0.12 + beamLen, ly, 0.04);
    laserGroup.add(dot);
    body.add(laserGroup);
  } else if (attachment === 'extended_mag') {
    const magGroup = new THREE.Group();
    magGroup.name = 'mod_extended_mag';
    for (const side of [-1, 1]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 20), darkSteelMat);
      drum.position.set(magX, magY, side * 0.12);
      drum.rotation.z = Math.PI / 2;
      drum.castShadow = true;
      magGroup.add(drum);
    }
    const strip = new THREE.Mesh(createChamferedBoxGeometry(0.04, 0.12, 0.26, 0.006), trimMat);
    strip.position.set(magX + 0.08, magY, 0);
    magGroup.add(strip);
    body.add(magGroup);
  } else if (attachment === 'heavy_barrel') {
    const heavyGroup = new THREE.Group();
    heavyGroup.name = 'mod_heavy_barrel';
    const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.38, 18), brightSteelMat);
    ext.position.set(muzzleX + 0.14, barrelY, 0);
    ext.rotation.z = -Math.PI / 2;
    ext.castShadow = true;
    heavyGroup.add(ext);
    const brake = new THREE.Mesh(createChamferedBoxGeometry(0.18, 0.16, 0.16, 0.016), darkSteelMat);
    brake.position.set(muzzleX + 0.36, barrelY, 0);
    heavyGroup.add(brake);
    body.add(heavyGroup);
  }

  const element = req.elementId ?? 'standard';
  if (element !== 'standard') {
    const elemGroup = new THREE.Group();
    elemGroup.name = `mod_element_${element}`;
    const glowMat = new THREE.MeshStandardMaterial({
      color: elemColor,
      emissive: elemColor,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.3,
    });
    const cx = muzzleX - 0.32;
    if (element === 'fire') {
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.013, 10, 22), glowMat);
        ring.position.set(cx + i * 0.11, barrelY, 0);
        ring.rotation.y = Math.PI / 2;
        elemGroup.add(ring);
      }
    } else if (element === 'ice') {
      for (let i = 0; i < 4; i++) {
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), glowMat);
        crystal.position.set(cx + i * 0.1, barrelY + 0.1, 0);
        elemGroup.add(crystal);
      }
    } else {
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(createChamferedBoxGeometry(0.46, 0.022, 0.022, 0.004), glowMat);
        rail.position.set(cx + 0.12, barrelY + 0.02, side * 0.11);
        elemGroup.add(rail);
      }
    }
    body.add(elemGroup);
  }

  if (req.evolved) {
    const evoHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.012, 10, 48),
      new THREE.MeshStandardMaterial({
        color: '#ffcf5c',
        emissive: '#ffb024',
        emissiveIntensity: 0.48,
        metalness: 0.94,
        roughness: 0.16,
      })
    );
    evoHalo.name = 'evolution_halo';
    evoHalo.position.set(0, 0.04, 0);
    evoHalo.rotation.x = Math.PI / 2.2;
    evoHalo.rotation.y = 0.28;
    body.add(evoHalo);
  }

  // Position weapon cleanly above the exhibition turntable and seat each cradle pin flush against the actual silhouette!
  const box = new THREE.Box3().setFromObject(body);
  const size = box.getSize(new THREE.Vector3());
  const targetHeight = Math.max(0.46, 0.72 - size.y * 0.5);
  body.position.y = targetHeight - box.min.y;

  for (const px of [-halfW * 0.34, halfW * 0.32]) {
    const localBottomY = sampleWeaponBottomYAtX(surface, worldW, worldH, px, box.min.y);
    const contactY = Math.max(0.24, body.position.y + localBottomY + 0.025);
    const pinHeight = Math.max(0.18, contactY - 0.02);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, pinHeight, 14), darkSteelMat);
    pin.position.set(px, pinHeight * 0.5 + 0.01, 0);
    pin.castShadow = true;
    root.add(pin);
    const fork = new THREE.Mesh(createChamferedBoxGeometry(0.1, 0.028, 0.16, 0.008), trimMat);
    fork.position.set(px, contactY - 0.01, 0);
    root.add(fork);
  }
}

/**
 * Returns whether the given item has a pure-black studio cutout ideal for default 1:1 photo-sculpting.
 * All 10 weapons, all 10 outfits, and all 6 hunters have clean pure-black studio cutouts!
 */
export function supportsDefaultPhotoSculpt(
  mode: PhotoSculptKind,
  _hunterId?: HunterId
): boolean {
  if (mode === 'weapon' || mode === 'outfit' || mode === 'hunter') return true;
  return false;
}

/**
 * Asynchronously builds a high-fidelity, distortion-free, rounded volumetric 3D relief
 * directly from the item's EXACT original image asset (zero external server dependencies).
 */
export async function buildPhotoSculpted3DModel(
  req: PhotoSculptRequest
): Promise<THREE.Group | null> {
  if (typeof document === 'undefined') return null;

  let imageUrl = '';
  let rotateRad = 0;
  let blackThreshold = 22;
  let removeStudioFloor = false;
  let isHuman = false;
  let targetWorldH = 1.95;
  let targetWorldWMax = 2.45;
  let maxHalfDepth = 0.14;
  let gridRes = req.isSoftwareGl ? 82 : 136;
  let tileCrop:
    | { col: number; row: number; cols: number; rows: number; trimBottomRatio?: number }
    | undefined;

  if (req.kind === 'weapon') {
    const weaponId = req.weaponId ?? 'pipe_pistol';
    const spec = WEAPON_MAP[weaponId] ?? WEAPON_MAP.pipe_pistol;
    const hold = getWeaponHandHoldSpec(weaponId);
    imageUrl = spec.imageUrl;
    rotateRad = hold.normalizeRad;
    blackThreshold = 20;
    targetWorldWMax = weaponId === 'pipe_pistol' || weaponId === 'flare_sawnoff' || weaponId === 'rust_revolver' ? 1.82 : 2.58;
    targetWorldH = 0.96;
    maxHalfDepth = 0.105;
  } else if (req.kind === 'outfit') {
    const outfitId = req.outfitId ?? 'street_leather';
    const spec = OUTFIT_MAP[outfitId] ?? OUTFIT_MAP.street_leather;
    imageUrl = spec.imageUrl;
    blackThreshold = 20;
    targetWorldH = 2.02;
    targetWorldWMax = 1.68;
    maxHalfDepth = 0.165;
  } else if (req.kind === 'vehicle') {
    const spec = getVehicleModelSpec(req.vehicleVariant ?? 0);
    imageUrl = spec.imageUrl;
    blackThreshold = 18;
    targetWorldH = 1.55;
    targetWorldWMax = 2.35;
    maxHalfDepth = 0.21;
  } else {
    const hunterId = req.hunterId ?? 'male';
    const { HUNTER_3D_CUTOUT_IMAGES } = await import('./hunterMedia');
    imageUrl = HUNTER_3D_CUTOUT_IMAGES[hunterId] ?? HUNTER_3D_CUTOUT_IMAGES.male;
    blackThreshold = 23;
    removeStudioFloor = true;
    isHuman = true;
    targetWorldH = 2.08;
    targetWorldWMax = 1.68;
    maxHalfDepth = 0.195;
    gridRes = req.isSoftwareGl ? 86 : 144;
  }

  const img = await loadImageElement(imageUrl);
  if (!img) return null;

  const surface = prepareImageSurface(img, {
    rotateRad,
    blackThreshold,
    removeStudioFloor,
    synthesizeHunterBack: isHuman,
    maxDim: req.isSoftwareGl ? 340 : 560,
    tileCrop,
    locked: req.locked,
  });
  if (!surface) return null;

  const aspect = surface.width / Math.max(1, surface.height);
  let worldH = targetWorldH;
  let worldW = worldH * aspect;
  if (worldW > targetWorldWMax) {
    worldW = targetWorldWMax;
    worldH = worldW / aspect;
  }

  const geom = buildVolumetricReliefGeometry(
    surface,
    worldW,
    worldH,
    maxHalfDepth,
    gridRes,
    isHuman
  );
  const maps = createDerivedPbrMaps(surface, Boolean(req.isSoftwareGl), req.kind);

  const isOrganic = req.kind === 'hunter' || req.kind === 'outfit';
  const normalScaleVal = isOrganic ? 0.28 : 0.42;

  const frontMat = new THREE.MeshPhysicalMaterial({
    map: maps.albedoMap,
    normalMap: maps.normalMap,
    normalScale: new THREE.Vector2(normalScaleVal, normalScaleVal),
    roughnessMap: maps.roughnessMap,
    roughness: 1.0,
    metalnessMap: maps.metalnessMap,
    metalness: isOrganic ? 0.65 : 0.85,
    // Calibrated subtle self-illumination preserves photographic color clarity under directional 3D lights
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: maps.albedoMap,
    emissiveIntensity: isOrganic ? 0.28 : 0.22,
    sheen: isOrganic ? 0.24 : 0.0,
    sheenRoughness: 0.72,
    clearcoat: req.kind === 'vehicle' ? 0.28 : 0.06,
    clearcoatRoughness: 0.45,
    alphaTest: 0.45,
  });

  let meshMaterial: THREE.Material | THREE.Material[] = [frontMat, frontMat];
  if (surface.backAlbedoCanvas) {
    const backAlbedoMap = new THREE.CanvasTexture(surface.backAlbedoCanvas);
    backAlbedoMap.colorSpace = THREE.SRGBColorSpace;
    backAlbedoMap.anisotropy = req.isSoftwareGl ? 1 : 8;
    backAlbedoMap.needsUpdate = true;

    const backMat = new THREE.MeshPhysicalMaterial({
      map: backAlbedoMap,
      normalMap: maps.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: maps.roughnessMap,
      roughness: 1.0,
      metalnessMap: maps.metalnessMap,
      metalness: 0.25,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: backAlbedoMap,
      emissiveIntensity: 0.24,
      sheen: 0.22,
      sheenRoughness: 0.78,
      clearcoat: 0.04,
      clearcoatRoughness: 0.58,
      alphaTest: 0.45,
    });
    meshMaterial = [frontMat, backMat];
  }

  const root = new THREE.Group();
  root.name = `photo_sculpt_root_${req.kind}`;
  const body = new THREE.Group();
  body.name = `photo_sculpt_body_${req.kind}`;
  root.add(body);

  const mesh = new THREE.Mesh(geom, meshMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'photo_sculpt_mesh';
  body.add(mesh);

  if (req.kind === 'weapon') {
    decoratePhotoSculptedWeapon(root, body, surface, worldW, worldH, req);
  } else {
    // Ground cleanly onto turntable plinth y = 0.01
    const box = new THREE.Box3().setFromObject(body);
    body.position.y = 0.01 - box.min.y;

    if (req.kind === 'hunter' && (req.hunterTotalUpgradeLevel ?? 0) >= 10) {
      const rankRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.012, 10, 48),
        new THREE.MeshStandardMaterial({
          color: '#ffc461',
          emissive: '#ffc461',
          emissiveIntensity: 1.15,
          roughness: 0.22,
        })
      );
      rankRing.name = 'evolution_halo';
      rankRing.position.set(0, 0.08, 0);
      rankRing.rotation.x = Math.PI / 2;
      root.add(rankRing);
    }
  }

  return root;
}
