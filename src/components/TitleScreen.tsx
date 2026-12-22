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
  RefreshCw,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Trophy,
  Users,
  WifiOff,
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
  WEAPON_MAP,
  isOutfitUnlocked,
  type OutfitId,
  type WeaponId,
  type WeaponLevelsMap,
} from '../game/arsenal';
import {
  formatLeaderboardCountdown,
  type LeaderboardLoadStatus,
  type LeaderboardRow,
} from '../game/cloudSave';
import type { ContinuousMissionState } from '../game/continuousMissions';
import type { GameModeId } from '../game/extractionMode';
import { HUNTER_DOSSIERS, PLAYABLE_HUNTER_ORDER } from '../game/hunters';
import type { Translations } from '../game/i18n';
import { getGameMapSpec, getPaidGameMaps } from '../game/maps';
import { formatTl, type MarketProfileState } from '../game/market';
import type { SavedRunSnapshot } from '../game/savedRun';
import type { GameLanguage, GameSettings } from '../game/settings';
import { getVehicleTotalUpgradeLevel } from '../game/vehiclesAndCorpses';
import type { WeeklyChallengeEntry, WeeklyChallengeSpec } from '../game/weeklyChallenge';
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
  settings: GameSettings;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  cloudSyncing: boolean;
  leaderboard: LeaderboardRow[];
  leaderboardStatus: LeaderboardLoadStatus;
  myLeaderboardRow: LeaderboardRow | null;
  leaderboardNextRefreshAt: number;
  leaderboardRefreshing: boolean;
  onRetryLeaderboard: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onOpenCharacterSelect: () => void;
  onEquipOutfit: (outfitId: OutfitId) => void;
  onOpenArsenal: (tab?: 'weapons' | 'outfits' | 'mods') => void;
  onOpenMarket: (tab?: MarketModalTab) => void;
  onOpenMaps: () => void;
  onOpenAchievements: () => void;
  onOpenAccountLevel: () => void;
  onOpenSettings: () => void;
  onResumePausedRun: () => void;
  onLoadSavedRun: () => void;
  onStart: () => void;
  gameMode?: GameModeId;
  onSelectGameMode?: (mode: GameModeId) => void;
  weeklyChallenge?: WeeklyChallengeSpec;
  weeklyLeaderboard?: WeeklyChallengeEntry[];
  weeklyLeaderboardStatus?: LeaderboardLoadStatus;
  onRefreshWeeklyLeaderboard?: () => void;
  onStartWeeklyChallenge?: () => void;
  onOpenHideout?: () => void;
  onOpenSeasonPass?: () => void;
  onOpenBestiary?: () => void;
  onOpenClanGhost?: () => void;
  onOpenCoop?: () => void;
  onOpenSandbox?: () => void;
  onOpenCurses?: () => void;
  onOpenStory?: () => void;
  onOpenTournament?: () => void;
  onOpenBountyBoard?: () => void;
  activeCursesCount?: number;
  coopRoomCode?: string | null;
  storyClaimableCount?: number;
  seasonClaimableCount?: number;
  bountyClaimableCount?: number;
  hideoutPendingCoins?: number;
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
  settings,
  user,
  authLoading,
  authError,
  cloudSyncing,
  leaderboard,
  leaderboardStatus,
  myLeaderboardRow,
  leaderboardNextRefreshAt,
  leaderboardRefreshing,
  onRetryLeaderboard,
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
  gameMode = 'survival',
  onSelectGameMode,
  weeklyChallenge,
  weeklyLeaderboard = [],
  weeklyLeaderboardStatus = 'loading',
  onRefreshWeeklyLeaderboard,
  onStartWeeklyChallenge,
  onOpenHideout,
  onOpenSeasonPass,
  onOpenBestiary,
  onOpenClanGhost,
  onOpenCoop,
  onOpenSandbox,
  onOpenCurses,
  onOpenStory,
  onOpenTournament,
  onOpenBountyBoard,
  activeCursesCount = 0,
  coopRoomCode = null,
  storyClaimableCount = 0,
  seasonClaimableCount = 0,
  bountyClaimableCount = 0,
  hideoutPendingCoins = 0,
}: TitleScreenProps) {
  const isTr = language === 'tr';
  const isGoogleUser = isGoogleAuthUser(user);
  const [countdownNowMs, setCountdownNowMs] = useState<number>(() => Date.now());
  const [showcaseFailed, setShowcaseFailed] = useState<Record<string, boolean>>({});
  const [drawerTab, setDrawerTab] = useState<'mission' | 'leaderboard' | 'weekly'>('mission');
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
  const vehicleUpgradeTotal = getVehicleTotalUpgradeLevel(marketProfile.vehicleUpgrades);
  const missionPct = Math.max(
    0,
    Math.min(100, (continuousMission.progress / Math.max(1, continuousMission.target)) * 100)
  );
  const savedRunMap = savedRun ? getGameMapSpec(savedRun.mapId) : null;
  const savedRunMapName = savedRunMap ? (isTr ? savedRunMap.nameTr : savedRunMap.nameEn) : '';

  // Single Primary CTA rule: if paused or saved run exists, resume is the sole amber primary CTA;
  // otherwise "Start / New Run" is the sole amber primary CTA.
  const hasContinuableRun = hasPausedRun || Boolean(savedRun);
  const primaryIsPaused = hasPausedRun;
  const primaryIsSaved = !hasPausedRun && Boolean(savedRun);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-6 lg:p-8 short:p-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pointer-events-auto overflow-y-auto"
      style={{
        background:
          'linear-gradient(108deg, rgba(21,25,30,0.92) 0%, rgba(21,25,30,0.74) 48%, rgba(21,25,30,0.34) 100%)',
      }}
      data-testid="title-screen"
    >
      {/* Compact Top Utility Row: Wallet · Account · Auth · Settings */}
      <header className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-[#F4EFE6]">
          <button
            type="button"
            data-testid="title-tl-wallet-btn"
            onClick={() => onOpenMarket('products')}
            className="min-h-[38px] px-2.5 py-1.5 rounded-md bg-[#20262D]/90 hover:bg-[#29313A] border border-[#F4EFE6]/15 hover:border-[#66D9C3]/60 inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#66D9C3] shrink-0" />
            <span data-testid="title-tl-balance" className="font-mono-num font-bold text-[#66D9C3]">
              {formatTl(marketProfile.tlBalance)}
            </span>
            {marketProfile.ownedExtraLives > 0 && (
              <>
                <span className="text-[#F4EFE6]/30" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-0.5 font-mono-num text-xs text-[#FF7465]">
                  <Heart className="w-3 h-3 fill-current shrink-0" />+{marketProfile.ownedExtraLives}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="title-account-level-btn"
            onClick={onOpenAccountLevel}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors border whitespace-nowrap ${
              canBuyAccountLevel
                ? 'bg-[#2C2518]/92 hover:bg-[#382F1E] border-[#FFC461]/70 text-[#F4EFE6]'
                : 'bg-[#20262D]/88 hover:bg-[#29313A] border-[#F4EFE6]/15 text-[#F4EFE6]'
            }`}
          >
            <ArrowUpCircle className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
            <span data-testid="title-account-level" className="font-mono-num font-bold text-[#FFC461]">
              Lv.{accountProgression.accountLevel}
            </span>
            <span className="text-[#F4EFE6]/30" aria-hidden="true">
              ·
            </span>
            <span data-testid="title-score-points" className="font-mono-num font-semibold text-[#F4EFE6]">
              {formatScorePoints(accountProgression.scorePoints)} P
            </span>
          </button>

          {bestScore > 0 && (
            <div className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#B6B0A4] px-1 whitespace-nowrap">
              <span>{t.bestScore}</span>
              <span className="font-mono-num font-bold text-[#FFC461]">{bestScore}</span>
            </div>
          )}

          {user ? (
            <div
              data-testid="google-user-card"
              className="flex items-center gap-2 bg-[#20262D]/90 border border-[#66D9C3]/35 px-2.5 py-1 rounded-md"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Player'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full border border-[#66D9C3]/60 object-cover shrink-0"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-[#1C332E] border border-[#66D9C3]/60 flex items-center justify-center text-xs font-bold text-[#F4EFE6] shrink-0">
                  {(user.displayName ?? 'A')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-semibold text-[#F4EFE6] truncate max-w-[110px] sm:max-w-[160px]">
                  {user.displayName || user.email?.split('@')[0] || 'Player'}
                </div>
                <div className="hidden sm:flex short:hidden items-center gap-1 text-[11px] text-[#66D9C3]">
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
                className="min-h-[30px] px-2 py-1 rounded bg-[#15191E] hover:bg-[#2A323B] border border-[#F4EFE6]/15 text-xs font-medium text-[#F4EFE6] cursor-pointer inline-flex items-center gap-1"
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
              className="min-h-[38px] px-3 py-1.5 rounded-md bg-[#F4EFE6] hover:bg-white active:scale-[0.98] text-[#15191E] font-semibold text-xs border border-[#F4EFE6] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <GoogleMarkIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{authLoading ? t.googleSigningIn : t.googleSignIn}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton t={t} compact />
          <button
            type="button"
            data-testid="open-settings-btn"
            onClick={onOpenSettings}
            aria-label={t.settings}
            className="min-h-[38px] min-w-[38px] px-2.5 py-1.5 rounded-md bg-[#20262D]/90 hover:bg-[#2A323B] active:scale-[0.98] border border-[#F4EFE6]/16 hover:border-[#FFC461]/55 text-[#F4EFE6] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-[#FFC461] shrink-0" />
            <span className="hidden sm:inline">{t.settings}</span>
          </button>
        </div>
      </header>

      {authError && (
        <div
          role="alert"
          data-testid="auth-error-banner"
          className="mt-2 max-w-md text-xs text-[#F4EFE6] bg-[#361A1A]/94 border border-[#FF7465] px-3 py-1.5 rounded-md"
        >
          {authError}
        </div>
      )}

      {/* Main Layout: Calm Left Focus Stack + Quiet Second-Layer Right Column */}
      <div className="my-auto py-3 sm:py-4 short:py-1.5 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 lg:gap-8">
        {/* Left Focus Column: Emblem -> Primary CTA -> Single Loadout Strip -> Quiet Secondary Links */}
        <div className="w-full max-w-[540px] flex flex-col gap-3 sm:gap-3.5">
          <div>
            <ZomshotEmblem className="w-[156px] sm:w-[235px] lg:w-[272px] short:w-[140px] h-auto -ml-0.5 drop-shadow-[0_8px_20px_rgba(0,0,0,0.85)]" />
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-[#B6B0A4]">
              <span className="text-[#FFC461] font-semibold" data-testid="title-active-map-label">
                {activeMapName}
              </span>
              <span className="text-[#F4EFE6]/30" aria-hidden="true">
                ·
              </span>
              <span>{t.featureInfiniteCity}</span>
            </div>
          </div>

          {/* Primary Action Block: Strictly ONE Kehribar Primary CTA + Calm Secondary Action */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {hasPausedRun && (
              <button
                type="button"
                data-testid="resume-paused-run-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onResumePausedRun();
                }}
                className="flex-1 min-h-[50px] px-4 py-2 rounded-lg bg-[#FFC461] hover:bg-[#ffd080] active:scale-[0.99] border border-[#ffe4ad] text-[#15191E] text-left shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition-colors cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-display text-lg sm:text-xl font-extrabold tracking-wider uppercase leading-tight flex items-center gap-2">
                    <Play className="w-4 h-4 fill-current shrink-0" />
                    <span className="truncate">
                      {isTr ? 'Kaldığın Yerden Devam Et' : 'Resume Current Run'}
                    </span>
                  </div>
                  {pausedRunSummary && (
                    <div className="text-xs font-mono-num font-semibold text-[#15191E]/80 truncate">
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
                className={`flex-1 min-h-[50px] px-4 py-2 rounded-lg active:scale-[0.99] text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  primaryIsSaved
                    ? 'bg-[#FFC461] hover:bg-[#ffd080] border border-[#ffe4ad] text-[#15191E] shadow-[0_10px_28px_rgba(0,0,0,0.55)]'
                    : 'bg-[#20262D]/94 hover:bg-[#29323B] border border-[#66D9C3]/55 text-[#F4EFE6]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-display text-lg sm:text-xl font-extrabold tracking-wider uppercase leading-tight flex items-center gap-2">
                    <BookmarkCheck
                      className={`w-4 h-4 shrink-0 ${primaryIsSaved ? 'text-[#15191E]' : 'text-[#66D9C3]'}`}
                    />
                    <span className="truncate">
                      {isTr ? 'Kayıttan Devam Et' : 'Continue Saved Run'}
                    </span>
                  </div>
                  <div
                    className={`text-xs font-mono-num font-semibold truncate ${
                      primaryIsSaved ? 'text-[#15191E]/80' : 'text-[#66D9C3]'
                    }`}
                  >
                    {t.roundLabel} {savedRun.round} · {savedRun.score} · {savedRunMapName}
                  </div>
                </div>
              </button>
            )}

            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className={`min-h-[50px] px-5 py-2 rounded-lg active:scale-[0.99] font-display text-lg sm:text-xl font-extrabold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-2 ${
                hasContinuableRun
                  ? primaryIsPaused && savedRun
                    ? 'bg-[#20262D]/92 hover:bg-[#2A323B] text-[#F4EFE6] border border-[#F4EFE6]/22'
                    : 'sm:flex-none bg-[#20262D]/92 hover:bg-[#2A323B] text-[#F4EFE6] border border-[#F4EFE6]/25'
                  : 'w-full sm:w-auto sm:min-w-[210px] bg-[#FFC461] hover:bg-[#ffd080] text-[#15191E] border border-[#ffe4ad] shadow-[0_10px_28px_rgba(0,0,0,0.55)]'
              }`}
            >
              {!hasContinuableRun && <Play className="w-4 h-4 fill-current shrink-0" />}
              <span>{hasContinuableRun ? (isTr ? 'Yeni Tur' : 'New Run') : t.startGame}</span>
            </button>
          </div>

          {/* Game Mode Selector Strip: Survival | Extraction (+25 TL) | Weekly | Boss Rush */}
          {onSelectGameMode && (
            <div
              data-testid="title-mode-selector"
              className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-[#15191E]/88 border border-[#F4EFE6]/14 rounded-lg p-1"
            >
              {(
                [
                  {
                    id: 'survival' as GameModeId,
                    label: isTr ? 'Hayatta Kalma' : 'Survival',
                    sub: isTr ? 'Klasik Dalgalar' : 'Classic Waves',
                  },
                  {
                    id: 'extraction' as GameModeId,
                    label: isTr ? 'Tahliye' : 'Extraction',
                    sub: isTr ? '3 Jeneratör · +25₺' : '3 Generators · +25₺',
                  },
                  {
                    id: 'base_defense' as GameModeId,
                    label: isTr ? 'Üs Savunma' : 'Base Defense',
                    sub: isTr ? 'Kule Kur · +50₺' : 'Towers · +50₺',
                  },
                  {
                    id: 'weekly_challenge' as GameModeId,
                    label: isTr ? 'Haftalık' : 'Weekly',
                    sub: weeklyChallenge
                      ? `+${Math.round((weeklyChallenge.scoreBonusMult - 1) * 100)}% ${isTr ? 'Puan' : 'Score'}`
                      : isTr
                        ? 'Özel Kurallar'
                        : 'Special Rules',
                  },
                  {
                    id: 'boss_rush' as GameModeId,
                    label: 'Boss Rush',
                    sub: isTr ? '11 Patron · +40₺' : '11 Bosses · +40₺',
                  },
                ] as const
              ).map((m) => {
                const selected = gameMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`mode-select-${m.id}`}
                    aria-pressed={selected}
                    onClick={() => {
                      onSelectGameMode(m.id);
                      if (m.id === 'weekly_challenge') setDrawerTab('weekly');
                    }}
                    className={`min-h-[44px] px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                      selected
                        ? m.id === 'extraction' || m.id === 'base_defense'
                          ? 'bg-[#20262D] border-[#66D9C3] text-[#66D9C3]'
                          : m.id === 'boss_rush'
                            ? 'bg-[#20262D] border-[#FF7465] text-[#FF7465]'
                            : 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                        : 'bg-transparent border-transparent text-[#B6B0A4] hover:text-[#F4EFE6] hover:bg-[#20262D]/50'
                    }`}
                  >
                    <div className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider leading-tight">
                      {m.label}
                    </div>
                    <div className="text-[10px] text-[#B6B0A4] truncate">{m.sub}</div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Single Unified Loadout Card: Hunter + Unclipped Weapon / Outfit / Vehicles */}
          <div
            className="rounded-lg bg-[#15191E]/90 border border-[#F4EFE6]/14 overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
            role="group"
            aria-label={t.selectCharacter}
          >
            {/* Hunter Row */}
            <button
              type="button"
              data-testid="open-character-select-btn"
              onClick={onOpenCharacterSelect}
              className="group w-full px-3 py-2.5 flex items-center gap-3 hover:bg-[#20262D]/85 transition-colors text-left cursor-pointer"
            >
              <div className="w-12 h-14 sm:w-13 sm:h-15 rounded bg-[#0E1115] border border-[#FFC461]/45 shrink-0 overflow-hidden flex items-center justify-center">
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
                  <Users className="w-5 h-5 text-[#B6B0A4]" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span
                    data-testid="title-active-hunter-name"
                    className="font-display text-xl font-bold tracking-wide text-[#F4EFE6] leading-none"
                  >
                    {activeHunterDossier.name}
                  </span>
                  <span className="text-xs font-medium text-[#B6B0A4]">
                    {isTr ? activeHunterDossier.roleTr : activeHunterDossier.roleEn}
                  </span>
                  {equippedTitle && (
                    <span
                      data-testid="title-equipped-title"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFC461]"
                    >
                      <Crown className="w-3 h-3 shrink-0" />
                      <span>{equippedTitle.label}</span>
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs text-[#FFC461] truncate">
                  {t.hunterWeapon[selectedHunter]} · {t.hunterPerk[selectedHunter]}
                </div>
                <div
                  data-testid="title-upcoming-hunters-note"
                  className="mt-0.5 text-xs text-[#B6B0A4] truncate"
                >
                  {isTr
                    ? `${PLAYABLE_HUNTER_ORDER.length} avcı hazır · Yeni karakterler yakında`
                    : `${PLAYABLE_HUNTER_ORDER.length} hunters ready · New characters coming soon`}
                </div>
              </div>

              <div className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#F4EFE6] group-hover:text-[#FFC461] transition-colors">
                <span>{isTr ? 'Değiştir' : 'Switch'}</span>
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>

            {/* Unclipped Single Loadout Strip: Weapon / Outfit / Vehicles */}
            <div
              data-testid="title-loadout-strip"
              className="border-t border-[#F4EFE6]/12 bg-[#20262D]/55 divide-y sm:divide-y-0 sm:divide-x divide-[#F4EFE6]/10 grid grid-cols-1 sm:grid-cols-3"
            >
              <button
                type="button"
                data-testid="title-open-weapons-btn"
                onClick={() => onOpenArsenal('weapons')}
                className="min-h-[44px] px-3 py-2 hover:bg-[#20262D] flex items-center gap-2 text-left transition-colors cursor-pointer"
              >
                <Crosshair className="w-4 h-4 text-[#FFC461] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] uppercase tracking-wider text-[#B6B0A4] leading-none">
                    {isTr ? 'Silah' : 'Weapon'} ({unlockedWeaponCount}/10)
                  </div>
                  <div className="mt-0.5 text-xs sm:text-sm font-semibold text-[#F4EFE6] leading-snug">
                    {isTr ? activeWeapon.nameTr : activeWeapon.nameEn}
                  </div>
                </div>
              </button>

              <div className="min-h-[44px] px-3 py-2 hover:bg-[#20262D] flex items-center justify-between gap-2 transition-colors">
                <button
                  type="button"
                  data-testid="title-open-outfits-btn"
                  onClick={() => onOpenArsenal('outfits')}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-[#66D9C3] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] uppercase tracking-wider text-[#B6B0A4] leading-none">
                      {isTr ? 'Kıyafet' : 'Outfit'} ({unlockedOutfits.length}/10)
                    </div>
                    <div className="mt-0.5 text-xs sm:text-sm font-semibold text-[#F4EFE6] leading-snug">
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
                    className="px-2 py-1 rounded bg-[#15191E] hover:bg-[#2A333C] border border-[#66D9C3]/40 text-xs font-semibold text-[#66D9C3] shrink-0 cursor-pointer"
                  >
                    ↻
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid="title-open-vehicles-btn"
                onClick={() => onOpenMarket('vehicles')}
                className="min-h-[44px] px-3 py-2 hover:bg-[#20262D] flex items-center gap-2 text-left transition-colors cursor-pointer"
              >
                <Car className="w-4 h-4 text-[#FFC461] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] uppercase tracking-wider text-[#B6B0A4] leading-none">
                    {isTr ? 'Araçlar' : 'Vehicles'}
                  </div>
                  <div className="mt-0.5 text-xs sm:text-sm font-semibold text-[#F4EFE6] leading-snug">
                    {vehicleUpgradeTotal > 0
                      ? isTr
                        ? `Seviye +${vehicleUpgradeTotal}`
                        : `Level +${vehicleUpgradeTotal}`
                      : isTr
                        ? 'TL Geliştir'
                        : 'TL Upgrade'}
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Calm Secondary Navigation Row (Zero Loud Borders / Zero Static Pills) */}
          <nav
            aria-label={isTr ? 'İkincil Menüler' : 'Secondary Menus'}
            className="flex flex-wrap items-center gap-x-1 sm:gap-x-2 gap-y-1 text-xs sm:text-sm font-semibold text-[#F4EFE6]"
          >
            <button
              type="button"
              data-testid="open-maps-btn"
              onClick={onOpenMaps}
              className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#FFC461] transition-colors cursor-pointer"
            >
              <Map className="w-4 h-4 text-[#FFC461] shrink-0" />
              <span>{isTr ? 'Haritalar' : 'Maps'}</span>
              <span className="font-mono-num text-xs text-[#B6B0A4]">
                {unlockedPaidMapsCount}/{getPaidGameMaps().length}
              </span>
            </button>

            <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">
              ·
            </span>

            <button
              type="button"
              data-testid="open-market-btn"
              onClick={() => onOpenMarket('products')}
              className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#66D9C3] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#66D9C3] shrink-0" />
              <span>Market</span>
            </button>

            <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">
              ·
            </span>

            <button
              type="button"
              data-testid="open-account-level-btn"
              onClick={onOpenAccountLevel}
              className={`min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                canBuyAccountLevel ? 'text-[#FFC461]' : 'text-[#F4EFE6] hover:text-[#FFC461]'
              }`}
            >
              <ArrowUpCircle className="w-4 h-4 text-[#FFC461] shrink-0" />
              <span>{isTr ? 'Seviye' : 'Level'}</span>
              <span className="font-mono-num text-xs text-[#B6B0A4]">
                Lv.{accountProgression.accountLevel}
              </span>
            </button>

            <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">
              ·
            </span>

            <button
              type="button"
              data-testid="open-achievements-btn"
              onClick={onOpenAchievements}
              className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#FFC461] transition-colors cursor-pointer"
            >
              <Award className="w-4 h-4 text-[#FFC461] shrink-0" />
              <span>{isTr ? 'Başarımlar' : 'Achievements'}</span>
              <span className="font-mono-num text-xs text-[#B6B0A4]">
                {achievementsProfile.unlockedIds.length}/{ACHIEVEMENTS_CATALOG.length}
              </span>
            </button>

            {onOpenBountyBoard && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-bounty-board-btn"
                  onClick={onOpenBountyBoard}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#FFC461] transition-colors cursor-pointer"
                >
                  <ScrollText className="w-4 h-4 text-[#FFC461] shrink-0" />
                  <span>{isTr ? 'Ödül Panosu' : 'Bounty Board'}</span>
                  {bountyClaimableCount > 0 && (
                    <span
                      data-testid="bounty-board-claimable-badge"
                      className="font-mono-num text-xs font-bold text-[#66D9C3]"
                    >
                      ({bountyClaimableCount})
                    </span>
                  )}
                </button>
              </>
            )}

            {onOpenHideout && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-hideout-btn"
                  onClick={onOpenHideout}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#66D9C3] transition-colors cursor-pointer"
                >
                  <span>{isTr ? 'Üs' : 'Base'}</span>
                  {hideoutPendingCoins > 0 && (
                    <span className="font-mono-num text-xs text-[#FFC461]">+{hideoutPendingCoins}</span>
                  )}
                </button>
              </>
            )}

            {onOpenSeasonPass && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-season-btn"
                  onClick={onOpenSeasonPass}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#FFC461] transition-colors cursor-pointer"
                >
                  <span>{isTr ? 'Sezon' : 'Season'}</span>
                  {seasonClaimableCount > 0 && (
                    <span className="font-mono-num text-xs font-bold text-[#66D9C3]">
                      ({seasonClaimableCount})
                    </span>
                  )}
                </button>
              </>
            )}

            {onOpenBestiary && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-bestiary-btn"
                  onClick={onOpenBestiary}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#FFC461] transition-colors cursor-pointer"
                >
                  <span>{isTr ? 'Rehber' : 'Bestiary'}</span>
                </button>
              </>
            )}

            {onOpenClanGhost && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-clan-ghost-btn"
                  onClick={onOpenClanGhost}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#66D9C3] transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4 text-[#66D9C3] shrink-0" />
                  <span>{isTr ? 'Klan & Hayalet' : 'Squad & Ghost'}</span>
                </button>
              </>
            )}

            {onOpenCoop && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-coop-btn"
                  onClick={onOpenCoop}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#66D9C3] hover:text-[#FFC461] transition-colors cursor-pointer"
                >
                  <span>{coopRoomCode ? `Co-Op (${coopRoomCode})` : 'Co-Op 2–4'}</span>
                </button>
              </>
            )}

            {onOpenSandbox && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-sandbox-btn"
                  onClick={onOpenSandbox}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#FFC461] transition-colors cursor-pointer"
                >
                  <span>{isTr ? 'Atölye' : 'Workshop'}</span>
                </button>
              </>
            )}

            {onOpenCurses && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-curses-btn"
                  onClick={onOpenCurses}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#FF7465] hover:text-[#FFC461] transition-colors cursor-pointer"
                >
                  <span>{isTr ? 'Lanetler' : 'Curses'}</span>
                  {activeCursesCount > 0 && (
                    <span className="font-mono-num text-xs font-bold text-[#FFC461]">
                      ({activeCursesCount})
                    </span>
                  )}
                </button>
              </>
            )}

            {onOpenStory && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-story-btn"
                  onClick={onOpenStory}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#F4EFE6] hover:text-[#66D9C3] transition-colors cursor-pointer"
                >
                  <span>{isTr ? 'Hikâye' : 'Story'}</span>
                  {storyClaimableCount > 0 && (
                    <span className="font-mono-num text-xs font-bold text-[#66D9C3]">
                      ({storyClaimableCount})
                    </span>
                  )}
                </button>
              </>
            )}

            {onOpenTournament && (
              <>
                <span className="text-[#F4EFE6]/25 select-none" aria-hidden="true">·</span>
                <button
                  type="button"
                  data-testid="open-tournament-btn"
                  onClick={onOpenTournament}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md hover:bg-[#20262D]/90 inline-flex items-center gap-1.5 text-[#FFC461] hover:text-[#66D9C3] transition-colors cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>{isTr ? 'Turnuva' : 'Cup'}</span>
                </button>
              </>
            )}
          </nav>
        </div>

        {/* Calm Second-Layer Panel: Continuous Mission + Leaderboard (Tabbed to prevent wall-of-cards clutter) */}
        <aside className="w-full max-w-md lg:max-w-[336px] rounded-lg bg-[#15191E]/88 border border-[#F4EFE6]/14 shadow-[0_12px_32px_rgba(0,0,0,0.58)] overflow-hidden">
          <div
            role="tablist"
            aria-label={isTr ? 'Görev ve Sıralama' : 'Mission and Leaderboard'}
            className={`grid border-b border-[#F4EFE6]/12 bg-[#20262D]/65 ${
              weeklyChallenge ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'mission'}
              data-testid="title-tab-mission"
              onClick={() => setDrawerTab('mission')}
              className={`min-h-[40px] px-2 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 transition-colors cursor-pointer border-b-2 ${
                drawerTab === 'mission'
                  ? 'border-[#66D9C3] text-[#F4EFE6] bg-[#15191E]/75'
                  : 'border-transparent text-[#B6B0A4] hover:text-[#F4EFE6]'
              }`}
            >
              <span className="truncate">
                {isTr ? `Görev #${continuousMission.missionIndex + 1}` : `Mission #${continuousMission.missionIndex + 1}`}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'leaderboard'}
              data-testid="title-tab-leaderboard"
              onClick={() => setDrawerTab('leaderboard')}
              className={`min-h-[40px] px-2 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 transition-colors cursor-pointer border-b-2 ${
                drawerTab === 'leaderboard'
                  ? 'border-[#FFC461] text-[#F4EFE6] bg-[#15191E]/75'
                  : 'border-transparent text-[#B6B0A4] hover:text-[#F4EFE6]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
              <span className="truncate">{t.topScores}</span>
            </button>
            {weeklyChallenge && (
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === 'weekly'}
                data-testid="title-tab-weekly"
                onClick={() => setDrawerTab('weekly')}
                className={`min-h-[40px] px-2 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 transition-colors cursor-pointer border-b-2 ${
                  drawerTab === 'weekly'
                    ? 'border-[#FF7465] text-[#F4EFE6] bg-[#15191E]/75'
                    : 'border-transparent text-[#B6B0A4] hover:text-[#F4EFE6]'
                }`}
              >
                <span className="truncate">{isTr ? 'Haftalık' : 'Weekly'}</span>
              </button>
            )}
          </div>

          {/* Continuous Mission Layer */}
          <section
            aria-label={isTr ? 'Devamlı Görevler' : 'Continuous Missions'}
            data-testid="title-continuous-mission"
            className={`p-3.5 ${drawerTab === 'mission' ? 'block' : 'hidden lg:block lg:border-b lg:border-[#F4EFE6]/10'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#66D9C3]">
                {isTr
                  ? `GÖREV #${continuousMission.missionIndex + 1}`
                  : `MISSION #${continuousMission.missionIndex + 1}`}
              </span>
              <span
                data-testid="title-mission-reward-tl"
                className="font-mono-num text-sm font-bold text-[#66D9C3]"
              >
                +{formatTl(continuousMission.rewardTl)}
              </span>
            </div>

            <h2 className="mt-1 font-display text-lg font-bold tracking-wide text-[#F4EFE6] leading-snug">
              {isTr ? continuousMission.title : continuousMission.titleEn}
            </h2>
            <p className="mt-0.5 text-xs text-[#B6B0A4] leading-snug">
              {isTr ? continuousMission.hint : continuousMission.hintEn}
            </p>

            <div className="mt-2.5">
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="text-[#B6B0A4]">{t.progressLabel}</span>
                <span
                  className="font-mono-num font-bold text-[#F4EFE6]"
                  data-testid="title-mission-progress"
                >
                  {continuousMission.kind === 'no_damage_streak'
                    ? `${continuousMission.progress}${isTr ? 'sn' : 's'} / ${continuousMission.target}${isTr ? 'sn' : 's'}`
                    : `${continuousMission.progress}/${continuousMission.target}`}
                </span>
              </div>
              <div className="h-2 bg-[#20262D] rounded-sm overflow-hidden">
                <div
                  className="h-full transition-[width] duration-200 bg-[#66D9C3]"
                  style={{ width: `${missionPct}%` }}
                />
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs text-[#B6B0A4] font-mono-num">
              <span>
                {isTr ? 'Tamamlanan' : 'Done'}: {continuousMission.totalCompleted}
              </span>
              <span>
                {isTr ? 'Toplam' : 'Earned'}: {formatTl(continuousMission.totalTlEarned)}
              </span>
            </div>
          </section>

          {/* Leaderboard Layer */}
          <section
            aria-label={t.topScores}
            data-testid="cloud-leaderboard-card"
            className={`p-3.5 ${drawerTab === 'leaderboard' ? 'block' : 'hidden'}`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FFC461]">
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>{t.topScores}</span>
                <span
                  data-testid="leaderboard-total-count"
                  className="font-mono-num text-xs text-[#B6B0A4] tracking-normal font-medium"
                >
                  · {leaderboard.length > 0 ? `Top ${leaderboard.length}` : 'Top 50'}
                </span>
              </div>
              <span className="text-xs text-[#B6B0A4]">
                {isGoogleUser ? t.cloudSynced : t.guestMode}
              </span>
            </div>

            <div
              data-testid="leaderboard-unverified-note"
              className="text-xs text-[#B6B0A4] mb-2 leading-snug"
            >
              {t.leaderboardUnverifiedNote}
            </div>

            {isGoogleUser && user && (() => {
              const myIdx = leaderboard.findIndex((r) => r.uid === user.uid);
              const mine = myIdx >= 0 ? leaderboard[myIdx] : myLeaderboardRow;
              if (!mine) {
                if (!settings.leaderboardOptIn) {
                  return (
                    <div
                      data-testid="leaderboard-optin-prompt"
                      className="mb-2 px-2.5 py-2 rounded bg-[#20262D] border border-[#F4EFE6]/15 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-[#F4EFE6] leading-snug">
                        {t.leaderboardOptInDesc}
                      </span>
                      <button
                        type="button"
                        onClick={onOpenSettings}
                        className="px-2.5 py-1 rounded bg-[#15191E] hover:bg-[#2A323B] border border-[#FFC461]/55 text-[#FFC461] text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        {t.settings}
                      </button>
                    </div>
                  );
                }
                return null;
              }
              return (
                <div
                  data-testid="leaderboard-my-rank"
                  className="mb-2 px-2.5 py-1.5 rounded bg-[#1A2926] border border-[#66D9C3]/40 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[#66D9C3] font-semibold truncate">
                    {myIdx >= 0 ? (
                      <>
                        {isTr ? 'Senin Sıran:' : 'Your Rank:'}{' '}
                        <strong className="font-mono-num text-[#FFC461]">#{myIdx + 1}</strong>
                        <span className="text-[#B6B0A4]">/{leaderboard.length}</span>
                      </>
                    ) : (
                      <>
                        {mine.displayName}{' '}
                        <span className="text-[#B6B0A4]">(Top 50+)</span>
                      </>
                    )}
                  </span>
                  <span className="font-mono-num font-bold text-[#FFC461] shrink-0">
                    {formatScorePoints(mine.rankingScore)} {isTr ? 'Puan' : 'Pts'}
                  </span>
                </div>
              );
            })()}

            {leaderboard.length > 0 ? (
              <div className="flex flex-col gap-1 max-h-[220px] short:max-h-[120px] overflow-y-auto pr-0.5">
                {leaderboard.map((row, index) => {
                  const rowTitle = getEquippedTitleLabel(row.equippedTitleId, language);
                  return (
                    <div
                      key={row.uid}
                      data-testid={`leaderboard-row-${index + 1}`}
                      className={`flex items-center justify-between gap-2 text-xs px-2 py-1.5 rounded ${
                        row.uid === user?.uid
                          ? 'bg-[#1A2926] border border-[#66D9C3]/40'
                          : 'bg-[#20262D]/60'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-mono-num text-xs font-bold w-6 shrink-0 ${
                            index === 0
                              ? 'text-[#FFC461]'
                              : index === 1
                                ? 'text-[#F4EFE6]'
                                : index === 2
                                  ? 'text-[#E3A674]'
                                  : 'text-[#B6B0A4]'
                          }`}
                        >
                          #{index + 1}
                        </span>
                        {row.photoURL ? (
                          <img
                            src={row.photoURL}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-full border border-[#F4EFE6]/20 object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-[#15191E] border border-[#F4EFE6]/15 flex items-center justify-center text-xs font-bold text-[#F4EFE6] shrink-0">
                            {(row.displayName || 'A').slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-[#F4EFE6] font-semibold truncate leading-tight">
                            {row.displayName}
                          </div>
                          <div className="text-[11px] font-mono-num text-[#B6B0A4] leading-tight truncate">
                            Lv.{row.accountLevel} · {row.achievementsCount} {isTr ? 'Bşr' : 'Ach'}
                            {rowTitle ? ` · ${rowTitle.label}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num text-xs font-bold text-[#FFC461] shrink-0">
                        {formatScorePoints(row.rankingScore)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : leaderboardStatus === 'loading' ? (
              <div
                role="status"
                data-testid="leaderboard-state-loading"
                className="py-2 text-xs text-[#B6B0A4] flex items-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#FFC461] animate-spin shrink-0" />
                <span>{t.leaderboardLoading}</span>
              </div>
            ) : leaderboardStatus === 'offline' ? (
              <div
                role="status"
                data-testid="leaderboard-state-offline"
                className="py-2 flex items-center justify-between gap-2 text-xs text-[#F4EFE6]"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <WifiOff className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
                  <span className="leading-snug">{t.leaderboardOffline}</span>
                </span>
                <button
                  type="button"
                  onClick={onRetryLeaderboard}
                  className="px-2.5 py-1 rounded bg-[#20262D] hover:bg-[#2A323B] border border-[#F4EFE6]/20 text-xs font-semibold text-[#F4EFE6] shrink-0 cursor-pointer"
                >
                  {t.leaderboardRetry}
                </button>
              </div>
            ) : leaderboardStatus === 'error' ? (
              <div
                role="alert"
                data-testid="leaderboard-state-error"
                className="py-2 flex items-center justify-between gap-2 text-xs text-[#FF7465]"
              >
                <span className="leading-snug">{t.leaderboardError}</span>
                <button
                  type="button"
                  onClick={onRetryLeaderboard}
                  className="px-2.5 py-1 rounded bg-[#20262D] hover:bg-[#2A323B] border border-[#FF7465]/50 text-xs font-semibold text-[#F4EFE6] shrink-0 cursor-pointer"
                >
                  {t.leaderboardRetry}
                </button>
              </div>
            ) : (
              <div
                data-testid="leaderboard-state-empty"
                className="py-2 text-xs text-[#B6B0A4] leading-snug"
              >
                {isTr ? 'Henüz liderlik kaydı yok.' : 'No leaderboard entries yet.'}
              </div>
            )}

            <div className="mt-2.5 pt-2 border-t border-[#F4EFE6]/10 flex items-center justify-between gap-2 text-xs text-[#B6B0A4]">
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <Clock className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
                {leaderboardRefreshing ? (
                  <span>{t.leaderboardRefreshing}</span>
                ) : (
                  <span data-testid="leaderboard-refresh-countdown">
                    {t.leaderboardNextRefreshLabel} {leaderboardCountdownText}
                  </span>
                )}
              </span>
              {!isGoogleUser && (
                <span className="truncate text-[11px] text-[#B6B0A4]">{t.leaderboardGuestNotice}</span>
              )}
            </div>
          </section>

          {/* Weekly Challenge Layer */}
          {weeklyChallenge && (
            <section
              aria-label={isTr ? 'Haftalık Meydan Okuma' : 'Weekly Challenge'}
              data-testid="weekly-challenge-card"
              className={`p-3.5 ${drawerTab === 'weekly' ? 'block' : 'hidden'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.1em] text-[#FF7465]">
                  {weeklyChallenge.weekId}
                </span>
                <span className="font-mono-num text-xs font-bold text-[#FFC461]">
                  +{Math.round((weeklyChallenge.scoreBonusMult - 1) * 100)}% {isTr ? 'Puan' : 'Score'} · +{formatTl(weeklyChallenge.rewardTl)}
                </span>
              </div>
              <h3 className="mt-1 font-display text-lg font-bold text-[#F4EFE6] leading-snug">
                {isTr ? weeklyChallenge.titleTr : weeklyChallenge.titleEn}
              </h3>
              <p className="mt-0.5 text-xs text-[#B6B0A4] leading-snug">
                {isTr ? weeklyChallenge.ruleSummaryTr : weeklyChallenge.ruleSummaryEn}
              </p>

              {onStartWeeklyChallenge && (
                <button
                  type="button"
                  data-testid="start-weekly-challenge-btn"
                  onClick={onStartWeeklyChallenge}
                  className="mt-2.5 min-h-[44px] w-full px-3 py-2 rounded-lg bg-[#FFC461] hover:bg-[#FFD07A] border border-[#FFE0A3] text-[#15191E] font-display text-sm font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isTr ? 'Haftalık Modu Başlat' : 'Start Weekly Challenge'}</span>
                </button>
              )}

              <div className="mt-3 pt-2.5 border-t border-[#F4EFE6]/10">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFC461]">
                    {isTr ? 'Haftalık Liderlik' : 'Weekly Top Scores'}
                  </span>
                  {onRefreshWeeklyLeaderboard && (
                    <button
                      type="button"
                      onClick={onRefreshWeeklyLeaderboard}
                      className="text-xs text-[#B6B0A4] hover:text-[#F4EFE6] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{isTr ? 'Yenile' : 'Refresh'}</span>
                    </button>
                  )}
                </div>
                {weeklyLeaderboard.length > 0 ? (
                  <ol className="space-y-1">
                    {weeklyLeaderboard.slice(0, 5).map((entry, idx) => (
                      <li
                        key={entry.uid}
                        className="flex items-center justify-between gap-2 text-xs px-2 py-1 rounded bg-[#20262D]/70"
                      >
                        <span className="truncate text-[#F4EFE6]">
                          <span className="font-mono-num text-[#FFC461] mr-1.5">#{idx + 1}</span>
                          {entry.displayName}
                        </span>
                        <span className="font-mono-num font-bold text-[#66D9C3] shrink-0">
                          {formatScorePoints(entry.score)}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="text-xs text-[#B6B0A4] py-1">
                    {weeklyLeaderboardStatus === 'loading'
                      ? isTr
                        ? 'Yükleniyor...'
                        : 'Loading...'
                      : isTr
                        ? 'Bu hafta ilk skoru sen kaydet!'
                        : 'Be the first to set a score this week!'}
                  </div>
                )}
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* Bottom Control Hint Line (Desktop only) */}
      <footer className="hidden lg:block short:hidden text-xs text-[#B6B0A4] hud-text-shadow shrink-0 pt-1">
        {t.controlsHint}
      </footer>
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
