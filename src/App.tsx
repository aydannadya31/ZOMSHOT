import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { Timestamp } from 'firebase/firestore';
import { Clock, Play, ScanEye } from 'lucide-react';
import { ArsenalModal } from './components/ArsenalModal';
import { GameHUD } from './components/GameHUD';
import { HouseInteriorModal } from './components/HouseInteriorModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { GameOverModal, PauseModal } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { ZombieInspectModal } from './components/ZombieInspectModal';
import {
  signInWithGoogle,
  signOutGoogle,
  subscribeToAuth,
  testFirebaseConnection,
} from './firebase';
import {
  CHRONO_WATCH_IMAGE,
  createInitialWeaponLevels,
  type OutfitId,
  type WeaponId,
} from './game/arsenal';
import {
  fetchTopLeaderboard,
  loadUserCloudSave,
  syncUserCloudSave,
  type LeaderboardRow,
} from './game/cloudSave';
import { getLocalDateKey, loadDailyMissionState } from './game/dailyMission';
import { GameEngine } from './game/engine';
import { getTranslations } from './game/i18n';
import {
  DEFAULT_ROUND_DURATION,
  MAX_LIVES,
  createInitialUpgrades,
  loadBestScore,
} from './game/rules';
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
  weaponName: 'Pompalı Tüfek',
  speedBoostActive: false,
  weaponBoostActive: false,
  protectionActive: false,
  protectionRemaining: 0,
  hasSuperOrb: false,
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
  highestLevelReached: 1,
  timeWatchCharges: 0,
  timeFrozen: false,
  frozenZombieCount: 0,
  zombieInspection: null,
  lifestealActive: false,
  autoFire: true,
  muted: false,
  dailyMission: loadDailyMissionState(getLocalDateKey()),
  missionToast: null,
  tookDamageThisRound: false,
  minimapBlips: [],
  minimapObstacles: [],
};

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
  const pausedByArsenalRef = useRef(false);

  // Firebase Google Auth & Cloud Persistence state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);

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

  const [hunterPortraits, setHunterPortraits] = useState<Record<HunterId, string | null>>({
    male: null,
    female: null,
  });
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    bestScore: typeof window !== 'undefined' ? loadBestScore() : 0,
  }));
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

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

  const persistCloudProgress = useCallback(
    async (overrides?: {
      bestScore?: number;
      highestRound?: number;
      totalKills?: number;
      savedCoins?: number;
      selectedHunter?: HunterId;
      characterSkinId?: string;
      settings?: GameSettings;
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
      const mergedCoins = overrides?.savedCoins ?? cloudStatsRef.current.savedCoins;

      cloudStatsRef.current = {
        bestScore: mergedBest,
        highestRound: mergedRound,
        totalKills: mergedKills,
        savedCoins: mergedCoins,
      };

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
          existingCreatedAt: cloudCreatedAtRef.current,
        });
        const top = await fetchTopLeaderboard(5);
        setLeaderboard(top);
      } catch (err) {
        console.warn('Cloud save sync skipped:', err);
      } finally {
        setCloudSyncing(false);
      }
    },
    []
  );

  // Firebase connection test + Auth state listener
  useEffect(() => {
    void testFirebaseConnection();

    const unsubscribe = subscribeToAuth((nextUser) => {
      userRef.current = nextUser;
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        cloudCreatedAtRef.current = undefined;
        setLeaderboard([]);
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

            // Apply cloud preferences cleanly
            setSettings(saved.settings);
            saveGameSettings(saved.settings);
            engineRef.current?.applySettings(saved.settings);

            setSelectedHunter(saved.selectedHunter);
            engineRef.current?.setSelectedCharacter(saved.selectedHunter, 'default');
          }

          // Ensure initial profile + leaderboard document exist or stay up-to-date
          await persistCloudProgress({
            bestScore: Math.max(cloudStatsRef.current.bestScore, loadBestScore()),
          });
        } catch (err) {
          console.warn('Initial cloud load failed:', err);
        } finally {
          setCloudSyncing(false);
        }
      })();
    });

    return () => unsubscribe();
  }, [persistCloudProgress]);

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
      Number.isFinite(roundParam) && roundParam >= 1 && roundParam <= 50 ? roundParam : undefined;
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
    const dailyDate = params.get('dailyDate') || undefined;
    const dailyMission = params.get('dailyMission') || undefined;
    const dailyTargetParam = Number(params.get('dailyTarget'));
    const dailyTarget =
      Number.isFinite(dailyTargetParam) && dailyTargetParam >= 1 && dailyTargetParam <= 500
        ? dailyTargetParam
        : undefined;

    document.body.dataset.state = 'title';

    const engine = new GameEngine(
      canvas,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onPhaseChange: (nextPhase, summary) => {
          setPhase(nextPhase);
          if (summary) {
            setRunSummary(summary);
            void persistCloudProgress({
              bestScore: summary.bestScore,
              highestRound: summary.round,
              totalKills: summary.kills,
              savedCoins: summary.coins,
            });
          } else if (nextPhase === 'shop') {
            // Sync score/round milestone after every completed round
            void persistCloudProgress({
              bestScore: loadBestScore(),
            });
          }
        },
        onPortraitsReady: (portraits) => {
          setHunterPortraits(portraits);
        },
      },
      {
        roundDuration: roundDurationOverride,
        startRound,
        startCoins,
        startUpgradeLevel,
        startWatchCharges,
        dailyDate,
        dailyMission,
        dailyTarget,
      }
    );

    engineRef.current = engine;
    engine.applySettings(settingsRef.current);
    engine.startLoop();

    const hunterParam = params.get('hunter');
    if (hunterParam === 'male' || hunterParam === 'female') {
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
  }, [persistCloudProgress]);

  const handleSignInGoogle = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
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

  const handleEquipWeapon = (id: WeaponId) => {
    engineRef.current?.equipWeapon(id);
  };

  const handleBuyOrUpgradeWeapon = (id: WeaponId) => {
    engineRef.current?.buyOrUpgradeWeapon(id);
  };

  const handleEquipOutfit = (id: OutfitId) => {
    engineRef.current?.equipOutfit(id);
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
    pausedByArsenalRef.current = false;
    engineRef.current?.setSelectedCharacter(selectedHunter, 'default');
    engineRef.current?.applySettings(settings);
    engineRef.current?.startNewRun();
    canvasRef.current?.focus();
  };

  const handleContinue = () => {
    engineRef.current?.continueNextRound();
    canvasRef.current?.focus();
  };

  const handleBuyUpgrade = (key: UpgradeKey) => {
    engineRef.current?.purchaseUpgrade(key);
  };

  const handleTogglePause = () => {
    engineRef.current?.togglePause();
  };

  const handleToggleMute = () => {
    engineRef.current?.toggleMute();
  };

  const handleToggleAutoFire = () => {
    engineRef.current?.toggleAutoFire();
  };

  const handlePlaceBarricade = () => {
    engineRef.current?.placeBarricade();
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
          className={`block w-full h-full outline-none ${
            phase === 'playing' || phase === 'time_freeze' ? 'cursor-crosshair' : 'cursor-default'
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
          dailyMission={hud.dailyMission}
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
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onSelectHunter={handleSelectHunter}
          onEquipOutfit={handleEquipOutfit}
          onOpenArsenal={handleOpenArsenal}
          onOpenSettings={() => setSettingsOpen(true)}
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
          playerDisplayName={hud.hunterId === 'male' ? 'Kaan' : 'Elif'}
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
          onSelectHunter={handleSelectHunter}
          onOpenArsenal={handleOpenArsenal}
          onBuy={handleBuyUpgrade}
          onContinue={handleContinue}
        />
      )}

      {phase === 'paused' && !arsenalModal.open && (
        <PauseModal
          hud={hud}
          t={t}
          onResume={handleTogglePause}
          onOpenSettings={() => setSettingsOpen(true)}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

      {phase === 'gameover' && runSummary && (
        <GameOverModal
          summary={runSummary}
          t={t}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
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
          highestLevelReached={hud.highestLevelReached}
          language={settings.language}
          initialTab={arsenalModal.tab}
          allowPurchasing={phase !== 'title'}
          onEquipWeapon={handleEquipWeapon}
          onBuyOrUpgradeWeapon={handleBuyOrUpgradeWeapon}
          onEquipOutfit={handleEquipOutfit}
          onClose={handleCloseArsenal}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          t={t}
          onUpdate={handleUpdateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </main>
  );
}
