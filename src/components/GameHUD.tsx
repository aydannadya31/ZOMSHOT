import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Coins, Crosshair, Crown, Flame, Shield, Sparkles } from 'lucide-react';
import { computeAccountLevelBonus } from '../game/accountLevel';
import { getEquippedTitleLabel } from '../game/achievements';
import {
  CHRONO_WATCH_IMAGE,
  OUTFIT_MAP,
  WEAPONS_CATALOG,
  computeOutfitStats,
  isWeaponUnlocked,
  type WeaponId,
} from '../game/arsenal';
import { formatHordeLiveSeconds } from '../game/hordeEvent';
import type { Translations } from '../game/i18n';
import { formatTimer } from '../game/rules';
import type { GameLanguage } from '../game/settings';
import type { HudSnapshot } from '../game/types';
import { MedalEmblem } from './AchievementsModal';
import { HordeDangerOverlay } from './HordeDangerOverlay';
import {
  ChestIcon,
  CoinIcon,
  FireButtonIcon,
  PauseIcon,
  SoundIcon,
  UpgradeIcon,
} from './Icons';

interface GameHUDProps {
  hud: HudSnapshot;
  t: Translations;
  language: GameLanguage;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleAutoFire: () => void;
  onPlaceBarricade: () => void;
  onToggleRoofRest: () => void;
  onEnterHouse: () => void;
  onToggleVehicle: () => void;
  onEquipWeapon: (id: WeaponId) => void;
  onOpenArsenal: (tab?: 'weapons' | 'outfits') => void;
  onActivateTimeFreeze: () => void;
  onTouchMove: (dx: number, dy: number) => void;
  onTouchFire: (firing: boolean, aimDx?: number, aimDy?: number) => void;
}

