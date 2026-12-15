import React, { useEffect, useState } from 'react';
import { Copy, Download, Play, Plus, Trash2, UploadCloud, Wrench, X } from 'lucide-react';
import {
  SANDBOX_COLS,
  SANDBOX_ROWS,
  createDefaultSandboxMap,
  decodeShareableSandboxString,
  encodeShareableSandboxString,
  fetchRecentWorkshopMaps,
  fetchWorkshopMapByCode,
  type SandboxMapConfig,
  type SandboxTileKind,
} from '../game/sandboxEditor';
import { GAME_MAPS, type GameMapId } from '../game/maps';

interface SandboxEditorModalProps {
  open: boolean;
  config: SandboxMapConfig;
  onSaveConfig: (cfg: SandboxMapConfig) => void;
  onPublishConfig: (cfg: SandboxMapConfig) => Promise<{ ok: boolean; code: string; error?: string }>;
  onPlaySandbox: (cfg: SandboxMapConfig) => void;
  onClose: () => void;
}

const BRUSHES: Array<{ kind: SandboxTileKind; label: string; color: string; short: string }> = [
  { kind: 'empty', label: 'Silgi', color: '#20262D', short: '·' },
  { kind: 'building', label: 'Bina', color: '#4B5563', short: 'B' },
  { kind: 'barricade', label: 'Barikat', color: '#FFC461', short: 'W' },
  { kind: 'barrel', label: 'Patlayıcı Varil', color: '#FF7465', short: 'X' },
  { kind: 'vehicle', label: 'Zırhlı Araç', color: '#7BE8FF', short: 'V' },
  { kind: 'turret_pad', label: 'Otomatik Taret', color: '#66D9C3', short: 'T' },
];

