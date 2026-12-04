import React, { useState } from 'react';
import { ChevronRight, Crosshair, Shield, ShoppingBag, Users } from 'lucide-react';
import { HUNTER_SHOWCASE_IMAGES } from '../game/hunterMedia';
import { OUTFIT_MAP, WEAPON_MAP } from '../game/arsenal';
import { HUNTER_DOSSIERS } from '../game/hunters';
import type { Translations } from '../game/i18n';
import {
  MAX_DIAMONDS,
  MAX_STARS,
  MAX_UPGRADE_LEVEL,
  canAffordUpgrade,
  countMaxedUpgrades,
  formatUpgradeStatPreview,
  getUpgradeCost,
  getUpgradeMastery,
  isBossRound,
} from '../game/rules';
import type { GameLanguage } from '../game/settings';
import type { HudSnapshot, HunterId, UpgradeKey } from '../game/types';
import { HoldRepeatButton } from './HoldRepeatButton';
import { CoinIcon, UpgradeIcon } from './Icons';


interface ShopModalProps {
  hud: HudSnapshot;
  portraits: Record<HunterId, string | null>;
  t: Translations;
  language: GameLanguage;
  onOpenCharacterSelect: () => void;
  onOpenArsenal: (tab?: 'weapons' | 'outfits') => void;
  onOpenMarket: () => void;
  onBuy: (key: UpgradeKey) => boolean | void;
  onContinue: () => void;
}

const UPGRADE_ORDER: UpgradeKey[] = ['weapon', 'health', 'speed', 'shield'];

const ACCENT_BY_KEY: Record<UpgradeKey, { bar: string; border: string; text: string }> = {
  weapon: { bar: 'bg-[#e87f35]', border: 'border-[#6e4526]', text: 'text-[#f2a663]' },
  health: { bar: 'bg-[#d94848]', border: 'border-[#662c2c]', text: 'text-[#f07a7a]' },
  speed: { bar: 'bg-[#3fb37f]', border: 'border-[#275942]', text: 'text-[#6ee0ac]' },
  shield: { bar: 'bg-[#4c94d8]', border: 'border-[#2c4e6e]', text: 'text-[#7ec0fa]' },
};

