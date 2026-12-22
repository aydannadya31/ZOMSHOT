import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Coins,
  Crosshair,
  Crown,
  Flame,
  Radio,
  Shield,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { computeAccountLevelBonus } from '../game/accountLevel';
import { getEquippedTitleLabel } from '../game/achievements';
import { getHunterActiveSkill } from '../game/activeSkills';
import { formatBossRushClock } from '../game/bossRush';
import {
  CHRONO_WATCH_IMAGE,
  OUTFIT_MAP,
  WEAPON_MAP,
  WEAPONS_CATALOG,
  computeOutfitStats,
  isWeaponUnlocked,
  type WeaponId,
} from '../game/arsenal';
import { formatHordeLiveSeconds } from '../game/hordeEvent';
import { resolveActiveHudNotification } from '../game/hudNotifications';
import type { Translations } from '../game/i18n';
import type { MobileControlLayout } from '../game/mobileControls';
import { formatTimer } from '../game/rules';
import type { GameLanguage } from '../game/settings';
import { TACTICAL_TRAPS } from '../game/tacticalDefense';
import { DEFENSE_TOWER_ORDER, DEFENSE_TOWER_SPECS, type DefenseTowerKind } from '../game/baseDefense';
import { VEHICLE_TURRET_MODULES } from '../game/vehicleTurrets';
import type { HudSnapshot } from '../game/types';
import { HordeDangerOverlay } from './HordeDangerOverlay';
import {
  ChestIcon,
  CoinIcon,
  FireButtonIcon,
  PauseIcon,
  SoundIcon,
} from './Icons';

interface GameHUDProps {
  hud: HudSnapshot;
  t: Translations;
  language: GameLanguage;
  mobileControlLayout?: MobileControlLayout;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleAutoFire: () => void;
  onPlaceBarricade: () => void;
  onToggleRoofRest: () => void;
  onToggleRoofDroneControl?: () => void;
  onEnterHouse: () => void;
  onToggleVehicle: () => void;
  onEquipWeapon: (id: WeaponId) => void;
  onOpenArsenal: (tab?: 'weapons' | 'outfits' | 'mods') => void;
  onActivateTimeFreeze: () => void;
  onActivateSkill?: () => void;
  onDeployTrap?: () => void;
  onCycleTrap?: () => void;
  onTriggerDash?: () => void;
  onTriggerMelee?: () => void;
  onSwapQuickWeapon?: () => void;
  onToggleDualWield?: () => void;
  onTriggerVehicleNitro?: () => void;
  onPlaceDefenseTower?: (kind: DefenseTowerKind) => void;
  onRepairDefenseAsset?: () => void;
  onOpenPhotoReplay?: () => void;
  onCoopRevive?: () => void;
  onCoopDropSupply?: () => void;
  onTouchMove: (dx: number, dy: number) => void;
  onTouchFire: (firing: boolean, aimDx?: number, aimDy?: number) => void;
}

