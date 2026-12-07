import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  DoorOpen,
  Gift,
  Home,
  MapPin,
  Radio,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import {
  HOUSE_WORLD_H,
  HOUSE_WORLD_W,
  buildHouseFloorplan,
  computeHouseWaypoints,
  computeSignalReading,
  getCurrentHouseRoom,
  isNearSurvivor,
  resolveHouseMovement,
  type HouseFloorplan,
  type SignalReading,
} from '../game/houseFloorplan';
import type { Translations } from '../game/i18n';
import { isMaleHunter } from '../game/rules';
import type { HouseInteriorSession, HunterId } from '../game/types';

interface HouseInteriorModalProps {
  session: HouseInteriorSession;
  hunterId: HunterId;
  playerPortraitUrl: string | null;
  playerDisplayName: string;
  coins: number;
  t: Translations;
  onSearchSpot: (spotId: string) => void;
  onKissSurvivor: () => void;
  onExitBuilding: () => void;
}

interface FloatingFx {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  kind: 'loot' | 'kiss';
}

interface HeartParticle {
  id: number;
  xPct: number;
  yPct: number;
  dx: number;
  delayMs: number;
  color: string;
}

interface DiscoveryBurst {
  x: number;
  y: number;
  bornAt: number;
}

/**
 * Strips pitch-black studio backgrounds cleanly using border-BFS
 * so both the player warrior and household resident stand naturally inside the architectural home!
 */
