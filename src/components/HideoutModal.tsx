import React, { useMemo } from 'react';
import { X, Coins, Wrench, ShieldPlus, Radar, Zap, ArrowUpCircle } from 'lucide-react';
import {
  HIDEOUT_FACILITIES,
  computeHideoutBonuses,
  computePendingHideoutCoins,
  getHideoutUpgradeCost,
  type HideoutFacilityId,
  type HideoutState,
} from '../game/hideout';

interface HideoutModalProps {
  open: boolean;
  onClose: () => void;
  hideoutState: HideoutState;
  availableCoins: number;
  onUpgradeFacility: (facilityId: HideoutFacilityId) => void;
  onClaimPassiveCoins: () => void;
  lang?: 'tr' | 'en';
}

const FACILITY_ICONS: Record<HideoutFacilityId, React.ReactNode> = {
  armory: <Wrench className="w-5 h-5 text-[#FFC461]" />,
  medbay: <ShieldPlus className="w-5 h-5 text-[#66D9C3]" />,
  radar: <Radar className="w-5 h-5 text-[#FFC461]" />,
  generator_room: <Zap className="w-5 h-5 text-[#66D9C3]" />,
};

export const HideoutModal: React.FC<HideoutModalProps> = ({
  open,
  onClose,
  hideoutState,
  availableCoins,
  onUpgradeFacility,
  onClaimPassiveCoins,
  lang = 'tr',
}) => {
  const isTr = lang === 'tr';
  const bonuses = useMemo(() => computeHideoutBonuses(hideoutState), [hideoutState]);
  const pendingCoins = useMemo(
    () => computePendingHideoutCoins(hideoutState, Date.now()),
    [hideoutState, open]
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E12]/80 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#15191E] border border-[#F4EFE6]/15 rounded-xl shadow-2xl overflow-hidden text-[#F4EFE6]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F4EFE6]/10 bg-[#20262D]/70">
          <div>
            <h2 className="text-lg font-extrabold tracking-wide uppercase">
              {isTr ? 'Sığınak Üssü' : 'Hideout Base Camp'}
            </h2>
            <p className="text-xs text-[#B6B0A4]">
              {isTr
                ? 'Kalıcı operasyon bonusları & çevrimdışı pasif Coin üretimi'
                : 'Permanent run bonuses & offline passive Coin production'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#FFC461]">
              <Coins className="w-4 h-4" />
              <span>{availableCoins.toLocaleString('tr-TR')}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isTr ? 'Kapat' : 'Close'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[#20262D] hover:bg-[#2A313A] border border-[#F4EFE6]/12 text-[#F4EFE6]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Passive income banner */}
        <div className="px-5 py-3.5 bg-[#20262D]/50 border-b border-[#F4EFE6]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#B6B0A4] font-semibold">
              {isTr ? 'Biriken Pasif Gelir' : 'Accumulated Passive Coins'}
            </div>
            <div className="text-base font-extrabold text-[#FFC461] flex items-center gap-2">
              <span>+{pendingCoins} Coin</span>
              <span className="text-xs font-normal text-[#B6B0A4]">
                ({bonuses.passiveCoinsPerMinute * 60}/sa · max 8 sa)
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={pendingCoins <= 0}
            onClick={onClaimPassiveCoins}
            className="min-h-[44px] px-4 rounded-lg font-bold text-sm transition bg-[#66D9C3] text-[#15191E] hover:bg-[#7CE3D0] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isTr ? 'Geliri Topla' : 'Collect Coins'}
          </button>
        </div>

        {/* Active bonus summary bar */}
        <div className="px-5 py-2.5 bg-[#15191E] border-b border-[#F4EFE6]/10 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#B6B0A4]">
          <span>
            {isTr ? 'Hasar' : 'DMG'}: <strong className="text-[#F4EFE6]">+{Math.round((bonuses.damageMult - 1) * 100)}%</strong>
          </span>
          <span>
            {isTr ? 'Max Can' : 'Max HP'}: <strong className="text-[#F4EFE6]">+{bonuses.bonusMaxHp}</strong>
          </span>
          <span>
            {isTr ? 'Can Yenileme' : 'HP Regen'}: <strong className="text-[#66D9C3]">+{bonuses.passiveHpRegenPerSec.toFixed(1)}/sn</strong>
          </span>
          <span>
            {isTr ? 'Skor' : 'Score'}: <strong className="text-[#FFC461]">+{Math.round((bonuses.scoreMult - 1) * 100)}%</strong>
          </span>
          <span>
            {isTr ? 'Bekleme Süresi' : 'Cooldown'}: <strong className="text-[#66D9C3]">-{Math.round((1 - bonuses.cooldownMult) * 100)}%</strong>
          </span>
        </div>

        {/* Facilities Grid */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {HIDEOUT_FACILITIES.map((fac) => {
            const level = hideoutState.levels[fac.id] ?? 0;
            const isMax = level >= fac.maxLevel;
            const cost = getHideoutUpgradeCost(fac.id, level);
            const canAfford = cost !== null && availableCoins >= cost;

            return (
              <div
                key={fac.id}
                className="p-4 rounded-xl bg-[#20262D] border border-[#F4EFE6]/12 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-[#15191E] border border-[#F4EFE6]/10 flex items-center justify-center">
                        {FACILITY_ICONS[fac.id]}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-[#F4EFE6]">
                          {isTr ? fac.nameTr : fac.nameEn}
                        </div>
                        <div className="text-xs text-[#66D9C3] font-semibold">
                          Lv {level} / {fac.maxLevel}
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[#B6B0A4] leading-relaxed">
                    {isTr ? fac.descTr : fac.descEn}
                  </p>
                  {/* Level progress bars */}
                  <div className="grid grid-cols-5 gap-1 pt-1">
                    {Array.from({ length: fac.maxLevel }, (_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 rounded-sm ${
                          idx < level ? 'bg-[#FFC461]' : 'bg-[#15191E]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isMax || !canAfford}
                  onClick={() => onUpgradeFacility(fac.id)}
                  className="min-h-[44px] w-full px-3 rounded-lg font-bold text-xs uppercase tracking-wide flex items-center justify-center gap-2 transition bg-[#FFC461] text-[#15191E] hover:bg-[#FFD27F] disabled:bg-[#15191E] disabled:text-[#B6B0A4] disabled:border disabled:border-[#F4EFE6]/10 disabled:cursor-not-allowed"
                >
                  {isMax ? (
                    <span>{isTr ? 'MAKSİMUM SEVİYE' : 'MAX LEVEL'}</span>
                  ) : (
                    <>
                      <ArrowUpCircle className="w-4 h-4" />
                      <span>
                        {isTr ? 'Geliştir' : 'Upgrade'} · {cost} Coin
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
