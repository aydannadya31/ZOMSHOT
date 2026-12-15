import React, { useEffect, useRef, useState } from 'react';
import { Camera, Download, Pause, Play, RotateCcw, X } from 'lucide-react';
import {
  PHOTO_FILTERS,
  downloadPhotoModeCanvas,
  renderReplayFrameToCanvas,
  type PhotoFilterId,
  type ReplayFrame,
} from '../game/replayAndPhoto';

interface PhotoReplayModalProps {
  open: boolean;
  frames: ReplayFrame[];
  onClose: () => void;
}

export const PhotoReplayModal: React.FC<PhotoReplayModalProps> = ({ open, frames, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.25 | 0.5 | 1>(0.5);
  const [filterId, setFilterId] = useState<PhotoFilterId>('night_patrol');
  const [zoom, setZoom] = useState(1.15);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFrameIdx(Math.max(0, frames.length - 1));
    setPlaying(false);
    setPanX(0);
    setPanY(0);
    setZoom(1.15);
    setSavedNotice(false);
  }, [open, frames]);

  useEffect(() => {
    if (!open || !playing || frames.length <= 1) return;
    const intervalMs = Math.max(40, Math.round(100 / speed));
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1 >= frames.length ? 0 : prev + 1));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [open, playing, speed, frames.length]);

  const currentFrame = frames[Math.min(frameIdx, Math.max(0, frames.length - 1))] ?? null;

  useEffect(() => {
    if (!open || !currentFrame || !canvasRef.current) return;
    renderReplayFrameToCanvas(canvasRef.current, currentFrame, {
      panX,
      panY,
      zoom,
      filterId,
      showWatermark: true,
    });
  }, [open, currentFrame, panX, panY, zoom, filterId]);

  if (!open) return null;

  const handleSavePng = () => {
    if (!canvasRef.current || !currentFrame) return;
    const ok = downloadPhotoModeCanvas(canvasRef.current, currentFrame.score);
    if (ok) {
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Ağır Çekim Tekrar ve Fotoğraf Modu"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#2C3540] bg-[#15191E] text-[#F4EFE6] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2A333D] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Camera className="h-5 w-5 text-[#66D9C3]" />
            <div>
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">
                Ağır Çekim Tekrar & Sinematik Fotoğraf Modu
              </h2>
              <p className="text-xs text-[#B6B0A4]">
                Son 15 saniyeyi 0.25× / 0.5× ağır çekimde izle · Serbest kamera, filtre ve PNG kayıt
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#2E3843] bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6]"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4">
          {!currentFrame ? (
            <div className="rounded-lg border border-[#2C3540] bg-[#20262D] p-8 text-center text-sm text-[#B6B0A4]">
              Henüz tekrar karesi kaydedilmedi. Oyunda birkaç saniye aksiyona gir ve [P] tuşuna bas!
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-lg border border-[#313B47] bg-[#0D1014]">
                <canvas
                  ref={canvasRef}
                  width={960}
                  height={500}
                  className="block h-auto w-full"
                />
              </div>

              {/* Timeline & Slow-Mo Playback Controls */}
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#2C3540] bg-[#20262D] p-3">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#66D9C3] px-4 text-xs font-extrabold uppercase text-[#15191E]"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {playing ? 'Duraklat' : 'Oynat'}
                </button>

                <div className="flex items-center gap-1">
                  {([0.25, 0.5, 1] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeed(sp)}
                      className={`min-h-[40px] rounded-lg border px-3 text-xs font-extrabold ${
                        speed === sp
                          ? 'border-[#FFC461] bg-[#2C2820] text-[#FFC461]'
                          : 'border-[#333F4C] bg-[#15191E] text-[#B6B0A4]'
                      }`}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>

                <input
                  type="range"
                  min={0}
                  max={Math.max(0, frames.length - 1)}
                  value={frameIdx}
                  onChange={(e) => {
                    setPlaying(false);
                    setFrameIdx(Number(e.target.value));
                  }}
                  className="h-2 flex-1 accent-[#FFC461]"
                  aria-label="Zaman Çizelgesi"
                />
                <span className="font-mono text-xs font-bold text-[#FFC461]">
                  {currentFrame.t.toFixed(1)}s
                </span>
              </div>

              {/* Camera & Filters */}
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-[#2C3540] bg-[#20262D] p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold uppercase text-[#B6B0A4]">
                    <span>Serbest Kamera (Yakınlaştırma & Kaydırma)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPanX(0);
                        setPanY(0);
                        setZoom(1.15);
                      }}
                      className="flex items-center gap-1 text-[11px] text-[#FFC461]"
                    >
                      <RotateCcw className="h-3 w-3" /> Sıfırla
                    </button>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#B6B0A4]">
                    <span className="w-16">Zoom {zoom.toFixed(2)}×</span>
                    <input
                      type="range"
                      min={0.75}
                      max={2.2}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="flex-1 accent-[#66D9C3]"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 text-xs text-[#B6B0A4]">
                      <span>X</span>
                      <input
                        type="range"
                        min={-260}
                        max={260}
                        step={10}
                        value={panX}
                        onChange={(e) => setPanX(Number(e.target.value))}
                        className="flex-1 accent-[#FFC461]"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-[#B6B0A4]">
                      <span>Y</span>
                      <input
                        type="range"
                        min={-200}
                        max={200}
                        step={10}
                        value={panY}
                        onChange={(e) => setPanY(Number(e.target.value))}
                        className="flex-1 accent-[#FFC461]"
                      />
                    </label>
                  </div>
                </div>

                <div className="rounded-lg border border-[#2C3540] bg-[#20262D] p-3">
                  <div className="mb-2 text-xs font-bold uppercase text-[#B6B0A4]">
                    Sinematik Filtreler
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PHOTO_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilterId(f.id)}
                        className={`min-h-[38px] rounded-lg border px-3 text-xs font-bold ${
                          filterId === f.id
                            ? 'border-[#66D9C3] bg-[#1E3132] text-[#66D9C3]'
                            : 'border-[#333F4C] bg-[#15191E] text-[#B6B0A4]'
                        }`}
                      >
                        {f.nameTr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#2A333D] bg-[#1A1F26] px-5 py-3">
          <span className="text-xs font-semibold text-[#66D9C3]">
            {savedNotice ? 'PNG fotoğraf indirildi!' : `${frames.length} kare kayıtlı`}
          </span>
          <div className="flex gap-2">
            {currentFrame && (
              <button
                type="button"
                onClick={handleSavePng}
                className="flex min-h-[44px] items-center gap-2 rounded-lg bg-[#FFC461] px-5 text-xs font-extrabold uppercase tracking-wide text-[#15191E] hover:brightness-105"
              >
                <Download className="h-4 w-4" />
                PNG Kareyi Kaydet
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-[#34404D] bg-[#20262D] px-4 text-xs font-bold uppercase text-[#F4EFE6]"
            >
              Oyuna Dön
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