export function ShopModal({
  hud,
  portraits,
  t,
  language,
  onOpenCharacterSelect,
  onOpenArsenal,
  onOpenMarket,
  onBuy,
  onContinue,
}: ShopModalProps) {
  const [showcaseFailed, setShowcaseFailed] = useState<Record<string, boolean>>({});
  const nextRound = hud.round + 1;
  const nextIsBoss = isBossRound(nextRound);
  const isTr = language === 'tr';
  const activeWeapon = WEAPON_MAP[hud.equippedWeaponId];
  const activeOutfit = OUTFIT_MAP[hud.equippedOutfitId];
  const activeDossier = HUNTER_DOSSIERS[hud.hunterId];
  const activeShowcase = HUNTER_SHOWCASE_IMAGES[hud.hunterId];
  const activePortrait = portraits[hud.hunterId];
  const maxedCount = countMaxedUpgrades(hud.upgrades);
  const allFourMaxed = maxedCount >= 4;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#0b0d0f]/86 overflow-y-auto pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-heading"
      data-testid="shop-modal"
    >
      <div className="w-full max-w-2xl bg-[#171a1c] border-2 border-[#4d4437] rounded-lg shadow-[0_18px_48px_rgba(0,0,0,0.85)] overflow-hidden my-auto">
        {/* Header Bar */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-[#1f2326] border-b border-[#34302a] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#d4a34a]">
              {t.roundLabel} {hud.round} {t.roundCompleteHeader} · {t.livesLabel} {hud.lives}/{hud.maxLives}
            </div>
            <h2
              id="shop-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f5edd8] leading-tight"
            >
              {t.shopHeading}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              data-testid="shop-open-market-btn"
              onClick={onOpenMarket}
              className="min-h-[38px] px-2.5 sm:px-3 py-1 rounded-md bg-[#152922] hover:bg-[#1d3b31] border border-[#45b88f] text-[#e6fff5] font-display text-xs sm:text-sm font-bold tracking-wider uppercase inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#62f0b8] shrink-0" />
              <span>{isTr ? 'TL Al (Market)' : 'Buy TL (Market)'}</span>
            </button>
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wider text-[#9c9282]">{t.goldLabel}</div>
              <div className="flex items-center justify-end gap-1.5">
                <CoinIcon className="w-5 h-5" />
                <span
                  className="font-mono-num text-xl sm:text-2xl font-bold text-[#f5c851]"
                  data-testid="shop-coins"
                >
                  {hud.coins}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Round Summary Strip */}
        <div className="px-4 py-2 sm:px-6 bg-[#131618] border-b border-[#292622] flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs sm:text-sm text-[#bfb5a3]">
          <span>
            {t.roundZombies}: <strong className="font-mono-num text-[#ede6d8]">{hud.roundKills}</strong>
          </span>
          <span>
            {t.totalScore}: <strong className="font-mono-num text-[#ede6d8]">{hud.score}</strong>
          </span>
          <span>
            {t.hpLabel}:{' '}
            <strong className="font-mono-num text-[#f07a7a]">
              {hud.hp}/{hud.maxHp}
            </strong>
          </span>
          <span>
            {t.shieldLabel}:{' '}
            <strong className="font-mono-num text-[#7ec0fa]">
              {hud.shield}/{hud.maxShield}
            </strong>
          </span>
        </div>

        {/* Continuous Mission Progress Strip */}
        <div
          data-testid="shop-continuous-mission"
          className="px-4 py-2 sm:px-6 border-b border-[#284a3e] bg-[#101c18] flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-widest shrink-0 text-[#6ce8b7]">
              {isTr
                ? `DEVAMLI GÖREV #${hud.continuousMission.missionIndex + 1}`
                : `MISSION #${hud.continuousMission.missionIndex + 1}`}
            </span>
            <span className="text-[#e6dfd1] font-medium truncate">
              {isTr ? hud.continuousMission.title : hud.continuousMission.titleEn}
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 font-mono-num">
            <span className="font-bold text-[#f5edd8]">
              {hud.continuousMission.progress}/{hud.continuousMission.target}
            </span>
            <span className="font-bold text-[#62f0b8]">+{hud.continuousMission.rewardTl} ₺</span>
          </div>
        </div>

        {/* Pre-Round Character Selection Entry + Arsenal (Weapons & Outfits) Quick Access */}
        <div className="px-4 py-2.5 sm:px-6 bg-[#15181a] border-b border-[#2a2723]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#b5aa98] shrink-0">
                {t.chooseNextHunter} ({t.roundLabel} {nextRound})
              </span>
              <span className="text-[#5e564a] text-[10px]" aria-hidden="true">
                ·
              </span>
              <span
                data-testid="shop-upcoming-hunters-note"
                className="text-[11px] font-medium text-[#f09e54] truncate"
              >
                {isTr ? 'Yeni karakterler yakında' : 'New characters coming soon'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="shop-open-arsenal-btn"
                onClick={() => onOpenArsenal('weapons')}
                className="px-2.5 py-1 rounded bg-[#6b3a1b] hover:bg-[#824722] border border-[#f09e54] text-[11px] font-bold uppercase tracking-wider text-[#fff5e6] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isTr ? 'Silahlar' : 'Weapons'} · {isTr ? activeWeapon.nameTr : activeWeapon.nameEn}
                </span>
              </button>
              <button
                type="button"
                data-testid="shop-open-outfits-btn"
                onClick={() => onOpenArsenal('outfits')}
                className="px-2.5 py-1 rounded bg-[#1b453b] hover:bg-[#23594c] border border-[#5be0bd] text-[11px] font-bold uppercase tracking-wider text-[#e8fff8] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isTr ? 'Kıyafetler' : 'Outfits'} · {isTr ? activeOutfit.nameTr : activeOutfit.nameEn}
                </span>
              </button>
            </div>
          </div>

          <button
            type="button"
            data-testid="shop-open-character-select-btn"
            onClick={onOpenCharacterSelect}
            className="group w-full min-h-[56px] px-3 py-2 rounded-md border border-[#e8a948]/80 hover:border-[#ffc46b] bg-[#211e19] hover:bg-[#2a251d] text-left flex items-center gap-3 transition-colors cursor-pointer"
          >
            <div className="w-10 h-12 rounded bg-[#111315] border border-[#6e522c] flex items-center justify-center overflow-hidden shrink-0">
              {!showcaseFailed[hud.hunterId] ? (
                <img
                  src={activeShowcase}
                  alt={activeDossier.name}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setShowcaseFailed((prev) => ({ ...prev, [hud.hunterId]: true }))
                  }
                  className="w-full h-full object-cover object-top"
                  draggable={false}
                />
              ) : activePortrait ? (
                <img
                  src={activePortrait}
                  alt={activeDossier.name}
                  className="w-9 h-9 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              ) : (
                <Users className="w-5 h-5 text-[#c7beae]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-display text-lg font-bold tracking-wide text-[#f5edd8] leading-none truncate">
                  {activeDossier.name}
                </span>
                <span className="text-xs text-[#b5aa98] truncate">
                  {isTr ? activeDossier.roleTr : activeDossier.roleEn}
                </span>
              </div>
              <div className="text-xs text-[#e0b05e] truncate mt-0.5">
                {t.hunterWeapon[hud.hunterId]} · {t.hunterPerk[hud.hunterId]}
              </div>
            </div>
            <div className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#2d2417] group-hover:bg-[#3d301e] border border-[#7a5b32] text-xs font-bold uppercase tracking-wider text-[#ffe1a8] transition-colors">
              <span>{isTr ? 'Karakter Seç & Detay' : 'Change & Inspect'}</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        </div>

        {/* 4 Prestige Upgrade Cards Grid */}
        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
          {UPGRADE_ORDER.map((key) => {
            const totalLevel = hud.upgrades[key];
            const mastery = getUpgradeMastery(totalLevel);
            const isMax = mastery.isUltimate;
            const cost = getUpgradeCost(key, totalLevel);
            const affordable = canAffordUpgrade(hud.coins, key, hud.upgrades);
            const preview = formatUpgradeStatPreview(key, totalLevel, hud.hunterId);
            const accent = ACCENT_BY_KEY[key];
            const localizedName = t.upgradeNames[key];
            const localizedDesc = t.upgradeDescs[key];

            const barFillClass =
              mastery.tier === 'orb'
                ? 'bg-gradient-to-r from-[#ff4d8d] via-[#ffd166] via-[#56e39f] to-[#4cc9f0]'
                : mastery.tier === 'diamond'
                  ? 'bg-[#4cc9f0]'
                  : mastery.tier === 'star'
                    ? 'bg-[#f5c851]'
                    : accent.bar;

            const cardBorderClass =
              mastery.tier === 'orb'
                ? 'border-[#b97aff]'
                : mastery.tier === 'diamond'
                  ? 'border-[#3d98c4]'
                  : mastery.tier === 'star'
                    ? 'border-[#9e7d34]'
                    : accent.border;

            let actionLabel = t.upgradeAction(localizedName);
            if (mastery.nextPromotionKind === 'star') {
              actionLabel = t.starPromo(mastery.marks + 1);
            } else if (mastery.nextPromotionKind === 'diamond') {
              const nextDiamond = mastery.tier === 'star' ? 1 : mastery.marks + 1;
              actionLabel = t.diamondPromo(nextDiamond);
            } else if (mastery.nextPromotionKind === 'orb') {
              actionLabel = t.orbPromo;
            } else if (mastery.nextPromotionKind === 'max') {
              actionLabel = t.ultimateLevel;
            }

            const promoBtnTone =
              mastery.nextPromotionKind === 'orb'
                ? 'bg-gradient-to-r from-[#b83280] via-[#7c3aed] to-[#0ea5e9] hover:brightness-110 text-white border-[#e2c2ff]'
                : mastery.nextPromotionKind === 'diamond'
                  ? 'bg-[#1c6b9c] hover:bg-[#2381bd] text-[#eef9ff] border-[#76d4ff]'
                  : mastery.nextPromotionKind === 'star'
                    ? 'bg-[#a67617] hover:bg-[#bf8a1f] text-[#fff8e1] border-[#ffd86b]'
                    : 'bg-[#b85a25] hover:bg-[#cf692e] text-[#fff6ea] border-[#eba059]';

            return (
              <div
                key={key}
                data-testid={`upgrade-card-${key}`}
                className={`bg-[#1d2124] border ${cardBorderClass} rounded-md p-3.5 flex flex-col justify-between gap-2.5`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded bg-[#131618] border border-[#34302a] flex items-center justify-center shrink-0">
                        <UpgradeIcon type={key} className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-xl font-bold tracking-wide text-[#f2eadb] leading-none">
                          {localizedName}
                        </h3>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          {mastery.tier === 'orb' ? (
                            <span className="text-[11px] font-bold uppercase tracking-wider bg-gradient-to-r from-[#ff7ab6] via-[#ffe066] to-[#6ef2ff] bg-clip-text text-transparent">
                              {t.superOrb}
                            </span>
                          ) : mastery.tier === 'diamond' ? (
                            <span className="text-xs font-mono-num font-bold text-[#66d9ff]">
                              {'◆'.repeat(mastery.marks)}
                              <span className="text-[#355466]">
                                {'◆'.repeat(MAX_DIAMONDS - mastery.marks)}
                              </span>{' '}
                              {mastery.subLevel}/{MAX_UPGRADE_LEVEL}
                            </span>
                          ) : mastery.tier === 'star' ? (
                            <span className="text-xs font-mono-num font-bold text-[#f7cb52]">
                              {'★'.repeat(mastery.marks)}
                              <span className="text-[#594c2c]">
                                {'★'.repeat(MAX_STARS - mastery.marks)}
                              </span>{' '}
                              {mastery.subLevel}/{MAX_UPGRADE_LEVEL}
                            </span>
                          ) : (
                            <span className={`text-xs font-mono-num font-semibold ${accent.text}`}>
                              {t.levelWord} {mastery.subLevel}/{MAX_UPGRADE_LEVEL}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="mt-1.5 text-xs text-[#aba190] leading-snug">{localizedDesc}</p>

                  <div className="mt-2 grid grid-cols-8 gap-1" aria-hidden="true">
                    {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 rounded-[1px] ${
                          idx < mastery.subLevel ? barFillClass : 'bg-[#2c3033]'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="mt-2 flex items-center justify-between text-xs font-mono-num text-[#cfc6b6]">
                    <span>{preview.current}</span>
                    {!isMax && (
                      <>
                        <span className="text-[#787064]">→</span>
                        <span className={accent.text}>{preview.next}</span>
                      </>
                    )}
                  </div>
                </div>

                <HoldRepeatButton
                  type="button"
                  disabled={!affordable || isMax}
                  onTrigger={() => onBuy(key)}
                  data-testid={`buy-${key}`}
                  className={`min-h-[44px] w-full px-3.5 py-2 rounded font-display text-base font-bold tracking-wider uppercase flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    isMax
                      ? 'bg-[#25292c] text-[#b99cff] border border-[#524375] cursor-not-allowed'
                      : affordable
                        ? `${promoBtnTone} active:scale-[0.98] border cursor-pointer`
                        : 'bg-[#222629] text-[#7a7368] border border-[#32363a] cursor-not-allowed'
                  }`}
                >
                  {isMax ? (
                    <span>{actionLabel}</span>
                  ) : (
                    <>
                      <span>{actionLabel}</span>
                      <span className="inline-flex items-center gap-1 font-mono-num text-sm">
                        <CoinIcon className="w-4 h-4" />
                        {cost}
                      </span>
                    </>
                  )}
                </HoldRepeatButton>
              </div>
            );
          })}
        </div>

        {/* 4/4 Full Upgrade Mastery Gift Banner */}
        <div
          data-testid="shop-master-gift-banner"
          className={`mx-4 sm:mx-6 mb-3 rounded-lg border px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 ${
            allFourMaxed
              ? 'bg-gradient-to-r from-[#112a36] via-[#2b2210] to-[#1a1f26] border-[#ffd166]/80 shadow-[0_0_16px_rgba(255,209,102,0.18)]'
              : 'bg-[#171b1f] border-[#34302a]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`font-display text-sm sm:text-base font-bold tracking-wider uppercase ${
                  allFourMaxed ? 'text-[#ffd166]' : 'text-[#84e6ff]'
                }`}
              >
                {allFourMaxed
                  ? isTr
                    ? '4/4 Usta Gelişim Hediyesi Aktif!'
                    : '4/4 Master Upgrade Gift Active!'
                  : isTr
                    ? `4/4 Gelişim Hediyesi (${maxedCount}/4)`
                    : `4/4 Mastery Gift (${maxedCount}/4)`}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-[#cfc6b6] leading-snug mt-0.5">
              {isTr
                ? 'Tüm 4 gelişimi tamamla: Nesnelerin arkasındaki zombileri vur · En uzaktaki altınları bile çek · Üst taramada ekrandaki tüm zombilerin hediyelerini anında toplayıp onları alt et ve coin düşür.'
                : 'Max all 4 upgrades: Shoot zombies behind any cover · Pull coins from unlimited range · Auto-sweep all visible zombies for gifts, eliminate them & drop coins.'}
            </p>
          </div>
          <span
            className={`shrink-0 self-start sm:self-center px-2.5 py-1 rounded font-mono-num text-xs font-bold border ${
              allFourMaxed
                ? 'bg-[#2a210d] border-[#ffd166] text-[#ffe58f]'
                : 'bg-[#121619] border-[#3d3932] text-[#a8a092]'
            }`}
          >
            {maxedCount}/4
          </span>
        </div>

        {/* Continue CTA Footer */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-[#141719] border-t border-[#34302a] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-center sm:text-left">
            {nextIsBoss ? (
              <p className="text-xs sm:text-sm font-bold text-[#ff5c9f]">{t.bossNextWarning}</p>
            ) : (
              <p className="text-xs text-[#9c9282]">{t.continueHint}</p>
            )}
          </div>
          <button
            type="button"
            data-continue="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onContinue();
            }}
            className={`w-full sm:w-auto min-h-[48px] px-7 py-2.5 rounded-md active:scale-[0.98] font-display text-xl font-bold tracking-wider uppercase border shadow-md transition-all cursor-pointer whitespace-nowrap ${
              nextIsBoss
                ? 'bg-[#9c2254] hover:bg-[#b82a64] text-[#fff2f7] border-[#ff7db2]'
                : 'bg-[#3c7a4e] hover:bg-[#49915d] text-[#f5fff7] border-[#72ba84]'
            }`}
          >
            {nextIsBoss
              ? `${t.enterBossRound} (${t.roundLabel} ${nextRound})`
              : `${t.continueRound} (${t.roundLabel} ${nextRound})`}
          </button>
        </div>
      </div>
    </div>
  );
}
