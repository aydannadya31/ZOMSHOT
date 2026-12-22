import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { Timestamp } from 'firebase/firestore/lite';
import { Clock, Play, ScanEye } from 'lucide-react';
import { GameHUD } from './components/GameHUD';
import { HouseInteriorModal } from './components/HouseInteriorModal';
import type { MarketModalTab } from './components/MarketModal';
import { MobileControlEditorModal } from './components/MobileControlEditorModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { RoguelikePerkModal } from './components/RoguelikePerkModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { GameOverModal, PauseModal, type SaveRunStatus } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { ZombieInspectModal } from './components/ZombieInspectModal';

const AccountLevelModal = lazy(() =>
  import('./components/AccountLevelModal').then((m) => ({ default: m.AccountLevelModal }))
);
const AchievementsModal = lazy(() =>
  import('./components/AchievementsModal').then((m) => ({ default: m.AchievementsModal }))
);
const ArsenalModal = lazy(() =>
  import('./components/ArsenalModal').then((m) => ({ default: m.ArsenalModal }))
);
const CharacterSelectModal = lazy(() =>
  import('./components/CharacterSelectModal').then((m) => ({ default: m.CharacterSelectModal }))
);
const MapsModal = lazy(() =>
  import('./components/MapsModal').then((m) => ({ default: m.MapsModal }))
);
const MarketModal = lazy(() =>
  import('./components/MarketModal').then((m) => ({ default: m.MarketModal }))
);
const HideoutModal = lazy(() =>
  import('./components/HideoutModal').then((m) => ({ default: m.HideoutModal }))
);
const BestiaryModal = lazy(() =>
  import('./components/BestiaryModal').then((m) => ({ default: m.BestiaryModal }))
);
const SeasonPassModal = lazy(() =>
  import('./components/SeasonPassModal').then((m) => ({ default: m.SeasonPassModal }))
);
const ClanAndGhostModal = lazy(() =>
  import('./components/ClanAndGhostModal').then((m) => ({ default: m.ClanAndGhostModal }))
);
const CoopLobbyModal = lazy(() =>
  import('./components/CoopLobbyModal').then((m) => ({ default: m.CoopLobbyModal }))
);
const SandboxEditorModal = lazy(() =>
  import('./components/SandboxEditorModal').then((m) => ({ default: m.SandboxEditorModal }))
);
const CurseModifiersModal = lazy(() =>
  import('./components/CurseModifiersModal').then((m) => ({ default: m.CurseModifiersModal }))
);
const TournamentCupModal = lazy(() =>
  import('./components/TournamentCupModal').then((m) => ({ default: m.TournamentCupModal }))
);
const PhotoReplayModal = lazy(() =>
  import('./components/PhotoReplayModal').then((m) => ({ default: m.PhotoReplayModal }))
);
const SafeHouseStoryModal = lazy(() =>
  import('./components/SafeHouseStoryModal').then((m) => ({ default: m.SafeHouseStoryModal }))
);
const BountyBoardModal = lazy(() =>
  import('./components/BountyBoardModal').then((m) => ({ default: m.BountyBoardModal }))
);
import {
  completeGoogleRedirectSignIn,
  signInWithGoogle,
  signOutGoogle,
  subscribeToAuth,
  subscribeToNativeAuthDeepLinks,
  testFirebaseConnection,
} from './firebase';
import {
  createInitialAccountProgression,
  creditScorePoints,
  isGoogleAuthUser,
  loadAccountProgression,
  mergeAccountProgression,
  purchaseAccountLevel,
  sanitizeAccountProgression,
  saveAccountProgression,
  type AccountProgressionState,
} from './game/accountLevel';
import {
  createInitialAchievementsProfile,
  equipAchievementTitle,
  loadAchievementsProfile,
  mergeAchievementsProfiles,
  sanitizeAchievementsProfile,
  saveAchievementsProfile,
  type AchievementId,
  type AchievementsProfileState,
} from './game/achievements';
import {
  CHRONO_WATCH_IMAGE,
  createInitialOutfitLevels,
  createInitialWeaponLevels,
  type OutfitId,
  type WeaponId,
} from './game/arsenal';
import {
  GUEST_ACCOUNT_SCOPE,
  setActiveAccountScope,
} from './game/accountStorage';
import {
  LEADERBOARD_REFRESH_INTERVAL_MS,
  fetchLeaderboardSnapshot,
  loadUserCloudSave,
  removeUserFromLeaderboard,
  syncUserCloudSave,
  type LeaderboardLoadStatus,
  type LeaderboardRow,
} from './game/cloudSave';
import {
  buildContinuousMission,
  loadContinuousMissionState,
  saveContinuousMissionState,
  type ContinuousMissionState,
} from './game/continuousMissions';
import {
  claimDailyAllClearBonus,
  claimDailyMissionReward,
  claimQuestBountyReward,
  craftRareMaterialRecipe,
  createInitialBountyBoardState,
  getClaimableBountyBoardCount,
  loadBountyBoardState,
  recordBountyBoardProgress,
  rerollDailyMission,
  saveBountyBoardState,
  syncBountyBoardDailyReset,
  type BountyBoardState,
  type BountyObjectiveKind,
  type BountyRewardBundle,
} from './game/bountyBoard';
import { GameEngine } from './game/engine';
import { createInitialHordeState, toHordeHudState } from './game/hordeEvent';
import type { HunterStatKey } from './game/hunters';
import { getTranslations } from './game/i18n';
import { getGameMapSpec, type GameMapId } from './game/maps';
import {
  consumeOwnedExtraLife,
  convertAllCoinsToTl,
  createInitialMarketProfile,
  creditCoinVault,
  creditTurkishLira,
  loadMarketProfile,
  mergeMarketProfiles,
  purchaseHunterStatUpgrade,
  purchaseLevelCrystal,
  purchaseMapLicense,
  purchaseMarketOutfitUpgrade,
  purchaseMarketProduct,
  purchaseMarketWeaponUpgrade,
  purchaseTlWithCoins,
  purchaseVehicleUpgrade,
  saveMarketProfile,
  selectUnlockedMap,
  type CoinToTlPackageId,
  type MarketProductId,
  type MarketProfileState,
} from './game/market';
import type { VehicleUpgradeKey } from './game/vehiclesAndCorpses';
import {
  DEFAULT_ROUND_DURATION,
  HUNTER_PROFILES,
  MAX_LIVES,
  clearBestScore,
  createInitialUpgrades,
  isValidHunterId,
  loadBestScore,
} from './game/rules';
import {
  clearSavedRun,
  loadSavedRun,
  saveSavedRun,
  type SavedRunSnapshot,
} from './game/savedRun';
import {
  loadGameSettings,
  saveGameSettings,
  type GameSettings,
} from './game/settings';
import { createInitialActiveSkillState } from './game/activeSkills';
import { createInitialExtractionState, type GameModeId } from './game/extractionMode';
import {
  loadMobileControlLayout,
  saveMobileControlLayout,
  type MobileControlLayout,
} from './game/mobileControls';
import type { RoguelikePerkId } from './game/roguelikePerks';
import {
  MAX_DRONE_LEVEL,
  getDroneUpgradeCost,
  loadCompanionConfig,
  saveCompanionConfig,
  type CompanionConfig,
} from './game/tacticalDefense';
import {
  loadWeaponModLoadout,
  purchaseOrEquipWeaponAttachment,
  purchaseOrEquipWeaponElement,
  saveWeaponModLoadout,
  type WeaponAttachmentId,
  type WeaponElementId,
  type WeaponModLoadout,
} from './game/weaponMods';
import { createInitialWeatherState } from './game/weatherSystem';
import {
  fetchWeeklyChallengeLeaderboard,
  getActiveWeeklyChallenge,
  submitWeeklyChallengeScore,
  type WeeklyChallengeEntry,
} from './game/weeklyChallenge';
import {
  createInitialDashState,
  createInitialMeleeState,
} from './game/combatActions';
import {
  claimHideoutPassiveCoins,
  computePendingHideoutCoins,
  loadHideoutState,
  saveHideoutState,
  upgradeHideoutFacility,
  type HideoutFacilityId,
  type HideoutState,
} from './game/hideout';
import {
  addBossCores,
  evolveWeapon,
  loadWeaponEvolutionState,
  saveWeaponEvolutionState,
  type WeaponEvolutionState,
} from './game/weaponEvolution';
import { createInitialBossRushState } from './game/bossRush';
import {
  loadBestiaryState,
  recordBestiaryKill,
  saveBestiaryState,
  type BestiaryEntryId,
  type BestiaryState,
} from './game/bestiary';
import {
  addSeasonXp,
  claimDailyLoginReward,
  claimSeasonTierReward,
  countClaimableSeasonRewards,
  loadSeasonPassState,
  saveSeasonPassState,
  type SeasonPassState,
} from './game/seasonPass';
import {
  contributeRunToClan,
  createClan,
  fetchClanById,
  fetchPublicGhostRuns,
  fetchTopClans,
  joinClan,
  leaveClan,
  loadLocalFallbackClan,
  loadPersonalBestGhost,
  loadSavedMyClanId,
  savePersonalBestGhostIfHigher,
  uploadGhostRun,
  type ClanSummary,
  type GhostRunRecord,
} from './game/clansAndGhosts';
import { downloadRunSummaryCard } from './game/runCardExport';
import {
  loadActiveCurses,
  saveActiveCurses,
  toggleCurseModifier,
  type CurseModifierId,
} from './game/curseModifiers';
import {
  assignSecondaryWeapon,
  loadDualWieldLoadout,
  saveDualWieldLoadout,
  toggleDualWieldMode,
  type DualWieldLoadout,
} from './game/dualWield';
import {
  createInitialBaseDefenseState,
  type DefenseTowerKind,
} from './game/baseDefense';
import {
  createInitialVehicleNitroState,
  loadVehicleTurretLoadout,
  saveVehicleTurretLoadout,
  unlockVehicleTurretModule,
  type VehicleTurretLoadout,
  type VehicleTurretModuleId,
} from './game/vehicleTurrets';
import {
  SAFEHOUSE_STORY_CHAPTERS,
  canClaimStoryChapter,
  claimStoryChapter,
  loadStoryState,
  recordStoryProgress,
  saveStoryState,
  toggleStoryGear,
  type SafeHouseStoryState,
  type StoryGearSlotId,
  type StoryObjectiveKind,
} from './game/safehouseStory';
import type { ReplayFrame } from './game/replayAndPhoto';
import {
  loadSavedSandboxMap,
  publishWorkshopMap,
  saveSandboxMapLocal,
  type SandboxMapConfig,
} from './game/sandboxEditor';
import {
  getActiveTournamentCup,
  submitTournamentScore,
} from './game/tournamentCup';
import {
  claimCoopSupplyCrate,
  createCoopRoom,
  dropCoopSupplyCrate,
  joinCoopRoom,
  leaveCoopRoom,
  reviveCoopTeammate,
  setCoopRoomStatus,
  subscribeCoopRoom,
  syncCoopPlayerState,
  type CoopPlayerState,
  type CoopRoomInfo,
  type CoopSupplyDrop,
} from './game/coopMultiplayer';
import type { GamePhase, HudSnapshot, HunterId, RunSummary, UpgradeKey } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  round: 1,
  timeRemaining: DEFAULT_ROUND_DURATION,
  roundDuration: DEFAULT_ROUND_DURATION,
  score: 0,
  bestScore: 0,
  coins: 0,
  kills: 0,
  roundKills: 0,
  combo: 0,
  lives: MAX_LIVES,
  maxLives: MAX_LIVES,
  hp: 100,
  displayHp: 100,
  maxHp: 100,
  shield: 40,
  maxShield: 40,
  upgrades: createInitialUpgrades(),
  hunterId: 'male',
  characterSkinId: 'default',
  weaponName: 'Boru Tabanca',
  speedBoostActive: false,
  weaponBoostActive: false,
  protectionActive: false,
  protectionRemaining: 0,
  hasSuperOrb: false,
  hasAllUpgradesMaxed: false,
  isBossRound: false,
  bossName: null,
  bossTier: 0,
  bossArmorPct: 0,
  bossHp: 0,
  bossMaxHp: 0,
  bossDefeated: false,
  chunksDiscovered: 1,
  nearestChestAngle: null,
  nearestChestDist: null,
  chestToast: null,
  materials: 2,
  activeBarricadeCount: 0,
  barricadePlacementMode: false,
  nearSafeHouse: false,
  isRestingOnRoof: false,
  houseInterior: null,
  inVehicle: false,
  nearVehicle: false,
  vehicleFuel: 0,
  vehicleMaxFuel: 100,
  vehicleSpeedKmh: 0,
  vehicleName: null,
  vehicleHasTurret: false,
  equippedWeaponId: 'pipe_pistol',
  weaponLevels: createInitialWeaponLevels(),
  equippedOutfitId: 'street_leather',
  outfitLevels: createInitialOutfitLevels(),
  highestLevelReached: 1,
  timeWatchCharges: 0,
  timeFrozen: false,
  frozenZombieCount: 0,
  zombieInspection: null,
  lifestealActive: false,
  autoFire: true,
  muted: false,
  mapId: 'standard',
  mapName: 'Karanlık Şehir Merkezi',
  mapNameEn: 'Dark City Center',
  hasPausedRun: false,
  continuousMission: loadContinuousMissionState(),
  missionToast: null,
  achievementToast: null,
  equippedTitleId: null,
  accountLevel: 1,
  hordeEvent: toHordeHudState(createInitialHordeState()),
  hordeAlertToast: null,
  hordeToast: null,
  systemStatusToast: null,
  bloodFilterEnabled: true,
  lowEffectsMode: false,
  tookDamageThisRound: false,
  minimapBlips: [],
  minimapObstacles: [],
  gameMode: 'survival',
  activeSkill: createInitialActiveSkillState('male'),
  roguelikePerks: {},
  pendingPerkChoices: null,
  bossEnraged: false,
  bossSpecialLabel: null,
  selectedTrapKind: 'mine',
  activeTrapCount: 0,
  equippedElement: 'standard',
  equippedAttachment: 'none',
  droneLevel: 1,
  droneActive: true,
  droneManualControl: false,
  allyHunterId: null,
  extraction: createInitialExtractionState(false),
  extractionTargetAngle: null,
  extractionTargetDist: null,
  extractionTargetLabel: null,
  weather: createInitialWeatherState(false),
  weeklyChallengeTitle: null,
  weeklyChallengeWeekId: null,
  dash: createInitialDashState(),
  melee: createInitialMeleeState(),
  worldEvent: null,
  worldEventAngle: null,
  worldEventDist: null,
  bossRush: createInitialBossRushState(false),
  ghostPaceDelta: null,
  ghostName: null,
  bossCores: 0,
  weaponEvolved: false,
  hideoutDamageBonusPct: 0,
  secondaryWeaponId: null,
  dualWieldActive: false,
  canDualWield: false,
  activeCurses: [],
  curseScoreMult: 1,
  baseDefense: createInitialBaseDefenseState(false),
  activeBounty: null,
  vehicleTurretModule: 'minigun',
  vehicleNitro: createInitialVehicleNitroState(),
  tournamentRemainingSec: null,
  tournamentLeague: null,
  coopRoomCode: null,
  coopTeammateCount: 0,
  coopSynergyPct: 0,
  coopDownedRemaining: 0,
  coopCanReviveTeammate: false,
  replayFrameCount: 0,
};

function loadInitialMarketProfile(): MarketProfileState {
  const base = loadMarketProfile();
  if (typeof window === 'undefined') return base;
  const params = new URLSearchParams(window.location.search);
  const tlParam = params.get('tl');
  if (tlParam !== null && tlParam !== '') {
    const parsed = Number(tlParam);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 10_000_000) {
      const overridden: MarketProfileState = {
        ...base,
        tlBalance: Math.floor(parsed),
      };
      saveMarketProfile(overridden);
      return overridden;
    }
  }
  return base;
}

