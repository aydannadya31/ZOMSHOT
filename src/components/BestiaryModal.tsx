import React, { useState } from 'react';
import { X, Flame, Snowflake, Zap, BookOpen } from 'lucide-react';
import {
  BESTIARY_ENTRIES,
  BESTIARY_MASTERY_BONUSES,
  getBestiaryMasteryTier,
  getTotalBestiaryDiscovered,
  type BestiaryState,
} from '../game/bestiary';

interface BestiaryModalProps {
  open: boolean;
  onClose: () => void;
  bestiaryState: BestiaryState;
  lang?: 'tr' | 'en';
}

export const BestiaryModal: React.FC<BestiaryModalProps> = ({
  open,
  onClose,
  bestiaryState,
  lang = 'tr',
}) => {
  const [tab, setTab] = useState<'zombie' | 'boss'>('zombie');
  if (!open) return null;
  const isTr = lang === 'tr';
  const discovered = getTotalBestiaryDiscovered(bestiaryState);
  const filtered = BESTIARY_ENTRIES.filter((e) => e.category === tab);

  const renderWeakness = (el: 'fire' | 'ice' | 'electric') => {
    if (el === 'fire') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF7465]">
          <Flame className="w-3.5 h-3.5" />
          {isTr ? 'Zayıflık: Ateş (+30%)' : 'Weak: Fire (+30%)'}
        </span>
      );
    }
    if (el === 'ice') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#66D9C3]">
          <Snowflake className="w-3.5 h-3.5" />
          {isTr ? 'Zayıflık: Buz (+30%)' : 'Weak: Ice (+30%)'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FFC461]">
        <Zap className="w-3.5 h-3.5" />
        {isTr ? 'Zayıflık: Elektrik (+30%)' : 'Weak: Electric (+30%)'}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E12]/80 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#15191E] border border-[#F4EFE6]/15 rounded-xl shadow-2xl overflow-hidden text-[#F4EFE6]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F4EFE6]/10 bg-[#20262D]/70">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#FFC461]" />
            <div>
              <h2 className="text-lg font-extrabold tracking-wide uppercase">
                {isTr ? 'Zombi Saha Rehberi' : 'Field Bestiary'}
              </h2>
              <p className="text-xs text-[#B6B0A4]">
                {isTr
                  ? `Keşfedilen: ${discovered} / ${BESTIARY_ENTRIES.length} · Ustalık +15% kalıcı hasar`
                  : `Discovered: ${discovered} / ${BESTIARY_ENTRIES.length} · Mastery up to +15% permanent DMG`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTr ? 'Kapat' : 'Close'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[#20262D] hover:bg-[#2A313A] border border-[#F4EFE6]/12"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category tabs */}
        <div className="px-5 pt-3 pb-2 flex gap-2 border-b border-[#F4EFE6]/10 bg-[#15191E]">
          <button
            type="button"
            onClick={() => setTab('zombie')}
            className={`min-h-[44px] px-4 rounded-lg text-sm font-bold transition ${
              tab === 'zombie'
                ? 'bg-[#FFC461] text-[#15191E]'
                : 'bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6]'
            }`}
          >
            {isTr ? 'Sürü Türleri (4)' : 'Swarm Types (4)'}
          </button>
          <button
            type="button"
            onClick={() => setTab('boss')}
            className={`min-h-[44px] px-4 rounded-lg text-sm font-bold transition ${
              tab === 'boss'
                ? 'bg-[#FFC461] text-[#15191E]'
                : 'bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6]'
            }`}
          >
            {isTr ? 'Biyom Patronları (11)' : 'Biome Bosses (11)'}
          </button>
        </div>

        {/* Entries list */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filtered.map((entry) => {
            const kills = bestiaryState.kills[entry.id] ?? 0;
            const tier = getBestiaryMasteryTier(bestiaryState, entry.id);
            const bonusPct = Math.round(BESTIARY_MASTERY_BONUSES[tier] * 100);
            const nextThreshold =
              tier === 0
                ? entry.masteryThresholds[0]
                : tier === 1
                  ? entry.masteryThresholds[1]
                  : entry.masteryThresholds[2];
            const pct = Math.min(100, Math.round((kills / Math.max(1, nextThreshold)) * 100));

            return (
              <div
                key={entry.id}
                className="p-4 rounded-xl bg-[#20262D] border border-[#F4EFE6]/12 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#F4EFE6]">
                      {isTr ? entry.nameTr : entry.nameEn}
                    </h3>
                    <span className="text-xs font-extrabold text-[#66D9C3] shrink-0">
                      {tier > 0 ? `+${bonusPct}% DMG` : 'Tier 0'}
                    </span>
                  </div>
                  <p className="text-xs text-[#B6B0A4] leading-relaxed">
                    {isTr ? entry.loreTr : entry.loreEn}
                  </p>
                </div>

                <div className="space-y-2 pt-1 border-t border-[#F4EFE6]/10">
                  <div className="flex items-center justify-between gap-2">
                    {renderWeakness(entry.weaknessElement)}
                    <span className="text-xs text-[#B6B0A4] font-semibold">
                      {kills} / {nextThreshold} {isTr ? 'Av' : 'Kills'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-sm bg-[#15191E] overflow-hidden">
                    <div
                      className="h-full bg-[#66D9C3] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
