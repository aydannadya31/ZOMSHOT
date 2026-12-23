import React, { Suspense, lazy, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowUpCircle,
  Award,
  BookOpen,
  BookmarkCheck,
  Car,
  ChevronRight,
  Clock,
  Cloud,
  CloudCheck,
  Compass,
  Crosshair,
  Crown,
  Flame,
  Heart,
  Home,
  Layers,
  LogOut,
  Map,
  Play,
  Radio,
  RefreshCw,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
  WifiOff,
  Wrench,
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
import type { Arsenal3DPreviewMode } from './Arsenal3DPreview';
import { ZomshotEmblem } from './Icons';
import type { MarketModalTab } from './MarketModal';
import { PWAInstallButton } from './PWAInstallButton';

const LazyArsenal3DPreview = lazy(() =>
  import('./Arsenal3DPreview').then((m) => ({ default: m.Arsenal3DPreview }))
);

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

type HubCategory = 'all' | 'quests' | 'modes' | 'base';

interface HubActionItem {
  id: string;
  testId: string;
  category: Exclude<HubCategory, 'all'>;
  label: string;
  desc: string;
  meta?: string;
  metaTestId?: string;
  metaAccent?: 'amber' | 'teal' | 'coral' | 'muted';
  icon: React.ReactNode;
  highlight?: boolean;
  onClick: () => void;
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
  const [hubCategory, setHubCategory] = useState<HubCategory>('all');
  const [showcase3dMode, setShowcase3dMode] = useState<Arsenal3DPreviewMode>('hunter');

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
  const activeWeaponLevel = Math.max(1, weaponLevels[equippedWeaponId] ?? 1);
  const missionPct = Math.max(
    0,
    Math.min(100, (continuousMission.progress / Math.max(1, continuousMission.target)) * 100)
  );
  const savedRunMap = savedRun ? getGameMapSpec(savedRun.mapId) : null;
  const savedRunMapName = savedRunMap ? (isTr ? savedRunMap.nameTr : savedRunMap.nameEn) : '';

  const hasContinuableRun = hasPausedRun || Boolean(savedRun);
  const primaryIsPaused = hasPausedRun;
  const primaryIsSaved = !hasPausedRun && Boolean(savedRun);

  const questsPendingCount = bountyClaimableCount + seasonClaimableCount + storyClaimableCount;
  const basePendingCount = hideoutPendingCoins > 0 ? 1 : 0;

  // Build organized sub-menu directory (all 14 items preserved with exact testids)
  const hubItems: HubActionItem[] = [
    // Operasyon & Modlar
    {
      id: 'maps',
      testId: 'open-maps-btn',
      category: 'modes',
      label: isTr ? 'Haritalar' : 'Maps',
      desc: isTr ? 'Yeni arenalar & biyomlar' : 'Arenas & biomes',
      meta: `${unlockedPaidMapsCount}/${getPaidGameMaps().length}`,
      metaAccent: 'muted',
      icon: <Map className="w-4 h-4 text-[#FFC461] shrink-0" />,
      onClick: onOpenMaps,
    },
    ...(onOpenCoop
      ? [
          {
            id: 'coop',
            testId: 'open-coop-btn',
            category: 'modes' as const,
            label: coopRoomCode ? `Co-Op (${coopRoomCode})` : 'Co-Op 2–4',
            desc: isTr ? 'Arkadaşlarla çoklu av' : 'Multiplayer squad',
            meta: coopRoomCode ? 'LIVE' : '2–4',
            metaAccent: 'teal' as const,
            icon: <Radio className="w-4 h-4 text-[#66D9C3] shrink-0" />,
            highlight: Boolean(coopRoomCode),
            onClick: onOpenCoop,
          },
        ]
      : []),
    ...(onOpenTournament
      ? [
          {
            id: 'tournament',
            testId: 'open-tournament-btn',
            category: 'modes' as const,
            label: isTr ? 'Turnuva' : 'Cup',
            desc: isTr ? 'Hafta sonu kupa ligi' : 'Weekend cup league',
            meta: isTr ? 'LİG' : 'CUP',
            metaAccent: 'amber' as const,
            icon: <Trophy className="w-4 h-4 text-[#FFC461] shrink-0" />,
            onClick: onOpenTournament,
          },
        ]
      : []),
    ...(onOpenClanGhost
      ? [
          {
            id: 'clan-ghost',
            testId: 'open-clan-ghost-btn',
            category: 'modes' as const,
            label: isTr ? 'Klan & Hayalet' : 'Squad & Ghost',
            desc: isTr ? 'Klan yarışı & hayalet koşu' : 'Squads & ghost runs',
            icon: <Users className="w-4 h-4 text-[#66D9C3] shrink-0" />,
            onClick: onOpenClanGhost,
          },
        ]
      : []),
    ...(onOpenCurses
      ? [
          {
            id: 'curses',
            testId: 'open-curses-btn',
            category: 'modes' as const,
            label: isTr ? 'Lanetler' : 'Curses',
            desc: isTr ? 'Risk & skor çarpanı' : 'Risk & score mult',
            meta: activeCursesCount > 0 ? `(${activeCursesCount})` : undefined,
            metaAccent: 'coral' as const,
            icon: <Flame className="w-4 h-4 text-[#FF7465] shrink-0" />,
            highlight: activeCursesCount > 0,
            onClick: onOpenCurses,
          },
        ]
      : []),
    ...(onOpenSandbox
      ? [
          {
            id: 'sandbox',
            testId: 'open-sandbox-btn',
            category: 'modes' as const,
            label: isTr ? 'Atölye' : 'Workshop',
            desc: isTr ? 'Özel arena & test' : 'Custom sandbox arena',
            icon: <Wrench className="w-4 h-4 text-[#FFC461] shrink-0" />,
            onClick: onOpenSandbox,
          },
        ]
      : []),

    // Görevler & İlerleme
    ...(onOpenBountyBoard
      ? [
          {
            id: 'bounty',
            testId: 'open-bounty-board-btn',
            category: 'quests' as const,
            label: isTr ? 'Ödül Panosu' : 'Bounty Board',
            desc: isTr ? 'Günlük TL & nadir materyal' : 'Daily TL & rare loot',
            meta: bountyClaimableCount > 0 ? `(${bountyClaimableCount})` : undefined,
            metaTestId: bountyClaimableCount > 0 ? 'bounty-board-claimable-badge' : undefined,
            metaAccent: 'teal' as const,
            icon: <ScrollText className="w-4 h-4 text-[#FFC461] shrink-0" />,
            highlight: bountyClaimableCount > 0,
            onClick: onOpenBountyBoard,
          },
        ]
      : []),
    ...(onOpenSeasonPass
      ? [
          {
            id: 'season',
            testId: 'open-season-btn',
            category: 'quests' as const,
            label: isTr ? 'Sezon' : 'Season',
            desc: isTr ? 'Sezon bileti ödülleri' : 'Season pass rewards',
            meta: seasonClaimableCount > 0 ? `(${seasonClaimableCount})` : undefined,
            metaAccent: 'teal' as const,
            icon: <Sparkles className="w-4 h-4 text-[#FFC461] shrink-0" />,
            highlight: seasonClaimableCount > 0,
            onClick: onOpenSeasonPass,
          },
        ]
      : []),
    ...(onOpenStory
      ? [
          {
            id: 'story',
            testId: 'open-story-btn',
            category: 'quests' as const,
            label: isTr ? 'Hikâye' : 'Story',
            desc: isTr ? 'Bölüm görevleri & lore' : 'Campaign & chapters',
            meta: storyClaimableCount > 0 ? `(${storyClaimableCount})` : undefined,
            metaAccent: 'teal' as const,
            icon: <Compass className="w-4 h-4 text-[#66D9C3] shrink-0" />,
            highlight: storyClaimableCount > 0,
            onClick: onOpenStory,
          },
        ]
      : []),
    {
      id: 'account-level',
      testId: 'open-account-level-btn',
      category: 'quests',
      label: isTr ? 'Seviye' : 'Level',
      desc: isTr ? 'Kalıcı avcı statları' : 'Permanent stats',
      meta: `Lv.${accountProgression.accountLevel}`,
      metaAccent: canBuyAccountLevel ? 'amber' : 'muted',
      icon: <ArrowUpCircle className="w-4 h-4 text-[#FFC461] shrink-0" />,
      highlight: canBuyAccountLevel,
      onClick: onOpenAccountLevel,
    },
    {
      id: 'achievements',
      testId: 'open-achievements-btn',
      category: 'quests',
      label: isTr ? 'Başarımlar' : 'Achievements',
      desc: isTr ? 'Ünvan & rozetler' : 'Titles & milestones',
      meta: `${achievementsProfile.unlockedIds.length}/${ACHIEVEMENTS_CATALOG.length}`,
      metaAccent: 'muted',
      icon: <Award className="w-4 h-4 text-[#FFC461] shrink-0" />,
      onClick: onOpenAchievements,
    },

    // Üs & Ekonomi
    {
      id: 'market',
      testId: 'open-market-btn',
      category: 'base',
      label: 'Market',
      desc: isTr ? 'TL, can, harita & araç' : 'TL, lives, maps & gear',
      icon: <ShoppingBag className="w-4 h-4 text-[#66D9C3] shrink-0" />,
      onClick: () => onOpenMarket('products'),
    },
    ...(onOpenHideout
      ? [
          {
            id: 'hideout',
            testId: 'open-hideout-btn',
            category: 'base' as const,
            label: isTr ? 'Üs' : 'Base',
            desc: isTr ? 'Sığınak binaları & gelir' : 'Hideout upgrades & income',
            meta: hideoutPendingCoins > 0 ? `+${hideoutPendingCoins}` : undefined,
            metaAccent: 'amber' as const,
            icon: <Home className="w-4 h-4 text-[#66D9C3] shrink-0" />,
            highlight: hideoutPendingCoins > 0,
            onClick: onOpenHideout,
          },
        ]
      : []),
    ...(onOpenBestiary
      ? [
          {
            id: 'bestiary',
            testId: 'open-bestiary-btn',
            category: 'base' as const,
            label: isTr ? 'Rehber' : 'Bestiary',
            desc: isTr ? 'Zombi & patron arşivi' : 'Zombie & boss archive',
            icon: <BookOpen className="w-4 h-4 text-[#B6B0A4] shrink-0" />,
            onClick: onOpenBestiary,
          },
        ]
      : []),
  ];

  const filteredHubItems =
    hubCategory === 'all' ? hubItems : hubItems.filter((item) => item.category === hubCategory);

  const showcase3dItemName =
    showcase3dMode === 'hunter'
      ? activeHunterDossier.name
      : showcase3dMode === 'weapon'
        ? isTr
          ? activeWeapon.nameTr
          : activeWeapon.nameEn
        : showcase3dMode === 'outfit'
          ? isTr
            ? activeOutfit.nameTr
            : activeOutfit.nameEn
          : isTr
            ? 'Zırhlı Devriye Aracı'
            : 'Armored Patrol Vehicle';

  const showcase3dMetaLine =
    showcase3dMode === 'hunter'
      ? `${isTr ? activeHunterDossier.roleTr : activeHunterDossier.roleEn} · ${t.hunterWeapon[selectedHunter]}`
      : showcase3dMode === 'weapon'
        ? `${isTr ? 'Silah Seviyesi' : 'Weapon Level'} Lv.${activeWeaponLevel}`
        : showcase3dMode === 'outfit'
          ? isTr
            ? 'Aktif Zırh Kıyafeti'
            : 'Active Tactical Outfit'
          : vehicleUpgradeTotal > 0
            ? isTr
              ? `Filo Gelişimi +${vehicleUpgradeTotal}`
              : `Fleet Upgrades +${vehicleUpgradeTotal}`
            : isTr
              ? 'Standart Devriye Şasisi'
              : 'Standard Patrol Chassis';

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-5 lg:p-6 short:p-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pointer-events-auto overflow-y-auto"
      style={{
        background:
          'radial-gradient(ellipse 85% 70% at 52% 45%, rgba(21,25,30,0.68) 0%, rgba(14,17,21,0.92) 100%)',
      }}
      data-testid="title-screen"
    >
      {/* Sleek 3-Zone Top Utility Header */}
      <header className="panel-3d rounded-xl px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        {/* Brand Wordmark + Active Map */}
        <div className="flex items-center gap-3 min-w-0">
          <ZomshotEmblem className="w-[128px] sm:w-[164px] short:w-[116px] h-auto shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]" />
          <div className="hidden md:flex items-center gap-2 pl-3 border-l border-[#F4EFE6]/12 min-w-0">
            <Map className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
            <div className="min-w-0 leading-tight">
              <div
                className="text-xs font-bold text-[#FFC461] truncate"
                data-testid="title-active-map-label"
              >
                {activeMapName}
              </div>
              <div className="text-[11px] text-[#B6B0A4] truncate">{t.featureInfiniteCity}</div>
            </div>
          </div>
        </div>

        {/* Center/Right Telemetry, Account & Settings */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#F4EFE6]">
          <button
            type="button"
            data-testid="title-tl-wallet-btn"
            onClick={() => onOpenMarket('products')}
            className="tile-3d min-h-[38px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
            className={`tile-3d min-h-[38px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              canBuyAccountLevel ? 'border-[#FFC461]/70' : ''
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
            <div className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[#B6B0A4] px-2 whitespace-nowrap">
              <Trophy className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
              <span>{t.bestScore}</span>
              <span className="font-mono-num font-bold text-[#FFC461]">{bestScore}</span>
            </div>
          )}

          {user ? (
            <div
              data-testid="google-user-card"
              className="flex items-center gap-2 bg-[#161B21]/92 border border-[#66D9C3]/35 px-2.5 py-1 rounded-lg"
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
                <div className="text-xs font-semibold text-[#F4EFE6] truncate max-w-[100px] sm:max-w-[140px]">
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
                className="min-h-[30px] px-2 py-1 rounded bg-[#20262D] hover:bg-[#2A323B] border border-[#F4EFE6]/15 text-xs font-medium text-[#F4EFE6] cursor-pointer inline-flex items-center gap-1"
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
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#F4EFE6] hover:bg-white active:scale-[0.98] text-[#15191E] font-semibold text-xs border border-[#F4EFE6] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shadow-[0_3px_0_rgba(0,0,0,0.45)]"
            >
              <GoogleMarkIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{authLoading ? t.googleSigningIn : t.googleSignIn}</span>
            </button>
          )}

          <PWAInstallButton t={t} compact />

          <button
            type="button"
            data-testid="open-settings-btn"
            onClick={onOpenSettings}
            aria-label={t.settings}
            className="tile-3d min-h-[38px] min-w-[38px] px-2.5 py-1.5 rounded-lg text-[#F4EFE6] font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-[#FFC461] shrink-0" />
            <span className="hidden sm:inline">{t.settings}</span>
          </button>
        </div>
      </header>

      {/* Mobile Map Label (hidden on md+ where it lives in top bar) */}
      <div className="md:hidden mt-1.5 flex items-center gap-1.5 text-xs text-[#B6B0A4] px-1">
        <Map className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
        <span className="text-[#FFC461] font-semibold">{activeMapName}</span>
        <span className="text-[#F4EFE6]/30" aria-hidden="true">
          ·
        </span>
        <span className="truncate">{t.featureInfiniteCity}</span>
      </div>

      {authError && (
        <div
          role="alert"
          data-testid="auth-error-banner"
          className="mt-2 max-w-md text-xs text-[#F4EFE6] bg-[#361A1A]/94 border border-[#FF7465] px-3 py-1.5 rounded-lg"
        >
          {authError}
        </div>
      )}

      {/* Main 3-Column 3D Lobby Architecture */}
      <div className="my-auto py-3 sm:py-4 short:py-2 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        {/* LEFT COLUMN (4 cols): Primary Play CTA + Mode Selector + Organized Sub-Menu Command Hub */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          {/* Primary Launch Panel */}
          <div className="panel-3d rounded-xl p-3 flex flex-col gap-2.5">
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch gap-2">
              {hasPausedRun && (
                <button
                  type="button"
                  data-testid="resume-paused-run-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onResumePausedRun();
                  }}
                  className="btn-3d-primary flex-1 min-h-[54px] px-4 py-2 rounded-lg text-left cursor-pointer flex items-center justify-between gap-2"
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
                  className={`flex-1 min-h-[54px] px-4 py-2 rounded-lg text-left cursor-pointer flex items-center justify-between gap-2 ${
                    primaryIsSaved
                      ? 'btn-3d-primary'
                      : 'btn-3d-secondary border-[#66D9C3]/45'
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
                className={`min-h-[54px] px-5 py-2 rounded-lg font-display text-xl font-extrabold tracking-wider uppercase cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-2 ${
                  hasContinuableRun
                    ? primaryIsPaused && savedRun
                      ? 'btn-3d-secondary'
                      : 'btn-3d-secondary sm:flex-none'
                    : 'btn-3d-primary w-full'
                }`}
              >
                {!hasContinuableRun && <Play className="w-4 h-4 fill-current shrink-0" />}
                <span>{hasContinuableRun ? (isTr ? 'Yeni Tur' : 'New Run') : t.startGame}</span>
              </button>
            </div>

            {/* Game Mode Selector */}
            {onSelectGameMode && (
              <div
                data-testid="title-mode-selector"
                className="panel-3d-recessed rounded-lg p-1 grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5 gap-1"
              >
                {(
                  [
                    {
                      id: 'survival' as GameModeId,
                      label: isTr ? 'Hayatta Kalma' : 'Survival',
                      sub: isTr ? 'Klasik' : 'Classic',
                    },
                    {
                      id: 'extraction' as GameModeId,
                      label: isTr ? 'Tahliye' : 'Extraction',
                      sub: '+25₺',
                    },
                    {
                      id: 'base_defense' as GameModeId,
                      label: isTr ? 'Üs Savun' : 'Defense',
                      sub: '+50₺',
                    },
                    {
                      id: 'weekly_challenge' as GameModeId,
                      label: isTr ? 'Haftalık' : 'Weekly',
                      sub: weeklyChallenge
                        ? `+${Math.round((weeklyChallenge.scoreBonusMult - 1) * 100)}%`
                        : isTr
                          ? 'Özel'
                          : 'Special',
                    },
                    {
                      id: 'boss_rush' as GameModeId,
                      label: 'Boss Rush',
                      sub: '+40₺',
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
                      className={`min-h-[42px] px-2 py-1 rounded-md border text-left transition-all cursor-pointer ${
                        selected
                          ? m.id === 'extraction' || m.id === 'base_defense'
                            ? 'bg-[#202B2E] border-[#66D9C3] text-[#66D9C3] shadow-[inset_0_1px_0_rgba(102,217,195,0.25)]'
                            : m.id === 'boss_rush'
                              ? 'bg-[#2E1E1D] border-[#FF7465] text-[#FF7465] shadow-[inset_0_1px_0_rgba(255,116,101,0.25)]'
                              : 'bg-[#2B251A] border-[#FFC461] text-[#FFC461] shadow-[inset_0_1px_0_rgba(255,196,97,0.28)]'
                          : 'bg-transparent border-transparent text-[#B6B0A4] hover:text-[#F4EFE6] hover:bg-[#20262D]/60'
                      }`}
                    >
                      <div className="font-display text-xs font-bold uppercase tracking-wider leading-tight truncate">
                        {m.label}
                      </div>
                      <div className="text-[10px] font-mono-num text-[#B6B0A4] truncate">{m.sub}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Categorized Tactile 3D Sub-Menu Command Hub (Zero messy text-link wall!) */}
          <nav
            aria-label={isTr ? 'İkincil Menüler' : 'Secondary Menus'}
            className="panel-3d rounded-xl overflow-hidden"
          >
            {/* Hub Category Tabs */}
            <div className="px-3 pt-2.5 pb-2 border-b border-[#F4EFE6]/10 flex items-center justify-between gap-2 bg-[#1B2027]/70">
              <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#B6B0A4]">
                {isTr ? 'Komuta Menüsü' : 'Command Hub'}
              </span>
              <div
                role="tablist"
                aria-label={isTr ? 'Menü Kategorileri' : 'Menu Categories'}
                className="panel-3d-recessed rounded-md p-0.5 inline-flex items-center gap-0.5"
              >
                {(
                  [
                    { id: 'all' as HubCategory, label: isTr ? 'Tümü' : 'All', badge: 0 },
                    {
                      id: 'quests' as HubCategory,
                      label: isTr ? 'Görev' : 'Quests',
                      badge: questsPendingCount,
                    },
                    { id: 'modes' as HubCategory, label: isTr ? 'Modlar' : 'Modes', badge: 0 },
                    {
                      id: 'base' as HubCategory,
                      label: isTr ? 'Üs' : 'Base',
                      badge: basePendingCount,
                    },
                  ] as const
                ).map((tab) => {
                  const active = hubCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setHubCategory(tab.id)}
                      className={`px-2 py-1 rounded text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1 ${
                        active
                          ? 'bg-[#29323C] text-[#FFC461] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                          : 'text-[#B6B0A4] hover:text-[#F4EFE6]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.badge > 0 && (
                        <span className="font-mono-num text-[10px] text-[#66D9C3]">
                          ({tab.badge})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hub Grid — compact 2-column tactile 3D tiles (or spacious descriptive cards when filtered) */}
            <div className="p-2.5 grid grid-cols-2 gap-1.5 max-h-[310px] overflow-y-auto">
              {filteredHubItems.map((item) => {
                const metaColorClass =
                  item.metaAccent === 'teal'
                    ? 'text-[#66D9C3]'
                    : item.metaAccent === 'amber'
                      ? 'text-[#FFC461]'
                      : item.metaAccent === 'coral'
                        ? 'text-[#FF7465]'
                        : 'text-[#B6B0A4]';
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={item.testId}
                    onClick={item.onClick}
                    className={`tile-3d min-h-[44px] px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 cursor-pointer ${
                      item.highlight ? 'border-[#66D9C3]/50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {item.icon}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#F4EFE6] truncate leading-tight">
                          {item.label}
                        </div>
                        {hubCategory !== 'all' && (
                          <div className="text-[10px] text-[#B6B0A4] truncate mt-0.5 leading-tight">
                            {item.desc}
                          </div>
                        )}
                      </div>
                    </div>
                    {item.meta && (
                      <span
                        data-testid={item.metaTestId}
                        className={`font-mono-num text-[11px] font-bold shrink-0 ${metaColorClass}`}
                      >
                        {item.meta}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* CENTER COLUMN (5 cols): Interactive Live 3D Showcase Stage + Loadout Dock */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Interactive 3D Pedestal Stage */}
          <div
            className="stage-3d-frame rounded-xl overflow-hidden flex flex-col"
            data-testid="title-3d-showcase-stage"
          >
            {/* 3D Mode Switcher Top Bar */}
            <div className="px-3 py-2 border-b border-[#F4EFE6]/10 bg-[#15191E]/75 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-[0.14em] text-[#FFC461]">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>{isTr ? '3D Canlı Vitrin' : 'Live 3D Stage'}</span>
              </div>
              <div
                role="tablist"
                aria-label={isTr ? '3D Vitrin Modu' : '3D Showcase Mode'}
                className="panel-3d-recessed rounded-md p-0.5 inline-flex items-center gap-0.5"
              >
                {(
                  [
                    { id: 'hunter' as Arsenal3DPreviewMode, label: isTr ? 'Avcı' : 'Hunter' },
                    { id: 'weapon' as Arsenal3DPreviewMode, label: isTr ? 'Silah' : 'Weapon' },
                    { id: 'outfit' as Arsenal3DPreviewMode, label: isTr ? 'Kıyafet' : 'Outfit' },
                    { id: 'vehicle' as Arsenal3DPreviewMode, label: isTr ? 'Araç' : 'Vehicle' },
                  ] as const
                ).map((modeTab) => {
                  const active = showcase3dMode === modeTab.id;
                  return (
                    <button
                      key={modeTab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`title-3d-tab-${modeTab.id}`}
                      onClick={() => setShowcase3dMode(modeTab.id)}
                      className={`px-2 py-1 rounded text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2C3540] text-[#FFC461] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                          : 'text-[#B6B0A4] hover:text-[#F4EFE6]'
                      }`}
                    >
                      {modeTab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Three.js 3D Preview Viewport */}
            <div className="relative h-[225px] sm:h-[265px] lg:h-[296px] short:h-[175px] w-full">
              <Suspense
                fallback={
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#12161B]">
                    {!showcaseFailed[selectedHunter] ? (
                      <img
                        src={activeHunterShowcase}
                        alt={activeHunterDossier.name}
                        className="h-44 object-contain opacity-85"
                        draggable={false}
                      />
                    ) : (
                      <Layers className="w-8 h-8 text-[#FFC461]/70" />
                    )}
                    <span className="text-xs font-mono-num text-[#B6B0A4]">
                      {isTr ? '3D Model Yükleniyor...' : 'Loading 3D Model...'}
                    </span>
                  </div>
                }
              >
                <LazyArsenal3DPreview
                  mode={showcase3dMode}
                  hunterId={selectedHunter}
                  hunterTotalUpgradeLevel={accountProgression.accountLevel}
                  weaponId={equippedWeaponId}
                  weaponLevel={activeWeaponLevel}
                  outfitId={equippedOutfitId}
                  outfitLevel={1}
                  vehicleVariant={0}
                  vehicleHasTurret={(marketProfile.vehicleUpgrades?.turret ?? 0) > 0}
                  vehicleEngineLevel={marketProfile.vehicleUpgrades?.engine ?? 0}
                  vehicleArmorLevel={marketProfile.vehicleUpgrades?.armor ?? 0}
                  vehicleRamLevel={marketProfile.vehicleUpgrades?.ram ?? 0}
                  vehicleTurretLevel={marketProfile.vehicleUpgrades?.turret ?? 0}
                  itemName={showcase3dItemName}
                  itemMetaLine={showcase3dMetaLine}
                  isEquipped
                  isLocked={false}
                  fallbackImageUrl={!showcaseFailed[selectedHunter] ? activeHunterShowcase : activeHunterSprite}
                  language={language}
                  className="h-full w-full rounded-none border-0"
                />
              </Suspense>
            </div>
          </div>

          {/* Unified Loadout Card: Active Hunter + Weapon / Outfit / Vehicles */}
          <div
            className="panel-3d rounded-xl overflow-hidden"
            role="group"
            aria-label={t.selectCharacter}
          >
            {/* Hunter Row */}
            <button
              type="button"
              data-testid="open-character-select-btn"
              onClick={onOpenCharacterSelect}
              className="group w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-[#262E37]/80 transition-colors text-left cursor-pointer"
            >
              <div className="w-12 h-14 rounded-lg bg-[#0E1115] border border-[#FFC461]/45 shrink-0 overflow-hidden flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.55)]">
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
                  className="mt-0.5 text-[11px] text-[#B6B0A4] truncate"
                >
                  {isTr
                    ? `${PLAYABLE_HUNTER_ORDER.length} avcı hazır · Yeni karakterler yakında`
                    : `${PLAYABLE_HUNTER_ORDER.length} hunters ready · New characters coming soon`}
                </div>
              </div>

              <div className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#181D23] border border-[#F4EFE6]/14 group-hover:border-[#FFC461]/55 text-xs font-semibold text-[#F4EFE6] group-hover:text-[#FFC461] transition-colors">
                <span>{isTr ? 'Değiştir' : 'Switch'}</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>

            {/* Loadout Strip: Weapon / Outfit / Vehicles */}
            <div
              data-testid="title-loadout-strip"
              className="border-t border-[#F4EFE6]/10 bg-[#171C22]/75 divide-y sm:divide-y-0 sm:divide-x divide-[#F4EFE6]/10 grid grid-cols-1 sm:grid-cols-3"
            >
              <button
                type="button"
                data-testid="title-open-weapons-btn"
                onClick={() => onOpenArsenal('weapons')}
                className="min-h-[46px] px-3 py-2 hover:bg-[#232A33] flex items-center gap-2 text-left transition-colors cursor-pointer"
              >
                <Crosshair className="w-4 h-4 text-[#FFC461] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] uppercase tracking-wider text-[#B6B0A4] leading-none">
                    {isTr ? 'Silah' : 'Weapon'} ({unlockedWeaponCount}/10)
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#F4EFE6] truncate">
                    {isTr ? activeWeapon.nameTr : activeWeapon.nameEn}
                  </div>
                </div>
              </button>

              <div className="min-h-[46px] px-3 py-2 hover:bg-[#232A33] flex items-center justify-between gap-2 transition-colors">
                <button
                  type="button"
                  data-testid="title-open-outfits-btn"
                  onClick={() => onOpenArsenal('outfits')}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-[#66D9C3] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] uppercase tracking-wider text-[#B6B0A4] leading-none">
                      {isTr ? 'Kıyafet' : 'Outfit'} ({unlockedOutfits.length}/10)
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-[#F4EFE6] truncate">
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
                className="min-h-[46px] px-3 py-2 hover:bg-[#232A33] flex items-center gap-2 text-left transition-colors cursor-pointer"
              >
                <Car className="w-4 h-4 text-[#FFC461] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] uppercase tracking-wider text-[#B6B0A4] leading-none">
                    {isTr ? 'Araçlar' : 'Vehicles'}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#F4EFE6] truncate">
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
        </div>

        {/* RIGHT COLUMN (3 cols): Live Intel Panel (Continuous Mission · Leaderboard · Weekly) */}
        <aside className="lg:col-span-3 panel-3d rounded-xl overflow-hidden">
          <div
            role="tablist"
            aria-label={isTr ? 'Görev ve Sıralama' : 'Mission and Leaderboard'}
            className={`grid border-b border-[#F4EFE6]/12 bg-[#1A2027]/85 ${
              weeklyChallenge ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={drawerTab === 'mission'}
              data-testid="title-tab-mission"
              onClick={() => setDrawerTab('mission')}
              className={`min-h-[42px] px-2 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 transition-colors cursor-pointer border-b-2 ${
                drawerTab === 'mission'
                  ? 'border-[#66D9C3] text-[#F4EFE6] bg-[#232B34]/75'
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
              className={`min-h-[42px] px-2 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 transition-colors cursor-pointer border-b-2 ${
                drawerTab === 'leaderboard'
                  ? 'border-[#FFC461] text-[#F4EFE6] bg-[#232B34]/75'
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
                className={`min-h-[42px] px-2 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 transition-colors cursor-pointer border-b-2 ${
                  drawerTab === 'weekly'
                    ? 'border-[#FF7465] text-[#F4EFE6] bg-[#232B34]/75'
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
              <div className="h-2 panel-3d-recessed rounded-sm overflow-hidden">
                <div
                  className="h-full transition-[width] duration-200 bg-[#66D9C3]"
                  style={{ width: `${missionPct}%` }}
                />
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-xs text-[#B6B0A4] font-mono-num">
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
                      className="mb-2 px-2.5 py-2 rounded-lg bg-[#20262D] border border-[#F4EFE6]/15 flex items-center justify-between gap-2 text-xs"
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
                  className="mb-2 px-2.5 py-1.5 rounded-lg bg-[#1A2926] border border-[#66D9C3]/40 flex items-center justify-between gap-2 text-xs"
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
              <div className="flex flex-col gap-1 max-h-[240px] short:max-h-[120px] overflow-y-auto pr-0.5">
                {leaderboard.map((row, index) => {
                  const rowTitle = getEquippedTitleLabel(row.equippedTitleId, language);
                  return (
                    <div
                      key={row.uid}
                      data-testid={`leaderboard-row-${index + 1}`}
                      className={`flex items-center justify-between gap-2 text-xs px-2 py-1.5 rounded-md ${
                        row.uid === user?.uid
                          ? 'bg-[#1A2926] border border-[#66D9C3]/40'
                          : 'bg-[#20262D]/70 border border-[#F4EFE6]/6'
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
                  className="btn-3d-primary mt-2.5 min-h-[44px] w-full px-3 py-2 rounded-lg font-display text-sm font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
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

      {/* Quiet Bottom Control Hint Bar */}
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