export function GameHUD({
  hud,
  t,
  language,
  onTogglePause,
  onToggleMute,
  onToggleAutoFire,
  onPlaceBarricade,
  onToggleRoofRest,
  onEnterHouse,
  onToggleVehicle,
  onEquipWeapon,
  onOpenArsenal,
  onActivateTimeFreeze,
  onTouchMove,
  onTouchFire,
}: GameHUDProps) {
  const isTr = language === 'tr';
  const ownedWeapons = WEAPONS_CATALOG.filter((w) => isWeaponUnlocked(hud.weaponLevels, w.id));
  const activeOutfit = OUTFIT_MAP[hud.equippedOutfitId];
  const activeOutfitLevel = hud.outfitLevels?.[hud.equippedOutfitId] ?? 1;
  const activeOutfitStats = computeOutfitStats(hud.equippedOutfitId, activeOutfitLevel);
  const accountBonus = computeAccountLevelBonus(hud.accountLevel);
  const equippedTitle = getEquippedTitleLabel(hud.equippedTitleId, language);
  const titleTierColor =
    equippedTitle?.tier === 'legendary'
      ? 'text-[#ff85b3]'
      : equippedTitle?.tier === 'gold'
        ? 'text-[#ffd966]'
        : equippedTitle?.tier === 'silver'
          ? 'text-[#d4e3f2]'
          : 'text-[#e8a974]';
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const ghostHpPct = Math.max(hpPct, Math.min(100, (hud.displayHp / Math.max(1, hud.maxHp)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100));
  const lowTime = hud.timeRemaining <= 15 && hud.timeRemaining > 0;
  const lowHp = hpPct <= 30;
  const rawDangerIntensity = hud.isRestingOnRoof ? 0 : hud.hordeEvent.dangerIntensity;
  const dangerIntensity = hud.bloodFilterEnabled ? rawDangerIntensity : 0;
  const dangerPct = Math.round(rawDangerIntensity * 100);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-1.5 sm:p-3 lg:p-4 short:p-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] pb-[max(0.375rem,env(safe-area-inset-bottom))] pl-[max(0.375rem,env(safe-area-inset-left))] pr-[max(0.375rem,env(safe-area-inset-right))]"
      data-testid="game-hud"
    >
      {/* GPU-Optimized requestAnimationFrame Canvas Overlay for Horde Blood-Splatter & Peak Mist */}
      <HordeDangerOverlay
        enabled={hud.bloodFilterEnabled}
        intensity={dangerIntensity}
        phase={hud.hordeEvent.phase}
      />

      {/* Top Perimeter Clusters */}
      <div className="relative z-10 flex items-start justify-between gap-1.5 sm:gap-2">
        {/* Top-Left: Vitality, Lives, Equipment Levels & Compact Mission */}
        <div className="flex flex-col gap-1 sm:gap-1.5 w-[124px] sm:w-[208px] lg:w-[238px] short:w-[148px] shrink-0">
          <div className="bg-[#141719]/82 sm:bg-[#141719]/90 border border-[#3d372e]/90 rounded-md px-2 py-1 sm:px-3 sm:py-2 short:px-2 short:py-1 shadow-[0_4px_14px_rgba(0,0,0,0.6)]">
            {equippedTitle && (
              <div
                data-testid="hud-equipped-title"
                className="hidden md:flex short:hidden items-center gap-1.5 mb-1 pb-1 border-b border-[#2a2824] text-[10px] font-bold uppercase tracking-[0.12em]"
              >
                <Crown className="w-3 h-3 text-[#f7cf6a] shrink-0" />
                <span className={`truncate ${titleTierColor}`}>{equippedTitle.label}</span>
              </div>
            )}

            {/* Lives Row (overflow-safe for extra lives purchased in Market) */}
            <div className="flex items-center justify-between gap-1 mb-1 pb-0.5 sm:pb-1 border-b border-[#2a2824]">
              <span className="hidden sm:inline short:hidden text-[10px] font-semibold tracking-wider text-[#b5aa98] uppercase">
                {t.livesLabel}
              </span>
              <div
                className="flex items-center gap-0.5 sm:gap-1"
                data-testid="hud-lives"
                aria-label={`${t.livesLabel} ${hud.lives}/${hud.maxLives}`}
              >
                {Array.from({ length: Math.min(5, hud.maxLives) }).map((_, idx) => {
                  const filled = idx < hud.lives;
                  return (
                    <svg
                      key={idx}
                      viewBox="0 0 24 24"
                      className={`w-3 h-3 sm:w-4 sm:h-4 short:w-3 short:h-3 ${filled ? 'text-[#e84855]' : 'text-[#3a352f]'}`}
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  );
                })}
                {hud.maxLives > 5 && (
                  <span className="font-mono-num text-[9px] sm:text-[11px] font-bold text-[#ff8590] ml-0.5">
                    ×{hud.lives}/{hud.maxLives}
                  </span>
                )}
              </div>
              {accountBonus.bonusLevels > 0 && (
                <span className="sm:hidden short:inline font-mono-num text-[9px] font-bold text-[#ffd15c] shrink-0">
                  Lv.{hud.accountLevel}
                </span>
              )}
            </div>

            {/* Health Bar */}
            <div className="flex items-baseline justify-between gap-1 mb-0.5">
              <span className="text-[9px] sm:text-[11px] short:text-[9px] font-semibold tracking-wider text-[#b5aa98] uppercase">
                {t.hpLabel}
              </span>
              <span
                className={`font-mono-num text-[10px] sm:text-xs short:text-[10px] font-bold leading-none ${
                  lowHp ? 'text-[#f25757]' : 'text-[#ede6d8]'
                }`}
                data-testid="hud-hp"
              >
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="relative h-1.5 sm:h-2.5 short:h-1.5 bg-[#241b1b] border border-[#0b0d0e] overflow-hidden mb-1 sm:mb-1.5">
              <div
                className="absolute inset-y-0 left-0 bg-[#f0a254] transition-[width] duration-150"
                style={{ width: `${ghostHpPct}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 ${lowHp ? 'bg-[#e63e3e]' : 'bg-[#c93a3a]'}`}
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {/* Shield Bar */}
            <div className="flex items-baseline justify-between gap-1 mb-0.5">
              <span className="text-[9px] sm:text-[11px] short:text-[9px] font-semibold tracking-wider text-[#9db6cc] uppercase">
                {t.shieldLabel}
              </span>
              <span
                className="font-mono-num text-[10px] sm:text-xs short:text-[10px] font-bold text-[#c7e1f7] leading-none"
                data-testid="hud-shield"
              >
                {hud.shield}/{hud.maxShield}
              </span>
            </div>
            <div className="relative h-1 sm:h-2 short:h-1 bg-[#16202a] border border-[#0b0d0e] overflow-hidden mb-1 sm:mb-1.5">
              <div
                className="absolute inset-y-0 left-0 bg-[#4c94d8]"
                style={{ width: `${shieldPct}%` }}
              />
            </div>

            {/* Active Weapon, Outfit & Compact Upgrade Levels */}
            <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[11px] short:text-[9px] text-[#c7beae] border-t border-[#2a2824] pt-1">
              <span className="font-semibold truncate text-[#e8c682]">
                {hud.weaponName}
                <span className="hidden sm:inline short:hidden">
                  {' '}
                  · Lv{hud.weaponLevels[hud.equippedWeaponId] ?? 1}
                </span>
              </span>
              <span className="font-mono-num text-[#9f9686] shrink-0">
                W{hud.upgrades.weapon}·H{hud.upgrades.health}
                <span className="hidden sm:inline short:hidden">
                  ·S{hud.upgrades.speed}·A{hud.upgrades.shield}
                </span>
              </span>
            </div>
            <div className="hidden sm:flex short:hidden mt-0.5 items-center justify-between gap-2 text-[10px] text-[#8fd9c2]">
              <span className="truncate flex items-center gap-1">
                <Shield className="w-3 h-3 shrink-0" />
                {isTr ? activeOutfit.nameTr : activeOutfit.nameEn} · Lv{activeOutfitLevel}
              </span>
              <span className="font-mono-num text-[#a8c9be] shrink-0">
                +%{Math.round(activeOutfitStats.bonusArmor * 100)}
              </span>
            </div>
            {accountBonus.bonusLevels > 0 && (
              <div
                data-testid="hud-account-level-bonus"
                className="hidden sm:flex short:hidden mt-1 pt-1 border-t border-[#2a2824] items-center justify-between gap-2 text-[10px] text-[#ffd15c]"
              >
                <span className="truncate flex items-center gap-1 font-bold">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  {isTr ? `Avcı Lv.${hud.accountLevel}` : `Hunter Lv.${hud.accountLevel}`}
                </span>
                <span className="font-mono-num text-[#ffe49e] shrink-0">
                  +{accountBonus.bonusMaxHp} {isTr ? 'Can' : 'HP'} · +%{accountBonus.bonusDamagePct}
                </span>
              </div>
            )}

            {(hud.weaponBoostActive ||
              hud.speedBoostActive ||
              hud.protectionActive ||
              hud.hasSuperOrb ||
              hud.hasAllUpgradesMaxed) && (
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5 sm:mt-1 text-[9px] sm:text-[11px] font-semibold">
                {hud.hasAllUpgradesMaxed && (
                  <span
                    data-testid="hud-master-gift"
                    className="bg-gradient-to-r from-[#6ef2ff] via-[#ffd166] to-[#ff85c0] bg-clip-text text-transparent font-bold"
                  >
                    {isTr ? '4/4 USTA GÜÇ' : '4/4 MASTER'}
                  </span>
                )}
                {hud.protectionActive && (
                  <span className="text-[#6ef2ff]" data-testid="hud-protection">
                    {t.superProtection} (-60% · {hud.protectionRemaining}s)
                  </span>
                )}
                {hud.hasSuperOrb && !hud.hasAllUpgradesMaxed && (
                  <span className="bg-gradient-to-r from-[#ff7ab6] via-[#ffe066] to-[#6ef2ff] bg-clip-text text-transparent font-bold">
                    {t.superOrb}
                  </span>
                )}
                {hud.weaponBoostActive && <span className="text-[#f5cb5c]">{t.weaponBoost}</span>}
                {hud.speedBoostActive && <span className="text-[#56cf97]">{t.speedBoost}</span>}
              </div>
            )}
          </div>

          {/* Compact Continuous Mission Live Tracker (Earns TL for Market) */}
          <div
            data-testid="hud-continuous-mission"
            className="rounded-md px-2 py-1 sm:px-2.5 sm:py-1.5 border border-[#32614f]/90 bg-[#111917]/82 sm:bg-[#111917]/90 shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
              <span className="text-[#6ce8b7] shrink-0">
                #{hud.continuousMission.missionIndex + 1}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-num text-[#f5edd8] truncate">
                <span data-testid="hud-mission-progress">
                  {hud.continuousMission.kind === 'no_damage_streak'
                    ? `${hud.continuousMission.progress}${isTr ? 'sn' : 's'}/${hud.continuousMission.target}${isTr ? 'sn' : 's'}`
                    : `${hud.continuousMission.progress}/${hud.continuousMission.target}`}
                </span>
                <span className="text-[#62f0b8] font-bold">
                  +{hud.continuousMission.rewardTl}₺
                </span>
              </span>
            </div>
            <div
              className="hidden sm:block short:hidden mt-0.5 text-[11px] text-[#ded6c6] leading-tight truncate"
              title={isTr ? hud.continuousMission.title : hud.continuousMission.titleEn}
            >
              {isTr ? hud.continuousMission.title : hud.continuousMission.titleEn}
            </div>
            <div className="mt-0.5 sm:mt-1 h-1 sm:h-1.5 bg-[#1c2623] border border-[#0b0d0e] overflow-hidden">
              <div
                className="h-full transition-[width] duration-150 bg-gradient-to-r from-[#289e74] to-[#62f0b8]"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(
                      100,
                      (hud.continuousMission.progress /
                        Math.max(1, hud.continuousMission.target)) *
                        100
                    )
                  )}%`,
                }}
              />
            </div>
            {hud.continuousMission.kind === 'no_damage_streak' && (
              <div
                data-testid="hud-nodamage-status"
                className={`hidden sm:block short:hidden mt-0.5 text-[10px] font-medium ${
                  hud.tookDamageThisRound && hud.continuousMission.progress === 0
                    ? 'text-[#e87a7a]'
                    : 'text-[#6ce0ad]'
                }`}
              >
                {hud.isRestingOnRoof
                  ? isTr
                    ? 'Çatıda duraklatıldı'
                    : 'Paused on roof'
                  : hud.tookDamageThisRound && hud.continuousMission.progress === 0
                    ? isTr
                      ? 'Hasar alındı · Sayaç sıfırlandı'
                      : 'Damage taken · Timer reset'
                    : isTr
                      ? `Hasarsız seri aktif (${hud.continuousMission.progress}sn)`
                      : `No-damage streak active (${hud.continuousMission.progress}s)`}
              </div>
            )}
          </div>
        </div>

        {/* Top-Center: Active Arena, Round Countdown & Boss Bar */}
        <div className="flex flex-col items-center min-w-0">
          <div
            className={`bg-[#141719]/82 sm:bg-[#141719]/90 border px-2.5 py-1 sm:px-4 sm:py-1.5 short:px-2.5 short:py-0.5 rounded-md shadow-[0_4px_14px_rgba(0,0,0,0.6)] text-center ${
              lowTime ? 'border-[#d97b29]' : 'border-[#3d372e]/90'
            }`}
          >
            <div className="flex items-center justify-center gap-1 sm:gap-2 text-[9px] sm:text-[11px] short:text-[9px] font-semibold tracking-wider sm:tracking-widest uppercase text-[#a89e8c]">
              <span data-testid="hud-round" className="shrink-0">
                {t.roundLabel} {hud.round}
              </span>
              <span aria-hidden="true">·</span>
              <span
                data-testid="hud-map-name"
                className="text-[#f2c864] max-w-[74px] sm:max-w-[150px] short:max-w-[96px] truncate"
              >
                {isTr ? hud.mapName : hud.mapNameEn}
              </span>
              <span aria-hidden="true" className="hidden md:inline short:hidden">
                ·
              </span>
              <span className="hidden md:inline short:hidden">
                {t.zoneLabel} {hud.chunksDiscovered}
              </span>
            </div>
            <div
              className={`font-mono-num text-lg sm:text-2xl lg:text-3xl short:text-lg font-bold leading-none mt-0.5 hud-text-shadow ${
                hud.isRestingOnRoof
                  ? 'text-[#6bf2c8]'
                  : lowTime
                    ? 'text-[#f59f3d]'
                    : 'text-[#f5edd8]'
              }`}
              data-testid="hud-timer"
            >
              {formatTimer(hud.timeRemaining)}
            </div>
            {hud.isRestingOnRoof && (
              <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#6bf2c8] mt-0.5 leading-none">
                {t.restingPaused}
              </div>
            )}
            {!hud.isRestingOnRoof && hud.lifestealActive && (
              <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#f26b6b] mt-0.5 leading-none">
                {t.lifestealWarning}
              </div>
            )}
            {!hud.isRestingOnRoof && hud.biomeSystemStatus && (
              <div
                data-testid="hud-biome-status"
                data-biome-system={hud.biomeSystemStatus.system}
                style={{ color: hud.biomeSystemStatus.accentColor }}
                className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider mt-0.5 leading-none hud-text-shadow truncate max-w-[230px] sm:max-w-[300px]"
              >
                {isTr
                  ? (hud.biomeSystemStatus.activeBuffTr ?? hud.biomeSystemStatus.labelTr)
                  : (hud.biomeSystemStatus.activeBuffEn ?? hud.biomeSystemStatus.labelEn)}
              </div>
            )}
          </div>

          {/* Periodic Zombie Horde Warning / Active Surge Banner (desktop/tablet; compact live counter covers mobile cleanly) */}
          {(hud.hordeEvent.phase === 'warning' || hud.hordeEvent.phase === 'active') && (
            <div
              data-testid="hud-horde-banner"
              data-horde-phase={hud.hordeEvent.phase}
              className={`hidden md:block short:hidden mt-1.5 w-[280px] lg:w-[336px] rounded-md px-3 py-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.82)] border-2 ${
                hud.hordeEvent.phase === 'active'
                  ? 'bg-[#260e0d]/95 border-[#ff4d3d]'
                  : 'bg-[#24170c]/95 border-[#f29e38]'
              }`}
              role="status"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-display text-xs sm:text-sm font-bold tracking-wider uppercase flex items-center gap-1.5 ${
                    hud.hordeEvent.phase === 'active' ? 'text-[#ff7866]' : 'text-[#ffc061]'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  {hud.hordeEvent.phase === 'active'
                    ? isTr
                      ? `ZOMBİ SÜRÜSÜ #${hud.hordeEvent.waveNumber}`
                      : `ZOMBIE HORDE #${hud.hordeEvent.waveNumber}`
                    : isTr
                      ? `SÜRÜ YAKLAŞIYOR #${hud.hordeEvent.waveNumber}`
                      : `HORDE INCOMING #${hud.hordeEvent.waveNumber}`}
                </span>
                <span
                  data-testid="hud-horde-timer"
                  className="font-mono-num text-xs sm:text-sm font-bold text-[#fff3e0]"
                >
                  {Math.ceil(hud.hordeEvent.timeRemaining)}
                  {isTr ? 'sn' : 's'}
                </span>
              </div>
              <div className="relative h-2 mt-1 bg-[#140a0a] border border-[#0b0d0e] overflow-hidden">
                <div
                  className={`absolute inset-y-0 left-0 transition-[width] duration-150 ${
                    hud.hordeEvent.phase === 'active'
                      ? 'bg-gradient-to-r from-[#d93626] via-[#ff6b3d] to-[#ffc247]'
                      : 'bg-gradient-to-r from-[#cc7a1f] to-[#ffd166]'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        (hud.hordeEvent.timeRemaining / Math.max(0.1, hud.hordeEvent.totalDuration)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px]">
                <span className="text-[#f0c7bd] truncate">
                  {hud.hordeEvent.phase === 'active'
                    ? isTr
                      ? `Yoğunluk %${dangerPct} · Hayatta kal`
                      : `Density ${dangerPct}% · Survive`
                    : isTr
                      ? 'Hazırlan — yoğun zombi dalgası geliyor'
                      : 'Brace yourself — swarm inbound'}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num font-bold text-[#ffd15c] shrink-0">
                  <Coins className="w-3 h-3 shrink-0" />+{hud.hordeEvent.estimatedRewardCoins}{' '}
                  {isTr ? 'Altın' : 'Gold'}
                </span>
              </div>
            </div>
          )}

          {hud.hordeAlertToast && (
            <div
              key={hud.hordeAlertToast.id}
              data-testid="hud-horde-alert-toast"
              data-alert-kind={hud.hordeAlertToast.kind}
              role="alert"
              aria-live="assertive"
              className={`animate-horde-toast-in fixed left-1/2 -translate-x-1/2 top-[60px] short:top-[50px] z-30 md:static md:left-auto md:translate-x-0 md:top-auto md:relative mt-0 md:mt-2 w-[min(276px,calc(100vw-24px))] sm:w-[340px] overflow-hidden rounded-md border px-2.5 py-1.5 sm:px-3.5 sm:py-2 ${
                hud.hordeAlertToast.kind === 'started'
                  ? 'bg-gradient-to-r from-[#2e0b0b]/94 via-[#230c0c]/94 to-[#2c120b]/94 border-[#ff4838]'
                  : 'bg-gradient-to-r from-[#2b1708]/94 via-[#211309]/94 to-[#2b100b]/94 border-[#ff9d36]'
              }`}
            >
              <div className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md border flex items-center justify-center shrink-0 ${
                    hud.hordeAlertToast.kind === 'started'
                      ? 'bg-[#4a1210] border-[#ff6b5c] text-[#ff8475]'
                      : 'bg-[#45240b] border-[#ffb85c] text-[#ffc970]'
                  }`}
                >
                  {hud.hordeAlertToast.kind === 'started' ? (
                    <Flame className="w-4 h-4 animate-pulse" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 animate-pulse" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`font-display text-xs sm:text-sm font-bold tracking-wider uppercase leading-tight truncate ${
                        hud.hordeAlertToast.kind === 'started'
                          ? 'text-[#ff7a6b]'
                          : 'text-[#ffc466]'
                      }`}
                    >
                      {hud.hordeAlertToast.kind === 'started'
                        ? isTr
                          ? `SÜRÜ #${hud.hordeAlertToast.waveNumber} BAŞLADI!`
                          : `HORDE #${hud.hordeAlertToast.waveNumber} STARTED!`
                        : isTr
                          ? `SÜRÜ #${hud.hordeAlertToast.waveNumber} GELİYOR!`
                          : `HORDE #${hud.hordeAlertToast.waveNumber} INBOUND!`}
                    </span>
                    <span className="font-mono-num text-[10px] font-bold text-[#ffd15c] shrink-0">
                      +{hud.hordeAlertToast.rewardCoins} {isTr ? 'Altın' : 'Gold'}
                    </span>
                  </div>
                  <div className="hidden sm:block short:hidden mt-0.5 text-[11px] text-[#f2dfd6] leading-snug truncate">
                    {hud.hordeAlertToast.kind === 'started'
                      ? isTr
                        ? `Anlık +${hud.hordeAlertToast.burstCount} zombi bastırdı · Hayatta kal`
                        : `Instant +${hud.hordeAlertToast.burstCount} swarm rush · Survive`
                      : isTr
                        ? 'Zombi yoğunluğu hızla artıyor'
                        : 'Zombie density surging fast'}
                  </div>
                </div>
              </div>

              {/* Draining dynamic urgency underline */}
              <div className="absolute inset-x-0 bottom-0 h-[2px] bg-black/45">
                <div
                  className={`h-full animate-horde-drain ${
                    hud.hordeAlertToast.kind === 'started'
                      ? 'bg-gradient-to-r from-[#ff453a] via-[#ff8a3d] to-[#ffd15c]'
                      : 'bg-gradient-to-r from-[#ff9f1c] to-[#ffe066]'
                  }`}
                  style={
                    {
                      '--horde-toast-dur':
                        hud.hordeAlertToast.kind === 'started' ? '3.8s' : '3.0s',
                    } as React.CSSProperties
                  }
                />
              </div>
            </div>
          )}

          {hud.hordeToast && (
            <div
              key={hud.hordeToast.id}
              data-testid="hud-horde-reward-toast"
              className="mt-1 sm:mt-2 bg-[#231b0e]/94 border border-[#f2c14e] px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-md shadow-[0_8px_22px_rgba(0,0,0,0.82)] flex items-center gap-2 max-w-[230px] sm:max-w-[350px]"
              role="status"
            >
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded bg-[#3b2c12] border border-[#ffd466] flex items-center justify-center text-[#ffd466] shrink-0">
                <Coins className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-bold tracking-wide text-[#ffd966] leading-tight truncate">
                  {isTr
                    ? `SÜRÜ #${hud.hordeToast.waveNumber} ATLATILDI!`
                    : `HORDE #${hud.hordeToast.waveNumber} SURVIVED!`}
                </div>
                <div className="text-[10px] sm:text-xs text-[#f5ebd6] leading-tight truncate">
                  <strong className="font-mono-num text-[#ffd15c]">
                    +{hud.hordeToast.rewardCoins} {isTr ? 'Altın' : 'Gold'}
                  </strong>{' '}
                  ·{' '}
                  <span className="font-mono-num text-[#a8e8c8]">
                    +{hud.hordeToast.bonusScore}P
                  </span>
                </div>
              </div>
            </div>
          )}

          {hud.isBossRound && !hud.bossDefeated && hud.bossMaxHp > 0 && (
            <div
              className="mt-1 sm:mt-1.5 w-[176px] sm:w-[296px] short:w-[204px] bg-[#1a1016]/90 border border-[#b8326a] rounded-md px-2 py-1 sm:px-3 sm:py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.72)]"
              data-testid="boss-health-bar"
            >
              <div className="flex items-baseline justify-between gap-1.5">
                <span className="font-display text-[10px] sm:text-sm font-bold tracking-wider uppercase text-[#ff70ab] truncate">
                  {hud.bossName ?? t.bossMainLabel}
                  {hud.bossTier > 0 ? ` S${hud.bossTier}` : ''}
                </span>
                <span className="font-mono-num text-[9px] sm:text-[11px] font-bold text-[#ffd7e7] shrink-0">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="relative h-1.5 sm:h-2.5 mt-0.5 sm:mt-1 bg-[#29121d] border border-[#0b0d0e] overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#d92662] to-[#ff6b9e] transition-[width] duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                  }}
                />
              </div>
              <div className="hidden sm:flex short:hidden mt-0.5 items-center justify-between gap-2 text-[10px] text-[#e0b8c9]">
                <span>{t.bossObjective}</span>
                {hud.bossArmorPct > 0 && (
                  <span className="font-mono-num font-bold text-[#ffb0d0]">
                    {t.bossArmor} %{hud.bossArmorPct}
                  </span>
                )}
              </div>
            </div>
          )}

          {hud.nearestChestAngle !== null &&
            hud.nearestChestDist !== null &&
            hud.nearestChestDist > 180 &&
            hud.nearestChestDist < 950 && (
              <div className="mt-1 flex items-center gap-1 bg-[#181611]/82 border border-[#614e2a] px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-semibold text-[#f2c864]">
                <ChestIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.chestLabel}</span>
                <span
                  aria-hidden="true"
                  className="inline-block text-[11px] font-bold leading-none"
                  style={{ transform: `rotate(${hud.nearestChestAngle}rad)` }}
                >
                  →
                </span>
                <span className="font-mono-num text-[#d1b470]">
                  {Math.round(hud.nearestChestDist / 16)}m
                </span>
              </div>
            )}

          {hud.chestToast && (
            <div
              key={hud.chestToast.id}
              className="mt-1 sm:mt-2 bg-[#1a1711]/94 border border-[#c99738] px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-md shadow-[0_6px_18px_rgba(0,0,0,0.75)] flex items-center gap-2 max-w-[220px] sm:max-w-[310px]"
              role="status"
            >
              <UpgradeIcon type={hud.chestToast.type} className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-bold tracking-wide text-[#f7cf6a] leading-tight truncate">
                  {hud.chestToast.title}
                </div>
                <div className="text-[10px] sm:text-xs text-[#dfd5c3] leading-tight truncate">
                  {hud.chestToast.detail}
                </div>
              </div>
            </div>
          )}

          {hud.missionToast && (
            <div
              key={hud.missionToast.id}
              data-testid="continuous-mission-toast"
              className="mt-1 sm:mt-2 bg-[#12241d]/94 border border-[#52d6a0] px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-md shadow-[0_8px_22px_rgba(0,0,0,0.78)] flex items-center gap-2 max-w-[236px] sm:max-w-[340px]"
              role="status"
            >
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded bg-[#183b2e] border border-[#62f0b8] flex items-center justify-center font-mono-num text-xs sm:text-sm font-bold text-[#62f0b8] shrink-0">
                ₺
              </div>
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-bold tracking-wide text-[#70f2bc] leading-tight truncate">
                  {isTr ? 'GÖREV TAMAMLANDI!' : 'MISSION COMPLETE!'}
                </div>
                <div className="text-[10px] sm:text-xs text-[#e6f7ef] leading-tight truncate">
                  {hud.missionToast.title} ·{' '}
                  <strong className="font-mono-num text-[#62f0b8]">
                    +{hud.missionToast.rewardTl}₺
                  </strong>
                </div>
              </div>
            </div>
          )}

          {hud.achievementToast && (
            <div
              key={hud.achievementToast.id}
              data-testid="achievement-unlock-toast"
              className="mt-1 sm:mt-2 bg-[#1d1811]/94 border border-[#e0ab43] px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-md shadow-[0_8px_24px_rgba(0,0,0,0.82)] flex items-center gap-2 max-w-[244px] sm:max-w-[360px]"
              role="status"
            >
              <MedalEmblem tier={hud.achievementToast.tier} unlocked className="w-7 h-7 sm:w-9 sm:h-9 shrink-0" />
              <div className="min-w-0">
                <div className="font-display text-xs sm:text-sm font-bold tracking-wide text-[#ffd966] leading-tight truncate">
                  {isTr ? hud.achievementToast.nameTr : hud.achievementToast.nameEn}
                </div>
                <div className="text-[10px] sm:text-xs text-[#f0e5d1] leading-tight truncate">
                  <strong className="text-[#ffe294]">
                    {isTr ? hud.achievementToast.titleTr : hud.achievementToast.titleEn}
                  </strong>{' '}
                  ·{' '}
                  <strong className="font-mono-num text-[#62f0b8]">
                    +{hud.achievementToast.rewardTl}₺
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Score, Coins, Utility Controls & Tactical Minimap */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-start gap-1 sm:gap-2">
            <div className="bg-[#141719]/82 sm:bg-[#141719]/90 border border-[#3d372e]/90 rounded-md px-2 py-1 sm:px-3 sm:py-1.5 short:px-2 short:py-0.5 shadow-[0_4px_14px_rgba(0,0,0,0.6)] text-right">
              <div className="flex items-baseline justify-end gap-1.5">
                <span className="hidden sm:inline short:hidden text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#a89e8c] uppercase">
                  {t.scoreLabel}
                </span>
                <span
                  className="font-mono-num text-sm sm:text-lg lg:text-xl short:text-sm font-bold text-[#f5edd8] leading-none"
                  data-testid="hud-score"
                >
                  {hud.score}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1 mt-0.5 sm:mt-1">
                <CoinIcon className="w-3 h-3 sm:w-4 sm:h-4 short:w-3 short:h-3 shrink-0" />
                <span
                  className="font-mono-num text-xs sm:text-base short:text-xs font-bold text-[#f5c851] leading-none"
                  data-testid="hud-coins"
                >
                  {hud.coins}
                </span>
              </div>
              {hud.combo >= 2 && (
                <div className="text-[9px] sm:text-[11px] font-bold text-[#e88a3c] font-mono-num mt-0.5 leading-none">
                  x{hud.combo}
                </div>
              )}
            </div>

            <div className="flex flex-row gap-1 sm:gap-1.5 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={hud.muted ? t.unmuteLabel : t.muteLabel}
                title={hud.muted ? t.unmuteLabel : t.muteLabel}
                className="w-9 h-9 sm:w-10 sm:h-10 short:w-8 short:h-8 flex items-center justify-center rounded-md bg-[#141719]/85 border border-[#3d372e] text-[#d6cbb8] hover:border-[#7d6c52] hover:text-white active:scale-95 transition-transform cursor-pointer"
              >
                <SoundIcon muted={hud.muted} className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePause();
                }}
                aria-label={t.pauseLabel}
                title={t.pauseLabel}
                className="w-9 h-9 sm:w-10 sm:h-10 short:w-8 short:h-8 flex items-center justify-center rounded-md bg-[#141719]/85 border border-[#3d372e] text-[#d6cbb8] hover:border-[#7d6c52] hover:text-white active:scale-95 transition-transform cursor-pointer"
              >
                <PauseIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>

          <div
            className="hidden md:block short:hidden relative w-[82px] h-[82px] rounded-full bg-[#121517]/88 border border-[#453e34] overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
            aria-hidden="true"
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full border border-[#2c332c]" />
            </div>
            <div className="absolute inset-x-0 top-1/2 h-px bg-[#262c27]" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-[#262c27]" />

            {hud.minimapObstacles.map((o, idx) => (
              <div
                key={idx}
                className={`absolute ${o.isSafeHouse ? 'bg-[#36bd97]' : 'bg-[#3a3f42]'}`}
                style={{
                  left: `${(0.5 + o.dx * 0.48) * 100}%`,
                  top: `${(0.5 + o.dy * 0.48) * 100}%`,
                  width: `${Math.max(3, o.w * 48)}%`,
                  height: `${Math.max(3, o.h * 48)}%`,
                }}
              />
            ))}

            {hud.minimapBlips.map((b, idx) => (
              <div
                key={idx}
                className={`absolute rounded-full -translate-x-1/2 -translate-y-1/2 ${
                  b.kind === 'chrono_watch'
                    ? 'w-2.5 h-2.5 bg-[#4eeeff] ring-2 ring-[#ffffff]/90 animate-pulse'
                    : b.kind === 'boss'
                      ? 'w-3 h-3 bg-[#ff3d8b] ring-2 ring-[#ffd166]'
                      : b.kind === 'vehicle'
                        ? 'w-2.5 h-1.5 bg-[#f2b84b] rounded-[2px] ring-1 ring-[#fff1c2]/80'
                        : b.kind === 'chest'
                          ? 'w-2 h-2 bg-[#f7cb52]'
                          : b.kind === 'material'
                            ? 'w-1.5 h-1.5 bg-[#6ae2f0]'
                            : b.kind === 'safehouse'
                              ? 'w-2.5 h-2.5 bg-[#4be8bc] rounded-xs'
                              : b.kind === 'brute'
                                ? 'w-2.5 h-2.5 bg-[#f28c28] ring-1 ring-[#fff0c2]/70'
                                : b.kind === 'spitter'
                                  ? 'w-2 h-2 bg-[#7be04a]'
                                  : b.kind === 'runner'
                                    ? 'w-1.5 h-1.5 bg-[#ff5272]'
                                    : 'w-1.5 h-1.5 bg-[#d94444]'
                }`}
                style={{
                  left: `${(0.5 + b.dx * 0.46) * 100}%`,
                  top: `${(0.5 + b.dy * 0.46) * 100}%`,
                }}
              />
            ))}

            <div className="absolute left-1/2 top-1/2 w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7be08f]" />
          </div>

          {/* Dynamic Live 'Zombi Sürüsü' Countdown & Estimated Extra Gold Counter Panel */}
          {(hud.hordeEvent.phase === 'warning' || hud.hordeEvent.phase === 'active') && (() => {
            const isActiveHorde = hud.hordeEvent.phase === 'active';
            const ringRadius = 15;
            const ringCircumference = 2 * Math.PI * ringRadius;
            const remainingRatio = Math.max(
              0,
              Math.min(
                1,
                hud.hordeEvent.timeRemaining / Math.max(0.1, hud.hordeEvent.totalDuration)
              )
            );
            const ringOffset = ringCircumference * (1 - remainingRatio);
            const remainingText = formatHordeLiveSeconds(hud.hordeEvent.timeRemaining);
            const survivedText = formatHordeLiveSeconds(hud.hordeEvent.survivedSeconds);
            const urgentCountdown = isActiveHorde && hud.hordeEvent.timeRemaining <= 5;
            const liveExtraGold = hud.hordeEvent.estimatedRewardCoins;
            const bonusDeltaGold = Math.max(0, liveExtraGold - hud.hordeEvent.rewardCoins);

            return (
              <section
                key={`horde-panel-${hud.hordeEvent.waveNumber}-${hud.hordeEvent.phase}`}
                data-testid="hud-horde-live-counter"
                data-horde-phase={hud.hordeEvent.phase}
                data-survived-sec={hud.hordeEvent.survivedSeconds.toFixed(1)}
                data-remaining-sec={hud.hordeEvent.timeRemaining.toFixed(1)}
                data-estimated-gold={liveExtraGold}
                data-base-gold={hud.hordeEvent.rewardCoins}
                data-horde-kills={hud.hordeEvent.hordeKills}
                data-reward-coins={liveExtraGold}
                data-bonus-score={hud.hordeEvent.bonusScore}
                role="status"
                aria-live="polite"
                aria-label={
                  isTr
                    ? `Zombi Sürüsü #${hud.hordeEvent.waveNumber}, kalan süre ${remainingText} saniye, tahmini ekstra altın ödülü +${liveExtraGold} Altın`
                    : `Zombie Horde #${hud.hordeEvent.waveNumber}, remaining time ${remainingText} seconds, estimated extra gold reward +${liveExtraGold} Gold`
                }
                className={`animate-horde-panel-in fixed right-1.5 top-[58px] short:top-[50px] z-20 md:static md:right-auto md:top-auto w-[124px] sm:w-[208px] short:w-[138px] rounded-md px-2 sm:px-3 py-1.5 sm:py-2 border shadow-[0_6px_18px_rgba(0,0,0,0.72)] ${
                  isActiveHorde
                    ? urgentCountdown
                      ? 'bg-[#220e0d]/92 border-[#ff5f45]'
                      : 'bg-[#1a1010]/90 border-[#e84b3c]'
                    : 'bg-[#1b150e]/90 border-[#e59b38]'
                }`}
              >
                {/* Header: Event Title + Explicit Text Phase */}
                <div className="flex items-center justify-between gap-1 pb-1 border-b border-[#342320]">
                  <span
                    className={`font-display text-[10px] sm:text-xs font-bold tracking-wider uppercase inline-flex items-center gap-1 truncate ${
                      isActiveHorde ? 'text-[#ff7e6b]' : 'text-[#ffc866]'
                    }`}
                  >
                    <Flame className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {isTr
                        ? `Sürü #${hud.hordeEvent.waveNumber}`
                        : `Horde #${hud.hordeEvent.waveNumber}`}
                    </span>
                  </span>
                  <span
                    className={`text-[8px] sm:text-[9px] font-mono-num font-bold uppercase tracking-wider shrink-0 ${
                      isActiveHorde ? 'text-[#ffd0c7]' : 'text-[#ffe1ad]'
                    }`}
                  >
                    {isActiveHorde
                      ? isTr
                        ? 'Aktif'
                        : 'Live'
                      : isTr
                        ? 'Yakın'
                        : 'Soon'}
                  </span>
                </div>

                {/* Primary Live Countdown: Remaining Time + Circular Draining Ring */}
                <div className="mt-1 flex items-center gap-1.5 sm:gap-2.5">
                  <div className="relative w-7 h-7 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center">
                    <svg
                      viewBox="0 0 38 38"
                      className="w-7 h-7 sm:w-9 sm:h-9 -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="19"
                        cy="19"
                        r={ringRadius}
                        fill="rgba(12, 9, 9, 0.88)"
                        stroke={isActiveHorde ? 'rgba(255, 110, 92, 0.24)' : 'rgba(245, 178, 72, 0.24)'}
                        strokeWidth="3.2"
                      />
                      <circle
                        cx="19"
                        cy="19"
                        r={ringRadius}
                        fill="none"
                        stroke={isActiveHorde ? (urgentCountdown ? '#ffaa44' : '#ff5a42') : '#f5b84c'}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference.toFixed(2)}
                        strokeDashoffset={ringOffset.toFixed(2)}
                      />
                    </svg>
                    <span className="absolute font-mono-num tabular-nums text-[9px] sm:text-[10px] font-bold text-[#fff2df] leading-none">
                      {Math.ceil(hud.hordeEvent.timeRemaining)}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="hidden sm:block short:hidden text-[10px] font-semibold text-[#c9b7ad] leading-none">
                      {isActiveHorde
                        ? isTr
                          ? 'Kalan Süre'
                          : 'Time Left'
                        : isTr
                          ? 'Başlamaya'
                          : 'Starts In'}
                    </div>
                    <div
                      data-testid="hud-horde-remaining-time"
                      className={`sm:mt-1 flex items-baseline gap-0.5 font-mono-num tabular-nums leading-none ${
                        urgentCountdown
                          ? 'text-[#ffd06b]'
                          : isActiveHorde
                            ? 'text-[#fff4e3]'
                            : 'text-[#ffd470]'
                      }`}
                    >
                      <span className="text-sm sm:text-lg font-bold">{remainingText}</span>
                      <span className="text-[9px] sm:text-[10px] font-semibold text-[#c4b1a6]">
                        {isTr ? 'sn' : 's'}
                      </span>
                    </div>
                    {isActiveHorde && (
                      <div
                        data-testid="hud-horde-survival-time"
                        className="hidden sm:block short:hidden mt-0.5 text-[10px] font-mono-num tabular-nums text-[#d8bfb5] leading-none truncate"
                      >
                        {isTr ? `Geçen ${survivedText}sn` : `Survived ${survivedText}s`}
                        {dangerPct > 0 ? ` · %${dangerPct}` : ''}
                      </div>
                    )}
                  </div>
                </div>

                {/* Compositor-Driven Draining Countdown Bar */}
                <div className="mt-1 h-1 sm:h-1.5 w-full bg-[#120b0b] border border-[#09090a] overflow-hidden">
                  <div
                    className={`h-full w-full origin-left transition-transform duration-100 ${
                      isActiveHorde
                        ? 'bg-gradient-to-r from-[#d93626] via-[#ff6a3d] to-[#ffc84d]'
                        : 'bg-gradient-to-r from-[#cc7a1f] to-[#ffd166]'
                    }`}
                    style={{ transform: `scaleX(${remainingRatio.toFixed(3)})` }}
                  />
                </div>

                {/* Live Estimated Extra Gold Reward Section */}
                <div
                  data-testid="hud-horde-live-reward"
                  className="mt-1 pt-1 border-t border-[#342320]"
                >
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-[9px] sm:text-[10px] font-semibold text-[#c7bba8] leading-tight truncate">
                      {isTr ? 'Ödül' : 'Reward'}
                    </span>
                    <span
                      data-testid="hud-horde-estimated-gold"
                      className="inline-flex items-center gap-0.5 font-mono-num tabular-nums text-[11px] sm:text-sm font-bold text-[#ffd15c] leading-none whitespace-nowrap"
                    >
                      <Coins className="w-3 h-3 text-[#ffd15c] shrink-0" />
                      +{liveExtraGold}
                    </span>
                  </div>
                  <div className="hidden sm:flex short:hidden mt-0.5 items-center justify-between gap-1.5 text-[10px] font-mono-num tabular-nums text-[#a89b8d] leading-none">
                    <span className="truncate">
                      {isActiveHorde && bonusDeltaGold > 0
                        ? isTr
                          ? `+${bonusDeltaGold} bonus · ${hud.hordeEvent.hordeKills} leş`
                          : `+${bonusDeltaGold} bonus · ${hud.hordeEvent.hordeKills} kills`
                        : isTr
                          ? 'Hayatta kalınca kazanılır'
                          : 'Paid on survival'}
                    </span>
                    <span className="text-[#8fe8be] font-semibold shrink-0">
                      +{hud.hordeEvent.bonusScore}P
                    </span>
                  </div>
                </div>
              </section>
            );
          })()}
        </div>
      </div>

      {/* Contextual Vehicle Driving Fuel Panel / Entry Prompt */}
      {(hud.inVehicle || (hud.nearVehicle && !hud.isRestingOnRoof)) && (
        <div
          className="pointer-events-auto absolute bottom-[96px] md:bottom-5 short:bottom-[82px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 z-20"
          data-testid="vehicle-hud"
        >
          {hud.inVehicle && (
            <div className="w-[188px] sm:w-[270px] bg-[#161718]/90 border border-[#d69e3a] rounded-md px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-[0_6px_18px_rgba(0,0,0,0.72)]">
              <div className="flex items-baseline justify-between gap-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
                <span className="text-[#f7cf6a] truncate">
                  {hud.vehicleName ?? t.fuelRamMode}
                  {hud.vehicleHasTurret ? ' · TARET' : ''}
                </span>
                <span
                  className={`font-mono-num shrink-0 ${
                    hud.vehicleFuel <= 25 ? 'text-[#ff5959]' : 'text-[#fff0c7]'
                  }`}
                  data-testid="hud-vehicle-fuel"
                >
                  %{Math.ceil((hud.vehicleFuel / Math.max(1, hud.vehicleMaxFuel)) * 100)}
                </span>
              </div>
              <div className="relative h-2 mt-1 bg-[#261f16] border border-[#0b0d0e] overflow-hidden">
                <div
                  className={`absolute inset-y-0 left-0 transition-[width] duration-100 ${
                    hud.vehicleFuel <= 25 ? 'bg-[#e64545]' : 'bg-gradient-to-r from-[#d98a2b] to-[#f7cf6a]'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, (hud.vehicleFuel / Math.max(1, hud.vehicleMaxFuel)) * 100)
                    )}%`,
                  }}
                />
              </div>
              <div className="mt-0.5 sm:mt-1 flex items-center justify-between text-[9px] sm:text-[10px] text-[#c7beae]">
                <span className="hidden sm:inline">{t.driveHint}</span>
                <span className="font-mono-num font-bold text-[#f2d08a] ml-auto">
                  {hud.vehicleSpeedKmh} km/h
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            tabIndex={-1}
            data-testid="toggle-vehicle"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleVehicle();
            }}
            className="min-h-[36px] sm:min-h-[42px] px-3.5 sm:px-5 py-1 sm:py-2 rounded-md bg-[#87591d] hover:bg-[#a16c24] active:scale-[0.98] border border-[#f5c851] text-[#fff6dd] font-display text-sm sm:text-lg font-bold tracking-wider uppercase shadow-[0_6px_18px_rgba(0,0,0,0.7)] transition-all cursor-pointer whitespace-nowrap"
          >
            {hud.inVehicle ? t.exitVehicle : t.enterVehicle}
          </button>
        </div>
      )}

      {/* Contextual Safe-House Rooftop Rest Prompt */}
      {!hud.inVehicle && !hud.nearVehicle && !hud.houseInterior && (hud.nearSafeHouse || hud.isRestingOnRoof) && (
        <div className="pointer-events-auto absolute bottom-[96px] md:bottom-5 short:bottom-[82px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 z-20">
          {hud.isRestingOnRoof && (
            <div className="bg-[#102922]/92 border border-[#45cca4] px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-md text-[10px] sm:text-xs font-semibold text-[#c4ffed] shadow-[0_6px_18px_rgba(0,0,0,0.68)] text-center max-w-[260px] sm:max-w-none truncate">
              {t.roofRestBanner}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hud.isRestingOnRoof && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="enter-house-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onEnterHouse();
                }}
                className="min-h-[36px] sm:min-h-[42px] px-3.5 sm:px-5 py-1 sm:py-2 rounded-md bg-gradient-to-r from-[#b87324] to-[#965818] hover:from-[#cc812b] hover:to-[#ab651c] active:scale-[0.98] border border-[#f5c85c] text-[#fff6e2] font-display text-sm sm:text-lg font-bold tracking-wider uppercase shadow-[0_6px_18px_rgba(0,0,0,0.7)] transition-all cursor-pointer whitespace-nowrap"
              >
                {t.enterHouse}
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              data-testid="toggle-roof-rest"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleRoofRest();
              }}
              className="min-h-[36px] sm:min-h-[42px] px-3.5 sm:px-5 py-1 sm:py-2 rounded-md bg-[#1f755d] hover:bg-[#278f72] active:scale-[0.98] border border-[#6be8c3] text-[#f2fffb] font-display text-sm sm:text-lg font-bold tracking-wider uppercase shadow-[0_6px_18px_rgba(0,0,0,0.7)] transition-all cursor-pointer whitespace-nowrap"
            >
              {hud.isRestingOnRoof ? t.leaveRoof : t.climbRoof}
            </button>
          </div>
        </div>
      )}

      {/* Barricade Placement Mode Banner (Web click / Android touch-to-place cue) */}
      {hud.barricadePlacementMode && !hud.houseInterior && !hud.isRestingOnRoof && !hud.inVehicle && (
        <div
          data-testid="barricade-mode-banner"
          className="pointer-events-auto absolute bottom-[96px] md:bottom-20 short:bottom-[82px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-[#0d2833]/94 border border-[#72ebff] rounded-md px-2.5 sm:px-3.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.75),0_0_18px_rgba(88,232,255,0.3)] max-w-[92vw]"
        >
          <span className="inline-block w-2 h-2 rounded-full bg-[#72ebff] animate-pulse shrink-0" />
          <span className="text-[11px] sm:text-xs font-semibold text-[#e6fbff] leading-tight">
            <span className="sm:hidden">
              {isTr
                ? 'Barikat koymak istediğin yere dokun'
                : 'Tap map to place barricade'}
            </span>
            <span className="hidden sm:inline">
              {isTr
                ? 'Barikat için haritada tıkla · R: Döndür · Sağ Tık/ESC: İptal'
                : 'Click map to place barricade · R: Rotate · Right-Click/ESC: Cancel'}
            </span>
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="cancel-barricade-mode"
            onClick={(e) => {
              e.currentTarget.blur();
              onPlaceBarricade();
            }}
            className="px-2 py-0.5 rounded bg-[#233942] hover:bg-[#2f4c58] border border-[#72ebff]/60 text-[10px] sm:text-xs font-bold text-[#d8f9ff] cursor-pointer shrink-0"
          >
            {isTr ? 'İptal' : 'Cancel'}
          </button>
        </div>
      )}

      {/* Bottom Controls: Touch Joystick + Weapon Quick-Switch + Chrono Watch + Action Buttons */}
      <div className="flex items-end justify-between gap-1.5 sm:gap-2 pb-0.5 sm:pb-2 px-0.5 sm:px-2">
        <div className="flex items-end gap-2">
          <VirtualJoystick
            onMove={onTouchMove}
            disabled={hud.timeFrozen || Boolean(hud.houseInterior) || hud.barricadePlacementMode}
          />

          {/* Desktop/Tablet In-Game Weapon Hotbar + Arsenal Button */}
          <div className="hidden md:flex short:hidden items-center gap-1.5 pointer-events-auto bg-[#121518]/90 border border-[#3d372e] rounded-md p-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
            {ownedWeapons.slice(0, 6).map((w) => {
              const active = hud.equippedWeaponId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`hud-weapon-slot-${w.id}`}
                  title={`${isTr ? w.nameTr : w.nameEn} (${w.index === 9 ? '0' : w.index + 1})`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onEquipWeapon(w.id);
                  }}
                  className={`relative w-12 h-11 rounded border flex items-center justify-center overflow-hidden transition-all cursor-pointer ${
                    active
                      ? 'bg-[#2a2117] border-[#f09e54] shadow-[0_0_10px_rgba(240,158,84,0.45)]'
                      : 'bg-[#171b1f] border-[#33302b] hover:border-[#6e6252]'
                  }`}
                >
                  <img
                    src={w.imageUrl}
                    alt={isTr ? w.nameTr : w.nameEn}
                    className="w-10 h-9 object-contain"
                    draggable={false}
                  />
                  <span className="absolute top-0.5 left-1 font-mono-num text-[9px] font-bold text-[#d4a359]">
                    {w.index === 9 ? '0' : w.index + 1}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-open-arsenal-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenArsenal('weapons');
              }}
              className="h-11 px-2.5 rounded bg-[#23272c] hover:bg-[#2f353d] border border-[#594b38] text-[#f2e8d8] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#f2b35e]" />
              <span>{isTr ? 'Silah & Kıyafet' : 'Arsenal'}</span>
            </button>
          </div>
        </div>

        <div className="ml-auto flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto">
          {/* Chrono Watch ("Zaman Saati") Freeze / 4/4 Master Auto-Sweep Button */}
          {hud.timeWatchCharges > 0 && !hud.isRestingOnRoof && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-time-freeze-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onActivateTimeFreeze();
              }}
              className={`min-h-[34px] sm:min-h-[42px] px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-md hover:brightness-115 active:scale-[0.98] inline-flex items-center gap-1.5 cursor-pointer transition-all whitespace-nowrap ${
                hud.hasAllUpgradesMaxed
                  ? 'bg-gradient-to-r from-[#124d66] via-[#5e3d12] to-[#124d66] border border-[#ffd166] text-[#fff8dc] shadow-[0_0_18px_rgba(255,209,102,0.5)]'
                  : 'bg-gradient-to-r from-[#0e425c] via-[#135c7d] to-[#0e425c] border border-[#6bf0ff] text-[#ebfcff] shadow-[0_0_16px_rgba(74,232,255,0.45)]'
              }`}
            >
              <img
                src={CHRONO_WATCH_IMAGE}
                alt="Zaman Saati"
                className="w-5 h-5 sm:w-6 sm:h-6 object-contain shrink-0"
                draggable={false}
              />
              <span className="font-display text-xs sm:text-base font-bold tracking-wider uppercase">
                <span className="sm:hidden">
                  {hud.hasAllUpgradesMaxed
                    ? isTr
                      ? 'Toplu Tara'
                      : 'Sweep'
                    : isTr
                      ? 'Dondur'
                      : 'Freeze'}
                </span>
                <span className="hidden sm:inline">
                  {hud.hasAllUpgradesMaxed
                    ? isTr
                      ? 'Toplu Tara (T)'
                      : 'Auto-Sweep (T)'
                    : isTr
                      ? 'Zamanı Dondur (T)'
                      : 'Freeze Time (T)'}
                </span>
              </span>
              <span
                className={`px-1 py-0.5 rounded font-mono-num text-[10px] sm:text-xs font-bold ${
                  hud.hasAllUpgradesMaxed
                    ? 'bg-[#211909] border border-[#ffd166] text-[#ffe58f]'
                    : 'bg-[#071d2b] border border-[#72f0ff] text-[#8cf8ff]'
                }`}
              >
                ×{hud.timeWatchCharges}
              </span>
            </button>
          )}

          <div className="flex items-center justify-end gap-1 sm:gap-1.5">
            {/* Mobile compact Arsenal button */}
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-open-arsenal-mobile-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenArsenal('weapons');
              }}
              className="md:hidden short:inline-flex min-h-[34px] sm:min-h-[38px] px-2 sm:px-2.5 rounded-md bg-[#1a1f24]/88 border border-[#594b38] text-[#f2e8d8] text-[10px] sm:text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#f2b35e]" />
              <span>{isTr ? 'Silah' : 'Gear'}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-pressed={hud.barricadePlacementMode}
              disabled={
                !hud.barricadePlacementMode &&
                (hud.materials <= 0 || hud.isRestingOnRoof || hud.inVehicle)
              }
              data-testid="place-barricade"
              onClick={(e) => {
                e.currentTarget.blur();
                onPlaceBarricade();
              }}
              className={`min-h-[34px] sm:min-h-[38px] px-2 sm:px-3 rounded-md border text-[10px] sm:text-xs font-semibold tracking-wide whitespace-nowrap transition-all ${
                hud.barricadePlacementMode
                  ? 'bg-[#126278]/95 border-[#84f4ff] text-[#f0feff] shadow-[0_0_16px_rgba(92,234,255,0.55)] ring-1 ring-[#84f4ff]/70 active:scale-95 cursor-pointer'
                  : hud.materials > 0 && !hud.isRestingOnRoof && !hud.inVehicle
                    ? 'bg-[#2a383f]/90 border-[#68cce0] text-[#dcf7ff] hover:bg-[#354852] active:scale-95 cursor-pointer'
                    : 'bg-[#141719]/75 border-[#2d3033] text-[#7a756c] cursor-not-allowed'
              }`}
            >
              <span className="sm:hidden">
                {hud.barricadePlacementMode
                  ? isTr
                    ? 'Barikat ✓'
                    : 'Wall ✓'
                  : isTr
                    ? 'Barikat'
                    : 'Wall'}
              </span>
              <span className="hidden sm:inline">
                {hud.barricadePlacementMode
                  ? isTr
                    ? 'Barikat Seçili'
                    : 'Placing Wall'
                  : t.placeBarricade}
              </span>{' '}
              · <span className="font-mono-num font-bold">{hud.materials}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="toggle-autofire"
              aria-pressed={hud.autoFire}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleAutoFire();
              }}
              className={`min-h-[34px] sm:min-h-[38px] px-2 sm:px-3 rounded-md border text-[10px] sm:text-xs font-semibold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                hud.autoFire
                  ? 'bg-[#6e461f]/92 border-[#e8a948] text-[#fff1cc]'
                  : 'bg-[#141719]/82 border-[#3d372e] text-[#bfb5a3] hover:border-[#6e6352]'
              }`}
            >
              <span className="sm:hidden">
                {hud.autoFire ? (isTr ? 'Oto ✓' : 'Auto ✓') : isTr ? 'Oto ✕' : 'Auto ✕'}
              </span>
              <span className="hidden sm:inline">{hud.autoFire ? t.autoFireOn : t.autoFireOff}</span>
            </button>
          </div>

          <TouchFirePad onFire={onTouchFire} label={t.fireButton} />
        </div>
      </div>
    </div>
  );
}

