import React, { useEffect, useRef } from 'react';
import { computeHordeDangerVisuals, type HordePhase } from '../game/hordeEvent';

interface HordeDangerOverlayProps {
  enabled: boolean;
  intensity: number;
  phase: HordePhase;
}

interface BloodStreamDef {
  edge: 0 | 1 | 2 | 3; // 0: top, 1: right, 2: bottom, 3: left
  pos: number;
  phase: number;
  speedMult: number;
  widthScale: number;
  reachScale: number;
  wobbleAmp: number;
  wobbleFreq: number;
}

interface CornerClusterDef {
  nx: number;
  ny: number;
  r: number;
  threshold: number;
  seed: number;
}

const BLOOD_STREAMS: BloodStreamDef[] = [
  // Top edge inward streams
  { edge: 0, pos: 0.08, phase: 0.04, speedMult: 0.96, widthScale: 1.25, reachScale: 1.15, wobbleAmp: 12, wobbleFreq: 2.1 },
  { edge: 0, pos: 0.22, phase: 0.37, speedMult: 1.12, widthScale: 0.92, reachScale: 0.95, wobbleAmp: 10, wobbleFreq: 2.7 },
  { edge: 0, pos: 0.39, phase: 0.69, speedMult: 0.88, widthScale: 1.08, reachScale: 1.04, wobbleAmp: 13, wobbleFreq: 1.9 },
  { edge: 0, pos: 0.61, phase: 0.21, speedMult: 1.05, widthScale: 1.02, reachScale: 0.98, wobbleAmp: 11, wobbleFreq: 2.4 },
  { edge: 0, pos: 0.78, phase: 0.54, speedMult: 1.16, widthScale: 0.96, reachScale: 1.06, wobbleAmp: 10, wobbleFreq: 2.8 },
  { edge: 0, pos: 0.92, phase: 0.82, speedMult: 0.94, widthScale: 1.28, reachScale: 1.18, wobbleAmp: 14, wobbleFreq: 2.0 },
  // Right edge inward streams
  { edge: 1, pos: 0.16, phase: 0.14, speedMult: 1.06, widthScale: 1.14, reachScale: 1.08, wobbleAmp: 11, wobbleFreq: 2.3 },
  { edge: 1, pos: 0.38, phase: 0.48, speedMult: 0.92, widthScale: 0.94, reachScale: 0.96, wobbleAmp: 12, wobbleFreq: 2.0 },
  { edge: 1, pos: 0.62, phase: 0.76, speedMult: 1.15, widthScale: 1.05, reachScale: 1.02, wobbleAmp: 10, wobbleFreq: 2.6 },
  { edge: 1, pos: 0.85, phase: 0.31, speedMult: 0.98, widthScale: 1.22, reachScale: 1.14, wobbleAmp: 13, wobbleFreq: 2.2 },
  // Bottom edge inward streams
  { edge: 2, pos: 0.09, phase: 0.62, speedMult: 1.02, widthScale: 1.26, reachScale: 1.16, wobbleAmp: 13, wobbleFreq: 2.1 },
  { edge: 2, pos: 0.27, phase: 0.19, speedMult: 1.14, widthScale: 0.95, reachScale: 1.0, wobbleAmp: 10, wobbleFreq: 2.5 },
  { edge: 2, pos: 0.49, phase: 0.84, speedMult: 0.9, widthScale: 1.1, reachScale: 0.94, wobbleAmp: 11, wobbleFreq: 1.8 },
  { edge: 2, pos: 0.72, phase: 0.43, speedMult: 1.09, widthScale: 1.0, reachScale: 1.05, wobbleAmp: 12, wobbleFreq: 2.4 },
  { edge: 2, pos: 0.91, phase: 0.07, speedMult: 0.97, widthScale: 1.28, reachScale: 1.18, wobbleAmp: 14, wobbleFreq: 2.2 },
  // Left edge inward streams
  { edge: 3, pos: 0.17, phase: 0.52, speedMult: 1.04, widthScale: 1.16, reachScale: 1.08, wobbleAmp: 11, wobbleFreq: 2.3 },
  { edge: 3, pos: 0.41, phase: 0.89, speedMult: 0.94, widthScale: 0.96, reachScale: 0.98, wobbleAmp: 12, wobbleFreq: 2.0 },
  { edge: 3, pos: 0.66, phase: 0.26, speedMult: 1.13, widthScale: 1.08, reachScale: 1.04, wobbleAmp: 10, wobbleFreq: 2.7 },
  { edge: 3, pos: 0.86, phase: 0.68, speedMult: 0.98, widthScale: 1.24, reachScale: 1.14, wobbleAmp: 13, wobbleFreq: 2.1 },
  // Extra dense diagonal corner streams activated near peak swarm
  { edge: 0, pos: 0.15, phase: 0.93, speedMult: 1.18, widthScale: 0.88, reachScale: 1.06, wobbleAmp: 9, wobbleFreq: 2.9 },
  { edge: 0, pos: 0.85, phase: 0.41, speedMult: 1.16, widthScale: 0.88, reachScale: 1.06, wobbleAmp: 9, wobbleFreq: 2.9 },
  { edge: 2, pos: 0.18, phase: 0.28, speedMult: 1.15, widthScale: 0.9, reachScale: 1.08, wobbleAmp: 9, wobbleFreq: 2.8 },
  { edge: 2, pos: 0.82, phase: 0.74, speedMult: 1.17, widthScale: 0.9, reachScale: 1.08, wobbleAmp: 9, wobbleFreq: 2.8 },
  { edge: 1, pos: 0.5, phase: 0.09, speedMult: 1.2, widthScale: 0.92, reachScale: 1.02, wobbleAmp: 10, wobbleFreq: 3.0 },
];

