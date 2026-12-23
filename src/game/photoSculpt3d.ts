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
 * Flood-fills from all 4 borders through near-black background pixels so interior
 * dark gunmetal, black tires, and shadowed leather stay 100% solid.
 */
function buildBorderFloodMask(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  blackThreshold: number
): Uint8Array {
  const total = w * h;
  const bg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgColor = (idx: number): boolean => {
    const o = idx * 4;
    const a = data[o + 3];
    if (a < 28) return true;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
    return mx <= blackThreshold;
  };

  const enqueue = (idx: number) => {
    if (bg[idx] === 0 && isBgColor(idx)) {
      bg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) enqueue(cur - 1);
    if (cx < w - 1) enqueue(cur + 1);
    if (cy > 0) enqueue(cur - w);
    if (cy < h - 1) enqueue(cur + w);
  }

  // Also punch out enclosed pure-black interior holes (like inside trigger guards, between legs/arms)
  // only when strictly pitch black (mx <= 8) and connected to a >= 16px patch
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

  return mask;
}

/**
 * Dilates foreground RGB colors outward by several pixels into background pixels
 * so WebGL bilinear sampling never pulls black halo fringes along 3D silhouette edges.
 */
function dilateEdgeColors(
  rgba: Uint8ClampedArray,
  mask: Uint8Array,
  w: number,
  h: number,
  passes = 5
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
          nextRgba[o + 3] = 255;
          nextActive[idx] = 1;
        }
      }
    }
    rgba.set(nextRgba);
    active = new Uint8Array(nextActive);
  }
}

/**
 * Prepares a cropped, background-segmented, color-dilated canvas from an image
 * (with optional rotation for weapon horizontal alignment or sprite-sheet tile cropping).
 */
function prepareImageSurface(
  img: HTMLImageElement,
  opts: {
    rotateRad?: number;
    blackThreshold?: number;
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

  const maxDim = opts.maxDim ?? 420;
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
  const rawMask = buildBorderFloodMask(imgData.data, workW, workH, opts.blackThreshold ?? 22);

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

  const pad = 4;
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
      outData.data[doff + 3] = 255;
      mask[di] = rawMask[si];
      luma[di] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    }
  }

  // Dilate real edge colors outward so 3D boundary triangles have zero black seam
  dilateEdgeColors(outData.data, mask, cw, ch, 5);
  octx.putImageData(outData, 0, 0);

  return {
    width: cw,
    height: ch,
    albedoCanvas: outCanvas,
    mask,
    luma,
    rgba: outData.data,
  };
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

  // Forward pass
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

  // Backward pass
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
 * Generates Tangent-Space Normal Map, Roughness Map, and Metalness Map directly from
 * the original artwork pixels so studio lights & softboxes glint off rivets, barrels,
 * armor edges, wood grain, and cloth folds!
 */