export const SandboxEditorModal: React.FC<SandboxEditorModalProps> = ({
  open,
  config,
  onSaveConfig,
  onPublishConfig,
  onPlaySandbox,
  onClose,
}) => {
  const [draft, setDraft] = useState<SandboxMapConfig>(config);
  const [brush, setBrush] = useState<SandboxTileKind>('building');
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [communityMaps, setCommunityMaps] = useState<SandboxMapConfig[]>([]);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(config);
    setStatusMsg(null);
    fetchRecentWorkshopMaps(6)
      .then((list) => setCommunityMaps(list))
      .catch(() => {});
  }, [open, config]);

  if (!open) return null;

  const paintCell = (col: number, row: number) => {
    const idx = row * SANDBOX_COLS + col;
    const nextTiles = [...draft.tiles];
    nextTiles[idx] = brush;
    const next = { ...draft, tiles: nextTiles };
    setDraft(next);
    onSaveConfig(next);
  };

  const addWave = () => {
    if (draft.waves.length >= 8) return;
    const n = draft.waves.length + 1;
    const next = {
      ...draft,
      waves: [
        ...draft.waves,
        { wave: n, zombieCount: 16 + n * 4, speedMult: Number((1 + n * 0.05).toFixed(2)), hasBoss: n % 3 === 0 },
      ],
    };
    setDraft(next);
    onSaveConfig(next);
  };

  const removeLastWave = () => {
    if (draft.waves.length <= 1) return;
    const next = { ...draft, waves: draft.waves.slice(0, -1) };
    setDraft(next);
    onSaveConfig(next);
  };

  const handleCopyShareString = () => {
    const str = encodeShareableSandboxString(draft);
    navigator.clipboard?.writeText(str).catch(() => {});
    setStatusMsg('Harita paylaşım kodu panoya kopyalandı!');
  };

  const handleImport = async () => {
    const trimmed = importText.trim();
    if (!trimmed) return;
    const direct = decodeShareableSandboxString(trimmed);
    if (direct) {
      setDraft(direct);
      onSaveConfig(direct);
      setStatusMsg(`"${direct.title}" başarıyla içe aktarıldı!`);
      setImportText('');
      return;
    }
    const fetched = await fetchWorkshopMapByCode(trimmed);
    if (fetched) {
      setDraft(fetched);
      onSaveConfig(fetched);
      setStatusMsg(`Atölye kodu ${fetched.code} yüklendi!`);
      setImportText('');
    } else {
      setStatusMsg('Geçersiz paylaşım kodu veya bulunamayan Atölye haritası.');
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    const res = await onPublishConfig(draft);
    setPublishing(false);
    if (res.ok) {
      const updated = { ...draft, code: res.code };
      setDraft(updated);
      setStatusMsg(`Atölyede yayınlandı! Harita Kodu: ${res.code}`);
    } else {
      setStatusMsg(res.error ?? 'Yayınlanamadı.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Atölye Harita ve Dalga Editörü"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#2C3540] bg-[#15191E] text-[#F4EFE6] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2A333D] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Wrench className="h-5 w-5 text-[#FFC461]" />
            <div>
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">
                Özel Harita & Dalga Editörü (Atölye)
              </h2>
              <p className="text-xs text-[#B6B0A4]">
                Bina, barikat, varil, araç ve taret yerleştir · Kodla paylaş · Anında oyna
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

        <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[1fr_290px]">
          <div className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={draft.title}
                maxLength={28}
                onChange={(e) => {
                  const next = { ...draft, title: e.target.value };
                  setDraft(next);
                  onSaveConfig(next);
                }}
                placeholder="Harita Adı"
                className="min-h-[44px] rounded-lg border border-[#323D49] bg-[#20262D] px-3 text-sm font-bold text-[#F4EFE6] focus:border-[#FFC461] focus:outline-none"
              />
              <select
                value={draft.baseMapId}
                onChange={(e) => {
                  const next = { ...draft, baseMapId: e.target.value as GameMapId };
                  setDraft(next);
                  onSaveConfig(next);
                }}
                className="min-h-[44px] rounded-lg border border-[#323D49] bg-[#20262D] px-3 text-sm font-bold text-[#F4EFE6] focus:border-[#FFC461] focus:outline-none"
              >
                {GAME_MAPS.map((m) => (
                  <option key={m.id} value={m.id}>
                    Biyom: {m.nameTr}
                  </option>
                ))}
              </select>
            </div>

            {/* Brush Palette */}
            <div className="flex flex-wrap gap-1.5">
              {BRUSHES.map((b) => (
                <button
                  key={b.kind}
                  type="button"
                  onClick={() => setBrush(b.kind)}
                  className={`flex min-h-[40px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    brush === b.kind
                      ? 'border-[#FFC461] bg-[#29313B] text-[#F4EFE6]'
                      : 'border-[#2D3742] bg-[#1B2027] text-[#B6B0A4] hover:text-[#F4EFE6]'
                  }`}
                >
                  <span
                    className="inline-block h-3 w-3 rounded-sm"
                    style={{ backgroundColor: b.color }}
                  />
                  {b.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const fresh = createDefaultSandboxMap();
                  setDraft(fresh);
                  onSaveConfig(fresh);
                }}
                className="ml-auto min-h-[40px] rounded-lg border border-[#3A434F] bg-[#20262D] px-3 text-xs font-bold text-[#B6B0A4] hover:text-[#F4EFE6]"
              >
                Şablonu Sıfırla
              </button>
            </div>

            {/* 14x10 Visual Tile Grid */}
            <div
              className="grid gap-1 rounded-lg border border-[#2C3540] bg-[#11151A] p-2"
              style={{ gridTemplateColumns: `repeat(${SANDBOX_COLS}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: SANDBOX_ROWS }).map((_, r) =>
                Array.from({ length: SANDBOX_COLS }).map((__, c) => {
                  const tile = draft.tiles[r * SANDBOX_COLS + c] ?? 'empty';
                  const spec = BRUSHES.find((b) => b.kind === tile) ?? BRUSHES[0];
                  const isCenter = c === 6 && r === 5;
                  return (
                    <button
                      key={`${c}_${r}`}
                      type="button"
                      onClick={() => paintCell(c, r)}
                      title={`(${c + 1},${r + 1}) ${spec.label}`}
                      className="flex aspect-square items-center justify-center rounded border border-[#27303A] text-[10px] font-black transition hover:border-[#FFC461]"
                      style={{
                        backgroundColor: isCenter && tile === 'empty' ? '#1E3132' : spec.color,
                        color: tile === 'empty' ? '#5A6572' : '#15191E',
                      }}
                    >
                      {isCenter && tile === 'empty' ? 'S' : spec.short}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel: Waves & Share/Import */}
          <div className="space-y-3">
            <div className="rounded-lg border border-[#2C3540] bg-[#20262D] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#FFC461]">
                  Dalgalar ({draft.waves.length}/8)
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={addWave}
                    className="flex h-8 w-8 items-center justify-center rounded border border-[#3A4654] bg-[#15191E] text-[#66D9C3]"
                    aria-label="Dalga Ekle"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={removeLastWave}
                    className="flex h-8 w-8 items-center justify-center rounded border border-[#3A4654] bg-[#15191E] text-[#FF7465]"
                    aria-label="Dalga Sil"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {draft.waves.map((w, idx) => (
                  <div
                    key={w.wave}
                    className="flex items-center justify-between rounded bg-[#15191E] px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-bold text-[#F4EFE6]">D{w.wave}</span>
                    <span className="text-[#B6B0A4]">{w.zombieCount} zombi · {w.speedMult}×</span>
                    <button
                      type="button"
                      onClick={() => {
                        const waves = draft.waves.map((item, i) =>
                          i === idx ? { ...item, hasBoss: !item.hasBoss } : item
                        );
                        const next = { ...draft, waves };
                        setDraft(next);
                        onSaveConfig(next);
                      }}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        w.hasBoss ? 'bg-[#FF7465] text-[#15191E]' : 'bg-[#28313B] text-[#B6B0A4]'
                      }`}
                    >
                      {w.hasBoss ? 'BOSS' : 'Normal'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[#2C3540] bg-[#20262D] p-3 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#66D9C3]">
                Paylaş & İçe Aktar
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareString}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#394553] bg-[#15191E] px-2 text-xs font-bold text-[#F4EFE6] hover:border-[#FFC461]"
                >
                  <Copy className="h-3.5 w-3.5 text-[#FFC461]" />
                  Kod Kopyala
                </button>
                <button
                  type="button"
                  disabled={publishing}
                  onClick={handlePublish}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#394553] bg-[#15191E] px-2 text-xs font-bold text-[#66D9C3] hover:border-[#66D9C3] disabled:opacity-50"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  {publishing ? 'Yükleniyor' : 'Yayınla'}
                </button>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="ZMW-XXXX veya ZMW1|..."
                  className="min-h-[40px] flex-1 rounded-lg border border-[#34404D] bg-[#15191E] px-2.5 text-xs text-[#F4EFE6] focus:border-[#FFC461] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleImport}
                  className="flex min-h-[40px] items-center justify-center rounded-lg bg-[#FFC461] px-3 text-xs font-extrabold text-[#15191E]"
                  aria-label="İçe Aktar"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
              {communityMaps.length > 0 && (
                <div className="pt-1">
                  <div className="mb-1 text-[11px] font-bold uppercase text-[#B6B0A4]">
                    Topluluk Haritaları
                  </div>
                  <div className="max-h-24 space-y-1 overflow-y-auto">
                    {communityMaps.map((cm) => (
                      <button
                        key={cm.code}
                        type="button"
                        onClick={() => {
                          setDraft(cm);
                          onSaveConfig(cm);
                          setStatusMsg(`"${cm.title}" yüklendi!`);
                        }}
                        className="flex w-full items-center justify-between rounded bg-[#15191E] px-2 py-1 text-left text-xs hover:bg-[#27303A]"
                      >
                        <span className="truncate font-bold text-[#F4EFE6]">{cm.title}</span>
                        <span className="font-mono text-[10px] text-[#66D9C3]">{cm.code}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {statusMsg && (
              <div className="rounded-lg border border-[#66D9C3]/40 bg-[#1B2A2B] px-3 py-2 text-xs font-semibold text-[#66D9C3]">
                {statusMsg}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#2A333D] bg-[#1A1F26] px-5 py-3">
          <span className="text-xs text-[#B6B0A4]">
            Kod: <strong className="font-mono text-[#FFC461]">{draft.code}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              onSaveConfig(draft);
              onPlaySandbox(draft);
            }}
            className="flex min-h-[44px] items-center gap-2 rounded-lg bg-[#66D9C3] px-6 py-2.5 text-sm font-extrabold uppercase tracking-wide text-[#15191E] hover:brightness-105"
          >
            <Play className="h-4 w-4" />
            Atölye Haritasını Oyna
          </button>
        </div>
      </div>
    </div>
  );
};