const CORNER_CLUSTERS: CornerClusterDef[] = [
  { nx: 0.03, ny: 0.05, r: 44, threshold: 0.08, seed: 1.1 },
  { nx: 0.97, ny: 0.05, r: 46, threshold: 0.1, seed: 2.4 },
  { nx: 0.03, ny: 0.95, r: 48, threshold: 0.2, seed: 3.7 },
  { nx: 0.97, ny: 0.95, r: 46, threshold: 0.22, seed: 4.9 },
  { nx: 0.015, ny: 0.48, r: 34, threshold: 0.42, seed: 5.3 },
  { nx: 0.985, ny: 0.52, r: 34, threshold: 0.45, seed: 6.2 },
  { nx: 0.5, ny: 0.018, r: 32, threshold: 0.58, seed: 7.5 },
  { nx: 0.5, ny: 0.982, r: 32, threshold: 0.6, seed: 8.4 },
];

interface CachedGradients {
  width: number;
  height: number;
  vignette: CanvasGradient;
  topMist: CanvasGradient;
  bottomMist: CanvasGradient;
  leftMist: CanvasGradient;
  rightMist: CanvasGradient;
  mistDepth: number;
  sideDepth: number;
}

/**
 * GPU-friendly requestAnimationFrame canvas renderer for Zombie Horde horror danger effects:
 * - Single DPR-capped (<= 1.5) canvas layer replacing heavy DOM box-shadow + full-screen SVG repaints
 * - Pre-baked resize-only gradients (zero per-frame gradient allocations)
 * - Auto-pauses RAF loop when inactive, hidden, disabled, or prefers-reduced-motion is enabled
 */
