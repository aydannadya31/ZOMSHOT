import React from 'react';
import { Sparkles } from 'lucide-react';
import type {
  RoguelikePerkId,
  RoguelikePerkSpec,
  RoguelikePerkStacks,
} from '../game/roguelikePerks';

import type { GameLanguage } from '../game/settings';

interface RoguelikePerkModalProps {
  choices: RoguelikePerkSpec[];
  currentStacks: RoguelikePerkStacks;
  round: number;
  language?: GameLanguage;
  onSelect: (perkId: RoguelikePerkId) => void;
}

const RARITY_LABEL = {
  common: { tr: 'STANDART', en: 'COMMON', color: '#B6B0A4' },
  rare: { tr: 'NADİR', en: 'RARE', color: '#66D9C3' },
  epic: { tr: 'EPİK', en: 'EPIC', color: '#FFC461' },
} as const;

export const RoguelikePerkModal: React.FC<RoguelikePerkModalProps> = ({
  choices,
  currentStacks,
  round,
  language = 'tr',
  onSelect,
}) => {
  const isEn = language === 'en';
  if (!choices.length) return null;

  return (
    <div
      data-testid="roguelike-perk-modal"
      className="fixed inset-0 z-[72] flex items-center justify-center bg-[#0D1014]/84 p-3 sm:p-5"
    >
      <div className="w-full max-w-[780px] rounded-[16px] border border-[#303945] bg-[#15191E] p-4 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.68)]">
        <div className="flex items-center justify-between gap-3 border-b border-[#2A323D] pb-3.5">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFC461]">
              <Sparkles className="h-3.5 w-3.5" />
              {isEn ? `ROUND ${round} · FIELD PERK DRAFT` : `TUR ${round} · SAHA YETENEK KARTI`}
            </div>
            <h2
              className="mt-1 text-2xl sm:text-3xl font-extrabold uppercase tracking-[0.04em] text-[#F4EFE6]"
              style={{ fontFamily: '"Barlow Condensed", sans-serif' }}
            >
              {isEn ? 'Choose 1 Tactical Perk' : '1 Taktik Yetenek Kartı Seç'}
            </h2>
          </div>
          <span className="rounded-[8px] border border-[#2F3844] bg-[#20262D] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#B6B0A4]">
            {isEn ? 'Active This Run' : 'Bu Tur Boyunca Aktif'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {choices.map((perk, idx) => {
            const rarity = RARITY_LABEL[perk.rarity];
            const stackNow = currentStacks[perk.id] ?? 0;
            return (
              <button
                key={perk.id}
                type="button"
                data-testid={`perk-choice-${perk.id}`}
                onClick={() => onSelect(perk.id)}
                className="group flex min-h-[168px] flex-col justify-between rounded-[12px] border border-[#2E3642] bg-[#20262D] p-4 text-left transition-all hover:border-[#FFC461] hover:bg-[#252D36] active:scale-[0.98]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-bold uppercase tracking-[0.14em]"
                      style={{ color: rarity.color }}
                    >
                      {isEn ? rarity.en : rarity.tr}
                    </span>
                    <span
                      className="rounded-[6px] border border-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]"
                      style={{ color: perk.accentHex }}
                    >
                      {isEn ? perk.tagEn : perk.tagTr}
                    </span>
                  </div>
                  <h3
                    className="mt-2.5 text-xl font-bold uppercase tracking-[0.03em] text-[#F4EFE6] group-hover:text-[#FFC461]"
                    style={{ fontFamily: '"Barlow Condensed", sans-serif' }}
                  >
                    {isEn ? perk.nameEn : perk.nameTr}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#B6B0A4]">
                    {isEn ? perk.descEn : perk.descTr}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] font-semibold">
                  <span className="text-[#8E96A0]">
                    {isEn
                      ? `Stack ${stackNow}/${perk.maxStacks}`
                      : `Seviye ${stackNow}/${perk.maxStacks}`}
                  </span>
                  <span className="uppercase tracking-[0.08em] text-[#FFC461]">
                    [{idx + 1}] {isEn ? 'Select' : 'Seç'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