function loadInitialAchievementsProfile(): AchievementsProfileState {
  const base = loadAchievementsProfile();
  if (typeof window === 'undefined') return base;
  const params = new URLSearchParams(window.location.search);
  const resetUnlocked = params.get('achResetUnlocked') === '1';
  const killsParam = params.get('achKills');
  const areasParam = params.get('achAreas');
  const surviveParam = params.get('achSurvive');
  if (!resetUnlocked && killsParam === null && areasParam === null && surviveParam === null) {
    return base;
  }
  const seedBase = resetUnlocked ? createInitialAchievementsProfile() : base;
  const stats = { ...seedBase.stats };
  if (killsParam !== null && killsParam !== '') {
    const n = Number(killsParam);
    if (Number.isFinite(n) && n >= 0) stats.totalKills = Math.floor(n);
  }
  if (areasParam !== null && areasParam !== '') {
    const n = Number(areasParam);
    if (Number.isFinite(n) && n >= 0) stats.totalAreasDiscovered = Math.floor(n);
  }
  if (surviveParam !== null && surviveParam !== '') {
    const n = Number(surviveParam);
    if (Number.isFinite(n) && n >= 0) stats.totalSurvivalSeconds = Math.floor(n);
  }
  const next = sanitizeAchievementsProfile({
    stats,
    unlockedIds: seedBase.unlockedIds,
    equippedTitleId: seedBase.equippedTitleId,
  });
  saveAchievementsProfile(next);
  return next;
}

