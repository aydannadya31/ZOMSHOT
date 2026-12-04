import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowUpCircle,
  Award,
  BookmarkCheck,
  Car,
  ChevronRight,
  Clock,
  Cloud,
  CloudCheck,
  Crosshair,
  Crown,
  Heart,
  LogOut,
  Map,
  Play,
  Settings,
  Shield,
  ShoppingBag,
  Trophy,
  Users,
} from 'lucide-react';
import { HUNTER_SHOWCASE_IMAGES } from '../game/hunterMedia';
import {
  formatScorePoints,
  getNextAccountLevelCost,
  isGoogleAuthUser,
  type AccountProgressionState,
} from '../game/accountLevel';
import {
  ACHIEVEMENTS_CATALOG,
  getEquippedTitleLabel,
  type AchievementsProfileState,
} from '../game/achievements';
import {
  OUTFITS_CATALOG,
  OUTFIT_MAP,
  VEHICLES_CATALOG,
  WEAPON_MAP,
  isOutfitUnlocked,
  type OutfitId,
  type WeaponId,
  type WeaponLevelsMap,
} from '../game/arsenal';
import {
  formatLeaderboardCountdown,
  type LeaderboardRow,
} from '../game/cloudSave';
import type { ContinuousMissionState } from '../game/continuousMissions';
import { HUNTER_DOSSIERS, PLAYABLE_HUNTER_ORDER } from '../game/hunters';
import type { Translations } from '../game/i18n';
import { getGameMapSpec, getPaidGameMaps } from '../game/maps';
import { formatTl, type MarketProfileState } from '../game/market';
import type { SavedRunSnapshot } from '../game/savedRun';
import type { GameLanguage } from '../game/settings';
import { getVehicleTotalUpgradeLevel } from '../game/vehiclesAndCorpses';
import type { HunterId } from '../game/types';
import { ZomshotEmblem } from './Icons';
import type { MarketModalTab } from './MarketModal';
import { PWAInstallButton } from './PWAInstallButton';

interface PausedRunSummary {
  round: number;
  score: number;
  mapName: string;
}

interface TitleScreenProps {
  bestScore: number;
  selectedHunter: HunterId;
  portraits: Record<HunterId, string | null>;
  continuousMission: ContinuousMissionState;
  marketProfile: MarketProfileState;
  achievementsProfile: AchievementsProfileState;
  accountProgression: AccountProgressionState;
  hasPausedRun: boolean;
  pausedRunSummary: PausedRunSummary | null;
  savedRun: SavedRunSnapshot | null;
  equippedWeaponId: WeaponId;
  weaponLevels: WeaponLevelsMap;
  equippedOutfitId: OutfitId;
  highestLevelReached: number;
  t: Translations;
  language: GameLanguage;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  cloudSyncing: boolean;
  leaderboard: LeaderboardRow[];
  leaderboardNextRefreshAt: number;
  leaderboardRefreshing: boolean;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onOpenCharacterSelect: () => void;
  onEquipOutfit: (outfitId: OutfitId) => void;
  onOpenArsenal: (tab?: 'weapons' | 'outfits') => void;
  onOpenMarket: (tab?: MarketModalTab) => void;
  onOpenMaps: () => void;
  onOpenAchievements: () => void;
  onOpenAccountLevel: () => void;
  onOpenSettings: () => void;
  onResumePausedRun: () => void;
  onLoadSavedRun: () => void;
  onStart: () => void;
}