function useCutoutImage(src: string | null): { url: string | null; img: HTMLImageElement | null; failed: boolean } {
  const [url, setUrl] = useState<string | null>(null);
  const [imgObj, setImgObj] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!src) {
      setUrl(null);
      setImgObj(null);
      return;
    }
    let cancelled = false;
    setFailed(false);

    if (src.startsWith('data:image/png')) {
      setUrl(src);
      const im = new Image();
      im.onload = () => {
        if (!cancelled) setImgObj(im);
      };
      im.src = src;
      return () => {
        cancelled = true;
      };
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          setUrl(src);
          setImgObj(img);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let qHead = 0;
        let qTail = 0;

        const isDarkNeutral = (idx: number) => {
          const o = idx * 4;
          const r = data[o];
          const g = data[o + 1];
          const b = data[o + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          return lum < 29 && maxC < 36 && maxC - minC < 11;
        };

        const push = (x: number, y: number) => {
          const idx = y * w + x;
          if (!visited[idx] && isDarkNeutral(idx)) {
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

        ctx.putImageData(imageData, 0, 0);
        const dataUrl = c.toDataURL('image/png');
        setUrl(dataUrl);
        const readyImg = new Image();
        readyImg.onload = () => {
          if (!cancelled) setImgObj(readyImg);
        };
        readyImg.src = dataUrl;
      } catch {
        setUrl(src);
        setImgObj(img);
      }
    };
    img.onerror = () => {
      if (!cancelled) setFailed(true);
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return { url, img: imgObj, failed };
}

/**
 * Draws the detailed architectural 4-room house floorplan, hardwood & tile floors,
 * thick interior walls, doorways, detailed 2.5D furniture, warm lighting pools,
 * sonar scanner waves around the player, discovered-item checkmarks (NEVER hidden items!),
 * visible household resident sanctuary beacon, and walk destination ripple.
 */
function renderArchitecturalHouseCanvas(
  ctx: CanvasRenderingContext2D,
  floorplan: HouseFloorplan,
  session: HouseInteriorSession,
  player: { x: number; y: number; facingLeft: boolean; walking: boolean },
  signal: SignalReading,
  nowSec: number,
  walkTarget: { x: number; y: number } | null,
  bursts: DiscoveryBurst[],
  playerImg: HTMLImageElement | null,
  survivorImg: HTMLImageElement | null,
  playerDisplayName: string,
  _kissEmbraceActive: boolean
): void {
  const W = floorplan.width;
  const H = floorplan.height;
  ctx.clearRect(0, 0, W, H);

  const theme = floorplan.theme;

  // Outer architectural foundation backdrop
  ctx.fillStyle = theme.backdropColor;
  ctx.fillRect(0, 0, W, H);

  // 1. Render each room's unique floor material & soft nameplate
  for (const room of floorplan.rooms) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(room.x, room.y, room.w, room.h);
    ctx.clip();

    if (room.floorStyle === 'hardwood') {
      ctx.fillStyle = '#473322';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      for (let py = room.y; py < room.y + room.h; py += 16) {
        ctx.fillStyle = ((py / 16) | 0) % 2 === 0 ? 'rgba(255,215,165,0.055)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(room.x, py, room.w, 15);
        ctx.fillStyle = 'rgba(18, 10, 4, 0.35)';
        ctx.fillRect(room.x, py + 15, room.w, 1);
      }
      ctx.strokeStyle = 'rgba(18, 10, 4, 0.24)';
      ctx.lineWidth = 1;
      for (let py = room.y, row = 0; py < room.y + room.h; py += 16, row++) {
        const offset = (row % 3) * 34;
        for (let px = room.x + offset; px < room.x + room.w; px += 92) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + 16);
          ctx.stroke();
        }
      }
    } else if (room.floorStyle === 'tile') {
      const tile = 26;
      for (let ty = room.y, r = 0; ty < room.y + room.h; ty += tile, r++) {
        for (let tx = room.x, c = 0; tx < room.x + room.w; tx += tile, c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#3f454a' : '#343a3f';
          ctx.fillRect(tx, ty, tile, tile);
          ctx.strokeStyle = 'rgba(12, 14, 16, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx, ty, tile, tile);
        }
      }
    } else if (room.floorStyle === 'warm_oak') {
      ctx.fillStyle = '#4e3827';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      for (let px = room.x; px < room.x + room.w; px += 18) {
        ctx.fillStyle = ((px / 18) | 0) % 2 === 0 ? 'rgba(255,220,175,0.05)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect(px, room.y, 17, room.h);
        ctx.fillStyle = 'rgba(16, 9, 4, 0.32)';
        ctx.fillRect(px + 17, room.y, 1, room.h);
      }
    } else if (room.floorStyle === 'steel_plate') {
      ctx.fillStyle = '#2d2826';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      const plate = 44;
      for (let ty = room.y; ty < room.y + room.h; ty += plate) {
        for (let tx = room.x; tx < room.x + room.w; tx += plate) {
          ctx.fillStyle = ((tx + ty) / plate) % 2 === 0 ? '#342d2a' : '#2a2422';
          ctx.fillRect(tx, ty, plate, plate);
          ctx.strokeStyle = 'rgba(10, 8, 7, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx, ty, plate, plate);
          // Corner rivets
          ctx.fillStyle = 'rgba(220, 150, 96, 0.22)';
          ctx.fillRect(tx + 4, ty + 4, 2, 2);
          ctx.fillRect(tx + plate - 6, ty + 4, 2, 2);
          ctx.fillRect(tx + 4, ty + plate - 6, 2, 2);
          ctx.fillRect(tx + plate - 6, ty + plate - 6, 2, 2);
        }
      }
    } else if (room.floorStyle === 'foundry_grate') {
      ctx.fillStyle = '#241a16';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      // Warm under-floor molten glow
      const glow = ctx.createRadialGradient(
        room.x + room.w * 0.5,
        room.y + room.h * 0.5,
        14,
        room.x + room.w * 0.5,
        room.y + room.h * 0.5,
        Math.max(room.w, room.h) * 0.65
      );
      glow.addColorStop(0, 'rgba(255, 110, 30, 0.16)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(room.x, room.y, room.w, room.h);
      // Industrial steel grating grid
      ctx.strokeStyle = 'rgba(92, 74, 66, 0.52)';
      ctx.lineWidth = 1.5;
      for (let gx = room.x; gx < room.x + room.w; gx += 16) {
        ctx.beginPath();
        ctx.moveTo(gx, room.y);
        ctx.lineTo(gx, room.y + room.h);
        ctx.stroke();
      }
      for (let gy = room.y; gy < room.y + room.h; gy += 16) {
        ctx.beginPath();
        ctx.moveTo(room.x, gy);
        ctx.lineTo(room.x + room.w, gy);
        ctx.stroke();
      }
    } else if (room.floorStyle === 'epoxy_lab') {
      ctx.fillStyle = '#1b2f2d';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      const cell = 34;
      for (let ty = room.y, r = 0; ty < room.y + room.h; ty += cell, r++) {
        for (let tx = room.x, c = 0; tx < room.x + room.w; tx += cell, c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#203835' : '#1a2e2c';
          ctx.fillRect(tx, ty, cell, cell);
          ctx.strokeStyle = 'rgba(84, 224, 168, 0.14)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx, ty, cell, cell);
        }
      }
    } else if (room.floorStyle === 'cargo_deck') {
      ctx.fillStyle = '#1a2428';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      for (let py = room.y; py < room.y + room.h; py += 14) {
        ctx.fillStyle = ((py / 14) | 0) % 2 === 0 ? 'rgba(110, 175, 165, 0.08)' : 'rgba(0, 0, 0, 0.16)';
        ctx.fillRect(room.x, py, room.w, 12);
      }
      // Hazard border strip inside cargo bay
      ctx.strokeStyle = 'rgba(218, 198, 62, 0.25)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(room.x + 8, room.y + 8, room.w - 16, room.h - 16);
      ctx.setLineDash([]);
    } else if (room.floorStyle === 'ice_deck') {
      ctx.fillStyle = '#25394d';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      const panel = 36;
      for (let ty = room.y, r = 0; ty < room.y + room.h; ty += panel, r++) {
        for (let tx = room.x, c = 0; tx < room.x + room.w; tx += panel, c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#2b4359' : '#233648';
          ctx.fillRect(tx, ty, panel, panel);
          ctx.strokeStyle = 'rgba(176, 228, 255, 0.2)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx, ty, panel, panel);
        }
      }
    } else if (room.floorStyle === 'cryo_tile') {
      ctx.fillStyle = '#1e3042';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      const tile = 28;
      for (let ty = room.y; ty < room.y + room.h; ty += tile) {
        for (let tx = room.x; tx < room.x + room.w; tx += tile) {
          ctx.fillStyle = ((tx + ty) / tile) % 2 === 0 ? '#243a4f' : '#1d2f40';
          ctx.fillRect(tx, ty, tile, tile);
          ctx.strokeStyle = 'rgba(130, 212, 255, 0.16)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx, ty, tile, tile);
        }
      }
    } else if (room.floorStyle === 'sandstone') {
      ctx.fillStyle = '#5c3c28';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      const stoneW = 46;
      const stoneH = 26;
      for (let ty = room.y, row = 0; ty < room.y + room.h; ty += stoneH, row++) {
        const off = (row % 2) * (stoneW * 0.5);
        for (let tx = room.x - off, col = 0; tx < room.x + room.w; tx += stoneW, col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? '#69452d' : '#573824';
          ctx.fillRect(tx, ty, stoneW - 1, stoneH - 1);
          ctx.strokeStyle = 'rgba(32, 16, 8, 0.35)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx, ty, stoneW, stoneH);
        }
      }
    } else if (room.floorStyle === 'woven_clay') {
      ctx.fillStyle = '#633a24';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      for (let py = room.y; py < room.y + room.h; py += 16) {
        ctx.fillStyle = ((py / 16) | 0) % 2 === 0 ? 'rgba(255, 198, 128, 0.08)' : 'rgba(35, 12, 6, 0.12)';
        ctx.fillRect(room.x, py, room.w, 14);
      }
      ctx.strokeStyle = 'rgba(232, 166, 84, 0.14)';
      ctx.lineWidth = 1;
      for (let px = room.x; px < room.x + room.w; px += 32) {
        ctx.beginPath();
        ctx.moveTo(px, room.y);
        ctx.lineTo(px, room.y + room.h);
        ctx.stroke();
      }
    } else if (room.floorStyle === 'obsidian_stone') {
      ctx.fillStyle = '#1c1522';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      const slab = 36;
      for (let ty = room.y, r = 0; ty < room.y + room.h; ty += slab, r++) {
        for (let tx = room.x, c = 0; tx < room.x + room.w; tx += slab, c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#231a2b' : '#191220';
          ctx.fillRect(tx, ty, slab, slab);
          ctx.strokeStyle = 'rgba(184, 88, 128, 0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx, ty, slab, slab);
        }
      }
    } else if (room.floorStyle === 'magma_slate') {
      ctx.fillStyle = '#1e141c';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      const slab = 42;
      for (let ty = room.y, r = 0; ty < room.y + room.h; ty += slab, r++) {
        for (let tx = room.x, c = 0; tx < room.x + room.w; tx += slab, c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#261821' : '#1b1118';
          ctx.fillRect(tx, ty, slab, slab);
          ctx.strokeStyle = 'rgba(255, 92, 54, 0.24)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(tx, ty, slab, slab);
        }
      }
    } else {
      // Entrance hall parquet
      ctx.fillStyle = '#3d3024';
      ctx.fillRect(room.x, room.y, room.w, room.h);
      const block = 24;
      for (let ty = room.y, r = 0; ty < room.y + room.h; ty += block, r++) {
        for (let tx = room.x, c = 0; tx < room.x + room.w; tx += block, c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#423326' : '#392c20';
          ctx.fillRect(tx, ty, block, block);
          ctx.strokeStyle = 'rgba(15, 10, 5, 0.25)';
          ctx.strokeRect(tx, ty, block, block);
        }
      }
    }

    // Subtle room watermark label positioned cleanly away from furniture
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.fillStyle = theme.labelColor;
    if (room.id === 'bedroom' || room.id === 'living') {
      ctx.textAlign = 'right';
      ctx.fillText(room.nameTr.toUpperCase(), room.x + room.w - 14, room.y + room.h - 10);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(room.nameTr.toUpperCase(), room.x + 12, room.y + room.h - 10);
    }

    ctx.restore();
  }

  // 2. Doorway thresholds styled per map theme
  for (const d of floorplan.doorwayMarkers) {
    ctx.fillStyle = theme.thresholdColor;
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.strokeStyle = 'rgba(14, 10, 6, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(d.x, d.y, d.w, d.h);
  }

  // 3. Floor rugs & entrance doormat (drawn under actors)
  for (const f of floorplan.furniture) {
    if (f.solid) continue;
    ctx.save();
    if (f.kind === 'rug_living') {
      ctx.fillStyle = theme.rugPrimaryColor;
      ctx.beginPath();
      ctx.roundRect(f.x, f.y, f.w, f.h, 6);
      ctx.fill();
      ctx.strokeStyle = theme.rugPrimaryTrim;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(f.x + 8, f.y + 8, f.w - 16, f.h - 16);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(f.x + 15, f.y + 15, f.w - 30, f.h - 30);
    } else if (f.kind === 'rug_bedroom') {
      ctx.fillStyle = theme.rugSecondaryColor;
      ctx.beginPath();
      ctx.roundRect(f.x, f.y, f.w, f.h, 8);
      ctx.fill();
      ctx.strokeStyle = theme.rugSecondaryTrim;
      ctx.lineWidth = 2;
      ctx.strokeRect(f.x + 8, f.y + 8, f.w - 16, f.h - 16);
    } else if (f.kind === 'doormat') {
      ctx.fillStyle = theme.doormatColor;
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.strokeStyle = theme.doormatBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(f.x + 2, f.y + 2, f.w - 4, f.h - 4);
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.fillStyle = theme.doormatTextColor;
      ctx.textAlign = 'center';
      ctx.fillText(theme.doormatLabel, f.x + f.w * 0.5, f.y + f.h * 0.58);
    }
    ctx.restore();
  }

  // 4. Solid 2.5D Furniture Items with realistic depth & soft ground shadow
  for (const f of floorplan.furniture) {
    if (!f.solid) continue;
    ctx.save();
    // Contact shadow
    ctx.fillStyle = 'rgba(5, 4, 3, 0.48)';
    ctx.beginPath();
    ctx.roundRect(f.x + 4, f.y + 6, f.w, f.h, 5);
    ctx.fill();

    if (f.kind === 'sofa') {
      ctx.fillStyle = '#4a3a31';
      ctx.beginPath();
      ctx.roundRect(f.x, f.y, f.w, f.h, 7);
      ctx.fill();
      // Backrest & armrests
      ctx.fillStyle = '#362922';
      ctx.fillRect(f.x, f.y, 14, f.h);
      ctx.fillRect(f.x, f.y, f.w, 11);
      ctx.fillRect(f.x, f.y + f.h - 11, f.w, 11);
      // 3 plush cushions
      ctx.fillStyle = '#665044';
      const ch = (f.h - 28) / 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.roundRect(f.x + 15, f.y + 13 + i * (ch + 1), f.w - 19, ch - 2, 4);
        ctx.fill();
      }
    } else if (f.kind === 'coffee_table') {
      ctx.fillStyle = '#5e3d24';
      ctx.beginPath();
      ctx.roundRect(f.x, f.y, f.w, f.h, 5);
      ctx.fill();
      ctx.fillStyle = '#754e30';
      ctx.fillRect(f.x + 4, f.y + 4, f.w - 8, f.h - 8);
      // Magazine & teacup detail
      ctx.fillStyle = '#d9cdb8';
      ctx.fillRect(f.x + 12, f.y + 12, 18, 12);
      ctx.fillStyle = '#cf6f4a';
      ctx.beginPath();
      ctx.arc(f.x + f.w - 18, f.y + 22, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.kind === 'bookshelf') {
      ctx.fillStyle = '#4a2e1a';
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.strokeStyle = '#29180c';
      ctx.lineWidth = 2;
      ctx.strokeRect(f.x, f.y, f.w, f.h);
      // Colored book spines
      const colors = ['#a83c32', '#35697a', '#b58d35', '#496e43', '#7a4b6e'];
      for (let bx = f.x + 6, i = 0; bx < f.x + f.w - 10; bx += 9, i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(bx, f.y + 5, 7, f.h - 10);
      }
    } else if (f.kind === 'tv_stand') {
      ctx.fillStyle = '#2b2522';
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.fillStyle = '#14191f';
      ctx.fillRect(f.x + 14, f.y + 5, f.w - 28, 12);
      ctx.fillStyle = '#2e4a5e';
      ctx.fillRect(f.x + 16, f.y + 7, f.w - 32, 8);
    } else if (f.kind === 'counter') {
      ctx.fillStyle = '#6c7278';
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.fillStyle = '#8b9299';
      ctx.fillRect(f.x + 2, f.y + 2, f.w - 4, f.h - 6);
      // Stainless sink basin
      ctx.fillStyle = '#3c434a';
      ctx.fillRect(f.x + 28, f.y + 8, 46, 24);
      ctx.strokeStyle = '#b4bdc7';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(f.x + 28, f.y + 8, 46, 24);
      // 4-burner stovetop
      ctx.fillStyle = '#1b1f24';
      ctx.fillRect(f.x + 128, f.y + 6, 62, 28);
      ctx.strokeStyle = '#6b7580';
      for (const [bx, by] of [
        [144, 14],
        [174, 14],
        [144, 27],
        [174, 27],
      ]) {
        ctx.beginPath();
        ctx.arc(f.x + bx, f.y + by, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (f.kind === 'fridge') {
      ctx.fillStyle = '#adb8c2';
      ctx.beginPath();
      ctx.roundRect(f.x, f.y, f.w, f.h, 4);
      ctx.fill();
      ctx.fillStyle = '#d3dce3';
      ctx.fillRect(f.x + 3, f.y + 3, f.w - 6, f.h - 10);
      ctx.fillStyle = '#535d66';
      ctx.fillRect(f.x + f.w - 11, f.y + 10, 4, 24);
    } else if (f.kind === 'dining_table') {
      // Chairs tucked around dining table
      ctx.fillStyle = '#47301e';
      ctx.fillRect(f.x + 16, f.y - 9, 24, 9);
      ctx.fillRect(f.x + f.w - 40, f.y - 9, 24, 9);
      ctx.fillRect(f.x + 16, f.y + f.h, 24, 9);
      ctx.fillRect(f.x + f.w - 40, f.y + f.h, 24, 9);
      ctx.fillStyle = '#6e492b';
      ctx.beginPath();
      ctx.roundRect(f.x, f.y, f.w, f.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#422a16';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Tablecloth runner
      ctx.fillStyle = '#c4b195';
      ctx.fillRect(f.x + 8, f.y + f.h * 0.5 - 9, f.w - 16, 18);
    } else if (f.kind === 'bed') {
      // Wooden bed frame
      ctx.fillStyle = '#4a2f1d';
      ctx.beginPath();
      ctx.roundRect(f.x, f.y, f.w, f.h, 6);
      ctx.fill();
      // Crisp sheets & warm quilt blanket
      ctx.fillStyle = '#e3dacb';
      ctx.beginPath();
      ctx.roundRect(f.x + 6, f.y + 6, f.w - 16, f.h - 12, 4);
      ctx.fill();
      ctx.fillStyle = '#753948';
      ctx.beginPath();
      ctx.roundRect(f.x + 6, f.y + 6, f.w - 50, f.h - 12, 4);
      ctx.fill();
      // Folded quilt trim
      ctx.fillStyle = '#994e61';
      ctx.fillRect(f.x + f.w - 52, f.y + 6, 10, f.h - 12);
      // Two fluffy pillows against right headboard
      ctx.fillStyle = '#f5f0e6';
      ctx.beginPath();
      ctx.roundRect(f.x + f.w - 36, f.y + 14, 24, 42, 6);
      ctx.roundRect(f.x + f.w - 36, f.y + f.h - 56, 24, 42, 6);
      ctx.fill();
    } else if (f.kind === 'wardrobe') {
      ctx.fillStyle = '#472c18';
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.strokeStyle = '#29170b';
      ctx.lineWidth = 2;
      ctx.strokeRect(f.x, f.y, f.w, f.h);
      ctx.fillStyle = '#633f24';
      ctx.fillRect(f.x + 4, f.y + 4, f.w * 0.5 - 6, f.h - 8);
      ctx.fillRect(f.x + f.w * 0.5 + 2, f.y + 4, f.w * 0.5 - 6, f.h - 8);
    } else if (f.kind === 'nightstand') {
      ctx.fillStyle = '#52341e';
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(f.x + f.w * 0.5, f.y + f.h * 0.5, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.kind === 'lamp') {
      ctx.fillStyle = '#332b22';
      ctx.beginPath();
      ctx.arc(f.x + f.w * 0.5, f.y + f.h * 0.5, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffdc8a';
      ctx.beginPath();
      ctx.arc(f.x + f.w * 0.5, f.y + f.h * 0.5, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.kind === 'plant') {
      ctx.fillStyle = '#7a452d';
      ctx.beginPath();
      ctx.arc(f.x + f.w * 0.5, f.y + f.h * 0.5, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3d7d44';
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.ellipse(
          f.x + f.w * 0.5 + Math.cos(a) * 6,
          f.y + f.h * 0.5 + Math.sin(a) * 6,
          7,
          3.5,
          a,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 5. Interior & Exterior Architectural Walls (thick 3D cut-away walls styled per map)
  for (const w of floorplan.walls) {
    ctx.fillStyle = theme.wallOuterColor;
    ctx.fillRect(w.x - 1, w.y - 1, w.w + 2, w.h + 2);
    ctx.fillStyle = theme.wallFillColor;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = theme.wallInnerColor;
    ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 4));
  }

  // 6. Discovered-only floor markers (NOTE: Undiscovered hidden objects are NEVER drawn on the floor!)
  for (const spot of session.spots) {
    if (!spot.searched) continue;
    const coord = floorplan.hiddenSpotCoords[spot.id];
    if (!coord) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 48, 36, 0.88)';
    ctx.strokeStyle = '#6bf2c8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(coord.x, coord.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp checkmark
    ctx.strokeStyle = '#9effde';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(coord.x - 5, coord.y);
    ctx.lineTo(coord.x - 1, coord.y + 4);
    ctx.lineTo(coord.x + 6, coord.y - 4);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Golden discovery burst animations when an object is auto-found
  for (const b of bursts) {
    const age = nowSec - b.bornAt;
    if (age < 0 || age > 1.2) continue;
    const p = age / 1.2;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 214, 92, ${1 - p})`;
    ctx.lineWidth = 3.5 * (1 - p);
    ctx.beginPath();
    ctx.arc(b.x, b.y, 12 + p * 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 232, 135, ${(1 - p) * 0.45})`;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 10 + p * 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8. Click-to-walk destination indicator ripple
  if (walkTarget) {
    const pulse = (nowSec * 2.4) % 1;
    ctx.save();
    ctx.strokeStyle = `rgba(110, 238, 198, ${0.75 * (1 - pulse)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(walkTarget.x, walkTarget.y, 6 + pulse * 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 9. Expanding Signal Tracker sonar pulse around the walking player
  if (signal.remainingCount > 0) {
    const wavePhase = (nowSec * Math.max(0.7, signal.pulseHz)) % 1;
    const ringColor =
      signal.tier === 'found' || signal.tier === 'hot'
        ? `rgba(255, 196, 61, ${0.78 * (1 - wavePhase)})`
        : signal.tier === 'strong'
          ? `rgba(245, 158, 66, ${0.65 * (1 - wavePhase)})`
          : signal.tier === 'medium'
            ? `rgba(92, 224, 196, ${0.55 * (1 - wavePhase)})`
            : `rgba(120, 178, 224, ${0.42 * (1 - wavePhase)})`;
    const maxR = signal.tier === 'hot' ? 46 : signal.tier === 'strong' ? 56 : 68;
    ctx.save();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = signal.tier === 'hot' ? 3 : 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 14 + wavePhase * maxR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 10. Visible Household Resident Sanctuary Beacon & Standing Character
  const survivor = session.survivor;
  const sp = floorplan.survivorPos;
  if (survivor) {
    const sPulse = 0.5 + 0.5 * Math.sin(nowSec * 3.8);
    ctx.save();
    // Clearly visible warm rose-gold beacon ring on floor so player always knows where the resident is!
    const grad = ctx.createRadialGradient(sp.x, sp.y, 6, sp.x, sp.y, 44);
    grad.addColorStop(0, survivor.kissed ? 'rgba(107, 242, 200, 0.32)' : 'rgba(255, 111, 165, 0.34)');
    grad.addColorStop(1, 'rgba(255, 111, 165, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = survivor.kissed
      ? `rgba(107, 242, 200, ${0.55 + sPulse * 0.35})`
      : `rgba(255, 125, 176, ${0.6 + sPulse * 0.38})`;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 26 + sPulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Depth-sort standing actors (Player + Resident) by Y so closer actor renders cleanly in front
  const actors: Array<{ y: number; draw: () => void }> = [];

  if (survivor) {
    actors.push({
      y: sp.y,
      draw: () => {
        const bob = Math.sin(nowSec * 2.8) * 1.6;
        ctx.save();
        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.56)';
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y + 4, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(sp.x, sp.y + 4);
        if (survivorImg) {
          const targetH = 82;
          const sc = targetH / Math.max(1, survivorImg.naturalHeight);
          const dw = survivorImg.naturalWidth * sc;
          const dh = targetH;
          if (player.x < sp.x) {
            ctx.scale(-1, 1);
          }
          ctx.drawImage(survivorImg, -dw * 0.5, -dh + bob, dw, dh);
        } else {
          ctx.fillStyle = '#e8b34a';
          ctx.beginPath();
          ctx.arc(0, -34, 14, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Crisp visible name + gift nameplate above resident
        const tag = `${survivor.kissed ? '✓' : '🎁'} ${survivor.name}`;
        ctx.save();
        ctx.font = '700 12px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        const tw = Math.max(76, ctx.measureText(tag).width + 18);
        const tagY = sp.y - 86;
        ctx.fillStyle = survivor.kissed ? 'rgba(16, 36, 28, 0.94)' : 'rgba(36, 27, 12, 0.94)';
        ctx.beginPath();
        ctx.roundRect(sp.x - tw * 0.5, tagY - 13, tw, 20, 10);
        ctx.fill();
        ctx.strokeStyle = survivor.kissed ? '#6bf2c8' : '#f2c14e';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = survivor.kissed ? '#b9ffe8' : '#ffefc2';
        ctx.fillText(tag, sp.x, tagY + 1);
        ctx.restore();
      },
    });
  }

  actors.push({
    y: player.y,
    draw: () => {
      const walkBob = player.walking ? Math.abs(Math.sin(nowSec * 14)) * -5.5 : Math.sin(nowSec * 3) * 1.4;
      const walkTilt = player.walking ? Math.sin(nowSec * 14) * 0.06 : 0;

      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + 4, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(player.x, player.y + 4);
      ctx.rotate(walkTilt);
      if (playerImg) {
        const targetH = 84;
        const sc = targetH / Math.max(1, playerImg.naturalHeight);
        const dw = playerImg.naturalWidth * sc;
        const dh = targetH;
        if (player.facingLeft) {
          ctx.scale(-1, 1);
        }
        ctx.drawImage(playerImg, -dw * 0.5, -dh + walkBob, dw, dh);
      } else {
        ctx.fillStyle = '#4ad4a8';
        ctx.beginPath();
        ctx.arc(0, -34, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Player label badge
      ctx.save();
      ctx.font = '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      const tw = Math.max(58, ctx.measureText(playerDisplayName).width + 14);
      const tagY = player.y - 88;
      ctx.fillStyle = 'rgba(15, 26, 22, 0.92)';
      ctx.beginPath();
      ctx.roundRect(player.x - tw * 0.5, tagY - 11, tw, 17, 6);
      ctx.fill();
      ctx.strokeStyle = '#6be8c3';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ccfff0';
      ctx.fillText(playerDisplayName, player.x, tagY + 1);
      ctx.restore();
    },
  });

  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();

  // 11. Warm floor-lamp radial ambient lighting pools
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const light of floorplan.lights) {
    const flicker = 0.94 + Math.sin(nowSec * 3.1 + light.x) * 0.06;
    const g = ctx.createRadialGradient(light.x, light.y, 4, light.x, light.y, light.radius * flicker);
    g.addColorStop(0, light.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(light.x, light.y, light.radius * flicker, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export const HouseInteriorModal: React.FC<HouseInteriorModalProps> = ({
  session,
  hunterId,
  playerPortraitUrl,
  playerDisplayName,
  coins,
  t,
  onSearchSpot,
  onKissSurvivor,
  onExitBuilding,
}) => {
  const floorplan = useMemo(
    () => buildHouseFloorplan(session.buildingKey, session.spots, session.mapId ?? 'standard'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session.buildingKey, session.mapId]
  );

  const playerCutout = useCutoutImage(playerPortraitUrl);
  const survivorCutout = useCutoutImage(session.survivor?.imageUrl ?? null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerRef = useRef({
    x: floorplan.playerSpawn.x,
    y: floorplan.playerSpawn.y,
    facingLeft: false,
    walking: false,
  });
  const walkQueueRef = useRef<{ waypoints: Array<{ x: number; y: number }>; pendingKiss?: boolean } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const joystickRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const discoveredIdsRef = useRef<Set<string>>(new Set(session.spots.filter((s) => s.searched).map((s) => s.id)));
  const burstsRef = useRef<DiscoveryBurst[]>([]);
  const fxIdRef = useRef(1);
  const lastPingTimeRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Sync already-searched spots when session prop updates
  useEffect(() => {
    for (const s of session.spots) {
      if (s.searched) discoveredIdsRef.current.add(s.id);
    }
  }, [session.spots]);

  const [signalState, setSignalState] = useState<SignalReading>(() =>
    computeSignalReading(
      floorplan.playerSpawn.x,
      floorplan.playerSpawn.y,
      session.spots,
      floorplan.hiddenSpotCoords
    )
  );
  const [currentRoomName, setCurrentRoomName] = useState<string>(
    () => getCurrentHouseRoom(floorplan.playerSpawn.x, floorplan.playerSpawn.y, floorplan).nameTr
  );
  const [nearSurvivor, setNearSurvivor] = useState<boolean>(false);
  const [kissSceneOpen, setKissSceneOpen] = useState<boolean>(false);
  const [floatingFx, setFloatingFx] = useState<FloatingFx[]>([]);
  const [heartParticles, setHeartParticles] = useState<HeartParticle[]>([]);

  const survivor = session.survivor;
  const searchedCount = session.spots.filter((s) => s.searched).length;
  const totalSpots = session.spots.length;

  const playSonarPing = useCallback((pct: number) => {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AC();
      }
      const ac = audioCtxRef.current;
      if (ac.state === 'suspended') return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = 520 + pct * 6.8;
      gain.gain.setValueAtTime(0.035, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + 0.085);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.09);
    } catch {
      // Audio unavailable in headless environments
    }
  }, []);

  const spawnFloatingText = useCallback(
    (worldX: number, worldY: number, text: string, kind: 'loot' | 'kiss') => {
      const id = fxIdRef.current++;
      const xPct = (worldX / HOUSE_WORLD_W) * 100;
      const yPct = Math.max(12, ((worldY - 54) / HOUSE_WORLD_H) * 100);
      setFloatingFx((prev) => [...prev.slice(-4), { id, xPct, yPct, text, kind }]);
      window.setTimeout(() => {
        setFloatingFx((prev) => prev.filter((item) => item.id !== id));
      }, 2100);
    },
    []
  );

  const launchRomanticKiss = useCallback(() => {
    const curSurv = sessionRef.current.survivor;
    if (!curSurv || curSurv.kissed) return;

    // Position player right beside resident facing each other (respecting furniture bounds)
    const sp = floorplan.survivorPos;
    const resolvedStand = resolveHouseMovement(sp.x - 18, sp.y + 24, floorplan);
    playerRef.current = { x: resolvedStand.x, y: resolvedStand.y, facingLeft: false, walking: false };
    walkQueueRef.current = null;

    onKissSurvivor();
    setKissSceneOpen(true);

    const colors = ['#f2c14e', '#ffe082', '#6bf2c8', '#f59c42', '#ffd166'];
    const burst: HeartParticle[] = Array.from({ length: 14 }, (_, i) => ({
      id: fxIdRef.current++,
      xPct: 44 + Math.random() * 12,
      yPct: 42 + (Math.random() - 0.5) * 16,
      dx: (Math.random() - 0.5) * 72,
      delayMs: i * 85,
      color: colors[i % colors.length],
    }));
    setHeartParticles(burst);
    spawnFloatingText(sp.x, sp.y - 20, `🎁 ${curSurv.name} · Hediye!`, 'kiss');

    window.setTimeout(() => {
      setKissSceneOpen(false);
    }, 3600);
    window.setTimeout(() => {
      setHeartParticles([]);
    }, 3900);
  }, [floorplan, onKissSurvivor, spawnFloatingText]);

  const handleKissButtonClick = useCallback(() => {
    if (!survivor || survivor.kissed) return;
    const p = playerRef.current;
    if (isNearSurvivor(p.x, p.y, floorplan)) {
      launchRomanticKiss();
    } else {
      // Smoothly route through open doorways directly to clear floor in front of the resident!
      const destX = floorplan.survivorPos.x;
      const destY = floorplan.survivorPos.y + 34;
      const waypoints = computeHouseWaypoints(p.x, p.y, destX, destY, floorplan);
      walkQueueRef.current = { waypoints, pendingKiss: true };
    }
  }, [survivor, floorplan, launchRomanticKiss]);

  const onSearchSpotRef = useRef(onSearchSpot);
  onSearchSpotRef.current = onSearchSpot;
  const launchKissRef = useRef(launchRomanticKiss);
  launchKissRef.current = launchRomanticKiss;
  const playerImgRef = useRef<HTMLImageElement | null>(null);
  playerImgRef.current = playerCutout.img;
  const survivorImgRef = useRef<HTMLImageElement | null>(null);
  survivorImgRef.current = survivorCutout.img;
  const kissSceneRef = useRef(kissSceneOpen);
  kissSceneRef.current = kissSceneOpen;

  // Main 60fps walkable room simulation & Canvas2D architectural renderer
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const nowSec = now / 1000;

      const p = playerRef.current;
      let vx = 0;
      let vy = 0;
      const keys = keysRef.current;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) vx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) vx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) vy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) vy += 1;

      const joy = joystickRef.current;
      const joyMag = Math.hypot(joy.dx, joy.dy);
      if (joyMag > 0.08) {
        vx += joy.dx;
        vy += joy.dy;
      }

      let moving = false;
      const speedPx = 198;

      if (!kissSceneRef.current) {
        const inputLen = Math.hypot(vx, vy);
        if (inputLen > 0.08) {
          walkQueueRef.current = null;
          const scale = inputLen > 1 ? 1 / inputLen : 1;
          const desiredX = p.x + vx * scale * speedPx * dt;
          const desiredY = p.y + vy * scale * speedPx * dt;
          const resolved = resolveHouseMovement(desiredX, desiredY, floorplan);
          p.x = resolved.x;
          p.y = resolved.y;
          moving = true;
          if (vx < -0.1) p.facingLeft = true;
          else if (vx > 0.1) p.facingLeft = false;
        } else if (walkQueueRef.current && walkQueueRef.current.waypoints.length > 0) {
          const queue = walkQueueRef.current;
          const wt = queue.waypoints[0];
          const dx = wt.x - p.x;
          const dy = wt.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8) {
            const step = Math.min(dist, speedPx * 1.35 * dt);
            const desiredX = p.x + (dx / dist) * step;
            const desiredY = p.y + (dy / dist) * step;
            const resolved = resolveHouseMovement(desiredX, desiredY, floorplan);
            const movedDist = Math.hypot(resolved.x - p.x, resolved.y - p.y);
            p.x = resolved.x;
            p.y = resolved.y;
            moving = true;
            if (dx < -1) p.facingLeft = true;
            else if (dx > 1) p.facingLeft = false;
            if (queue.pendingKiss && isNearSurvivor(p.x, p.y, floorplan)) {
              walkQueueRef.current = null;
              launchKissRef.current();
            } else if (movedDist < step * 0.1 && dist > 18) {
              // Advance or clear if bumped into a furniture edge
              queue.waypoints.shift();
              if (queue.waypoints.length === 0) walkQueueRef.current = null;
            }
          } else {
            queue.waypoints.shift();
            if (queue.waypoints.length === 0) {
              const shouldKiss = queue.pendingKiss;
              walkQueueRef.current = null;
              if (shouldKiss) {
                launchKissRef.current();
              }
            }
          }
        }
      }
      p.walking = moving;

      // Compute Signal Tracker telemetry & trigger AUTOMATIC discovery when close!
      const curSession = sessionRef.current;
      const reading = computeSignalReading(p.x, p.y, curSession.spots, floorplan.hiddenSpotCoords);

      if (reading.autoDiscoverSpotId && !discoveredIdsRef.current.has(reading.autoDiscoverSpotId)) {
        const spotId = reading.autoDiscoverSpotId;
        discoveredIdsRef.current.add(spotId);
        const foundSpot = curSession.spots.find((s) => s.id === spotId);
        const coord = floorplan.hiddenSpotCoords[spotId];
        if (coord) {
          burstsRef.current.push({ x: coord.x, y: coord.y, bornAt: nowSec });
          spawnFloatingText(coord.x, coord.y, `+ ${foundSpot?.label ?? 'Gizli Eşya'} BULUNDU!`, 'loot');
        }
        playSonarPing(100);
        onSearchSpotRef.current(spotId);
      } else if (moving && reading.remainingCount > 0 && reading.pulseHz > 0) {
        const pingInterval = 1 / reading.pulseHz;
        if (nowSec - lastPingTimeRef.current >= pingInterval) {
          lastPingTimeRef.current = nowSec;
          playSonarPing(reading.signalPct);
        }
      }

      // Draw architectural multi-room house onto canvas (skip redundant redraws while full kiss overlay covers it)
      if (!kissSceneRef.current) {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const finalDest =
              walkQueueRef.current && walkQueueRef.current.waypoints.length > 0
                ? walkQueueRef.current.waypoints[walkQueueRef.current.waypoints.length - 1]
                : null;
            renderArchitecturalHouseCanvas(
              ctx,
              floorplan,
              curSession,
              p,
              reading,
              nowSec,
              finalDest,
              burstsRef.current,
              playerImgRef.current,
              survivorImgRef.current,
              playerDisplayName,
              false
            );
          }
        }
      }

      // Sync React HUD state at ~10Hz only when values actually change (zero idle re-render churn)
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        setSignalState((prev) =>
          prev.signalPct === reading.signalPct &&
          prev.tier === reading.tier &&
          prev.bars === reading.bars &&
          prev.remainingCount === reading.remainingCount
            ? prev
            : reading
        );
        const roomTr = getCurrentHouseRoom(p.x, p.y, floorplan).nameTr;
        setCurrentRoomName((prev) => (prev === roomTr ? prev : roomTr));
        const near = isNearSurvivor(p.x, p.y, floorplan);
        setNearSurvivor((prev) => (prev === near ? prev : near));
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [floorplan, playerDisplayName, playSonarPing, spawnFloatingText]);

  // Keyboard controls inside the house: WASD / Arrows walk, E kisses resident when near, Escape exits
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (kissSceneRef.current) {
          setKissSceneOpen(false);
        } else {
          onExitBuilding();
        }
        return;
      }
      if (e.code === 'KeyE') {
        e.preventDefault();
        const curSurv = sessionRef.current.survivor;
        if (curSurv && !curSurv.kissed) {
          const p = playerRef.current;
          if (isNearSurvivor(p.x, p.y, floorplan)) {
            launchKissRef.current();
          } else {
            const destX = floorplan.survivorPos.x;
            const destY = floorplan.survivorPos.y + 34;
            walkQueueRef.current = {
              waypoints: computeHouseWaypoints(p.x, p.y, destX, destY, floorplan),
              pendingKiss: true,
            };
          }
        }
        return;
      }
      keysRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [floorplan, onExitBuilding]);

  const handleCanvasPointerDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * HOUSE_WORLD_W;
    const wy = ((e.clientY - rect.top) / rect.height) * HOUSE_WORLD_H;

    // Clicking on or very near the visible resident walks up and initiates the kiss!
    if (
      survivor &&
      !survivor.kissed &&
      Math.hypot(wx - floorplan.survivorPos.x, wy - floorplan.survivorPos.y) <= 48
    ) {
      handleKissButtonClick();
      return;
    }

    const p = playerRef.current;
    walkQueueRef.current = {
      waypoints: computeHouseWaypoints(p.x, p.y, wx, wy, floorplan),
    };
  };

  // Signal Tracker color & Turkish status text
  const signalUi = useMemo(() => {
    if (signalState.tier === 'done') {
      return {
        label: 'TÜM NESNELER BULUNDU',
        barColor: 'bg-[#66D9C3]',
        textColor: 'text-[#66D9C3]',
        borderColor: 'border-[#66D9C3]/45',
      };
    }
    if (signalState.tier === 'found' || signalState.tier === 'hot') {
      return {
        label: 'ÇOK YAKIN! HEMEN YANINDA',
        barColor: 'bg-[#FFC461]',
        textColor: 'text-[#FFC461]',
        borderColor: 'border-[#FFC461]/55',
      };
    }
    if (signalState.tier === 'strong') {
      return {
        label: 'GÜÇLÜ SİNYAL · YAKLAŞTIN',
        barColor: 'bg-[#FFC461]',
        textColor: 'text-[#FFC461]',
        borderColor: 'border-[#FFC461]/35',
      };
    }
    if (signalState.tier === 'medium') {
      return {
        label: 'ORTA SİNYAL · ODALARI GEZ',
        barColor: 'bg-[#66D9C3]',
        textColor: 'text-[#66D9C3]',
        borderColor: 'border-[#66D9C3]/35',
      };
    }
    return {
      label: 'ZAYIF SİNYAL · ARAŞTIR',
      barColor: 'bg-[#B6B0A4]',
      textColor: 'text-[#F4EFE6]',
      borderColor: 'border-[#F4EFE6]/16',
    };
  }, [signalState.tier]);

  const handleJoystickMove = useCallback((dx: number, dy: number) => {
    joystickRef.current = { dx, dy };
    if (Math.hypot(dx, dy) > 0.08) {
      walkQueueRef.current = null;
    }
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#15191E]/90 backdrop-blur-[4px] p-1.5 sm:p-4 short:p-1.5 overflow-y-auto"
      style={{
        paddingTop: 'max(0.375rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.375rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.375rem, env(safe-area-inset-right))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={session.roomTitle}
      data-testid="house-interior-modal"
    >
      <div className="w-full max-w-6xl bg-[#15191E] border border-[#F4EFE6]/16 rounded-xl shadow-[0_24px_80px_rgba(0,0,0,0.88)] overflow-hidden flex flex-col max-h-[96vh]">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5 py-2.5 sm:py-3 bg-[#20262D] border-b border-[#F4EFE6]/12 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#15191E] border border-[#FFC461]/40 flex items-center justify-center text-[#FFC461] shrink-0">
              <Home className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold tracking-wide uppercase text-[#F4EFE6] leading-tight truncate">
                {session.roomTitle} · <span className="text-[#FFC461]">{currentRoomName}</span>
              </h2>
              <p className="hidden sm:block short:hidden text-xs text-[#B6B0A4] truncate">
                Odaları gez (Joystick / WASD / Tıkla) · Sinyal Takip Cihazı ile gizli eşyaları yaklaşınca bul
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-[#66D9C3] font-semibold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-[140px] sm:max-w-none">{t.safeHousePaused}</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-[#FFC461] font-bold tabular-nums bg-[#15191E] border border-[#FFC461]/30 px-2.5 py-1 rounded-lg">
              <span>{coins}</span>
              <span className="text-xs uppercase tracking-wider text-[#B6B0A4]">{t.coinsWord}</span>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Left 8 cols: Walkable Multi-Room Architectural House Canvas + Signal Tracker */}
          <div className="lg:col-span-7 xl:col-span-8 relative bg-[#15191E] flex flex-col min-h-0">
            {/* Signal Tracker ("Sinyal Takip Cihazı") Instrument Bar */}
            <div
              data-testid="signal-tracker-hud"
              data-signal-pct={signalState.signalPct}
              data-remaining={signalState.remainingCount}
              className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#20262D]/90 border-b ${signalUi.borderColor} shrink-0`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#15191E] border border-[#F4EFE6]/16 flex items-center justify-center">
                  <Radio className={`w-4 h-4 ${signalUi.textColor}`} />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#B6B0A4] leading-none">
                    SİNYAL TAKİP CİHAZI
                  </div>
                  <div className={`text-xs font-bold tracking-wide mt-0.5 ${signalUi.textColor}`}>
                    {signalUi.label}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* 5-bar sonar strength meter */}
                <div className="flex items-end gap-1 h-5" aria-label={`Sinyal gücü %${signalState.signalPct}`}>
                  {[1, 2, 3, 4, 5].map((bar) => {
                    const active = signalState.bars >= bar;
                    return (
                      <span
                        key={bar}
                        className={`w-1.5 rounded-sm transition-colors ${
                          active ? signalUi.barColor : 'bg-[#F4EFE6]/14'
                        }`}
                        style={{ height: `${6 + bar * 2.8}px` }}
                      />
                    );
                  })}
                </div>
                <div className={`font-mono-num text-sm font-extrabold tabular-nums min-w-[44px] text-right ${signalUi.textColor}`}>
                  {signalState.tier === 'done' ? '3/3' : `%${signalState.signalPct}`}
                </div>
                <div className="text-xs font-semibold text-[#B6B0A4] bg-[#15191E] border border-[#F4EFE6]/16 px-2.5 py-0.5 rounded-md">
                  Bulunan:{' '}
                  <span className="text-[#FFC461] tabular-nums font-bold">
                    {searchedCount}/{totalSpots}
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Architectural Multi-Room Stage */}
            <div
              data-testid="animated-house-stage"
              className="relative w-full aspect-[820/520] lg:flex-1 bg-[#0d0c0b] flex items-center justify-center overflow-hidden select-none"
            >
              <canvas
                ref={canvasRef}
                width={HOUSE_WORLD_W}
                height={HOUSE_WORLD_H}
                onClick={handleCanvasPointerDown}
                data-testid="house-floorplan-canvas"
                className="w-full h-full object-contain cursor-crosshair touch-none select-none"
              />

              {/* Floating discovery / gift text popups */}
              {floatingFx.map((fx) => (
                <div
                  key={fx.id}
                  aria-hidden="true"
                  style={{ left: `${fx.xPct}%`, top: `${fx.yPct}%` }}
                  className={`pointer-events-none absolute z-30 px-2.5 py-1 rounded-md border text-xs font-bold whitespace-nowrap shadow-xl animate-house-float ${
                    fx.kind === 'kiss'
                      ? 'bg-[#20262D]/95 border-[#FFC461] text-[#FFC461]'
                      : 'bg-[#20262D]/95 border-[#66D9C3] text-[#F4EFE6]'
                  }`}
                >
                  {fx.text}
                </div>
              ))}

              {/* Dedicated Close-Up Special Gift Handover Scene */}
              {kissSceneOpen && survivor && (
                <div
                  data-testid="romantic-kiss-scene"
                  onClick={() => setKissSceneOpen(false)}
                  className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#15191E]/92 px-4 cursor-pointer overflow-hidden"
                >
                  {/* Warm golden spotlight halo behind gift handover */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute w-[360px] h-[360px] rounded-full animate-kiss-glow"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255, 196, 97, 0.34) 0%, rgba(102, 217, 195, 0.14) 48%, rgba(21, 25, 30, 0) 74%)',
                    }}
                  />

                  {/* Rising golden sparkles & gift icons */}
                  {heartParticles.map((hp, idx) => (
                    <div
                      key={hp.id}
                      aria-hidden="true"
                      className="pointer-events-none absolute z-30 animate-house-heart"
                      style={
                        {
                          left: `${hp.xPct}%`,
                          top: `${hp.yPct}%`,
                          animationDelay: `${hp.delayMs}ms`,
                          '--heart-dx': `${hp.dx}px`,
                        } as React.CSSProperties
                      }
                    >
                      {idx % 2 === 0 ? (
                        <Gift
                          className="w-5 h-5 drop-shadow-[0_0_10px_rgba(255,196,97,0.85)]"
                          style={{ color: hp.color }}
                        />
                      ) : (
                        <Sparkles
                          className="w-5 h-5 drop-shadow-[0_0_10px_rgba(255,196,97,0.85)]"
                          style={{ color: hp.color }}
                        />
                      )}
                    </div>
                  ))}

                  {/* Friendly Gift Handover Pose */}
                  <div className="relative z-20 flex items-end justify-center gap-3 h-[230px] sm:h-[268px] w-full max-w-[380px]">
                    {/* Left Character: Playable Hunter */}
                    <div className="relative h-full w-[140px] flex items-end justify-end">
                      {playerCutout.url ? (
                        <img
                          src={playerCutout.url}
                          alt={playerDisplayName}
                          draggable={false}
                          className="h-[212px] sm:h-[246px] w-auto object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.85)]"
                        />
                      ) : (
                        <UserRound className="w-24 h-24 text-[#66D9C3]" />
                      )}
                    </div>

                    {/* Glowing Gift Box Emblem between Hunter & Survivor */}
                    <div className="relative z-30 self-center -mx-1 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-xl bg-[#FFC461]/25 border-2 border-[#FFC461] flex items-center justify-center shadow-[0_0_24px_rgba(255,196,97,0.55)]">
                        <Gift className="w-6 h-6 text-[#FFC461]" />
                      </div>
                    </div>

                    {/* Right Character: Household Survivor */}
                    <div className="relative h-full w-[140px] flex items-end justify-start">
                      {survivorCutout.url ? (
                        <img
                          src={survivorCutout.url}
                          alt={survivor.name}
                          draggable={false}
                          style={{ transform: 'scaleX(-1)' }}
                          className="h-[212px] sm:h-[246px] w-auto object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.85)]"
                        />
                      ) : (
                        <UserRound className="w-24 h-24 text-[#FFC461]" />
                      )}
                    </div>
                  </div>

                  {/* Gift Handover Caption Banner */}
                  <div className="relative z-30 mt-2 text-center bg-[#20262D]/95 border border-[#FFC461]/70 rounded-xl px-5 py-2.5 shadow-2xl max-w-md">
                    <div className="font-display text-xl font-extrabold tracking-wide text-[#F4EFE6] flex items-center justify-center gap-2">
                      <Gift className="w-4 h-4 text-[#FFC461]" />
                      <span>
                        {survivor.name} · {t.strongerGiftTitle}
                      </span>
                      <Sparkles className="w-4 h-4 text-[#66D9C3]" />
                    </div>
                    <p className="text-xs sm:text-sm text-[#B6B0A4] mt-0.5">
                      “{survivor.kissReply}”
                    </p>
                  </div>
                </div>
              )}

              {/* Touch Virtual Movement Joystick for Android / Mobile / Tablet inside the house */}
              {!kissSceneOpen && (
                <HouseVirtualJoystick
                  onMove={handleJoystickMove}
                  containerRef={canvasRef}
                />
              )}

              {/* Bottom overlay reward log inside house */}
              {session.lastEventText && !kissSceneOpen && (
                <div
                  className={`absolute bottom-2.5 left-[96px] sm:left-[114px] lg:left-3 right-2.5 sm:right-3 z-30 px-3 py-2 rounded-lg border flex items-center gap-2 shadow-lg ${
                    session.lastEventKind === 'kiss'
                      ? 'bg-[#20262D]/95 border-[#FFC461]/80 text-[#F4EFE6]'
                      : 'bg-[#20262D]/95 border-[#66D9C3]/70 text-[#F4EFE6]'
                  }`}
                  data-testid="house-event-banner"
                >
                  {session.lastEventKind === 'kiss' ? (
                    <Gift className="w-4 h-4 text-[#FFC461] shrink-0" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#66D9C3] shrink-0" />
                  )}
                  <span className="text-xs sm:text-sm font-semibold leading-snug">{session.lastEventText}</span>
                </div>
              )}
            </div>

            {/* Bottom Mystery / Discovered Loot Slots (NO location spoilers before discovery!) */}
            <div className="grid grid-cols-3 gap-2 p-2.5 bg-[#20262D] border-t border-[#F4EFE6]/12 shrink-0">
              {session.spots.map((spot, idx) => (
                <div
                  key={`slot-${spot.id}`}
                  data-testid={`house-slot-${spot.id}`}
                  className={`text-left px-2.5 py-2 rounded-lg border ${
                    spot.searched
                      ? 'bg-[#66D9C3]/12 border-[#66D9C3]/50 text-[#F4EFE6]'
                      : 'bg-[#15191E] border-[#F4EFE6]/12 text-[#B6B0A4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold truncate">
                      {spot.searched ? spot.label : `Gizli Nesne #${idx + 1}`}
                    </span>
                    {spot.searched ? (
                      <Check className="w-3.5 h-3.5 text-[#66D9C3] shrink-0" />
                    ) : (
                      <Radio className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
                    )}
                  </div>
                  <div className="text-xs text-[#B6B0A4] truncate mt-0.5">
                    {spot.searched ? spot.rewardSummary : 'Sinyali takip edip yaklaş...'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 4 cols: Visible Household Resident Panel + Gift Interaction */}
          <div className="lg:col-span-5 xl:col-span-4 bg-[#15191E] border-t lg:border-t-0 lg:border-l border-[#F4EFE6]/12 p-3.5 sm:p-4 flex flex-col justify-between gap-3 overflow-y-auto">
            {survivor ? (
              <div className="flex flex-col gap-2.5" data-testid="house-survivor-panel">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFC461]">
                    {t.survivorFound}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-semibold text-[#F4EFE6] bg-[#20262D] border border-[#FFC461]/35 px-2.5 py-0.5 rounded-md">
                    <MapPin className="w-3.5 h-3.5 text-[#FFC461]" />
                    <span>{floorplan.survivorPos.roomNameTr}</span>
                  </span>
                </div>

                {/* Household Resident Portrait Card */}
                <div className="relative rounded-xl overflow-hidden border border-[#F4EFE6]/16 bg-[#20262D] shadow-xl">
                  <div className="relative h-[205px] sm:h-[230px] w-full overflow-hidden flex items-center justify-center bg-[#15191E]">
                    {!survivorCutout.failed && (survivorCutout.url || survivor.imageUrl) ? (
                      <img
                        src={survivorCutout.url ?? survivor.imageUrl}
                        alt={`${survivor.name} — ${survivor.role}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#20262D] flex items-center justify-center">
                        <UserRound className="w-16 h-16 text-[#B6B0A4]" />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#15191E] via-[#15191E]/75 to-transparent" />

                    {survivor.kissed && (
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 bg-[#15191E]/92 border border-[#66D9C3] px-2.5 py-1 rounded-md text-xs font-bold text-[#66D9C3] shadow-md">
                        <Gift className="w-3.5 h-3.5 text-[#66D9C3]" />
                        <span>{t.kissedBadge}</span>
                      </div>
                    )}

                    <div className="absolute bottom-2 left-3 right-3">
                      <h3 className="font-display text-2xl font-extrabold tracking-wide text-[#F4EFE6] leading-none">
                        {survivor.name}
                      </h3>
                      <p className="text-xs text-[#B6B0A4] mt-0.5">
                        {survivor.role} · {isMaleHunter(hunterId) ? t.femaleSurvivor : t.maleSurvivor}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#20262D] border border-[#F4EFE6]/12 rounded-lg px-3 py-2 text-xs sm:text-sm leading-relaxed text-[#F4EFE6]">
                  “{survivor.kissed ? survivor.kissReply : survivor.greeting}”
                </div>

                {!survivor.kissed ? (
                  <div className="bg-[#20262D] border border-[#FFC461]/40 rounded-lg p-3 flex flex-col gap-2.5">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#FFC461]">
                        {t.strongerGiftTitle}
                      </div>
                      <div className="text-sm font-bold text-[#F4EFE6] mt-0.5">
                        {survivor.giftTitle}
                      </div>
                      <div className="text-xs text-[#B6B0A4] mt-0.5">
                        {nearSurvivor
                          ? `${survivor.name} hemen yanında! Hediye isteyerek paketini al.`
                          : `${survivor.name} ${floorplan.survivorPos.roomNameTr} odasında bekliyor.`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleKissButtonClick}
                      data-testid="kiss-survivor-btn"
                      className="min-h-[44px] w-full py-2.5 px-4 rounded-lg bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.99] border border-[#FFE0A3] text-[#15191E] font-display font-extrabold text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(0,0,0,0.4)] transition cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                      <span>
                        {nearSurvivor
                          ? `${survivor.name} · ${t.kissSurvivorBtn} [E]`
                          : `${survivor.name} Yanına Git & ${t.kissSurvivorBtn}`}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div
                    className="bg-[#20262D] border border-[#66D9C3]/55 rounded-lg p-3 flex flex-col gap-1"
                    data-testid="kiss-reward-confirmed"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#66D9C3]">
                      <Sparkles className="w-4 h-4" />
                      <span>{t.strongerGiftClaimed}</span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-[#F4EFE6]">
                      {survivor.rewardSummary}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-8 px-4 bg-[#20262D] border border-[#F4EFE6]/12 rounded-xl">
                <div className="w-12 h-12 rounded-xl bg-[#15191E] border border-[#F4EFE6]/16 flex items-center justify-center text-[#B6B0A4]">
                  <Home className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-bold uppercase tracking-wide text-[#F4EFE6]">
                  {t.emptyApartmentTitle}
                </h3>
                <p className="text-xs sm:text-sm text-[#B6B0A4] leading-relaxed max-w-xs">
                  {t.emptyApartmentDesc}
                </p>
              </div>
            )}

            <div className="pt-2.5 border-t border-[#F4EFE6]/12 flex flex-col gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onExitBuilding}
                data-testid="exit-building-btn"
                className="min-h-[44px] w-full py-2.5 px-4 rounded-lg bg-[#20262D] hover:bg-[#2B333D] active:scale-[0.99] border border-[#66D9C3]/65 text-[#66D9C3] font-display font-bold text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
              >
                <DoorOpen className="w-5 h-5" />
                <span>{t.exitBuildingBtn}</span>
              </button>
              <p className="text-xs text-center text-[#B6B0A4]">{t.exitBuildingHint}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function HouseVirtualJoystick({
  onMove,
  containerRef,
}: {
  onMove: (dx: number, dy: number) => void;
  containerRef: React.RefObject<HTMLCanvasElement | null>;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const modeRef = useRef<'none' | 'floating' | 'docked'>('none');
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const draggedRef = useRef<boolean>(false);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const [floating, setFloating] = useState({
    active: false,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
  });

  const reset = useCallback(() => {
    pointerIdRef.current = null;
    modeRef.current = 'none';
    draggedRef.current = false;
    setKnob({ x: 0, y: 0, active: false });
    setFloating((prev) => (prev.active ? { ...prev, active: false, knobX: 0, knobY: 0 } : prev));
    onMoveRef.current(0, 0);
  }, []);

  useEffect(() => {
    return () => {
      onMoveRef.current(0, 0);
    };
  }, []);

  // Touch-drag anywhere on the house floorplan spawns a floating joystick right under the thumb!
  useEffect(() => {
    const canvasEl = containerRef.current;
    if (!canvasEl) return;
    const MAX_RADIUS = 42;
    const ACTIVATE_DRAG = 10;

    const handleDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      if (pointerIdRef.current !== null) return;
      pointerIdRef.current = e.pointerId;
      modeRef.current = 'floating';
      draggedRef.current = false;
      originRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMove = (e: PointerEvent) => {
      if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'floating') return;
      const dx = e.clientX - originRef.current.x;
      const dy = e.clientY - originRef.current.y;
      const dist = Math.hypot(dx, dy);

      if (!draggedRef.current && dist < ACTIVATE_DRAG) return;
      draggedRef.current = true;

      const clampedDist = Math.min(MAX_RADIUS, dist);
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * clampedDist;
      const ky = Math.sin(angle) * clampedDist;
      setFloating({
        active: true,
        originX: originRef.current.x,
        originY: originRef.current.y,
        knobX: kx,
        knobY: ky,
      });
      onMoveRef.current(kx / MAX_RADIUS, ky / MAX_RADIUS);
    };

    const handleEnd = (e: PointerEvent) => {
      if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'floating') return;
      reset();
    };

    canvasEl.addEventListener('pointerdown', handleDown);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);

    return () => {
      canvasEl.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [containerRef, reset]);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxRadius = Math.max(24, rect.width * 0.34);
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 2 ? Math.sin(angle) * clampedDist : 0;
    setKnob({ x: kx, y: ky, active: true });
    onMoveRef.current(kx / maxRadius, ky / maxRadius);
  };

  return (
    <>
      {floating.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 w-[96px] h-[96px] rounded-full bg-[#121618]/50 border-2 border-[#6be8c3]/75 flex items-center justify-center shadow-[0_0_20px_rgba(107,232,195,0.28)]"
          style={{ left: `${floating.originX}px`, top: `${floating.originY}px` }}
        >
          <div className="w-10 h-10 rounded-full border border-[#6be8c3]/30" />
          <div
            className="absolute w-10 h-10 rounded-full bg-[#c98b34]/92 border-2 border-[#f7cf6a] shadow-md"
            style={{ transform: `translate(${floating.knobX}px, ${floating.knobY}px)` }}
          />
        </div>
      )}

      <div className="flex lg:hidden short:flex [@media(pointer:coarse)]:flex absolute bottom-2.5 left-2.5 sm:bottom-3.5 sm:left-3.5 z-30 pointer-events-none">
        <div
          ref={padRef}
          role="application"
          aria-label="Ev İçi Yönlendirme Joystiği"
          data-testid="house-touch-joystick"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (pointerIdRef.current !== null) return;
            pointerIdRef.current = e.pointerId;
            modeRef.current = 'docked';
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            e.stopPropagation();
            if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'docked') return;
            updateFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'docked') return;
            reset();
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'docked') return;
            reset();
          }}
          onLostPointerCapture={() => {
            if (pointerIdRef.current !== null && modeRef.current === 'docked') {
              reset();
            }
          }}
          className={`pointer-events-auto relative w-[76px] h-[76px] sm:w-[88px] sm:h-[88px] short:w-[70px] short:h-[70px] rounded-full bg-[#121618]/52 border-2 border-[#6be8c3]/50 flex items-center justify-center touch-none select-none shadow-[0_6px_18px_rgba(0,0,0,0.52)] backdrop-blur-[2px] transition-opacity ${
            floating.active ? 'opacity-20' : 'opacity-80'
          }`}
        >
          <span aria-hidden="true" className="absolute top-1.5 text-[8px] leading-none text-[#8ef0d2]/70 font-bold">
            ▲
          </span>
          <span aria-hidden="true" className="absolute bottom-1.5 text-[8px] leading-none text-[#8ef0d2]/70 font-bold">
            ▼
          </span>
          <span aria-hidden="true" className="absolute left-1.5 text-[8px] leading-none text-[#8ef0d2]/70 font-bold">
            ◀
          </span>
          <span aria-hidden="true" className="absolute right-1.5 text-[8px] leading-none text-[#8ef0d2]/70 font-bold">
            ▶
          </span>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#3d574f]/70" />
          <div
            className={`absolute w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 shadow-md transition-colors ${
              knob.active
                ? 'bg-[#c98b34]/95 border-[#f7cf6a]'
                : 'bg-[#21332d]/85 border-[#6be8c3]/75'
            }`}
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          />
        </div>
      </div>
    </>
  );
}