function VirtualJoystick({
  onMove,
  disabled = false,
}: {
  onMove: (dx: number, dy: number) => void;
  disabled?: boolean;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const modeRef = useRef<'none' | 'floating' | 'docked'>('none');
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const [dockKnob, setDockKnob] = useState({ x: 0, y: 0, active: false });
  const [floating, setFloating] = useState({
    active: false,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
  });

  const resetAll = useCallback(() => {
    pointerIdRef.current = null;
    modeRef.current = 'none';
    setDockKnob({ x: 0, y: 0, active: false });
    setFloating((prev) => (prev.active ? { ...prev, active: false, knobX: 0, knobY: 0 } : prev));
    onMoveRef.current(0, 0);
  }, []);

  useEffect(() => {
    if (disabled) {
      resetAll();
    }
  }, [disabled, resetAll]);

  useEffect(() => {
    return () => {
      onMoveRef.current(0, 0);
    };
  }, []);

  // Full-screen floating touch/pen joystick: touch ANY open spot on the screen to steer!
  useEffect(() => {
    if (disabled) return;
    const MAX_RADIUS = 46;
    const FOLLOW_LIMIT = 64;
    const DEADZONE = 4;

    const isInteractiveTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          'button, a, input, select, textarea, [role="button"], [data-no-joystick], [data-testid="touch-fire"]'
        )
      );
    };

    const handleWindowPointerDown = (e: PointerEvent) => {
      // Only handle touch/pen globally so desktop mouse aiming & shooting remain untouched
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      if (pointerIdRef.current !== null) return;
      if (isInteractiveTarget(e.target)) return;

      pointerIdRef.current = e.pointerId;
      modeRef.current = 'floating';
      originRef.current = { x: e.clientX, y: e.clientY };
      setFloating({
        active: true,
        originX: e.clientX,
        originY: e.clientY,
        knobX: 0,
        knobY: 0,
      });
      onMoveRef.current(0, 0);
    };

    const handleWindowPointerMove = (e: PointerEvent) => {
      if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'floating') return;
      let ox = originRef.current.x;
      let oy = originRef.current.y;
      let dx = e.clientX - ox;
      let dy = e.clientY - oy;
      let dist = Math.hypot(dx, dy);

      // Subtle dynamic anchor follow when thumb moves far, making direction reversals instant
      if (dist > FOLLOW_LIMIT) {
        const pull = dist - FOLLOW_LIMIT;
        const angle = Math.atan2(dy, dx);
        ox += Math.cos(angle) * pull;
        oy += Math.sin(angle) * pull;
        originRef.current = { x: ox, y: oy };
        dx = e.clientX - ox;
        dy = e.clientY - oy;
        dist = Math.hypot(dx, dy);
      }

      const clampedDist = Math.min(MAX_RADIUS, dist);
      const angle = Math.atan2(dy, dx);
      const kx = dist > DEADZONE ? Math.cos(angle) * clampedDist : 0;
      const ky = dist > DEADZONE ? Math.sin(angle) * clampedDist : 0;

      setFloating({
        active: true,
        originX: ox,
        originY: oy,
        knobX: kx,
        knobY: ky,
      });
      onMoveRef.current(kx / MAX_RADIUS, ky / MAX_RADIUS);
    };

    const handleWindowPointerEnd = (e: PointerEvent) => {
      if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'floating') return;
      resetAll();
    };

    window.addEventListener('pointerdown', handleWindowPointerDown);
    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerEnd);
    window.addEventListener('pointercancel', handleWindowPointerEnd);
    window.addEventListener('blur', resetAll);

    return () => {
      window.removeEventListener('pointerdown', handleWindowPointerDown);
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerEnd);
      window.removeEventListener('pointercancel', handleWindowPointerEnd);
      window.removeEventListener('blur', resetAll);
    };
  }, [disabled, resetAll]);

  const updateDockedFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxRadius = Math.max(28, rect.width * 0.34);
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 2 ? Math.sin(angle) * clampedDist : 0;
    setDockKnob({ x: kx, y: ky, active: true });
    onMoveRef.current(kx / maxRadius, ky / maxRadius);
  };

  return (
    <>
      {/* Dynamic Floating Joystick Ring: appears right under the thumb anywhere on screen */}
      {floating.active && (
        <div
          aria-hidden="true"
          data-testid="floating-touch-joystick"
          className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-1/2 w-[108px] h-[108px] rounded-full bg-[#101417]/42 border-2 border-[#f2c14e]/68 flex items-center justify-center shadow-[0_0_24px_rgba(242,193,78,0.22)]"
          style={{ left: `${floating.originX}px`, top: `${floating.originY}px` }}
        >
          <div className="w-12 h-12 rounded-full border border-[#f2c14e]/25" />
          <div
            className="absolute w-11 h-11 rounded-full bg-[#d4963a]/90 border-2 border-[#ffe08a] shadow-[0_4px_14px_rgba(0,0,0,0.55)]"
            style={{ transform: `translate(${floating.knobX}px, ${floating.knobY}px)` }}
          />
        </div>
      )}

      {/* Subtle Idle Bottom-Left Guide Pad (still draggable directly, fades while floating joystick is active) */}
      <div
        ref={padRef}
        role="application"
        aria-label="Movement Joystick"
        data-testid="touch-joystick"
        onPointerDown={(e) => {
          // On touch/pen, let the full-screen floating joystick spawn right at the finger!
          if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
          if (pointerIdRef.current !== null || disabled) return;
          pointerIdRef.current = e.pointerId;
          modeRef.current = 'docked';
          e.currentTarget.setPointerCapture(e.pointerId);
          updateDockedFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'docked') return;
          updateDockedFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'docked') return;
          resetAll();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current !== e.pointerId || modeRef.current !== 'docked') return;
          resetAll();
        }}
        className={`lg:hidden pointer-events-auto relative w-[82px] h-[82px] sm:w-[96px] sm:h-[96px] short:w-[76px] short:h-[76px] rounded-full bg-[#141719]/42 border-2 border-[#4f473b]/70 flex items-center justify-center touch-none select-none shadow-[0_4px_14px_rgba(0,0,0,0.38)] transition-opacity duration-150 ${
          floating.active ? 'opacity-15' : 'opacity-80'
        }`}
      >
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#332e26]/70" />
        <div
          className={`absolute w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 shadow-md transition-colors ${
            dockKnob.active
              ? 'bg-[#c98b34]/90 border-[#f7cf6a]'
              : 'bg-[#2c312e]/80 border-[#6e6454]'
          }`}
          style={{ transform: `translate(${dockKnob.x}px, ${dockKnob.y}px)` }}
        />
      </div>
    </>
  );
}