export function TitleScreen({
  bestScore,
  selectedHunter,
  portraits,
  continuousMission,
  marketProfile,
  achievementsProfile,
  accountProgression,
  hasPausedRun,
  pausedRunSummary,
  savedRun,
  equippedWeaponId,
  weaponLevels,
  equippedOutfitId,
  highestLevelReached,
  t,
  language,
  user,
  authLoading,
  authError,
  cloudSyncing,
  leaderboard,
  leaderboardNextRefreshAt,
  leaderboardRefreshing,
  onSignInGoogle,
  onSignOutGoogle,
  onOpenCharacterSelect,
  onEquipOutfit,
  onOpenArsenal,
  onOpenMarket,
  onOpenMaps,
  onOpenAchievements,
  onOpenAccountLevel,
  onOpenSettings,
  onResumePausedRun,
  onLoadSavedRun,
  onStart,
}: TitleScreenProps) {
  const isTr = language === 'tr';
  const isGoogleUser = isGoogleAuthUser(user);
  const [countdownNowMs, setCountdownNowMs] = useState<number>(() => Date.now());
  const [showcaseFailed, setShowcaseFailed] = useState<Record<string, boolean>>({});
  const activeHunterDossier = HUNTER_DOSSIERS[selectedHunter];
  const activeHunterShowcase = HUNTER_SHOWCASE_IMAGES[selectedHunter];
  const activeHunterSprite = portraits[selectedHunter];

  useEffect(() => {
    setCountdownNowMs(Date.now());
    const id = window.setInterval(() => {
      setCountdownNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [leaderboardNextRefreshAt]);

  const leaderboardCountdownText = formatLeaderboardCountdown(
    leaderboardNextRefreshAt - countdownNowMs
  );
  const nextLevelCost = getNextAccountLevelCost(accountProgression.accountLevel);
  const canBuyAccountLevel = nextLevelCost > 0 && accountProgression.scorePoints >= nextLevelCost;
  const activeWeapon = WEAPON_MAP[equippedWeaponId];
  const activeOutfit = OUTFIT_MAP[equippedOutfitId];
  const activeMap = getGameMapSpec(marketProfile.selectedMapId);
  const activeMapName = isTr ? activeMap.nameTr : activeMap.nameEn;
  const equippedTitle = getEquippedTitleLabel(achievementsProfile.equippedTitleId, language);
  const unlockedPaidMapsCount = Math.max(0, marketProfile.unlockedMapIds.length - 1);
  const unlockedOutfits = OUTFITS_CATALOG.filter((o) => isOutfitUnlocked(o.id, highestLevelReached));
  const unlockedWeaponCount = Object.values(weaponLevels).filter((lv) => lv > 0).length;
  const missionPct = Math.max(
    0,
    Math.min(100, (continuousMission.progress / Math.max(1, continuousMission.target)) * 100)
  );
  const savedRunMap = savedRun ? getGameMapSpec(savedRun.mapId) : null;
  const savedRunMapName = savedRunMap ? (isTr ? savedRunMap.nameTr : savedRunMap.nameEn) : '';

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-2.5 sm:p-6 lg:p-9 short:p-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] pointer-events-auto overflow-y-auto"
      style={{
        background:
          'linear-gradient(105deg, rgba(11,13,15,0.92) 0%, rgba(13,15,17,0.8) 55%, rgba(11,13,15,0.44) 100%)',
      }}
      data-testid="title-screen"
    >
      {/* Top Bar: Best Score + TL Wallet + Google Auth + Settings & PWA Install */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
          {bestScore > 0 && (
            <div className="text-[11px] sm:text-xs font-medium text-[#b5aa98] bg-[#14171a]/88 border border-[#363129] px-2 sm:px-3 py-1 sm:py-1.5 rounded-md whitespace-nowrap">
              <span className="hidden sm:inline">{t.bestScore} </span>
              <span className="sm:hidden">{isTr ? 'En İyi' : 'Best'} </span>
              <span className="font-mono-num font-bold text-[#f2c864]">{bestScore}</span>
            </div>
          )}

          {/* Market TL Wallet Readout */}
          <button
            type="button"
            data-testid="title-tl-wallet-btn"
            onClick={() => onOpenMarket('products')}
            className="min-h-[34px] sm:min-h-[38px] text-[11px] sm:text-xs font-semibold text-[#c9ffea] bg-[#12221c]/92 hover:bg-[#193027] border border-[#3c8f6f] px-2 sm:px-3 py-1 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#62f0b8] shrink-0" />
            <span data-testid="title-tl-balance" className="font-mono-num font-bold text-[#62f0b8]">
              {formatTl(marketProfile.tlBalance)}
            </span>
            {marketProfile.ownedExtraLives > 0 && (
              <>
                <span className="text-[#4a6b5d]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-0.5 font-mono-num text-[11px] text-[#ff8d98]">
                  <Heart className="w-3 h-3 fill-current shrink-0" />+{marketProfile.ownedExtraLives}
                </span>
              </>
            )}
          </button>

          {/* Permanent Account Level & Spendable Points Readout */}
          <button
            type="button"
            data-testid="title-account-level-btn"
            onClick={onOpenAccountLevel}
            className={`min-h-[34px] sm:min-h-[38px] text-[11px] sm:text-xs font-semibold px-2 sm:px-3 py-1 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors border whitespace-nowrap ${
              canBuyAccountLevel
                ? 'bg-[#2a2112]/94 hover:bg-[#382b16] border-[#e8b048] text-[#fff1cc]'
                : 'bg-[#1a1813]/92 hover:bg-[#242018] border-[#665434] text-[#efe0be]'
            }`}
          >
            <ArrowUpCircle className="w-3.5 h-3.5 text-[#ffd15c] shrink-0" />
            <span data-testid="title-account-level" className="font-mono-num font-bold text-[#ffd15c]">
              Lv.{accountProgression.accountLevel}
            </span>
            <span className="text-[#6e5e40]" aria-hidden="true">
              ·
            </span>
            <span data-testid="title-score-points" className="font-mono-num font-bold text-[#f7ebd2]">
              {formatScorePoints(accountProgression.scorePoints)} P
            </span>
          </button>

          {/* Google Sign-In / Signed-In User Bar */}
          {user ? (
            <div
              data-testid="google-user-card"
              className="flex items-center gap-1.5 sm:gap-2 bg-[#151c19]/92 border border-[#366b56] px-2 sm:px-2.5 py-1 rounded-md shadow-md"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Player'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-[#5ee0b5]/60 object-cover shrink-0"
                />
              ) : (
                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#244236] border border-[#5ee0b5]/60 flex items-center justify-center text-[11px] font-bold text-[#e5fff5] shrink-0">
                  {(user.displayName ?? 'A')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0 leading-tight">
                <div className="text-[11px] sm:text-xs font-bold text-[#f5edd8] truncate max-w-[92px] sm:max-w-[170px]">
                  {user.displayName || user.email?.split('@')[0] || 'Player'}
                </div>
                <div className="hidden sm:flex short:hidden items-center gap-1 text-[10px] text-[#7aeec4]">
                  {cloudSyncing ? (
                    <>
                      <Cloud className="w-3 h-3 shrink-0" />
                      <span>{t.cloudSyncing}</span>
                    </>
                  ) : (
                    <>
                      <CloudCheck className="w-3 h-3 shrink-0" />
                      <span>{t.cloudSynced}</span>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                data-testid="google-signout-btn"
                onClick={onSignOutGoogle}
                title={t.signOut}
                aria-label={t.signOut}
                className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded bg-[#1f2624] hover:bg-[#2c3633] border border-[#3e524a] text-[10px] sm:text-[11px] font-semibold text-[#d3e6de] cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              data-testid="google-signin-btn"
              onClick={onSignInGoogle}
              className="min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1 rounded-md bg-[#f8fafc] hover:bg-white active:scale-[0.98] text-[#171a1d] font-semibold text-[11px] sm:text-xs border border-[#cbd5e1] shadow-[0_4px_14px_rgba(0,0,0,0.45)] inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <GoogleMarkIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{authLoading ? t.googleSigningIn : t.googleSignIn}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <PWAInstallButton t={t} compact />
          <button
            type="button"
            data-testid="open-achievements-btn"
            onClick={onOpenAchievements}
            aria-label={isTr ? 'Başarımlar' : 'Achievements'}
            className="min-h-[34px] sm:min-h-[38px] px-2 sm:px-3 py-1 rounded-md bg-[#1d1912]/94 hover:bg-[#2a2318] active:scale-[0.98] border border-[#8a6c34] hover:border-[#d6a749] text-[#f7ebd2] font-semibold text-[11px] sm:text-xs inline-flex items-center gap-1.5 shadow-md transition-all cursor-pointer whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#ffd15c] shrink-0" />
            <span className="hidden sm:inline">{isTr ? 'Başarımlar' : 'Achievements'}</span>
            <span className="font-mono-num text-[11px] text-[#ffd15c]">
              {achievementsProfile.unlockedIds.length}/{ACHIEVEMENTS_CATALOG.length}
            </span>
          </button>
          <button
            type="button"
            data-testid="open-settings-btn"
            onClick={onOpenSettings}
            aria-label={t.settings}
            className="min-h-[34px] sm:min-h-[38px] px-2 sm:px-3 py-1 rounded-md bg-[#181c20]/92 hover:bg-[#23292f] active:scale-[0.98] border border-[#4a4236] hover:border-[#8a7659] text-[#f2e8d8] font-semibold text-[11px] sm:text-xs inline-flex items-center gap-1.5 shadow-md transition-all cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f2b35e] shrink-0" />
            <span className="hidden sm:inline">{t.settings}</span>
          </button>
        </div>
      </div>

      {authError && (
        <div
          role="alert"
          data-testid="auth-error-banner"
          className="mt-1.5 max-w-md text-[11px] sm:text-xs text-[#ffd2c7] bg-[#2c1514]/92 border border-[#a84336] px-2.5 py-1 rounded-md"
        >
          {authError}
        </div>
      )}

      {/* Main Content Row */}
      <div className="my-auto py-2 sm:py-3 short:py-1.5 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 sm:gap-5 lg:gap-8">
        {/* Left Column: Title Lockup + Characters + Loadout + Resume/Start/Market/Maps CTAs */}
        <div className="max-w-xl w-full">
          <ZomshotEmblem className="w-[144px] sm:w-[240px] lg:w-[285px] short:w-[138px] h-auto -ml-0.5 drop-shadow-[0_8px_20px_rgba(0,0,0,0.85)]" />

          <p className="mt-1 text-[11px] sm:text-xs lg:text-sm text-[#ded6c6] leading-snug sm:leading-relaxed max-w-lg hud-text-shadow line-clamp-2 sm:line-clamp-none short:hidden">
            {t.titleSubtitle}
          </p>

          {/* Character Selection Entry Card (Opens Dedicated CharacterSelectModal) */}
          <div className="mt-2 sm:mt-3 short:mt-1.5 max-w-xl" role="group" aria-label={t.selectCharacter}>
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] text-[#b5aa98] hud-text-shadow shrink-0">
                  {t.selectCharacter}
                </span>
                <span className="text-[#5e564a] text-[10px]" aria-hidden="true">
                  ·
                </span>
                <span
                  data-testid="title-upcoming-hunters-note"
                  className="text-[10px] sm:text-[11px] font-medium text-[#f09e54] truncate"
                >
                  {isTr ? 'Yeni karakterler yakında eklenecek' : 'New characters coming soon'}
                </span>
              </div>
              {equippedTitle && (
                <button
                  type="button"
                  data-testid="title-equipped-title"
                  onClick={onOpenAchievements}
                  className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#ffd966] hover:text-[#ffea9e] cursor-pointer transition-colors shrink-0"
                >
                  <Crown className="w-3 h-3 shrink-0" />
                  <span>{equippedTitle.label}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              data-testid="open-character-select-btn"
              onClick={onOpenCharacterSelect}
              className="group w-full min-h-[60px] sm:min-h-[72px] short:min-h-[54px] text-left rounded-md p-2 sm:p-2.5 flex items-center gap-2.5 sm:gap-3 bg-[#171b1f]/94 hover:bg-[#1f252a]/96 active:scale-[0.99] border border-[#f09e54]/80 hover:border-[#ffb670] shadow-[0_8px_22px_rgba(0,0,0,0.65)] transition-all cursor-pointer"
            >
              <div className="w-11 h-14 sm:w-13 sm:h-16 short:w-10 short:h-12 rounded bg-[#0e1114] border border-[#6e4f2f] shrink-0 overflow-hidden flex items-center justify-center">
                {!showcaseFailed[selectedHunter] ? (
                  <img
                    src={activeHunterShowcase}
                    alt={activeHunterDossier.name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setShowcaseFailed((prev) => ({ ...prev, [selectedHunter]: true }))
                    }
                    className="w-full h-full object-cover object-top"
                    draggable={false}
                  />
                ) : activeHunterSprite ? (
                  <img
                    src={activeHunterSprite}
                    alt={activeHunterDossier.name}
                    className="w-full h-full object-contain scale-105"
                    style={{ imageRendering: 'pixelated' }}
                    draggable={false}
                  />
                ) : (
                  <Users className="w-5 h-5 text-[#9c9282]" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span
                    data-testid="title-active-hunter-name"
                    className="font-display text-base sm:text-xl font-bold tracking-wide text-[#f6eedb] leading-none truncate"
                  >
                    {activeHunterDossier.name}
                  </span>
                  <span className="text-[11px] sm:text-xs font-medium text-[#b5aa98] truncate">
                    {isTr ? activeHunterDossier.roleTr : activeHunterDossier.roleEn}
                  </span>
                </div>
                <div className="mt-1 text-[10px] sm:text-xs font-medium text-[#e8b454] truncate">
                  {t.hunterWeapon[selectedHunter]} · {t.hunterPerk[selectedHunter]}
                </div>
                <div className="hidden sm:block short:hidden mt-0.5 text-[11px] text-[#9e9585] truncate">
                  {isTr
                    ? `${PLAYABLE_HUNTER_ORDER.length} aktif karakter · Detay & TL ile geliştirme için tıkla · Yeni karakterler yolda`
                    : `${PLAYABLE_HUNTER_ORDER.length} active hunters · Click for details & TL stat upgrades · More coming soon`}
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded bg-[#2a2219] group-hover:bg-[#382c1f] border border-[#785432] text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#ffd8a8] transition-colors">
                <Users className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
                <span>{isTr ? 'Karakterler' : 'Hunters'}</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>

            {/* Compact Starter Loadout Strip: Active Weapon + Warrior Outfit + Vehicle TL Upgrades */}
            <div
              className="mt-1.5 sm:mt-2 grid grid-cols-3 gap-1.5 sm:gap-2"
              data-testid="title-loadout-strip"
            >
              <button
                type="button"
                data-testid="title-open-weapons-btn"
                onClick={() => onOpenArsenal('weapons')}
                className="rounded-md p-1.5 sm:p-2 bg-[#15191c]/90 hover:bg-[#1c2126] border border-[#3e362c] hover:border-[#d4964a] flex items-center gap-1.5 sm:gap-2.5 text-left transition-colors cursor-pointer min-w-0"
              >
                <div className="w-8 h-8 sm:w-10 sm:h-10 short:w-7 short:h-7 rounded bg-[#0c0e11] border border-[#322d26] flex items-center justify-center overflow-hidden shrink-0">
                  <img
                    src={activeWeapon.imageUrl}
                    alt={isTr ? activeWeapon.nameTr : activeWeapon.nameEn}
                    className="w-full h-full object-contain p-0.5"
                    draggable={false}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#e8b454]">
                    <Crosshair className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                    <span className="truncate">
                      {isTr ? 'Silah' : 'Weapon'} ({unlockedWeaponCount}/10)
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs font-bold text-[#f5edd8] truncate">
                    {isTr ? activeWeapon.nameTr : activeWeapon.nameEn}
                  </div>
                </div>
              </button>

              <div className="rounded-md p-1.5 sm:p-2 bg-[#15191c]/90 border border-[#34403d] flex items-center justify-between gap-1 sm:gap-2 min-w-0">
                <button
                  type="button"
                  data-testid="title-open-outfits-btn"
                  onClick={() => onOpenArsenal('outfits')}
                  className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 text-left cursor-pointer group"
                >
                  <div className="w-8 h-8 sm:w-10 sm:h-10 short:w-7 short:h-7 rounded bg-[#0c0e11] border border-[#304742] flex items-center justify-center overflow-hidden shrink-0">
                    <img
                      src={activeOutfit.imageUrl}
                      alt={isTr ? activeOutfit.nameTr : activeOutfit.nameEn}
                      className="w-full h-full object-contain p-0.5"
                      draggable={false}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#62e6bc]">
                      <Shield className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                      <span className="truncate">
                        {isTr ? 'Kıyafet' : 'Outfit'} ({unlockedOutfits.length}/10)
                      </span>
                    </div>
                    <div className="text-[11px] sm:text-xs font-bold text-[#f5edd8] truncate group-hover:text-[#9ef5d8]">
                      {isTr ? activeOutfit.nameTr : activeOutfit.nameEn}
                    </div>
                  </div>
                </button>
                {unlockedOutfits.length > 1 && (
                  <button
                    type="button"
                    data-testid="title-cycle-outfit-btn"
                    onClick={() => {
                      const idx = unlockedOutfits.findIndex((o) => o.id === equippedOutfitId);
                      const next = unlockedOutfits[(idx + 1) % unlockedOutfits.length];
                      if (next) onEquipOutfit(next.id);
                    }}
                    className="hidden md:inline-flex px-2 py-1 rounded bg-[#1d2b27] hover:bg-[#273c36] border border-[#457a6b] text-[10px] font-bold uppercase tracking-wider text-[#c5ffeb] shrink-0 cursor-pointer"
                  >
                    {isTr ? 'Değiştir' : 'Switch'}
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid="title-open-vehicles-btn"
                onClick={() => onOpenMarket('vehicles')}
                className="rounded-md p-1.5 sm:p-2 bg-[#15191c]/90 hover:bg-[#1e2126] border border-[#453628] hover:border-[#f2a854] flex items-center gap-1.5 sm:gap-2 text-left transition-colors cursor-pointer min-w-0"
              >
                <div className="w-8 h-8 sm:w-10 sm:h-10 short:w-7 short:h-7 rounded bg-[#0c0e11] border border-[#3a2f24] flex items-center justify-center overflow-hidden shrink-0">
                  <img
                    src={VEHICLES_CATALOG[14]?.imageUrl ?? VEHICLES_CATALOG[0].imageUrl}
                    alt={isTr ? 'Araç Geliştirme' : 'Vehicle Upgrades'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-0.5"
                    draggable={false}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#f2a854]">
                    <Car className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                    <span className="truncate">
                      {isTr ? 'Araçlar' : 'Vehicles'}
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs font-bold text-[#f5edd8] truncate">
                    {getVehicleTotalUpgradeLevel(marketProfile.vehicleUpgrades) > 0
                      ? isTr
                        ? `Sv.+${getVehicleTotalUpgradeLevel(marketProfile.vehicleUpgrades)} · TL`
                        : `Lv.+${getVehicleTotalUpgradeLevel(marketProfile.vehicleUpgrades)} · TL`
                      : isTr
                        ? 'TL Geliştir'
                        : 'TL Upgrade'}
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Resume Paused Run / Load Saved Run Contextual Banner Buttons */}
          {(hasPausedRun || savedRun) && (
            <div className="mt-2 sm:mt-3 flex flex-col sm:flex-row gap-1.5 sm:gap-2">
              {hasPausedRun && (
                <button
                  type="button"
                  data-testid="resume-paused-run-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onResumePausedRun();
                  }}
                  className="flex-1 min-h-[42px] sm:min-h-[48px] px-3 sm:px-4 py-1.5 rounded-md bg-[#187050] hover:bg-[#1f8a63] active:scale-[0.98] border-2 border-[#64f0bc] text-[#effff8] text-left shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-all cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm sm:text-base lg:text-lg font-bold tracking-wider uppercase leading-tight flex items-center gap-1.5 whitespace-nowrap">
                      <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current shrink-0" />
                      <span className="truncate">
                        {isTr ? 'Kaldığın Yerden Devam Et' : 'Resume Current Run'}
                      </span>
                    </div>
                    {pausedRunSummary && (
                      <div className="text-[10px] sm:text-[11px] font-mono-num text-[#b8fce2] truncate">
                        {t.roundLabel} {pausedRunSummary.round} · {pausedRunSummary.score} ·{' '}
                        {pausedRunSummary.mapName}
                      </div>
                    )}
                  </div>
                </button>
              )}

              {savedRun && (
                <button
                  type="button"
                  data-testid="resume-saved-run-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onLoadSavedRun();
                  }}
                  className="flex-1 min-h-[42px] sm:min-h-[48px] px-3 sm:px-4 py-1.5 rounded-md bg-[#18384a] hover:bg-[#1f4961] active:scale-[0.98] border border-[#5cc4f0] text-[#e8f8ff] text-left shadow-[0_6px_18px_rgba(0,0,0,0.6)] transition-all cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm sm:text-base lg:text-lg font-bold tracking-wider uppercase leading-tight flex items-center gap-1.5 whitespace-nowrap">
                      <BookmarkCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7ce0ff] shrink-0" />
                      <span className="truncate">
                        {isTr ? 'Kayıtlı Oyundan Devam Et' : 'Continue Saved Game'}
                      </span>
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-mono-num text-[#b4e4f7] truncate">
                      {t.roundLabel} {savedRun.round} · {savedRun.score} · {savedRunMapName}
                    </div>
                  </div>
                </button>
              )}
            </div>
          )}

          {/* Primary Actions Row: Start + Game Market + Maps + Level Up */}
          <div className="mt-2 sm:mt-3 grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="col-span-3 sm:col-span-1 min-h-[42px] sm:min-h-[46px] px-4 sm:px-5 py-1.5 sm:py-2 rounded-md bg-[#c95628] hover:bg-[#db6432] active:scale-[0.98] text-[#fff6ea] font-display text-lg sm:text-xl font-bold tracking-wider uppercase border border-[#f09e54] shadow-[0_8px_22px_rgba(0,0,0,0.65)] transition-all cursor-pointer whitespace-nowrap"
            >
              {hasPausedRun || savedRun ? (isTr ? 'Yeni Oyun' : 'New Run') : t.startGame}
            </button>

            <button
              type="button"
              data-testid="open-market-btn"
              onClick={() => onOpenMarket('products')}
              className="min-h-[38px] sm:min-h-[46px] px-2 sm:px-3.5 py-1.5 rounded-md bg-[#152922]/94 hover:bg-[#1c382e] active:scale-[0.98] text-[#e6fff5] font-display text-xs sm:text-base lg:text-lg font-bold tracking-wide sm:tracking-wider uppercase border border-[#45b88f] inline-flex items-center justify-center gap-1 sm:gap-1.5 shadow-md transition-all cursor-pointer whitespace-nowrap min-w-0"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#62f0b8] shrink-0" />
              <span className="truncate">{isTr ? 'Market' : 'Market'}</span>
              <span className="hidden sm:inline font-mono-num text-xs sm:text-sm text-[#70f2bc]">
                {formatTl(marketProfile.tlBalance)}
              </span>
            </button>

            <button
              type="button"
              data-testid="open-maps-btn"
              onClick={onOpenMaps}
              className="min-h-[38px] sm:min-h-[46px] px-2 sm:px-3.5 py-1.5 rounded-md bg-[#1a1f24]/94 hover:bg-[#242b32] active:scale-[0.98] text-[#f2e8d8] font-display text-xs sm:text-base lg:text-lg font-bold tracking-wide sm:tracking-wider uppercase border border-[#5e513e] hover:border-[#b09368] inline-flex items-center justify-center gap-1 sm:gap-1.5 shadow-md transition-all cursor-pointer whitespace-nowrap min-w-0"
            >
              <Map className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f2b35e] shrink-0" />
              <span className="truncate">{isTr ? 'Haritalar' : 'Maps'}</span>
              <span className="font-mono-num text-[10px] sm:text-xs text-[#d6c29d]">
                {unlockedPaidMapsCount}/{getPaidGameMaps().length}
              </span>
            </button>

            <button
              type="button"
              data-testid="open-account-level-btn"
              onClick={onOpenAccountLevel}
              className={`min-h-[38px] sm:min-h-[46px] px-2 sm:px-3.5 py-1.5 rounded-md active:scale-[0.98] font-display text-xs sm:text-base lg:text-lg font-bold tracking-wide sm:tracking-wider uppercase border inline-flex items-center justify-center gap-1 sm:gap-1.5 shadow-md transition-all cursor-pointer whitespace-nowrap min-w-0 ${
                canBuyAccountLevel
                  ? 'bg-[#362610]/95 hover:bg-[#473215] border-[#f0b44b] text-[#fff2cc]'
                  : 'bg-[#1d1a14]/94 hover:bg-[#29241b] border-[#6b5634] text-[#f2e4c4]'
              }`}
            >
              <ArrowUpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#ffd15c] shrink-0" />
              <span className="truncate">{isTr ? 'Seviye' : 'Level'}</span>
              <span className="font-mono-num text-[10px] sm:text-xs text-[#ffd15c]">
                Lv.{accountProgression.accountLevel}
              </span>
            </button>
          </div>

          {/* Active Arena Line + Concise mechanic highlights */}
          <div className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-xs text-[#ada391]">
            <span className="text-[#f2c864] font-semibold" data-testid="title-active-map-label">
              {isTr ? 'Alan:' : 'Arena:'} {activeMapName}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline">{t.featureInfiniteCity}</span>
            <span className="hidden md:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden md:inline">
              {isTr ? 'Devamlı Görevlerle TL Kazan' : 'Earn TL via Continuous Missions'}
            </span>
          </div>
        </div>

        {/* Right Column: Cloud Save / Leaderboard + Continuous Missions (TL) */}
        <div className="w-full max-w-md lg:max-w-[336px] flex flex-col gap-2 sm:gap-3">
          {/* Cloud Leaderboard / Google Account Info Card */}
          <section
            aria-label={t.topScores}
            data-testid="cloud-leaderboard-card"
            className="rounded-md p-2.5 sm:p-3.5 bg-[#15181b]/90 border border-[#3d382f] shadow-[0_8px_24px_rgba(0,0,0,0.7)] backdrop-blur-[2px]"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-[#e8b454]">
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>{t.topScores}</span>
                <span
                  data-testid="leaderboard-total-count"
                  className="font-mono-num text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-[#2a2217] border border-[#594426] text-[#ffd15c] tracking-normal"
                >
                  {leaderboard.length > 0
                    ? isTr
                      ? `${leaderboard.length} Oyuncu`
                      : `${leaderboard.length} Players`
                    : isTr
                      ? 'Tümü'
                      : 'All'}
                </span>
              </div>
              <span className="text-[10px] font-semibold text-[#968c7d]">
                {isGoogleUser ? t.cloudSynced : t.guestMode}
              </span>
            </div>
            <div className="hidden sm:block text-[10px] text-[#9c9282] mb-2">
              {isTr
                ? 'Google girişi yapan tüm oyuncuların hesaplanan puan sıralaması'
                : 'Calculated score rankings for all Google-signed-in players'}
            </div>

            {isGoogleUser && user && (() => {
              const myIdx = leaderboard.findIndex((r) => r.uid === user.uid);
              if (myIdx < 0) return null;
              const mine = leaderboard[myIdx];
              return (
                <div
                  data-testid="leaderboard-my-rank"
                  className="mb-1.5 px-2 py-1 rounded bg-[#182922] border border-[#3a6e59] flex items-center justify-between gap-2 text-[10px] sm:text-[11px]"
                >
                  <span className="text-[#9ee8ca] font-semibold truncate">
                    {isTr ? 'Senin Sıran:' : 'Your Rank:'}{' '}
                    <strong className="font-mono-num text-[#ffd15c]">#{myIdx + 1}</strong>
                    <span className="text-[#78a895]">/{leaderboard.length}</span>
                  </span>
                  <span className="font-mono-num font-bold text-[#f7cf6a] shrink-0">
                    {formatScorePoints(mine.rankingScore)} {isTr ? 'Puan' : 'Pts'}
                  </span>
                </div>
              );
            })()}

            {leaderboard.length > 0 ? (
              <div className="flex flex-col gap-1 sm:gap-1.5 max-h-[190px] sm:max-h-[260px] short:max-h-[120px] overflow-y-auto pr-0.5">
                {leaderboard.map((row, index) => {
                  const rowTitle = getEquippedTitleLabel(row.equippedTitleId, language);
                  return (
                    <div
                      key={row.uid}
                      data-testid={`leaderboard-row-${index + 1}`}
                      className={`flex items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs px-1.5 sm:px-2 py-1 sm:py-1.5 rounded ${
                        row.uid === user?.uid
                          ? 'bg-[#212b26] border border-[#3a6e59]'
                          : 'bg-[#1a1d20]/80'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <span
                          className={`font-mono-num text-[10px] sm:text-[11px] font-bold w-5 sm:w-6 shrink-0 ${
                            index === 0
                              ? 'text-[#ffd15c]'
                              : index === 1
                                ? 'text-[#d4e3f2]'
                                : index === 2
                                  ? 'text-[#e8a974]'
                                  : 'text-[#9c9282]'
                          }`}
                        >
                          #{index + 1}
                        </span>
                        {row.photoURL ? (
                          <img
                            src={row.photoURL}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-5 h-5 sm:w-6 sm:h-6 rounded-full border border-[#4a4338] object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#262b30] border border-[#403a31] flex items-center justify-center text-[9px] sm:text-[10px] font-bold text-[#d9ccb4] shrink-0">
                            {(row.displayName || 'A').slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-[#f2eadb] font-semibold truncate leading-tight">
                            {row.displayName}
                          </div>
                          {rowTitle && (
                            <div className="hidden sm:block text-[10px] font-semibold text-[#e8c364] truncate leading-tight">
                              {rowTitle.label}
                            </div>
                          )}
                          <div className="text-[9px] sm:text-[10px] font-mono-num text-[#9fa8a3] leading-tight truncate">
                            Lv.{row.accountLevel} · {row.achievementsCount} {isTr ? 'Bşr' : 'Ach'}
                            <span className="hidden sm:inline">
                              {' '}
                              · {formatScorePoints(row.scorePoints)} P
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-[11px] sm:text-xs font-bold text-[#f7cf6a] leading-none">
                          {formatScorePoints(row.rankingScore)}
                        </div>
                        <div className="hidden sm:block text-[9px] uppercase tracking-wider text-[#8e8577]">
                          {isTr ? 'Puan' : 'Score'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] sm:text-xs text-[#9c9282] leading-snug">{t.noLeaderboardYet}</p>
            )}

            {!isGoogleUser && (
              <p
                className="mt-2 pt-1.5 border-t border-[#2d2922] text-[10px] sm:text-[11px] text-[#c7b9a1] leading-snug"
                data-testid="leaderboard-google-gate"
              >
                {t.leaderboardGuestNotice}
              </p>
            )}

            {/* 5-Minute Leaderboard Refresh Countdown Footer */}
            <div
              className="mt-2 pt-1.5 border-t border-[#2a2721] flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-[#9c9282]"
              data-testid="leaderboard-refresh-countdown"
            >
              <span className="inline-flex items-center gap-1 min-w-0 truncate">
                <Clock className="w-3 h-3 text-[#e8b454] shrink-0" />
                <span className="truncate">{t.leaderboardNextRefreshLabel}</span>
              </span>
              <span className="font-mono-num font-bold text-[#f2d08a] shrink-0">
                {leaderboardRefreshing ? t.leaderboardRefreshing : leaderboardCountdownText}
              </span>
            </div>
          </section>

          {/* Continuous In-Game Missions Card (Earns TL for Market) */}
          <section
            aria-label={isTr ? 'Devamlı Görevler' : 'Continuous Missions'}
            data-testid="title-continuous-mission"
            className="rounded-md p-2.5 sm:p-3.5 border border-[#3c735e] bg-[#131a18]/90 shadow-[0_8px_24px_rgba(0,0,0,0.7)] backdrop-blur-[2px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-[#6ce8b7]">
                {isTr
                  ? `GÖREV #${continuousMission.missionIndex + 1}`
                  : `MISSION #${continuousMission.missionIndex + 1}`}
              </span>
              <span
                data-testid="title-mission-reward-tl"
                className="font-mono-num text-[11px] sm:text-sm font-bold text-[#62f0b8]"
              >
                +{formatTl(continuousMission.rewardTl)}
              </span>
            </div>

            <h2 className="mt-0.5 font-display text-sm sm:text-lg font-bold tracking-wide text-[#f6eedb] leading-snug truncate">
              {isTr ? continuousMission.title : continuousMission.titleEn}
            </h2>
            <p className="hidden sm:block short:hidden mt-0.5 text-xs text-[#a8b5ae] leading-snug">
              {isTr ? continuousMission.hint : continuousMission.hintEn}
            </p>

            <div className="mt-1.5 sm:mt-2">
              <div className="flex items-baseline justify-between text-[11px] sm:text-xs mb-0.5 sm:mb-1">
                <span className="text-[#bfb5a3] font-medium">{t.progressLabel}</span>
                <span
                  className="font-mono-num font-bold text-[#f5edd8]"
                  data-testid="title-mission-progress"
                >
                  {continuousMission.kind === 'no_damage_streak'
                    ? `${continuousMission.progress}${isTr ? 'sn' : 's'} / ${continuousMission.target}${isTr ? 'sn' : 's'}`
                    : `${continuousMission.progress}/${continuousMission.target}`}
                </span>
              </div>
              <div className="h-1.5 sm:h-2 bg-[#1c2623] border border-[#0b0d0e] overflow-hidden">
                <div
                  className="h-full transition-[width] duration-200 bg-gradient-to-r from-[#289e74] to-[#62f0b8]"
                  style={{ width: `${missionPct}%` }}
                />
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[10px] sm:text-[11px] text-[#96a69e] font-mono-num">
              <span>
                {isTr ? 'Tamamlanan' : 'Done'}: {continuousMission.totalCompleted}
              </span>
              <span>
                {isTr ? 'Toplam' : 'Earned'}: {formatTl(continuousMission.totalTlEarned)}
              </span>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Control Hint Line (Desktop keyboard/mouse only — hidden on mobile/touch) */}
      <div className="hidden lg:block short:hidden text-xs text-[#9c9383] hud-text-shadow shrink-0 pt-1">
        {t.controlsHint}
      </div>
    </div>
  );
}

function GoogleMarkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.86c2.26-2.08 3.58-5.15 3.58-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.86-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l3.99 3.09c.95-2.85 3.6-4.97 6.73-4.97Z"
      />
    </svg>
  );
}
