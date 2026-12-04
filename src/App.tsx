import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { Timestamp } from 'firebase/firestore/lite';
import { Clock, Play, ScanEye } from 'lucide-react';
import { AccountLevelModal } from './components/AccountLevelModal';
import { AchievementsModal } from './components/AchievementsModal';
import { ArsenalModal } from './components/ArsenalModal';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { GameHUD } from './components/GameHUD';
import { HouseInteriorModal } from './components/HouseInteriorModal';
import { MapsModal } from './components/MapsModal';
import { MarketModal, type MarketModalTab } from './components/MarketModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { GameOverModal, PauseModal } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { ZombieInspectModal } from './components/ZombieInspectModal';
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
  LEADERBOARD_REFRESH_INTERVAL_MS,
  fetchAllLeaderboardEntries,
  loadUserCloudSave,
  syncUserCloudSave,
  type LeaderboardRow,
} from './game/cloudSave';
import {
  buildContinuousMission,
  loadContinuousMissionState,
  saveContinuousMissionState,
  type ContinuousMissionState,
} from './game/continuousMissions';
import { GameEngine } from './game/engine';
import { createInitialHordeState, toHordeHudState } from './game/hordeEvent';
import type { HunterStatKey } from './game/hunters';
import { getTranslations } from './game/i18n';
import type { GameMapId } from './game/maps';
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
  bloodFilterEnabled: true,
  tookDamageThisRound: false,
  minimapBlips: [],
  minimapObstacles: [],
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
  const [arsenalModal, setArsenalModal] = useState<{ open: boolean; tab: 'weapons' | 'outfits' }>({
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
  const [pauseSavedFeedback, setPauseSavedFeedback] = useState(false);
  const pausedByArsenalRef = useRef(false);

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
    }
    engineRef.current?.applySettings(settings);
  }, [settings]);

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

  // Public leaderboard loader: readable by everyone (including guests), shows ALL Google-signed-in players, auto-refreshes every 5 minutes
  const refreshPublicLeaderboard = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLeaderboardNextRefreshAt(Date.now() + LEADERBOARD_REFRESH_INTERVAL_MS);
      return;
    }
    setLeaderboardRefreshing(true);
    try {
      const allRows = await fetchAllLeaderboardEntries();
      if (allRows.length > 0) {
        setLeaderboard(allRows);
      } else {
        setLeaderboard((prev) => (prev.length > 0 ? prev : allRows));
      }
    } catch (err) {
      console.warn('Leaderboard refresh skipped:', err);
    } finally {
      setLeaderboardNextRefreshAt(Date.now() + LEADERBOARD_REFRESH_INTERVAL_MS);
      setLeaderboardRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicLeaderboard();
    const intervalId = window.setInterval(() => {
      void refreshPublicLeaderboard();
    }, LEADERBOARD_REFRESH_INTERVAL_MS);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [refreshPublicLeaderboard]);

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

    const unsubscribe = subscribeToAuth((nextUser) => {
      userRef.current = nextUser;
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        cloudCreatedAtRef.current = undefined;
        return;
      }

      // Load existing cloud save and merge with local progress
      void (async () => {
        setCloudSyncing(true);
        try {
          const saved = await loadUserCloudSave(nextUser);
          if (saved) {
            cloudCreatedAtRef.current = saved.createdAt;
            cloudStatsRef.current = {
              bestScore: Math.max(saved.bestScore, loadBestScore()),
              highestRound: saved.highestRound,
              totalKills: saved.totalKills,
              savedCoins: saved.savedCoins,
            };
            engineRef.current?.syncBestScoreFromCloud(saved.bestScore);

            // Merge market wallet, extra lives & unlocked maps cleanly
            const mergedMarket = mergeMarketProfiles(
              marketProfileRef.current,
              saved.marketProfile
            );
            marketProfileRef.current = mergedMarket;
            saveMarketProfile(mergedMarket);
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
            saveAchievementsProfile(mergedAchievements);
            setAchievementsProfile(mergedAchievements);
            engineRef.current?.syncAchievementsProfile(mergedAchievements);

            // Merge spendable scorePoints & permanent accountLevel without resurrecting spent points
            const mergedProgression = mergeAccountProgression(
              accountProgressionRef.current,
              saved.accountProgression
            );
            accountProgressionRef.current = mergedProgression;
            saveAccountProgression(mergedProgression);
            setAccountProgression(mergedProgression);
            engineRef.current?.setAccountLevel(mergedProgression.accountLevel);

            // Restore cloud saved run if newer than local saved run
            if (
              saved.savedRun &&
              (!savedRunRef.current || saved.savedRun.savedAtMs > savedRunRef.current.savedAtMs)
            ) {
              saveSavedRun(saved.savedRun);
              savedRunRef.current = saved.savedRun;
              setSavedRun(saved.savedRun);
            }

            // Apply cloud preferences cleanly
            setSettings(saved.settings);
            saveGameSettings(saved.settings);
            engineRef.current?.applySettings(saved.settings);

            setSelectedHunter(saved.selectedHunter);
            engineRef.current?.setSelectedCharacter(saved.selectedHunter, 'default');
          }

          await persistCloudProgress({
            bestScore: Math.max(cloudStatsRef.current.bestScore, loadBestScore()),
          });
          // Immediately refresh leaderboard so newly signed-in Google players see their computed rank right away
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
            setPauseSavedFeedback(false);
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
          } else if (nextPhase === 'shop') {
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
          if (updated === accountProgressionRef.current) return;
          accountProgressionRef.current = updated;
          saveAccountProgression(updated);
          setAccountProgression(updated);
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
  }, [persistCloudProgress, refreshPublicLeaderboard]);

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
    try {
      await signOutGoogle();
    } catch (err) {
      console.warn('Sign out failed:', err);
    }
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    saveGameSettings(next);
    engineRef.current?.applySettings(next);
    if (userRef.current) {
      void persistCloudProgress({ settings: next });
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

  const handleOpenArsenal = (tab: 'weapons' | 'outfits' = 'weapons') => {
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
    setPauseSavedFeedback(false);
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
    engineRef.current?.applySettings(settings);
    engineRef.current?.startNewRun();
    canvasRef.current?.focus();
  };

  const handleSuspendToTitle = () => {
    setPauseSavedFeedback(false);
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
    if (!snap) return;
    saveSavedRun(snap);
    savedRunRef.current = snap;
    setSavedRun(snap);
    setPauseSavedFeedback(true);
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
    setPauseSavedFeedback(false);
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
    setPauseSavedFeedback(false);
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
          user={user}
          authLoading={authLoading}
          authError={authError}
          cloudSyncing={cloudSyncing}
          leaderboard={leaderboard}
          leaderboardNextRefreshAt={leaderboardNextRefreshAt}
          leaderboardRefreshing={leaderboardRefreshing}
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
        />
      )}

      {phase === 'playing' && (
        <GameHUD
          hud={hud}
          t={t}
          language={settings.language}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onToggleAutoFire={handleToggleAutoFire}
          onPlaceBarricade={handlePlaceBarricade}
          onToggleRoofRest={handleToggleRoofRest}
          onEnterHouse={handleEnterHouse}
          onToggleVehicle={handleToggleVehicle}
          onEquipWeapon={handleEquipWeapon}
          onOpenArsenal={handleOpenArsenal}
          onActivateTimeFreeze={handleActivateTimeFreeze}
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

      {phase === 'paused' && !arsenalModal.open && !achievementsModalOpen && !marketModal.open && (
        <PauseModal
          hud={hud}
          t={t}
          language={settings.language}
          savedFeedback={pauseSavedFeedback}
          unlockedAchievementsCount={achievementsProfile.unlockedIds.length}
          onResume={handleTogglePause}
          onSaveRun={handleSaveRun}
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
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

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
          coins={hud.coins}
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
          onEquipWeapon={handleEquipWeapon}
          onBuyOrUpgradeWeapon={handleBuyOrUpgradeWeapon}
          onEquipOutfit={handleEquipOutfit}
          onUpgradeOutfit={handleUpgradeOutfit}
          onClose={handleCloseArsenal}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          t={t}
          onUpdate={handleUpdateSettings}
          onResetGame={handleResetGame}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </main>
  );
}
