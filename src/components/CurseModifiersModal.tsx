import React from 'react';
import { Flame, RotateCcw, X } from 'lucide-react';
import {
  CURSE_MODIFIERS,
  computeCurseEffects,
  type CurseModifierId,
} from '../game/curseModifiers';

interface CurseModifiersModalProps {
  open: boolean;
  activeCurses: CurseModifierId[];
  onToggleCurse: (id: CurseModifierId) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const CurseModifiersModal: React.FC<CurseModifiersModalProps> = ({
  open,
  activeCurses,
  onToggleCurse,
  onClearAll,
  onClose,
}) => {
  if (!open) return null;
  const summary = computeCurseEffects(activeCurses);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Lanet ve Risk-Ödül Modifikatörleri"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#2C3540] bg-[#15191E] text-[#F4EFE6] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2A333D] px-5 py-4">
          <div className="flex items-center gap-3">
            <Flame className="h-5 w-5 text-[#FF7465]" />
            <div>
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">
                Lanetler & Risk-Ödül Modifikatörleri
              </h2>
              <p className="text-xs text-[#B6B0A4]">
                Tur öncesi lanetleri istifle — zorluk arttıkça Skor, TL ve Patron Çekirdeği çarpanı katlanır.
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

        <div className="grid grid-cols-3 gap-2 border-b border-[#262F38] bg-[#1B2027] px-5 py-3 text-center">
          <div>
            <div className="text-[11px] font-bold uppercase text-[#B6B0A4]">Skor Çarpanı</div>
            <div className="font-mono text-xl font-black text-[#FFC461]">{summary.scoreMult.toFixed(2)}×</div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-[#B6B0A4]">TL Ödül Çarpanı</div>
            <div className="font-mono text-xl font-black text-[#66D9C3]">{summary.tlMult.toFixed(2)}×</div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-[#B6B0A4]">Ekstra Patron Çekirdeği</div>
            <div className="font-mono text-xl font-black text-[#FF7465]">+{summary.bonusBossCores}</div>
          </div>
        </div>

        <div className="grid flex-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {CURSE_MODIFIERS.map((curse) => {
            const active = activeCurses.includes(curse.id);
            return (
              <button
                key={curse.id}
                type="button"
                onClick={() => onToggleCurse(curse.id)}
                className={`flex min-h-[108px] flex-col justify-between rounded-lg border p-3.5 text-left transition ${
                  active
                    ? 'border-[#FF7465] bg-[#2A1D20]'
                    : 'border-[#2D3641] bg-[#20262D] hover:border-[#4B5868]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold uppercase tracking-wide text-[#F4EFE6]">
                      {curse.nameTr}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        active ? 'bg-[#FF7465] text-[#15191E]' : 'bg-[#15191E] text-[#B6B0A4]'
                      }`}
                    >
                      {active ? 'AKTİF' : 'KAPALI'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#B6B0A4]">{curse.effectTr}</p>
                </div>
                <div className="mt-2.5 flex items-center gap-3 text-[11px] font-bold">
                  <span className="text-[#FFC461]">+%{curse.scoreBonusPct} Skor</span>
                  <span className="text-[#66D9C3]">+%{curse.tlBonusPct} TL</span>
                  {curse.bonusBossCore > 0 && (
                    <span className="text-[#FF7465]">+{curse.bonusBossCore} Çekirdek</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#2A333D] bg-[#1A1F26] px-5 py-3">
          <button
            type="button"
            onClick={onClearAll}
            disabled={activeCurses.length === 0}
            className="flex min-h-[44px] items-center gap-2 rounded-lg border border-[#34404D] bg-[#20262D] px-4 text-xs font-bold uppercase text-[#B6B0A4] hover:text-[#F4EFE6] disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" />
            Tümünü Temizle
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg bg-[#FFC461] px-6 text-sm font-extrabold uppercase tracking-wide text-[#15191E] hover:brightness-105"
          >
            Onayla ({activeCurses.length} Lanet)
          </button>
        </div>
      </div>
    </div>
  );
};