export function GameHUD({
  hud,
  t,
  language,
  mobileControlLayout,
  onTogglePause,
  onToggleMute,
  onToggleAutoFire,
  onPlaceBarricade,
  onToggleRoofRest,
  onToggleRoofDroneControl,
  onEnterHouse,
  onToggleVehicle,
  onEquipWeapon,
  onOpenArsenal,
  onActivateTimeFreeze,
  onActivateSkill,
  onDeployTrap,
  onCycleTrap,
  onTriggerDash,
  onTriggerMelee,
  onSwapQuickWeapon,
  onToggleDualWield,
  onTriggerVehicleNitro,
  onPlaceDefenseTower,
  onRepairDefenseAsset,
  onOpenPhotoReplay,
  onCoopRevive,
  onCoopDropSupply,
  onTouchMove,
  onTouchFire,
}: GameHUDProps) {
  const isTr = language === 'tr';
  const ownedWeapons = WEAPONS_CATALOG.filter((w) => isWeaponUnlocked(hud.weaponLevels, w.id));
  const activeWeapon = WEAPON_MAP[hud.equippedWeaponId];
  const activeWeaponLabel = activeWeapon
    ? isTr
      ? activeWeapon.nameTr
      : activeWeapon.nameEn
    : hud.weaponName;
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
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const lowTime = hud.timeRemaining <= 15 && hud.timeRemaining > 0;
  const lowHp = hpPct <= 30;
  const rawDangerIntensity = hud.isRestingOnRoof ? 0 : hud.hordeEvent.dangerIntensity;
  const lowEffects = Boolean(hud.lowEffectsMode);
  const dangerIntensity = hud.bloodFilterEnabled && !lowEffects ? rawDangerIntensity : 0;
  const dangerPct = Math.round(rawDangerIntensity * 100);
  const activeNotification = resolveActiveHudNotification(hud, language);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-1.5 sm:p-3 lg:p-4 short:p-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] pb-[max(0.375rem,env(safe-area-inset-bottom))] pl-[max(0.375rem,env(safe-area-inset-left))] pr-[max(0.375rem,env(safe-area-inset-right))]"
      data-testid="game-hud"
    >
      {/* GPU-Optimized requestAnimationFrame Canvas Overlay for Horde Blood-Splatter & Peak Mist */}
      <HordeDangerOverlay
        enabled={hud.bloodFilterEnabled && !lowEffects}
        intensity={dangerIntensity}
        phase={hud.hordeEvent.phase}
      />

      {/* Top Perimeter Clusters */}
      <div className="relative z-10 flex items-start justify-between gap-1.5 sm:gap-2.5">
        {/* Top-Left: Vitality, Lives & Calm Collapsible Secondary Mission/Equipment Drawer */}
        <div className="flex flex-col gap-1.5 w-[138px] sm:w-[222px] lg:w-[244px] short:w-[154px] shrink-0">
          <div className="bg-[#15191E]/88 border border-[#F4EFE6]/14 rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 short:px-2 short:py-1 shadow-[0_6px_18px_rgba(0,0,0,0.55)]">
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
              <span className="text-[11px] sm:text-xs font-semibold tracking-wider text-[#B6B0A4] uppercase">
                {t.hpLabel}
              </span>
              <span
                className={`font-mono-num text-xs font-bold leading-none ${
                  lowHp ? 'text-[#FF7465]' : 'text-[#F4EFE6]'
                }`}
                data-testid="hud-hp"
              >
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="relative h-2 sm:h-2.5 short:h-1.5 bg-[#261B1D] rounded-xs overflow-hidden mb-1.5">
              <div
                className="absolute inset-y-0 left-0 bg-[#FFC461] transition-[width] duration-150"
                style={{ width: `${ghostHpPct}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 ${lowHp ? 'bg-[#FF7465]' : 'bg-[#E2554A]'}`}
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {/* Shield Bar */}
            <div className="flex items-baseline justify-between gap-1 mb-0.5">
              <span className="text-[11px] sm:text-xs font-semibold tracking-wider text-[#66D9C3] uppercase">
                {t.shieldLabel}
              </span>
              <span
                className="font-mono-num text-xs font-bold text-[#F4EFE6] leading-none"
                data-testid="hud-shield"
              >
                {hud.shield}/{hud.maxShield}
              </span>
            </div>
            <div className="relative h-1.5 sm:h-2 short:h-1 bg-[#182628] rounded-xs overflow-hidden mb-1.5">
              <div
                className="absolute inset-y-0 left-0 bg-[#66D9C3]"
                style={{ width: `${shieldPct}%` }}
              />
            </div>

            {/* Active Weapon Summary + Collapsible Secondary Details Toggle */}
            <div className="flex items-center justify-between gap-1 text-xs text-[#F4EFE6] border-t border-[#F4EFE6]/10 pt-1">
              <span className="font-semibold truncate text-[#FFC461]" data-testid="hud-weapon-name">
                {activeWeaponLabel}
              </span>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-toggle-details"
                aria-expanded={detailsExpanded}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setDetailsExpanded((prev) => !prev);
                }}
                className="pointer-events-auto inline-flex items-center gap-0.5 text-[11px] font-mono-num text-[#B6B0A4] hover:text-[#F4EFE6] shrink-0 cursor-pointer"
                title={isTr ? 'Detayları göster/gizle' : 'Toggle details'}
              >
                <span>
                  Lv{hud.weaponLevels[hud.equippedWeaponId] ?? 1}
                </span>
                {detailsExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {detailsExpanded && (
              <div className="mt-1 pt-1 border-t border-[#F4EFE6]/10 flex flex-col gap-1 text-xs">
                <div className="flex items-center justify-between gap-2 text-[#66D9C3]">
                  <span className="truncate flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                    {isTr ? activeOutfit.nameTr : activeOutfit.nameEn} · Lv{activeOutfitLevel}
                  </span>
                  <span className="font-mono-num text-[#F4EFE6] shrink-0">
                    +%{Math.round(activeOutfitStats.bonusArmor * 100)}
                  </span>
                </div>
                <div className="font-mono-num text-[11px] text-[#B6B0A4]">
                  W{hud.upgrades.weapon} · H{hud.upgrades.health} · S{hud.upgrades.speed} · A
                  {hud.upgrades.shield}
                </div>
                {accountBonus.bonusLevels > 0 && (
                  <div
                    data-testid="hud-account-level-bonus"
                    className="flex items-center justify-between gap-2 text-[11px] text-[#FFC461]"
                  >
                    <span className="truncate flex items-center gap-1 font-semibold">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      {isTr ? `Avcı Lv.${hud.accountLevel}` : `Hunter Lv.${hud.accountLevel}`}
                    </span>
                    <span className="font-mono-num shrink-0">
                      +{accountBonus.bonusMaxHp} {isTr ? 'Can' : 'HP'} · +%
                      {accountBonus.bonusDamagePct}
                    </span>
                  </div>
                )}
              </div>
            )}

            {(hud.weaponBoostActive ||
              hud.speedBoostActive ||
              hud.protectionActive ||
              hud.hasSuperOrb ||
              hud.hasAllUpgradesMaxed) && (
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[11px] font-semibold">
                {hud.hasAllUpgradesMaxed && (
                  <span data-testid="hud-master-gift" className="text-[#FFC461] font-bold">
                    {isTr ? '4/4 USTA GÜÇ' : '4/4 MASTER'}
                  </span>
                )}
                {hud.protectionActive && (
                  <span className="text-[#66D9C3]" data-testid="hud-protection">
                    {t.superProtection} (-60% · {hud.protectionRemaining}s)
                  </span>
                )}
                {hud.hasSuperOrb && !hud.hasAllUpgradesMaxed && (
                  <span className="text-[#FFC461] font-bold">{t.superOrb}</span>
                )}
                {hud.weaponBoostActive && <span className="text-[#FFC461]">{t.weaponBoost}</span>}
                {hud.speedBoostActive && <span className="text-[#66D9C3]">{t.speedBoost}</span>}
              </div>
            )}
          </div>

          {/* Calm Compact Continuous Mission Tracker (Earns TL for Market) */}
          <div
            data-testid="hud-continuous-mission"
            className="rounded-lg px-2.5 py-1.5 border border-[#66D9C3]/28 bg-[#15191E]/86 shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-semibold tracking-wide">
              <span className="text-[#66D9C3] shrink-0">
                {isTr ? `Görev #${hud.continuousMission.missionIndex + 1}` : `Task #${hud.continuousMission.missionIndex + 1}`}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-num text-[#F4EFE6] truncate">
                <span data-testid="hud-mission-progress">
                  {hud.continuousMission.kind === 'no_damage_streak'
                    ? `${hud.continuousMission.progress}${isTr ? 'sn' : 's'}/${hud.continuousMission.target}${isTr ? 'sn' : 's'}`
                    : `${hud.continuousMission.progress}/${hud.continuousMission.target}`}
                </span>
                <span className="text-[#66D9C3] font-bold">
                  +{hud.continuousMission.rewardTl}₺
                </span>
              </span>
            </div>
            {detailsExpanded && (
              <div
                className="mt-0.5 text-xs text-[#F4EFE6] leading-tight truncate"
                title={isTr ? hud.continuousMission.title : hud.continuousMission.titleEn}
              >
                {isTr ? hud.continuousMission.title : hud.continuousMission.titleEn}
              </div>
            )}
            <div className="mt-1 h-1.5 bg-[#20262D] rounded-xs overflow-hidden">
              <div
                className="h-full transition-[width] duration-150 bg-[#66D9C3]"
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
                className={`hidden sm:block short:hidden mt-1 text-[11px] font-medium ${
                  hud.tookDamageThisRound && hud.continuousMission.progress === 0
                    ? 'text-[#FF7465]'
                    : 'text-[#66D9C3]'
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
            {hud.weather && hud.weather.kind !== 'clear' && (
              <div
                data-testid="hud-weather-status"
                className="mt-0.5 inline-flex items-center justify-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#7BE8FF]"
              >
                <CloudRain className="w-3 h-3 shrink-0" />
                <span>{isTr ? hud.weather.labelTr : hud.weather.labelEn}</span>
                {hud.weather.kind === 'blackout' && (
                  <span className="text-[#FFC461] font-mono-num">+25%</span>
                )}
              </div>
            )}
          </div>

          {/* Extraction Mode Objective Banner */}
          {hud.extraction?.active && (
            <div
              data-testid="hud-extraction-banner"
              className="mt-1.5 w-[210px] sm:w-[310px] rounded-lg bg-[#15191E]/92 border border-[#66D9C3]/75 px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider">
                <span className="inline-flex items-center gap-1.5 text-[#66D9C3]">
                  <Radio className="w-3.5 h-3.5 shrink-0" />
                  {hud.extraction.phase === 'generators'
                    ? isTr
                      ? `Jeneratörler ${hud.extraction.activatedCount}/${hud.extraction.generators.length}`
                      : `Generators ${hud.extraction.activatedCount}/${hud.extraction.generators.length}`
                    : isTr
                      ? 'Tahliye Helipedi Savun!'
                      : 'Hold Extraction Helipad!'}
                </span>
                {hud.extractionTargetAngle !== null && hud.extractionTargetDist !== null && (
                  <span className="inline-flex items-center gap-1 font-mono-num text-[#FFC461] shrink-0">
                    <span
                      aria-hidden="true"
                      className="inline-block font-bold"
                      style={{ transform: `rotate(${hud.extractionTargetAngle}rad)` }}
                    >
                      →
                    </span>
                    <span>{Math.round(hud.extractionTargetDist / 16)}m</span>
                  </span>
                )}
              </div>
              {hud.extraction.phase === 'holdout' && (
                <div className="mt-1">
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-[#F4EFE6]">
                    <span>{isTr ? 'Helikopter İnişi' : 'Chopper ETA'}</span>
                    <span className="font-bold text-[#FFC461]">
                      {Math.ceil(hud.extraction.holdoutRemaining)}s
                    </span>
                  </div>
                  <div className="h-1.5 mt-0.5 bg-[#20262D] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-[#66D9C3] transition-[width] duration-150"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(
                            100,
                            ((hud.extraction.holdoutTotal - hud.extraction.holdoutRemaining) /
                              Math.max(1, hud.extraction.holdoutTotal)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Boss Rush Live Speedrun Tracker */}
          {hud.bossRush?.active && (
            <div
              data-testid="hud-boss-rush-banner"
              className="mt-1.5 w-[210px] sm:w-[310px] rounded-lg bg-[#15191E]/92 border border-[#FF7465]/75 px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="text-[#FF7465]">
                  BOSS RUSH · {Math.min(hud.bossRush.defeatedCount + 1, hud.bossRush.totalBosses)}/{hud.bossRush.totalBosses}
                </span>
                <span className="font-mono-num text-[#FFC461]">
                  {formatBossRushClock(hud.bossRush.elapsedSec)}
                </span>
              </div>
            </div>
          )}

          {/* Dynamic Mid-Run World Event Banner */}
          {hud.worldEvent && (
            <div
              data-testid="hud-world-event-banner"
              className="mt-1.5 w-[210px] sm:w-[310px] rounded-lg bg-[#15191E]/92 border border-[#FFC461]/75 px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider">
                <span className="text-[#FFC461] truncate">
                  {isTr ? hud.worldEvent.titleTr : hud.worldEvent.titleEn}
                </span>
                {hud.worldEventAngle !== null && hud.worldEventDist !== null && (
                  <span className="inline-flex items-center gap-1 font-mono-num text-[#66D9C3] shrink-0">
                    <span
                      aria-hidden="true"
                      className="inline-block font-bold"
                      style={{ transform: `rotate(${hud.worldEventAngle}rad)` }}
                    >
                      →
                    </span>
                    <span>{Math.round(hud.worldEventDist / 16)}m · {Math.ceil(hud.worldEvent.timeRemaining)}s</span>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Wave-3: Base Defense Core HP & Siege Wave Banner */}
          {hud.baseDefense?.active && (
            <div
              data-testid="hud-base-defense-banner"
              className="mt-1.5 w-[220px] sm:w-[320px] rounded-lg bg-[#15191E]/92 border border-[#66D9C3]/75 px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="text-[#66D9C3]">
                  {isTr ? 'ÜS ÇEKİRDEĞİ' : 'CORE'} · D{hud.baseDefense.wave}/{hud.baseDefense.totalWaves}
                </span>
                <span className="font-mono-num text-[#FFC461]">
                  {Math.round(hud.baseDefense.coreHp)}/{hud.baseDefense.coreMaxHp} HP · {Math.ceil(hud.baseDefense.waveTimeRemaining)}s
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-xs bg-[#20262D]">
                <div
                  className="h-full bg-[#66D9C3]"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.baseDefense.coreHp / Math.max(1, hud.baseDefense.coreMaxHp)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Wave-3: Weekend Tournament 5-Minute Sprint Countdown */}
          {hud.tournamentRemainingSec !== null && hud.tournamentRemainingSec !== undefined && (
            <div
              data-testid="hud-tournament-banner"
              className="mt-1.5 w-[210px] sm:w-[310px] rounded-lg bg-[#15191E]/92 border border-[#FFC461]/75 px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)] flex items-center justify-between text-xs font-bold uppercase tracking-wider"
            >
              <span className="text-[#FFC461]">
                {isTr ? 'KUPA LİGİ' : 'CUP'} · {(hud.tournamentLeague ?? 'bronze').toUpperCase()}
              </span>
              <span className="font-mono-num text-[#66D9C3]">
                {formatTimer(hud.tournamentRemainingSec)}
              </span>
            </div>
          )}

          {/* Wave-3: Live Field Bounty Mini-Contract */}
          {hud.activeBounty && (
            <div
              data-testid="hud-field-bounty-banner"
              className="mt-1.5 w-[220px] sm:w-[320px] rounded-lg bg-[#15191E]/92 border border-[#FFC461]/60 px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span className="text-[#FFC461] truncate">
                  {isTr ? hud.activeBounty.titleTr : hud.activeBounty.titleEn}
                </span>
                <span className="font-mono-num text-[#66D9C3] shrink-0">
                  {Math.floor(hud.activeBounty.progress)}/{hud.activeBounty.target} · {Math.ceil(hud.activeBounty.timeRemaining)}s
                </span>
              </div>
            </div>
          )}

          {/* Wave-3: Co-Op Live Squad Status Strip */}
          {hud.coopRoomCode && (
            <div
              data-testid="hud-coop-banner"
              className="mt-1.5 w-[220px] sm:w-[320px] rounded-lg bg-[#15191E]/92 border border-[#66D9C3]/65 px-3 py-1.5 text-[11px] font-bold flex items-center justify-between gap-2"
            >
              <span className="text-[#66D9C3]">
                CO-OP {hud.coopRoomCode} · {hud.coopTeammateCount + 1} Avcı
              </span>
              {hud.coopDownedRemaining > 0 ? (
                <span className="text-[#FF7465] font-mono-num">
                  YERE DÜŞTÜN ({hud.coopDownedRemaining}s)
                </span>
              ) : (
                <span className="text-[#FFC461] font-mono-num">
                  Sinerji +%{hud.coopSynergyPct}
                </span>
              )}
            </div>
          )}

          {/* Live Ghost Pace Delta */}
          {hud.ghostPaceDelta !== null && hud.ghostName && (
            <div
              data-testid="hud-ghost-pace"
              className="mt-1 px-2.5 py-1 rounded bg-[#15191E]/85 border border-[#F4EFE6]/12 text-[11px] font-bold flex items-center gap-2"
            >
              <span className="text-[#B6B0A4] truncate max-w-[120px]">{hud.ghostName}</span>
              <span
                className={`font-mono-num ${
                  hud.ghostPaceDelta >= 0 ? 'text-[#66D9C3]' : 'text-[#FF7465]'
                }`}
              >
                {hud.ghostPaceDelta >= 0 ? `+${hud.ghostPaceDelta}` : hud.ghostPaceDelta}{' '}
                {hud.ghostPaceDelta >= 0 ? (isTr ? 'Önde' : 'Ahead') : isTr ? 'Geride' : 'Behind'}
              </span>
            </div>
          )}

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

          {hud.isBossRound && !hud.bossDefeated && hud.bossMaxHp > 0 && (
            <div
              className={`mt-1.5 w-[184px] sm:w-[296px] short:w-[204px] bg-[#15191E]/92 border rounded-lg px-2.5 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)] ${
                hud.bossEnraged ? 'border-[#FFC461] shadow-[0_0_20px_rgba(255,116,101,0.45)]' : 'border-[#FF7465]'
              }`}
              data-testid="boss-health-bar"
            >
              <div className="flex items-baseline justify-between gap-1.5">
                <span className="font-display text-xs sm:text-sm font-bold tracking-wider uppercase text-[#FF7465] truncate">
                  {hud.bossName ?? t.bossMainLabel}
                  {hud.bossTier > 0 ? ` S${hud.bossTier}` : ''}
                </span>
                <span className="font-mono-num text-xs font-bold text-[#F4EFE6] shrink-0">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="relative h-2 mt-1 bg-[#2B181A] rounded-xs overflow-hidden">
                <div
                  className={`absolute inset-y-0 left-0 transition-[width] duration-100 ${
                    hud.bossEnraged ? 'bg-gradient-to-r from-[#FF7465] to-[#FFC461]' : 'bg-[#FF7465]'
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                  }}
                />
              </div>
              <div className="hidden sm:flex short:hidden mt-1 items-center justify-between gap-2 text-xs text-[#B6B0A4]">
                <span className={hud.bossEnraged ? 'font-bold text-[#FFC461]' : ''}>
                  {hud.bossEnraged
                    ? `${isTr ? 'FAZ 2 ÖFKE' : 'PHASE 2 ENRAGE'}${hud.bossSpecialLabel ? ` · ${hud.bossSpecialLabel}` : ''}`
                    : hud.bossSpecialLabel ?? t.bossObjective}
                </span>
                {hud.bossArmorPct > 0 && (
                  <span className="font-mono-num font-bold text-[#FFC461] shrink-0">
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
              <div className="mt-1 flex items-center gap-1.5 bg-[#15191E]/88 border border-[#FFC461]/45 px-2.5 py-0.5 rounded text-xs font-semibold text-[#FFC461]">
                <ChestIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.chestLabel}</span>
                <span
                  aria-hidden="true"
                  className="inline-block text-xs font-bold leading-none"
                  style={{ transform: `rotate(${hud.nearestChestAngle}rad)` }}
                >
                  →
                </span>
                <span className="font-mono-num text-[#F4EFE6]">
                  {Math.round(hud.nearestChestDist / 16)}m
                </span>
              </div>
            )}
        </div>

        {/* Top-Right: Score, Utility Controls, Shape-Coded Minimap & Single Calm Notification Queue */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-start gap-1.5 sm:gap-2">
            <div className="bg-[#15191E]/88 border border-[#F4EFE6]/14 rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-1.5 short:px-2 short:py-1 shadow-[0_6px_18px_rgba(0,0,0,0.55)] text-right">
              <div className="flex items-baseline justify-end gap-1.5">
                <span className="hidden sm:inline short:hidden text-xs font-semibold tracking-wider text-[#B6B0A4] uppercase">
                  {t.scoreLabel}
                </span>
                <span
                  className="font-mono-num text-sm sm:text-lg lg:text-xl short:text-sm font-bold text-[#F4EFE6] leading-none"
                  data-testid="hud-score"
                >
                  {hud.score}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1 mt-0.5 sm:mt-1">
                <CoinIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span
                  className="font-mono-num text-xs sm:text-base font-bold text-[#FFC461] leading-none"
                  data-testid="hud-coins"
                >
                  {hud.coins}
                </span>
              </div>
              {hud.combo >= 2 && (
                <div className="text-xs font-bold text-[#FFC461] font-mono-num mt-0.5 leading-none">
                  x{hud.combo}
                </div>
              )}
            </div>

            <div className="flex flex-row gap-1.5 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={hud.muted ? t.unmuteLabel : t.muteLabel}
                title={hud.muted ? t.unmuteLabel : t.muteLabel}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[#15191E]/88 border border-[#F4EFE6]/16 text-[#F4EFE6] hover:border-[#FFC461]/60 hover:text-[#FFC461] active:scale-95 transition-transform cursor-pointer"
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
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[#15191E]/88 border border-[#F4EFE6]/16 text-[#F4EFE6] hover:border-[#FFC461]/60 hover:text-[#FFC461] active:scale-95 transition-transform cursor-pointer"
              >
                <PauseIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>

          {/* Shape-Coded Tactical Minimap (Square=Loot, Triangle=Danger, Plus=SafeHouse, Rect=Vehicle) */}
          <div
            data-testid="hud-minimap"
            className="hidden md:block short:hidden relative w-[88px] h-[88px] rounded-full bg-[#15191E]/90 border border-[#F4EFE6]/18 overflow-hidden shadow-[0_6px_16px_rgba(0,0,0,0.6)]"
            aria-hidden="true"
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-11 h-11 rounded-full border border-[#F4EFE6]/10" />
            </div>
            <div className="absolute inset-x-0 top-1/2 h-px bg-[#F4EFE6]/10" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-[#F4EFE6]/10" />

            {hud.minimapObstacles.map((o, idx) => (
              <div
                key={idx}
                className={`absolute ${o.isSafeHouse ? 'bg-[#66D9C3]/75' : 'bg-[#2E3640]'}`}
                style={{
                  left: `${(0.5 + o.dx * 0.48) * 100}%`,
                  top: `${(0.5 + o.dy * 0.48) * 100}%`,
                  width: `${Math.max(3, o.w * 48)}%`,
                  height: `${Math.max(3, o.h * 48)}%`,
                }}
              />
            ))}

            {hud.minimapBlips.map((b, idx) => {
              const posStyle = {
                left: `${(0.5 + b.dx * 0.46) * 100}%`,
                top: `${(0.5 + b.dy * 0.46) * 100}%`,
              };
              if (b.kind === 'safehouse') {
                return (
                  <div
                    key={idx}
                    style={posStyle}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 flex items-center justify-center"
                  >
                    <span className="block w-2.5 h-[2px] bg-[#66D9C3]" />
                    <span className="absolute block h-2.5 w-[2px] bg-[#66D9C3]" />
                  </div>
                );
              }
              if (b.kind === 'chest' || b.kind === 'material' || b.kind === 'chrono_watch') {
                return (
                  <div
                    key={idx}
                    style={posStyle}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                      b.kind === 'chrono_watch'
                        ? 'w-2.5 h-2.5 bg-[#66D9C3] ring-1 ring-[#F4EFE6]'
                        : b.kind === 'chest'
                          ? 'w-2 h-2 bg-[#FFC461] ring-1 ring-[#15191E]'
                          : 'w-1.5 h-1.5 bg-[#66D9C3]'
                    }`}
                  />
                );
              }
              if (b.kind === 'vehicle') {
                return (
                  <div
                    key={idx}
                    style={posStyle}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-1.5 rounded-[2px] bg-[#FFC461] ring-1 ring-[#15191E]"
                  />
                );
              }
              if (b.kind === 'core' || b.kind === 'tower' || b.kind === 'teammate' || b.kind === 'coop_drop') {
                return (
                  <div
                    key={idx}
                    style={posStyle}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                      b.kind === 'core'
                        ? 'w-3 h-3 bg-[#66D9C3] ring-2 ring-[#FFC461]'
                        : b.kind === 'tower'
                          ? 'w-2 h-2 bg-[#FFC461]'
                          : b.kind === 'teammate'
                            ? 'w-2.5 h-2.5 bg-[#66D9C3] ring-1 ring-[#F4EFE6]'
                            : 'w-2 h-2 bg-[#FFC461] ring-1 ring-[#66D9C3]'
                    }`}
                  />
                );
              }
              if (b.kind === 'generator') {
                return (
                  <div
                    key={idx}
                    style={posStyle}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-[#FFC461] ring-1 ring-[#F4EFE6]"
                  />
                );
              }
              if (b.kind === 'helipad') {
                return (
                  <div
                    key={idx}
                    style={posStyle}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-[#66D9C3] bg-[#15191E]"
                  />
                );
              }
              if (b.kind === 'ally') {
                return (
                  <div
                    key={idx}
                    style={posStyle}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#66D9C3]"
                  />
                );
              }
              if (b.kind === 'trap') {
                return (
                  <div
                    key={idx}
                    style={posStyle}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rotate-45 bg-[#7BE8FF]"
                  />
                );
              }
              if (b.kind === 'airdrop' || b.kind === 'convoy') {
                return (
                  <div
                    key={idx}
                    style={posStyle}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-xs border border-[#F4EFE6] ${
                      b.kind === 'airdrop' ? 'bg-[#FFC461]' : 'bg-[#66D9C3]'
                    }`}
                  />
                );
              }
              // Enemies & Bosses use distinct danger triangles (never color-only dots)
              const isHeavy = b.kind === 'boss' || b.kind === 'brute';
              return (
                <div
                  key={idx}
                  style={{
                    ...posStyle,
                    clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                    b.kind === 'boss'
                      ? 'w-3.5 h-3.5 bg-[#FF7465]'
                      : isHeavy
                        ? 'w-2.5 h-2.5 bg-[#FFC461]'
                        : b.kind === 'spitter'
                          ? 'w-2 h-2 bg-[#8BE872]'
                          : 'w-2 h-2 bg-[#FF7465]'
                  }`}
                />
              );
            })}

            {/* Player Center Marker: Off-white ring + turquoise core */}
            <div className="absolute left-1/2 top-1/2 w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#66D9C3] ring-2 ring-[#F4EFE6]" />
          </div>

          {/* Single Calm Right-Edge Notification Queue (At most ONE toast at a time — never covers player) */}
          {activeNotification && (
            <div
              key={activeNotification.key}
              data-testid={activeNotification.testId}
              data-hud-queue-slot="true"
              role={activeNotification.tone === 'danger' ? 'alert' : 'status'}
              aria-live={activeNotification.tone === 'danger' ? 'assertive' : 'polite'}
              className={`animate-hud-queue-in w-[210px] sm:w-[258px] rounded-lg bg-[#15191E]/92 border-y border-r border-l-4 px-3 py-2 shadow-[0_10px_24px_rgba(0,0,0,0.65)] text-left ${
                activeNotification.tone === 'danger'
                  ? 'border-y-[#FF7465]/35 border-r-[#FF7465]/35 border-l-[#FF7465]'
                  : activeNotification.tone === 'amber'
                    ? 'border-y-[#FFC461]/30 border-r-[#FFC461]/30 border-l-[#FFC461]'
                    : 'border-y-[#66D9C3]/30 border-r-[#66D9C3]/30 border-l-[#66D9C3]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
                {activeNotification.tone === 'danger' && (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#FF7465] shrink-0" />
                )}
                <span
                  className={
                    activeNotification.tone === 'danger'
                      ? 'text-[#FF7465]'
                      : activeNotification.tone === 'amber'
                        ? 'text-[#FFC461]'
                        : 'text-[#66D9C3]'
                  }
                >
                  {activeNotification.eyebrow}
                </span>
              </div>
              <div className="mt-0.5 font-display text-sm sm:text-base font-bold text-[#F4EFE6] leading-tight truncate">
                {activeNotification.title}
              </div>
              {activeNotification.detail && (
                <div className="mt-0.5 text-xs text-[#B6B0A4] leading-snug truncate">
                  {activeNotification.detail}
                </div>
              )}
            </div>
          )}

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

      {/* Single Mutually-Exclusive Bottom-Center Contextual Interaction Prompt */}
      {hud.barricadePlacementMode && !hud.houseInterior && !hud.isRestingOnRoof && !hud.inVehicle ? (
        <div
          data-testid="barricade-mode-banner"
          className="pointer-events-auto absolute bottom-[104px] md:bottom-6 short:bottom-[86px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-[#15191E]/94 border border-[#66D9C3] rounded-lg px-3 py-2 shadow-[0_10px_24px_rgba(0,0,0,0.72)] max-w-[92vw]"
        >
          <span className="inline-block w-2 h-2 rounded-full bg-[#66D9C3] shrink-0" />
          <span className="text-xs font-semibold text-[#F4EFE6] leading-tight">
            <span className="sm:hidden">
              {isTr ? 'Barikat koymak istediğin yere dokun' : 'Tap map to place barricade'}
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
            className="min-h-[36px] px-2.5 py-1 rounded bg-[#20262D] hover:bg-[#2C353F] border border-[#66D9C3]/55 text-xs font-bold text-[#66D9C3] cursor-pointer shrink-0"
          >
            {isTr ? 'İptal' : 'Cancel'}
          </button>
        </div>
      ) : hud.inVehicle || (hud.nearVehicle && !hud.isRestingOnRoof) ? (
        <div
          className="pointer-events-auto absolute bottom-[104px] md:bottom-6 short:bottom-[86px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 z-20"
          data-testid="vehicle-hud"
        >
          {hud.inVehicle && (
            <div className="w-[200px] sm:w-[270px] bg-[#15191E]/92 border border-[#FFC461]/55 rounded-lg px-3 py-2 shadow-[0_8px_22px_rgba(0,0,0,0.68)]">
              <div className="flex items-baseline justify-between gap-2 text-xs font-bold uppercase tracking-wider">
                <span className="text-[#FFC461] truncate">
                  {hud.vehicleName ?? t.fuelRamMode}
                  {hud.vehicleHasTurret ? ' · TARET' : ''}
                </span>
                <span
                  className={`font-mono-num shrink-0 ${
                    hud.vehicleFuel <= 25 ? 'text-[#FF7465]' : 'text-[#F4EFE6]'
                  }`}
                  data-testid="hud-vehicle-fuel"
                >
                  %{Math.ceil((hud.vehicleFuel / Math.max(1, hud.vehicleMaxFuel)) * 100)}
                </span>
              </div>
              <div className="relative h-2 mt-1 bg-[#20262D] rounded-xs overflow-hidden">
                <div
                  className={`absolute inset-y-0 left-0 transition-[width] duration-100 ${
                    hud.vehicleFuel <= 25 ? 'bg-[#FF7465]' : 'bg-[#FFC461]'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, (hud.vehicleFuel / Math.max(1, hud.vehicleMaxFuel)) * 100)
                    )}%`,
                  }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-[#B6B0A4]">
                <span className="hidden sm:inline truncate">
                  {VEHICLE_TURRET_MODULES[hud.vehicleTurretModule ?? 'minigun']?.nameTr ?? t.driveHint}
                </span>
                <span className="font-mono-num font-bold text-[#FFC461] ml-auto">
                  {hud.vehicleSpeedKmh} km/h
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            {hud.inVehicle && onTriggerVehicleNitro && hud.vehicleNitro && (
              <button
                type="button"
                tabIndex={-1}
                disabled={!hud.vehicleNitro.ready}
                data-testid="hud-vehicle-nitro-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerVehicleNitro();
                }}
                className={`min-h-[44px] px-4 py-2 rounded-lg border font-display text-sm sm:text-base font-extrabold tracking-wider uppercase transition-colors whitespace-nowrap ${
                  hud.vehicleNitro.activeRemaining > 0
                    ? 'bg-[#7BE8FF]/25 border-[#7BE8FF] text-[#7BE8FF]'
                    : hud.vehicleNitro.ready
                      ? 'bg-[#66D9C3] hover:brightness-105 border-[#a5f5e5] text-[#15191E] cursor-pointer'
                      : 'bg-[#15191E]/90 border-[#F4EFE6]/16 text-[#B6B0A4] cursor-not-allowed'
                }`}
              >
                {hud.vehicleNitro.activeRemaining > 0
                  ? `NİTRO ${hud.vehicleNitro.activeRemaining.toFixed(1)}s`
                  : hud.vehicleNitro.ready
                    ? 'NİTRO [Shift]'
                    : `NİTRO ${Math.ceil(hud.vehicleNitro.cooldownRemaining)}s`}
              </button>
            )}

            <button
              type="button"
              tabIndex={-1}
              data-testid="toggle-vehicle"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleVehicle();
              }}
              className="min-h-[44px] px-4 sm:px-5 py-2 rounded-lg bg-[#FFC461] hover:bg-[#ffd080] active:scale-[0.98] border border-[#ffe4ad] text-[#15191E] font-display text-base sm:text-lg font-extrabold tracking-wider uppercase shadow-[0_8px_22px_rgba(0,0,0,0.68)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {hud.inVehicle ? t.exitVehicle : t.enterVehicle}
            </button>
          </div>
        </div>
      ) : !hud.houseInterior && (hud.nearSafeHouse || hud.isRestingOnRoof) ? (
        <div className="pointer-events-auto absolute bottom-[112px] md:bottom-[76px] short:bottom-[88px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 z-30">
          {hud.isRestingOnRoof && (
            <div
              data-testid="roof-rest-banner"
              className={`bg-[#15191E]/94 border px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-[0_8px_20px_rgba(0,0,0,0.68)] text-center max-w-[320px] sm:max-w-none truncate ${
                hud.droneManualControl
                  ? 'border-[#FFC461] text-[#FFC461]'
                  : 'border-[#66D9C3] text-[#66D9C3]'
              }`}
            >
              {hud.droneManualControl
                ? isTr
                  ? 'DRON KONTROLÜ AKTİF · WASD/Ok: Uç · Tıkla/Boşluk: Ateş · [C] Çık'
                  : 'DRONE PILOT ACTIVE · WASD/Arrows: Fly · Click/Space: Fire · [C] Exit'
                : hud.droneActive
                  ? isTr
                    ? `${t.roofRestBanner} · Dron aktif ([C] Kontrol Et)`
                    : `${t.roofRestBanner} · Drone active ([C] Pilot)`
                  : t.roofRestBanner}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hud.isRestingOnRoof && hud.droneActive && onToggleRoofDroneControl && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="toggle-drone-control-btn"
                aria-pressed={hud.droneManualControl}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleRoofDroneControl();
                }}
                className={`min-h-[44px] px-4 sm:px-5 py-2 rounded-lg active:scale-[0.98] border font-display text-base sm:text-lg font-extrabold tracking-wider uppercase shadow-[0_8px_22px_rgba(0,0,0,0.68)] transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  hud.droneManualControl
                    ? 'bg-[#FF7465] hover:bg-[#ff8a7d] border-[#ffb4ac] text-[#15191E]'
                    : 'bg-[#20262D]/95 hover:bg-[#2B343E] border-[#66D9C3] text-[#66D9C3]'
                }`}
              >
                <Crosshair className="w-4 h-4 shrink-0" />
                <span>
                  {hud.droneManualControl
                    ? isTr
                      ? '[C] Dronu Bırak'
                      : '[C] Exit Drone'
                    : isTr
                      ? '[C] Dronu Kontrol Et'
                      : '[C] Pilot Drone'}
                </span>
              </button>
            )}
            {hud.isRestingOnRoof && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="enter-house-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onEnterHouse();
                }}
                className="min-h-[44px] px-4 sm:px-5 py-2 rounded-lg bg-[#FFC461] hover:bg-[#ffd080] active:scale-[0.98] border border-[#ffe4ad] text-[#15191E] font-display text-base sm:text-lg font-extrabold tracking-wider uppercase shadow-[0_8px_22px_rgba(0,0,0,0.68)] transition-colors cursor-pointer whitespace-nowrap"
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
              className="min-h-[44px] px-4 sm:px-5 py-2 rounded-lg bg-[#66D9C3] hover:bg-[#82e4d1] active:scale-[0.98] border border-[#b4f2e5] text-[#15191E] font-display text-base sm:text-lg font-extrabold tracking-wider uppercase shadow-[0_8px_22px_rgba(0,0,0,0.68)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {hud.isRestingOnRoof ? t.leaveRoof : t.climbRoof}
            </button>
          </div>
        </div>
      ) : null}

      {/* Bottom Controls: Touch Joystick + Weapon Quick-Switch + Active Skill + Traps + Fire Pad */}
      <div
        className={`flex items-end justify-between gap-1.5 sm:gap-2 pb-0.5 sm:pb-2 px-0.5 sm:px-2 ${
          mobileControlLayout?.handedness === 'left' ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div className="flex items-end gap-2">
          <div
            style={
              mobileControlLayout
                ? {
                    transform: `translate(${mobileControlLayout.joystickOffsetX}px, ${mobileControlLayout.joystickOffsetY}px) scale(${mobileControlLayout.joystickScale})`,
                    transformOrigin: 'bottom left',
                  }
                : undefined
            }
          >
            <VirtualJoystick
              onMove={onTouchMove}
              disabled={hud.timeFrozen || Boolean(hud.houseInterior) || hud.barricadePlacementMode}
            />
          </div>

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
          {/* Wave-3: Base Defense 4-Tower Build & Repair Bar (only in Base Defense mode) */}
          {hud.baseDefense?.active && onPlaceDefenseTower && (
            <div className="flex flex-wrap items-center justify-end gap-1" data-testid="hud-tower-build-bar">
              {DEFENSE_TOWER_ORDER.map((kind) => {
                const spec = DEFENSE_TOWER_SPECS[kind];
                const affordable = hud.materials >= spec.costMaterials && hud.coins >= spec.costCoins;
                return (
                  <button
                    key={kind}
                    type="button"
                    tabIndex={-1}
                    disabled={!affordable}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onPlaceDefenseTower(kind);
                    }}
                    className={`min-h-[40px] px-2.5 rounded-lg border text-[11px] font-bold whitespace-nowrap transition-colors ${
                      affordable
                        ? 'bg-[#20262D]/95 border-[#66D9C3]/60 text-[#F4EFE6] hover:border-[#FFC461] cursor-pointer'
                        : 'bg-[#15191E]/80 border-[#F4EFE6]/10 text-[#B6B0A4]/50 cursor-not-allowed'
                    }`}
                  >
                    {spec.nameTr} ({spec.costMaterials}M·{spec.costCoins}C)
                  </button>
                );
              })}
              {onRepairDefenseAsset && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRepairDefenseAsset();
                  }}
                  className="min-h-[40px] px-2.5 rounded-lg border border-[#FFC461]/70 bg-[#20262D]/95 text-[11px] font-extrabold text-[#FFC461] cursor-pointer"
                >
                  {isTr ? 'Onar [R]' : 'Repair [R]'}
                </button>
              )}
            </div>
          )}

          {/* Wave-3: Quick Swap [Tab], Dual Wield [X], Co-Op Actions & Photo/Replay [P] */}
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {hud.secondaryWeaponId && onSwapQuickWeapon && !hud.inVehicle && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-quick-swap-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSwapQuickWeapon();
                }}
                className="min-h-[40px] px-2.5 rounded-lg border border-[#FFC461]/55 bg-[#20262D]/90 text-[11px] font-bold text-[#FFC461] cursor-pointer"
              >
                {isTr ? 'Değiştir [Tab]' : 'Swap [Tab]'}
              </button>
            )}
            {hud.secondaryWeaponId && onToggleDualWield && !hud.inVehicle && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-dual-wield-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleDualWield();
                }}
                className={`min-h-[40px] px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  hud.dualWieldActive
                    ? 'border-[#66D9C3] bg-[#1C3332] text-[#66D9C3]'
                    : 'border-[#F4EFE6]/18 bg-[#20262D]/90 text-[#F4EFE6]'
                }`}
              >
                {hud.dualWieldActive ? '2× İKİLİ [X]' : 'İkili [X]'}
              </button>
            )}
            {hud.coopRoomCode && hud.coopCanReviveTeammate && onCoopRevive && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCoopRevive();
                }}
                className="min-h-[40px] px-3 rounded-lg border border-[#66D9C3] bg-[#66D9C3] text-[11px] font-extrabold text-[#15191E] cursor-pointer"
              >
                {isTr ? 'ARKADAŞI KALDIR [E]' : 'REVIVE [E]'}
              </button>
            )}
            {hud.coopRoomCode && onCoopDropSupply && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onCoopDropSupply();
                }}
                className="min-h-[40px] px-2.5 rounded-lg border border-[#FFC461]/60 bg-[#20262D]/90 text-[11px] font-bold text-[#FFC461] cursor-pointer"
              >
                {isTr ? 'İkmal Bırak [H]' : 'Drop Supply [H]'}
              </button>
            )}
            {onOpenPhotoReplay && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-photo-replay-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenPhotoReplay();
                }}
                className="min-h-[40px] px-2.5 rounded-lg border border-[#F4EFE6]/20 bg-[#20262D]/90 text-[11px] font-bold text-[#F4EFE6] hover:border-[#66D9C3] cursor-pointer"
              >
                {isTr ? 'Tekrar / Foto [P]' : 'Replay / Photo [P]'}
              </button>
            )}
          </div>

          {/* Dash [Shift], Melee [F], Active Hunter Ultimate Skill [Q] & Deployable Tactical Traps [G/V] */}
          {!hud.isRestingOnRoof && (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {onTriggerDash && hud.dash && !hud.inVehicle && (
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!hud.dash.ready}
                  data-testid="hud-dash-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onTriggerDash();
                  }}
                  className={`min-h-[44px] px-2.5 rounded-lg border text-xs font-bold tracking-wide inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                    hud.dash.ready
                      ? 'bg-[#20262D]/92 border-[#66D9C3]/70 text-[#66D9C3] hover:bg-[#29323B] active:scale-95 cursor-pointer'
                      : 'bg-[#15191E]/85 border-[#F4EFE6]/12 text-[#B6B0A4] cursor-not-allowed'
                  }`}
                >
                  <span>{isTr ? 'Kaçın' : 'Dash'}</span>
                  <span className="font-mono-num">
                    {hud.dash.ready ? '[Shift]' : `${hud.dash.cooldownRemaining.toFixed(1)}s`}
                  </span>
                </button>
              )}

              {onTriggerMelee && hud.melee && !hud.inVehicle && (
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!hud.melee.ready}
                  data-testid="hud-melee-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onTriggerMelee();
                  }}
                  className={`min-h-[44px] px-2.5 rounded-lg border text-xs font-bold tracking-wide inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                    hud.melee.ready
                      ? 'bg-[#20262D]/92 border-[#FFC461]/70 text-[#FFC461] hover:bg-[#29323B] active:scale-95 cursor-pointer'
                      : 'bg-[#15191E]/85 border-[#F4EFE6]/12 text-[#B6B0A4] cursor-not-allowed'
                  }`}
                >
                  <span>{isTr ? 'Darbe' : 'Melee'}</span>
                  <span className="font-mono-num">
                    {hud.melee.ready ? '[F]' : `${hud.melee.cooldownRemaining.toFixed(1)}s`}
                  </span>
                </button>
              )}

              {onActivateSkill && hud.activeSkill && (() => {
                const skillSpec = getHunterActiveSkill(hud.hunterId);
                const ready = hud.activeSkill.ready;
                const activeSec = hud.activeSkill.activeRemaining;
                const cdSec = Math.ceil(hud.activeSkill.cooldownRemaining);
                return (
                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={!ready}
                    data-testid="hud-active-skill-btn"
                    title={isTr ? skillSpec.descTr : skillSpec.descEn}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onActivateSkill();
                    }}
                    className={`min-h-[44px] px-3 rounded-lg border text-xs font-bold tracking-wide inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      activeSec > 0
                        ? 'bg-[#66D9C3]/20 border-[#66D9C3] text-[#66D9C3] cursor-default'
                        : ready
                          ? 'bg-[#FFC461] hover:bg-[#FFD07A] border-[#FFE0A3] text-[#15191E] active:scale-95 cursor-pointer'
                          : 'bg-[#15191E]/85 border-[#F4EFE6]/12 text-[#B6B0A4] cursor-not-allowed'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline max-w-[125px] truncate">
                      {isTr ? skillSpec.nameTr : skillSpec.nameEn}
                    </span>
                    <span className="sm:hidden">
                      {isTr ? 'Yetenek' : 'Skill'}
                    </span>
                    <span className="font-mono-num font-bold">
                      {activeSec > 0 ? `${Math.ceil(activeSec)}s` : ready ? '[Q]' : `${cdSec}s`}
                    </span>
                  </button>
                );
              })()}

              {onDeployTrap && hud.selectedTrapKind && (() => {
                const trapSpec = TACTICAL_TRAPS[hud.selectedTrapKind];
                const canDeploy =
                  !hud.inVehicle &&
                  (hud.materials >= trapSpec.materialCost || hud.coins >= trapSpec.coinFallbackCost);
                return (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      tabIndex={-1}
                      disabled={!canDeploy}
                      data-testid="hud-deploy-trap-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onDeployTrap();
                      }}
                      className={`min-h-[44px] px-2.5 sm:px-3 rounded-lg border text-xs font-semibold tracking-wide inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        canDeploy
                          ? 'bg-[#20262D]/92 border-[#7BE8FF]/55 text-[#F4EFE6] hover:bg-[#29323B] active:scale-95 cursor-pointer'
                          : 'bg-[#15191E]/75 border-[#F4EFE6]/10 text-[#7A7A76] cursor-not-allowed'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5 text-[#7BE8FF] shrink-0" />
                      <span>{isTr ? trapSpec.shortTr : trapSpec.shortEn}</span>
                      <span className="hidden sm:inline font-mono-num text-[11px] text-[#B6B0A4]">
                        [G]
                      </span>
                    </button>
                    {onCycleTrap && (
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="hud-cycle-trap-btn"
                        aria-label={isTr ? 'Tuzak türünü değiştir' : 'Cycle trap kind'}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onCycleTrap();
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-lg bg-[#15191E]/90 border border-[#F4EFE6]/16 hover:border-[#7BE8FF]/60 text-[#7BE8FF] text-xs font-bold cursor-pointer flex items-center justify-center"
                      >
                        ↻
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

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

          <div className="flex items-center justify-end gap-1.5">
            {/* Mobile compact Arsenal button (>=44px touch target) */}
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-open-arsenal-mobile-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenArsenal('weapons');
              }}
              className="md:hidden short:inline-flex min-h-[44px] min-w-[44px] px-3 rounded-lg bg-[#15191E]/90 border border-[#F4EFE6]/18 text-[#F4EFE6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-4 h-4 text-[#FFC461]" />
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
              className={`min-h-[44px] min-w-[44px] px-3 rounded-lg border text-xs font-semibold tracking-wide whitespace-nowrap transition-colors ${
                hud.barricadePlacementMode
                  ? 'bg-[#66D9C3] border-[#b4f2e5] text-[#15191E] active:scale-95 cursor-pointer'
                  : hud.materials > 0 && !hud.isRestingOnRoof && !hud.inVehicle
                    ? 'bg-[#20262D]/92 border-[#66D9C3]/55 text-[#F4EFE6] hover:bg-[#29323B] active:scale-95 cursor-pointer'
                    : 'bg-[#15191E]/75 border-[#F4EFE6]/10 text-[#7A7A76] cursor-not-allowed'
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
              className={`min-h-[44px] min-w-[44px] px-3 rounded-lg border text-xs font-semibold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                hud.autoFire
                  ? 'bg-[#2C2518]/92 border-[#FFC461] text-[#FFC461]'
                  : 'bg-[#15191E]/88 border-[#F4EFE6]/18 text-[#B6B0A4] hover:border-[#F4EFE6]/40'
              }`}
            >
              <span className="sm:hidden">
                {hud.autoFire ? (isTr ? 'Oto ✓' : 'Auto ✓') : isTr ? 'Oto ✕' : 'Auto ✕'}
              </span>
              <span className="hidden sm:inline">{hud.autoFire ? t.autoFireOn : t.autoFireOff}</span>
            </button>
          </div>

          <div
            style={
              mobileControlLayout
                ? {
                    transform: `translate(${mobileControlLayout.fireOffsetX}px, ${mobileControlLayout.fireOffsetY}px) scale(${mobileControlLayout.fireButtonScale})`,
                    transformOrigin: 'bottom right',
                  }
                : undefined
            }
          >
            <TouchFirePad onFire={onTouchFire} label={t.fireButton} />
          </div>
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
