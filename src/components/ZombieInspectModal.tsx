import React, { useEffect, useRef, useState } from 'react';
import { Check, Clock, Play, ScanEye, Sparkles, Star } from 'lucide-react';
import {
  CHRONO_MAGNIFIER_IMAGE,
  CHRONO_WATCH_IMAGE,
  type ZombieInspectSpot,
  type ZombieInspectionSession,
} from '../game/arsenal';
import type { GameLanguage } from '../game/settings';
import { CoinIcon } from './Icons';

interface ZombieInspectModalProps {
  session: ZombieInspectionSession;
  coins: number;
  language: GameLanguage;
  onSearchSpot: (spotId: string) => void;
  onResumeTime: () => void;
}

interface FloatingBurst {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  kind: 'super' | 'mega';
}

/**
 * Strips near-black neutral display backgrounds client-side using border BFS
 * so the frozen zombie & steampunk magnifier render cleanly without box edges.
 */
function useChromaCutout(src: string, threshold = 48): string {
  const [cutout, setCutout] = useState(src);

  useEffect(() => {
    let cancelled = false;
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
          setCutout(src);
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

        const isDarkBg = (idx: number) => {
          const o = idx * 4;
          const r = data[o];
          const g = data[o + 1];
          const b = data[o + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          return maxC <= threshold && maxC - minC <= 22;
        };

        const push = (x: number, y: number) => {
          const idx = y * w + x;
          if (!visited[idx] && isDarkBg(idx)) {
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
          const cur = queue[qHead++];
          data[cur * 4 + 3] = 0;
          const cx = cur % w;
          const cy = (cur - cx) / w;
          if (cx > 0) push(cx - 1, cy);
          if (cx + 1 < w) push(cx + 1, cy);
          if (cy > 0) push(cx, cy - 1);
          if (cy + 1 < h) push(cx, cy + 1);
        }

        ctx.putImageData(imageData, 0, 0);
        setCutout(c.toDataURL('image/png'));
      } catch {
        setCutout(src);
      }
    };
    img.onerror = () => {
      if (!cancelled) setCutout(src);
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, threshold]);

  return cutout;
}

export function ZombieInspectModal({
  session,
  coins,
  language,
  onSearchSpot,
  onResumeTime,
}: ZombieInspectModalProps) {
  const isTr = language === 'tr';
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [lensPct, setLensPct] = useState({ x: 52, y: 38 });
  const [lensPx, setLensPx] = useState({ x: 220, y: 185 });
  const [scannedIds, setScannedIds] = useState<Record<string, boolean>>({});
  const [bursts, setBursts] = useState<FloatingBurst[]>([]);
  const burstIdRef = useRef(1);

  const zombieCutout = useChromaCutout(session.zombieImageUrl, 48);
  const magnifierCutout = useChromaCutout(CHRONO_MAGNIFIER_IMAGE, 44);

  const updateLensFromClient = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(24, Math.min(rect.width - 24, clientX - rect.left));
    const py = Math.max(24, Math.min(rect.height - 24, clientY - rect.top));
    const xPct = (px / Math.max(1, rect.width)) * 100;
    const yPct = (py / Math.max(1, rect.height)) * 100;
    setLensPx({ x: px, y: py });
    setLensPct({ x: xPct, y: yPct });

    // Mark any spot passed under the X-ray magnifier lens as scanned/discovered!
    const newlyScanned: string[] = [];
    for (const spot of session.spots) {
      const distPct = Math.hypot(spot.xPct - xPct, spot.yPct - yPct);
      if (distPct <= 17 && !scannedIds[spot.id]) {
        newlyScanned.push(spot.id);
      }
    }
    if (newlyScanned.length > 0) {
      setScannedIds((prev) => {
        const next = { ...prev };
        for (const id of newlyScanned) next[id] = true;
        return next;
      });
    }
  };

  // Sync pixel center on initial mount and window resize
  useEffect(() => {
    const syncCenter = () => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setLensPx({
        x: (lensPct.x / 100) * rect.width,
        y: (lensPct.y / 100) * rect.height,
      });
    };
    syncCenter();
    window.addEventListener('resize', syncCenter);
    return () => window.removeEventListener('resize', syncCenter);
  }, [lensPct.x, lensPct.y]);

  // Pre-scan whatever spot starts near the initial chest lens position
  useEffect(() => {
    const initial: Record<string, boolean> = {};
    for (const spot of session.spots) {
      if (Math.hypot(spot.xPct - 52, spot.yPct - 38) <= 22) {
        initial[spot.id] = true;
      }
    }
    setScannedIds(initial);
  }, [session.zombieId]);

  const handleSpotClick = (spot: ZombieInspectSpot) => {
    if (spot.found) return;
    // Move magnifier smoothly onto clicked spot as well
    const el = stageRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      setLensPct({ x: spot.xPct, y: spot.yPct });
      setLensPx({ x: (spot.xPct / 100) * rect.width, y: (spot.yPct / 100) * rect.height });
    }
    setScannedIds((prev) => ({ ...prev, [spot.id]: true }));
    onSearchSpot(spot.id);

    const id = burstIdRef.current++;
    const label =
      spot.kind === 'mega'
        ? isTr
          ? `MEGA SÜRPRİZ! Tüm Güçler +${spot.levelGain} · +${spot.coinGain} Altın`
          : `MEGA SURPRISE! All Powers +${spot.levelGain} · +${spot.coinGain} Coins`
        : isTr
          ? `SÜPER SÜRPRİZ! +${spot.levelGain} Seviye · +${spot.coinGain} Altın`
          : `SUPER SURPRISE! +${spot.levelGain} Level · +${spot.coinGain} Coins`;

    setBursts((prev) => [
      ...prev.slice(-4),
      { id, xPct: spot.xPct, yPct: spot.yPct, text: label, kind: spot.kind },
    ]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1800);
  };

  const allFound = session.superFound >= 5 && session.megaFound >= 2;
  const lensRadiusPx = 78;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#040d14]/94 overflow-y-auto pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="zombie-inspect-heading"
      data-testid="zombie-inspect-modal"
    >
      <div className="w-full max-w-5xl bg-[#0b1620] border-2 border-[#3fd9ff]/75 rounded-lg shadow-[0_24px_70px_rgba(0,0,0,0.92),0_0_40px_rgba(56,214,255,0.22)] overflow-hidden my-auto flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-4 py-3 sm:px-6 bg-gradient-to-r from-[#0e2030] via-[#10283b] to-[#0e1e2b] border-b border-[#2b6a85] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <img
              src={CHRONO_WATCH_IMAGE}
              alt="Zaman Saati"
              className="w-10 h-10 rounded-full border border-[#5be6ff]/70 bg-[#07121b] object-contain p-0.5 shrink-0"
              draggable={false}
            />
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#6cecff]">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {isTr
                    ? 'ZAMAN DONDU · BÜYÜTEÇ X-RAY ÜST ARAMA'
                    : 'TIME FROZEN · X-RAY MAGNIFIER INSPECTION'}
                </span>
              </div>
              <h2
                id="zombie-inspect-heading"
                className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#f2fbff] leading-tight"
              >
                {session.zombieName} ·{' '}
                <span className="text-[#ffd466]">
                  {isTr ? '5 Süper + 2 Mega Sürpriz' : '5 Super + 2 Mega Surprises'}
                </span>
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-[#08131d] border border-[#2f6f8a] px-3 py-1.5 rounded-md">
              <CoinIcon className="w-4 h-4 shrink-0" />
              <span
                className="font-mono-num text-base sm:text-lg font-bold text-[#ffd466]"
                data-testid="inspect-player-coins"
              >
                {coins}
              </span>
            </div>
            <button
              type="button"
              data-testid="resume-time-freeze-btn"
              onClick={onResumeTime}
              className={`min-h-[42px] px-4 py-1.5 rounded-md font-display text-base sm:text-lg font-bold tracking-wider uppercase border inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                allFound
                  ? 'bg-[#2a8a63] hover:bg-[#33a375] border-[#78ffd0] text-[#f2fff9] shadow-[0_0_18px_rgba(92,255,196,0.35)]'
                  : 'bg-[#194f6e] hover:bg-[#22668c] border-[#66dcff] text-[#eefbff]'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isTr ? 'Zamanı Devam Ettir' : 'Resume Time'}</span>
            </button>
          </div>
        </div>

        {/* Body: Left Frozen Zombie X-Ray Stage + Right Discovery Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 flex-1 overflow-y-auto">
          {/* Frozen Zombie Interactive X-Ray Stage */}
          <div className="lg:col-span-7 p-3.5 sm:p-5 flex flex-col justify-between bg-[radial-gradient(circle_at_50%_40%,#143147_0%,#091520_65%,#060d14_100%)] border-b lg:border-b-0 lg:border-r border-[#1f4d63]">
            <div className="flex items-center justify-between gap-2 mb-2 text-xs text-[#9de6ff]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ScanEye className="w-4 h-4 text-[#5eeaff]" />
                {isTr
                  ? 'Büyüteci donmuş zombinin üzerinde gezdirip kıyafetlerinin içindeki sürprizlere tıkla!'
                  : 'Move the magnifier over the frozen zombie and click surprises hidden inside its clothes!'}
              </span>
            </div>

            <div
              ref={stageRef}
              data-testid="xray-inspect-stage"
              onPointerMove={(e) => updateLensFromClient(e.clientX, e.clientY)}
              onPointerDown={(e) => updateLensFromClient(e.clientX, e.clientY)}
              className="relative w-full h-[380px] sm:h-[460px] rounded-lg border border-[#3283a6]/75 overflow-hidden select-none touch-none cursor-none bg-[radial-gradient(circle_at_50%_48%,rgba(54,194,255,0.22)_0%,rgba(10,27,42,0.92)_68%,rgba(5,12,20,0.98)_100%)] shadow-inner"
            >
              {/* Stasis frost grid lines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(114,234,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(114,234,255,0.22) 1px, transparent 1px)',
                  backgroundSize: '28px 28px',
                }}
              />

              {/* Frozen Stasis Pedestal Ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 w-[56%] h-10 rounded-full border border-[#6beaff]/50 bg-[#2cc8ff]/15 blur-[1px]"
              />

              {/* Layer 1: Normal Frozen Zombie (Outer Clothes) */}
              <img
                src={zombieCutout}
                alt={session.zombieName}
                draggable={false}
                className="pointer-events-none absolute inset-0 m-auto h-[92%] w-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)] saturate-[0.72] brightness-[0.95] contrast-[1.06]"
              />

              {/* Layer 2: X-Ray Inner View Clipped Strictly Inside the Magnifier Glass Circle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  clipPath: `circle(${lensRadiusPx}px at ${lensPx.x}px ${lensPx.y}px)`,
                  background:
                    'radial-gradient(circle at 50% 48%, rgba(20, 145, 200, 0.36), rgba(4, 24, 42, 0.86) 80%)',
                }}
              >
                {/* X-Ray translucent clothing see-through version of the zombie */}
                <img
                  src={zombieCutout}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 m-auto h-[92%] w-auto object-contain opacity-95"
                  style={{
                    filter:
                      'invert(0.86) hue-rotate(178deg) saturate(2.5) contrast(1.38) brightness(1.12)',
                  }}
                />

                {/* Inner X-Ray anatomical / pocket lining scanlines */}
                <div
                  className="absolute inset-0 opacity-35"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(0deg, rgba(120,245,255,0.3) 0px, rgba(120,245,255,0.3) 1px, transparent 1px, transparent 5px)',
                  }}
                />
                <svg
                  viewBox="0 0 200 300"
                  className="absolute inset-0 m-auto h-[84%] w-auto opacity-55"
                  fill="none"
                >
                  <ellipse cx="100" cy="46" rx="18" ry="22" stroke="#78f4ff" strokeWidth="1.4" strokeDasharray="3 2" />
                  <line x1="100" y1="68" x2="100" y2="175" stroke="#78f4ff" strokeWidth="2.2" />
                  <path d="M74 90 Q100 80 126 90 M72 106 Q100 98 128 106 M75 122 Q100 115 125 122 M79 138 Q100 132 121 138" stroke="#6beaff" strokeWidth="1.4" />
                  <rect x="78" y="156" width="44" height="22" rx="6" stroke="#78f4ff" strokeWidth="1.4" strokeDasharray="4 2" />
                  <line x1="88" y1="178" x2="82" y2="262" stroke="#78f4ff" strokeWidth="1.8" />
                  <line x1="112" y1="178" x2="118" y2="262" stroke="#78f4ff" strokeWidth="1.8" />
                </svg>
              </div>

              {/* Layer 3: 5 Super + 2 Mega Surprise Hotspots */}
              {session.spots.map((spot) => {
                const distToLensPct = Math.hypot(spot.xPct - lensPct.x, spot.yPct - lensPct.y);
                const insideLens = distToLensPct <= 18;
                const revealed = spot.found || insideLens || Boolean(scannedIds[spot.id]);
                const isMega = spot.kind === 'mega';

                return (
                  <button
                    key={spot.id}
                    type="button"
                    disabled={spot.found}
                    data-testid={`inspect-spot-${spot.id}`}
                    aria-label={`${isTr ? spot.labelTr : spot.labelEn}${spot.found ? ' (Bulundu)' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSpotClick(spot);
                    }}
                    style={{
                      left: `${spot.xPct}%`,
                      top: `${spot.yPct}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center transition-all duration-150 ${
                      spot.found
                        ? 'w-7 h-7 bg-[#154538]/90 border border-[#68f5c7] text-[#8effd8] cursor-default opacity-85 z-10'
                        : insideLens
                          ? isMega
                            ? 'w-11 h-11 bg-gradient-to-br from-[#ffcf48] via-[#ff6a95] to-[#b24dff] border-2 border-[#fff7cf] text-white shadow-[0_0_24px_rgba(255,196,72,0.95)] scale-110 cursor-pointer z-30'
                            : 'w-9 h-9 bg-[#109ec9]/95 border-2 border-[#99f7ff] text-white shadow-[0_0_18px_rgba(92,238,255,0.9)] scale-105 cursor-pointer z-30'
                          : revealed
                            ? isMega
                              ? 'w-8 h-8 bg-[#b84d27]/85 border-2 border-[#ffd466] text-[#fff2c2] shadow-[0_0_12px_rgba(255,204,77,0.65)] cursor-pointer z-20'
                              : 'w-7 h-7 bg-[#156485]/85 border border-[#74ecff] text-[#dffbff] cursor-pointer z-20'
                            : 'w-6 h-6 bg-[#59e0ff]/18 border border-[#6beaff]/45 text-transparent hover:border-[#9ef5ff] cursor-pointer z-20'
                    }`}
                  >
                    {spot.found ? (
                      <Check className="w-4 h-4" />
                    ) : revealed ? (
                      isMega ? (
                        <Star className="w-5 h-5 fill-current" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-[#72eeff]/65" />
                    )}
                  </button>
                );
              })}

              {/* Layer 4: Steampunk Chrono Magnifier Lens Ring & Graphic Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-20"
                style={{
                  left: `${lensPx.x}px`,
                  top: `${lensPx.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {/* Crisp glowing circular X-ray lens rim */}
                <div
                  className="rounded-full border-[3px] border-[#d8a24a] shadow-[0_0_22px_rgba(88,232,255,0.7),inset_0_0_18px_rgba(102,240,255,0.45)] flex items-center justify-center"
                  style={{ width: `${lensRadiusPx * 2}px`, height: `${lensRadiusPx * 2}px` }}
                >
                  <div className="w-full h-full rounded-full border border-[#8cf6ff]/70 relative">
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border border-[#8cf6ff]/80" />
                    <div className="absolute left-1/2 top-2 bottom-2 w-px bg-[#7cf0ff]/25" />
                    <div className="absolute top-1/2 left-2 right-2 h-px bg-[#7cf0ff]/25" />
                  </div>
                </div>
                {/* Steampunk Chrono Magnifier badge/handle anchored beside the rim */}
                <img
                  src={magnifierCutout}
                  alt=""
                  draggable={false}
                  className="absolute -bottom-16 -right-14 w-28 h-28 object-contain opacity-95 drop-shadow-[0_8px_16px_rgba(0,0,0,0.85)] pointer-events-none"
                />
              </div>

              {/* Floating Discovery Bursts */}
              {bursts.map((b) => (
                <div
                  key={b.id}
                  style={{ left: `${b.xPct}%`, top: `${Math.max(12, b.yPct - 8)}%` }}
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-40 px-3 py-1.5 rounded-md font-display text-xs sm:text-sm font-bold tracking-wide whitespace-nowrap shadow-xl border ${
                    b.kind === 'mega'
                      ? 'bg-gradient-to-r from-[#b8326a] via-[#d97706] to-[#b8326a] border-[#ffe380] text-[#fffbe6]'
                      : 'bg-[#0e445e]/95 border-[#7af4ff] text-[#e6fcff]'
                  }`}
                >
                  {b.text}
                </div>
              ))}
            </div>

            {session.lastDiscoveryText && (
              <div
                data-testid="inspect-last-discovery"
                className={`mt-2.5 px-3 py-2 rounded-md border text-xs sm:text-sm font-bold flex items-center justify-between gap-2 ${
                  session.lastDiscoveryKind === 'mega'
                    ? 'bg-gradient-to-r from-[#3a1628] via-[#4a2e10] to-[#3a1628] border-[#ffd466] text-[#fff2c2]'
                    : 'bg-[#0f2c3d] border-[#5ee4ff] text-[#dffbff]'
                }`}
              >
                <span>{session.lastDiscoveryText}</span>
              </div>
            )}
          </div>

          {/* Right Panel: Live Counters, Mega Bonus Summary & 7-Spot Checklist */}
          <div className="lg:col-span-5 p-3.5 sm:p-5 bg-[#0d1924] flex flex-col justify-between gap-3.5">
            <div className="space-y-3">
              {/* Counters Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-md p-2.5 bg-[#0a2130] border border-[#2f7d9e]">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#7de8ff]">
                    {isTr ? 'Süper Sürpriz' : 'Super Surprises'}
                  </div>
                  <div
                    className="mt-0.5 font-mono-num text-2xl font-bold text-[#e6fcff]"
                    data-testid="inspect-super-count"
                  >
                    {session.superFound}/5
                  </div>
                </div>
                <div className="rounded-md p-2.5 bg-[#291828] border border-[#d9933b]">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#ffd466]">
                    {isTr ? 'Mega Sürpriz' : 'Mega Surprises'}
                  </div>
                  <div
                    className="mt-0.5 font-mono-num text-2xl font-bold text-[#ffe599]"
                    data-testid="inspect-mega-count"
                  >
                    {session.megaFound}/2
                  </div>
                </div>
              </div>

              {/* Cumulative Rewards Box */}
              <div className="rounded-md p-3 bg-[#102230] border border-[#285a73] flex items-center justify-between gap-2 text-xs sm:text-sm">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#8fc4db] font-bold">
                    {isTr ? 'Kazanılan Güç Artışı' : 'Power Boost Earned'}
                  </div>
                  <div
                    className="font-display text-lg font-bold text-[#78ffd0]"
                    data-testid="inspect-power-steps"
                  >
                    {isTr
                      ? `Tüm Güçler +${session.totalPowerStepsEarned} Basamak`
                      : `All Powers +${session.totalPowerStepsEarned} Steps`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-wider text-[#d9bc7a] font-bold">
                    {isTr ? 'Mağaza Altını' : 'Shop Coins'}
                  </div>
                  <div
                    className="font-mono-num text-lg font-bold text-[#ffd466] inline-flex items-center gap-1"
                    data-testid="inspect-coins-earned"
                  >
                    <CoinIcon className="w-4 h-4" />+{session.totalCoinsEarned}
                  </div>
                </div>
              </div>

              {/* 7 Body Points List */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-[#8fc4db] mb-1.5">
                  {isTr
                    ? 'Vücut Noktaları (5 Süper · 2 Mega)'
                    : 'Body Scan Points (5 Super · 2 Mega)'}
                </div>
                <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                  {session.spots.map((spot) => {
                    const isMega = spot.kind === 'mega';
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        disabled={spot.found}
                        data-testid={`inspect-list-${spot.id}`}
                        onClick={() => handleSpotClick(spot)}
                        className={`w-full text-left px-3 py-2 rounded-md border flex items-center justify-between gap-2 transition-colors ${
                          spot.found
                            ? 'bg-[#102924] border-[#389977] text-[#b8f7df] cursor-default'
                            : isMega
                              ? 'bg-[#261724] hover:bg-[#331d30] border-[#cf8938] text-[#fff0cc] cursor-pointer'
                              : 'bg-[#10202d] hover:bg-[#162d40] border-[#2d5f78] text-[#d6f3ff] cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {spot.found ? (
                            <Check className="w-4 h-4 text-[#6ef2c4] shrink-0" />
                          ) : isMega ? (
                            <Star className="w-4 h-4 text-[#ffd466] fill-current shrink-0" />
                          ) : (
                            <Sparkles className="w-4 h-4 text-[#68e8ff] shrink-0" />
                          )}
                          <span className="text-xs sm:text-sm font-semibold truncate">
                            {isTr ? spot.labelTr : spot.labelEn}
                          </span>
                        </div>

                        <span className="font-mono-num text-[11px] font-bold shrink-0">
                          {spot.found
                            ? isTr
                              ? 'Alındı'
                              : 'Claimed'
                            : isMega
                              ? `+${spot.levelGain} Tüm / +${spot.coinGain}`
                              : `+${spot.levelGain} / +${spot.coinGain}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#8eb3c7] leading-snug border-t border-[#1e3f52] pt-2.5">
              {isTr
                ? 'İki Mega Sürprizi bulduğunda tüm güçlerin toplam +5 basamak yükselir ve mağazada harcamak için +3000 Altın kazanırsın!'
                : 'Finding both Mega Surprises raises ALL 4 powers by +5 steps and awards +3000 Coins for shopping!'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
