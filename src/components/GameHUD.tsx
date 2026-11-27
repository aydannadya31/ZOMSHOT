import React, { useRef, useState } from 'react';
import { AlertTriangle, Coins, Crosshair, Crown, Flame, Shield, Sparkles } from 'lucide-react';
import { computeAccountLevelBonus } from '../game/accountLevel';
import { getEquippedTitleLabel } from '../game/achievements';
import {
  CHRONO_WATCH_IMAGE,
  OUTFIT_MAP,
  WEAPONS_CATALOG,
  isWeaponUnlocked,
  type WeaponId,
} from '../game/arsenal';
import { formatHordeLiveSeconds } from '../game/hordeEvent';
import type { Translations } from '../game/i18n';
import { formatTimer } from '../game/rules';
import type { GameLanguage } from '../game/settings';
import type { HudSnapshot } from '../game/types';
import { MedalEmblem } from './AchievementsModal';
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
  const dangerIntensity = hud.isRestingOnRoof ? 0 : hud.hordeEvent.dangerIntensity;
  const dangerPct = Math.round(dangerIntensity * 100);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-2.5 sm:p-4"
      data-testid="game-hud"
    >
      {/* Dynamic Zombie Horde Perimeter Blood-Splatter 'Danger' Filter */}
      {dangerIntensity > 0.02 && (
        <div
          data-testid="hud-horde-danger-filter"
          data-intensity={dangerIntensity.toFixed(2)}
          data-phase={hud.hordeEvent.phase}
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 overflow-hidden transition-opacity duration-200"
          style={{
            opacity: Math.min(1, 0.22 + dangerIntensity * 0.78),
            boxShadow: `inset 0 0 ${Math.round(52 + dangerIntensity * 115)}px rgba(152, 12, 18, ${(0.28 + dangerIntensity * 0.56).toFixed(3)}), inset 0 0 ${Math.round(16 + dangerIntensity * 34)}px rgba(220, 26, 26, ${(0.18 + dangerIntensity * 0.44).toFixed(3)})`,
          }}
        >
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            {/* Top-left arterial splatter cluster */}
            <g opacity={Math.min(1, Math.max(0, (dangerIntensity - 0.12) * 1.35))}>
              <path
                d="M-8,-8 L112,-8 C92,16 74,10 64,28 C58,42 72,56 48,66 C34,72 28,95 16,104 C12,72 -2,68 -8,92 Z"
                fill="rgba(128, 10, 16, 0.78)"
              />
              <circle cx="88" cy="42" r="9" fill="rgba(165, 16, 22, 0.72)" />
              <circle cx="116" cy="24" r="5" fill="rgba(180, 18, 24, 0.68)" />
              <circle cx="48" cy="96" r="6" fill="rgba(148, 12, 18, 0.65)" />
              <path
                d="M46,64 C49,92 48,118 45,134 C42,118 42,92 46,64 Z"
                fill="rgba(142, 10, 16, 0.66)"
              />
            </g>

            {/* Top-right splatter cluster */}
            <g opacity={Math.min(1, Math.max(0, (dangerIntensity - 0.16) * 1.4))}>
              <path
                d="M1008,-8 L882,-8 C908,16 922,22 930,44 C938,64 958,68 968,94 C978,116 994,106 1008,128 Z"
                fill="rgba(132, 10, 16, 0.76)"
              />
              <circle cx="904" cy="46" r="8" fill="rgba(176, 18, 24, 0.7)" />
              <circle cx="876" cy="28" r="4.5" fill="rgba(162, 14, 20, 0.64)" />
              <circle cx="946" cy="108" r="5.5" fill="rgba(155, 14, 20, 0.64)" />
              <path
                d="M956,74 C959,104 958,136 955,154 C952,136 952,104 956,74 Z"
                fill="rgba(138, 10, 16, 0.64)"
              />
            </g>

            {/* Bottom-left heavy splatter (intensifies at medium-high density) */}
            <g opacity={Math.min(1, Math.max(0, (dangerIntensity - 0.34) * 1.55))}>
              <path
                d="M-8,608 L138,608 C118,582 94,580 78,560 C64,542 46,536 38,512 C32,492 10,496 -8,472 Z"
                fill="rgba(122, 8, 14, 0.8)"
              />
              <circle cx="106" cy="552" r="10" fill="rgba(170, 16, 22, 0.72)" />
              <circle cx="136" cy="574" r="5.5" fill="rgba(182, 20, 26, 0.68)" />
              <circle cx="62" cy="502" r="6" fill="rgba(154, 14, 20, 0.66)" />
            </g>

            {/* Bottom-right heavy splatter */}
            <g opacity={Math.min(1, Math.max(0, (dangerIntensity - 0.38) * 1.6))}>
              <path
                d="M1008,608 L858,608 C884,582 908,582 924,562 C938,544 958,534 966,508 C974,486 992,492 1008,468 Z"
                fill="rgba(124, 8, 14, 0.8)"
              />
              <circle cx="892" cy="554" r="9" fill="rgba(174, 18, 24, 0.72)" />
              <circle cx="860" cy="578" r="5" fill="rgba(180, 18, 24, 0.66)" />
              <circle cx="944" cy="496" r="6.5" fill="rgba(152, 12, 18, 0.66)" />
            </g>

            {/* Side-edge fresh blood streaks & spray droplets (peak swarm density) */}
            <g opacity={Math.min(1, Math.max(0, (dangerIntensity - 0.56) * 2.1))}>
              <ellipse cx="14" cy="276" rx="22" ry="52" fill="rgba(148, 12, 18, 0.72)" />
              <circle cx="44" cy="252" r="7" fill="rgba(186, 20, 26, 0.72)" />
              <circle cx="54" cy="296" r="4.5" fill="rgba(172, 16, 22, 0.68)" />
              <ellipse cx="986" cy="312" rx="22" ry="56" fill="rgba(148, 12, 18, 0.72)" />
              <circle cx="954" cy="288" r="7.5" fill="rgba(186, 20, 26, 0.72)" />
              <circle cx="942" cy="336" r="4.5" fill="rgba(172, 16, 22, 0.68)" />
            </g>
          </svg>
        </div>
      )}

      {/* Top Perimeter Clusters */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        {/* Top-Left: Vitality, 3 Lives, Equipment Levels & Daily Mission */}
        <div className="flex flex-col gap-1.5 min-w-[136px] sm:min-w-[228px] max-w-[162px] sm:max-w-[244px]">
          <div className="bg-[#141719]/90 border border-[#3d372e] rounded-md px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-[0_4px_14px_rgba(0,0,0,0.65)]">
            {equippedTitle && (
              <div
                data-testid="hud-equipped-title"
                className="flex items-center gap-1.5 mb-1.5 pb-1 border-b border-[#2a2824] text-[10px] font-bold uppercase tracking-[0.12em]"
              >
                <Crown className="w-3 h-3 text-[#f7cf6a] shrink-0" />
                <span className={`truncate ${titleTierColor}`}>{equippedTitle.label}</span>
              </div>
            )}

            {/* Lives Row (overflow-safe for extra lives purchased in Market) */}
            <div className="flex items-center justify-between gap-2 mb-1.5 pb-1 border-b border-[#2a2824]">
              <span className="text-[10px] font-semibold tracking-wider text-[#b5aa98] uppercase">
                {t.livesLabel}
              </span>
              <div
                className="flex items-center gap-1"
                data-testid="hud-lives"
                aria-label={`${t.livesLabel} ${hud.lives}/${hud.maxLives}`}
              >
                {Array.from({ length: Math.min(5, hud.maxLives) }).map((_, idx) => {
                  const filled = idx < hud.lives;
                  return (
                    <svg
                      key={idx}
                      viewBox="0 0 24 24"
                      className={`w-4 h-4 ${filled ? 'text-[#e84855]' : 'text-[#3a352f]'}`}
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  );
                })}
                {hud.maxLives > 5 && (
                  <span className="font-mono-num text-[11px] font-bold text-[#ff8590] ml-0.5">
                    ×{hud.lives}/{hud.maxLives}
                  </span>
                )}
              </div>
            </div>

            {/* Health Bar */}
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="text-[11px] font-semibold tracking-wider text-[#b5aa98] uppercase">
                {t.hpLabel}
              </span>
              <span
                className={`font-mono-num text-xs sm:text-sm font-bold ${
                  lowHp ? 'text-[#f25757]' : 'text-[#ede6d8]'
                }`}
                data-testid="hud-hp"
              >
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="relative h-2.5 sm:h-3 bg-[#241b1b] border border-[#0b0d0e] overflow-hidden mb-2">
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
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="text-[11px] font-semibold tracking-wider text-[#9db6cc] uppercase">
                {t.shieldLabel}
              </span>
              <span className="font-mono-num text-xs font-bold text-[#c7e1f7]" data-testid="hud-shield">
                {hud.shield}/{hud.maxShield}
              </span>
            </div>
            <div className="relative h-2 bg-[#16202a] border border-[#0b0d0e] overflow-hidden mb-2">
              <div
                className="absolute inset-y-0 left-0 bg-[#4c94d8]"
                style={{ width: `${shieldPct}%` }}
              />
            </div>

            {/* Active Weapon, Outfit & Compact Upgrade Levels */}
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#c7beae] border-t border-[#2a2824] pt-1.5">
              <span className="font-semibold truncate max-w-[116px] sm:max-w-[152px] text-[#e8c682]">
                {hud.weaponName} · Lv{hud.weaponLevels[hud.equippedWeaponId] ?? 1}
              </span>
              <span className="font-mono-num text-[#9f9686] shrink-0">
                W{hud.upgrades.weapon}·H{hud.upgrades.health}·S{hud.upgrades.speed}·A{hud.upgrades.shield}
              </span>
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-[#8fd9c2]">
              <span className="truncate flex items-center gap-1">
                <Shield className="w-3 h-3 shrink-0" />
                {isTr ? activeOutfit.nameTr : activeOutfit.nameEn}
              </span>
              <span className="font-mono-num text-[#a8c9be] shrink-0">
                +%{Math.round(activeOutfit.bonusArmor * 100)}
              </span>
            </div>
            {accountBonus.bonusLevels > 0 && (
              <div
                data-testid="hud-account-level-bonus"
                className="mt-1 pt-1 border-t border-[#2a2824] flex items-center justify-between gap-2 text-[10px] text-[#ffd15c]"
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

            {(hud.weaponBoostActive || hud.speedBoostActive || hud.protectionActive || hud.hasSuperOrb) && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] font-semibold">
                {hud.protectionActive && (
                  <span className="text-[#6ef2ff]" data-testid="hud-protection">
                    {t.superProtection} (-60% · {hud.protectionRemaining}s)
                  </span>
                )}
                {hud.hasSuperOrb && (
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
            className="rounded-md px-2.5 py-1.5 border border-[#32614f] bg-[#111917]/90 shadow-[0_4px_12px_rgba(0,0,0,0.58)]"
          >
            <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold uppercase tracking-wider">
              <span className="text-[#6ce8b7]">
                {isTr
                  ? `GÖREV #${hud.continuousMission.missionIndex + 1}`
                  : `MISSION #${hud.continuousMission.missionIndex + 1}`}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-num text-[#f5edd8]">
                <span data-testid="hud-mission-progress">
                  {hud.continuousMission.kind === 'no_damage_streak'
                    ? `${hud.continuousMission.progress}${isTr ? 'sn' : 's'}/${hud.continuousMission.target}${isTr ? 'sn' : 's'}`
                    : `${hud.continuousMission.progress}/${hud.continuousMission.target}`}
                </span>
                <span className="text-[#62f0b8] font-bold">
                  +{hud.continuousMission.rewardTl} ₺
                </span>
              </span>
            </div>
            <div
              className="mt-0.5 text-[11px] text-[#ded6c6] leading-tight truncate"
              title={isTr ? hud.continuousMission.title : hud.continuousMission.titleEn}
            >
              {isTr ? hud.continuousMission.title : hud.continuousMission.titleEn}
            </div>
            <div className="mt-1 h-1.5 bg-[#1c2623] border border-[#0b0d0e] overflow-hidden">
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
                className={`mt-0.5 text-[10px] font-medium ${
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
        <div className="flex flex-col items-center">
          <div
            className={`bg-[#141719]/90 border px-3.5 py-1.5 sm:px-5 sm:py-2 rounded-md shadow-[0_4px_14px_rgba(0,0,0,0.65)] text-center ${
              lowTime ? 'border-[#d97b29]' : 'border-[#3d372e]'
            }`}
          >
            <div className="flex items-center justify-center gap-2 text-[10px] sm:text-[11px] font-semibold tracking-widest uppercase text-[#a89e8c]">
              <span data-testid="hud-round">
                {t.roundLabel} {hud.round}
              </span>
              <span aria-hidden="true">·</span>
              <span data-testid="hud-map-name" className="text-[#f2c864] max-w-[160px] truncate">
                {isTr ? hud.mapName : hud.mapNameEn}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline">
                {t.zoneLabel} {hud.chunksDiscovered}
              </span>
            </div>
            <div
              className={`font-mono-num text-2xl sm:text-3xl font-bold leading-none mt-0.5 hud-text-shadow ${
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
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#6bf2c8] mt-0.5">
                {t.restingPaused}
              </div>
            )}
            {!hud.isRestingOnRoof && hud.lifestealActive && (
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#f26b6b] mt-0.5">
                {t.lifestealWarning}
              </div>
            )}
          </div>

          {/* Periodic Zombie Horde Warning / Active Surge Banner (desktop/tablet; compact live counter covers mobile cleanly) */}
          {(hud.hordeEvent.phase === 'warning' || hud.hordeEvent.phase === 'active') && (
            <div
              data-testid="hud-horde-banner"
              data-horde-phase={hud.hordeEvent.phase}
              className={`hidden sm:block mt-1.5 w-[248px] sm:w-[336px] rounded-md px-3 py-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.82)] border-2 ${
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
                  <Coins className="w-3 h-3 shrink-0" />+{hud.hordeEvent.rewardCoins}{' '}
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
              className={`animate-horde-toast-in fixed left-1/2 -translate-x-1/2 top-[210px] z-30 sm:static sm:left-auto sm:translate-x-0 sm:top-auto sm:relative mt-0 sm:mt-2 w-[min(340px,calc(100vw-24px))] sm:w-[376px] overflow-hidden rounded-md border-2 px-3.5 py-2.5 ${
                hud.hordeAlertToast.kind === 'started'
                  ? 'bg-gradient-to-r from-[#2e0b0b]/96 via-[#230c0c]/96 to-[#2c120b]/96 border-[#ff4838]'
                  : 'bg-gradient-to-r from-[#2b1708]/96 via-[#211309]/96 to-[#2b100b]/96 border-[#ff9d36]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-md border flex items-center justify-center shrink-0 ${
                    hud.hordeAlertToast.kind === 'started'
                      ? 'bg-[#4a1210] border-[#ff6b5c] text-[#ff8475]'
                      : 'bg-[#45240b] border-[#ffb85c] text-[#ffc970]'
                  }`}
                >
                  {hud.hordeAlertToast.kind === 'started' ? (
                    <Flame className="w-5 h-5 animate-pulse" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 animate-pulse" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-display text-sm sm:text-base font-bold tracking-wider uppercase leading-tight ${
                        hud.hordeAlertToast.kind === 'started'
                          ? 'text-[#ff7a6b]'
                          : 'text-[#ffc466]'
                      }`}
                    >
                      {hud.hordeAlertToast.kind === 'started'
                        ? isTr
                          ? `ZOMBİ SÜRÜSÜ #${hud.hordeAlertToast.waveNumber} BAŞLADI!`
                          : `ZOMBIE HORDE #${hud.hordeAlertToast.waveNumber} STARTED!`
                        : isTr
                          ? `UYARI: ZOMBİ SÜRÜSÜ #${hud.hordeAlertToast.waveNumber} TETİKLENDİ!`
                          : `ALERT: ZOMBIE HORDE #${hud.hordeAlertToast.waveNumber} TRIGGERED!`}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-mono-num font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                        hud.hordeAlertToast.kind === 'started'
                          ? 'bg-[#571412] text-[#ffd4cf]'
                          : 'bg-[#4d280a] text-[#ffe1ad]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full animate-ping ${
                          hud.hordeAlertToast.kind === 'started'
                            ? 'bg-[#ff5247]'
                            : 'bg-[#ffb347]'
                        }`}
                      />
                      {hud.hordeAlertToast.kind === 'started'
                        ? isTr
                          ? 'AKIN'
                          : 'SURGE'
                        : isTr
                          ? 'ALARM'
                          : 'ALERT'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] sm:text-xs text-[#f2dfd6] leading-snug">
                    {hud.hordeAlertToast.kind === 'started'
                      ? isTr
                        ? `Anlık +${hud.hordeAlertToast.burstCount} zombi bastırdı · Hayatta kal: `
                        : `Instant +${hud.hordeAlertToast.burstCount} swarm rush · Survive for `
                      : isTr
                        ? `Zombi yoğunluğu hızla artıyor · Ödül: `
                        : `Zombie density surging fast · Reward: `}
                    <strong className="font-mono-num text-[#ffd15c]">
                      +{hud.hordeAlertToast.rewardCoins} {isTr ? 'Altın' : 'Gold'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Draining dynamic urgency underline */}
              <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/45">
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
              className="mt-2 bg-[#231b0e]/96 border-2 border-[#f2c14e] px-3.5 py-2 rounded-md shadow-[0_10px_28px_rgba(0,0,0,0.85)] flex items-center gap-2.5 max-w-[300px] sm:max-w-[370px]"
              role="status"
            >
              <div className="w-8 h-8 rounded bg-[#3b2c12] border border-[#ffd466] flex items-center justify-center text-[#ffd466] shrink-0">
                <Coins className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm sm:text-base font-bold tracking-wide text-[#ffd966] leading-tight">
                  {isTr
                    ? `ZOMBİ SÜRÜSÜ #${hud.hordeToast.waveNumber} ATLATILDI!`
                    : `ZOMBIE HORDE #${hud.hordeToast.waveNumber} SURVIVED!`}
                </div>
                <div className="text-xs text-[#f5ebd6] leading-snug">
                  {isTr ? 'Hayatta Kalma Ödülü:' : 'Survival Bonus:'}{' '}
                  <strong className="font-mono-num text-[#ffd15c]">
                    +{hud.hordeToast.rewardCoins} {isTr ? 'Altın' : 'Gold'}
                  </strong>{' '}
                  ·{' '}
                  <span className="font-mono-num text-[#a8e8c8]">
                    +{hud.hordeToast.bonusScore} P
                  </span>
                </div>
              </div>
            </div>
          )}

          {hud.isBossRound && !hud.bossDefeated && hud.bossMaxHp > 0 && (
            <div
              className="mt-1.5 w-[240px] sm:w-[330px] bg-[#1a1016]/92 border border-[#b8326a] rounded-md px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.75)]"
              data-testid="boss-health-bar"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-xs sm:text-sm font-bold tracking-wider uppercase text-[#ff70ab]">
                  {t.bossMainLabel}
                  {hud.bossTier > 0 ? ` S${hud.bossTier}` : ''} · {hud.bossName ?? 'Kıyamet Tiranı'}
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[#ffd7e7]">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="relative h-2.5 mt-1 bg-[#29121d] border border-[#0b0d0e] overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#d92662] to-[#ff6b9e] transition-[width] duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                  }}
                />
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-[#e0b8c9]">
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
              <div className="mt-1.5 flex items-center gap-1.5 bg-[#181611]/85 border border-[#614e2a] px-2.5 py-0.5 rounded text-[11px] font-semibold text-[#f2c864]">
                <ChestIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.chestLabel}</span>
                <span
                  aria-hidden="true"
                  className="inline-block text-xs font-bold leading-none"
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
              className="mt-2 bg-[#1a1711]/95 border border-[#c99738] px-3.5 py-2 rounded-md shadow-[0_6px_20px_rgba(0,0,0,0.75)] flex items-center gap-2.5 max-w-[260px] sm:max-w-[320px]"
              role="status"
            >
              <UpgradeIcon type={hud.chestToast.type} className="w-6 h-6 shrink-0" />
              <div className="min-w-0">
                <div className="font-display text-sm sm:text-base font-bold tracking-wide text-[#f7cf6a] leading-tight">
                  {hud.chestToast.title}
                </div>
                <div className="text-xs text-[#dfd5c3] leading-snug">{hud.chestToast.detail}</div>
              </div>
            </div>
          )}

          {hud.missionToast && (
            <div
              key={hud.missionToast.id}
              data-testid="continuous-mission-toast"
              className="mt-2 bg-[#12241d]/96 border border-[#52d6a0] px-3.5 py-2 rounded-md shadow-[0_8px_24px_rgba(0,0,0,0.8)] flex items-center gap-2.5 max-w-[290px] sm:max-w-[350px]"
              role="status"
            >
              <div className="w-7 h-7 rounded bg-[#183b2e] border border-[#62f0b8] flex items-center justify-center font-mono-num text-sm font-bold text-[#62f0b8] shrink-0">
                ₺
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm sm:text-base font-bold tracking-wide text-[#70f2bc] leading-tight">
                  {isTr ? 'GÖREV TAMAMLANDI · YENİ GÖREV AKTİF!' : 'MISSION COMPLETE · NEXT ACTIVE!'}
                </div>
                <div className="text-xs text-[#e6f7ef] leading-snug">
                  {hud.missionToast.title} ·{' '}
                  <strong className="font-mono-num text-[#62f0b8]">
                    +{hud.missionToast.rewardTl} ₺
                  </strong>
                </div>
              </div>
            </div>
          )}

          {hud.achievementToast && (
            <div
              key={hud.achievementToast.id}
              data-testid="achievement-unlock-toast"
              className="mt-2 bg-[#1d1811]/96 border-2 border-[#e0ab43] px-3.5 py-2 rounded-md shadow-[0_10px_28px_rgba(0,0,0,0.85)] flex items-center gap-2.5 max-w-[310px] sm:max-w-[380px]"
              role="status"
            >
              <MedalEmblem tier={hud.achievementToast.tier} unlocked className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <div className="font-display text-sm sm:text-base font-bold tracking-wide text-[#ffd966] leading-tight">
                  {isTr ? 'BAŞARIM AÇILDI!' : 'ACHIEVEMENT UNLOCKED!'} ·{' '}
                  {isTr ? hud.achievementToast.nameTr : hud.achievementToast.nameEn}
                </div>
                <div className="text-xs text-[#f0e5d1] leading-snug">
                  {isTr ? 'Unvan:' : 'Title:'}{' '}
                  <strong className="text-[#ffe294]">
                    {isTr ? hud.achievementToast.titleTr : hud.achievementToast.titleEn}
                  </strong>{' '}
                  ·{' '}
                  <strong className="font-mono-num text-[#62f0b8]">
                    +{hud.achievementToast.rewardTl} ₺
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Score, Coins, Utility Controls & Tactical Minimap */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-start gap-1.5 sm:gap-2">
            <div className="bg-[#141719]/90 border border-[#3d372e] rounded-md px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-[0_4px_14px_rgba(0,0,0,0.65)] text-right">
              <div className="flex items-baseline justify-end gap-2">
                <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#a89e8c] uppercase">
                  {t.scoreLabel}
                </span>
                <span
                  className="font-mono-num text-base sm:text-xl font-bold text-[#f5edd8] leading-none"
                  data-testid="hud-score"
                >
                  {hud.score}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1.5 mt-1">
                <CoinIcon className="w-4 h-4 shrink-0" />
                <span
                  className="font-mono-num text-sm sm:text-base font-bold text-[#f5c851] leading-none"
                  data-testid="hud-coins"
                >
                  {hud.coins}
                </span>
              </div>
              {hud.combo >= 2 && (
                <div className="text-[11px] font-bold text-[#e88a3c] font-mono-num mt-0.5">
                  {t.comboLabel} x{hud.combo}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-1.5 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={hud.muted ? t.unmuteLabel : t.muteLabel}
                title={hud.muted ? t.unmuteLabel : t.muteLabel}
                className="w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center rounded-md bg-[#141719]/90 border border-[#3d372e] text-[#d6cbb8] hover:border-[#7d6c52] hover:text-white active:scale-95 transition-transform cursor-pointer"
              >
                <SoundIcon muted={hud.muted} className="w-5 h-5" />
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
                className="w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center rounded-md bg-[#141719]/90 border border-[#3d372e] text-[#d6cbb8] hover:border-[#7d6c52] hover:text-white active:scale-95 transition-transform cursor-pointer"
              >
                <PauseIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="hidden sm:block relative w-[86px] h-[86px] rounded-full bg-[#121517]/88 border border-[#453e34] overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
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

          {/* Compact Live Zombie Horde Survival Time & Extra Reward Counter */}
          {(hud.hordeEvent.phase === 'warning' || hud.hordeEvent.phase === 'active') && (() => {
            const isActiveHorde = hud.hordeEvent.phase === 'active';
            const ringRadius = 14;
            const ringCircumference = 2 * Math.PI * ringRadius;
            const ringProgress = isActiveHorde
              ? hud.hordeEvent.survivalProgress
              : Math.max(
                  0,
                  Math.min(
                    1,
                    1 - hud.hordeEvent.timeRemaining / Math.max(0.1, hud.hordeEvent.totalDuration)
                  )
                );
            const ringOffset = ringCircumference * (1 - ringProgress);
            const survivedText = formatHordeLiveSeconds(hud.hordeEvent.survivedSeconds);
            const remainingText = formatHordeLiveSeconds(hud.hordeEvent.timeRemaining);
            const totalTargetSec = Math.round(hud.hordeEvent.totalDuration);

            return (
              <div
                data-testid="hud-horde-live-counter"
                data-horde-phase={hud.hordeEvent.phase}
                data-survived-sec={hud.hordeEvent.survivedSeconds.toFixed(1)}
                data-remaining-sec={hud.hordeEvent.timeRemaining.toFixed(1)}
                data-reward-coins={hud.hordeEvent.rewardCoins}
                data-bonus-score={hud.hordeEvent.bonusScore}
                role="status"
                aria-label={
                  isTr
                    ? `Zombi Sürüsü #${hud.hordeEvent.waveNumber} hayatta kalma süresi ${survivedText} saniye, ekstra ödül +${hud.hordeEvent.rewardCoins} Altın ve +${hud.hordeEvent.bonusScore} Puan`
                    : `Zombie Horde #${hud.hordeEvent.waveNumber} survival time ${survivedText} seconds, extra reward +${hud.hordeEvent.rewardCoins} Gold and +${hud.hordeEvent.bonusScore} Points`
                }
                className={`fixed right-2.5 top-[112px] z-20 sm:static sm:right-auto sm:top-auto w-[144px] sm:w-[196px] rounded-md px-2 sm:px-2.5 py-1.5 sm:py-2 border shadow-[0_6px_18px_rgba(0,0,0,0.72)] ${
                  isActiveHorde
                    ? 'bg-[#1c1010]/94 border-[#e84b3c]'
                    : 'bg-[#1b150e]/94 border-[#e59b38]'
                }`}
              >
                <div className="flex items-center gap-2">
                  {/* Live Circular Survival Progress Ring */}
                  <div className="relative w-8 h-8 shrink-0 flex items-center justify-center">
                    <svg
                      viewBox="0 0 36 36"
                      className="w-8 h-8 -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="18"
                        cy="18"
                        r={ringRadius}
                        fill="rgba(12, 10, 10, 0.85)"
                        stroke={isActiveHorde ? 'rgba(255, 110, 92, 0.24)' : 'rgba(245, 178, 72, 0.24)'}
                        strokeWidth="3.2"
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r={ringRadius}
                        fill="none"
                        stroke={isActiveHorde ? '#ff6248' : '#f5b84c'}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference.toFixed(2)}
                        strokeDashoffset={ringOffset.toFixed(2)}
                      />
                    </svg>
                    <span className="absolute font-mono-num text-[10px] font-bold text-[#fff0db] leading-none">
                      #{hud.hordeEvent.waveNumber}
                    </span>
                  </div>

                  {/* Live Survival Time Readout */}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[9px] font-bold uppercase tracking-wider leading-none truncate ${
                        isActiveHorde ? 'text-[#ff8a78]' : 'text-[#ffc86b]'
                      }`}
                    >
                      {isActiveHorde
                        ? isTr
                          ? 'Hayatta Kalma'
                          : 'Survival Time'
                        : isTr
                          ? 'Sürü Başlıyor'
                          : 'Horde Incoming'}
                    </div>
                    <div
                      data-testid="hud-horde-survival-time"
                      className="mt-1 flex items-baseline gap-0.5 font-mono-num tabular-nums leading-none"
                    >
                      {isActiveHorde ? (
                        <>
                          <span className="text-sm sm:text-base font-bold text-[#fff4e3]">
                            {survivedText}
                          </span>
                          <span className="text-[10px] text-[#c4b1a6]">
                            /{totalTargetSec}
                            {isTr ? 'sn' : 's'}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-sm sm:text-base font-bold text-[#ffd166]">
                            {remainingText}
                          </span>
                          <span className="text-[10px] text-[#c4b1a6]">
                            {isTr ? 'sn' : 's'}
                          </span>
                        </>
                      )}
                    </div>
                    {isActiveHorde && (
                      <div
                        data-testid="hud-horde-remaining-time"
                        className="mt-0.5 text-[10px] font-mono-num tabular-nums text-[#ffb3a3] leading-none"
                      >
                        {isTr ? `Kalan ${remainingText}sn` : `${remainingText}s left`}
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Extra Reward Footer */}
                <div
                  data-testid="hud-horde-live-reward"
                  className="mt-1.5 pt-1.5 border-t border-[#362622] flex items-center justify-between gap-1.5"
                >
                  <span className="text-[9px] font-bold uppercase tracking-wider text-[#b5aa98] shrink-0">
                    {isTr ? 'Ekstra Ödül' : 'Bonus'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-num tabular-nums leading-none whitespace-nowrap">
                    <Coins className="w-3 h-3 text-[#ffd15c] shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-[#ffd15c]">
                      +{hud.hordeEvent.rewardCoins}
                    </span>
                    <span aria-hidden="true" className="text-[#6e6257] text-[10px]">
                      ·
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-bold text-[#8fe8be]">
                      +{hud.hordeEvent.bonusScore}P
                    </span>
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Contextual Vehicle Driving Fuel Panel / Entry Prompt */}
      {(hud.inVehicle || (hud.nearVehicle && !hud.isRestingOnRoof)) && (
        <div
          className="pointer-events-auto absolute bottom-[146px] md:bottom-5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 z-20"
          data-testid="vehicle-hud"
        >
          {hud.inVehicle && (
            <div className="w-[248px] sm:w-[290px] bg-[#161718]/94 border border-[#d69e3a] rounded-md px-3.5 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.75)]">
              <div className="flex items-baseline justify-between gap-2 text-[11px] font-bold uppercase tracking-wider">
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
              <div className="relative h-2.5 mt-1 bg-[#261f16] border border-[#0b0d0e] overflow-hidden">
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
              <div className="mt-1 flex items-center justify-between text-[10px] text-[#c7beae]">
                <span>{t.driveHint}</span>
                <span className="font-mono-num font-bold text-[#f2d08a]">{hud.vehicleSpeedKmh} km/h</span>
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
            className="min-h-[44px] px-5 py-2 rounded-md bg-[#87591d] hover:bg-[#a16c24] active:scale-[0.98] border border-[#f5c851] text-[#fff6dd] font-display text-lg font-bold tracking-wider uppercase shadow-[0_6px_20px_rgba(0,0,0,0.72)] transition-all cursor-pointer whitespace-nowrap"
          >
            {hud.inVehicle ? t.exitVehicle : t.enterVehicle}
          </button>
        </div>
      )}

      {/* Contextual Safe-House Rooftop Rest Prompt */}
      {!hud.inVehicle && !hud.nearVehicle && !hud.houseInterior && (hud.nearSafeHouse || hud.isRestingOnRoof) && (
        <div className="pointer-events-auto absolute bottom-[146px] md:bottom-5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-20">
          {hud.isRestingOnRoof && (
            <div className="bg-[#102922]/94 border border-[#45cca4] px-3.5 py-1.5 rounded-md text-xs font-semibold text-[#c4ffed] shadow-[0_6px_18px_rgba(0,0,0,0.7)] text-center whitespace-nowrap">
              {t.roofRestBanner}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {hud.isRestingOnRoof && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="enter-house-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onEnterHouse();
                }}
                className="min-h-[44px] px-5 py-2 rounded-md bg-gradient-to-r from-[#b87324] to-[#965818] hover:from-[#cc812b] hover:to-[#ab651c] active:scale-[0.98] border border-[#f5c85c] text-[#fff6e2] font-display text-lg font-bold tracking-wider uppercase shadow-[0_6px_20px_rgba(0,0,0,0.72)] transition-all cursor-pointer whitespace-nowrap"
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
              className="min-h-[44px] px-5 py-2 rounded-md bg-[#1f755d] hover:bg-[#278f72] active:scale-[0.98] border border-[#6be8c3] text-[#f2fffb] font-display text-lg font-bold tracking-wider uppercase shadow-[0_6px_20px_rgba(0,0,0,0.72)] transition-all cursor-pointer whitespace-nowrap"
            >
              {hud.isRestingOnRoof ? t.leaveRoof : t.climbRoof}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Controls: Touch Joystick + Weapon Quick-Switch + Chrono Watch + Action Buttons */}
      <div className="flex items-end justify-between gap-2 pb-1 sm:pb-2 px-1 sm:px-2">
        <div className="flex items-end gap-2">
          <VirtualJoystick onMove={onTouchMove} />

          {/* Desktop/Tablet In-Game Weapon Hotbar + Arsenal Button */}
          <div className="hidden md:flex items-center gap-1.5 pointer-events-auto bg-[#121518]/90 border border-[#3d372e] rounded-md p-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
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

        <div className="ml-auto flex flex-col items-end gap-2 pointer-events-auto">
          {/* Chrono Watch ("Zaman Saati") Freeze Activation Button */}
          {hud.timeWatchCharges > 0 && !hud.isRestingOnRoof && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-time-freeze-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onActivateTimeFreeze();
              }}
              className="min-h-[44px] px-3.5 py-1.5 rounded-md bg-gradient-to-r from-[#0e425c] via-[#135c7d] to-[#0e425c] hover:brightness-115 active:scale-[0.98] border-2 border-[#6bf0ff] text-[#ebfcff] shadow-[0_0_20px_rgba(74,232,255,0.5)] inline-flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap"
            >
              <img
                src={CHRONO_WATCH_IMAGE}
                alt="Zaman Saati"
                className="w-7 h-7 object-contain shrink-0"
                draggable={false}
              />
              <span className="font-display text-base font-bold tracking-wider uppercase">
                {isTr ? 'Zamanı Dondur (T)' : 'Freeze Time (T)'}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#071d2b] border border-[#72f0ff] font-mono-num text-xs font-bold text-[#8cf8ff]">
                ×{hud.timeWatchCharges}
              </span>
            </button>
          )}

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            {/* Mobile compact Arsenal button */}
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-open-arsenal-mobile-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenArsenal('weapons');
              }}
              className="md:hidden min-h-[40px] px-2.5 rounded-md bg-[#1a1f24]/92 border border-[#594b38] text-[#f2e8d8] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#f2b35e]" />
              <span>{isTr ? 'Cephanelik' : 'Arsenal'}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              disabled={hud.materials <= 0 || hud.isRestingOnRoof || hud.inVehicle}
              data-testid="place-barricade"
              onClick={(e) => {
                e.currentTarget.blur();
                onPlaceBarricade();
              }}
              className={`min-h-[40px] px-3 rounded-md border text-xs font-semibold tracking-wide whitespace-nowrap transition-colors ${
                hud.materials > 0 && !hud.isRestingOnRoof && !hud.inVehicle
                  ? 'bg-[#2a383f]/92 border-[#68cce0] text-[#dcf7ff] hover:bg-[#354852] active:scale-95 cursor-pointer'
                  : 'bg-[#141719]/80 border-[#2d3033] text-[#7a756c] cursor-not-allowed'
              }`}
            >
              {t.placeBarricade} · <span className="font-mono-num font-bold">{hud.materials}</span>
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
              className={`min-h-[40px] px-3.5 rounded-md border text-xs font-semibold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                hud.autoFire
                  ? 'bg-[#6e461f]/95 border-[#e8a948] text-[#fff1cc]'
                  : 'bg-[#141719]/88 border-[#3d372e] text-[#bfb5a3] hover:border-[#6e6352]'
              }`}
            >
              {hud.autoFire ? t.autoFireOn : t.autoFireOff}
            </button>
          </div>

          <TouchFirePad onFire={onTouchFire} label={t.fireButton} />
        </div>
      </div>
    </div>
  );
}

function VirtualJoystick({ onMove }: { onMove: (dx: number, dy: number) => void }) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const maxRadius = 40;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 2 ? Math.sin(angle) * clampedDist : 0;
    setKnob({ x: kx, y: ky, active: true });
    onMove(kx / maxRadius, ky / maxRadius);
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0);
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="Movement Joystick"
      data-testid="touch-joystick"
      onPointerDown={(e) => {
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        reset();
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        reset();
      }}
      className="lg:hidden pointer-events-auto relative w-[116px] h-[116px] rounded-full bg-[#141719]/70 border-2 border-[#4f473b] flex items-center justify-center touch-none select-none shadow-[0_6px_18px_rgba(0,0,0,0.55)]"
    >
      <div className="w-14 h-14 rounded-full border border-[#332e26]" />
      <div
        className={`absolute w-12 h-12 rounded-full border-2 shadow-md transition-colors ${
          knob.active
            ? 'bg-[#c98b34]/90 border-[#f7cf6a]'
            : 'bg-[#2c312e]/90 border-[#6e6454]'
        }`}
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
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
    const dx = (clientX - (rect.left + rect.width * 0.5)) / 36;
    const dy = (clientY - (rect.top + rect.height * 0.5)) / 36;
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
      className={`lg:hidden w-[86px] h-[86px] rounded-full border-2 flex flex-col items-center justify-center gap-0.5 touch-none select-none shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-transform cursor-pointer ${
        pressed
          ? 'bg-[#c44225] border-[#f5c851] text-white scale-95'
          : 'bg-[#8f2e1c]/92 border-[#d4693f] text-[#fff0db]'
      }`}
    >
      <FireButtonIcon className="w-7 h-7" />
      <span className="font-display text-xs font-bold tracking-wider uppercase leading-none">
        {label}
      </span>
    </button>
  );
}
