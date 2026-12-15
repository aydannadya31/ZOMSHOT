export type PhotoFilterId = 'night_patrol' | 'noir' | 'thermal' | 'retro_vhs' | 'golden_hour';

export interface PhotoFilterSpec {
  id: PhotoFilterId;
  nameTr: string;
  nameEn: string;
  cssFilter: string;
  tintOverlay: string;
}

export const PHOTO_FILTERS: readonly PhotoFilterSpec[] = [
  {
    id: 'night_patrol',
    nameTr: 'Gece Devriyesi',
    nameEn: 'Night Patrol',
    cssFilter: 'contrast(1.08) saturate(1.1)',
    tintOverlay: 'rgba(21, 25, 30, 0.08)',
  },
  {
    id: 'noir',
    nameTr: 'Noir Siyah-Beyaz',
    nameEn: 'Noir B&W',
    cssFilter: 'grayscale(1) contrast(1.32) brightness(0.96)',
    tintOverlay: 'rgba(0, 0, 0, 0.14)',
  },
  {
    id: 'thermal',
    nameTr: 'Termal Kızıl',
    nameEn: 'Thermal Crimson',
    cssFilter: 'contrast(1.25) saturate(1.65) hue-rotate(-18deg)',
    tintOverlay: 'rgba(255, 70, 50, 0.14)',
  },
  {
    id: 'retro_vhs',
    nameTr: 'Retro VHS',
    nameEn: 'Retro VHS',
    cssFilter: 'contrast(1.15) saturate(0.85) sepia(0.24)',
    tintOverlay: 'rgba(102, 217, 195, 0.09)',
  },
  {
    id: 'golden_hour',
    nameTr: 'Altın Saat',
    nameEn: 'Golden Hour',
    cssFilter: 'contrast(1.08) saturate(1.3) sepia(0.28) brightness(1.04)',
    tintOverlay: 'rgba(255, 196, 97, 0.12)',
  },
];

export interface ReplayZombieSnapshot {
  x: number;
  y: number;
  r: number;
  isBoss: boolean;
  archetype: string;
  hpFrac: number;
}

export interface ReplayBulletSnapshot {
  x: number;
  y: number;
  color: string;
  fromPlayer: boolean;
}

export interface ReplayFrame {
  t: number; // run elapsed seconds
  playerX: number;
  playerY: number;
  aimAngle: number;
  hpFrac: number;
  score: number;
  combo: number;
  round: number;
  weaponName: string;
  zombies: ReplayZombieSnapshot[];
  bullets: ReplayBulletSnapshot[];
}

export const REPLAY_MAX_FRAMES = 150; // 15 seconds at 10 Hz
export const REPLAY_SAMPLE_INTERVAL_SEC = 0.1;

export class ReplayRingBuffer {
  private frames: ReplayFrame[] = [];
  private accum = 0;

  public reset(): void {
    this.frames = [];
    this.accum = 0;
  }

  public shouldSample(dt: number): boolean {
    this.accum += Math.max(0, dt);
    if (this.accum >= REPLAY_SAMPLE_INTERVAL_SEC) {
      this.accum -= REPLAY_SAMPLE_INTERVAL_SEC;
      return true;
    }
    return false;
  }

  public push(frame: ReplayFrame): void {
    this.frames.push(frame);
    if (this.frames.length > REPLAY_MAX_FRAMES) {
      this.frames.shift();
    }
  }

  public getFrames(): ReplayFrame[] {
    return this.frames.slice();
  }

  public size(): number {
    return this.frames.length;
  }
}

export interface ReplayRenderOptions {
  panX: number;
  panY: number;
  zoom: number;
  filterId: PhotoFilterId;
  showWatermark: boolean;
}

export function renderReplayFrameToCanvas(
  canvas: HTMLCanvasElement,
  frame: ReplayFrame,
  options: ReplayRenderOptions
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const filter = PHOTO_FILTERS.find((f) => f.id === options.filterId) ?? PHOTO_FILTERS[0];

  ctx.save();
  ctx.filter = filter.cssFilter;
  ctx.fillStyle = '#15191E';
  ctx.fillRect(0, 0, w, h);

  const camX = frame.playerX + options.panX;
  const camY = frame.playerY + options.panY;
  const zoom = Math.max(0.7, Math.min(2.4, options.zoom));

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  // Subtle asphalt tactical grid around camera
  const step = 80;
  const startX = Math.floor((camX - w / zoom) / step) * step;
  const endX = camX + w / zoom;
  const startY = Math.floor((camY - h / zoom) / step) * step;
  const endY = camY + h / zoom;
  ctx.strokeStyle = 'rgba(244, 239, 230, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = startX; gx <= endX; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, startY);
    ctx.lineTo(gx, endY);
    ctx.stroke();
  }
  for (let gy = startY; gy <= endY; gy += step) {
    ctx.beginPath();
    ctx.moveTo(startX, gy);
    ctx.lineTo(endX, gy);
    ctx.stroke();
  }

  // Zombies
  for (const z of frame.zombies) {
    ctx.fillStyle = z.isBoss
      ? '#FF7465'
      : z.archetype === 'brute'
        ? '#B85D43'
        : z.archetype === 'spitter'
          ? '#66D9C3'
          : '#8C9B84';
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = z.isBoss ? '#FFC461' : 'rgba(21,25,30,0.85)';
    ctx.lineWidth = z.isBoss ? 3 : 2;
    ctx.stroke();

    // Mini HP bar for boss / damaged zombies
    if (z.isBoss || z.hpFrac < 0.99) {
      const bw = z.r * 2.1;
      ctx.fillStyle = 'rgba(21,25,30,0.8)';
      ctx.fillRect(z.x - bw / 2, z.y - z.r - 10, bw, 4);
      ctx.fillStyle = z.isBoss ? '#FFC461' : '#FF7465';
      ctx.fillRect(z.x - bw / 2, z.y - z.r - 10, bw * Math.max(0, Math.min(1, z.hpFrac)), 4);
    }
  }

  // Bullets
  for (const b of frame.bullets) {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.fromPlayer ? 4 : 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player hunter
  ctx.save();
  ctx.translate(frame.playerX, frame.playerY);
  ctx.rotate(frame.aimAngle);
  ctx.fillStyle = '#66D9C3';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F4EFE6';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Weapon barrel
  ctx.fillStyle = '#FFC461';
  ctx.fillRect(10, -3.5, 20, 7);
  ctx.restore();

  ctx.restore(); // end camera transform

  // Filter tint overlay
  ctx.filter = 'none';
  ctx.fillStyle = filter.tintOverlay;
  ctx.fillRect(0, 0, w, h);

  // Retro VHS scanlines
  if (options.filterId === 'retro_vhs') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }
  }

  // Cinematic letterbox & watermark
  if (options.showWatermark) {
    ctx.fillStyle = 'rgba(21, 25, 30, 0.78)';
    ctx.fillRect(0, 0, w, 38);
    ctx.fillRect(0, h - 38, w, 38);
    ctx.fillStyle = '#FFC461';
    ctx.font = '800 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('ZOMSHOT // CINEMATIC REPLAY', 18, 25);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F4EFE6';
    ctx.font = '700 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `R${frame.round} · SKOR ${frame.score.toLocaleString('tr-TR')} · ${frame.weaponName} · ${frame.t.toFixed(1)}s`,
      w - 18,
      h - 14
    );
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

export function downloadPhotoModeCanvas(canvas: HTMLCanvasElement, score: number): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `zomshot-foto-${Math.round(score)}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}