function loadInitialAccountProgression(): AccountProgressionState {
  const fallbackScore = typeof window !== 'undefined' ? loadBestScore() : 0;
  const base = loadAccountProgression(fallbackScore);
  if (typeof window === 'undefined') return base;
  const params = new URLSearchParams(window.location.search);
  const pointsParam = params.get('scorePoints');
  const levelParam = params.get('accountLevel');
  if (pointsParam === null && levelParam === null) return base;

  const next = sanitizeAccountProgression({
    scorePoints: pointsParam !== null && pointsParam !== '' ? Number(pointsParam) : base.scorePoints,
    accountLevel: levelParam !== null && levelParam !== '' ? Number(levelParam) : base.accountLevel,
    totalScoreSpent: base.totalScoreSpent,
  });
  saveAccountProgression(next);
  return next;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [selectedHunter, setSelectedHunter] = useState<HunterId>('male');
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlEditorOpen, setControlEditorOpen] = useState(false);
  const [arsenalModal, setArsenalModal] = useState<{
    open: boolean;
    tab: 'weapons' | 'outfits' | 'mods';
  }>({
    open: false,
    tab: 'weapons',
  });
  const [marketModal, setMarketModal] = useState<{ open: boolean; tab: MarketModalTab }>({
    open: false,
    tab: 'products',
  });
  const [mapsModalOpen, setMapsModalOpen] = useState(false);
  const [achievementsModalOpen, setAchievementsModalOpen] = useState(false);
  const [accountLevelModalOpen, setAccountLevelModalOpen] = useState(false);
  const [characterModalOpen, setCharacterModalOpen] = useState(false);
  const [pauseSaveStatus, setPauseSaveStatus] = useState<SaveRunStatus>('idle');
  const pausedByArsenalRef = useRef(false);

  // 10-feature expansion states
  const [gameMode, setGameMode] = useState<GameModeId>('survival');
  const gameModeRef = useRef<GameModeId>('survival');
  const [weaponModLoadout, setWeaponModLoadout] = useState<WeaponModLoadout>(() =>
    loadWeaponModLoadout()
  );
  const weaponModLoadoutRef = useRef<WeaponModLoadout>(weaponModLoadout);
  const [companionConfig, setCompanionConfig] = useState<CompanionConfig>(() =>
    loadCompanionConfig()
  );
  const companionConfigRef = useRef<CompanionConfig>(companionConfig);
  const [mobileControlLayout, setMobileControlLayout] = useState<MobileControlLayout>(() =>
    loadMobileControlLayout()
  );
  const mobileControlLayoutRef = useRef<MobileControlLayout>(mobileControlLayout);
  const weeklyChallenge = useMemo(() => getActiveWeeklyChallenge(), []);
  const [weeklyLeaderboard, setWeeklyLeaderboard] = useState<WeeklyChallengeEntry[]>([]);
  const [weeklyLeaderboardStatus, setWeeklyLeaderboardStatus] =
    useState<LeaderboardLoadStatus>('loading');

  // Wave-2 expansion states
  const [hideoutModalOpen, setHideoutModalOpen] = useState(false);
  const [bestiaryModalOpen, setBestiaryModalOpen] = useState(false);
  const [seasonModalOpen, setSeasonModalOpen] = useState(false);
  const [clanGhostModalOpen, setClanGhostModalOpen] = useState(false);

  const [hideoutState, setHideoutState] = useState<HideoutState>(() => loadHideoutState());
  const hideoutStateRef = useRef<HideoutState>(hideoutState);
  const [weaponEvolution, setWeaponEvolution] = useState<WeaponEvolutionState>(() =>
    loadWeaponEvolutionState()
  );
  const weaponEvolutionRef = useRef<WeaponEvolutionState>(weaponEvolution);
  const [bestiaryState, setBestiaryState] = useState<BestiaryState>(() => loadBestiaryState());
  const bestiaryStateRef = useRef<BestiaryState>(bestiaryState);
  const [seasonPassState, setSeasonPassState] = useState<SeasonPassState>(() =>
    loadSeasonPassState()
  );
  const seasonPassStateRef = useRef<SeasonPassState>(seasonPassState);
  const [personalGhost, setPersonalGhost] = useState<GhostRunRecord | null>(() =>
    loadPersonalBestGhost()
  );
  const [publicGhosts, setPublicGhosts] = useState<GhostRunRecord[]>([]);
  const [activeGhostRun, setActiveGhostRun] = useState<GhostRunRecord | null>(() =>
    loadPersonalBestGhost()
  );
  const [myClan, setMyClan] = useState<ClanSummary | null>(() => loadLocalFallbackClan());
  const myClanRef = useRef<ClanSummary | null>(myClan);
  const [topClans, setTopClans] = useState<ClanSummary[]>([]);

  // Wave-3 expansion states
  const [coopModalOpen, setCoopModalOpen] = useState(false);
  const [sandboxModalOpen, setSandboxModalOpen] = useState(false);
  const [cursesModalOpen, setCursesModalOpen] = useState(false);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [tournamentModalOpen, setTournamentModalOpen] = useState(false);
  const [bountyBoardModalOpen, setBountyBoardModalOpen] = useState(false);
  const [bountyBoardState, setBountyBoardState] = useState<BountyBoardState>(() =>
    loadBountyBoardState()
  );
  const bountyBoardStateRef = useRef<BountyBoardState>(bountyBoardState);
  const [bountyFeedback, setBountyFeedback] = useState<string | null>(null);
  const [photoReplayOpen, setPhotoReplayOpen] = useState(false);
  const [replayFrames, setReplayFrames] = useState<ReplayFrame[]>([]);
  const pausedByPhotoRef = useRef(false);

  const [activeCurses, setActiveCurses] = useState<CurseModifierId[]>(() => loadActiveCurses());
  const activeCursesRef = useRef<CurseModifierId[]>(activeCurses);
  const [dualWieldLoadout, setDualWieldLoadout] = useState<DualWieldLoadout>(() =>
    loadDualWieldLoadout('pipe_pistol')
  );
  const dualWieldLoadoutRef = useRef<DualWieldLoadout>(dualWieldLoadout);
  const [sandboxMapConfig, setSandboxMapConfig] = useState<SandboxMapConfig>(() =>
    loadSavedSandboxMap()
  );
  const sandboxMapConfigRef = useRef<SandboxMapConfig>(sandboxMapConfig);
  const [vehicleTurretLoadout, setVehicleTurretLoadout] = useState<VehicleTurretLoadout>(() =>
    loadVehicleTurretLoadout()
  );
  const vehicleTurretLoadoutRef = useRef<VehicleTurretLoadout>(vehicleTurretLoadout);
  const [storyState, setStoryState] = useState<SafeHouseStoryState>(() => loadStoryState());
  const storyStateRef = useRef<SafeHouseStoryState>(storyState);

  const [coopRoom, setCoopRoom] = useState<CoopRoomInfo | null>(null);
  const coopRoomRef = useRef<CoopRoomInfo | null>(null);
  const [coopPlayers, setCoopPlayers] = useState<CoopPlayerState[]>([]);
  const coopPlayersRef = useRef<CoopPlayerState[]>([]);
  const [coopDrops, setCoopDrops] = useState<CoopSupplyDrop[]>([]);
  const coopDropsRef = useRef<CoopSupplyDrop[]>([]);
  const [coopBusy, setCoopBusy] = useState(false);
  const [coopError, setCoopError] = useState<string | null>(null);
  const coopAutoStartedRoomRef = useRef<string | null>(null);

  // Market Wallet (TL), Unlocked Maps, Extra Lives, Achievements, Permanent Levels & Saved Run state
  const [marketProfile, setMarketProfile] = useState<MarketProfileState>(() =>
    loadInitialMarketProfile()
  );
  const [achievementsProfile, setAchievementsProfile] = useState<AchievementsProfileState>(() =>
    loadInitialAchievementsProfile()
  );
  const [accountProgression, setAccountProgression] = useState<AccountProgressionState>(() =>
    loadInitialAccountProgression()
  );
  const [savedRun, setSavedRun] = useState<SavedRunSnapshot | null>(() => loadSavedRun());

  // Firebase Google Auth & Cloud Persistence state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [leaderboardStatus, setLeaderboardStatus] = useState<LeaderboardLoadStatus>('loading');
  const [myLeaderboardRow, setMyLeaderboardRow] = useState<LeaderboardRow | null>(null);
  const [leaderboardNextRefreshAt, setLeaderboardNextRefreshAt] = useState<number>(
    () => Date.now() + LEADERBOARD_REFRESH_INTERVAL_MS
  );
  const [leaderboardRefreshing, setLeaderboardRefreshing] = useState(false);

  const userRef = useRef<User | null>(null);
  const cloudCreatedAtRef = useRef<Timestamp | undefined>(undefined);
  const cloudStatsRef = useRef({
    bestScore: typeof window !== 'undefined' ? loadBestScore() : 0,
    highestRound: 1,
    totalKills: 0,
    savedCoins: 0,
  });
  const settingsRef = useRef<GameSettings>(settings);
  const selectedHunterRef = useRef<HunterId>(selectedHunter);
  const marketProfileRef = useRef<MarketProfileState>(marketProfile);
  const achievementsProfileRef = useRef<AchievementsProfileState>(achievementsProfile);
  const accountProgressionRef = useRef<AccountProgressionState>(accountProgression);
  const savedRunRef = useRef<SavedRunSnapshot | null>(savedRun);
  const continuousMissionRef = useRef<ContinuousMissionState>(loadContinuousMissionState());

  const [hunterPortraits, setHunterPortraits] = useState<Record<HunterId, string | null>>({
    male: null,
    female: null,
    female2: null,
    male3: null,
    male2: null,
    female3: null,
  });
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    bloodFilterEnabled: settings.bloodFilterEnabled,
    lowEffectsMode: settings.lowEffectsMode,
    bestScore: typeof window !== 'undefined' ? loadBestScore() : 0,
  }));
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  const hasLiveRunCoins =
    phase === 'playing' ||
    phase === 'paused' ||
    phase === 'shop' ||
    phase === 'time_freeze' ||
    (phase === 'title' && hud.hasPausedRun);
  const activeRunCoins = hasLiveRunCoins ? Math.max(0, Math.floor(hud.coins)) : 0;
  const activeRunCoinsRef = useRef<number>(activeRunCoins);
  activeRunCoinsRef.current = activeRunCoins;

  const t = getTranslations(settings.language);
  const isTr = settings.language === 'tr';

  useEffect(() => {
    settingsRef.current = settings;
    if (typeof document !== 'undefined') {
      document.documentElement.lang = settings.language;
      document.title = t.pageTitle;
    }
    engineRef.current?.applySettings(settings);
  }, [settings, t.pageTitle]);

  useEffect(() => {
    selectedHunterRef.current = selectedHunter;
  }, [selectedHunter]);

  useEffect(() => {
    marketProfileRef.current = marketProfile;
    engineRef.current?.setSelectedMap(marketProfile.selectedMapId);
    engineRef.current?.setMarketExtraLives(marketProfile.ownedExtraLives);
  }, [marketProfile]);

  useEffect(() => {
    savedRunRef.current = savedRun;
  }, [savedRun]);

  useEffect(() => {
    achievementsProfileRef.current = achievementsProfile;
  }, [achievementsProfile]);

  useEffect(() => {
    accountProgressionRef.current = accountProgression;
    engineRef.current?.setAccountLevel(accountProgression.accountLevel);
  }, [accountProgression]);

  useEffect(() => {
    hideoutStateRef.current = hideoutState;
    engineRef.current?.setHideoutState(hideoutState);
  }, [hideoutState]);

  useEffect(() => {
    weaponEvolutionRef.current = weaponEvolution;
    engineRef.current?.setWeaponEvolutionState(weaponEvolution);
  }, [weaponEvolution]);

  useEffect(() => {
    bestiaryStateRef.current = bestiaryState;
    engineRef.current?.setBestiaryState(bestiaryState);
  }, [bestiaryState]);

  useEffect(() => {
    seasonPassStateRef.current = seasonPassState;
  }, [seasonPassState]);

  useEffect(() => {
    myClanRef.current = myClan;
  }, [myClan]);

  useEffect(() => {
    engineRef.current?.setActiveGhostRun(activeGhostRun);
  }, [activeGhostRun]);

  useEffect(() => {
    activeCursesRef.current = activeCurses;
    engineRef.current?.setActiveCurses(activeCurses);
  }, [activeCurses]);

  useEffect(() => {
    dualWieldLoadoutRef.current = dualWieldLoadout;
    engineRef.current?.setDualWieldLoadout(dualWieldLoadout);
  }, [dualWieldLoadout]);

  useEffect(() => {
    sandboxMapConfigRef.current = sandboxMapConfig;
    engineRef.current?.setSandboxMapConfig(sandboxMapConfig);
  }, [sandboxMapConfig]);

  useEffect(() => {
    vehicleTurretLoadoutRef.current = vehicleTurretLoadout;
    engineRef.current?.setVehicleTurretLoadout(vehicleTurretLoadout);
  }, [vehicleTurretLoadout]);

  useEffect(() => {
    storyStateRef.current = storyState;
    engineRef.current?.setStoryState(storyState);
  }, [storyState]);

  // Real-time Co-Op room subscription (2–4 players, live teammate positions & supply drops)
  const activeCoopCode = coopRoom?.roomCode ?? null;
  useEffect(() => {
    if (!activeCoopCode) {
      coopRoomRef.current = null;
      coopPlayersRef.current = [];
      coopDropsRef.current = [];
      coopAutoStartedRoomRef.current = null;
      engineRef.current?.setCoopSession(null, null, [], []);
      return;
    }

    let cancelled = false;
    let unsub: (() => void) | null = null;

    const pushCoopToEngine = (
      room: CoopRoomInfo | null,
      players: CoopPlayerState[],
      drops: CoopSupplyDrop[]
    ) => {
      const uid = userRef.current?.uid ?? null;
      engineRef.current?.setCoopSession(
        room ? room.roomCode : null,
        uid,
        players,
        drops,
        room?.worldSeed
      );
    };

    void subscribeCoopRoom(activeCoopCode, {
      onRoom: (nextRoom) => {
        if (cancelled) return;
        coopRoomRef.current = nextRoom;
        setCoopRoom(nextRoom);
        pushCoopToEngine(nextRoom, coopPlayersRef.current, coopDropsRef.current);

        if (
          nextRoom &&
          nextRoom.status === 'playing' &&
          coopAutoStartedRoomRef.current !== nextRoom.roomCode
        ) {
          coopAutoStartedRoomRef.current = nextRoom.roomCode;
          setCoopModalOpen(false);
          engineRef.current?.setSelectedMap(nextRoom.mapId);
          engineRef.current?.setGameMode('survival');
          engineRef.current?.setSelectedCharacter(selectedHunterRef.current, 'default');
          engineRef.current?.applySettings(settingsRef.current);
          engineRef.current?.startNewRun();
          canvasRef.current?.focus();
        }
      },
      onPlayers: (players) => {
        if (cancelled) return;
        coopPlayersRef.current = players;
        setCoopPlayers(players);
        pushCoopToEngine(coopRoomRef.current, players, coopDropsRef.current);
      },
      onDrops: (drops) => {
        if (cancelled) return;
        coopDropsRef.current = drops;
        setCoopDrops(drops);
        pushCoopToEngine(coopRoomRef.current, coopPlayersRef.current, drops);
      },
    }).then((cleanup) => {
      if (cancelled) {
        cleanup();
      } else {
        unsub = cleanup;
      }
    });

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [activeCoopCode]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [clans, ghosts] = await Promise.all([fetchTopClans(20), fetchPublicGhostRuns(15)]);
      if (!active) return;
      setTopClans(clans);
      setPublicGhosts(ghosts);
      const savedClanId = loadSavedMyClanId();
      if (savedClanId) {
        const fetched = await fetchClanById(savedClanId);
        if (active && fetched) {
          setMyClan(fetched);
          myClanRef.current = fetched;
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistCloudProgress = useCallback(
    async (overrides?: {
      bestScore?: number;
      highestRound?: number;
      totalKills?: number;
      savedCoins?: number;
      selectedHunter?: HunterId;
      characterSkinId?: string;
      settings?: GameSettings;
      marketProfile?: MarketProfileState;
      continuousMission?: ContinuousMissionState;
      savedRun?: SavedRunSnapshot | null;
      achievementsProfile?: AchievementsProfileState;
      accountProgression?: AccountProgressionState;
    }) => {
      const activeUser = userRef.current;
      if (!activeUser) return;

      const mergedBest = Math.max(
        cloudStatsRef.current.bestScore,
        overrides?.bestScore ?? 0,
        loadBestScore()
      );
      const mergedRound = Math.max(
        cloudStatsRef.current.highestRound,
        overrides?.highestRound ?? 1
      );
      const mergedKills = Math.max(
        cloudStatsRef.current.totalKills,
        overrides?.totalKills ?? 0
      );
      const nextMarket = overrides?.marketProfile ?? marketProfileRef.current;
      const mergedCoins = overrides?.savedCoins ?? nextMarket.coinVault;

      cloudStatsRef.current = {
        bestScore: mergedBest,
        highestRound: mergedRound,
        totalKills: mergedKills,
        savedCoins: mergedCoins,
      };
      const nextMission =
        overrides?.continuousMission ??
        engineRef.current?.getContinuousMissionState() ??
        continuousMissionRef.current;
      const nextSavedRun =
        overrides && 'savedRun' in overrides ? overrides.savedRun : savedRunRef.current;
      const nextAchievements =
        overrides?.achievementsProfile ??
        engineRef.current?.getAchievementsProfile() ??
        achievementsProfileRef.current;
      const nextProgression = overrides?.accountProgression ?? accountProgressionRef.current;

      setCloudSyncing(true);
      try {
        await syncUserCloudSave(activeUser, {
          bestScore: mergedBest,
          highestRound: mergedRound,
          totalKills: mergedKills,
          savedCoins: mergedCoins,
          selectedHunter: overrides?.selectedHunter ?? selectedHunterRef.current,
          characterSkinId: 'default',
          settings: overrides?.settings ?? settingsRef.current,
          marketProfile: nextMarket,
          continuousMission: nextMission,
          savedRun: nextSavedRun,
          achievementsProfile: nextAchievements,
          accountProgression: nextProgression,
          existingCreatedAt: cloudCreatedAtRef.current,
        });
      } catch (err) {
        console.warn('Cloud save sync skipped:', err);
      } finally {
        setCloudSyncing(false);
      }
    },
    []
  );

  // Debounced cloud sync for rapid hold-to-buy bursts so 30 rapid upgrades only trigger 1 Firestore write
  const purchaseSyncTimerRef = useRef<number | null>(null);
  const scheduleDebouncedCloudSync = useCallback(
    (delayMs = 450) => {
      if (purchaseSyncTimerRef.current !== null) {
        window.clearTimeout(purchaseSyncTimerRef.current);
      }
      purchaseSyncTimerRef.current = window.setTimeout(() => {
        purchaseSyncTimerRef.current = null;
        void persistCloudProgress({
          marketProfile: marketProfileRef.current,
          accountProgression: accountProgressionRef.current,
          savedCoins: marketProfileRef.current.coinVault,
        });
      }, delayMs);
    },
    [persistCloudProgress]
  );

  useEffect(() => {
    return () => {
      if (purchaseSyncTimerRef.current !== null) {
        window.clearTimeout(purchaseSyncTimerRef.current);
        purchaseSyncTimerRef.current = null;
      }
    };
  }, []);

  // Public leaderboard loader: indexed Top-50 query + own row lookup with explicit loading/offline/error states
  const refreshPublicLeaderboard = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLeaderboardStatus((prev) => (prev === 'ready' ? prev : 'offline'));
      setLeaderboardNextRefreshAt(Date.now() + LEADERBOARD_REFRESH_INTERVAL_MS);
      return;
    }
    setLeaderboardRefreshing(true);
    try {
      const snap = await fetchLeaderboardSnapshot(userRef.current?.uid ?? null);
      if (snap.status === 'ready') {
        setLeaderboard(snap.rows);
        setMyLeaderboardRow(snap.myRow);
        setLeaderboardStatus('ready');
      } else if (snap.status === 'empty') {
        setLeaderboard([]);
        setMyLeaderboardRow(snap.myRow);
        setLeaderboardStatus('empty');
      } else {
        setLeaderboardStatus((prev) => (prev === 'ready' ? prev : snap.status));
      }
    } catch (err) {
      console.warn('Leaderboard refresh skipped:', err);
      setLeaderboardStatus((prev) => (prev === 'ready' ? prev : 'error'));
    } finally {
      setLeaderboardNextRefreshAt(Date.now() + LEADERBOARD_REFRESH_INTERVAL_MS);
      setLeaderboardRefreshing(false);
    }
  }, []);

  const refreshWeeklyLeaderboard = useCallback(async () => {
    setWeeklyLeaderboardStatus('loading');
    try {
      const res = await fetchWeeklyChallengeLeaderboard(weeklyChallenge.weekId, 25);
      setWeeklyLeaderboard(res.rows);
      setWeeklyLeaderboardStatus(res.status);
    } catch {
      setWeeklyLeaderboardStatus('error');
    }
  }, [weeklyChallenge.weekId]);

  useEffect(() => {
    void refreshPublicLeaderboard();
    void refreshWeeklyLeaderboard();
    const intervalId = window.setInterval(() => {
      void refreshPublicLeaderboard();
    }, LEADERBOARD_REFRESH_INTERVAL_MS);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [refreshPublicLeaderboard, refreshWeeklyLeaderboard]);

  // Firebase connection test + Auth state listener + Redirect / Android Deep-Link completion
  useEffect(() => {
    void testFirebaseConnection();

    void completeGoogleRedirectSignIn().catch((err) => {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setAuthError(getTranslations(settingsRef.current.language).authPopupClosed);
      } else {
        setAuthError(getTranslations(settingsRef.current.language).authErrorGeneric);
      }
    });

    const unsubscribeNativeLinks = subscribeToNativeAuthDeepLinks({
      onStart: () => {
        setAuthError(null);
        setAuthLoading(true);
      },
      onSuccess: () => {
        setAuthError(null);
        setAuthLoading(false);
      },
      onError: (err) => {
        const msg = err instanceof Error ? err.message : '';
        const tr = getTranslations(settingsRef.current.language);
        if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
          setAuthError(tr.authPopupClosed);
        } else {
          setAuthError(tr.authErrorGeneric);
        }
        setAuthLoading(false);
      },
    });

    const reloadScopedLocalProfile = (scope: string) => {
      setActiveAccountScope(scope);
      const localBest = loadBestScore(scope);
      const localMarket = loadMarketProfile(scope);
      const localAchievements = loadAchievementsProfile(scope);
      const localProgression = loadAccountProgression(localBest, scope);
      const localSavedRun = loadSavedRun(scope);
      const localMission = loadContinuousMissionState(undefined, undefined, scope);

      marketProfileRef.current = localMarket;
      setMarketProfile(localMarket);

      achievementsProfileRef.current = localAchievements;
      setAchievementsProfile(localAchievements);

      accountProgressionRef.current = localProgression;
      setAccountProgression(localProgression);

      savedRunRef.current = localSavedRun;
      setSavedRun(localSavedRun);

      continuousMissionRef.current = localMission;
      const localBountyBoard = loadBountyBoardState();
      bountyBoardStateRef.current = localBountyBoard;
      setBountyBoardState(localBountyBoard);
      setSelectedHunter('male');
      selectedHunterRef.current = 'male';
      setRunSummary(null);
      setPauseSaveStatus('idle');
      cloudStatsRef.current = {
        bestScore: localBest,
        highestRound: Math.max(1, localAchievements.stats.highestRound),
        totalKills: localAchievements.stats.totalKills,
        savedCoins: localMarket.coinVault,
      };

      engineRef.current?.reloadAccountScopeState({
        bestScore: localBest,
        continuousMission: localMission,
        achievementsProfile: localAchievements,
        selectedMapId: localMarket.selectedMapId,
        ownedExtraLives: localMarket.ownedExtraLives,
        weaponLevels: localMarket.weaponLevels,
        outfitLevels: localMarket.outfitLevels,
        hunterUpgrades: localMarket.hunterUpgrades,
        vehicleUpgrades: localMarket.vehicleUpgrades,
        accountLevel: localProgression.accountLevel,
        selectedHunter: 'male',
      });
    };

    const unsubscribe = subscribeToAuth((nextUser) => {
      // Cancel any pending debounced write from the previous account immediately
      if (purchaseSyncTimerRef.current !== null) {
        window.clearTimeout(purchaseSyncTimerRef.current);
        purchaseSyncTimerRef.current = null;
      }

      const prevUid = userRef.current?.uid ?? null;
      const nextUid = nextUser?.uid ?? null;
      userRef.current = nextUser;
      setUser(nextUser);
      setAuthError(null);

      // Isolate local storage and live in-memory state cleanly on every account switch / sign-out
      if (prevUid !== nextUid) {
        cloudCreatedAtRef.current = undefined;
        setMyLeaderboardRow(null);
        reloadScopedLocalProfile(nextUid ?? GUEST_ACCOUNT_SCOPE);
      }

      if (!nextUser) {
        cloudCreatedAtRef.current = undefined;
        setMyLeaderboardRow(null);
        void refreshPublicLeaderboard();
        return;
      }

      // Load existing cloud save and merge ONLY within this UID's own scoped storage
      const targetUid = nextUser.uid;
      void (async () => {
        setCloudSyncing(true);
        try {
          const saved = await loadUserCloudSave(nextUser);
          // Guard against stale async completion if user signed out / switched accounts mid-load
          if (userRef.current?.uid !== targetUid) return;

          if (saved) {
            cloudCreatedAtRef.current = saved.createdAt;
            const mergedBest = Math.max(saved.bestScore, loadBestScore(targetUid));
            cloudStatsRef.current = {
              bestScore: mergedBest,
              highestRound: saved.highestRound,
              totalKills: saved.totalKills,
              savedCoins: saved.savedCoins,
            };
            engineRef.current?.syncBestScoreFromCloud(saved.bestScore);

            // Merge market wallet, extra lives & unlocked maps cleanly (anti-resurrection walletRevision)
            const mergedMarket = mergeMarketProfiles(
              marketProfileRef.current,
              saved.marketProfile
            );
            marketProfileRef.current = mergedMarket;
            saveMarketProfile(mergedMarket, targetUid);
            setMarketProfile(mergedMarket);
            engineRef.current?.setSelectedMap(mergedMarket.selectedMapId);
            engineRef.current?.setMarketExtraLives(mergedMarket.ownedExtraLives);
            engineRef.current?.setMarketArsenalLevels(
              mergedMarket.weaponLevels,
              mergedMarket.outfitLevels
            );
            engineRef.current?.setMarketEntityUpgrades(
              mergedMarket.hunterUpgrades,
              mergedMarket.vehicleUpgrades
            );

            // Sync continuous mission progress from cloud if ahead
            engineRef.current?.syncContinuousMissionFromCloud(saved.continuousMission);

            // Merge achievements & titles cleanly across local and cloud
            const mergedAchievements = mergeAchievementsProfiles(
              achievementsProfileRef.current,
              saved.achievementsProfile
            );
            achievementsProfileRef.current = mergedAchievements;
            saveAchievementsProfile(mergedAchievements, targetUid);
            setAchievementsProfile(mergedAchievements);
            engineRef.current?.syncAchievementsProfile(mergedAchievements);

            // Merge spendable scorePoints & permanent accountLevel without resurrecting spent points
            const mergedProgression = mergeAccountProgression(
              accountProgressionRef.current,
              saved.accountProgression
            );
            accountProgressionRef.current = mergedProgression;
            saveAccountProgression(mergedProgression, targetUid);
            setAccountProgression(mergedProgression);
            engineRef.current?.setAccountLevel(mergedProgression.accountLevel);

            // Restore cloud saved run if newer than local saved run
            if (
              saved.savedRun &&
              (!savedRunRef.current || saved.savedRun.savedAtMs > savedRunRef.current.savedAtMs)
            ) {
              saveSavedRun(saved.savedRun, targetUid);
              savedRunRef.current = saved.savedRun;
              setSavedRun(saved.savedRun);
            }

            // Apply cloud preferences cleanly
            setSettings(saved.settings);
            saveGameSettings(saved.settings);
            engineRef.current?.applySettings(saved.settings);

            setSelectedHunter(saved.selectedHunter);
            selectedHunterRef.current = saved.selectedHunter;
            engineRef.current?.setSelectedCharacter(saved.selectedHunter, 'default');
          }

          if (userRef.current?.uid !== targetUid) return;
          await persistCloudProgress({
            bestScore: Math.max(cloudStatsRef.current.bestScore, loadBestScore(targetUid)),
          });
          // Immediately refresh leaderboard so opted-in players see their computed rank right away
          void refreshPublicLeaderboard();
        } catch (err) {
          console.warn('Initial cloud load failed:', err);
        } finally {
          setCloudSyncing(false);
        }
      })();
    });

    return () => {
      unsubscribeNativeLinks();
      unsubscribe();
    };
  }, [persistCloudProgress, refreshPublicLeaderboard]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const roundSecParam = Number(params.get('roundSeconds'));
    const roundDurationOverride =
      Number.isFinite(roundSecParam) && roundSecParam >= 5 && roundSecParam <= 600
        ? roundSecParam
        : undefined;
    const roundParam = Number(params.get('round'));
    const startRound =
      Number.isFinite(roundParam) && roundParam >= 1 && roundParam <= 1000 ? roundParam : undefined;
    const coinsParam = Number(params.get('coins'));
    const startCoins =
      Number.isFinite(coinsParam) && coinsParam >= 0 && coinsParam <= 999999
        ? coinsParam
        : undefined;
    const upgParam = Number(params.get('upgradeLevel'));
    const startUpgradeLevel =
      Number.isFinite(upgParam) && upgParam >= 1 && upgParam <= 89 ? upgParam : undefined;
    const watchParam = Number(params.get('watch'));
    const startWatchCharges =
      Number.isFinite(watchParam) && watchParam >= 0 && watchParam <= 9 ? watchParam : undefined;
    const dailyTargetParam = Number(params.get('dailyTarget'));
    const dailyTarget =
      Number.isFinite(dailyTargetParam) && dailyTargetParam >= 1 && dailyTargetParam <= 500
        ? dailyTargetParam
        : undefined;
    const missionIndexParam = params.get('missionIndex');
    const parsedMissionIndex =
      missionIndexParam !== null && missionIndexParam !== '' ? Number(missionIndexParam) : NaN;
    const missionIndex =
      Number.isFinite(parsedMissionIndex) && parsedMissionIndex >= 0 && parsedMissionIndex <= 100_000
        ? Math.floor(parsedMissionIndex)
        : undefined;
    const hordeDelayParam = Number(params.get('hordeDelay'));
    const hordeDelay =
      Number.isFinite(hordeDelayParam) && hordeDelayParam >= 0.5 && hordeDelayParam <= 120
        ? hordeDelayParam
        : undefined;
    const hordeDurationParam = Number(params.get('hordeDuration'));
    const hordeDuration =
      Number.isFinite(hordeDurationParam) && hordeDurationParam >= 1.5 && hordeDurationParam <= 60
        ? hordeDurationParam
        : undefined;

    document.body.dataset.state = 'title';

    const engine = new GameEngine(
      canvas,
      {
        onHudUpdate: (snapshot) => {
          continuousMissionRef.current = snapshot.continuousMission;
          setHud(snapshot);
        },
        onPhaseChange: (nextPhase, summary) => {
          setPhase(nextPhase);
          if (nextPhase !== 'paused') {
            setPauseSaveStatus('idle');
          }
          if (summary) {
            setRunSummary(summary);
            let updatedMarket = marketProfileRef.current;
            if (summary.coins > 0) {
              updatedMarket = creditCoinVault(marketProfileRef.current, summary.coins);
              marketProfileRef.current = updatedMarket;
              saveMarketProfile(updatedMarket);
              setMarketProfile(updatedMarket);
            }
            void persistCloudProgress({
              bestScore: summary.bestScore,
              highestRound: summary.round,
              totalKills: summary.kills,
              savedCoins: updatedMarket.coinVault,
              marketProfile: updatedMarket,
            }).then(() => {
              if (userRef.current) {
                void refreshPublicLeaderboard();
              }
            });
            if (
              summary.gameMode === 'weekly_challenge' &&
              summary.weeklyChallengeWeekId &&
              userRef.current
            ) {
              void submitWeeklyChallengeScore(userRef.current, settingsRef.current, {
                weekId: summary.weeklyChallengeWeekId,
                score: summary.score,
                round: summary.round,
                kills: summary.kills,
                hunterId: selectedHunterRef.current,
                mapId: marketProfileRef.current.selectedMapId,
              }).then(() => {
                void refreshWeeklyLeaderboard();
              });
            }
            if (myClanRef.current) {
              void contributeRunToClan(
                userRef.current,
                myClanRef.current,
                summary.kills,
                summary.score,
                Boolean(summary.extractedVictory)
              ).then((updated) => {
                if (updated) {
                  setMyClan(updated);
                  myClanRef.current = updated;
                }
              });
            }
            if (summary.gameMode === 'tournament' && userRef.current) {
              const cup = getActiveTournamentCup();
              const fallbackName = settingsRef.current.leaderboardNickname || 'Avcı';
              void submitTournamentScore(
                userRef.current,
                cup.cupId,
                summary.score,
                summary.kills,
                selectedHunterRef.current,
                fallbackName
              );
            }
            // Track run completion on the Bounty Board
            const nextBountyAfterRun = recordBountyBoardProgress(
              bountyBoardStateRef.current,
              'complete_runs',
              1
            );
            if (nextBountyAfterRun !== bountyBoardStateRef.current) {
              bountyBoardStateRef.current = nextBountyAfterRun;
              saveBountyBoardState(nextBountyAfterRun);
              setBountyBoardState(nextBountyAfterRun);
            }
          } else if (nextPhase === 'shop') {
            const nextBountyAfterWave = recordBountyBoardProgress(
              bountyBoardStateRef.current,
              'clear_waves',
              1
            );
            if (nextBountyAfterWave !== bountyBoardStateRef.current) {
              bountyBoardStateRef.current = nextBountyAfterWave;
              saveBountyBoardState(nextBountyAfterWave);
              setBountyBoardState(nextBountyAfterWave);
            }
            void persistCloudProgress({
              bestScore: loadBestScore(),
            });
          }
        },
        onPortraitsReady: (portraits) => {
          setHunterPortraits(portraits);
        },
        onMissionTlEarned: (amountTl, missionState) => {
          continuousMissionRef.current = missionState;
          const updated = creditTurkishLira(marketProfileRef.current, amountTl);
          marketProfileRef.current = updated;
          saveMarketProfile(updated);
          setMarketProfile(updated);
          void persistCloudProgress({
            marketProfile: updated,
            continuousMission: missionState,
          });
        },
        onExtraLifeConsumed: () => {
          const updated = consumeOwnedExtraLife(marketProfileRef.current);
          marketProfileRef.current = updated;
          saveMarketProfile(updated);
          setMarketProfile(updated);
          void persistCloudProgress({
            marketProfile: updated,
          });
        },
        onAchievementsUpdated: (nextProfile, newlyUnlocked, bonusTl) => {
          achievementsProfileRef.current = nextProfile;
          setAchievementsProfile(nextProfile);
          if (bonusTl > 0) {
            const updatedMarket = creditTurkishLira(marketProfileRef.current, bonusTl);
            marketProfileRef.current = updatedMarket;
            saveMarketProfile(updatedMarket);
            setMarketProfile(updatedMarket);
            void persistCloudProgress({
              marketProfile: updatedMarket,
              achievementsProfile: nextProfile,
            });
          } else if (newlyUnlocked.length > 0) {
            void persistCloudProgress({
              achievementsProfile: nextProfile,
            });
          }
        },
        onScorePointsEarned: (delta) => {
          const updated = creditScorePoints(accountProgressionRef.current, delta);
          if (updated !== accountProgressionRef.current) {
            accountProgressionRef.current = updated;
            saveAccountProgression(updated);
            setAccountProgression(updated);
          }
          if (delta > 0) {
            const nextBoard = recordBountyBoardProgress(
              bountyBoardStateRef.current,
              'score_points',
              delta
            );
            if (nextBoard !== bountyBoardStateRef.current) {
              bountyBoardStateRef.current = nextBoard;
              saveBountyBoardState(nextBoard);
              setBountyBoardState(nextBoard);
            }
          }
        },
        onExtractionTlEarned: (amountTl) => {
          if (amountTl <= 0) return;
          const updated = creditTurkishLira(marketProfileRef.current, amountTl);
          marketProfileRef.current = updated;
          saveMarketProfile(updated);
          setMarketProfile(updated);
          void persistCloudProgress({ marketProfile: updated });
        },
        onBossCoreEarned: (count) => {
          const nextEvo = addBossCores(weaponEvolutionRef.current, count);
          weaponEvolutionRef.current = nextEvo;
          saveWeaponEvolutionState(nextEvo);
          setWeaponEvolution(nextEvo);
          engineRef.current?.setWeaponEvolutionState(nextEvo);
        },
        onBestiaryKill: (entryId: BestiaryEntryId) => {
          const nextBest = recordBestiaryKill(bestiaryStateRef.current, entryId, 1);
          bestiaryStateRef.current = nextBest;
          saveBestiaryState(nextBest);
          setBestiaryState(nextBest);
          engineRef.current?.setBestiaryState(nextBest);
          if (entryId === 'brute' || entryId === 'spitter' || entryId.startsWith('boss_')) {
            const nextBoard = recordBountyBoardProgress(
              bountyBoardStateRef.current,
              'kill_specials',
              1
            );
            if (nextBoard !== bountyBoardStateRef.current) {
              bountyBoardStateRef.current = nextBoard;
              saveBountyBoardState(nextBoard);
              setBountyBoardState(nextBoard);
            }
          }
        },
        onSeasonXpEarned: (xp) => {
          const nextSeason = addSeasonXp(seasonPassStateRef.current, xp);
          seasonPassStateRef.current = nextSeason;
          saveSeasonPassState(nextSeason);
          setSeasonPassState(nextSeason);
        },
        onBossRushVictory: (tl, cores) => {
          const updatedMarket = creditTurkishLira(marketProfileRef.current, tl);
          marketProfileRef.current = updatedMarket;
          saveMarketProfile(updatedMarket);
          setMarketProfile(updatedMarket);
          const nextEvo = addBossCores(weaponEvolutionRef.current, cores);
          weaponEvolutionRef.current = nextEvo;
          saveWeaponEvolutionState(nextEvo);
          setWeaponEvolution(nextEvo);
          engineRef.current?.setWeaponEvolutionState(nextEvo);
          void persistCloudProgress({ marketProfile: updatedMarket });
        },
        onRunGhostRecorded: (ghost) => {
          const res = savePersonalBestGhostIfHigher(ghost);
          setPersonalGhost(res.best);
          if (res.saved) {
            setActiveGhostRun((prev) => prev ?? res.best);
            if (userRef.current) {
              const fallbackName = settingsRef.current.leaderboardNickname || 'Avcı';
              void uploadGhostRun(userRef.current, res.best, fallbackName).then(() => {
                void fetchPublicGhostRuns(15).then(setPublicGhosts);
              });
            }
          }
        },
        onFieldBountyReward: (tl, _coins, _completedCount) => {
          if (tl > 0) {
            const updated = creditTurkishLira(marketProfileRef.current, tl);
            marketProfileRef.current = updated;
            saveMarketProfile(updated);
            setMarketProfile(updated);
            scheduleDebouncedCloudSync();
          }
        },
        onBaseDefenseVictory: (tl, cores) => {
          if (tl > 0) {
            const updatedMarket = creditTurkishLira(marketProfileRef.current, tl);
            marketProfileRef.current = updatedMarket;
            saveMarketProfile(updatedMarket);
            setMarketProfile(updatedMarket);
            void persistCloudProgress({ marketProfile: updatedMarket });
          }
          if (cores > 0) {
            const nextEvo = addBossCores(weaponEvolutionRef.current, cores);
            weaponEvolutionRef.current = nextEvo;
            saveWeaponEvolutionState(nextEvo);
            setWeaponEvolution(nextEvo);
            engineRef.current?.setWeaponEvolutionState(nextEvo);
          }
        },
        onStoryProgress: (kind: StoryObjectiveKind, delta: number) => {
          const next = recordStoryProgress(storyStateRef.current, kind, delta);
          storyStateRef.current = next;
          saveStoryState(next);
          setStoryState(next);
          engineRef.current?.setStoryState(next);

          let bountyKind: BountyObjectiveKind | null = null;
          if (kind === 'zombies_slain') bountyKind = 'kill_zombies';
          else if (kind === 'bosses_defeated') bountyKind = 'kill_bosses';
          else if (kind === 'bounties_done') bountyKind = 'complete_field_bounties';
          else if (kind === 'houses_visited') bountyKind = 'explore_houses';

          if (bountyKind) {
            const nextBoard = recordBountyBoardProgress(
              bountyBoardStateRef.current,
              bountyKind,
              delta
            );
            if (nextBoard !== bountyBoardStateRef.current) {
              bountyBoardStateRef.current = nextBoard;
              saveBountyBoardState(nextBoard);
              setBountyBoardState(nextBoard);
            }
          }
        },
        onOpenPhotoReplay: (frames: ReplayFrame[]) => {
          setReplayFrames(frames);
          setPhotoReplayOpen(true);
        },
        onCoopSyncTick: (payload) => {
          const room = coopRoomRef.current;
          const activeUser = userRef.current;
          if (!room || !activeUser) return;
          const fallbackName =
            settingsRef.current.leaderboardNickname || activeUser.displayName || 'Avcı';
          void syncCoopPlayerState(activeUser, room.roomCode, {
            displayName: fallbackName,
            hunterId: selectedHunterRef.current,
            ...payload,
          });
        },
        onCoopReviveRequest: (targetUid) => {
          const room = coopRoomRef.current;
          if (!room || !userRef.current) return;
          void reviveCoopTeammate(userRef.current, room.roomCode, targetUid);
        },
        onCoopDropSupply: (x, y) => {
          const room = coopRoomRef.current;
          const activeUser = userRef.current;
          if (!room || !activeUser) return;
          const fallbackName =
            settingsRef.current.leaderboardNickname || activeUser.displayName || 'Avcı';
          void dropCoopSupplyCrate(activeUser, room.roomCode, x, y, fallbackName);
        },
        onCoopClaimSupply: (dropId) => {
          const room = coopRoomRef.current;
          if (!room || !userRef.current) return;
          void claimCoopSupplyCrate(userRef.current, room.roomCode, dropId);
        },
      },
      {
        roundDuration: roundDurationOverride,
        startRound,
        startCoins,
        startUpgradeLevel,
        startWatchCharges,
        dailyTarget,
        missionIndex,
        hordeDelay,
        hordeDuration,
      }
    );

    engineRef.current = engine;
    engine.applySettings(settingsRef.current);
    engine.setSelectedMap(marketProfileRef.current.selectedMapId);
    engine.setMarketExtraLives(marketProfileRef.current.ownedExtraLives);
    engine.setMarketArsenalLevels(
      marketProfileRef.current.weaponLevels,
      marketProfileRef.current.outfitLevels
    );
    engine.setMarketEntityUpgrades(
      marketProfileRef.current.hunterUpgrades,
      marketProfileRef.current.vehicleUpgrades
    );
    engine.syncAchievementsProfile(achievementsProfileRef.current);
    engine.setAccountLevel(accountProgressionRef.current.accountLevel);
    engine.setGameMode(gameModeRef.current);
    engine.setWeaponModLoadout(weaponModLoadoutRef.current);
    engine.setCompanionConfig(companionConfigRef.current);
    engine.setMobileControlLayout(mobileControlLayoutRef.current);
    engine.setActiveCurses(activeCursesRef.current);
    engine.setDualWieldLoadout(dualWieldLoadoutRef.current);
    engine.setSandboxMapConfig(sandboxMapConfigRef.current);
    engine.setVehicleTurretLoadout(vehicleTurretLoadoutRef.current);
    engine.setStoryState(storyStateRef.current);
    engine.startLoop();

    const hunterParam = params.get('hunter');
    if (isValidHunterId(hunterParam)) {
      setSelectedHunter(hunterParam);
      engine.setSelectedCharacter(hunterParam, 'default');
    }

    if (autostart) {
      engine.startNewRun(false);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [persistCloudProgress, refreshPublicLeaderboard, refreshWeeklyLeaderboard]);

  const handleSignInGoogle = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const result = await signInWithGoogle(settingsRef.current.language);
      if (result.pendingExternal) {
        // Handed off to external browser (Android APK deep-link bridge) or redirect flow.
        // Release the button spinner so the user isn't stuck if they cancel back manually.
        setAuthLoading(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setAuthError(t.authPopupClosed);
      } else {
        setAuthError(t.authErrorGeneric);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOutGoogle = async () => {
    setAuthError(null);
    if (purchaseSyncTimerRef.current !== null) {
      window.clearTimeout(purchaseSyncTimerRef.current);
      purchaseSyncTimerRef.current = null;
    }
    try {
      await signOutGoogle();
    } catch (err) {
      console.warn('Sign out failed:', err);
    }
  };

  const handleRemoveFromLeaderboard = async (): Promise<boolean> => {
    const activeUser = userRef.current;
    if (!activeUser) return false;
    const removed = await removeUserFromLeaderboard(activeUser);
    const nextSettings: GameSettings = {
      ...settingsRef.current,
      leaderboardOptIn: false,
    };
    setSettings(nextSettings);
    saveGameSettings(nextSettings);
    engineRef.current?.applySettings(nextSettings);
    setMyLeaderboardRow(null);
    setLeaderboard((prev) => prev.filter((r) => r.uid !== activeUser.uid));
    void persistCloudProgress({ settings: nextSettings }).then(() => {
      void refreshPublicLeaderboard();
    });
    return removed;
  };

  const handleUpdateSettings = (next: GameSettings) => {
    const prev = settingsRef.current;
    setSettings(next);
    saveGameSettings(next);
    engineRef.current?.applySettings(next);
    const activeUser = userRef.current;
    if (activeUser) {
      const leaderboardChanged =
        prev.leaderboardOptIn !== next.leaderboardOptIn ||
        prev.leaderboardNickname !== next.leaderboardNickname ||
        prev.leaderboardShowGooglePhoto !== next.leaderboardShowGooglePhoto;

      if (prev.leaderboardOptIn && !next.leaderboardOptIn) {
        void removeUserFromLeaderboard(activeUser).then(() => {
          setMyLeaderboardRow(null);
          setLeaderboard((rows) => rows.filter((r) => r.uid !== activeUser.uid));
        });
      }

      void persistCloudProgress({ settings: next }).then(() => {
        if (leaderboardChanged) {
          void refreshPublicLeaderboard();
        }
      });
    }
  };

  const handleResetGame = () => {
    // 1. Wipe all local progress & saved runs while preserving language/audio preferences
    clearBestScore();
    clearSavedRun();

    const freshMarket = createInitialMarketProfile();
    saveMarketProfile(freshMarket);
    marketProfileRef.current = freshMarket;
    setMarketProfile(freshMarket);

    const freshAchievements = createInitialAchievementsProfile();
    saveAchievementsProfile(freshAchievements);
    achievementsProfileRef.current = freshAchievements;
    setAchievementsProfile(freshAchievements);

    const freshProgression = createInitialAccountProgression(0);
    saveAccountProgression(freshProgression);
    accountProgressionRef.current = freshProgression;
    setAccountProgression(freshProgression);

    const freshMission = buildContinuousMission(0, 0, 0, 0, undefined, {
      playerLevel: 1,
      mapId: 'standard',
    });
    saveContinuousMissionState(freshMission);
    continuousMissionRef.current = freshMission;

    const freshBountyBoard = createInitialBountyBoardState();
    saveBountyBoardState(freshBountyBoard);
    bountyBoardStateRef.current = freshBountyBoard;
    setBountyBoardState(freshBountyBoard);

    savedRunRef.current = null;
    setSavedRun(null);
    setSelectedHunter('male');
    selectedHunterRef.current = 'male';
    setRunSummary(null);
    cloudStatsRef.current = {
      bestScore: 0,
      highestRound: 1,
      totalKills: 0,
      savedCoins: 0,
    };

    // 2. Reset the live game engine & return cleanly to title screen
    engineRef.current?.resetAllProgress();

    // 3. Close all open modals
    setSettingsOpen(false);
    setArsenalModal({ open: false, tab: 'weapons' });
    setMarketModal({ open: false, tab: 'products' });
    setMapsModalOpen(false);
    setAchievementsModalOpen(false);
    setAccountLevelModalOpen(false);
    setCharacterModalOpen(false);
    pausedByArsenalRef.current = false;

    // 4. Sync the wiped progress to cloud if signed in
    if (userRef.current) {
      void persistCloudProgress({
        bestScore: 0,
        highestRound: 1,
        totalKills: 0,
        savedCoins: 0,
        selectedHunter: 'male',
        characterSkinId: 'default',
        marketProfile: freshMarket,
        continuousMission: freshMission,
        savedRun: null,
        achievementsProfile: freshAchievements,
        accountProgression: freshProgression,
      });
    }
  };

  const handleSelectHunter = (hunterId: HunterId) => {
    setSelectedHunter(hunterId);
    engineRef.current?.setSelectedCharacter(hunterId, 'default');
    if (userRef.current) {
      void persistCloudProgress({ selectedHunter: hunterId, characterSkinId: 'default' });
    }
  };

  const handleOpenArsenal = (tab: 'weapons' | 'outfits' | 'mods' = 'weapons') => {
    if (phase === 'playing') {
      pausedByArsenalRef.current = true;
      engineRef.current?.togglePause();
    } else {
      pausedByArsenalRef.current = false;
    }
    setArsenalModal({ open: true, tab });
  };

  const handleCloseArsenal = () => {
    setArsenalModal((prev) => ({ ...prev, open: false }));
    if (pausedByArsenalRef.current) {
      pausedByArsenalRef.current = false;
      engineRef.current?.togglePause();
      canvasRef.current?.focus();
    }
  };

  const handleOpenMarket = (tab: MarketModalTab = 'products') => {
    setMapsModalOpen(false);
    setMarketModal({ open: true, tab });
  };

  const handleBuyTlPackage = (packageId: CoinToTlPackageId) => {
    const res = purchaseTlWithCoins(marketProfileRef.current, activeRunCoinsRef.current, packageId);
    if (res.ok) {
      if (res.fromRunCoins > 0) {
        activeRunCoinsRef.current = Math.max(0, activeRunCoinsRef.current - res.fromRunCoins);
        engineRef.current?.spendCoins(res.fromRunCoins);
      }
      marketProfileRef.current = res.profile;
      saveMarketProfile(res.profile);
      setMarketProfile(res.profile);
      scheduleDebouncedCloudSync();
    }
    return {
      ok: res.ok,
      coinsSpent: res.coinsSpent,
      tlGained: res.tlGained,
      reason: res.reason,
    };
  };

  const handleConvertAllCoinsToTl = () => {
    const res = convertAllCoinsToTl(marketProfileRef.current, activeRunCoinsRef.current);
    if (res.ok) {
      if (res.fromRunCoins > 0) {
        activeRunCoinsRef.current = Math.max(0, activeRunCoinsRef.current - res.fromRunCoins);
        engineRef.current?.spendCoins(res.fromRunCoins);
      }
      marketProfileRef.current = res.profile;
      saveMarketProfile(res.profile);
      setMarketProfile(res.profile);
      void persistCloudProgress({
        marketProfile: res.profile,
        savedCoins: res.profile.coinVault,
      });
    }
    return {
      ok: res.ok,
      coinsSpent: res.coinsSpent,
      tlGained: res.tlGained,
      reason: res.reason,
    };
  };

  const handleBuyMarketProduct = (productId: MarketProductId) => {
    const res = purchaseMarketProduct(marketProfileRef.current, productId);
    if (res.ok) {
      marketProfileRef.current = res.profile;
      saveMarketProfile(res.profile);
      setMarketProfile(res.profile);
      engineRef.current?.setMarketExtraLives(res.profile.ownedExtraLives);
      scheduleDebouncedCloudSync();
    }
    return { ok: res.ok, reason: res.reason };
  };

  const handleBuyLevelCrystal = () => {
    const res = purchaseLevelCrystal(marketProfileRef.current, accountProgressionRef.current);
    if (res.ok) {
      marketProfileRef.current = res.profile;
      saveMarketProfile(res.profile);
      setMarketProfile(res.profile);

      accountProgressionRef.current = res.progression;
      saveAccountProgression(res.progression);
      setAccountProgression(res.progression);
      engineRef.current?.setAccountLevel(res.progression.accountLevel);

      scheduleDebouncedCloudSync();
    }
    return {
      ok: res.ok,
      newLevel: res.ok ? res.progression.accountLevel : undefined,
      reason: res.reason,
    };
  };

  const handleBuyMarketWeaponUpgrade = (weaponId: WeaponId) => {
    const res = purchaseMarketWeaponUpgrade(marketProfileRef.current, weaponId);
    if (res.ok) {
      marketProfileRef.current = res.profile;
      saveMarketProfile(res.profile);
      setMarketProfile(res.profile);
      engineRef.current?.setMarketArsenalLevels(res.profile.weaponLevels, res.profile.outfitLevels);
      engineRef.current?.equipWeapon(weaponId);
      scheduleDebouncedCloudSync();
    }
    return { ok: res.ok, newLevel: res.newLevel, action: res.action, reason: res.reason };
  };

  const handleBuyMarketOutfitUpgrade = (outfitId: OutfitId) => {
    const res = purchaseMarketOutfitUpgrade(marketProfileRef.current, outfitId);
    if (res.ok) {
      marketProfileRef.current = res.profile;
      saveMarketProfile(res.profile);
      setMarketProfile(res.profile);
      engineRef.current?.setMarketArsenalLevels(res.profile.weaponLevels, res.profile.outfitLevels);
      engineRef.current?.equipOutfit(outfitId);
      scheduleDebouncedCloudSync();
    }
    return { ok: res.ok, newLevel: res.newLevel, reason: res.reason };
  };

  const handleUpgradeHunterStat = (hunterId: HunterId, statKey: HunterStatKey) => {
    const res = purchaseHunterStatUpgrade(marketProfileRef.current, hunterId, statKey);
    if (res.ok) {
      marketProfileRef.current = res.profile;
      saveMarketProfile(res.profile);
      setMarketProfile(res.profile);
      engineRef.current?.setMarketEntityUpgrades(
        res.profile.hunterUpgrades,
        res.profile.vehicleUpgrades
      );
      scheduleDebouncedCloudSync();
    }
    return { ok: res.ok, newLevel: res.newLevel, reason: res.reason };
  };

  const handleBuyVehicleUpgrade = (upgradeKey: VehicleUpgradeKey) => {
    const res = purchaseVehicleUpgrade(marketProfileRef.current, upgradeKey);
    if (res.ok) {
      marketProfileRef.current = res.profile;
      saveMarketProfile(res.profile);
      setMarketProfile(res.profile);
      engineRef.current?.setMarketEntityUpgrades(
        res.profile.hunterUpgrades,
        res.profile.vehicleUpgrades
      );
      scheduleDebouncedCloudSync();
    }
    return { ok: res.ok, newLevel: res.newLevel, reason: res.reason };
  };

  const handleBuyMapLicense = (mapId: GameMapId) => {
    const res = purchaseMapLicense(marketProfileRef.current, mapId);
    if (res.ok) {
      marketProfileRef.current = res.profile;
      saveMarketProfile(res.profile);
      setMarketProfile(res.profile);
      void persistCloudProgress({ marketProfile: res.profile });
    }
    return { ok: res.ok, reason: res.reason };
  };

  const handleSelectMap = (mapId: GameMapId) => {
    const res = selectUnlockedMap(marketProfileRef.current, mapId);
    if (!res.ok) return;
    marketProfileRef.current = res.profile;
    saveMarketProfile(res.profile);
    setMarketProfile(res.profile);
    engineRef.current?.setSelectedMap(mapId);
    void persistCloudProgress({ marketProfile: res.profile });
  };

  const handleSelectMapAndCloseMarket = (mapId: GameMapId) => {
    handleSelectMap(mapId);
    setMarketModal((prev) => ({ ...prev, open: false }));
  };

  const handlePlaySelectedMap = (mapId: GameMapId) => {
    const res = selectUnlockedMap(marketProfileRef.current, mapId);
    if (!res.ok) return;
    marketProfileRef.current = res.profile;
    saveMarketProfile(res.profile);
    setMarketProfile(res.profile);
    engineRef.current?.setSelectedMap(mapId);
    engineRef.current?.setMarketExtraLives(res.profile.ownedExtraLives);
    setMapsModalOpen(false);
    setMarketModal((prev) => ({ ...prev, open: false }));
    setArsenalModal((prev) => ({ ...prev, open: false }));
    setAchievementsModalOpen(false);
    setCharacterModalOpen(false);
    pausedByArsenalRef.current = false;
    engineRef.current?.setSelectedCharacter(selectedHunter, 'default');
    engineRef.current?.applySettings(settings);
    engineRef.current?.startNewRun();
    canvasRef.current?.focus();
    void persistCloudProgress({ marketProfile: res.profile });
  };

  const handleEquipTitle = (titleId: AchievementId | null) => {
    const res = equipAchievementTitle(achievementsProfileRef.current, titleId);
    if (!res.ok) return;
    achievementsProfileRef.current = res.profile;
    saveAchievementsProfile(res.profile);
    setAchievementsProfile(res.profile);
    engineRef.current?.setEquippedTitle(res.profile.equippedTitleId);
    void persistCloudProgress({ achievementsProfile: res.profile });
  };

  const handleBuyAccountLevel = () => {
    const res = purchaseAccountLevel(accountProgressionRef.current);
    if (res.ok) {
      accountProgressionRef.current = res.state;
      saveAccountProgression(res.state);
      setAccountProgression(res.state);
      engineRef.current?.setAccountLevel(res.state.accountLevel);
      scheduleDebouncedCloudSync();
    }
    return {
      ok: res.ok,
      cost: res.cost,
      newLevel: res.ok ? res.state.accountLevel : undefined,
      reason: res.reason,
    };
  };

  const handleEquipWeapon = (id: WeaponId) => {
    engineRef.current?.equipWeapon(id);
  };

  const handleBuyOrUpgradeWeapon = (id: WeaponId): boolean => {
    return engineRef.current?.buyOrUpgradeWeapon(id) ?? false;
  };

  const handleEquipOutfit = (id: OutfitId) => {
    engineRef.current?.equipOutfit(id);
  };

  const handleUpgradeOutfit = (id: OutfitId): boolean => {
    return engineRef.current?.upgradeOutfit(id) ?? false;
  };

  const spendAvailableModCoins = (cost: number): boolean => {
    if (cost <= 0) return true;
    if (hasLiveRunCoins && activeRunCoinsRef.current >= cost) {
      const spent = engineRef.current?.spendCoins(cost) ?? 0;
      const ok = Boolean(spent);
      if (ok) {
        activeRunCoinsRef.current = Math.max(0, activeRunCoinsRef.current - cost);
      }
      return ok;
    }
    if (marketProfileRef.current.coinVault >= cost) {
      const updated: MarketProfileState = {
        ...marketProfileRef.current,
        coinVault: marketProfileRef.current.coinVault - cost,
        walletRevision: marketProfileRef.current.walletRevision + 1,
      };
      marketProfileRef.current = updated;
      saveMarketProfile(updated);
      setMarketProfile(updated);
      scheduleDebouncedCloudSync();
      return true;
    }
    return false;
  };

  const handleSelectElement = (elementId: WeaponElementId) => {
    const avail = hasLiveRunCoins ? activeRunCoinsRef.current : marketProfileRef.current.coinVault;
    const res = purchaseOrEquipWeaponElement(weaponModLoadoutRef.current, elementId, avail);
    if (!res.ok) return;
    if (res.purchased) {
      const cost = avail - res.coins;
      if (!spendAvailableModCoins(cost)) return;
    }
    weaponModLoadoutRef.current = res.loadout;
    saveWeaponModLoadout(res.loadout);
    setWeaponModLoadout(res.loadout);
    engineRef.current?.setWeaponModLoadout(res.loadout);
  };

  const handleSelectAttachment = (attachmentId: WeaponAttachmentId) => {
    const avail = hasLiveRunCoins ? activeRunCoinsRef.current : marketProfileRef.current.coinVault;
    const res = purchaseOrEquipWeaponAttachment(weaponModLoadoutRef.current, attachmentId, avail);
    if (!res.ok) return;
    if (res.purchased) {
      const cost = avail - res.coins;
      if (!spendAvailableModCoins(cost)) return;
    }
    weaponModLoadoutRef.current = res.loadout;
    saveWeaponModLoadout(res.loadout);
    setWeaponModLoadout(res.loadout);
    engineRef.current?.setWeaponModLoadout(res.loadout);
  };

  const handleUpgradeDrone = () => {
    const cur = companionConfigRef.current;
    if (cur.droneLevel >= MAX_DRONE_LEVEL) return;
    const cost = getDroneUpgradeCost(cur.droneLevel);
    if (!spendAvailableModCoins(cost)) return;
    const next: CompanionConfig = { ...cur, droneLevel: cur.droneLevel + 1 };
    companionConfigRef.current = next;
    saveCompanionConfig(next);
    setCompanionConfig(next);
    engineRef.current?.setCompanionConfig(next);
  };

  const handleSelectAllyHunter = (allyId: HunterId | null) => {
    const next: CompanionConfig = { ...companionConfigRef.current, allyHunterId: allyId };
    companionConfigRef.current = next;
    saveCompanionConfig(next);
    setCompanionConfig(next);
    engineRef.current?.setCompanionConfig(next);
  };

  const handleSelectGameMode = (mode: GameModeId) => {
    gameModeRef.current = mode;
    setGameMode(mode);
    engineRef.current?.setGameMode(mode);
  };

  const handleStartWeeklyChallenge = () => {
    handleSelectGameMode('weekly_challenge');
    setArsenalModal((prev) => ({ ...prev, open: false }));
    setMarketModal((prev) => ({ ...prev, open: false }));
    setMapsModalOpen(false);
    setAccountLevelModalOpen(false);
    setCharacterModalOpen(false);
    setPauseSaveStatus('idle');
    pausedByArsenalRef.current = false;
    engineRef.current?.setSelectedCharacter(selectedHunter, 'default');
    engineRef.current?.setGameMode('weekly_challenge');
    engineRef.current?.applySettings(settings);
    engineRef.current?.startNewRun();
    canvasRef.current?.focus();
  };

  const handleSelectRoguelikePerk = (perkId: RoguelikePerkId) => {
    engineRef.current?.selectRoguelikePerk(perkId);
    canvasRef.current?.focus();
  };

  const handleActivateSkill = () => {
    engineRef.current?.activateHunterSkill();
    canvasRef.current?.focus();
  };

  const handleDeployTrap = () => {
    engineRef.current?.deployTacticalTrap();
    canvasRef.current?.focus();
  };

  const handleCycleTrap = () => {
    engineRef.current?.cycleTrapKind();
    canvasRef.current?.focus();
  };

  const handleTriggerDash = () => {
    engineRef.current?.triggerDashAction();
    canvasRef.current?.focus();
  };

  const handleTriggerMelee = () => {
    engineRef.current?.triggerMeleeAction();
    canvasRef.current?.focus();
  };

  const handleUpgradeHideout = (facilityId: HideoutFacilityId) => {
    const avail = hasLiveRunCoins ? activeRunCoinsRef.current : marketProfileRef.current.coinVault;
    const res = upgradeHideoutFacility(hideoutStateRef.current, facilityId, avail);
    if (!res.ok) return;
    if (!spendAvailableModCoins(res.cost)) return;
    hideoutStateRef.current = res.next;
    saveHideoutState(res.next);
    setHideoutState(res.next);
    engineRef.current?.setHideoutState(res.next);
  };

  const handleClaimHideoutCoins = () => {
    const res = claimHideoutPassiveCoins(hideoutStateRef.current, Date.now());
    if (res.coinsClaimed <= 0) return;
    hideoutStateRef.current = res.next;
    saveHideoutState(res.next);
    setHideoutState(res.next);
    const updatedMarket = creditCoinVault(marketProfileRef.current, res.coinsClaimed);
    marketProfileRef.current = updatedMarket;
    saveMarketProfile(updatedMarket);
    setMarketProfile(updatedMarket);
    scheduleDebouncedCloudSync();
  };

  const handleEvolveWeapon = (weaponId: WeaponId) => {
    const avail = hasLiveRunCoins ? activeRunCoinsRef.current : marketProfileRef.current.coinVault;
    const weaponLv = hud.weaponLevels[weaponId] ?? marketProfileRef.current.weaponLevels[weaponId] ?? 0;
    const res = evolveWeapon(weaponEvolutionRef.current, weaponId, weaponLv, avail);
    if (!res.ok) return;
    if (!spendAvailableModCoins(res.coinCost)) return;
    weaponEvolutionRef.current = res.next;
    saveWeaponEvolutionState(res.next);
    setWeaponEvolution(res.next);
    engineRef.current?.setWeaponEvolutionState(res.next);
  };

  const handleClaimDailySeason = () => {
    const res = claimDailyLoginReward(seasonPassStateRef.current, Date.now());
    if (!res.ok) return;
    seasonPassStateRef.current = res.nextState;
    saveSeasonPassState(res.nextState);
    setSeasonPassState(res.nextState);
    let m = marketProfileRef.current;
    if (res.coinsAwarded > 0) m = creditCoinVault(m, res.coinsAwarded);
    if (res.tlAwarded > 0) m = creditTurkishLira(m, res.tlAwarded);
    if (m !== marketProfileRef.current) {
      marketProfileRef.current = m;
      saveMarketProfile(m);
      setMarketProfile(m);
    }
    if (res.coresAwarded > 0) {
      const nextEvo = addBossCores(weaponEvolutionRef.current, res.coresAwarded);
      weaponEvolutionRef.current = nextEvo;
      saveWeaponEvolutionState(nextEvo);
      setWeaponEvolution(nextEvo);
      engineRef.current?.setWeaponEvolutionState(nextEvo);
    }
  };

  const handleClaimSeasonTier = (tier: number) => {
    const res = claimSeasonTierReward(seasonPassStateRef.current, tier);
    if (!res.ok) return;
    seasonPassStateRef.current = res.nextState;
    saveSeasonPassState(res.nextState);
    setSeasonPassState(res.nextState);
    let m = marketProfileRef.current;
    if (res.coinsAwarded > 0) m = creditCoinVault(m, res.coinsAwarded);
    if (res.tlAwarded > 0) m = creditTurkishLira(m, res.tlAwarded);
    if (m !== marketProfileRef.current) {
      marketProfileRef.current = m;
      saveMarketProfile(m);
      setMarketProfile(m);
    }
    if (res.coresAwarded > 0) {
      const nextEvo = addBossCores(weaponEvolutionRef.current, res.coresAwarded);
      weaponEvolutionRef.current = nextEvo;
      saveWeaponEvolutionState(nextEvo);
      setWeaponEvolution(nextEvo);
      engineRef.current?.setWeaponEvolutionState(nextEvo);
    }
  };

  const grantBountyBoardPayout = (payout: BountyRewardBundle) => {
    let m = marketProfileRef.current;
    if (payout.tl > 0) m = creditTurkishLira(m, payout.tl);
    if (payout.coins > 0) m = creditCoinVault(m, payout.coins);
    if (m !== marketProfileRef.current) {
      marketProfileRef.current = m;
      saveMarketProfile(m);
      setMarketProfile(m);
      void persistCloudProgress({ marketProfile: m });
    }
    if (payout.bossCores > 0) {
      const nextEvo = addBossCores(weaponEvolutionRef.current, payout.bossCores);
      weaponEvolutionRef.current = nextEvo;
      saveWeaponEvolutionState(nextEvo);
      setWeaponEvolution(nextEvo);
      engineRef.current?.setWeaponEvolutionState(nextEvo);
    }
    if (payout.seasonXp > 0) {
      const nextSeason = addSeasonXp(seasonPassStateRef.current, payout.seasonXp);
      seasonPassStateRef.current = nextSeason;
      saveSeasonPassState(nextSeason);
      setSeasonPassState(nextSeason);
    }
  };

  const formatPayoutToast = (payout: BountyRewardBundle, prefixTr: string, prefixEn: string) => {
    const parts: string[] = [];
    if (payout.tl > 0) parts.push(`+${payout.tl} ₺`);
    if (payout.bossCores > 0) {
      parts.push(
        isTr ? `+${payout.bossCores} Boss Çekirdeği` : `+${payout.bossCores} Boss Core`
      );
    }
    const matCount = Object.values(payout.materials).reduce((acc, v) => acc + (v ?? 0), 0);
    if (matCount > 0) {
      parts.push(isTr ? `+${matCount} Nadir Malzeme` : `+${matCount} Rare Materials`);
    }
    if (payout.coins > 0) parts.push(`+${payout.coins} Coin`);
    const prefix = isTr ? prefixTr : prefixEn;
    return parts.length > 0 ? `${prefix}: ${parts.join(' · ')}` : prefix;
  };

  const handleOpenBountyBoard = () => {
    const synced = syncBountyBoardDailyReset(bountyBoardStateRef.current, Date.now());
    if (synced !== bountyBoardStateRef.current) {
      bountyBoardStateRef.current = synced;
      saveBountyBoardState(synced);
      setBountyBoardState(synced);
    }
    setBountyFeedback(null);
    setBountyBoardModalOpen(true);
  };

  const handleClaimDailyMission = (missionId: string) => {
    const res = claimDailyMissionReward(bountyBoardStateRef.current, missionId, Date.now());
    if (!res.ok) return;
    bountyBoardStateRef.current = res.state;
    saveBountyBoardState(res.state);
    setBountyBoardState(res.state);
    grantBountyBoardPayout(res.payout);
    setBountyFeedback(formatPayoutToast(res.payout, 'Günlük görev teslim edildi', 'Daily mission claimed'));
  };

  const handleClaimDailyAllClear = () => {
    const res = claimDailyAllClearBonus(bountyBoardStateRef.current, Date.now());
    if (!res.ok) return;
    bountyBoardStateRef.current = res.state;
    saveBountyBoardState(res.state);
    setBountyBoardState(res.state);
    grantBountyBoardPayout(res.payout);
    setBountyFeedback(formatPayoutToast(res.payout, 'Günlük Tamamlama Sandığı açıldı', 'Daily All-Clear Chest claimed'));
  };

  const handleRerollDailyMission = (missionId: string) => {
    const availCoins = hasLiveRunCoins
      ? activeRunCoinsRef.current
      : marketProfileRef.current.coinVault;
    const res = rerollDailyMission(bountyBoardStateRef.current, missionId, availCoins, Date.now());
    if (!res.ok) {
      if (res.reason === 'insufficient_coins') {
        setBountyFeedback(
          isTr
            ? 'Görev değişimi için yeterli Coin yok.'
            : 'Not enough Coins to reroll this mission.'
        );
      }
      return;
    }
    if ((res.coinsSpent ?? 0) > 0 && !spendAvailableModCoins(res.coinsSpent ?? 0)) {
      return;
    }
    bountyBoardStateRef.current = res.state;
    saveBountyBoardState(res.state);
    setBountyBoardState(res.state);
    setBountyFeedback(
      (res.coinsSpent ?? 0) > 0
        ? isTr
          ? `Görev ${res.coinsSpent} Coin ile yenilendi.`
          : `Mission rerolled for ${res.coinsSpent} Coins.`
        : isTr
          ? 'Günlük ücretsiz değişimle yeni görev atandı.'
          : 'New mission assigned using your free daily reroll.'
    );
  };

  const handleClaimQuestBounty = (questId: string) => {
    const res = claimQuestBountyReward(bountyBoardStateRef.current, questId, Date.now());
    if (!res.ok) return;
    bountyBoardStateRef.current = res.state;
    saveBountyBoardState(res.state);
    setBountyBoardState(res.state);
    grantBountyBoardPayout(res.payout);
    setBountyFeedback(formatPayoutToast(res.payout, 'Ödül kontratı tamamlandı', 'Quest bounty claimed'));
  };

  const handleCraftForgeRecipe = (recipeId: string) => {
    const res = craftRareMaterialRecipe(bountyBoardStateRef.current, recipeId, Date.now());
    if (!res.ok) return;
    bountyBoardStateRef.current = res.state;
    saveBountyBoardState(res.state);
    setBountyBoardState(res.state);
    grantBountyBoardPayout(res.payout);
    setBountyFeedback(formatPayoutToast(res.payout, 'Nadir malzemeler rafine edildi', 'Rare materials refined'));
  };

  const handleCreateClan = async (name: string, tag: string): Promise<string | null> => {
    const fallbackName = settingsRef.current.leaderboardNickname || 'Avcı';
    const res = await createClan(userRef.current, name, tag, fallbackName);
    if (!res.ok || !res.clan) return res.error ?? 'Tim oluşturulamadı.';
    setMyClan(res.clan);
    myClanRef.current = res.clan;
    void fetchTopClans(20).then(setTopClans);
    return null;
  };

  const handleJoinClan = async (clan: ClanSummary): Promise<string | null> => {
    const fallbackName = settingsRef.current.leaderboardNickname || 'Avcı';
    const res = await joinClan(userRef.current, clan, fallbackName);
    if (!res.ok || !res.clan) return res.error ?? 'Time katılınamadı.';
    setMyClan(res.clan);
    myClanRef.current = res.clan;
    void fetchTopClans(20).then(setTopClans);
    return null;
  };

  const handleLeaveClan = async (): Promise<void> => {
    if (!myClanRef.current) return;
    await leaveClan(userRef.current, myClanRef.current);
    setMyClan(null);
    myClanRef.current = null;
    void fetchTopClans(20).then(setTopClans);
  };

  const handleDownloadRunSummaryCard = () => {
    if (!runSummary) return;
    const mapSpec = getGameMapSpec(hud.mapId);
    const modeLabel =
      runSummary.gameMode === 'boss_rush'
        ? 'Boss Rush'
        : runSummary.gameMode === 'extraction'
          ? isTr
            ? 'Tahliye'
            : 'Extraction'
          : runSummary.gameMode === 'base_defense'
            ? isTr
              ? 'Üs Savunma'
              : 'Base Defense'
            : runSummary.gameMode === 'sandbox'
              ? isTr
                ? 'Atölye Sandbox'
                : 'Workshop Sandbox'
              : runSummary.gameMode === 'tournament'
                ? isTr
                  ? 'Hafta Sonu Kupası'
                  : 'Weekend Cup'
                : runSummary.gameMode === 'weekly_challenge'
                  ? isTr
                    ? 'Haftalık Meydan Okuma'
                    : 'Weekly Challenge'
                  : isTr
                    ? 'Hayatta Kalma'
                    : 'Survival';
    downloadRunSummaryCard(runSummary, {
      playerName: settings.leaderboardNickname || user?.displayName || 'Avcı',
      hunterName: HUNTER_PROFILES[selectedHunter]?.name ?? 'Kaan',
      mapName: isTr ? mapSpec.nameTr : mapSpec.nameEn,
      modeLabel,
      clanTag: myClan?.tag ?? null,
      lang: isTr ? 'tr' : 'en',
    });
  };

  // Wave-3 handlers
  const handleToggleCurse = (id: CurseModifierId) => {
    const next = toggleCurseModifier(activeCursesRef.current, id);
    activeCursesRef.current = next;
    saveActiveCurses(next);
    setActiveCurses(next);
    engineRef.current?.setActiveCurses(next);
  };

  const handleClearCurses = () => {
    activeCursesRef.current = [];
    saveActiveCurses([]);
    setActiveCurses([]);
    engineRef.current?.setActiveCurses([]);
  };

  const handleAssignSecondaryWeapon = (weaponId: WeaponId | null) => {
    const base: DualWieldLoadout = {
      ...dualWieldLoadoutRef.current,
      primaryWeaponId: hud.equippedWeaponId,
    };
    const next = assignSecondaryWeapon(base, weaponId);
    dualWieldLoadoutRef.current = next;
    saveDualWieldLoadout(next);
    setDualWieldLoadout(next);
    engineRef.current?.setDualWieldLoadout(next);
  };

  const handleSwapQuickWeapon = () => {
    engineRef.current?.swapQuickWeapon();
    setDualWieldLoadout((prev) => {
      if (!prev.secondaryWeaponId) return prev;
      const next: DualWieldLoadout = {
        primaryWeaponId: prev.secondaryWeaponId,
        secondaryWeaponId: prev.primaryWeaponId,
        dualWieldActive: prev.dualWieldActive,
      };
      dualWieldLoadoutRef.current = next;
      saveDualWieldLoadout(next);
      return next;
    });
    canvasRef.current?.focus();
  };

  const handleToggleDualWield = () => {
    const res = toggleDualWieldMode({
      ...dualWieldLoadoutRef.current,
      primaryWeaponId: hud.equippedWeaponId,
    });
    dualWieldLoadoutRef.current = res.next;
    saveDualWieldLoadout(res.next);
    setDualWieldLoadout(res.next);
    engineRef.current?.setDualWieldLoadout(res.next);
    canvasRef.current?.focus();
  };

  const handleSelectOrUnlockTurretModule = (
    moduleId: VehicleTurretModuleId
  ): { ok: boolean; tlCost: number } => {
    const res = unlockVehicleTurretModule(
      vehicleTurretLoadoutRef.current,
      moduleId,
      marketProfileRef.current.tlBalance
    );
    if (!res.ok) return { ok: false, tlCost: res.tlCost };
    if (res.tlCost > 0) {
      const updatedMarket: MarketProfileState = {
        ...marketProfileRef.current,
        tlBalance: Math.max(0, marketProfileRef.current.tlBalance - res.tlCost),
        walletRevision: marketProfileRef.current.walletRevision + 1,
      };
      marketProfileRef.current = updatedMarket;
      saveMarketProfile(updatedMarket);
      setMarketProfile(updatedMarket);
      scheduleDebouncedCloudSync();
    }
    vehicleTurretLoadoutRef.current = res.next;
    saveVehicleTurretLoadout(res.next);
    setVehicleTurretLoadout(res.next);
    engineRef.current?.setVehicleTurretLoadout(res.next);
    return { ok: true, tlCost: res.tlCost };
  };

  const handleTriggerVehicleNitro = () => {
    engineRef.current?.triggerVehicleNitroAction();
    canvasRef.current?.focus();
  };

  const handlePlaceDefenseTower = (kind: DefenseTowerKind) => {
    engineRef.current?.placeDefenseTowerAtPlayer(kind);
    canvasRef.current?.focus();
  };

  const handleRepairDefenseAsset = () => {
    engineRef.current?.repairDefenseAsset();
    canvasRef.current?.focus();
  };

  const handleClaimStoryChapter = (chapter: number) => {
    const res = claimStoryChapter(storyStateRef.current, chapter);
    if (!res.ok) return;
    storyStateRef.current = res.next;
    saveStoryState(res.next);
    setStoryState(res.next);
    engineRef.current?.setStoryState(res.next);
    let m = marketProfileRef.current;
    if (res.rewardTl > 0) m = creditTurkishLira(m, res.rewardTl);
    if (res.rewardCoins > 0) m = creditCoinVault(m, res.rewardCoins);
    if (m !== marketProfileRef.current) {
      marketProfileRef.current = m;
      saveMarketProfile(m);
      setMarketProfile(m);
      scheduleDebouncedCloudSync();
    }
  };

  const handleToggleStoryGear = (gearId: StoryGearSlotId) => {
    const next = toggleStoryGear(storyStateRef.current, gearId);
    storyStateRef.current = next;
    saveStoryState(next);
    setStoryState(next);
    engineRef.current?.setStoryState(next);
  };

  const handleSaveSandboxMap = (cfg: SandboxMapConfig) => {
    sandboxMapConfigRef.current = cfg;
    saveSandboxMapLocal(cfg);
    setSandboxMapConfig(cfg);
    engineRef.current?.setSandboxMapConfig(cfg);
  };

  const handlePublishSandboxMap = async (
    cfg: SandboxMapConfig
  ): Promise<{ ok: boolean; code: string; error?: string }> => {
    const fallbackName = settingsRef.current.leaderboardNickname || userRef.current?.displayName || 'Avcı';
    const res = await publishWorkshopMap(userRef.current, cfg, fallbackName);
    if (res.ok) {
      const updated = { ...cfg, code: res.code };
      handleSaveSandboxMap(updated);
    }
    return res;
  };

  const handlePlaySandbox = (cfg: SandboxMapConfig) => {
    handleSaveSandboxMap(cfg);
    setSandboxModalOpen(false);
    handleSelectGameMode('sandbox');
    engineRef.current?.setSelectedMap(cfg.baseMapId);
    engineRef.current?.setGameMode('sandbox');
    engineRef.current?.setSandboxMapConfig(cfg);
    engineRef.current?.setSelectedCharacter(selectedHunter, 'default');
    engineRef.current?.applySettings(settings);
    engineRef.current?.startNewRun();
    canvasRef.current?.focus();
  };

  const handleStartTournament = () => {
    const cup = getActiveTournamentCup();
    setTournamentModalOpen(false);
    handleSelectGameMode('tournament');
    engineRef.current?.setSelectedMap(cup.mapId);
    engineRef.current?.setGameMode('tournament');
    engineRef.current?.setSelectedCharacter(selectedHunter, 'default');
    engineRef.current?.applySettings(settings);
    engineRef.current?.startNewRun();
    canvasRef.current?.focus();
  };

  const handleOpenPhotoReplay = () => {
    const frames = engineRef.current?.getReplayFrames() ?? [];
    if (phase === 'playing') {
      pausedByPhotoRef.current = true;
      engineRef.current?.togglePause();
    } else {
      pausedByPhotoRef.current = false;
    }
    setReplayFrames(frames);
    setPhotoReplayOpen(true);
  };

  const handleClosePhotoReplay = () => {
    setPhotoReplayOpen(false);
    if (pausedByPhotoRef.current) {
      pausedByPhotoRef.current = false;
      engineRef.current?.togglePause();
      canvasRef.current?.focus();
    }
  };

  const handleCreateCoopRoom = async () => {
    setCoopError(null);
    setCoopBusy(true);
    try {
      const fallbackName =
        settingsRef.current.leaderboardNickname || userRef.current?.displayName || 'Avcı';
      const res = await createCoopRoom(
        userRef.current,
        marketProfileRef.current.selectedMapId,
        selectedHunterRef.current,
        fallbackName
      );
      if (!res.ok || !res.room) {
        setCoopError(res.error ?? 'Oda kurulamadı.');
        return;
      }
      coopRoomRef.current = res.room;
      setCoopRoom(res.room);
    } finally {
      setCoopBusy(false);
    }
  };

  const handleJoinCoopRoom = async (code: string) => {
    setCoopError(null);
    setCoopBusy(true);
    try {
      const fallbackName =
        settingsRef.current.leaderboardNickname || userRef.current?.displayName || 'Avcı';
      const res = await joinCoopRoom(
        userRef.current,
        code,
        selectedHunterRef.current,
        fallbackName
      );
      if (!res.ok || !res.room) {
        setCoopError(res.error ?? 'Odaya katılınamadı.');
        return;
      }
      coopRoomRef.current = res.room;
      setCoopRoom(res.room);
    } finally {
      setCoopBusy(false);
    }
  };

  const handleStartCoopMatch = async () => {
    const room = coopRoomRef.current;
    if (!room) return;
    setCoopBusy(true);
    try {
      await setCoopRoomStatus(userRef.current, room.roomCode, 'playing');
    } finally {
      setCoopBusy(false);
    }
  };

  const handleLeaveCoopRoom = async () => {
    const room = coopRoomRef.current;
    if (room) {
      await leaveCoopRoom(userRef.current, room.roomCode);
    }
    coopRoomRef.current = null;
    setCoopRoom(null);
    setCoopPlayers([]);
    setCoopDrops([]);
    setCoopError(null);
  };

  const handleCoopRevive = () => {
    engineRef.current?.triggerCoopRevive();
    canvasRef.current?.focus();
  };

  const handleCoopDropSupply = () => {
    engineRef.current?.triggerCoopSupplyDrop();
    canvasRef.current?.focus();
  };

  const storyClaimableCount = SAFEHOUSE_STORY_CHAPTERS.filter((ch) =>
    canClaimStoryChapter(storyState, ch.chapter)
  ).length;

  const handleSaveMobileControlLayout = (next: MobileControlLayout) => {
    mobileControlLayoutRef.current = next;
    saveMobileControlLayout(next);
    setMobileControlLayout(next);
    engineRef.current?.setMobileControlLayout(next);
  };

  const handleActivateTimeFreeze = () => {
    engineRef.current?.activateTimeFreeze();
  };

  const handleSelectFrozenZombie = () => {
    engineRef.current?.selectFrozenZombieForInspect();
  };

  const handleSearchZombieSpot = (spotId: string) => {
    engineRef.current?.searchZombieInspectSpot(spotId);
  };

  const handleResumeTimeFreeze = () => {
    engineRef.current?.resumeFromTimeFreeze();
    canvasRef.current?.focus();
  };

  const handleStart = () => {
    setArsenalModal((prev) => ({ ...prev, open: false }));
    setMarketModal((prev) => ({ ...prev, open: false }));
    setMapsModalOpen(false);
    setAccountLevelModalOpen(false);
    setCharacterModalOpen(false);
    setPauseSaveStatus('idle');
    pausedByArsenalRef.current = false;
    engineRef.current?.setSelectedCharacter(selectedHunter, 'default');
    engineRef.current?.setSelectedMap(marketProfileRef.current.selectedMapId);
    engineRef.current?.setMarketExtraLives(marketProfileRef.current.ownedExtraLives);
    engineRef.current?.setMarketArsenalLevels(
      marketProfileRef.current.weaponLevels,
      marketProfileRef.current.outfitLevels
    );
    engineRef.current?.setMarketEntityUpgrades(
      marketProfileRef.current.hunterUpgrades,
      marketProfileRef.current.vehicleUpgrades
    );
    engineRef.current?.setAccountLevel(accountProgressionRef.current.accountLevel);
    engineRef.current?.setGameMode(gameModeRef.current);
    engineRef.current?.setWeaponModLoadout(weaponModLoadoutRef.current);
    engineRef.current?.setCompanionConfig(companionConfigRef.current);
    engineRef.current?.setMobileControlLayout(mobileControlLayoutRef.current);
    engineRef.current?.setActiveCurses(activeCursesRef.current);
    engineRef.current?.setDualWieldLoadout(dualWieldLoadoutRef.current);
    engineRef.current?.setSandboxMapConfig(sandboxMapConfigRef.current);
    engineRef.current?.setVehicleTurretLoadout(vehicleTurretLoadoutRef.current);
    engineRef.current?.setStoryState(storyStateRef.current);
    engineRef.current?.applySettings(settings);
    engineRef.current?.startNewRun();
    canvasRef.current?.focus();
  };

  const handleSuspendToTitle = () => {
    setPauseSaveStatus('idle');
    engineRef.current?.suspendToTitle();
    void persistCloudProgress({ accountProgression: accountProgressionRef.current });
  };

  const handleResumePausedRun = () => {
    setArsenalModal((prev) => ({ ...prev, open: false }));
    setMarketModal((prev) => ({ ...prev, open: false }));
    setMapsModalOpen(false);
    setCharacterModalOpen(false);
    engineRef.current?.resumePausedRun();
    canvasRef.current?.focus();
  };

  const handleSaveRun = () => {
    const snap = engineRef.current?.exportSavedRunSnapshot();
    if (!snap) {
      setPauseSaveStatus('error');
      return;
    }
    const writeRes = saveSavedRun(snap);
    if (!writeRes.ok) {
      setPauseSaveStatus('error');
      return;
    }
    savedRunRef.current = snap;
    setSavedRun(snap);
    setPauseSaveStatus('saved');
    void persistCloudProgress({ savedRun: snap });
  };

  const handleLoadSavedRun = () => {
    const target = savedRunRef.current;
    if (!target) return;
    setArsenalModal((prev) => ({ ...prev, open: false }));
    setMarketModal((prev) => ({ ...prev, open: false }));
    setMapsModalOpen(false);
    setCharacterModalOpen(false);
    setSelectedHunter(target.hunterId);
    engineRef.current?.applySettings(settings);
    engineRef.current?.loadSavedRun(target);
    canvasRef.current?.focus();
  };

  const handleContinue = () => {
    engineRef.current?.continueNextRound();
    canvasRef.current?.focus();
  };

  const handleBuyUpgrade = (key: UpgradeKey): boolean => {
    return engineRef.current?.purchaseUpgrade(key) ?? false;
  };

  const handleTogglePause = () => {
    setPauseSaveStatus('idle');
    engineRef.current?.togglePause();
  };

  const handleToggleMute = () => {
    engineRef.current?.toggleMute();
  };

  const handleToggleAutoFire = () => {
    engineRef.current?.toggleAutoFire();
  };

  const handlePlaceBarricade = () => {
    engineRef.current?.toggleBarricadePlacementMode();
    canvasRef.current?.focus();
  };

  const handleToggleRoofRest = () => {
    engineRef.current?.toggleRoofRest();
    canvasRef.current?.focus();
  };

  const handleToggleRoofDroneControl = () => {
    engineRef.current?.toggleRoofDroneControl();
    canvasRef.current?.focus();
  };

  const handleEnterHouse = () => {
    engineRef.current?.enterSafeHouseInterior();
  };

  const handleSearchHouseSpot = (spotId: string) => {
    engineRef.current?.searchHouseSpot(spotId);
  };

  const handleKissSurvivor = () => {
    engineRef.current?.kissHouseSurvivor();
  };

  const handleExitBuilding = () => {
    engineRef.current?.exitSafeHouseBuilding();
    canvasRef.current?.focus();
  };

  const handleToggleVehicle = () => {
    engineRef.current?.toggleVehicle();
    canvasRef.current?.focus();
  };

  const handleReturnTitle = () => {
    setPauseSaveStatus('idle');
    engineRef.current?.returnToTitle();
  };

  const handleTouchMove = (dx: number, dy: number) => {
    engineRef.current?.setTouchMove(dx, dy);
  };

  const handleTouchFire = (firing: boolean, aimDx?: number, aimDy?: number) => {
    engineRef.current?.setTouchFire(firing, aimDx, aimDy);
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#111315]">
      <OfflineIndicator t={t} />

      {/* Isolated live Canvas2D viewport mounted once */}
      <div className="fixed inset-0 z-10">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="game-canvas"
          className={`block w-full h-full outline-none touch-none select-none ${
            phase === 'playing' && hud.barricadePlacementMode
              ? 'cursor-cell'
              : phase === 'playing' || phase === 'time_freeze'
                ? 'cursor-crosshair'
                : 'cursor-default'
          }`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(0,0,0,0) 52%, rgba(7,9,11,0.52) 100%)',
          }}
        />
      </div>

      {phase === 'title' && (
        <TitleScreen
          bestScore={hud.bestScore}
          selectedHunter={selectedHunter}
          portraits={hunterPortraits}
          continuousMission={hud.continuousMission}
          marketProfile={marketProfile}
          achievementsProfile={achievementsProfile}
          accountProgression={accountProgression}
          hasPausedRun={hud.hasPausedRun}
          pausedRunSummary={
            hud.hasPausedRun
              ? {
                  round: hud.round,
                  score: hud.score,
                  mapName: isTr ? hud.mapName : hud.mapNameEn,
                }
              : null
          }
          savedRun={savedRun}
          equippedWeaponId={hud.equippedWeaponId}
          weaponLevels={hud.weaponLevels}
          equippedOutfitId={hud.equippedOutfitId}
          highestLevelReached={hud.highestLevelReached}
          t={t}
          language={settings.language}
          settings={settings}
          user={user}
          authLoading={authLoading}
          authError={authError}
          cloudSyncing={cloudSyncing}
          leaderboard={leaderboard}
          leaderboardStatus={leaderboardStatus}
          myLeaderboardRow={myLeaderboardRow}
          leaderboardNextRefreshAt={leaderboardNextRefreshAt}
          leaderboardRefreshing={leaderboardRefreshing}
          onRetryLeaderboard={() => void refreshPublicLeaderboard()}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onOpenCharacterSelect={() => setCharacterModalOpen(true)}
          onEquipOutfit={handleEquipOutfit}
          onOpenArsenal={handleOpenArsenal}
          onOpenMarket={handleOpenMarket}
          onOpenMaps={() => setMapsModalOpen(true)}
          onOpenAchievements={() => setAchievementsModalOpen(true)}
          onOpenAccountLevel={() => setAccountLevelModalOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onResumePausedRun={handleResumePausedRun}
          onLoadSavedRun={handleLoadSavedRun}
          onStart={handleStart}
          gameMode={gameMode}
          onSelectGameMode={handleSelectGameMode}
          weeklyChallenge={weeklyChallenge}
          weeklyLeaderboard={weeklyLeaderboard}
          weeklyLeaderboardStatus={weeklyLeaderboardStatus}
          onRefreshWeeklyLeaderboard={() => void refreshWeeklyLeaderboard()}
          onStartWeeklyChallenge={handleStartWeeklyChallenge}
          onOpenHideout={() => setHideoutModalOpen(true)}
          onOpenSeasonPass={() => setSeasonModalOpen(true)}
          onOpenBestiary={() => setBestiaryModalOpen(true)}
          onOpenClanGhost={() => setClanGhostModalOpen(true)}
          onOpenCoop={() => setCoopModalOpen(true)}
          onOpenSandbox={() => setSandboxModalOpen(true)}
          onOpenCurses={() => setCursesModalOpen(true)}
          onOpenStory={() => setStoryModalOpen(true)}
          onOpenTournament={() => setTournamentModalOpen(true)}
          onOpenBountyBoard={handleOpenBountyBoard}
          activeCursesCount={activeCurses.length}
          coopRoomCode={coopRoom?.roomCode ?? null}
          storyClaimableCount={storyClaimableCount}
          seasonClaimableCount={countClaimableSeasonRewards(seasonPassState)}
          bountyClaimableCount={getClaimableBountyBoardCount(bountyBoardState)}
          hideoutPendingCoins={computePendingHideoutCoins(hideoutState)}
        />
      )}

      {phase === 'playing' && (
        <GameHUD
          hud={hud}
          t={t}
          language={settings.language}
          mobileControlLayout={mobileControlLayout}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onToggleAutoFire={handleToggleAutoFire}
          onPlaceBarricade={handlePlaceBarricade}
          onToggleRoofRest={handleToggleRoofRest}
          onToggleRoofDroneControl={handleToggleRoofDroneControl}
          onEnterHouse={handleEnterHouse}
          onToggleVehicle={handleToggleVehicle}
          onEquipWeapon={handleEquipWeapon}
          onOpenArsenal={handleOpenArsenal}
          onActivateTimeFreeze={handleActivateTimeFreeze}
          onActivateSkill={handleActivateSkill}
          onDeployTrap={handleDeployTrap}
          onCycleTrap={handleCycleTrap}
          onTriggerDash={handleTriggerDash}
          onTriggerMelee={handleTriggerMelee}
          onSwapQuickWeapon={handleSwapQuickWeapon}
          onToggleDualWield={handleToggleDualWield}
          onTriggerVehicleNitro={handleTriggerVehicleNitro}
          onPlaceDefenseTower={handlePlaceDefenseTower}
          onRepairDefenseAsset={handleRepairDefenseAsset}
          onOpenPhotoReplay={handleOpenPhotoReplay}
          onCoopRevive={handleCoopRevive}
          onCoopDropSupply={handleCoopDropSupply}
          onTouchMove={handleTouchMove}
          onTouchFire={handleTouchFire}
        />
      )}

      {/* Time-Freeze Selection Banner when Chrono Watch froze the city and awaiting zombie click */}
      {phase === 'time_freeze' && !hud.zombieInspection && (
        <div
          data-testid="time-freeze-banner"
          className="fixed inset-x-0 top-4 z-40 flex flex-col items-center px-3 pointer-events-none"
        >
          <div className="pointer-events-auto max-w-xl w-full bg-[#091c2b]/95 border-2 border-[#64ecff] rounded-lg px-4 py-3 shadow-[0_12px_36px_rgba(0,0,0,0.85),0_0_30px_rgba(74,232,255,0.3)] flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={CHRONO_WATCH_IMAGE}
                alt="Zaman Saati"
                className="w-10 h-10 object-contain shrink-0"
                draggable={false}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#70f0ff]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isTr ? 'ZAMAN DONDURULDU!' : 'TIME FROZEN!'}</span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#eafaff] leading-snug">
                  {isTr
                    ? 'Üstünü büyüteçle aramak istediğin donmuş zombiye tıkla (veya E tuşuna bas).'
                    : 'Click any frozen zombie on screen to inspect it with the X-Ray magnifier (or press E).'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {hud.frozenZombieCount > 0 && (
                <button
                  type="button"
                  data-testid="inspect-nearest-zombie-btn"
                  onClick={handleSelectFrozenZombie}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-md bg-[#166d8f] hover:bg-[#1d85ad] border border-[#8cf8ff] text-[#f0feff] font-display text-sm sm:text-base font-bold tracking-wider uppercase inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ScanEye className="w-4 h-4" />
                  <span>{isTr ? 'Zombiyi Ara (E)' : 'Inspect (E)'}</span>
                </button>
              )}
              <button
                type="button"
                data-testid="cancel-time-freeze-btn"
                onClick={handleResumeTimeFreeze}
                className="min-h-[40px] px-3 py-1.5 rounded-md bg-[#192836] hover:bg-[#24394d] border border-[#497894] text-[#cfeaf7] font-display text-sm font-bold tracking-wider uppercase inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isTr ? 'Devam' : 'Resume'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'time_freeze' && hud.zombieInspection && (
        <ZombieInspectModal
          session={hud.zombieInspection}
          coins={hud.coins}
          language={settings.language}
          onSearchSpot={handleSearchZombieSpot}
          onResumeTime={handleResumeTimeFreeze}
        />
      )}

      {phase === 'playing' && hud.houseInterior && (
        <HouseInteriorModal
          session={hud.houseInterior}
          hunterId={hud.hunterId}
          playerPortraitUrl={hunterPortraits[hud.hunterId]}
          playerDisplayName={HUNTER_PROFILES[hud.hunterId]?.name ?? 'Kaan'}
          coins={hud.coins}
          t={t}
          onSearchSpot={handleSearchHouseSpot}
          onKissSurvivor={handleKissSurvivor}
          onExitBuilding={handleExitBuilding}
        />
      )}

      {phase === 'shop' && (
        <ShopModal
          hud={hud}
          portraits={hunterPortraits}
          t={t}
          language={settings.language}
          onOpenCharacterSelect={() => setCharacterModalOpen(true)}
          onOpenArsenal={handleOpenArsenal}
          onOpenMarket={() => handleOpenMarket('exchange')}
          onBuy={handleBuyUpgrade}
          onContinue={handleContinue}
        />
      )}

      {phase === 'paused' &&
        !settingsOpen &&
        !arsenalModal.open &&
        !achievementsModalOpen &&
        !marketModal.open &&
        !bountyBoardModalOpen &&
        !photoReplayOpen && (
        <PauseModal
          hud={hud}
          t={t}
          language={settings.language}
          saveStatus={pauseSaveStatus}
          unlockedAchievementsCount={achievementsProfile.unlockedIds.length}
          bountyClaimableCount={getClaimableBountyBoardCount(bountyBoardState)}
          onResume={handleTogglePause}
          onSaveRun={handleSaveRun}
          onOpenBountyBoard={handleOpenBountyBoard}
          onOpenMarket={() => handleOpenMarket('exchange')}
          onOpenAchievements={() => setAchievementsModalOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onRestart={handleStart}
          onSuspendToTitle={handleSuspendToTitle}
        />
      )}

      {phase === 'gameover' && runSummary && (
        <GameOverModal
          summary={runSummary}
          accountProgression={accountProgression}
          language={settings.language}
          t={t}
          onOpenAccountLevel={() => setAccountLevelModalOpen(true)}
          onOpenMarket={() => handleOpenMarket('exchange')}
          onDownloadSummaryCard={handleDownloadRunSummaryCard}
          onOpenPhotoReplay={handleOpenPhotoReplay}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

      <Suspense fallback={null}>
        {accountLevelModalOpen && (
          <AccountLevelModal
            progression={accountProgression}
            achievementsCount={achievementsProfile.unlockedIds.length}
            highestRound={Math.max(
              cloudStatsRef.current.highestRound,
              achievementsProfile.stats.highestRound,
              hud.highestLevelReached
            )}
            unlockedMapsCount={marketProfile.unlockedMapIds.length}
            isGoogleSignedIn={isGoogleAuthUser(user)}
            language={settings.language}
            onBuyLevel={handleBuyAccountLevel}
            onClose={() => setAccountLevelModalOpen(false)}
          />
        )}

        {marketModal.open && (
          <MarketModal
            profile={marketProfile}
            activeRunCoins={activeRunCoins}
            accountProgression={accountProgression}
            language={settings.language}
            initialTab={marketModal.tab}
            onBuyTlPackage={handleBuyTlPackage}
            onConvertAllCoinsToTl={handleConvertAllCoinsToTl}
            onBuyProduct={handleBuyMarketProduct}
            onBuyLevelCrystal={handleBuyLevelCrystal}
            onBuyWeaponUpgrade={handleBuyMarketWeaponUpgrade}
            onBuyOutfitUpgrade={handleBuyMarketOutfitUpgrade}
            onBuyVehicleUpgrade={handleBuyVehicleUpgrade}
            vehicleTurretLoadout={vehicleTurretLoadout}
            onSelectOrUnlockTurretModule={handleSelectOrUnlockTurretModule}
            onBuyMap={handleBuyMapLicense}
            onSelectMapAndClose={handleSelectMapAndCloseMarket}
            onClose={() => setMarketModal((prev) => ({ ...prev, open: false }))}
          />
        )}

        {mapsModalOpen && (
          <MapsModal
            profile={marketProfile}
            language={settings.language}
            onSelectMap={handleSelectMap}
            onPlaySelectedMap={handlePlaySelectedMap}
            onOpenMarketForMaps={() => handleOpenMarket('maps')}
            onClose={() => setMapsModalOpen(false)}
          />
        )}

        {achievementsModalOpen && (
          <AchievementsModal
            profile={achievementsProfile}
            language={settings.language}
            onEquipTitle={handleEquipTitle}
            onClose={() => setAchievementsModalOpen(false)}
          />
        )}

        {characterModalOpen && (
          <CharacterSelectModal
            selectedHunter={phase === 'shop' ? hud.hunterId : selectedHunter}
            portraits={hunterPortraits}
            tlBalance={marketProfile.tlBalance}
            hunterUpgrades={marketProfile.hunterUpgrades}
            language={settings.language}
            onSelectHunter={handleSelectHunter}
            onUpgradeHunterStat={handleUpgradeHunterStat}
            onOpenMarketExchange={() => {
              setCharacterModalOpen(false);
              handleOpenMarket('exchange');
            }}
            onClose={() => setCharacterModalOpen(false)}
          />
        )}

        {arsenalModal.open && (
          <ArsenalModal
            coins={hasLiveRunCoins ? hud.coins : marketProfile.coinVault}
            hunterId={selectedHunter}
            upgrades={hud.upgrades}
            equippedWeaponId={hud.equippedWeaponId}
            weaponLevels={hud.weaponLevels}
            equippedOutfitId={hud.equippedOutfitId}
            outfitLevels={hud.outfitLevels}
            highestLevelReached={hud.highestLevelReached}
            language={settings.language}
            initialTab={arsenalModal.tab}
            allowPurchasing={phase !== 'title'}
            weaponModLoadout={weaponModLoadout}
            companionConfig={companionConfig}
            weaponEvolutionState={weaponEvolution}
            dualWieldLoadout={{
              ...dualWieldLoadout,
              primaryWeaponId: hud.equippedWeaponId,
            }}
            onAssignSecondaryWeapon={handleAssignSecondaryWeapon}
            onToggleDualWield={handleToggleDualWield}
            onEquipWeapon={handleEquipWeapon}
            onBuyOrUpgradeWeapon={handleBuyOrUpgradeWeapon}
            onEquipOutfit={handleEquipOutfit}
            onUpgradeOutfit={handleUpgradeOutfit}
            onSelectElement={handleSelectElement}
            onSelectAttachment={handleSelectAttachment}
            onUpgradeDrone={handleUpgradeDrone}
            onSelectAllyHunter={handleSelectAllyHunter}
            onEvolveWeapon={handleEvolveWeapon}
            onClose={handleCloseArsenal}
          />
        )}

        {hideoutModalOpen && (
          <HideoutModal
            open={hideoutModalOpen}
            onClose={() => setHideoutModalOpen(false)}
            hideoutState={hideoutState}
            availableCoins={hasLiveRunCoins ? hud.coins : marketProfile.coinVault}
            onUpgradeFacility={handleUpgradeHideout}
            onClaimPassiveCoins={handleClaimHideoutCoins}
            lang={isTr ? 'tr' : 'en'}
          />
        )}

        {bestiaryModalOpen && (
          <BestiaryModal
            open={bestiaryModalOpen}
            onClose={() => setBestiaryModalOpen(false)}
            bestiaryState={bestiaryState}
            lang={isTr ? 'tr' : 'en'}
          />
        )}

        {seasonModalOpen && (
          <SeasonPassModal
            open={seasonModalOpen}
            onClose={() => setSeasonModalOpen(false)}
            seasonState={seasonPassState}
            onClaimDaily={handleClaimDailySeason}
            onClaimTier={handleClaimSeasonTier}
            lang={isTr ? 'tr' : 'en'}
          />
        )}

        {clanGhostModalOpen && (
          <ClanAndGhostModal
            open={clanGhostModalOpen}
            onClose={() => setClanGhostModalOpen(false)}
            myClan={myClan}
            topClans={topClans}
            onCreateClan={handleCreateClan}
            onJoinClan={handleJoinClan}
            onLeaveClan={handleLeaveClan}
            personalGhost={personalGhost}
            publicGhosts={publicGhosts}
            activeGhostRun={activeGhostRun}
            onSelectGhostRun={(g) => setActiveGhostRun(g)}
            lang={isTr ? 'tr' : 'en'}
          />
        )}

        {coopModalOpen && (
          <CoopLobbyModal
            open={coopModalOpen}
            isSignedIn={isGoogleAuthUser(user)}
            selfUid={user?.uid ?? null}
            selectedMapId={marketProfile.selectedMapId}
            room={coopRoom}
            players={coopPlayers}
            busy={coopBusy}
            errorMsg={coopError}
            onCreateRoom={() => void handleCreateCoopRoom()}
            onJoinRoom={(code) => void handleJoinCoopRoom(code)}
            onStartMatch={() => void handleStartCoopMatch()}
            onLeaveRoom={() => void handleLeaveCoopRoom()}
            onSignIn={() => void handleSignInGoogle()}
            onClose={() => setCoopModalOpen(false)}
          />
        )}

        {sandboxModalOpen && (
          <SandboxEditorModal
            open={sandboxModalOpen}
            config={sandboxMapConfig}
            onSaveConfig={handleSaveSandboxMap}
            onPublishConfig={handlePublishSandboxMap}
            onPlaySandbox={handlePlaySandbox}
            onClose={() => setSandboxModalOpen(false)}
          />
        )}

        {cursesModalOpen && (
          <CurseModifiersModal
            open={cursesModalOpen}
            activeCurses={activeCurses}
            onToggleCurse={handleToggleCurse}
            onClearAll={handleClearCurses}
            onClose={() => setCursesModalOpen(false)}
          />
        )}

        {storyModalOpen && (
          <SafeHouseStoryModal
            open={storyModalOpen}
            storyState={storyState}
            onClaimChapter={handleClaimStoryChapter}
            onToggleGear={handleToggleStoryGear}
            onClose={() => setStoryModalOpen(false)}
          />
        )}

        {tournamentModalOpen && (
          <TournamentCupModal
            open={tournamentModalOpen}
            selfUid={user?.uid ?? null}
            onStartTournament={handleStartTournament}
            onClose={() => setTournamentModalOpen(false)}
          />
        )}

        {photoReplayOpen && (
          <PhotoReplayModal
            open={photoReplayOpen}
            frames={replayFrames}
            onClose={handleClosePhotoReplay}
          />
        )}

        {bountyBoardModalOpen && (
          <BountyBoardModal
            open={bountyBoardModalOpen}
            state={bountyBoardState}
            language={settings.language}
            tlBalance={marketProfile.tlBalance}
            coinVault={hasLiveRunCoins ? activeRunCoins : marketProfile.coinVault}
            bossCores={weaponEvolution.bossCores}
            feedbackMessage={bountyFeedback}
            onClaimDailyMission={handleClaimDailyMission}
            onClaimDailyAllClear={handleClaimDailyAllClear}
            onRerollDailyMission={handleRerollDailyMission}
            onClaimQuestBounty={handleClaimQuestBounty}
            onCraftForgeRecipe={handleCraftForgeRecipe}
            onClose={() => setBountyBoardModalOpen(false)}
          />
        )}
      </Suspense>

      {hud.pendingPerkChoices && hud.pendingPerkChoices.length > 0 && (
        <RoguelikePerkModal
          choices={hud.pendingPerkChoices}
          currentStacks={hud.roguelikePerks}
          round={hud.round}
          language={settings.language}
          onSelect={handleSelectRoguelikePerk}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          t={t}
          isGoogleUser={isGoogleAuthUser(user)}
          userUid={user?.uid ?? null}
          onUpdate={handleUpdateSettings}
          onOpenControlEditor={() => {
            setSettingsOpen(false);
            setControlEditorOpen(true);
          }}
          onRemoveFromLeaderboard={handleRemoveFromLeaderboard}
          onResetGame={handleResetGame}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {controlEditorOpen && (
        <MobileControlEditorModal
          layout={mobileControlLayout}
          language={settings.language}
          onSave={handleSaveMobileControlLayout}
          onClose={() => setControlEditorOpen(false)}
        />
      )}
    </main>
  );
}
