import React, { useState } from 'react';
import { Check, Crosshair, Flame, Lock, Shield, Sparkles, X, Zap } from 'lucide-react';
import {
  MAX_OUTFIT_UPGRADE_LEVEL,
  MAX_WEAPON_UPGRADE_LEVEL,
  OUTFITS_CATALOG,
  WEAPONS_CATALOG,
  canAffordOutfitUpgrade,
  canAffordWeaponAction,
  computeOutfitStats,
  computeWeaponCombatStats,
  getOutfitUpgradeCost,
  getWeaponUpgradeCost,
  isOutfitUnlocked,
  isWeaponUnlocked,
  type OutfitId,
  type OutfitLevelsMap,
  type WeaponId,
  type WeaponLevelsMap,
} from '../game/arsenal';
import type { GameLanguage } from '../game/settings';
import type { HunterId, UpgradeLevels } from '../game/types';
import { HoldRepeatButton } from './HoldRepeatButton';
import { CoinIcon } from './Icons';

interface ArsenalModalProps {
  coins: number;
  hunterId: HunterId;
  upgrades: UpgradeLevels;
  equippedWeaponId: WeaponId;
  weaponLevels: WeaponLevelsMap;
  equippedOutfitId: OutfitId;
  outfitLevels: OutfitLevelsMap;
  highestLevelReached: number;
  language: GameLanguage;
  initialTab?: 'weapons' | 'outfits';
  allowPurchasing?: boolean;
  onEquipWeapon: (id: WeaponId) => void;
  onBuyOrUpgradeWeapon: (id: WeaponId) => boolean | void;
  onEquipOutfit: (id: OutfitId) => void;
  onUpgradeOutfit: (id: OutfitId) => boolean | void;
  onClose: () => void;
}