export function HordeDangerOverlay({ enabled, intensity, phase }: HordeDangerOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetIntensityRef = useRef<number>(intensity);
  const smoothedIntensityRef = useRef<number>(intensity);
  const gradientsRef = useRef<CachedGradients | null>(null);

  targetIntensityRef.current = enabled ? Math.max(0, Math.min(1, intensity)) : 0;

  const isActive = enabled && intensity > 0.02;
  const visuals = computeHordeDangerVisuals(isActive ? intensity : 0, 0);

  useEffect(() => {
    if (!isActive) {
      smoothedIntensityRef.current = 0;
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    // Avoid desynchronized: true on Android WebView (known to cause front-buffer surface stalls/freezes)
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobilePerf =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 900 ||
        /Android|iPhone|iPad|Mobile|wv\b/i.test(navigator.userAgent));
    const maxDpr = isMobilePerf ? 1.0 : 1.5;

    let cssW = Math.max(1, window.innerWidth);
    let cssH = Math.max(1, window.innerHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    const rebuildSizeAndGradients = () => {
      cssW = Math.max(1, window.innerWidth);
      cssH = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const minDim = Math.min(cssW, cssH);
      const halfW = cssW * 0.5;
      const halfH = cssH * 0.5;
      const vignette = ctx.createRadialGradient(
        halfW,
        halfH,
        Math.max(40, minDim * 0.34),
        halfW,
        halfH,
        Math.max(cssW, cssH) * 0.74
      );
      vignette.addColorStop(0, 'rgba(64, 4, 8, 0)');
      vignette.addColorStop(0.55, 'rgba(94, 5, 11, 0.38)');
      vignette.addColorStop(0.84, 'rgba(132, 8, 15, 0.76)');
      vignette.addColorStop(1, 'rgba(46, 2, 6, 0.96)');

      const mistDepth = Math.round(minDim * 0.34);
      const sideDepth = Math.round(minDim * 0.3);

      const topMist = ctx.createLinearGradient(0, 0, 0, mistDepth);
      topMist.addColorStop(0, 'rgba(156, 10, 20, 0.78)');
      topMist.addColorStop(0.52, 'rgba(104, 6, 14, 0.32)');
      topMist.addColorStop(1, 'rgba(84, 4, 10, 0)');

      const bottomMist = ctx.createLinearGradient(0, cssH, 0, cssH - mistDepth);
      bottomMist.addColorStop(0, 'rgba(148, 8, 18, 0.8)');
      bottomMist.addColorStop(0.52, 'rgba(98, 5, 12, 0.34)');
      bottomMist.addColorStop(1, 'rgba(84, 4, 10, 0)');

      const leftMist = ctx.createLinearGradient(0, 0, sideDepth, 0);
      leftMist.addColorStop(0, 'rgba(142, 8, 18, 0.72)');
      leftMist.addColorStop(0.54, 'rgba(94, 5, 12, 0.26)');
      leftMist.addColorStop(1, 'rgba(72, 4, 10, 0)');

      const rightMist = ctx.createLinearGradient(cssW, 0, cssW - sideDepth, 0);
      rightMist.addColorStop(0, 'rgba(142, 8, 18, 0.72)');
      rightMist.addColorStop(0.54, 'rgba(94, 5, 12, 0.26)');
      rightMist.addColorStop(1, 'rgba(72, 4, 10, 0)');

      gradientsRef.current = {
        width: cssW,
        height: cssH,
        vignette,
        topMist,
        bottomMist,
        leftMist,
        rightMist,
        mistDepth,
        sideDepth,
      };
    };

    rebuildSizeAndGradients();

    let animTime = 0;
    let lastTs = 0;
    let rafId = 0;
    let isDisposed = false;

    const drawFrame = (nowSec: number, curIntensity: number) => {
      const cache = gradientsRef.current;
      if (!cache) return;

      const w = cache.width;
      const h = cache.height;
      const minDim = Math.min(w, h);
      const halfW = w * 0.5;
      const halfH = h * 0.5;

      ctx.clearRect(0, 0, w, h);

      const frameVisuals = computeHordeDangerVisuals(curIntensity, nowSec);
      const clamped = frameVisuals.densityPct / 100;
      if (clamped <= 0.01) return;

      const beat = prefersReducedMotion ? 0.25 : frameVisuals.heartbeatPulse;
      const pulseBoost = 0.8 + beat * 0.36;

      // 1. Cached radial dark-crimson heartbeat vignette (zero per-frame gradient allocations)
      ctx.save();
      ctx.globalAlpha = Math.min(0.95, frameVisuals.vignetteAlpha * pulseBoost);
      ctx.fillStyle = cache.vignette;
      ctx.fillRect(0, 0, w, h);

      // 2. Peak Swarm (>=80% Density): Cached creeping crimson mist banks with smooth sway
      if (frameVisuals.isPeakDanger && frameVisuals.mistAlpha > 0.01) {
        const mistA = Math.min(0.92, frameVisuals.mistAlpha * (0.76 + beat * 0.34));
        const swayY = prefersReducedMotion ? 0 : Math.sin(nowSec * 1.15) * 10;
        const swayX = prefersReducedMotion ? 0 : Math.cos(nowSec * 0.95) * 10;

        ctx.globalAlpha = mistA;
        ctx.fillStyle = cache.topMist;
        ctx.fillRect(0, 0, w, cache.mistDepth + swayY);

        ctx.fillStyle = cache.bottomMist;
        ctx.fillRect(0, h - cache.mistDepth - swayY, w, cache.mistDepth + swayY);

        ctx.fillStyle = cache.leftMist;
        ctx.fillRect(0, 0, cache.sideDepth + swayX, h);

        ctx.fillStyle = cache.rightMist;
        ctx.fillRect(w - cache.sideDepth - swayX, 0, cache.sideDepth + swayX, h);

        // Cardiac-throb crimson perimeter rim
        ctx.globalAlpha = Math.min(0.65, (0.2 + frameVisuals.mistAlpha * 0.44) * (0.65 + beat * 0.55));
        ctx.strokeStyle = '#b80c16';
        ctx.lineWidth = 8 + beat * 11;
        ctx.strokeRect(0, 0, w, h);
      }

      // 3. Thick horror blood trails flowing inward from all 4 edges toward center
      const rawStreamCount = Math.min(BLOOD_STREAMS.length, frameVisuals.activeStreamCount);
      const streamCount = isMobilePerf ? Math.max(4, Math.ceil(rawStreamCount * 0.5)) : rawStreamCount;
      const maxReachPx = minDim * frameVisuals.inwardReachRatio;
      const motionClock = prefersReducedMotion ? 0.55 : nowSec;

      ctx.lineCap = 'round';
      for (let i = 0; i < streamCount; i++) {
        const ch = BLOOD_STREAMS[i];
        let sx = 0;
        let sy = 0;
        if (ch.edge === 0) {
          sx = ch.pos * w;
          sy = -6;
        } else if (ch.edge === 1) {
          sx = w + 6;
          sy = ch.pos * h;
        } else if (ch.edge === 2) {
          sx = ch.pos * w;
          sy = h + 6;
        } else {
          sx = -6;
          sy = ch.pos * h;
        }

        const dx = halfW - sx;
        const dy = halfH - sy;
        const distToCenter = Math.hypot(dx, dy) || 1;
        const ux = dx / distToCenter;
        const uy = dy / distToCenter;
        const px = -uy;
        const py = ux;

        const rawCycle = prefersReducedMotion
          ? 0.65
          : (motionClock * frameVisuals.streamSpeed * ch.speedMult * 0.42 + ch.phase) % 1;
        const flowExtend = rawCycle < 0.78 ? rawCycle / 0.78 : 1;
        const easedExtend = 1 - (1 - flowExtend) * (1 - flowExtend);
        const cycleFade =
          rawCycle < 0.12 ? rawCycle / 0.12 : rawCycle > 0.82 ? (1 - rawCycle) / 0.18 : 1;

        const reachPx = Math.min(
          distToCenter * 0.44,
          maxReachPx * ch.reachScale * (0.28 + easedExtend * 0.72)
        );
        const baseHalfW = frameVisuals.trailThickness * ch.widthScale * (0.72 + clamped * 0.32);
        const alpha = Math.min(0.92, (0.38 + clamped * 0.5) * cycleFade * (0.86 + beat * 0.18));
        if (alpha <= 0.02 || reachPx <= 6) continue;

        const wob1 = Math.sin(motionClock * ch.wobbleFreq + ch.phase * 10) * ch.wobbleAmp;
        const wob2 = Math.cos(motionClock * (ch.wobbleFreq * 0.85) + ch.phase * 14) * ch.wobbleAmp * 0.85;

        const midX = sx + ux * (reachPx * 0.48) + px * wob1;
        const midY = sy + uy * (reachPx * 0.48) + py * wob1;
        const tipX = sx + ux * reachPx + px * wob2;
        const tipY = sy + uy * reachPx + py * wob2;
        const tipR = Math.max(2.6, baseHalfW * 0.48);

        // Coagulated dark outer blood stream
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#52040a';
        ctx.beginPath();
        ctx.moveTo(sx + px * baseHalfW, sy + py * baseHalfW);
        ctx.quadraticCurveTo(
          midX + px * (baseHalfW * 0.56),
          midY + py * (baseHalfW * 0.56),
          tipX + px * (tipR * 0.65),
          tipY + py * (tipR * 0.65)
        );
        ctx.arc(tipX, tipY, tipR, 0, Math.PI * 2);
        ctx.quadraticCurveTo(
          midX - px * (baseHalfW * 0.56),
          midY - py * (baseHalfW * 0.56),
          sx - px * baseHalfW,
          sy - py * baseHalfW
        );
        ctx.closePath();
        ctx.fill();

        // Glossy crimson arterial core
        ctx.globalAlpha = alpha * 0.88;
        ctx.strokeStyle = '#ae0e16';
        ctx.lineWidth = Math.max(2, baseHalfW * 0.52);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();

        // Droplet head + leading bead
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = '#cc141c';
        ctx.beginPath();
        ctx.arc(tipX, tipY, tipR * 0.78, 0, Math.PI * 2);
        ctx.fill();

        if (reachPx > 28) {
          const beadX = sx + ux * (reachPx * 1.1) + px * (wob2 * 1.15);
          const beadY = sy + uy * (reachPx * 1.1) + py * (wob2 * 1.15);
          ctx.globalAlpha = alpha * 0.74;
          ctx.fillStyle = '#9c0c14';
          ctx.beginPath();
          ctx.arc(beadX, beadY, Math.max(1.8, tipR * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Organic horror splatter clusters anchoring corners and perimeter
      for (let i = 0; i < CORNER_CLUSTERS.length; i++) {
        const c = CORNER_CLUSTERS[i];
        if (clamped < c.threshold) continue;
        const reveal = Math.min(1, (clamped - c.threshold) / 0.26);
        const cx = c.nx * w;
        const cy = c.ny * h;
        const scale = 0.82 + reveal * 0.48;
        const alpha = Math.min(0.92, (0.34 + reveal * 0.48) * (0.86 + beat * 0.2));

        const lobeCount = isMobilePerf ? 3 : 5;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#58050b';
        for (let lobe = 0; lobe < lobeCount; lobe++) {
          const ang = c.seed + lobe * 1.26;
          const dist = c.r * 0.34 * scale;
          const rx = c.r * (0.42 + (lobe % 2) * 0.18) * scale;
          const ry = c.r * (0.3 + ((lobe + 1) % 2) * 0.16) * scale;
          ctx.beginPath();
          ctx.ellipse(
            cx + Math.cos(ang) * dist,
            cy + Math.sin(ang) * dist,
            rx,
            ry,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }

        const dropCount = isMobilePerf ? 2 : 4;
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = '#b00e16';
        for (let d = 0; d < dropCount; d++) {
          const dang = c.seed * 1.7 + d * 1.55;
          const ddist = c.r * (0.78 + d * 0.28) * scale;
          const dr = (2.6 + (d % 3) * 1.8) * scale;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(dang) * ddist, cy + Math.sin(dang) * ddist, dr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    let lastDrawTs = 0;
    const minFrameMs = isMobilePerf ? 42 : 0;

    const tick = (ts: number) => {
      if (isDisposed) return;
      if (document.hidden) {
        lastTs = 0;
        rafId = 0;
        return;
      }

      if (minFrameMs > 0 && lastDrawTs > 0 && ts - lastDrawTs < minFrameMs) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastDrawTs = ts;

      const dt = lastTs === 0 ? 1 / 60 : Math.min(0.08, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      animTime += dt;

      const target = targetIntensityRef.current;
      const cur = smoothedIntensityRef.current;
      const next = cur + (target - cur) * (1 - Math.exp(-8 * dt));
      smoothedIntensityRef.current = next;

      drawFrame(animTime, next);

      if (!prefersReducedMotion && (next > 0.015 || target > 0.015)) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || document.hidden) return;
      if (prefersReducedMotion) {
        drawFrame(0, targetIntensityRef.current);
        return;
      }
      if (rafId === 0) {
        lastTs = 0;
        lastDrawTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onResize = () => {
      rebuildSizeAndGradients();
      if (prefersReducedMotion) {
        drawFrame(0, targetIntensityRef.current);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    startLoop();

    return () => {
      isDisposed = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      // Release GPU framebuffer immediately when overlay unmounts
      canvas.width = 0;
      canvas.height = 0;
      gradientsRef.current = null;
    };
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div
      data-testid="hud-horde-danger-filter"
      data-intensity={intensity.toFixed(2)}
      data-density-pct={visuals.densityPct}
      data-peak-mist={visuals.isPeakDanger ? 'true' : 'false'}
      data-blood-filter-enabled="true"
      data-phase={phase}
      data-raf-optimized="true"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        data-testid="hud-horde-danger-canvas"
        className="block w-full h-full"
      />
      {visuals.isPeakDanger && (
        <span data-testid="hud-horde-peak-mist" className="sr-only" />
      )}
    </div>
  );
}