function createDerivedPbrMaps(
  surface: PreparedImageSurface,
  isSoftwareGl: boolean,
  metallicBias: number
): {
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
} {
  const { width: w, height: h, luma, rgba } = surface;
  const aniso = isSoftwareGl ? 1 : 8;

  const albedoMap = new THREE.CanvasTexture(surface.albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = aniso;
  albedoMap.needsUpdate = true;

  // Normal map (3x3 Sobel gradient on luminance)
  const normCanvas = document.createElement('canvas');
  normCanvas.width = w;
  normCanvas.height = h;
  const nctx = normCanvas.getContext('2d')!;
  const nImg = nctx.createImageData(w, h);

  // Roughness & Metalness maps derived from color saturation & brightness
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

  const strength = 2.6;
  const sampleL = (x: number, y: number): number => {
    const cx = x < 0 ? 0 : x >= w ? w - 1 : x;
    const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
    return luma[cy * w + cx];
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;

      // Sobel normal
      const tl = sampleL(x - 1, y - 1);
      const t = sampleL(x, y - 1);
      const tr = sampleL(x + 1, y - 1);
      const l = sampleL(x - 1, y);
      const r = sampleL(x + 1, y);
      const bl = sampleL(x - 1, y + 1);
      const b = sampleL(x, y + 1);
      const br = sampleL(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      nImg.data[o] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nImg.data[o + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      nImg.data[o + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      nImg.data[o + 3] = 255;

      // Saturation & Luminance -> Metalness & Roughness
      const cr = rgba[o] / 255;
      const cg = rgba[o + 1] / 255;
      const cb = rgba[o + 2] / 255;
      const mx = Math.max(cr, cg, cb);
      const mn = Math.min(cr, cg, cb);
      const sat = mx > 0.001 ? (mx - mn) / mx : 0;
      const lum = luma[idx];

      // Neutral greys/silvers = machined steel/metal; saturated warm/green/blue = wood/fabric/skin/paint
      const metalFactor = Math.max(
        0.04,
        Math.min(0.92, (1 - sat * 2.2) * (0.28 + lum * 0.95) * metallicBias)
      );
      const roughFactor = Math.max(
        0.2,
        Math.min(0.88, 0.78 - metalFactor * 0.44 - lum * 0.14)
      );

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
 * Builds a single closed, watertight, smoothly rounded 3D volumetric BufferGeometry
 * sculpted from the foreground silhouette Distance Field + Luminance relief.
 */
function buildVolumetricReliefGeometry(
  surface: PreparedImageSurface,
  worldW: number,
  worldH: number,
  maxHalfDepth: number,
  gridRes = 128
): THREE.BufferGeometry {
  const aspect = surface.width / Math.max(1, surface.height);
  const cols = aspect >= 1 ? gridRes : Math.max(36, Math.round(gridRes * aspect));
  const rows = aspect >= 1 ? Math.max(36, Math.round(gridRes / aspect)) : gridRes;

  const vCols = cols + 1;
  const vRows = rows + 1;
  const vCount = vCols * vRows;

  // Sample mask & luminance onto vertex grid
  const vMask = new Uint8Array(vCount);
  const vLuma = new Float32Array(vCount);
  for (let gy = 0; gy < vRows; gy++) {
    const sy = Math.min(surface.height - 1, Math.round((gy / rows) * (surface.height - 1)));
    for (let gx = 0; gx < vCols; gx++) {
      const sx = Math.min(surface.width - 1, Math.round((gx / cols) * (surface.width - 1)));
      const vi = gy * vCols + gx;
      const si = sy * surface.width + sx;
      vMask[vi] = surface.mask[si];
      vLuma[vi] = surface.luma[si];
    }
  }

  // Smooth Euclidean Distance Field
  const dist = computeDistanceField(vMask, vCols, vRows);
  let maxDist = 1;
  for (let i = 0; i < vCount; i++) {
    if (dist[i] > maxDist) maxDist = dist[i];
  }

  // Compute smooth 3D dome depth z(gx, gy) with gentle box-blur for silky organic curvature
  const rawZ = new Float32Array(vCount);
  const bevelReach = Math.max(3.5, Math.min(maxDist, gridRes * 0.14));
  for (let i = 0; i < vCount; i++) {
    if (!vMask[i]) {
      rawZ[i] = 0;
      continue;
    }
    const dNorm = Math.min(1, dist[i] / bevelReach);
    // Elliptical cylindrical bevel curve + broad inner volume taper
    const bevelDome = Math.pow(Math.sin(dNorm * Math.PI * 0.5), 0.68);
    const coreBulk = 0.72 + 0.28 * Math.min(1, dist[i] / Math.max(1, maxDist * 0.65));
    const microRelief = 0.88 + 0.24 * vLuma[i];
    rawZ[i] = maxHalfDepth * bevelDome * coreBulk * microRelief;
  }

  // 2 passes of gentle neighbor smoothing (keeping silhouette edges locked to z=0 for watertight closure)
  let smoothZ = new Float32Array(rawZ);
  const tmpZ = new Float32Array(vCount);
  for (let pass = 0; pass < 2; pass++) {
    for (let gy = 0; gy < vRows; gy++) {
      for (let gx = 0; gx < vCols; gx++) {
        const i = gy * vCols + gx;
        if (!vMask[i] || dist[i] <= 1.05) {
          tmpZ[i] = 0;
          continue;
        }
        const up = gy > 0 ? smoothZ[i - vCols] : 0;
        const dn = gy < vRows - 1 ? smoothZ[i + vCols] : 0;
        const lf = gx > 0 ? smoothZ[i - 1] : 0;
        const rt = gx < vCols - 1 ? smoothZ[i + 1] : 0;
        tmpZ[i] = smoothZ[i] * 0.48 + (up + dn + lf + rt) * 0.13;
      }
    }
    smoothZ = new Float32Array(tmpZ);
  }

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

      // Front vertex
      const fPos = vi * 3;
      positions[fPos] = wx;
      positions[fPos + 1] = wy;
      positions[fPos + 2] = z;

      const fUv = vi * 2;
      uvs[fUv] = uFrac;
      uvs[fUv + 1] = uvY;

      // Back vertex (mirrored cleanly on -Z)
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

  // Emit triangles ONLY for solid cells (where >= 3 corners are solid, cleanly closing silhouette edges!)
  const indices: number[] = [];
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const i00 = gy * vCols + gx;
      const i10 = i00 + 1;
      const i01 = i00 + vCols;
      const i11 = i01 + 1;

      const c00 = vMask[i00];
      const c10 = vMask[i10];
      const c01 = vMask[i01];
      const c11 = vMask[i11];
      const sum = c00 + c10 + c01 + c11;
      if (sum < 2) continue;

      if (sum >= 3 || (c00 && c11)) {
        // Front shell (CCW facing +Z)
        if (c00 + c01 + c10 >= 2) indices.push(i00, i01, i10);
        if (c10 + c01 + c11 >= 2) indices.push(i10, i01, i11);
        // Back shell (CCW facing -Z)
        if (c00 + c01 + c10 >= 2) indices.push(vCount + i00, vCount + i10, vCount + i01);
        if (c10 + c01 + c11 >= 2) indices.push(vCount + i10, vCount + i11, vCount + i01);
      } else if (c10 && c01) {
        indices.push(i00, i01, i10);
        indices.push(vCount + i00, vCount + i10, vCount + i01);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Adds live 3D weapon attachments, elemental coils, evolution halo, and museum cradle stand
 * directly onto a photo-sculpted 3D weapon!
 */
function decoratePhotoSculptedWeapon(
  root: THREE.Group,
  body: THREE.Group,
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
    metalness: 0.92,
    roughness: 0.22,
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

  // Attachment overlay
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

  // Elemental ammo glow FX
  const element = req.elementId ?? 'standard';
  if (element !== 'standard') {
    const elemGroup = new THREE.Group();
    elemGroup.name = `mod_element_${element}`;
    const glowMat = new THREE.MeshStandardMaterial({
      color: elemColor,
      emissive: elemColor,
      emissiveIntensity: 1.45,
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
        emissiveIntensity: 0.5,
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

  // Ground weapon on exhibition cradle pins
  const box = new THREE.Box3().setFromObject(body);
  const size = box.getSize(new THREE.Vector3());
  const targetHeight = Math.max(0.46, 0.72 - size.y * 0.5);
  body.position.y = targetHeight - box.min.y;

  const cradleY = body.position.y + box.min.y;
  const pinHeight = Math.max(0.18, cradleY - 0.02);
  for (const px of [-halfW * 0.36, halfW * 0.34]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, pinHeight, 14), darkSteelMat);
    pin.position.set(px, pinHeight * 0.5 + 0.01, 0);
    pin.castShadow = true;
    root.add(pin);
    const fork = new THREE.Mesh(createChamferedBoxGeometry(0.12, 0.03, 0.18, 0.008), trimMat);
    fork.position.set(px, pinHeight + 0.02, 0);
    root.add(fork);
  }
}

/**
 * Returns whether the given item has a pure-black studio cutout ideal for default 1:1 photo-sculpting.
 */
export function supportsDefaultPhotoSculpt(
  mode: PhotoSculptKind,
  hunterId?: HunterId
): boolean {
  if (mode === 'weapon' || mode === 'outfit') return true;
  if (mode === 'hunter') {
    // Asya, Demir, Tarık, Mira have crisp 896x1200 pure-black studio cutouts!
    // Kaan & Elif showcase images have full rainy-street scenes, so Kaan & Elif default to 1:1 3D models.
    return hunterId === 'female2' || hunterId === 'male3' || hunterId === 'male2' || hunterId === 'female3';
  }
  return false;
}

/**
 * Asynchronously builds a high-fidelity, watertight, rounded volumetric 3D relief
 * directly from the item's EXACT original image asset (zero external server dependencies).
 */
export async function buildPhotoSculpted3DModel(
  req: PhotoSculptRequest
): Promise<THREE.Group | null> {
  if (typeof document === 'undefined') return null;

  let imageUrl = '';
  let rotateRad = 0;
  let blackThreshold = 22;
  let targetWorldH = 1.95;
  let targetWorldWMax = 2.45;
  let maxHalfDepth = 0.14;
  let metallicBias = 0.72;
  let gridRes = req.isSoftwareGl ? 76 : 124;
  let tileCrop:
    | { col: number; row: number; cols: number; rows: number; trimBottomRatio?: number }
    | undefined;

  if (req.kind === 'weapon') {
    const weaponId = req.weaponId ?? 'pipe_pistol';
    const spec = WEAPON_MAP[weaponId] ?? WEAPON_MAP.pipe_pistol;
    const hold = getWeaponHandHoldSpec(weaponId);
    imageUrl = spec.imageUrl;
    // Rotate weapon from diagonal portrait into clean horizontal showcase orientation (+X muzzle)
    rotateRad = hold.normalizeRad;
    blackThreshold = 20;
    targetWorldWMax = weaponId === 'pipe_pistol' || weaponId === 'flare_sawnoff' || weaponId === 'rust_revolver' ? 1.82 : 2.58;
    targetWorldH = 0.96;
    maxHalfDepth = 0.115;
    metallicBias = 0.88;
  } else if (req.kind === 'outfit') {
    const outfitId = req.outfitId ?? 'street_leather';
    const spec = OUTFIT_MAP[outfitId] ?? OUTFIT_MAP.street_leather;
    imageUrl = spec.imageUrl;
    blackThreshold = 20;
    targetWorldH = 2.02;
    targetWorldWMax = 1.68;
    maxHalfDepth = 0.165;
    metallicBias = 0.68;
  } else if (req.kind === 'vehicle') {
    const spec = getVehicleModelSpec(req.vehicleVariant ?? 0);
    imageUrl = spec.imageUrl;
    blackThreshold = 18;
    targetWorldH = 1.55;
    targetWorldWMax = 2.35;
    maxHalfDepth = 0.24;
    metallicBias = 0.76;
  } else {
    const hunterId = req.hunterId ?? 'male';
    const hasCleanBlackShowcase =
      hunterId === 'female2' ||
      hunterId === 'male3' ||
      hunterId === 'male2' ||
      hunterId === 'female3';
    if (hasCleanBlackShowcase) {
      const { HUNTER_SHOWCASE_IMAGES } = await import('./hunterMedia');
      imageUrl = HUNTER_SHOWCASE_IMAGES[hunterId];
      blackThreshold = 24;
    } else {
      // Kaan & Elif clean front sprite tile from their 3x3 black-background sheet!
      imageUrl =
        hunterId === 'female'
          ? './assets/aistudio/bayan_avc__7302ef9a.jfif'
          : './assets/aistudio/avc__d00e59ee.jfif';
      tileCrop = { col: 1, row: 0, cols: 3, rows: 3, trimBottomRatio: 0.08 };
      blackThreshold = 26;
      gridRes = req.isSoftwareGl ? 72 : 108;
    }
    targetWorldH = 2.04;
    targetWorldWMax = 1.58;
    maxHalfDepth = 0.165;
    metallicBias = 0.56;
  }

  const img = await loadImageElement(imageUrl);
  if (!img) return null;

  const surface = prepareImageSurface(img, {
    rotateRad,
    blackThreshold,
    maxDim: req.isSoftwareGl ? 320 : 512,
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

  const geom = buildVolumetricReliefGeometry(surface, worldW, worldH, maxHalfDepth, gridRes);
  const maps = createDerivedPbrMaps(surface, Boolean(req.isSoftwareGl), metallicBias);

  const mat = new THREE.MeshPhysicalMaterial({
    map: maps.albedoMap,
    normalMap: maps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: maps.roughnessMap,
    roughness: 1.0,
    metalnessMap: maps.metalnessMap,
    metalness: 0.92,
    clearcoat: req.kind === 'vehicle' ? 0.35 : 0.14,
    clearcoatRoughness: 0.36,
  });

  const root = new THREE.Group();
  root.name = `photo_sculpt_root_${req.kind}`;
  const body = new THREE.Group();
  body.name = `photo_sculpt_body_${req.kind}`;
  root.add(body);

  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'photo_sculpt_mesh';
  body.add(mesh);

  if (req.kind === 'weapon') {
    decoratePhotoSculptedWeapon(root, body, worldW, worldH, req);
  } else {
    // Ground cleanly onto turntable plinth y = 0.01
    const box = new THREE.Box3().setFromObject(body);
    body.position.y = 0.01 - box.min.y;

    // Lv. 10+ Rank Halo for Hunters
    if (req.kind === 'hunter' && (req.hunterTotalUpgradeLevel ?? 0) >= 10) {
      const rankRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.012, 10, 48),
        new THREE.MeshStandardMaterial({
          color: '#ffc461',
          emissive: '#ffc461',
          emissiveIntensity: 1.2,
          roughness: 0.2,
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