function TouchFirePad({
  onFire,
  label,
}: {
  onFire: (firing: boolean, aimDx?: number, aimDy?: number) => void;
  label: string;
}) {
  const padRef = useRef<HTMLButtonElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [pressed, setPressed] = useState(false);

  const computeAim = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return { ax: 0, ay: 0 };
    const rect = el.getBoundingClientRect();
    const dx = (clientX - (rect.left + rect.width * 0.5)) / 32;
    const dy = (clientY - (rect.top + rect.height * 0.5)) / 32;
    return { ax: dx, ay: dy };
  };

  return (
    <button
      ref={padRef}
      type="button"
      tabIndex={-1}
      aria-label={label}
      data-testid="touch-fire"
      onPointerDown={(e) => {
        e.currentTarget.blur();
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setPressed(true);
        onFire(true, 0, 0);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        const { ax, ay } = computeAim(e.clientX, e.clientY);
        onFire(true, ax, ay);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        pointerIdRef.current = null;
        setPressed(false);
        onFire(false, 0, 0);
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        pointerIdRef.current = null;
        setPressed(false);
        onFire(false, 0, 0);
      }}
      className={`lg:hidden w-[68px] h-[68px] sm:w-[78px] sm:h-[78px] short:w-[64px] short:h-[64px] rounded-full border-2 flex flex-col items-center justify-center gap-0.5 touch-none select-none shadow-[0_4px_14px_rgba(0,0,0,0.58)] transition-transform cursor-pointer ${
        pressed
          ? 'bg-[#c44225] border-[#f5c851] text-white scale-95'
          : 'bg-[#8f2e1c]/82 border-[#d4693f] text-[#fff0db]'
      }`}
    >
      <FireButtonIcon className="w-5 h-5 sm:w-6 sm:h-6" />
      <span className="font-display text-[10px] sm:text-xs font-bold tracking-wider uppercase leading-none">
        {label}
      </span>
    </button>
  );
}