export function ArsenalModal({
  coins,
  hunterId,
  upgrades,
  equippedWeaponId,
  weaponLevels,
  equippedOutfitId,
  outfitLevels,
  highestLevelReached,
  language,
  initialTab = 'weapons',
  allowPurchasing = true,
  onEquipWeapon,
  onBuyOrUpgradeWeapon,
  onEquipOutfit,
  onUpgradeOutfit,
  onClose,
}: ArsenalModalProps) {
  const [tab, setTab] = useState<'weapons' | 'outfits'>(initialTab);
  const isTr = language === 'tr';

  const unlockedWeaponCount = WEAPONS_CATALOG.filter((w) => isWeaponUnlocked(weaponLevels, w.id)).length;
  const unlockedOutfitCount = OUTFITS_CATALOG.filter((o) =>
    isOutfitUnlocked(o.id, highestLevelReached, outfitLevels)
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#090b0e]/88 backdrop-blur-[3px] overflow-y-auto pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="arsenal-modal-title"
      data-testid="arsenal-modal"
    >
      <div className="w-full max-w-4xl bg-[#15181c] border-2 border-[#594b38] rounded-lg shadow-[0_24px_64px_rgba(0,0,0,0.9)] overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 py-3 sm:px-6 bg-[#1d2126] border-b border-[#34302a] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e8b454]">
              {isTr
                ? `Savaşçı Donanımı · Ulaşılan Seviye ${highestLevelReached}`
                : `Warrior Loadout · Highest Level ${highestLevelReached}`}
            </div>
            <h2
              id="arsenal-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f6eedb] leading-tight"
            >
              {isTr ? 'Silah Cephaneliği & Kıyafetler' : 'Weapon Arsenal & Outfits'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {allowPurchasing && (
              <div className="flex items-center gap-1.5 bg-[#121518] border border-[#473d2e] px-3 py-1.5 rounded-md">
                <CoinIcon className="w-4 h-4 shrink-0" />
                <span
                  className="font-mono-num text-base sm:text-lg font-bold text-[#f7cf6a]"
                  data-testid="arsenal-coins"
                >
                  {coins}
                </span>
              </div>
            )}
            <button
              type="button"
              data-testid="close-arsenal-btn"
              onClick={onClose}
              aria-label={isTr ? 'Kapat' : 'Close'}
              className="w-10 h-10 rounded-md bg-[#23282e] hover:bg-[#303740] border border-[#4a4339] text-[#e8dfd0] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 py-2.5 sm:px-6 bg-[#131619] border-b border-[#2c2924] flex items-center gap-2 shrink-0" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'weapons'}
            data-testid="arsenal-tab-weapons"
            onClick={() => setTab('weapons')}
            className={`min-h-[40px] px-4 py-1.5 rounded-md font-display text-base sm:text-lg font-bold tracking-wider uppercase border flex items-center gap-2 transition-all cursor-pointer ${
              tab === 'weapons'
                ? 'bg-[#6e3d1d] border-[#f09e54] text-[#fff6ea] shadow-md'
                : 'bg-[#1b1f24] border-[#34302a] text-[#b3a896] hover:text-white hover:border-[#63594a]'
            }`}
          >
            <Crosshair className="w-4 h-4 shrink-0" />
            <span>
              {isTr ? 'Silahlar' : 'Weapons'} ({unlockedWeaponCount}/{WEAPONS_CATALOG.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'outfits'}
            data-testid="arsenal-tab-outfits"
            onClick={() => setTab('outfits')}
            className={`min-h-[40px] px-4 py-1.5 rounded-md font-display text-base sm:text-lg font-bold tracking-wider uppercase border flex items-center gap-2 transition-all cursor-pointer ${
              tab === 'outfits'
                ? 'bg-[#1f4d43] border-[#5be0bd] text-[#ecfff9] shadow-md'
                : 'bg-[#1b1f24] border-[#34302a] text-[#b3a896] hover:text-white hover:border-[#63594a]'
            }`}
          >
            <Shield className="w-4 h-4 shrink-0" />
            <span>
              {isTr ? 'Kıyafetler' : 'Outfits'} ({unlockedOutfitCount}/{OUTFITS_CATALOG.length})
            </span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1">
          {tab === 'weapons' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-3" data-testid="arsenal-weapons-grid">
              {WEAPONS_CATALOG.map((spec) => {
                const lv = weaponLevels[spec.id] ?? 0;
                const unlocked = isWeaponUnlocked(weaponLevels, spec.id);
                const equipped = equippedWeaponId === spec.id;
                const isMax = lv >= MAX_WEAPON_UPGRADE_LEVEL;
                const cost = getWeaponUpgradeCost(spec.id, lv);
                const affordable = allowPurchasing && canAffordWeaponAction(coins, spec.id, weaponLevels);
                const computed = computeWeaponCombatStats(
                  spec.id,
                  Math.max(1, lv),
                  upgrades.weapon,
                  false,
                  hunterId
                );
                const shotsPerSec = (1 / Math.max(0.05, computed.fireInterval)).toFixed(1);

                return (
                  <div
                    key={spec.id}
                    data-testid={`weapon-card-${spec.id}`}
                    className={`rounded-md border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                      equipped
                        ? 'bg-[#23201b] border-[#f09e54] shadow-[0_0_0_1px_rgba(240,158,84,0.35)]'
                        : unlocked
                          ? 'bg-[#1a1e22] border-[#3b362e]'
                          : 'bg-[#14171a] border-[#2a2824]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-md bg-[#0b0d10] border border-[#34302a] flex items-center justify-center overflow-hidden shrink-0">
                        <img
                          src={spec.imageUrl}
                          alt={isTr ? spec.nameTr : spec.nameEn}
                          className={`w-full h-full object-contain p-1 ${!unlocked ? 'opacity-65 grayscale-[35%]' : ''}`}
                          draggable={false}
                        />
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#0c0e11]/90 border border-[#3e372e] font-mono-num text-[10px] font-bold text-[#d4a359]">
                          {spec.index === 9 ? '0' : spec.index + 1}
                        </span>
                        {!unlocked && (
                          <span className="absolute bottom-1 right-1 w-5 h-5 rounded bg-[#14171b]/90 border border-[#4d4437] flex items-center justify-center text-[#b5aa98]">
                            <Lock className="w-3 h-3" />
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#f6eedb] leading-tight truncate">
                            {isTr ? spec.nameTr : spec.nameEn}
                          </h3>
                          {unlocked ? (
                            <span className="font-mono-num text-xs font-bold text-[#f2b35e] shrink-0">
                              Lv {lv}/{MAX_WEAPON_UPGRADE_LEVEL}
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9c9282] shrink-0">
                              {isTr ? 'Kilitli' : 'Locked'}
                            </span>
                          )}
                        </div>

                        <p className="mt-0.5 text-xs text-[#aba190] leading-snug">
                          {isTr ? spec.descTr : spec.descEn}
                        </p>

                        {/* Compact Stat Strip */}
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-num text-[#d8cfbf]">
                          <span>
                            {isTr ? 'Hasar' : 'DMG'}:{' '}
                            <strong className="text-[#ffad66]">
                              {computed.damage}
                              {computed.pellets > 1 ? `×${computed.pellets}` : ''}
                            </strong>
                          </span>
                          <span>
                            {isTr ? 'Hız' : 'ROF'}: <strong className="text-[#7ae8ba]">{shotsPerSec}/s</strong>
                          </span>
                          {computed.pierce > 1 && (
                            <span>
                              {isTr ? 'Delme' : 'Pierce'}: <strong className="text-[#72d8ff]">{computed.pierce}</strong>
                            </span>
                          )}
                          {computed.splashRadius > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[#ff766b] font-bold">
                              <Flame className="w-3 h-3" />
                              AoE
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Weapon Level Progress Bar */}
                    <div className="grid grid-cols-12 gap-0.5" aria-hidden="true">
                      {Array.from({ length: MAX_WEAPON_UPGRADE_LEVEL }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-1 rounded-[1px] ${
                            idx < lv ? 'bg-[#e8913a]' : 'bg-[#2a2d31]'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Action Row */}
                    <div className="flex items-center gap-2">
                      {unlocked && (
                        <button
                          type="button"
                          disabled={equipped}
                          data-testid={`equip-weapon-${spec.id}`}
                          onClick={() => onEquipWeapon(spec.id)}
                          className={`min-h-[40px] flex-1 px-3 py-1.5 rounded font-display text-sm sm:text-base font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 border transition-colors ${
                            equipped
                              ? 'bg-[#233a2f] border-[#4ec792] text-[#9bf5cc] cursor-default'
                              : 'bg-[#22272d] hover:bg-[#2d343c] border-[#595043] text-[#f2eadb] cursor-pointer'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>{isTr ? 'Kuşanıldı' : 'Equipped'}</span>
                            </>
                          ) : (
                            <span>{isTr ? 'Kuşan' : 'Equip'}</span>
                          )}
                        </button>
                      )}

                      {allowPurchasing && (
                        <HoldRepeatButton
                          type="button"
                          disabled={!affordable || isMax}
                          data-testid={`upgrade-weapon-${spec.id}`}
                          onTrigger={() => onBuyOrUpgradeWeapon(spec.id)}
                          className={`min-h-[40px] flex-1 px-3 py-1.5 rounded font-display text-sm sm:text-base font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 border transition-colors ${
                            isMax
                              ? 'bg-[#23262b] border-[#4b4363] text-[#bba3ff] cursor-not-allowed'
                              : affordable
                                ? unlocked
                                  ? 'bg-[#b85a25] hover:bg-[#cf692e] border-[#f0a55e] text-[#fff6ea] cursor-pointer active:scale-[0.98]'
                                  : 'bg-[#2d6d48] hover:bg-[#378256] border-[#6ee0a4] text-[#f2fff7] cursor-pointer active:scale-[0.98]'
                                : 'bg-[#1e2226] border-[#32363a] text-[#7a7368] cursor-not-allowed'
                          }`}
                        >
                          {isMax ? (
                            <span>{isTr ? 'MAKSİMUM' : 'MAXED'}</span>
                          ) : (
                            <>
                              <span>
                                {unlocked
                                  ? isTr
                                    ? 'Geliştir'
                                    : 'Upgrade'
                                  : isTr
                                    ? 'Satın Al'
                                    : 'Unlock'}
                              </span>
                              <span className="inline-flex items-center gap-1 font-mono-num text-xs sm:text-sm">
                                <CoinIcon className="w-3.5 h-3.5" />
                                {cost}
                              </span>
                            </>
                          )}
                        </HoldRepeatButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div>
              <div className="mb-3 px-3 py-2 rounded-md bg-[#131a1d] border border-[#2d4a46] text-xs text-[#b7ded4] flex flex-wrap items-center justify-between gap-2">
                <span>
                  {isTr
                    ? 'Açılan tüm kıyafetleri tıpkı silahlar gibi altınla Seviye 12’ye kadar geliştirip Can, Zırh, Kalkan ve Hız değerlerini artırabilirsin!'
                    : 'Upgrade every unlocked outfit with coins up to Level 12 just like weapons to boost HP, Armor, Shield, and Speed!'}
                </span>
                <span className="font-mono-num font-bold text-[#6ef2c4]">
                  {isTr ? `Seviye ${highestLevelReached}` : `Level ${highestLevelReached}`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="arsenal-outfits-grid">
                {OUTFITS_CATALOG.map((outfit) => {
                  const unlocked = isOutfitUnlocked(outfit.id, highestLevelReached, outfitLevels);
                  const equipped = equippedOutfitId === outfit.id;
                  const lv = Math.max(1, outfitLevels[outfit.id] ?? 1);
                  const isMax = lv >= MAX_OUTFIT_UPGRADE_LEVEL;
                  const cost = getOutfitUpgradeCost(outfit.id, lv);
                  const affordable = canAffordOutfitUpgrade(coins, outfit.id, outfitLevels, highestLevelReached);
                  const stats = computeOutfitStats(outfit.id, lv);

                  return (
                    <div
                      key={outfit.id}
                      data-testid={`outfit-card-${outfit.id}`}
                      className={`rounded-md border p-3 flex flex-col justify-between gap-2.5 transition-all ${
                        equipped
                          ? 'bg-[#192824] border-[#5be0bd] shadow-[0_0_0_1px_rgba(91,224,189,0.45)]'
                          : unlocked
                            ? 'bg-[#1a1e22] border-[#3d372e]'
                            : 'bg-[#131619] border-[#292724]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative w-20 h-24 rounded bg-[#090b0e] border border-[#2b2d30] shrink-0 overflow-hidden flex items-center justify-center">
                          <img
                            src={outfit.imageUrl}
                            alt={isTr ? outfit.nameTr : outfit.nameEn}
                            className={`w-full h-full object-contain p-1 ${
                              !unlocked ? 'opacity-45 grayscale-[60%]' : ''
                            }`}
                            draggable={false}
                          />
                          {!unlocked && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090b0e]/50">
                              <Lock className="w-5 h-5 text-[#d4a359] drop-shadow" />
                              <span className="mt-0.5 px-1.5 py-0.5 rounded bg-[#14171c]/92 border border-[#594b38] text-[9px] font-bold text-[#f2d299]">
                                {isTr ? `Sv ${outfit.unlockLevel}` : `Lv ${outfit.unlockLevel}`}
                              </span>
                            </div>
                          )}
                          {equipped && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#246b56] border border-[#72f5cd] flex items-center justify-center text-[#e8fff7]">
                              <Check className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <h3 className="font-display text-base font-bold text-[#f6eedb] leading-tight truncate">
                              {isTr ? outfit.nameTr : outfit.nameEn}
                            </h3>
                            <span
                              data-testid={`outfit-level-${outfit.id}`}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold shrink-0 ${
                                unlocked
                                  ? isMax
                                    ? 'bg-[#2a2240] text-[#d0b6ff] border border-[#7259b8]'
                                    : 'bg-[#17302a] text-[#7ef5d0] border border-[#3a7a68]'
                                  : 'bg-[#222529] text-[#8a8377] border border-[#32363b]'
                              }`}
                            >
                              {unlocked
                                ? `Lv ${lv}/${MAX_OUTFIT_UPGRADE_LEVEL}`
                                : isTr
                                  ? `Kilitli (Sv ${outfit.unlockLevel})`
                                  : `Locked (Lv ${outfit.unlockLevel})`}
                            </span>
                          </div>

                          <div className="mt-1.5 grid grid-cols-2 gap-1 text-[11px] font-mono-num tabular-nums">
                            <span className="px-1.5 py-0.5 rounded bg-[#23191b] text-[#f58c8c]">
                              +{stats.bonusHp} HP
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#18222c] text-[#7ec8ff]">
                              +%{Math.round(stats.bonusArmor * 100)} {isTr ? 'Zırh' : 'Armor'}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#17261f] text-[#6ce8ad] inline-flex items-center gap-0.5">
                              <Zap className="w-2.5 h-2.5 shrink-0" />+{stats.bonusSpeedPct}%
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#1c2330] text-[#9bd6ff]">
                              +{stats.bonusShield} SH
                            </span>
                          </div>

                          {unlocked && !isMax && (
                            <p className="mt-1 text-[10px] text-[#9ec4b8] font-mono-num tabular-nums">
                              {isTr
                                ? `Sonraki Lv: +${outfit.hpPerLevel} HP · +${outfit.shieldPerLevel} SH · +%${(outfit.armorPerLevel * 100).toFixed(1)} Zırh`
                                : `Next Lv: +${outfit.hpPerLevel} HP · +${outfit.shieldPerLevel} SH · +${(outfit.armorPerLevel * 100).toFixed(1)}% Armor`}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* 12-Segment Upgrade Progress Bar (mirrors weapons!) */}
                      <div className="grid grid-cols-12 gap-0.5">
                        {Array.from({ length: MAX_OUTFIT_UPGRADE_LEVEL }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`h-1.5 rounded-[1px] ${
                              unlocked && idx < lv ? 'bg-[#4ee0b5]' : 'bg-[#2a2d31]'
                            }`}
                          />
                        ))}
                      </div>

                      {/* Action Row: Equip + Upgrade */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!unlocked || equipped}
                          data-testid={`equip-outfit-${outfit.id}`}
                          onClick={() => onEquipOutfit(outfit.id)}
                          className={`min-h-[38px] flex-1 px-2.5 py-1.5 rounded font-display text-xs sm:text-sm font-bold tracking-wider uppercase border transition-colors flex items-center justify-center gap-1 ${
                            equipped
                              ? 'bg-[#214f41] border-[#62e6bc] text-[#d6fff2] cursor-default'
                              : unlocked
                                ? 'bg-[#273138] hover:bg-[#32404a] border-[#5f7885] text-[#f2f8fc] cursor-pointer'
                                : 'bg-[#1a1d21] border-[#2e3136] text-[#787166] cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>{isTr ? 'Giyili' : 'Equipped'}</span>
                            </>
                          ) : unlocked ? (
                            <span>{isTr ? 'Kıyafeti Giy' : 'Equip'}</span>
                          ) : (
                            <span>{isTr ? `Seviye ${outfit.unlockLevel}` : `Lv ${outfit.unlockLevel}`}</span>
                          )}
                        </button>

                        {allowPurchasing && unlocked && (
                          <HoldRepeatButton
                            type="button"
                            disabled={!affordable || isMax}
                            data-testid={`upgrade-outfit-${outfit.id}`}
                            onTrigger={() => onUpgradeOutfit(outfit.id)}
                            className={`min-h-[38px] flex-1 px-2.5 py-1.5 rounded font-display text-xs sm:text-sm font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 border transition-colors ${
                              isMax
                                ? 'bg-[#23262b] border-[#4b4363] text-[#bba3ff] cursor-not-allowed'
                                : affordable
                                  ? 'bg-[#1e755c] hover:bg-[#269173] border-[#6be8c3] text-[#f2fffb] cursor-pointer active:scale-[0.98]'
                                  : 'bg-[#1e2226] border-[#32363a] text-[#7a7368] cursor-not-allowed'
                            }`}
                          >
                            {isMax ? (
                              <span>{isTr ? 'MAKSİMUM' : 'MAXED'}</span>
                            ) : (
                              <>
                                <span>{isTr ? 'Geliştir' : 'Upgrade'}</span>
                                <span className="inline-flex items-center gap-1 font-mono-num text-xs">
                                  <CoinIcon className="w-3.5 h-3.5" />
                                  {cost}
                                </span>
                              </>
                            )}
                          </HoldRepeatButton>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
