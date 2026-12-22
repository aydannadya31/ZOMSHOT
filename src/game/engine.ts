import {
  computeAccountLevelBonus,
  sanitizeAccountLevel,
} from './accountLevel';
import {
  getScopedStorageItem,
  removeScopedStorageItem,
  setScopedStorageItem,
} from './accountStorage';
import {
  ACHIEVEMENTS_CATALOG,
  createInitialAchievementsProfile,
  evaluateAchievementProgress,
  loadAchievementsProfile,
  sanitizeAchievementsProfile,
  saveAchievementsProfile,
  type AchievementId,
  type AchievementSpec,
  type AchievementsProfileState,
} from './achievements';
import {
  OUTFITS_CATALOG,
  OUTFIT_MAP,
  WEAPONS_CATALOG,
  applyOutfitUpgrade,
  applyWeaponPurchaseOrUpgrade,
  computeOutfitStats,
  computeWeaponCombatStats,
  createInitialOutfitLevels,
  createInitialWeaponLevels,
  createZombieInspectionSession,
  getVehicleModelSpec,
  getWeaponCasingSpec,
  getWeaponHandHoldSpec,
  isOutfitUnlocked,
  isWeaponUnlocked,
  resolveMassZombieInspectSweep,
  resolveZombieInspectSpot,
  type OutfitId,
  type OutfitLevelsMap,
  type WeaponId,
  type WeaponLevelsMap,
  type ZombieInspectionSession,
} from './arsenal';
import { SoundEngine } from './audio';
import {
  getZombieSpawnRatePreset,
  triggerHaptic,
  type GameSettings,
  type HordeFrequency,
  type ZombieSpawnRate,
} from './settings';
import {
  CHUNK_SIZE,
  canPlaceBarricadeAt,
  computeBarricadePlacement,
  findOpenSpotsInChunk,
  generateCityChunk,
  getChunkChronoWatchSpec,
  getChunkExplosiveBarrelSpecs,
  getChunkKey,
  getChunkMaterialSpecs,
  getChunkSurpriseChestSpec,
  getChunkVehicleSpecs,
  hasClearLineOfSight,
  pointCollidesWithObstacles,
  resolveCircleObstacles,
  worldToChunkCoord,
} from './cityGen';
import {
  CityRenderer,
  WORLD_PERSPECTIVE_Y,
  computeBuildingPerspective3D,
} from './cityRenderer';
import {
  DEFAULT_ROUND_DURATION,
  MAX_LIVES,
  MAX_SHOTS_SCALING_ROUND,
  MAX_TOTAL_UPGRADE_LEVEL,
  angleToDirection8,
  applyDamageToPlayer,
  applyDamageToZombie,
  applySurpriseChestReward,
  applyUpgradePurchase,
  applyZombieBiteLifesteal,
  calculateKillScore,
  clearBestScore,
  computeBossProfile,
  computePlayerStats,
  computeWaveDifficulty,
  computeZombieMaxHp,
  createInitialUpgrades,
  getDistrictArchetypeWeights,
  getZombieArchetypeSpec,
  hasAllFourUpgradesMaxed,
  hasSuperOrb,
  isBossRound,
  loadBestScore,
  pickZombieArchetype,
  resolvePlayerDeathLife,
  saveBestScore,
} from './rules';
import { createInitialSpriteBank, loadSpriteBank, type SpriteBank } from './sprites';
import {
  computeHunterUpgradeBonus,
  createInitialHunterUpgrades,
  type HunterUpgradesMap,
} from './hunters';
import {
  CORPSE_FADE_DURATION,
  CORPSE_SOLID_DURATION,
  MAX_CORPSES,
  VEHICLE_MAX_FUEL,
  VEHICLE_RAM_MIN_SPEED,
  canEnterVehicle,
  computeCorpseAlpha,
  computeVehicleRamDamage,
  computeVehicleUpgradeBonus,
  createInitialVehicleUpgrades,
  isCorpseExpired,
  stepVehicleKinematics,
  type VehicleUpgradeLevels,
} from './vehiclesAndCorpses';
import { getStridePixels, getWalkFrameIndex } from './walkCycle';
import {
  applyHordeDifficulty,
  computeHordeDangerIntensity,
  computeHordeDuration,
  computeHordeEstimatedRewardCoins,
  computeHordeInitialBurst,
  createInitialHordeState,
  resolveHordeConfigForFrequency,
  stepHordeEvent,
  toHordeHudState,
  type HordeAlertToast,
  type HordeConfig,
  type HordeEventState,
  type HordeRewardToast,
} from './hordeEvent';
import {
  applyContinuousMissionEvent,
  buildContinuousMission,
  loadContinuousMissionState,
  saveContinuousMissionState,
  syncContinuousMissionContext,
  type ContinuousMissionContext,
  type ContinuousMissionEvent,
  type ContinuousMissionState,
} from './continuousMissions';
import {
  applyMapDifficultyToWave,
  applyUserSpawnRateToWave,
  computeBiomeModifiers,
  computeChunkRoamPackSize,
  computeMapSpawnBatch,
  getGameMapSpec,
  isPointInSwampBogWater,
  isWildernessMap,
  scaleZombieStatsForMap,
  type GameMapId,
} from './maps';
import { sanitizeSavedRunSnapshot, type SavedRunSnapshot } from './savedRun';
import { computeSpatialAudioMix, shouldTriggerAmbientGrowl } from './soundProfiles';
import {
  createHouseInteriorSession,
  resolveHouseSpotLoot,
  resolveSurvivorKissGift,
  type HouseLootOutcome,
} from './safeHouseInterior';
import { pushPrioritizedFloatingText } from './hudNotifications';
import {
  createInitialActiveSkillState,
  getHunterActiveSkill,
  tickActiveSkillState,
  triggerActiveSkillState,
  type ActiveSkillRuntimeState,
} from './activeSkills';
import {
  applyRoguelikePerkSelection,
  computeRoguelikeModifiers,
  ROGUELIKE_PERK_MAP,
  rollRoguelikePerkChoices,
  type RoguelikePerkId,
  type RoguelikePerkSpec,
  type RoguelikePerkStacks,
} from './roguelikePerks';
import { getBiomeBossSpec, isBossInEnragePhase } from './biomeBosses';
import {
  getWeaponAttachmentSpec,
  getWeaponElementSpec,
  loadWeaponModLoadout,
  saveWeaponModLoadout,
  type WeaponModLoadout,
} from './weaponMods';
import {
  computeDroneStats,
  createInitialDroneRuntime,
  loadCompanionConfig,
  saveCompanionConfig,
  stepCombatDroneMovement,
  stepManualDroneMovement,
  TACTICAL_TRAPS,
  type AiAllyRuntime,
  type CombatDroneRuntime,
  type CompanionConfig,
  type DeployedTrapEntity,
  type TacticalTrapKind,
} from './tacticalDefense';
import {
  createInitialExtractionState,
  EXTRACTION_REWARD_COINS,
  EXTRACTION_REWARD_SCORE,
  EXTRACTION_REWARD_TL,
  getExtractionObjectiveTarget,
  stepExtractionState,
  type ExtractionState,
  type GameModeId,
} from './extractionMode';
import {
  DASH_SPEED_MULT,
  MELEE_ARC_RADIUS,
  MELEE_BASE_DAMAGE,
  MELEE_KNOCKBACK,
  createInitialDashState,
  createInitialMeleeState,
  isTargetInMeleeArc,
  tickDashState,
  tickMeleeState,
  triggerDash,
  triggerMelee,
  type DashRuntimeState,
  type MeleeRuntimeState,
} from './combatActions';
import {
  computeHideoutBonuses,
  loadHideoutState,
  type HideoutState,
} from './hideout';
import {
  WEAPON_EVOLUTIONS,
  isWeaponEvolved,
  loadWeaponEvolutionState,
  type WeaponEvolutionState,
} from './weaponEvolution';
import {
  createInitialWorldEventState,
  stepWorldEvents,
  type WorldEventRuntimeState,
} from './worldEvents';
import {
  BOSS_RUSH_REWARD_CORES,
  BOSS_RUSH_REWARD_SCORE,
  BOSS_RUSH_REWARD_TL,
  advanceBossRushOnKill,
  createInitialBossRushState,
  stepBossRushTimer,
  type BossRushState,
} from './bossRush';
import {
  computeBestiaryDamageMultiplier,
  loadBestiaryState,
  type BestiaryEntryId,
  type BestiaryState,
} from './bestiary';
import {
  compressGhostCheckpoints,
  interpolateGhostAtTime,
  type GhostCheckpoint,
  type GhostRunRecord,
} from './clansAndGhosts';
import {
  createInitialWeatherState,
  stepWeatherState,
  type WeatherRuntimeState,
} from './weatherSystem';
import {
  loadMobileControlLayout,
  saveMobileControlLayout,
  scaleHapticPattern,
  type MobileControlLayout,
} from './mobileControls';
import {
  getActiveWeeklyChallenge,
  type WeeklyChallengeSpec,
} from './weeklyChallenge';
import {
  computeCurseEffects,
  loadActiveCurses,
  saveActiveCurses,
  type CurseModifierId,
} from './curseModifiers';
import {
  canActivateDualWield,
  computeDualWieldMultipliers,
  loadDualWieldLoadout,
  saveDualWieldLoadout,
  swapPrimaryAndSecondary,
  toggleDualWieldMode,
  type DualWieldLoadout,
} from './dualWield';
import {
  BASE_DEFENSE_REWARD_CORES,
  BASE_DEFENSE_REWARD_SCORE,
  BASE_DEFENSE_REWARD_TL,
  DEFENSE_TOWER_SPECS,
  createInitialBaseDefenseState,
  damageBaseCore,
  placeDefenseTower,
  repairNearestDefenseAsset,
  stepBaseDefenseWave,
  type BaseDefenseState,
  type DefenseTowerKind,
} from './baseDefense';
import {
  createInitialFieldBountyState,
  recordFieldBountyProgress,
  stepFieldBountyTimer,
  type ActiveFieldBounty,
  type FieldBountyRuntimeState,
} from './fieldBounties';
import {
  VEHICLE_NITRO_RAM_MULT,
  VEHICLE_NITRO_SPEED_MULT,
  VEHICLE_TURRET_MODULES,
  createInitialVehicleNitroState,
  loadVehicleTurretLoadout,
  saveVehicleTurretLoadout,
  tickVehicleNitro,
  triggerVehicleNitro,
  type VehicleNitroState,
  type VehicleTurretLoadout,
} from './vehicleTurrets';
import {
  computeStoryGearBonuses,
  loadStoryState,
  type SafeHouseStoryState,
  type StoryObjectiveKind,
} from './safehouseStory';
import { ReplayRingBuffer, type ReplayFrame } from './replayAndPhoto';
import {
  loadSavedSandboxMap,
  sandboxCellToWorld,
  type SandboxMapConfig,
} from './sandboxEditor';
import {
  TOURNAMENT_DURATION_SEC,
  getActiveTournamentCup,
  resolveLeagueTier,
  type TournamentCupSpec,
} from './tournamentCup';
import {
  COOP_DOWNED_DURATION_SEC,
  COOP_REVIVE_RADIUS,
  computeCoopSynergyMultiplier,
  type CoopPlayerState,
  type CoopSupplyDrop,
} from './coopMultiplayer';
import type {
  AchievementToast,
  AcidPool,
  BiomeInteractiveZone,
  ChestToast,
  ChronoWatchPickup,
  CityChunk,
  CoinPickup,
  DailyMissionToast,
  DrivableVehicle,
  ExplosiveBarrel,
  FloatingText,
  FloatingTextCategory,
  GamePhase,
  HouseInteriorSession,
  HudSnapshot,
  HunterId,
  MaterialPickup,
  MinimapBlip,
  PlayerBarricade,
  PlayerState,
  Projectile,
  RectObstacle,
  RunSummary,
  SurpriseChest,
  SystemStatusToast,
  UpgradeKey,
  UpgradeLevels,
  ZombieArchetype,
  ZombieCorpse,
  ZombieEntity,
  ZombieGender,
} from './types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  drag: number;
  gravity: number;
}

interface ShellCasing {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  weaponId: WeaponId;
}

const PARTICLE_POOL_SIZE = 280;
const MAX_SHELL_CASINGS = 48;
const MAX_ATTACK_TOKENS = 3;
const HUD_SYNC_INTERVAL = 0.08; // ~12Hz React HUD updates, never 60Hz

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPhaseChange: (phase: GamePhase, summary: RunSummary | null) => void;
  onPortraitsReady?: (portraits: Record<HunterId, string | null>) => void;
  onMissionTlEarned?: (amountTl: number, missionState: ContinuousMissionState) => void;
  onExtraLifeConsumed?: () => void;
  onAchievementsUpdated?: (
    profile: AchievementsProfileState,
    newlyUnlocked: AchievementSpec[],
    bonusTl: number
  ) => void;
  onScorePointsEarned?: (delta: number) => void;
  onExtractionTlEarned?: (amountTl: number) => void;
  onBossCoreEarned?: (count: number) => void;
  onBestiaryKill?: (entryId: BestiaryEntryId) => void;
  onSeasonXpEarned?: (xp: number) => void;
  onBossRushVictory?: (tl: number, cores: number) => void;
  onRunGhostRecorded?: (ghost: GhostRunRecord) => void;
  onFieldBountyReward?: (tl: number, coins: number, completedCount: number) => void;
  onBaseDefenseVictory?: (tl: number, cores: number) => void;
  onStoryProgress?: (kind: StoryObjectiveKind, delta: number) => void;
  onOpenPhotoReplay?: (frames: ReplayFrame[]) => void;
  onCoopSyncTick?: (payload: {
    x: number;
    y: number;
    aimAngle: number;
    hp: number;
    maxHp: number;
    downed: boolean;
    kills: number;
    score: number;
  }) => void;
  onCoopReviveRequest?: (targetUid: string) => void;
  onCoopDropSupply?: (x: number, y: number) => void;
  onCoopClaimSupply?: (dropId: string) => void;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private cityRenderer: CityRenderer;
  private sound: SoundEngine;
  private sprites: SpriteBank;

  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastTimestamp = 0;
  private viewWidth = 1280;
  private viewHeight = 720;
  private dpr = 1;
  private vehicleSteerVisual = 0;

  // Game state
  private phase: GamePhase = 'title';
  private round = 1;
  private roundDuration = DEFAULT_ROUND_DURATION;
  private timeRemaining = DEFAULT_ROUND_DURATION;
  private elapsedInRound = 0;
  private worldTime = 0;
  private worldSeed = 7391;
  private score = 0;
  private bestScore = 0;
  private coins = 0;
  private kills = 0;
  private roundKills = 0;
  private combo = 0;
  private comboTimer = 0;
  private lives = MAX_LIVES;
  private maxLivesForRun = MAX_LIVES;
  private marketExtraLives = 0;
  private selectedMapId: GameMapId = 'standard';
  private activeRunMapId: GameMapId = 'standard';
  private hasPausedRun = false;
  // Active wilderness biome system runtime state
  private solarCycleTimer = 0;
  private solarPhase: 'idle' | 'warning' | 'active' = 'idle';
  private inHealingSpring = false;
  private inSwampWater = false;
  private inCrystalResonance = false;
  private biomeArcs: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    life: number;
    maxLife: number;
    color: string;
  }> = [];
  private bossDefeated = false;
  private bossVictoryTimer = 0;
  private startRoundOverride = 1;
  private startCoinsOverride = 0;
  private startUpgradeOverride = 1;
  private startWatchOverride = 0;
  private hunterId: HunterId = 'male';
  private characterSkinId = 'default';
  private vibrationEnabled = true;
  private bloodFilterEnabled = true;
  private lowEffectsMode = false;
  private upgrades: UpgradeLevels = createInitialUpgrades();
  private equippedWeaponId: WeaponId = 'pipe_pistol';
  private weaponLevels: WeaponLevelsMap = createInitialWeaponLevels();
  private marketWeaponLevels: WeaponLevelsMap = createInitialWeaponLevels();
  private equippedOutfitId: OutfitId = 'street_leather';
  private outfitLevels: OutfitLevelsMap = createInitialOutfitLevels();
  private marketOutfitLevels: OutfitLevelsMap = createInitialOutfitLevels();
  private marketHunterUpgrades: HunterUpgradesMap = createInitialHunterUpgrades();
  private marketVehicleUpgrades: VehicleUpgradeLevels = createInitialVehicleUpgrades();
  private cachedNightVignette: CanvasGradient | null = null;
  private cachedDepthHaze: CanvasGradient | null = null;
  private cachedVigW = 0;
  private cachedVigH = 0;
  private cachedFlashlightMainGrad: CanvasGradient | null = null;
  private cachedFlashlightCoreGrad: CanvasGradient | null = null;
  private isMobilePerfMode = false;
  private highestLevelReached = 1;
  private accountLevel = 1;
  private bankedRunScore = 0;
  private timeWatchCharges = 0;
  private zombieInspection: ZombieInspectionSession | null = null;

  // Simulation juice
  private hitstopTimer = 0;
  private trauma = 0;
  private muzzleFlashTimer = 0;
  private muzzleX = 0;
  private muzzleY = 0;
  private defeatDelayTimer = 0;
  private pendingGameOver = false;
  private hudSyncTimer = 0;
  private nextEntityId = 1;
  private nextToastId = 1;
  private activeToast: ChestToast | null = null;
  private toastTimer = 0;
  private systemStatusToast: SystemStatusToast | null = null;
  private systemStatusToastTimer = 0;
  private nextSystemToastId = 1;
  private continuousMission!: ContinuousMissionState;
  private missionTargetOverride?: number;
  private tookDamageThisRound = false;
  private noDamageStreakSeconds = 0;
  private noDamageStreakAccum = 0;
  private missionToast: DailyMissionToast | null = null;
  private missionToastTimer = 0;
  private achievementsProfile: AchievementsProfileState = loadAchievementsProfile();
  private achievementToast: AchievementToast | null = null;
  private achievementToastTimer = 0;
  private achievementsStorageDirty = false;
  private missionStorageDirty = false;
  private storageFlushTimer = 0;
  private hordeFrequency: HordeFrequency = 'medium';
  private zombieSpawnRate: ZombieSpawnRate = 'normal';
  private hordeConfigOverride?: Partial<HordeConfig>;
  private hordeState: HordeEventState = createInitialHordeState();
  private hordeDangerIntensity = 0;
  private hordePeakDangerDuringWave = 0;
  private hordeKillsDuringWave = 0;
  private hordeAlertToast: HordeAlertToast | null = null;
  private hordeAlertToastTimer = 0;
  private hordeToast: HordeRewardToast | null = null;
  private hordeToastTimer = 0;
  private survivalSecAccumulator = 0;
  private pendingSurvivalSeconds = 0;

  // 10-feature expansion systems state
  private gameMode: GameModeId = 'survival';
  private activeWeeklyChallenge: WeeklyChallengeSpec = getActiveWeeklyChallenge();
  private activeSkill: ActiveSkillRuntimeState = createInitialActiveSkillState('male');
  private roguelikePerks: RoguelikePerkStacks = {};
  private pendingPerkChoices: RoguelikePerkSpec[] | null = null;
  private shotsFiredCounter = 0;
  private selectedTrapKind: TacticalTrapKind = 'mine';
  private deployedTraps: DeployedTrapEntity[] = [];
  private weaponModLoadout: WeaponModLoadout = loadWeaponModLoadout();
  private companionConfig: CompanionConfig = loadCompanionConfig();
  private droneRuntime: CombatDroneRuntime = createInitialDroneRuntime(
    CHUNK_SIZE * 0.5,
    CHUNK_SIZE * 0.5
  );
  private aiAllyRuntime: AiAllyRuntime | null = null;
  private extractionState: ExtractionState = createInitialExtractionState(false);
  private weatherState: WeatherRuntimeState = createInitialWeatherState(false);
  private mobileControlLayout: MobileControlLayout = loadMobileControlLayout();
  // Wave-2 expansion runtime state
  private hideoutState: HideoutState = loadHideoutState();
  private weaponEvolutionState: WeaponEvolutionState = loadWeaponEvolutionState();
  private bestiaryState: BestiaryState = loadBestiaryState();
  private dashState: DashRuntimeState = createInitialDashState();
  private meleeState: MeleeRuntimeState = createInitialMeleeState();
  private dashTrailFx: Array<{ x: number; y: number; life: number; maxLife: number }> = [];
  private worldEventState: WorldEventRuntimeState = createInitialWorldEventState();
  private bossRushState: BossRushState = createInitialBossRushState(false);
  private activeGhostRun: GhostRunRecord | null = null;
  private ghostCheckpoints: GhostCheckpoint[] = [];
  private ghostSampleAccum = 0;
  private runElapsedSec = 0;
  private runBossCoresEarned = 0;
  private runSeasonXpEarned = 0;
  private radiationTickAccum = 0;
  // Wave-3 expansion runtime state
  private activeCurses: CurseModifierId[] = loadActiveCurses();
  private dualWieldLoadout: DualWieldLoadout = loadDualWieldLoadout('pipe_pistol');
  private baseDefenseState: BaseDefenseState = createInitialBaseDefenseState(false);
  private fieldBountyState: FieldBountyRuntimeState = createInitialFieldBountyState();
  private vehicleTurretLoadout: VehicleTurretLoadout = loadVehicleTurretLoadout();
  private vehicleNitroState: VehicleNitroState = createInitialVehicleNitroState();
  private storyState: SafeHouseStoryState = loadStoryState();
  private replayBuffer: ReplayRingBuffer = new ReplayRingBuffer();
  private sandboxMapConfig: SandboxMapConfig = loadSavedSandboxMap();
  private activeTournamentCup: TournamentCupSpec = getActiveTournamentCup();
  private tournamentRemainingSec = TOURNAMENT_DURATION_SEC;
  private coopRoomCode: string | null = null;
  private coopSelfUid: string | null = null;
  private coopFixedSeed: number | null = null;
  private coopTeammates: CoopPlayerState[] = [];
  private coopTeammateRenderPos = new Map<string, { x: number; y: number; aimAngle: number }>();
  private coopSupplyDrops: CoopSupplyDrop[] = [];
  private coopDownedRemaining = 0;
  private coopSyncAccum = 0;
  private coopSupplyCooldown = 0;
  private coopClaimedDropIds = new Set<string>();
  private lastDamageSourceWasMelee = false;
  private sandboxCustomBuildings: RectObstacle[] = [];
  private skillWaveFx: Array<{
    x: number;
    y: number;
    radius: number;
    maxRadius: number;
    color: string;
    life: number;
    maxLife: number;
  }> = [];

  // World & entities
  private chunks = new Map<string, CityChunk>();
  private nearbyStaticObsCache = new Map<string, RectObstacle[]>();
  private frameVehicleObstacles: RectObstacle[] = [];
  private frameBarricadeObstacles: RectObstacle[] = [];
  private zombieObsScratch: RectObstacle[] = [];
  private discoveredChunks = new Set<string>();
  private populatedChunks = new Set<string>();
  private chests = new Map<string, SurpriseChest>();
  private chronoWatches = new Map<string, ChronoWatchPickup>();
  private materialPickups = new Map<string, MaterialPickup[]>();
  private explosiveBarrels = new Map<string, ExplosiveBarrel[]>();
  private playerBarricades: PlayerBarricade[] = [];
  private materials = 2;
  private barricadePlacementMode = false;
  private barricadeOrientationOverride: boolean | null = null;
  private nearbySafeHouse: RectObstacle | null = null;
  private isRestingOnRoof = false;
  private roofDroneManualControl = false;
  private restingBuilding: RectObstacle | null = null;
  private roofExitX = CHUNK_SIZE * 0.5;
  private roofExitY = CHUNK_SIZE * 0.5;
  private houseSessions = new Map<string, HouseInteriorSession>();
  private houseVisitCount = 0;
  private activeHouseInterior: HouseInteriorSession | null = null;
  private vehicles: DrivableVehicle[] = [];
  private spawnedVehicleChunks = new Set<string>();
  private activeVehicle: DrivableVehicle | null = null;
  private nearbyVehicle: DrivableVehicle | null = null;
  private corpses: ZombieCorpse[] = [];
  private zombies: ZombieEntity[] = [];
  private projectiles: Projectile[] = [];
  private acidPools: AcidPool[] = [];
  private coinPickups: CoinPickup[] = [];
  private floatingTexts: FloatingText[] = [];
  private particles: Particle[] = [];
  private particleCursor = 0;
  private spawnTimer = 0.8;

  // Camera
  private camX = CHUNK_SIZE * 0.5;
  private camY = CHUNK_SIZE * 0.5;
  private prevCamX = CHUNK_SIZE * 0.5;
  private prevCamY = CHUNK_SIZE * 0.5;

  // Player
  private player: PlayerState;

  // Unified input state
  private keysPressed = new Set<string>();
  private mouseClientX = 0;
  private mouseClientY = 0;
  private hasMouseMoved = false;
  private mouseDown = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchAimX = 0;
  private touchAimY = 0;
  private touchFiring = false;
  private autoFire = true;
  private isTouchDevice = false;
  private lastTouchInputAt = 0;

  // Ambient dust motes, drizzle streaks, spent shell casings & spatial audio scheduler
  private ashMotes: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    alpha: number;
    depth: number;
  }> = [];
  private drizzleStreaks: Array<{ x: number; y: number; len: number; speed: number; alpha: number }> = [];
  private shellCasings: ShellCasing[] = [];
  private ambientGrowlTimer = 1.6;

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: EngineCallbacks,
    options?:
      | number
      | {
          roundDuration?: number;
          startRound?: number;
          startCoins?: number;
          startUpgradeLevel?: number;
          startWatchCharges?: number;
          dailyDate?: string;
          dailyMission?: string;
          dailyTarget?: number;
          missionIndex?: number;
          hordeDelay?: number;
          hordeDuration?: number;
        }
  ) {
    this.canvas = canvas;
    // Do NOT pass desynchronized: true on Android WebView — it causes front-buffer surface stalls & 1-3s freezes
    const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.callbacks = callbacks;
    this.cityRenderer = new CityRenderer();
    this.sound = new SoundEngine();
    this.sprites = createInitialSpriteBank();
    this.bestScore = loadBestScore();
    try {
      const savedLv = Number(getScopedStorageItem('zomshot_highest_level_v1') || '1');
      if (Number.isFinite(savedLv) && savedLv >= 1) {
        this.highestLevelReached = Math.floor(savedLv);
      }
    } catch {
      // ignore storage unavailability
    }

    const roundDurationOverride = typeof options === 'number' ? options : options?.roundDuration;
    if (roundDurationOverride && roundDurationOverride >= 5 && roundDurationOverride <= 600) {
      this.roundDuration = roundDurationOverride;
      this.timeRemaining = roundDurationOverride;
    }
    let forcedMissionIndex: number | undefined;
    if (typeof options === 'object' && options) {
      if (options.startRound && options.startRound >= 1 && options.startRound <= 50) {
        this.startRoundOverride = Math.floor(options.startRound);
      }
      if (options.startCoins && options.startCoins >= 0 && options.startCoins <= 999999) {
        this.startCoinsOverride = Math.floor(options.startCoins);
      }
      if (
        options.startUpgradeLevel &&
        options.startUpgradeLevel >= 1 &&
        options.startUpgradeLevel <= MAX_TOTAL_UPGRADE_LEVEL
      ) {
        this.startUpgradeOverride = Math.floor(options.startUpgradeLevel);
      }
      if (options.startWatchCharges && options.startWatchCharges >= 0 && options.startWatchCharges <= 9) {
        this.startWatchOverride = Math.floor(options.startWatchCharges);
      }
      if (options.dailyTarget && options.dailyTarget >= 1 && options.dailyTarget <= 500) {
        this.missionTargetOverride = Math.floor(options.dailyTarget);
      }
      if (
        options.missionIndex !== undefined &&
        Number.isFinite(options.missionIndex) &&
        options.missionIndex >= 0 &&
        options.missionIndex <= 100_000
      ) {
        forcedMissionIndex = Math.floor(options.missionIndex);
      }
      if (
        (options.hordeDelay !== undefined && Number.isFinite(options.hordeDelay) && options.hordeDelay >= 0.5) ||
        (options.hordeDuration !== undefined && Number.isFinite(options.hordeDuration) && options.hordeDuration >= 1.5)
      ) {
        this.hordeConfigOverride = {
          ...(options.hordeDelay !== undefined && options.hordeDelay >= 0.5
            ? {
                firstIntervalSec: options.hordeDelay,
                repeatIntervalSec: Math.max(4, options.hordeDelay * 2),
                warningDurationSec: options.hordeDelay <= 3 ? 1.1 : 3,
              }
            : {}),
          ...(options.hordeDuration !== undefined && options.hordeDuration >= 1.5
            ? { baseDurationSec: options.hordeDuration }
            : {}),
        };
      }
    }

    this.continuousMission =
      forcedMissionIndex !== undefined
        ? buildContinuousMission(
            forcedMissionIndex,
            forcedMissionIndex,
            0,
            0,
            this.missionTargetOverride,
            this.getMissionContext()
          )
        : loadContinuousMissionState(this.missionTargetOverride, this.getMissionContext());

    this.isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900);
    this.isMobilePerfMode =
      this.isTouchDevice ||
      (typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile|wv\b/i.test(navigator.userAgent));
    this.cityRenderer.setMobilePerfMode(this.isMobilePerfMode);

    // Pre-allocate zero-GC particle ring buffer
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        color: '#ffffff',
        alpha: 1,
        life: 0,
        maxLife: 0.3,
        drag: 0.92,
        gravity: 0,
      });
    }

    const ashCount = this.isMobilePerfMode ? 18 : 36;
    for (let i = 0; i < ashCount; i++) {
      this.ashMotes.push({
        x: Math.random() * 1440,
        y: Math.random() * 900,
        vx: -14 - Math.random() * 16,
        vy: 6 + Math.random() * 12,
        size: 1.5 + Math.random() * 1.8,
        alpha: 0.14 + Math.random() * 0.22,
        depth: 0.55 + Math.random() * 0.9,
      });
    }

    const drizzleCount = this.isMobilePerfMode ? 24 : 44;
    for (let i = 0; i < drizzleCount; i++) {
      this.drizzleStreaks.push({
        x: Math.random() * 1440,
        y: Math.random() * 900,
        len: 10 + Math.random() * 14,
        speed: 360 + Math.random() * 180,
        alpha: 0.045 + Math.random() * 0.065,
      });
    }

    this.player = this.createFreshPlayer();
    this.ensureSurroundingChunks(this.player.x, this.player.y, 2);
    this.seedTitleAmbientZombies();

    this.bindEvents();
    this.handleResize();
    this.pushHudSnapshot();

    loadSpriteBank().then((bank) => {
      this.sprites = bank;
      this.callbacks.onPortraitsReady?.(bank.hunterPortraits);
      this.render();
    });

    this.pushHudSnapshot();
  }

  private createFreshPlayer(): PlayerState {
    const stats = this.getEffectivePlayerStats(false, false);
    return {
      x: CHUNK_SIZE * 0.5,
      y: CHUNK_SIZE * 0.5,
      vx: 0,
      vy: 0,
      radius: 17,
      aimAngle: Math.PI * 0.5,
      facing: 'S',
      hp: stats.maxHp,
      displayHp: stats.maxHp,
      maxHp: stats.maxHp,
      shield: stats.maxShield,
      maxShield: stats.maxShield,
      shieldRegenDelay: 0,
      fireCooldown: 0,
      recoil: 0,
      walkDist: 0,
      invulnTimer: 0.8,
      hurtFlash: 0,
      speedBoostTimer: 0,
      weaponBoostTimer: 0,
      protectionTimer: 0,
    };
  }

  private seedTitleAmbientZombies(): void {
    this.zombies = [];
    const offsets = [
      [250, -120, 'walker', 'male'],
      [-260, 140, 'runner', 'female'],
      [180, 240, 'brute', 'male'],
      [-230, -180, 'spitter', 'female'],
    ] as const;
    for (const [dx, dy, arch, variant] of offsets) {
      this.spawnZombieAt(this.player.x + dx, this.player.y + dy, arch, 1, 1, variant);
    }
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      if (
        !document.hidden &&
        ((this.phase === 'title' && !this.hasPausedRun) ||
          (this.phase === 'playing' && !this.activeHouseInterior))
      ) {
        this.update(dt);
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    this.flushDeferredPersistence(true);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.cityRenderer.clearCache();
    this.sound.setAmbienceActive(false);
    this.sound.dispose();
    this.unbindEvents();
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public applySettings(settings: GameSettings): void {
    const prevFreq = this.hordeFrequency;
    this.vibrationEnabled = settings.vibrationEnabled;
    this.bloodFilterEnabled = settings.bloodFilterEnabled;
    this.lowEffectsMode = settings.lowEffectsMode;
    this.cityRenderer.setLowEffectsMode(this.lowEffectsMode);
    this.hordeFrequency = settings.hordeFrequency;
    this.zombieSpawnRate = settings.zombieSpawnRate;
    this.sound.setMusicEnabled(settings.musicEnabled);
    this.sound.setSfxEnabled(settings.sfxEnabled);

    if (
      prevFreq !== settings.hordeFrequency &&
      this.hordeState.phase === 'cooldown' &&
      this.hordeConfigOverride?.firstIntervalSec === undefined
    ) {
      const nextCfg = this.getEffectiveHordeConfig();
      const nextTotal =
        this.hordeState.waveNumber <= 1 ? nextCfg.firstIntervalSec : nextCfg.repeatIntervalSec;
      if (this.phase === 'title' && !this.hasPausedRun) {
        this.hordeState = {
          ...this.hordeState,
          timer: nextTotal,
          totalPhaseDuration: nextTotal,
        };
      } else {
        const prevTotal = Math.max(0.1, this.hordeState.totalPhaseDuration);
        const remainingRatio = Math.max(0, Math.min(1, this.hordeState.timer / prevTotal));
        this.hordeState = {
          ...this.hordeState,
          timer: Math.max(1.5, Number((nextTotal * remainingRatio).toFixed(2))),
          totalPhaseDuration: nextTotal,
        };
      }
    }

    this.pushHudSnapshot();
  }

  public syncBestScoreFromCloud(cloudBestScore: number): void {
    if (!Number.isFinite(cloudBestScore) || cloudBestScore <= this.bestScore) return;
    this.bestScore = saveBestScore(cloudBestScore);
    this.pushHudSnapshot();
  }

  public setSelectedMap(mapId: GameMapId): void {
    this.selectedMapId = mapId;
    if (this.phase === 'title' && !this.hasPausedRun) {
      this.activeRunMapId = mapId;
      this.cityRenderer.setMapId(mapId);
      this.chunks.clear();
      this.nearbyStaticObsCache.clear();
      this.ensureSurroundingChunks(this.player.x, this.player.y, 2);
      this.continuousMission = syncContinuousMissionContext(
        this.continuousMission,
        this.getMissionContext(),
        this.missionTargetOverride
      );
      this.render();
    }
    this.pushHudSnapshot();
  }

  private getMissionContext(): ContinuousMissionContext {
    return {
      playerLevel: Math.max(this.round, this.highestLevelReached),
      mapId: this.phase === 'title' && !this.hasPausedRun ? this.selectedMapId : this.activeRunMapId,
    };
  }

  public setMarketExtraLives(extraLives: number): void {
    const safe = Math.max(0, Math.min(10, Math.floor(Number.isFinite(extraLives) ? extraLives : 0)));
    const prev = this.marketExtraLives;
    this.marketExtraLives = safe;

    // If player purchased extra lives while a run is suspended or paused, apply delta immediately!
    if ((this.hasPausedRun || this.phase === 'paused' || this.phase === 'shop') && safe > prev) {
      const delta = safe - prev;
      this.lives = Math.min(15, this.lives + delta);
      this.maxLivesForRun = Math.max(this.maxLivesForRun, MAX_LIVES + safe, this.lives);
    } else if (this.phase === 'title' && !this.hasPausedRun) {
      this.maxLivesForRun = MAX_LIVES + safe;
      this.lives = this.maxLivesForRun;
    }
    this.pushHudSnapshot();
  }

  public syncContinuousMissionFromCloud(cloudMission: ContinuousMissionState): void {
    const local = this.continuousMission;
    const useCloud =
      cloudMission.totalCompleted > local.totalCompleted ||
      (cloudMission.missionIndex === local.missionIndex && cloudMission.progress > local.progress);
    if (useCloud) {
      this.continuousMission = buildContinuousMission(
        cloudMission.missionIndex,
        cloudMission.totalCompleted,
        Math.max(cloudMission.totalTlEarned, local.totalTlEarned),
        cloudMission.progress,
        this.missionTargetOverride,
        this.getMissionContext()
      );
      saveContinuousMissionState(this.continuousMission);
      this.pushHudSnapshot();
    }
  }

  public getContinuousMissionState(): ContinuousMissionState {
    return { ...this.continuousMission };
  }

  public syncAchievementsProfile(profile: AchievementsProfileState): void {
    this.achievementsProfile = sanitizeAchievementsProfile(profile);
    this.pushHudSnapshot();
  }

  public getAchievementsProfile(): AchievementsProfileState {
    return {
      stats: { ...this.achievementsProfile.stats },
      unlockedIds: [...this.achievementsProfile.unlockedIds],
      equippedTitleId: this.achievementsProfile.equippedTitleId,
    };
  }

  public setEquippedTitle(titleId: AchievementId | null): void {
    if (titleId !== null && !this.achievementsProfile.unlockedIds.includes(titleId)) {
      return;
    }
    this.achievementsProfile = {
      ...this.achievementsProfile,
      equippedTitleId: titleId,
    };
    saveAchievementsProfile(this.achievementsProfile);
    this.pushHudSnapshot();
  }

  public setAccountLevel(level: number): void {
    const safeLevel = sanitizeAccountLevel(level);
    this.accountLevel = safeLevel;
    this.persistHighestLevel(safeLevel);
    if (this.phase === 'title') {
      const stats = this.getEffectivePlayerStats(false, false);
      this.player.maxHp = stats.maxHp;
      this.player.hp = stats.maxHp;
      this.player.displayHp = stats.maxHp;
      this.player.maxShield = stats.maxShield;
      this.player.shield = stats.maxShield;
      this.render();
    }
    this.pushHudSnapshot();
  }

  public setMarketArsenalLevels(
    weaponLevels: WeaponLevelsMap,
    outfitLevels: OutfitLevelsMap
  ): void {
    const prevMaxHp = Math.max(1, this.player.maxHp);
    const prevMaxShield = Math.max(1, this.player.maxShield);

    this.marketWeaponLevels = { ...weaponLevels };
    this.marketOutfitLevels = { ...outfitLevels };

    for (const w of WEAPONS_CATALOG) {
      this.weaponLevels[w.id] = Math.max(
        this.weaponLevels[w.id] ?? 0,
        this.marketWeaponLevels[w.id] ?? 0
      );
    }
    for (const o of OUTFITS_CATALOG) {
      this.outfitLevels[o.id] = Math.max(
        this.outfitLevels[o.id] ?? 1,
        this.marketOutfitLevels[o.id] ?? 1
      );
    }

    const stats = this.getEffectivePlayerStats(
      this.player.weaponBoostTimer > 0,
      this.player.speedBoostTimer > 0
    );
    if (this.phase === 'title') {
      this.player.maxHp = stats.maxHp;
      this.player.hp = stats.maxHp;
      this.player.displayHp = stats.maxHp;
      this.player.maxShield = stats.maxShield;
      this.player.shield = stats.maxShield;
      this.render();
    } else {
      const hpGain = Math.max(0, stats.maxHp - prevMaxHp);
      const shieldGain = Math.max(0, stats.maxShield - prevMaxShield);
      this.player.maxHp = stats.maxHp;
      this.player.hp = Math.min(stats.maxHp, this.player.hp + hpGain);
      this.player.displayHp = Math.max(this.player.displayHp, this.player.hp);
      this.player.maxShield = stats.maxShield;
      this.player.shield = Math.min(stats.maxShield, this.player.shield + shieldGain);
    }
    this.pushHudSnapshot();
  }

  public setMarketEntityUpgrades(
    hunterUpgrades: HunterUpgradesMap,
    vehicleUpgrades: VehicleUpgradeLevels
  ): void {
    const prevMaxHp = Math.max(1, this.player.maxHp);
    const prevMaxShield = Math.max(1, this.player.maxShield);

    this.marketHunterUpgrades = {
      male: { ...hunterUpgrades.male },
      female: { ...hunterUpgrades.female },
      female2: { ...hunterUpgrades.female2 },
      male3: { ...hunterUpgrades.male3 },
      male2: { ...hunterUpgrades.male2 },
      female3: { ...hunterUpgrades.female3 },
    };
    this.marketVehicleUpgrades = { ...vehicleUpgrades };

    // Immediately scale non-depleted spawned vehicles' fuel tanks when fuel upgrade improves
    const vehBonus = computeVehicleUpgradeBonus(this.marketVehicleUpgrades);
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.depleted) continue;
      const model = getVehicleModelSpec(v.variant);
      const nextMaxFuel = Math.round(model.maxFuel * vehBonus.maxFuelMult);
      if (nextMaxFuel > v.maxFuel) {
        const gain = nextMaxFuel - v.maxFuel;
        v.maxFuel = nextMaxFuel;
        v.fuel = Math.min(nextMaxFuel, v.fuel + gain);
      } else if (nextMaxFuel !== v.maxFuel) {
        const ratio = v.maxFuel > 0 ? v.fuel / v.maxFuel : 1;
        v.maxFuel = nextMaxFuel;
        v.fuel = Math.min(nextMaxFuel, Math.max(0, nextMaxFuel * ratio));
      }
    }

    const stats = this.getEffectivePlayerStats(
      this.player.weaponBoostTimer > 0,
      this.player.speedBoostTimer > 0
    );
    if (this.phase === 'title') {
      this.player.maxHp = stats.maxHp;
      this.player.hp = stats.maxHp;
      this.player.displayHp = stats.maxHp;
      this.player.maxShield = stats.maxShield;
      this.player.shield = stats.maxShield;
      this.render();
    } else {
      const hpGain = Math.max(0, stats.maxHp - prevMaxHp);
      const shieldGain = Math.max(0, stats.maxShield - prevMaxShield);
      this.player.maxHp = stats.maxHp;
      this.player.hp = Math.min(stats.maxHp, this.player.hp + hpGain);
      this.player.displayHp = Math.max(this.player.displayHp, this.player.hp);
      this.player.maxShield = stats.maxShield;
      this.player.shield = Math.min(stats.maxShield, this.player.shield + shieldGain);
    }
    this.pushHudSnapshot();
  }

  private flushEarnedScorePoints(): void {
    const current = Math.max(0, Math.round(this.score));
    const delta = current - this.bankedRunScore;
    if (delta <= 0) return;
    this.bankedRunScore = current;
    this.callbacks.onScorePointsEarned?.(delta);
  }

  private getEffectivePlayerStats(weaponBoostActive: boolean, speedBoostActive: boolean) {
    const base = computePlayerStats(
      this.upgrades,
      weaponBoostActive,
      speedBoostActive,
      this.hunterId
    );
    const wLv = this.weaponLevels[this.equippedWeaponId] || 1;
    const wStats = computeWeaponCombatStats(
      this.equippedWeaponId,
      wLv,
      this.upgrades.weapon,
      weaponBoostActive,
      this.hunterId
    );
    const outfitStats = computeOutfitStats(
      this.equippedOutfitId,
      this.outfitLevels[this.equippedOutfitId] ?? 1
    );
    const hunterBonus = computeHunterUpgradeBonus(this.marketHunterUpgrades[this.hunterId]);
    const accountBonus = computeAccountLevelBonus(this.accountLevel);
    const biomeMods = computeBiomeModifiers({
      mapId: this.activeRunMapId,
      inHealingSpring: this.inHealingSpring,
      inSwampWater: this.inSwampWater,
      solarSurgeActive: this.solarPhase === 'active',
      inCrystalResonance: this.inCrystalResonance,
    });
    const rogueMods = computeRoguelikeModifiers(this.roguelikePerks);
    const hideoutBonuses = computeHideoutBonuses(this.hideoutState);
    const evolved = isWeaponEvolved(this.weaponEvolutionState, this.equippedWeaponId);
    const evoSpec = evolved ? WEAPON_EVOLUTIONS[this.equippedWeaponId] : null;
    const attachmentSpec = getWeaponAttachmentSpec(this.weaponModLoadout.equippedAttachment);
    const elementSpec = getWeaponElementSpec(this.weaponModLoadout.equippedElement);
    const railBarrageActive =
      this.activeSkill.skillId === 'rail_barrage' && this.activeSkill.activeRemaining > 0;
    const juggernautActive =
      this.activeSkill.skillId === 'juggernaut_charge' && this.activeSkill.activeRemaining > 0;
    const bladeStormActive =
      this.activeSkill.skillId === 'blade_storm' && this.activeSkill.activeRemaining > 0;
    const skillSpeedMult = juggernautActive ? 1.45 : railBarrageActive ? 1.3 : bladeStormActive ? 1.28 : 1;
    const skillDamageMult = railBarrageActive ? 1.55 : 1;
    const skillShieldRegenMult = bladeStormActive ? 2.4 : 1;
    const curseFx = computeCurseEffects(this.activeCurses);
    const dualActive = this.dualWieldLoadout.dualWieldActive && !curseFx.singleWeaponLocked;
    const dualMods = computeDualWieldMultipliers(dualActive);
    const storyBonuses = computeStoryGearBonuses(this.storyState);
    const coopSynergy = this.coopRoomCode
      ? computeCoopSynergyMultiplier(this.player.x, this.player.y, this.coopTeammates)
      : { nearbyCount: 0, damageMult: 1 };

    const speedMult =
      (1 + outfitStats.bonusSpeedPct / 100) *
      (1 + accountBonus.bonusSpeedPct / 100) *
      (1 + storyBonuses.speedMultBonus) *
      biomeMods.playerSpeedMult *
      rogueMods.moveSpeedMult *
      skillSpeedMult;
    const damageWithAccountBonus = Math.max(
      4,
      Math.round(
        (wStats.damage + hunterBonus.damageBonus) *
          (1 + accountBonus.bonusDamagePct / 100) *
          hideoutBonuses.damageMult *
          (evoSpec ? evoSpec.damageMult : 1) *
          rogueMods.damageMult *
          attachmentSpec.damageMult *
          elementSpec.damageMult *
          skillDamageMult *
          curseFx.playerDamageMult *
          dualMods.damageMultPerHand *
          coopSynergy.damageMult
      )
    );
    const rawMaxHp =
      base.maxHp +
      hunterBonus.hpBonus +
      outfitStats.bonusHp +
      accountBonus.bonusMaxHp +
      hideoutBonuses.bonusMaxHp;
    const rawMaxShield =
      base.maxShield + hunterBonus.shieldBonus + outfitStats.bonusShield + accountBonus.bonusMaxShield;
    return {
      ...base,
      maxHp: Math.max(30, Math.round(rawMaxHp * curseFx.playerMaxHpMult)),
      maxShield: curseFx.noShield ? 0 : rawMaxShield,
      shieldRegenRate: curseFx.noShield
        ? 0
        : base.shieldRegenRate * biomeMods.shieldRegenMult * skillShieldRegenMult,
      moveSpeed: Math.round((base.moveSpeed + hunterBonus.speedBonus) * speedMult),
      passiveDamageReduction: Math.min(
        0.78,
        base.passiveDamageReduction + outfitStats.bonusArmor + accountBonus.bonusArmor
      ),
      damage: damageWithAccountBonus,
      fireInterval: Math.max(
        0.055,
        wStats.fireInterval *
          biomeMods.fireIntervalMult *
          rogueMods.fireIntervalMult *
          attachmentSpec.fireIntervalMult *
          (evoSpec ? evoSpec.fireIntervalMult : 1) *
          (railBarrageActive ? 0.8 : 1) *
          dualMods.fireIntervalMult
      ),
      pellets: wStats.pellets + rogueMods.extraPellets + (evoSpec ? evoSpec.extraPellets : 0),
      spreadRad: wStats.spreadRad + dualMods.spreadAddRad,
      bulletSpeed: Math.round(wStats.bulletSpeed * biomeMods.bulletSpeedMult),
      pierce:
        wStats.pierce +
        biomeMods.extraPierce +
        rogueMods.extraPierce +
        attachmentSpec.extraPierce +
        (evoSpec ? evoSpec.extraPierce : 0) +
        (railBarrageActive ? 3 : 0),
      weaponName: evoSpec ? evoSpec.evolvedNameTr : wStats.weaponName,
      splashRadius: wStats.splashRadius + (evoSpec ? evoSpec.splashBonus : 0),
      bulletColor:
        this.weaponModLoadout.equippedElement !== 'standard'
          ? elementSpec.bulletTint
          : evoSpec
            ? evoSpec.projectileColor
            : railBarrageActive
              ? '#66D9C3'
              : wStats.bulletColor,
    };
  }

  private fireHaptic(pattern: number | number[]): void {
    if (!this.vibrationEnabled) return;
    const scaled = scaleHapticPattern(pattern, this.mobileControlLayout.hapticIntensity);
    if (scaled !== null) {
      triggerHaptic(scaled, true);
    }
  }

  public setHideoutState(state: HideoutState): void {
    this.hideoutState = state;
    this.pushHudSnapshot();
  }

  public setWeaponEvolutionState(state: WeaponEvolutionState): void {
    this.weaponEvolutionState = state;
    this.pushHudSnapshot();
  }

  public setBestiaryState(state: BestiaryState): void {
    this.bestiaryState = state;
  }

  public setActiveGhostRun(ghost: GhostRunRecord | null): void {
    this.activeGhostRun = ghost;
    this.pushHudSnapshot();
  }

  public triggerDashAction(): boolean {
    if (this.phase !== 'playing' || this.activeHouseInterior || this.activeVehicle || this.pendingGameOver) {
      return false;
    }
    let dx = this.touchMoveX;
    let dy = this.touchMoveY;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) dy -= 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) dy += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) dx -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) dx += 1;
    if (Math.hypot(dx, dy) < 0.05) {
      dx = Math.cos(this.player.aimAngle);
      dy = Math.sin(this.player.aimAngle);
    }
    const hideoutBonuses = computeHideoutBonuses(this.hideoutState);
    const res = triggerDash(this.dashState, dx, dy, hideoutBonuses.cooldownMult);
    if (!res.triggered) return false;
    this.dashState = res.next;
    this.sound.playDash();
    this.fireHaptic(24);
    this.burstParticles(
      this.player.x,
      this.player.y,
      10,
      ['#66D9C3', '#F4EFE6', '#FFC461'],
      45,
      150,
      2,
      4.5,
      0.16,
      0.32
    );
    this.pushHudSnapshot();
    return true;
  }

  public triggerMeleeAction(): boolean {
    if (this.phase !== 'playing' || this.activeHouseInterior || this.activeVehicle || this.pendingGameOver) {
      return false;
    }
    const hideoutBonuses = computeHideoutBonuses(this.hideoutState);
    const res = triggerMelee(this.meleeState, this.player.aimAngle, hideoutBonuses.cooldownMult);
    if (!res.triggered) return false;
    this.meleeState = res.next;
    this.sound.playMeleeSlash();
    this.fireHaptic([20, 15, 32]);
    const stats = this.getEffectivePlayerStats(
      this.player.weaponBoostTimer > 0,
      this.player.speedBoostTimer > 0
    );
    const meleeDmg = Math.round((MELEE_BASE_DAMAGE + stats.damage * 1.15) * hideoutBonuses.damageMult);
    let hits = 0;
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.aiState === 'ko') continue;
      if (isTargetInMeleeArc(this.player.x, this.player.y, this.meleeState.swingAngle, z.x, z.y, z.radius)) {
        const dx = z.x - this.player.x;
        const dy = z.y - this.player.y;
        const d = Math.hypot(dx, dy) || 1;
        this.lastDamageSourceWasMelee = true;
        this.hitZombie(z, meleeDmg, (dx / d) * MELEE_KNOCKBACK, (dy / d) * MELEE_KNOCKBACK, false, 0.25);
        this.lastDamageSourceWasMelee = false;
        hits += 1;
      }
    }
    if (hits > 0) {
      this.trauma = Math.min(0.65, this.trauma + 0.16);
      this.addFloatingText(this.player.x, this.player.y - 44, `DARBE x${hits}!`, '#FFC461', 1.08);
    }
    this.pushHudSnapshot();
    return true;
  }

  // ---- Wave-3 Expansion Public Controls ----
  public setActiveCurses(ids: CurseModifierId[]): void {
    this.activeCurses = [...ids];
    saveActiveCurses(this.activeCurses);
    this.pushHudSnapshot();
  }

  public setDualWieldLoadout(loadout: DualWieldLoadout): void {
    this.dualWieldLoadout = { ...loadout };
    if (isWeaponUnlocked(this.weaponLevels, loadout.primaryWeaponId)) {
      this.equippedWeaponId = loadout.primaryWeaponId;
    }
    saveDualWieldLoadout(this.dualWieldLoadout);
    this.pushHudSnapshot();
  }

  public swapQuickWeapon(): boolean {
    const curseFx = computeCurseEffects(this.activeCurses);
    if (curseFx.singleWeaponLocked) {
      this.addFloatingText(this.player.x, this.player.y - 42, 'TEK SİLAH YEMİNİ AKTİF!', '#FF7465', 1.04);
      return false;
    }
    const res = swapPrimaryAndSecondary(this.dualWieldLoadout, false);
    if (!res.swapped || !isWeaponUnlocked(this.weaponLevels, res.next.primaryWeaponId)) {
      return false;
    }
    this.dualWieldLoadout = res.next;
    this.equippedWeaponId = res.next.primaryWeaponId;
    saveDualWieldLoadout(this.dualWieldLoadout);
    const spec = WEAPONS_CATALOG.find((w) => w.id === this.equippedWeaponId);
    if (spec && this.phase === 'playing') {
      this.addFloatingText(this.player.x, this.player.y - 42, `HIZLI GEÇİŞ: ${spec.nameTr.toUpperCase()}`, '#FFC461', 1.05);
    }
    this.pushHudSnapshot();
    return true;
  }

  public toggleDualWield(): boolean {
    const curseFx = computeCurseEffects(this.activeCurses);
    const res = toggleDualWieldMode(this.dualWieldLoadout, curseFx.singleWeaponLocked);
    if (res.next.dualWieldActive === this.dualWieldLoadout.dualWieldActive) {
      if (this.phase === 'playing') {
        this.addFloatingText(
          this.player.x,
          this.player.y - 42,
          curseFx.singleWeaponLocked ? 'TEK SİLAH YEMİNİ!' : 'UYUMLU 2. SİLAH SEÇ!',
          '#FF7465',
          1.0
        );
      }
      return false;
    }
    this.dualWieldLoadout = res.next;
    saveDualWieldLoadout(this.dualWieldLoadout);
    if (this.phase === 'playing') {
      this.addFloatingText(
        this.player.x,
        this.player.y - 44,
        res.active ? 'İKİLİ KULLANIM AÇIK!' : 'TEK EL MODU',
        res.active ? '#66D9C3' : '#F4EFE6',
        1.1
      );
    }
    this.pushHudSnapshot();
    return true;
  }

  public setSandboxMapConfig(cfg: SandboxMapConfig): void {
    this.sandboxMapConfig = {
      ...cfg,
      tiles: [...cfg.tiles],
      waves: cfg.waves.map((w) => ({ ...w })),
    };
    this.pushHudSnapshot();
  }

  public setVehicleTurretLoadout(loadout: VehicleTurretLoadout): void {
    this.vehicleTurretLoadout = {
      equippedModule: loadout.equippedModule,
      unlockedModules: [...loadout.unlockedModules],
    };
    saveVehicleTurretLoadout(this.vehicleTurretLoadout);
    this.pushHudSnapshot();
  }

  public triggerVehicleNitroAction(): boolean {
    if (this.phase !== 'playing' || !this.activeVehicle || this.pendingGameOver) return false;
    const res = triggerVehicleNitro(this.vehicleNitroState);
    if (!res.triggered) return false;
    this.vehicleNitroState = res.next;
    this.sound.playDash();
    this.fireHaptic([24, 20, 36]);
    this.trauma = Math.min(0.65, this.trauma + 0.16);
    this.addFloatingText(this.player.x, this.player.y - 48, 'NİTRO KALKAN AKTİF!', '#7BE8FF', 1.2);
    this.pushHudSnapshot();
    return true;
  }

  public setStoryState(state: SafeHouseStoryState): void {
    this.storyState = {
      counters: { ...state.counters },
      claimedChapters: [...state.claimedChapters],
      equippedGearIds: [...state.equippedGearIds],
    };
    this.pushHudSnapshot();
  }

  public selectDefenseTower(kind: DefenseTowerKind): void {
    this.baseDefenseState = { ...this.baseDefenseState, selectedTowerKind: kind };
    this.pushHudSnapshot();
  }

  public placeDefenseTowerAtPlayer(kind?: DefenseTowerKind): boolean {
    if (this.phase !== 'playing' || !this.baseDefenseState.active) return false;
    const towerKind = kind ?? this.baseDefenseState.selectedTowerKind;
    const tx = this.player.x + Math.cos(this.player.aimAngle) * 58;
    const ty = this.player.y + Math.sin(this.player.aimAngle) * 58;
    const res = placeDefenseTower(
      this.baseDefenseState,
      towerKind,
      tx,
      ty,
      this.materials,
      this.coins
    );
    if (!res.ok) {
      const msg =
        res.reason === 'cost'
          ? 'YETERSİZ MALZEME / COIN!'
          : res.reason === 'limit'
            ? 'MAKS. KULE LİMİTİ!'
            : 'BURAYA KURULAMAZ!';
      this.addFloatingText(this.player.x, this.player.y - 42, msg, '#FF7465', 1.0);
      return false;
    }
    this.materials = Math.max(0, this.materials - res.materialsCost);
    this.coins = Math.max(0, this.coins - res.coinsCost);
    this.baseDefenseState = res.next;
    this.sound.playUpgradeBuy();
    this.fireHaptic(22);
    this.addFloatingText(tx, ty - 28, `${DEFENSE_TOWER_SPECS[towerKind].nameTr.toUpperCase()} KURULDU!`, '#66D9C3', 1.12);
    this.pushHudSnapshot();
    return true;
  }

  public repairDefenseAsset(): boolean {
    if (this.phase !== 'playing' || !this.baseDefenseState.active) return false;
    const res = repairNearestDefenseAsset(
      this.baseDefenseState,
      this.player.x,
      this.player.y,
      this.materials
    );
    if (!res.repaired) {
      this.addFloatingText(
        this.player.x,
        this.player.y - 40,
        this.materials < 1 ? '1 MALZEME GEREKLİ!' : 'YAKINDA HASARLI YAPI YOK',
        '#FFC461',
        0.96
      );
      return false;
    }
    this.materials = Math.max(0, this.materials - res.materialsSpent);
    this.baseDefenseState = res.next;
    this.sound.playChestOpen();
    this.addFloatingText(this.player.x, this.player.y - 44, res.targetLabel ?? 'ONARILDI!', '#66D9C3', 1.12);
    this.pushHudSnapshot();
    return true;
  }

  public setCoopSession(
    roomCode: string | null,
    selfUid: string | null,
    teammates: CoopPlayerState[],
    drops: CoopSupplyDrop[],
    worldSeed: number | null = null
  ): void {
    this.coopRoomCode = roomCode;
    this.coopSelfUid = selfUid;
    if (worldSeed !== null) {
      this.coopFixedSeed = worldSeed;
    } else if (!roomCode) {
      this.coopFixedSeed = null;
    }
    // Check if our own remote doc was revived by a teammate!
    if (selfUid && this.coopDownedRemaining > 0) {
      const selfRemote = teammates.find((p) => p.uid === selfUid);
      if (selfRemote && !selfRemote.downed && selfRemote.reviveRequestedBy && selfRemote.reviveRequestedBy !== selfUid) {
        this.coopDownedRemaining = 0;
        this.player.hp = Math.round(this.player.maxHp * 0.6);
        this.player.displayHp = this.player.hp;
        this.player.invulnTimer = 2.5;
        this.addFloatingText(this.player.x, this.player.y - 48, 'TAKIM ARKADAŞI SENİ KALDIRDI!', '#66D9C3', 1.25);
        this.sound.playChestOpen();
      }
    }
    this.coopTeammates = teammates.filter((p) => !selfUid || p.uid !== selfUid);
    this.coopSupplyDrops = drops.filter((d) => !this.coopClaimedDropIds.has(d.id));
    this.pushHudSnapshot();
  }

  public triggerCoopRevive(): boolean {
    if (!this.coopRoomCode || this.phase !== 'playing' || this.coopDownedRemaining > 0) return false;
    const downedMate = this.coopTeammates.find(
      (m) => m.downed && Math.hypot(m.x - this.player.x, m.y - this.player.y) <= COOP_REVIVE_RADIUS
    );
    if (!downedMate) return false;
    this.callbacks.onCoopReviveRequest?.(downedMate.uid);
    this.sound.playChestOpen();
    this.addFloatingText(downedMate.x, downedMate.y - 42, `${downedMate.displayName} KALDIRILDI!`, '#66D9C3', 1.18);
    this.pushHudSnapshot();
    return true;
  }

  public triggerCoopSupplyDrop(): boolean {
    if (!this.coopRoomCode || this.phase !== 'playing' || this.coopSupplyCooldown > 0) return false;
    this.coopSupplyCooldown = 20;
    this.callbacks.onCoopDropSupply?.(this.player.x, this.player.y);
    this.sound.playAirdropChime();
    this.addFloatingText(this.player.x, this.player.y - 44, 'TAKIM İKMAL SANDIĞI BIRAKILDI!', '#FFC461', 1.12);
    this.pushHudSnapshot();
    return true;
  }

  public getReplayFrames(): ReplayFrame[] {
    return this.replayBuffer.getFrames();
  }

  public openPhotoReplayMode(): boolean {
    if (this.phase === 'playing') {
      this.togglePause();
    }
    this.callbacks.onOpenPhotoReplay?.(this.replayBuffer.getFrames());
    return true;
  }

  public setGameMode(mode: GameModeId): void {
    this.gameMode = mode;
    if (mode === 'weekly_challenge') {
      this.activeWeeklyChallenge = getActiveWeeklyChallenge();
    }
    this.pushHudSnapshot();
  }

  public getGameMode(): GameModeId {
    return this.gameMode;
  }

  public setWeaponModLoadout(loadout: WeaponModLoadout): void {
    this.weaponModLoadout = {
      equippedElement: loadout.equippedElement,
      unlockedElements: [...loadout.unlockedElements],
      equippedAttachment: loadout.equippedAttachment,
      unlockedAttachments: [...loadout.unlockedAttachments],
    };
    saveWeaponModLoadout(this.weaponModLoadout);
    this.pushHudSnapshot();
  }

  public setCompanionConfig(cfg: CompanionConfig): void {
    this.companionConfig = {
      droneLevel: Math.max(0, Math.min(5, Math.floor(cfg.droneLevel))),
      allyHunterId: cfg.allyHunterId === this.hunterId ? null : cfg.allyHunterId,
    };
    saveCompanionConfig(this.companionConfig);
    if (this.phase === 'playing') {
      if (this.companionConfig.allyHunterId) {
        if (!this.aiAllyRuntime || this.aiAllyRuntime.hunterId !== this.companionConfig.allyHunterId) {
          this.aiAllyRuntime = {
            hunterId: this.companionConfig.allyHunterId,
            x: this.player.x - 44,
            y: this.player.y + 18,
            vx: 0,
            vy: 0,
            aimAngle: this.player.aimAngle,
            fireCooldown: 0.4,
            walkDist: 0,
            muzzleFlash: 0,
          };
        }
      } else {
        this.aiAllyRuntime = null;
      }
    }
    this.pushHudSnapshot();
  }

  public setMobileControlLayout(layout: MobileControlLayout): void {
    this.mobileControlLayout = { ...layout };
    saveMobileControlLayout(this.mobileControlLayout);
  }

  public selectRoguelikePerk(perkId: RoguelikePerkId): boolean {
    if (!this.pendingPerkChoices) return false;
    const valid = this.pendingPerkChoices.some((p) => p.id === perkId);
    if (!valid) return false;
    this.roguelikePerks = applyRoguelikePerkSelection(this.roguelikePerks, perkId);
    this.pendingPerkChoices = null;
    const spec = ROGUELIKE_PERK_MAP[perkId];
    if (spec) {
      this.addFloatingText(
        this.player.x,
        this.player.y - 46,
        `KART AKTİF: ${spec.nameTr.toUpperCase()}`,
        spec.accentHex,
        1.22
      );
      this.sound.playCoin();
    }
    this.fireHaptic([22, 24, 34]);
    this.pushHudSnapshot();
    return true;
  }

  public cycleTrapKind(kind?: TacticalTrapKind): void {
    const order: TacticalTrapKind[] = ['mine', 'cryo', 'turret'];
    if (kind && order.includes(kind)) {
      this.selectedTrapKind = kind;
    } else {
      const idx = order.indexOf(this.selectedTrapKind);
      this.selectedTrapKind = order[(idx + 1) % order.length];
    }
    this.pushHudSnapshot();
  }

  public deployTacticalTrap(forcedKind?: TacticalTrapKind, freeDeploy = false): boolean {
    if (this.phase !== 'playing' || this.activeHouseInterior || this.isRestingOnRoof) return false;
    const kind = forcedKind ?? this.selectedTrapKind;
    const spec = TACTICAL_TRAPS[kind];
    if (!spec) return false;

    if (!freeDeploy) {
      if (this.materials >= spec.materialCost) {
        this.materials -= spec.materialCost;
      } else if (this.coins >= spec.coinFallbackCost) {
        this.coins -= spec.coinFallbackCost;
      } else {
        this.addFloatingText(
          this.player.x,
          this.player.y - 34,
          `${spec.shortTr} için ${spec.materialCost} Malzeme / ${spec.coinFallbackCost} Altın gerekli`,
          '#FF7465',
          0.95
        );
        return false;
      }
    }

    if (this.deployedTraps.length >= 6) {
      this.deployedTraps.shift();
    }

    const placeDist = 34;
    const tx = this.player.x + Math.cos(this.player.aimAngle) * placeDist;
    const ty = this.player.y + Math.sin(this.player.aimAngle) * placeDist;
    this.deployedTraps.push({
      id: this.nextEntityId++,
      kind,
      x: tx,
      y: ty,
      radius: spec.radius,
      life: spec.durationSec,
      maxLife: spec.durationSec,
      fireCooldown: 0.2,
      aimAngle: this.player.aimAngle,
      armed: true,
      pulsePhase: 0,
    });
    this.burstParticles(tx, ty, 10, [spec.accentHex, '#F4EFE6'], 40, 120, 2.5, 4.5, 0.18, 0.36);
    this.addFloatingText(tx, ty - 22, `${spec.shortTr.toUpperCase()} KURULDU!`, spec.accentHex, 1.05);
    this.sound.playCoin();
    this.fireHaptic(22);
    this.pushHudSnapshot();
    return true;
  }

  public activateHunterSkill(): boolean {
    if (this.phase !== 'playing' || this.activeHouseInterior || this.isRestingOnRoof || this.pendingPerkChoices) {
      return false;
    }
    const rogueMods = computeRoguelikeModifiers(this.roguelikePerks);
    const res = triggerActiveSkillState(this.activeSkill, this.hunterId, rogueMods.skillCooldownMult);
    if (!res.triggered) return false;

    this.activeSkill = res.next;
    const spec = res.spec;
    const p = this.player;

    this.addFloatingText(p.x, p.y - 50, `${spec.nameTr.toUpperCase()}!`, spec.accentHex, 1.3);
    this.trauma = Math.min(0.8, this.trauma + 0.3);
    this.fireHaptic([32, 24, 52]);
    this.sound.playRoundComplete();

    if (spec.id === 'shockwave_blast') {
      // Kaan: 255px 360° knockback & heavy damage wave + +35 Shield
      p.shield = Math.min(p.maxShield, p.shield + 35);
      this.skillWaveFx.push({
        x: p.x,
        y: p.y,
        radius: 20,
        maxRadius: 260,
        color: spec.accentHex,
        life: 0.42,
        maxLife: 0.42,
      });
      this.burstParticles(p.x, p.y, 28, ['#FFC461', '#FF8C42', '#F4EFE6'], 120, 340, 3, 6, 0.22, 0.52);
      const waveDmg = Math.round(95 + this.upgrades.weapon * 18);
      for (let i = 0; i < this.zombies.length; i++) {
        const z = this.zombies[i];
        if (z.aiState === 'ko') continue;
        const dx = z.x - p.x;
        const dy = z.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d <= 260) {
          this.hitZombie(z, waveDmg, (dx / d) * 650, (dy / d) * 650);
        }
      }
    } else if (spec.id === 'deploy_mini_turret') {
      // Asya: Free armored autonomous mini-turret for 14s
      this.deployTacticalTrap('turret', true);
    } else if (spec.id === 'emp_pulse') {
      // Tarik: 300px EMP freeze (4s stun) + chain electric arcs + shield pulse
      p.shield = Math.min(p.maxShield, p.shield + 20);
      this.skillWaveFx.push({
        x: p.x,
        y: p.y,
        radius: 24,
        maxRadius: 305,
        color: spec.accentHex,
        life: 0.46,
        maxLife: 0.46,
      });
      const empDmg = Math.round(70 + this.upgrades.weapon * 14);
      for (let i = 0; i < this.zombies.length; i++) {
        const z = this.zombies[i];
        if (z.aiState === 'ko') continue;
        const dx = z.x - p.x;
        const dy = z.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d <= 305) {
          z.stunTimer = Math.max(z.stunTimer ?? 0, z.isBoss ? 1.8 : 4.0);
          this.hitZombie(z, empDmg, (dx / d) * 240, (dy / d) * 240);
          if (this.biomeArcs.length < 24) {
            this.biomeArcs.push({
              x1: p.x,
              y1: p.y - 10,
              x2: z.x,
              y2: z.y - 10,
              life: 0.28,
              maxLife: 0.28,
              color: '#7BE8FF',
            });
          }
        }
      }
    } else if (spec.id === 'blade_storm') {
      // Mira: 16 piercing shadow blades in 360° + 4s haste & shield regen
      const bladeDmg = Math.round(62 + this.upgrades.weapon * 14);
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI * 2) / 16;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: p.x + Math.cos(a) * 16,
          y: p.y - 6 + Math.sin(a) * 16,
          vx: Math.cos(a) * 760,
          vy: Math.sin(a) * 760,
          radius: 6,
          damage: bladeDmg,
          life: 0.56,
          maxLife: 0.56,
          pierceLeft: 3,
          hitIds: [],
          color: '#C58BFF',
          element: 'electric',
          isCrit: true,
        });
      }
      this.skillWaveFx.push({
        x: p.x,
        y: p.y,
        radius: 18,
        maxRadius: 210,
        color: spec.accentHex,
        life: 0.35,
        maxLife: 0.35,
      });
    } else if (spec.id === 'juggernaut_charge' || spec.id === 'rail_barrage') {
      this.skillWaveFx.push({
        x: p.x,
        y: p.y,
        radius: 16,
        maxRadius: 150,
        color: spec.accentHex,
        life: 0.36,
        maxLife: 0.36,
      });
      this.burstParticles(p.x, p.y, 18, [spec.accentHex, '#F4EFE6'], 70, 200, 3, 5.5, 0.2, 0.45);
    }

    this.pushHudSnapshot();
    return true;
  }

  private persistHighestLevel(level: number): void {
    if (level > this.highestLevelReached) {
      this.highestLevelReached = level;
      setScopedStorageItem('zomshot_highest_level_v1', String(level));
    }
  }

  public equipWeapon(weaponId: WeaponId): boolean {
    if (!isWeaponUnlocked(this.weaponLevels, weaponId)) return false;
    const curseFx = computeCurseEffects(this.activeCurses);
    if (this.phase === 'playing' && curseFx.singleWeaponLocked && weaponId !== this.equippedWeaponId) {
      this.addFloatingText(this.player.x, this.player.y - 42, 'TEK SİLAH YEMİNİ AKTİF!', '#FF7465', 1.0);
      return false;
    }
    this.equippedWeaponId = weaponId;
    this.dualWieldLoadout = {
      ...this.dualWieldLoadout,
      primaryWeaponId: weaponId,
      secondaryWeaponId:
        this.dualWieldLoadout.secondaryWeaponId === weaponId
          ? null
          : this.dualWieldLoadout.secondaryWeaponId,
    };
    if (this.phase === 'playing') {
      const spec = WEAPONS_CATALOG.find((w) => w.id === weaponId);
      if (spec) {
        this.addFloatingText(this.player.x, this.player.y - 40, spec.nameTr.toUpperCase(), '#ffd166', 1.05);
      }
    }
    this.pushHudSnapshot();
    return true;
  }

  public buyOrUpgradeWeapon(weaponId: WeaponId): boolean {
    if (this.phase !== 'playing' && this.phase !== 'shop' && this.phase !== 'paused') return false;
    const res = applyWeaponPurchaseOrUpgrade(this.coins, weaponId, this.weaponLevels);
    if (!res.success) return false;
    this.coins = res.coins;
    this.weaponLevels = res.levels;
    this.equippedWeaponId = weaponId;
    this.sound.playUpgradeBuy();
    triggerHaptic(20, this.vibrationEnabled);
    this.pushHudSnapshot();
    return true;
  }

  public equipOutfit(outfitId: OutfitId): boolean {
    const unlockedByMarket = (this.marketOutfitLevels[outfitId] ?? 1) > 1;
    if (!unlockedByMarket && !isOutfitUnlocked(outfitId, this.highestLevelReached)) return false;
    if (this.equippedOutfitId === outfitId) return true;
    const prevMaxHp = Math.max(1, this.player.maxHp);
    const prevMaxShield = Math.max(1, this.player.maxShield);
    const hpRatio = this.phase === 'title' ? 1 : Math.min(1, this.player.hp / prevMaxHp);
    const shieldRatio = this.phase === 'title' ? 1 : Math.min(1, this.player.shield / prevMaxShield);

    this.equippedOutfitId = outfitId;
    const stats = this.getEffectivePlayerStats(
      this.player.weaponBoostTimer > 0,
      this.player.speedBoostTimer > 0
    );
    this.player.maxHp = stats.maxHp;
    this.player.hp = Math.max(1, Math.min(stats.maxHp, Math.round(stats.maxHp * hpRatio)));
    this.player.displayHp = this.player.hp;
    this.player.maxShield = stats.maxShield;
    this.player.shield = Math.min(stats.maxShield, Math.round(stats.maxShield * shieldRatio));
    this.sound.playUpgradeBuy();
    if (this.phase === 'playing') {
      const outfit = OUTFIT_MAP[outfitId];
      this.addFloatingText(this.player.x, this.player.y - 42, outfit.nameTr.toUpperCase(), outfit.trimHex, 1.08);
    }
    this.render();
    this.pushHudSnapshot();
    return true;
  }

  public upgradeOutfit(outfitId: OutfitId): boolean {
    if (this.phase !== 'playing' && this.phase !== 'shop' && this.phase !== 'paused') return false;
    const prevMaxHp = Math.max(1, this.player.maxHp);
    const prevMaxShield = Math.max(1, this.player.maxShield);
    const res = applyOutfitUpgrade(
      this.coins,
      outfitId,
      this.outfitLevels,
      this.highestLevelReached
    );
    if (!res.success) return false;

    this.coins = res.coins;
    this.outfitLevels = res.levels;
    this.equippedOutfitId = outfitId;

    const stats = this.getEffectivePlayerStats(
      this.player.weaponBoostTimer > 0,
      this.player.speedBoostTimer > 0
    );
    const hpGain = Math.max(0, stats.maxHp - prevMaxHp);
    const shieldGain = Math.max(0, stats.maxShield - prevMaxShield);
    this.player.maxHp = stats.maxHp;
    this.player.hp = Math.min(stats.maxHp, this.player.hp + hpGain);
    this.player.displayHp = Math.max(this.player.displayHp, this.player.hp);
    this.player.maxShield = stats.maxShield;
    this.player.shield = Math.min(stats.maxShield, this.player.shield + shieldGain);

    this.sound.playUpgradeBuy();
    triggerHaptic(20, this.vibrationEnabled);
    if (this.phase === 'playing') {
      const outfit = OUTFIT_MAP[outfitId];
      this.addFloatingText(
        this.player.x,
        this.player.y - 44,
        `${outfit.nameTr.toUpperCase()} LV.${res.newLevel}`,
        outfit.trimHex,
        1.08
      );
    }
    this.render();
    this.pushHudSnapshot();
    return true;
  }

  private checkAllFourMasteryUnlocked(wasMaxed: boolean): void {
    if (wasMaxed || !hasAllFourUpgradesMaxed(this.upgrades)) return;
    this.sound.playRoundComplete();
    triggerHaptic([45, 35, 85], this.vibrationEnabled);
    this.burstParticles(
      this.player.x,
      this.player.y - 14,
      30,
      ['#6ef2ff', '#ffd166', '#ff7ab6', '#ffffff'],
      75,
      250,
      3,
      6,
      0.28,
      0.65
    );
    this.addFloatingText(
      this.player.x,
      this.player.y - 54,
      '4/4 USTA GÜCÜ AÇILDI!',
      '#6ef2ff',
      1.32
    );
    this.activeToast = {
      id: this.nextToastId++,
      type: 'weapon',
      title: '4/4 Gelişim Hediyesi Açıldı!',
      detail:
        'Duvar delen mermiler, sınırsız altın mıknatısı ve tek tıkla ekrandaki tüm zombileri tarayıp alt etme gücü aktif!',
    };
    this.toastTimer = 5.4;
  }

  public activateTimeFreeze(): boolean {
    if (this.phase !== 'playing' || this.activeHouseInterior || this.pendingGameOver) return false;
    if (this.timeWatchCharges <= 0) return false;
    const living = this.zombies.filter((z) => z.aiState !== 'ko');
    if (living.length === 0) {
      this.addFloatingText(this.player.x, this.player.y - 44, 'YAKINDA ZOMBİ YOK!', '#7ef2ff', 1.05);
      return false;
    }

    // 4/4 Mastery Gift: Zero-selection instant sweep over ALL visible zombies on screen!
    // Collects every gift from all visible zombies, kills them immediately, and drops coins.
    if (hasAllFourUpgradesMaxed(this.upgrades)) {
      const S = WORLD_PERSPECTIVE_Y;
      const halfW = Math.max(480, this.viewWidth * 0.5) + 70;
      const halfHWorld = Math.max(320, (this.viewHeight * 0.5) / S) + 70;
      const visibleLiving = living.filter(
        (z) =>
          Math.abs(z.x - this.camX) <= halfW &&
          Math.abs(z.y - this.camY) <= halfHWorld
      );
      if (visibleLiving.length === 0) {
        this.addFloatingText(
          this.player.x,
          this.player.y - 44,
          'EKRANDA GÖRÜNEN ZOMBİ YOK!',
          '#7ef2ff',
          1.05
        );
        return false;
      }

      this.timeWatchCharges = Math.max(0, this.timeWatchCharges - 1);
      const targets = visibleLiving.map((z) => {
        const spec = getZombieArchetypeSpec(z.archetype);
        return {
          zombieId: z.id,
          archetype: z.archetype,
          variant: z.variant,
          extraSkinIdx: z.extraSkinIdx ?? -1,
          zombieName: z.isBoss ? (z.bossName ?? spec.label) : spec.label,
        };
      });

      const sweep = resolveMassZombieInspectSweep(targets, this.upgrades);
      this.upgrades = sweep.upgrades;
      this.coins += sweep.totalCoinsGained;
      if (sweep.grantsProtection) {
        this.player.protectionTimer = Math.max(this.player.protectionTimer, 22);
      }

      const nextStats = this.getEffectivePlayerStats(
        this.player.weaponBoostTimer > 0,
        this.player.speedBoostTimer > 0
      );
      this.player.maxHp = nextStats.maxHp;
      this.player.maxShield = nextStats.maxShield;
      this.player.hp = nextStats.maxHp;
      this.player.displayHp = nextStats.maxHp;
      this.player.shield = nextStats.maxShield;

      // Subtle scan-pulse burst around the hunter
      this.burstParticles(
        this.player.x,
        this.player.y - 12,
        24,
        ['#6ef2ff', '#ffd166', '#ffffff'],
        90,
        280,
        3,
        6,
        0.24,
        0.55
      );

      let sweptBoss = false;
      for (let i = 0; i < visibleLiving.length; i++) {
        const z = visibleLiving[i];
        if (z.aiState === 'ko') continue;
        if (z.isBoss) sweptBoss = true;
        this.burstParticles(
          z.x,
          z.y - 12,
          7,
          ['#6ef2ff', '#ffd166', '#ffffff'],
          55,
          175,
          2.5,
          4.8,
          0.16,
          0.38
        );
        this.hitZombie(
          z,
          Math.max(z.maxHp * 20, 999999),
          z.x - this.player.x || 1,
          z.y - this.player.y || -1,
          false
        );
      }

      // Keep frame pacing silky smooth on mobile even when sweeping 20+ zombies at once
      this.hitstopTimer = Math.min(this.hitstopTimer, 0.06);
      this.trauma = Math.min(0.6, Math.max(this.trauma, 0.45));
      this.sound.playRoundComplete();
      triggerHaptic([35, 35, 75], this.vibrationEnabled);

      this.addFloatingText(
        this.player.x,
        this.player.y - 52,
        `TOPLU TARAMA: ${sweep.zombiesSwept} ZOMBİ · +${sweep.totalCoinsGained} ALTIN`,
        '#6ef2ff',
        1.26
      );

      if (!sweptBoss) {
        this.activeToast = {
          id: this.nextToastId++,
          type: 'weapon',
          title: `Toplu Tarama: ${sweep.zombiesSwept} Zombi Temizlendi!`,
          detail: `${sweep.totalGiftsFound} hediye (+${sweep.totalCoinsGained} Altın) toplandı ve tüm hedefler alt edilip coin bıraktı.`,
        };
        this.toastTimer = 4.6;
      }

      this.pushHudSnapshot();
      this.render();
      return true;
    }

    this.timeWatchCharges = Math.max(0, this.timeWatchCharges - 1);
    this.zombieInspection = null;
    this.clearInputs();
    this.sound.updateVehicleEngine(false, 0, 1);
    this.sound.playChestOpen();
    triggerHaptic([35, 45, 70], this.vibrationEnabled);
    this.setPhase('time_freeze', null);
    this.pushHudSnapshot();
    this.render();
    return true;
  }

  public selectFrozenZombieForInspect(zombieId?: number): boolean {
    if (this.phase !== 'time_freeze') return false;
    const living = this.zombies.filter((z) => z.aiState !== 'ko');
    if (living.length === 0) {
      this.resumeFromTimeFreeze();
      return false;
    }
    let target: ZombieEntity | undefined;
    if (zombieId !== undefined) {
      target = living.find((z) => z.id === zombieId);
    }
    if (!target) {
      target = living.reduce((best, z) => {
        const dBest = Math.hypot(best.x - this.player.x, best.y - this.player.y);
        const dCur = Math.hypot(z.x - this.player.x, z.y - this.player.y);
        return dCur < dBest ? z : best;
      });
    }

    const spec = getZombieArchetypeSpec(target.archetype);
    const label = target.isBoss ? (target.bossName ?? spec.label) : spec.label;
    this.zombieInspection = createZombieInspectionSession(
      target.id,
      target.archetype,
      target.variant,
      target.extraSkinIdx ?? -1,
      label
    );
    this.sound.playUpgradeBuy();
    this.pushHudSnapshot();
    return true;
  }

  public searchZombieInspectSpot(spotId: string): boolean {
    if (this.phase !== 'time_freeze' || !this.zombieInspection) return false;
    const idx = this.zombieInspection.spots.findIndex((s) => s.id === spotId);
    if (idx < 0) return false;
    const spot = this.zombieInspection.spots[idx];
    if (spot.found) return false;

    const wasAllMaxed = hasAllFourUpgradesMaxed(this.upgrades);
    const prevStats = this.getEffectivePlayerStats(
      this.player.weaponBoostTimer > 0,
      this.player.speedBoostTimer > 0
    );
    const res = resolveZombieInspectSpot(spot, this.upgrades);
    if (!res.foundNow || !res.spot) return false;

    this.upgrades = res.upgrades;
    this.coins += res.coinsGained;
    this.zombieInspection.spots[idx] = res.spot;
    if (spot.kind === 'mega') {
      this.zombieInspection.megaFound += 1;
      this.zombieInspection.totalPowerStepsEarned += res.powerStepsToAll;
      this.player.protectionTimer = Math.max(this.player.protectionTimer, 22);
      this.sound.playRoundComplete();
      triggerHaptic([40, 30, 65], this.vibrationEnabled);
    } else {
      this.zombieInspection.superFound += 1;
      this.sound.playChestOpen();
      triggerHaptic(24, this.vibrationEnabled);
    }
    this.zombieInspection.totalCoinsEarned += res.coinsGained;
    this.zombieInspection.lastDiscoveryText = res.summary;
    this.zombieInspection.lastDiscoveryKind = spot.kind;

    const nextStats = this.getEffectivePlayerStats(
      this.player.weaponBoostTimer > 0,
      this.player.speedBoostTimer > 0
    );
    this.player.maxHp = nextStats.maxHp;
    this.player.maxShield = nextStats.maxShield;
    this.player.hp = Math.min(nextStats.maxHp, this.player.hp + Math.max(25, nextStats.maxHp - prevStats.maxHp));
    this.player.displayHp = this.player.hp;
    this.player.shield = Math.min(nextStats.maxShield, this.player.shield + Math.max(25, nextStats.maxShield - prevStats.maxShield));

    this.checkAllFourMasteryUnlocked(wasAllMaxed);
    this.pushHudSnapshot();
    return true;
  }

  public resumeFromTimeFreeze(): void {
    if (this.phase !== 'time_freeze') return;
    this.zombieInspection = null;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 1.8);
    this.clearInputs();
    this.setPhase('playing', null);
    this.pushHudSnapshot();
  }

  public setSelectedCharacter(id: HunterId, skinId = 'default'): void {
    const hunterChanged = this.hunterId !== id;
    const skinChanged = this.characterSkinId !== skinId;
    if (!hunterChanged && !skinChanged) return;
    this.hunterId = id;
    this.characterSkinId = 'default';
    if (this.phase === 'title') {
      this.activeSkill = createInitialActiveSkillState(id);
    }
    if (this.phase === 'title' || this.phase === 'shop') {
      const prevMaxHp = Math.max(1, this.player.maxHp);
      const prevMaxShield = Math.max(1, this.player.maxShield);
      const hpRatio = this.phase === 'title' ? 1 : Math.min(1, this.player.hp / prevMaxHp);
      const shieldRatio = this.phase === 'title' ? 1 : Math.min(1, this.player.shield / prevMaxShield);
      const stats = this.getEffectivePlayerStats(false, false);
      this.player.maxHp = stats.maxHp;
      this.player.hp = Math.max(1, Math.round(stats.maxHp * hpRatio));
      this.player.displayHp = this.player.hp;
      this.player.maxShield = stats.maxShield;
      this.player.shield = Math.round(stats.maxShield * shieldRatio);
      this.render();
    }
    this.pushHudSnapshot();
  }

  public setSelectedHunter(id: HunterId): void {
    this.setSelectedCharacter(id, 'default');
  }

  public startNewRun(fromUserGesture = true): void {
    if (fromUserGesture) {
      this.sound.unlock();
      // User-initiated new run / restart always begins cleanly from Round 1 with 3 lives
      this.startRoundOverride = 1;
      this.startCoinsOverride = 0;
      this.startUpgradeOverride = 1;
      this.startWatchOverride = 0;
    }
    this.clearInputs();

    this.hasPausedRun = false;
    if (this.gameMode === 'weekly_challenge') {
      this.activeWeeklyChallenge = getActiveWeeklyChallenge();
      this.activeRunMapId = this.activeWeeklyChallenge.mapId;
    } else if (this.gameMode === 'boss_rush') {
      this.activeRunMapId = 'standard';
    } else if (this.gameMode === 'tournament') {
      this.activeTournamentCup = getActiveTournamentCup();
      this.activeRunMapId = this.activeTournamentCup.mapId;
    } else if (this.gameMode === 'sandbox') {
      this.activeRunMapId = this.sandboxMapConfig.baseMapId;
    } else {
      this.activeRunMapId = this.selectedMapId;
    }
    const mapSpec = getGameMapSpec(this.activeRunMapId);
    this.cityRenderer.setMapId(this.activeRunMapId);
    this.worldSeed =
      this.gameMode === 'tournament'
        ? this.activeTournamentCup.fixedSeed
        : this.coopRoomCode && this.coopFixedSeed !== null
          ? this.coopFixedSeed
          : mapSpec.worldSeedSalt + Math.floor(Math.random() * 5000);
    this.chunks.clear();
    this.nearbyStaticObsCache.clear();
    this.cityRenderer.clearCache();
    this.discoveredChunks.clear();
    this.populatedChunks.clear();
    this.chests.clear();
    this.chronoWatches.clear();
    this.materialPickups.clear();
    this.explosiveBarrels.clear();
    this.playerBarricades = [];
    this.sandboxCustomBuildings = [];
    const accountBonus = computeAccountLevelBonus(this.accountLevel);
    const hideoutBonuses = computeHideoutBonuses(this.hideoutState);
    const storyBonuses = computeStoryGearBonuses(this.storyState);
    this.materials =
      2 +
      accountBonus.bonusStartingMaterials +
      hideoutBonuses.bonusStartMaterials +
      storyBonuses.bonusStartMaterials +
      (this.gameMode === 'base_defense' ? 6 : 0);
    this.nearbySafeHouse = null;
    this.isRestingOnRoof = false;
    this.restingBuilding = null;
    this.houseSessions.clear();
    this.houseVisitCount = 0;
    this.activeHouseInterior = null;
    this.autoFire = true;
    this.vehicles = [];
    this.spawnedVehicleChunks.clear();
    this.activeVehicle = null;
    this.nearbyVehicle = null;
    this.corpses = [];
    this.shellCasings = [];
    this.ambientGrowlTimer = 1.4;
    this.zombies = [];
    this.projectiles = [];
    this.acidPools = [];
    this.coinPickups = [];
    this.floatingTexts = [];
    this.solarCycleTimer = 0;
    this.solarPhase = 'idle';
    this.inHealingSpring = false;
    this.inSwampWater = false;
    this.inCrystalResonance = false;
    this.biomeArcs = [];
    for (let i = 0; i < this.particles.length; i++) this.particles[i].active = false;

    this.round = this.startRoundOverride;
    this.persistHighestLevel(Math.max(this.round, this.accountLevel));
    this.timeWatchCharges = this.startWatchOverride;
    this.zombieInspection = null;
    this.weaponLevels = { ...this.marketWeaponLevels };
    this.outfitLevels = { ...this.marketOutfitLevels };
    if (this.gameMode === 'weekly_challenge' && this.activeWeeklyChallenge.forcedWeaponId) {
      const fw = this.activeWeeklyChallenge.forcedWeaponId;
      this.weaponLevels[fw] = Math.max(1, this.weaponLevels[fw] ?? 1);
      this.equippedWeaponId = fw;
    } else if (!isWeaponUnlocked(this.weaponLevels, this.equippedWeaponId)) {
      this.equippedWeaponId = 'pipe_pistol';
    }
    const curseFx = computeCurseEffects(this.activeCurses);
    if (curseFx.singleWeaponLocked && this.dualWieldLoadout.dualWieldActive) {
      this.dualWieldLoadout = { ...this.dualWieldLoadout, dualWieldActive: false };
    }
    // Reset 10-feature expansion run state
    this.activeSkill = createInitialActiveSkillState(this.hunterId);
    this.roguelikePerks = {};
    this.pendingPerkChoices = null;
    this.shotsFiredCounter = 0;
    this.deployedTraps = [];
    this.skillWaveFx = [];
    this.weaponModLoadout = loadWeaponModLoadout();
    this.companionConfig = loadCompanionConfig();
    this.mobileControlLayout = loadMobileControlLayout();
    const forcedBlackout =
      (this.gameMode === 'weekly_challenge' && this.activeWeeklyChallenge.forcedBlackout) ||
      curseFx.forceBlackout;
    this.weatherState = createInitialWeatherState(forcedBlackout);
    this.extractionState = createInitialExtractionState(
      this.gameMode === 'extraction',
      this.worldSeed
    );
    // Reset Wave-2 run state
    this.dashState = createInitialDashState();
    this.meleeState = createInitialMeleeState();
    this.dashTrailFx = [];
    this.worldEventState = createInitialWorldEventState();
    this.bossRushState = createInitialBossRushState(this.gameMode === 'boss_rush');
    // Reset Wave-3 run state
    this.baseDefenseState = createInitialBaseDefenseState(this.gameMode === 'base_defense');
    this.fieldBountyState = createInitialFieldBountyState();
    this.vehicleNitroState = createInitialVehicleNitroState();
    this.replayBuffer.reset();
    this.tournamentRemainingSec = TOURNAMENT_DURATION_SEC;
    this.coopDownedRemaining = 0;
    this.coopSyncAccum = 0;
    this.coopSupplyCooldown = 0;
    this.coopClaimedDropIds.clear();
    this.ghostCheckpoints = [{ t: 0, score: 0, kills: 0, round: this.round }];
    this.ghostSampleAccum = 0;
    this.runElapsedSec = 0;
    this.runBossCoresEarned = 0;
    this.runSeasonXpEarned = 0;
    this.radiationTickAccum = 0;
    this.sound.setAdaptiveIntensity(0, false, forcedBlackout);
    this.timeRemaining = this.gameMode === 'tournament' ? TOURNAMENT_DURATION_SEC : this.roundDuration;
    this.elapsedInRound = 0;
    this.score = 0;
    this.bankedRunScore = 0;
    this.coins = this.startCoinsOverride + accountBonus.startingCoins + (this.gameMode === 'base_defense' ? 160 : 0);
    this.kills = 0;
    this.roundKills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxLivesForRun = MAX_LIVES + this.marketExtraLives;
    this.lives = this.maxLivesForRun;
    this.bossDefeated = false;
    this.bossVictoryTimer = 0;
    // Populate Sandbox Workshop entities if in Sandbox mode
    if (this.gameMode === 'sandbox') {
      const sbBarrels: ExplosiveBarrel[] = [];
      for (let r = 0; r < this.sandboxMapConfig.rows; r++) {
        for (let c = 0; c < this.sandboxMapConfig.cols; c++) {
          const tile = this.sandboxMapConfig.tiles[r * this.sandboxMapConfig.cols + c];
          if (!tile || tile === 'empty') continue;
          const pos = sandboxCellToWorld(c, r);
          if (tile === 'barricade') {
            this.playerBarricades.push({
              id: this.nextEntityId++,
              x: pos.x - 42,
              y: pos.y - 11,
              w: 84,
              h: 22,
              horizontal: true,
              hp: 180,
              maxHp: 180,
              hitFlash: 0,
            });
          } else if (tile === 'barrel') {
            sbBarrels.push({
              id: this.nextEntityId++,
              x: pos.x,
              y: pos.y,
              radius: 17,
              chunkKey: 'sandbox',
              exploded: false,
            });
          } else if (tile === 'vehicle') {
            this.vehicles.push({
              id: this.nextEntityId++,
              x: pos.x,
              y: pos.y,
              length: 84,
              width: 44,
              angle: 0,
              vx: 0,
              vy: 0,
              speed: 0,
              fuel: VEHICLE_MAX_FUEL,
              maxFuel: VEHICLE_MAX_FUEL,
              variant: (c + r) % 4,
              chunkKey: 'sandbox',
              hitFlash: 0,
              depleted: false,
              ramCooldowns: {},
            });
          } else if (tile === 'building') {
            this.sandboxCustomBuildings.push({
              x: pos.x - 48,
              y: pos.y - 48,
              w: 96,
              h: 96,
              kind: 'building',
              variant: (c + r) % 4,
              roofTone: (c * 3 + r) % 3,
              floors: 2,
            });
          } else if (tile === 'turret_pad') {
            // Spawn a ready auto turret pad in sandbox mode!
            this.baseDefenseState.towers.push({
              id: this.baseDefenseState.nextTowerId++,
              kind: 'auto_turret',
              x: pos.x,
              y: pos.y,
              hp: 260,
              maxHp: 260,
              level: 1,
              cooldown: 0,
              angle: 0,
              hitFlash: 0,
              pulseFx: 0,
            });
          }
        }
      }
      if (sbBarrels.length > 0) {
        this.explosiveBarrels.set('sandbox', sbBarrels);
      }
    }
    this.upgrades =
      this.startUpgradeOverride > 1
        ? {
            weapon: this.startUpgradeOverride,
            health: this.startUpgradeOverride,
            speed: this.startUpgradeOverride,
            shield: this.startUpgradeOverride,
          }
        : createInitialUpgrades();
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.defeatDelayTimer = 0;
    this.pendingGameOver = false;
    this.activeToast = null;
    this.toastTimer = 0;
    this.missionToast = null;
    this.missionToastTimer = 0;
    this.achievementToast = null;
    this.achievementToastTimer = 0;
    this.survivalSecAccumulator = 0;
    this.pendingSurvivalSeconds = 0;
    this.tookDamageThisRound = false;
    this.noDamageStreakSeconds = 0;
    this.noDamageStreakAccum = 0;
    this.continuousMission = syncContinuousMissionContext(
      this.continuousMission,
      this.getMissionContext(),
      this.missionTargetOverride
    );
    if (this.continuousMission.kind === 'no_damage_streak' && this.continuousMission.progress > 0) {
      this.continuousMission = { ...this.continuousMission, progress: 0 };
    }
    this.spawnTimer = 1.1;
    this.resetHordeEvent();

    this.player = this.createFreshPlayer();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.droneRuntime = createInitialDroneRuntime(this.player.x + 36, this.player.y - 18);
    const allyId =
      this.companionConfig.allyHunterId && this.companionConfig.allyHunterId !== this.hunterId
        ? this.companionConfig.allyHunterId
        : null;
    this.aiAllyRuntime = allyId
      ? {
          hunterId: allyId,
          x: this.player.x - 46,
          y: this.player.y + 18,
          vx: 0,
          vy: 0,
          aimAngle: this.player.aimAngle,
          fireCooldown: 0.4,
          walkDist: 0,
          muzzleFlash: 0,
        }
      : null;
    if (this.gameMode === 'extraction' && this.extractionState.active) {
      // Anchor generators & helipad relative to player's spawn center so objectives sit naturally around the map
      const cx = this.player.x;
      const cy = this.player.y;
      this.extractionState = {
        ...this.extractionState,
        generators: this.extractionState.generators.map((g) => ({
          ...g,
          x: Math.round(cx + g.x),
          y: Math.round(cy + g.y),
        })),
        helipadX: Math.round(cx + this.extractionState.helipadX),
        helipadY: Math.round(cy + this.extractionState.helipadY),
      };
      this.addFloatingText(
        this.player.x,
        this.player.y - 62,
        'TAHLİYE GÖREVİ: 3 JENERATÖRÜ ÇALIŞTIR!',
        '#66D9C3',
        1.25
      );
    } else if (this.gameMode === 'weekly_challenge') {
      this.addFloatingText(
        this.player.x,
        this.player.y - 62,
        `HAFTALIK: ${this.activeWeeklyChallenge.titleTr.toUpperCase()}`,
        '#FFC461',
        1.25
      );
    } else if (this.gameMode === 'boss_rush') {
      this.addFloatingText(
        this.player.x,
        this.player.y - 62,
        'BOSS RUSH: 11 BİYOM PATRONU PEŞ PEŞE!',
        '#FF7465',
        1.28
      );
    }
    this.populatedChunks.add(getChunkKey(0, 0));
    this.ensureSurroundingChunks(this.player.x, this.player.y, 2, true, true);

    // Spawn opening mix down visible avenues so fast, armored, and ranged zombies appear early
    this.spawnOpeningZombies();
    if (isBossRound(this.round)) {
      this.spawnRoundBoss();
    }

    if (accountBonus.bonusLevels > 0) {
      this.addFloatingText(
        this.player.x,
        this.player.y - 46,
        `AVCI LV.${this.accountLevel} AVANTAJI (+${accountBonus.bonusMaxHp} CAN · +${accountBonus.startingCoins} ALTIN)`,
        '#ffd15c',
        1.15
      );
    }

    this.recordAchievementDelta({ roundReached: this.round });
    this.setPhase('playing', null);
    this.pushHudSnapshot();
  }

  private getEffectiveWaveDifficulty(elapsed: number) {
    const base = computeWaveDifficulty(this.round, elapsed);
    const mapScaled = applyMapDifficultyToWave(base, getGameMapSpec(this.activeRunMapId));
    let out = applyUserSpawnRateToWave(mapScaled, getZombieSpawnRatePreset(this.zombieSpawnRate));
    if (this.gameMode === 'weekly_challenge') {
      const wc = this.activeWeeklyChallenge;
      out = {
        ...out,
        hpScale: out.hpScale * wc.zombieHpMult,
        speedScale: out.speedScale * wc.zombieSpeedMult,
        spawnInterval: Math.max(0.28, out.spawnInterval / Math.max(0.5, wc.spawnRateMult)),
        maxActiveZombies: Math.min(68, Math.round(out.maxActiveZombies * wc.spawnRateMult)),
      };
    } else if (this.gameMode === 'sandbox') {
      const waveIdx = Math.max(0, Math.min(this.sandboxMapConfig.waves.length - 1, this.round - 1));
      const sbWave = this.sandboxMapConfig.waves[waveIdx];
      if (sbWave) {
        out = {
          ...out,
          speedScale: out.speedScale * sbWave.speedMult,
          maxActiveZombies: Math.min(68, Math.max(6, sbWave.zombieCount)),
        };
      }
    } else if (this.gameMode === 'base_defense') {
      const w = this.baseDefenseState.wave;
      out = {
        ...out,
        speedScale: out.speedScale * (1 + (w - 1) * 0.045),
        spawnInterval: Math.max(0.26, out.spawnInterval * Math.pow(0.94, w - 1)),
        maxActiveZombies: Math.min(68, 16 + w * 4),
      };
    }
    const curseFx = computeCurseEffects(this.activeCurses);
    return {
      ...out,
      speedScale: out.speedScale * curseFx.zombieSpeedMult,
      spawnInterval: Math.max(0.22, out.spawnInterval / curseFx.zombieCountMult),
      maxActiveZombies: Math.min(72, Math.round(out.maxActiveZombies * curseFx.zombieCountMult)),
    };
  }

  private getEffectiveHordeConfig(): HordeConfig {
    return resolveHordeConfigForFrequency(this.hordeFrequency, this.hordeConfigOverride);
  }

  private resetHordeEvent(): void {
    const mapSpec = getGameMapSpec(this.activeRunMapId);
    this.hordeState = createInitialHordeState(
      this.round,
      mapSpec.order,
      this.getEffectiveHordeConfig()
    );
    this.hordeDangerIntensity = 0;
    this.hordePeakDangerDuringWave = 0;
    this.hordeKillsDuringWave = 0;
    this.hordeAlertToast = null;
    this.hordeAlertToastTimer = 0;
    this.hordeToast = null;
    this.hordeToastTimer = 0;
    this.sound.setHordeAlarmActive(false);
  }

  private updateHordeEvent(dt: number): void {
    const mapSpec = getGameMapSpec(this.activeRunMapId);
    const effectiveHordeConfig = this.getEffectiveHordeConfig();
    const { state, events } = stepHordeEvent(this.hordeState, dt, {
      round: this.round,
      mapOrder: mapSpec.order,
      config: effectiveHordeConfig,
    });
    this.hordeState = state;

    if (events.warningStarted) {
      this.hordeKillsDuringWave = 0;
      this.hordePeakDangerDuringWave = 0;
      this.sound.playHordeAlert();
      this.sound.setHordeAlarmActive(true, 'warning', this.hordeDangerIntensity, state.waveNumber);
      this.trauma = Math.min(0.65, this.trauma + 0.24);
      const spawnPreset = getZombieSpawnRatePreset(this.zombieSpawnRate);
      this.hordeAlertToast = {
        id: this.nextToastId++,
        kind: 'warning',
        waveNumber: state.waveNumber,
        burstCount: computeHordeInitialBurst(this.round, mapSpec.order, spawnPreset.burstMult),
        durationSec: Math.round(computeHordeDuration(this.round, effectiveHordeConfig)),
        rewardCoins: state.rewardCoins,
      };
      this.hordeAlertToastTimer = Math.max(2.6, state.totalPhaseDuration + 0.2);
      this.addFloatingText(
        this.player.x,
        this.player.y - 52,
        `ZOMBİ SÜRÜSÜ #${state.waveNumber} YAKLAŞIYOR!`,
        '#ff7e47',
        1.28
      );
      this.pushHudSnapshot();
    }

    if (events.hordeStarted) {
      this.hordeKillsDuringWave = 0;
      this.hordePeakDangerDuringWave = 0;
      this.sound.playHordeBreachStinger();
      this.sound.setHordeAlarmActive(true, 'active', Math.max(0.45, this.hordeDangerIntensity), state.waveNumber);
      this.trauma = Math.min(0.75, this.trauma + 0.36);
      const spawnPreset = getZombieSpawnRatePreset(this.zombieSpawnRate);
      const burst = computeHordeInitialBurst(this.round, mapSpec.order, spawnPreset.burstMult);
      this.hordeAlertToast = {
        id: this.nextToastId++,
        kind: 'started',
        waveNumber: state.waveNumber,
        burstCount: burst,
        durationSec: Math.max(1, Math.round(state.totalPhaseDuration)),
        rewardCoins: state.rewardCoins,
      };
      this.hordeAlertToastTimer = Math.min(4.0, Math.max(2.4, state.totalPhaseDuration * 0.65));
      this.addFloatingText(
        this.player.x,
        this.player.y - 54,
        `ZOMBİ SÜRÜSÜ BAŞLADI! (+${state.rewardCoins}+ ALTIN)`,
        '#ff4242',
        1.32
      );
      const hordeDiff = applyHordeDifficulty(
        this.getEffectiveWaveDifficulty(this.elapsedInRound),
        true,
        {
          mapOrder: mapSpec.order,
          waveNumber: state.waveNumber,
          survivalProgress: 0,
        }
      );
      for (let i = 0; i < burst; i++) {
        this.spawnZombieOffscreen(hordeDiff);
      }
      this.spawnTimer = 0.25;
      this.pushHudSnapshot();
    }

    if (events.hordeSurvived) {
      const { waveNumber, rewardCoins: baseRewardCoins, bonusScore } = events.hordeSurvived;
      const finalRewardCoins = computeHordeEstimatedRewardCoins({
        phase: 'active',
        baseRewardCoins,
        killsDuringHorde: this.hordeKillsDuringWave,
        dangerIntensity: Math.max(this.hordeDangerIntensity, this.hordePeakDangerDuringWave),
        survivalProgress: 1,
      });
      this.hordeKillsDuringWave = 0;
      this.hordePeakDangerDuringWave = 0;
      this.coins += finalRewardCoins;
      this.score += bonusScore;
      this.flushEarnedScorePoints();
      this.sound.setHordeAlarmActive(false);
      this.sound.playHordeSurvived();
      this.hordeAlertToast = null;
      this.hordeAlertToastTimer = 0;
      this.hordeToast = {
        id: this.nextToastId++,
        waveNumber,
        rewardCoins: finalRewardCoins,
        bonusScore,
      };
      this.hordeToastTimer = 4.6;
      this.addFloatingText(
        this.player.x,
        this.player.y - 54,
        `SÜRÜ ATLATILDI! +${finalRewardCoins} ALTIN`,
        '#ffd15c',
        1.3
      );
      this.burstParticles(
        this.player.x,
        this.player.y - 12,
        20,
        ['#ffd15c', '#ff9d3b', '#fff0b3'],
        50,
        200,
        3,
        6,
        0.3,
        0.65
      );
      this.pushHudSnapshot();
    }

    // Compute live perimeter 'danger' filter intensity driven by horde density & proximity
    let activeZombieCount = 0;
    let nearbyZombieCount = 0;
    const px = this.player.x;
    const py = this.player.y;
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.aiState === 'ko') continue;
      activeZombieCount++;
      const dx = z.x - px;
      const dy = z.y - py;
      if (dx * dx + dy * dy <= 380 * 380) {
        nearbyZombieCount++;
      }
    }
    const elapsedRatio =
      this.hordeState.phase === 'active'
        ? 1 - this.hordeState.timer / Math.max(0.1, this.hordeState.totalPhaseDuration)
        : 0;
    const targetDanger = computeHordeDangerIntensity({
      phase: this.hordeState.phase,
      activeZombieCount,
      nearbyZombieCount,
      waveNumber: this.hordeState.waveNumber,
      mapOrder: mapSpec.order,
      elapsedRatio,
    });
    if (events.hordeStarted) {
      this.hordeDangerIntensity = Math.max(this.hordeDangerIntensity, targetDanger * 0.85);
      this.hordePeakDangerDuringWave = Math.max(this.hordePeakDangerDuringWave, this.hordeDangerIntensity);
      this.pushHudSnapshot();
    } else {
      const rate = targetDanger > this.hordeDangerIntensity ? 5.2 : 3.2;
      this.hordeDangerIntensity +=
        (targetDanger - this.hordeDangerIntensity) * (1 - Math.exp(-rate * dt));
      if (this.hordeState.phase === 'active') {
        this.hordePeakDangerDuringWave = Math.max(
          this.hordePeakDangerDuringWave,
          this.hordeDangerIntensity
        );
      }
      if (this.hordeDangerIntensity < 0.008 && targetDanger === 0) {
        this.hordeDangerIntensity = 0;
      }
    }

    // Keep high-tempo tense Horde alarm synchronized with live horde phase & intensity
    const isHordeAlarmPhase =
      this.hordeState.phase === 'warning' || this.hordeState.phase === 'active';
    if (isHordeAlarmPhase && !this.activeHouseInterior && !this.isRestingOnRoof && !this.pendingGameOver) {
      this.sound.setHordeAlarmActive(
        true,
        this.hordeState.phase === 'warning' ? 'warning' : 'active',
        this.hordeDangerIntensity,
        this.hordeState.waveNumber
      );
    } else {
      this.sound.setHordeAlarmActive(false);
    }
  }

  private spawnOpeningZombies(): void {
    const mapSpec = getGameMapSpec(this.activeRunMapId);
    const spots: Array<{ x: number; y: number; arch: ZombieArchetype; variant: ZombieGender }> = [
      { x: this.player.x + 390, y: this.player.y + 18, arch: 'walker', variant: 'male' },
      { x: this.player.x - 410, y: this.player.y - 24, arch: 'runner', variant: 'female' },
      { x: this.player.x + 14, y: this.player.y + 390, arch: 'spitter', variant: 'female' },
      { x: this.player.x - 16, y: this.player.y - 430, arch: 'brute', variant: 'male' },
    ];
    // Paid harder arenas spawn extra opening pressure zombies tailored to their biome
    if (mapSpec.order >= 1) {
      const extraSpots: Array<{ x: number; y: number; arch: ZombieArchetype; variant: ZombieGender }> = [
        { x: this.player.x + 320, y: this.player.y - 310, arch: mapSpec.id === 'toxic_harbor' ? 'spitter' : 'brute', variant: 'male' },
        { x: this.player.x - 320, y: this.player.y + 310, arch: 'runner', variant: 'female' },
        { x: this.player.x + 450, y: this.player.y + 160, arch: mapSpec.id === 'frozen_outpost' ? 'runner' : 'spitter', variant: 'male' },
        { x: this.player.x - 450, y: this.player.y - 160, arch: 'brute', variant: 'female' },
      ];
      const extraCount = Math.min(extraSpots.length, mapSpec.order);
      for (let i = 0; i < extraCount; i++) {
        spots.push(extraSpots[i]);
      }
    }
    for (const s of spots) {
      const obs = this.getNearbyObstacles(s.x, s.y);
      if (!pointCollidesWithObstacles(s.x, s.y, 22, obs)) {
        this.spawnZombieAt(s.x, s.y, s.arch, 1, 1, s.variant);
      }
    }
  }

  private spawnRoundBoss(): void {
    const candidates = [
      { x: this.player.x, y: this.player.y - 290 },
      { x: this.player.x + 310, y: this.player.y - 10 },
      { x: this.player.x - 310, y: this.player.y + 10 },
      { x: this.player.x, y: this.player.y + 290 },
      { x: this.player.x + 240, y: this.player.y - 220 },
    ];
    let spawnX = this.player.x;
    let spawnY = this.player.y - 290;
    for (const c of candidates) {
      this.ensureSurroundingChunks(c.x, c.y, 1);
      const obs = this.getNearbyObstacles(c.x, c.y);
      if (!pointCollidesWithObstacles(c.x, c.y, 34, obs)) {
        spawnX = c.x;
        spawnY = c.y;
        break;
      }
    }

    const diff = this.getEffectiveWaveDifficulty(0);
    const mapSpec = getGameMapSpec(this.activeRunMapId);
    const bossProfile = computeBossProfile(this.round, this.upgrades, this.hunterId);
    const scaledBoss = scaleZombieStatsForMap(
      'boss',
      bossProfile.maxHp,
      bossProfile.speed,
      bossProfile.damage,
      bossProfile.coinDrop,
      bossProfile.scoreValue,
      mapSpec
    );
    const biomeBoss = getBiomeBossSpec(this.activeRunMapId);
    const boss = this.spawnZombieAt(spawnX, spawnY, 'boss', diff.hpScale, diff.speedScale, 'male');
    boss.isBoss = true;
    boss.bossName = biomeBoss.nameTr;
    boss.bossTier = bossProfile.tier;
    boss.bossBaseCooldown = bossProfile.specialCooldown;
    boss.bossEnraged = false;
    boss.bossBiomeAccent = biomeBoss.accentHex;
    boss.maxHp = Math.round(scaledBoss.maxHp * biomeBoss.hpMult);
    boss.hp = boss.maxHp;
    boss.armor = bossProfile.armor;
    boss.damage = scaledBoss.damage;
    boss.speed = scaledBoss.speed * biomeBoss.speedMult;
    boss.coinDrop = scaledBoss.coinDrop;
    boss.scoreValue = scaledBoss.scoreValue;
    boss.bossAttackKind = 'charge';
    boss.bossSpecialCooldown = bossProfile.specialCooldown;

    this.burstParticles(
      spawnX,
      spawnY,
      26,
      [biomeBoss.accentHex, biomeBoss.enrageAuraHex, '#ffd166', '#4a1232'],
      70,
      260,
      3.5,
      7,
      0.3,
      0.7
    );
    this.trauma = Math.min(0.75, this.trauma + 0.35);
    this.addFloatingText(
      spawnX,
      spawnY - 48,
      `BİYOM BOSS: ${biomeBoss.nameTr.toUpperCase()}!`,
      biomeBoss.accentHex,
      1.32
    );
  }

  public continueNextRound(): void {
    if (this.phase !== 'shop') return;
    this.sound.unlock();
    this.clearInputs();

    this.round += 1;
    this.persistHighestLevel(this.round);
    this.timeRemaining = this.roundDuration;
    this.elapsedInRound = 0;
    this.roundKills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.bossDefeated = false;
    this.bossVictoryTimer = 0;
    this.projectiles = [];
    this.acidPools = [];
    this.zombies = [];
    this.corpses = [];
    this.shellCasings = [];
    this.ambientGrowlTimer = 1.2;
    this.playerBarricades = [];
    this.deployedTraps = [];
    this.skillWaveFx = [];
    this.activeSkill = {
      ...this.activeSkill,
      cooldownRemaining: Math.min(this.activeSkill.cooldownRemaining, 3),
      ready: Math.min(this.activeSkill.cooldownRemaining, 3) <= 0.01,
    };
    this.nearbySafeHouse = null;
    this.isRestingOnRoof = false;
    this.restingBuilding = null;
    this.activeHouseInterior = null;
    this.houseSessions.clear();
    this.activeVehicle = null;
    this.nearbyVehicle = null;
    this.populatedChunks.clear();
    this.populatedChunks.add(getChunkKey(worldToChunkCoord(this.player.x), worldToChunkCoord(this.player.y)));
    this.tookDamageThisRound = false;
    this.noDamageStreakSeconds = 0;
    this.noDamageStreakAccum = 0;
    this.continuousMission = syncContinuousMissionContext(
      this.continuousMission,
      this.getMissionContext(),
      this.missionTargetOverride
    );
    this.spawnTimer = 0.7;
    this.resetHordeEvent();

    const stats = this.getEffectivePlayerStats(false, false);
    this.player.maxHp = stats.maxHp;
    this.player.maxShield = stats.maxShield;
    // Restore shield completely and give a small breather heal between rounds
    this.player.shield = stats.maxShield;
    this.player.hp = Math.min(stats.maxHp, this.player.hp + Math.round(stats.maxHp * 0.25));
    this.player.displayHp = this.player.hp;
    this.player.invulnTimer = 1.0;

    this.ensureSurroundingChunks(this.player.x, this.player.y, 2, true, true);
    this.spawnOpeningZombies();
    if (isBossRound(this.round)) {
      this.spawnRoundBoss();
    }

    this.recordAchievementDelta({ roundReached: this.round });
    this.setPhase('playing', null);
    this.pushHudSnapshot();
  }

  public purchaseUpgrade(key: UpgradeKey): boolean {
    if (this.phase !== 'shop') return false;
    const wasAllMaxed = hasAllFourUpgradesMaxed(this.upgrades);
    const res = applyUpgradePurchase(this.coins, this.upgrades, key);
    if (!res.ok) return false;

    this.coins = res.coins;
    this.upgrades = res.upgrades;
    const stats = this.getEffectivePlayerStats(false, false);

    const prevMaxHp = this.player.maxHp;
    const prevMaxShield = this.player.maxShield;
    this.player.maxHp = stats.maxHp;
    this.player.maxShield = stats.maxShield;

    if (key === 'health') {
      // Buying Health increases max HP AND restores health generously
      const gain = stats.maxHp - prevMaxHp;
      this.player.hp = Math.min(stats.maxHp, this.player.hp + gain + Math.round(stats.maxHp * 0.45));
      this.player.displayHp = this.player.hp;
    } else if (key === 'shield') {
      const gain = stats.maxShield - prevMaxShield;
      this.player.shield = Math.min(stats.maxShield, this.player.shield + gain + 25);
    }

    this.sound.playUpgradeBuy();
    this.checkAllFourMasteryUnlocked(wasAllMaxed);
    this.pushHudSnapshot();
    return true;
  }

  public spendCoins(amount: number): number {
    const req = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
    if (req <= 0 || this.coins <= 0) return 0;
    const deducted = Math.min(Math.floor(this.coins), req);
    this.coins = Math.max(0, this.coins - deducted);
    this.pushHudSnapshot();
    return deducted;
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.flushSurvivalSeconds(true);
      this.flushDeferredPersistence(true);
      this.clearInputs();
      this.setPhase('paused', null);
    } else if (this.phase === 'paused') {
      this.clearInputs();
      this.setPhase('playing', null);
    }
    this.pushHudSnapshot();
  }

  public suspendToTitle(): void {
    // Pause -> Main Menu keeps the live run suspended so the player can resume right where they left off
    this.flushSurvivalSeconds(true);
    this.flushDeferredPersistence(true);
    this.clearInputs();
    this.hasPausedRun = true;
    this.setPhase('title', null);
    this.pushHudSnapshot();
  }

  public resumePausedRun(): boolean {
    if (!this.hasPausedRun) return false;
    this.sound.unlock();
    this.clearInputs();
    this.hasPausedRun = false;
    this.setPhase('playing', null);
    this.render();
    this.pushHudSnapshot();
    return true;
  }

  public exportSavedRunSnapshot(): SavedRunSnapshot | null {
    if (
      this.phase !== 'playing' &&
      this.phase !== 'paused' &&
      this.phase !== 'shop' &&
      !(this.phase === 'title' && this.hasPausedRun)
    ) {
      return null;
    }
    if (this.pendingGameOver || this.lives <= 0) return null;
    this.flushDeferredPersistence(true);

    const activeBoss = this.zombies.find((z) => z.isBoss && z.aiState !== 'ko' && z.hp > 0) ?? null;
    const bossState = isBossRound(this.round)
      ? {
          defeated: this.bossDefeated,
          active: Boolean(activeBoss) && !this.bossDefeated,
          hp: activeBoss ? Math.max(1, Math.round(activeBoss.hp)) : 0,
          maxHp: activeBoss ? Math.max(1, Math.round(activeBoss.maxHp)) : 1,
          x: activeBoss ? Math.round(activeBoss.x) : Math.round(this.player.x),
          y: activeBoss ? Math.round(activeBoss.y) : Math.round(this.player.y),
          tier: activeBoss?.bossTier ?? Math.max(1, Math.floor(this.round / 5)),
        }
      : null;

    const barricades = this.playerBarricades
      .filter((b) => b.hp > 0)
      .slice(0, 24)
      .map((b) => ({
        x: Math.round(b.x),
        y: Math.round(b.y),
        w: Math.round(b.w),
        h: Math.round(b.h),
        hp: Math.max(1, Math.round(b.hp)),
        maxHp: Math.max(1, Math.round(b.maxHp)),
        horizontal: b.horizontal,
      }));

    const sortedVehicles = [...this.vehicles]
      .filter((v) => !v.depleted || v === this.activeVehicle)
      .sort((a, b) => {
        if (a === this.activeVehicle) return -1;
        if (b === this.activeVehicle) return 1;
        const da = (a.x - this.player.x) ** 2 + (a.y - this.player.y) ** 2;
        const db = (b.x - this.player.x) ** 2 + (b.y - this.player.y) ** 2;
        return da - db;
      })
      .slice(0, 12)
      .map((v) => ({
        variant: v.variant,
        x: Math.round(v.x),
        y: Math.round(v.y),
        angle: Number(v.angle.toFixed(3)),
        fuel: Number(Math.max(0, v.fuel).toFixed(1)),
        maxFuel: Number(Math.max(10, v.maxFuel).toFixed(1)),
        active: v === this.activeVehicle,
      }));

    const savedZombies = this.zombies
      .filter((z) => !z.isBoss && z.aiState !== 'ko' && z.hp > 0)
      .sort((a, b) => {
        const da = (a.x - this.player.x) ** 2 + (a.y - this.player.y) ** 2;
        const db = (b.x - this.player.x) ** 2 + (b.y - this.player.y) ** 2;
        return da - db;
      })
      .slice(0, 40)
      .map((z) => ({
        archetype: z.archetype as 'walker' | 'runner' | 'brute' | 'spitter',
        variant: z.variant,
        x: Math.round(z.x),
        y: Math.round(z.y),
        hp: Math.max(1, Math.round(z.hp)),
        maxHp: Math.max(1, Math.round(z.maxHp)),
      }));

    const savedCoins = [...this.coinPickups]
      .sort((a, b) => {
        const da = (a.x - this.player.x) ** 2 + (a.y - this.player.y) ** 2;
        const db = (b.x - this.player.x) ** 2 + (b.y - this.player.y) ** 2;
        return da - db;
      })
      .slice(0, 40)
      .map((c) => ({
        x: Math.round(c.x),
        y: Math.round(c.y),
        value: Math.max(1, Math.round(c.value)),
      }));

    return sanitizeSavedRunSnapshot({
      version: 2,
      savedAtMs: Date.now(),
      mapId: this.activeRunMapId,
      worldSeed: this.worldSeed,
      hunterId: this.hunterId,
      round: this.round,
      timeRemaining: this.timeRemaining,
      elapsedInRound: this.elapsedInRound,
      score: Math.round(this.score),
      coins: Math.round(this.coins),
      kills: this.kills,
      roundKills: this.roundKills,
      lives: this.lives,
      maxLives: this.maxLivesForRun,
      hp: Math.max(1, Math.round(this.player.hp)),
      shield: Math.max(0, Math.round(this.player.shield)),
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
      materials: this.materials,
      timeWatchCharges: this.timeWatchCharges,
      equippedWeaponId: this.equippedWeaponId,
      weaponLevels: { ...this.weaponLevels },
      equippedOutfitId: this.equippedOutfitId,
      outfitLevels: { ...this.outfitLevels },
      highestLevelReached: this.highestLevelReached,
      upgrades: { ...this.upgrades },
      chunksDiscovered: Math.max(1, this.discoveredChunks.size),
      bossState,
      barricades,
      vehicles: sortedVehicles,
      zombies: savedZombies,
      coinPickups: savedCoins,
    });
  }

  public loadSavedRun(rawSnapshot: SavedRunSnapshot): boolean {
    const snap = sanitizeSavedRunSnapshot(rawSnapshot);
    if (!snap) return false;

    this.sound.unlock();
    this.clearInputs();
    this.hasPausedRun = false;
    this.pendingGameOver = false;
    this.defeatDelayTimer = 0;

    this.activeRunMapId = snap.mapId;
    this.selectedMapId = snap.mapId;
    this.cityRenderer.setMapId(snap.mapId);
    this.worldSeed = snap.worldSeed;
    this.hunterId = snap.hunterId;
    this.round = snap.round;
    this.persistHighestLevel(Math.max(snap.highestLevelReached, snap.round));
    this.timeRemaining = Math.min(this.roundDuration, Math.max(5, snap.timeRemaining));
    this.elapsedInRound = snap.elapsedInRound;
    this.score = snap.score;
    this.bankedRunScore = Math.max(0, Math.round(snap.score));
    this.coins = snap.coins;
    this.kills = snap.kills;
    this.roundKills = snap.roundKills;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxLivesForRun = Math.max(snap.maxLives, MAX_LIVES + this.marketExtraLives);
    this.lives = Math.max(1, Math.min(this.maxLivesForRun, snap.lives));
    this.upgrades = { ...snap.upgrades };
    this.weaponLevels = { ...snap.weaponLevels };
    this.equippedWeaponId = snap.equippedWeaponId;
    this.equippedOutfitId = snap.equippedOutfitId;
    this.outfitLevels = snap.outfitLevels
      ? { ...snap.outfitLevels }
      : createInitialOutfitLevels();
    this.materials = snap.materials;
    this.timeWatchCharges = snap.timeWatchCharges;
    this.zombieInspection = null;
    this.bossDefeated = Boolean(snap.bossState?.defeated);
    this.bossVictoryTimer = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.activeToast = null;
    this.toastTimer = 0;
    this.missionToast = null;
    this.missionToastTimer = 0;
    this.tookDamageThisRound = false;

    this.chunks.clear();
    this.nearbyStaticObsCache.clear();
    this.cityRenderer.clearCache();
    this.discoveredChunks.clear();
    this.populatedChunks.clear();
    this.chests.clear();
    this.chronoWatches.clear();
    this.materialPickups.clear();
    this.explosiveBarrels.clear();
    this.playerBarricades = [];
    this.nearbySafeHouse = null;
    this.isRestingOnRoof = false;
    this.restingBuilding = null;
    this.houseSessions.clear();
    this.houseVisitCount = 0;
    this.activeHouseInterior = null;
    this.vehicles = [];
    this.spawnedVehicleChunks.clear();
    this.activeVehicle = null;
    this.nearbyVehicle = null;
    this.corpses = [];
    this.shellCasings = [];
    this.zombies = [];
    this.projectiles = [];
    this.acidPools = [];
    this.coinPickups = [];
    this.floatingTexts = [];
    for (let i = 0; i < this.particles.length; i++) this.particles[i].active = false;

    this.player = this.createFreshPlayer();
    this.player.x = snap.playerX;
    this.player.y = snap.playerY;
    this.player.hp = Math.max(1, Math.min(this.player.maxHp, snap.hp));
    this.player.displayHp = this.player.hp;
    this.player.shield = Math.max(0, Math.min(this.player.maxShield, snap.shield));
    this.player.invulnTimer = 1.6;
    this.camX = this.player.x;
    this.camY = this.player.y;

    const pcx = worldToChunkCoord(this.player.x);
    const pcy = worldToChunkCoord(this.player.y);
    this.populatedChunks.add(getChunkKey(pcx, pcy));
    this.ensureSurroundingChunks(this.player.x, this.player.y, 2, true, true);
    // Resolve safely out of any obstacle at saved coordinates
    const safePos = resolveCircleObstacles(
      this.player.x,
      this.player.y,
      this.player.radius,
      this.getNearbyObstacles(this.player.x, this.player.y)
    );
    this.player.x = safePos.x;
    this.player.y = safePos.y;
    this.camX = this.player.x;
    this.camY = this.player.y;

    // Restore player-built barricades from v2 snapshot
    if (snap.barricades && snap.barricades.length > 0) {
      this.playerBarricades = snap.barricades.map((b) => ({
        id: this.nextEntityId++,
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        hp: b.hp,
        maxHp: b.maxHp,
        horizontal: b.horizontal,
        hitFlash: 0,
      }));
    }

    // Restore saved vehicles (preserving fuel, position, angle, and active driving state)
    if (snap.vehicles && snap.vehicles.length > 0) {
      this.vehicles = [];
      for (const sv of snap.vehicles) {
        const model = getVehicleModelSpec(sv.variant);
        const vcx = worldToChunkCoord(sv.x);
        const vcy = worldToChunkCoord(sv.y);
        const chunkKey = getChunkKey(vcx, vcy);
        this.spawnedVehicleChunks.add(chunkKey);
        const restored: DrivableVehicle = {
          id: this.nextEntityId++,
          chunkKey,
          x: sv.x,
          y: sv.y,
          length: model.length,
          width: model.width,
          angle: sv.angle,
          vx: 0,
          vy: 0,
          speed: 0,
          variant: sv.variant,
          fuel: sv.fuel,
          maxFuel: sv.maxFuel,
          depleted: sv.fuel <= 0,
          hitFlash: 0,
          ramCooldowns: {},
          turretCooldown: 0,
        };
        this.vehicles.push(restored);
        if (sv.active) {
          this.activeVehicle = restored;
          this.player.x = restored.x;
          this.player.y = restored.y;
          this.camX = restored.x;
          this.camY = restored.y;
        }
      }
    }

    // Restore dropped coin pickups
    if (snap.coinPickups && snap.coinPickups.length > 0) {
      this.coinPickups = snap.coinPickups.map((c) => ({
        id: this.nextEntityId++,
        x: c.x,
        y: c.y,
        vx: 0,
        vy: 0,
        value: c.value,
        age: 0,
        magnetized: false,
      }));
    }

    this.spawnTimer = 1.0;
    this.resetHordeEvent();

    // Restore exact non-boss zombies when present in v2 save; fall back to opening spawn for v1 saves
    if (snap.zombies !== undefined) {
      const diff = this.getEffectiveWaveDifficulty(this.elapsedInRound);
      for (const sz of snap.zombies) {
        const restored = this.spawnZombieAt(
          sz.x,
          sz.y,
          sz.archetype,
          diff.hpScale,
          diff.speedScale,
          sz.variant
        );
        restored.maxHp = Math.max(sz.maxHp, sz.hp);
        restored.hp = sz.hp;
      }
    } else {
      this.spawnOpeningZombies();
    }

    // Restore boss state accurately (never respawn a defeated boss or heal a damaged boss!)
    if (isBossRound(this.round)) {
      if (snap.bossState) {
        this.bossDefeated = snap.bossState.defeated;
        if (!snap.bossState.defeated && snap.bossState.active && snap.bossState.hp > 0) {
          this.spawnRoundBoss();
          const boss = this.zombies.find((z) => z.isBoss);
          if (boss) {
            boss.x = snap.bossState.x;
            boss.y = snap.bossState.y;
            boss.maxHp = Math.max(snap.bossState.maxHp, snap.bossState.hp);
            boss.hp = Math.min(boss.maxHp, snap.bossState.hp);
          }
        }
      } else if (!this.bossDefeated) {
        this.spawnRoundBoss();
      }
    }

    this.pushSystemStatusToast('KAYITLI OYUN YÜKLENDİ!', 'info', 2.6);
    this.setPhase('playing', null);
    this.render();
    this.pushHudSnapshot();
    return true;
  }

  public returnToTitle(): void {
    this.clearInputs();
    this.hasPausedRun = false;
    this.pendingGameOver = false;
    this.activeRunMapId = this.selectedMapId;
    this.cityRenderer.setMapId(this.selectedMapId);
    this.maxLivesForRun = MAX_LIVES + this.marketExtraLives;
    this.lives = this.maxLivesForRun;
    this.bossDefeated = false;
    this.bossVictoryTimer = 0;
    this.player = this.createFreshPlayer();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.chunks.clear();
    this.cityRenderer.clearCache();
    this.populatedChunks.clear();
    this.chests.clear();
    this.materialPickups.clear();
    this.explosiveBarrels.clear();
    this.playerBarricades = [];
    this.materials = 2;
    this.nearbySafeHouse = null;
    this.isRestingOnRoof = false;
    this.restingBuilding = null;
    this.houseSessions.clear();
    this.houseVisitCount = 0;
    this.activeHouseInterior = null;
    this.vehicles = [];
    this.spawnedVehicleChunks.clear();
    this.activeVehicle = null;
    this.nearbyVehicle = null;
    this.corpses = [];
    this.acidPools = [];
    this.ensureSurroundingChunks(this.player.x, this.player.y, 2);
    this.seedTitleAmbientZombies();
    this.setPhase('title', null);
    this.pushHudSnapshot();
  }

  /**
   * Switches runtime engine state cleanly when the active account scope changes
   * (sign-out to guest or sign-in as a different Google UID), dropping any in-memory
   * run or upgrades from the previous account without wiping that previous account's storage.
   */
  public reloadAccountScopeState(opts: {
    bestScore: number;
    continuousMission: ContinuousMissionState;
    achievementsProfile: AchievementsProfileState;
    selectedMapId: GameMapId;
    ownedExtraLives: number;
    weaponLevels: WeaponLevelsMap;
    outfitLevels: OutfitLevelsMap;
    hunterUpgrades: HunterUpgradesMap;
    vehicleUpgrades: VehicleUpgradeLevels;
    accountLevel: number;
    selectedHunter: HunterId;
  }): void {
    this.bestScore = Math.max(0, Math.floor(opts.bestScore));
    this.score = 0;
    this.bankedRunScore = 0;
    this.coins = 0;
    this.kills = 0;
    this.roundKills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.round = 1;
    this.timeRemaining = this.roundDuration;
    this.elapsedInRound = 0;
    const savedLv = Number(getScopedStorageItem('zomshot_highest_level_v1') || '1');
    this.highestLevelReached = Number.isFinite(savedLv) && savedLv >= 1 ? Math.floor(savedLv) : 1;
    this.accountLevel = sanitizeAccountLevel(opts.accountLevel);
    this.marketExtraLives = Math.max(0, Math.floor(opts.ownedExtraLives));
    this.selectedMapId = opts.selectedMapId;
    this.activeRunMapId = opts.selectedMapId;
    this.hunterId = opts.selectedHunter;
    this.characterSkinId = 'default';
    this.equippedWeaponId = 'pipe_pistol';
    this.weaponLevels = { ...opts.weaponLevels };
    this.marketWeaponLevels = { ...opts.weaponLevels };
    this.equippedOutfitId = 'street_leather';
    this.outfitLevels = { ...opts.outfitLevels };
    this.marketOutfitLevels = { ...opts.outfitLevels };
    this.marketHunterUpgrades = { ...opts.hunterUpgrades };
    this.marketVehicleUpgrades = { ...opts.vehicleUpgrades };
    this.upgrades = createInitialUpgrades();
    this.timeWatchCharges = 0;
    this.zombieInspection = null;
    this.activeToast = null;
    this.toastTimer = 0;
    this.missionToast = null;
    this.missionToastTimer = 0;
    this.achievementToast = null;
    this.achievementToastTimer = 0;
    this.continuousMission = opts.continuousMission;
    this.achievementsProfile = opts.achievementsProfile;
    this.resetHordeEvent();
    this.returnToTitle();
  }

  /**
   * Completely resets all persistent & runtime game progression back to a fresh Level 1 state
   * (used by the Settings menu "Oyunu Sıfırla" / "Reset Game" action).
   */
  public resetAllProgress(): void {
    clearBestScore();
    removeScopedStorageItem('zomshot_highest_level_v1');
    try {
      window.localStorage.removeItem('zomshot_daily_mission_v1');
    } catch {
      // ignore storage errors
    }

    this.bestScore = 0;
    this.score = 0;
    this.bankedRunScore = 0;
    this.coins = 0;
    this.kills = 0;
    this.roundKills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.round = 1;
    this.timeRemaining = this.roundDuration;
    this.elapsedInRound = 0;
    this.highestLevelReached = 1;
    this.accountLevel = 1;
    this.marketExtraLives = 0;
    this.selectedMapId = 'standard';
    this.activeRunMapId = 'standard';
    this.hunterId = 'male';
    this.characterSkinId = 'default';
    this.equippedWeaponId = 'pipe_pistol';
    this.weaponLevels = createInitialWeaponLevels();
    this.marketWeaponLevels = createInitialWeaponLevels();
    this.equippedOutfitId = 'street_leather';
    this.outfitLevels = createInitialOutfitLevels();
    this.marketOutfitLevels = createInitialOutfitLevels();
    this.marketHunterUpgrades = createInitialHunterUpgrades();
    this.marketVehicleUpgrades = createInitialVehicleUpgrades();
    this.upgrades = createInitialUpgrades();
    this.timeWatchCharges = 0;
    this.zombieInspection = null;
    this.activeToast = null;
    this.toastTimer = 0;
    this.missionToast = null;
    this.missionToastTimer = 0;
    this.achievementToast = null;
    this.achievementToastTimer = 0;

    const freshMission = buildContinuousMission(0, 0, 0, 0, undefined, {
      playerLevel: 1,
      mapId: 'standard',
    });
    this.continuousMission = freshMission;
    saveContinuousMissionState(freshMission);

    const freshAchievements = createInitialAchievementsProfile();
    this.achievementsProfile = freshAchievements;
    saveAchievementsProfile(freshAchievements);

    this.resetHordeEvent();
    this.returnToTitle();
  }

  public toggleBarricadePlacementMode(force?: boolean): boolean {
    const target = force !== undefined ? force : !this.barricadePlacementMode;
    if (!target) {
      if (this.barricadePlacementMode || this.barricadeOrientationOverride !== null) {
        this.barricadePlacementMode = false;
        this.barricadeOrientationOverride = null;
        this.pushHudSnapshot();
      }
      return false;
    }

    if (
      this.phase !== 'playing' ||
      this.isRestingOnRoof ||
      this.activeVehicle ||
      this.activeHouseInterior ||
      this.materials <= 0
    ) {
      if (this.barricadePlacementMode) {
        this.barricadePlacementMode = false;
        this.barricadeOrientationOverride = null;
        this.pushHudSnapshot();
      }
      return false;
    }

    this.sound.unlock();
    this.barricadePlacementMode = true;
    this.barricadeOrientationOverride = null;
    this.mouseDown = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.pushHudSnapshot();
    return true;
  }

  public placeBarricadeAtScreen(
    clientX: number,
    clientY: number,
    keepModeOpen = false
  ): boolean {
    const worldPt = this.screenToWorld(clientX, clientY);
    return this.placeBarricadeAtWorld(worldPt.x, worldPt.y, keepModeOpen);
  }

  public placeBarricadeAtWorld(
    worldX: number,
    worldY: number,
    keepModeOpen = false
  ): boolean {
    if (
      this.phase !== 'playing' ||
      this.isRestingOnRoof ||
      this.activeVehicle ||
      this.activeHouseInterior ||
      this.materials <= 0
    ) {
      if (this.barricadePlacementMode) {
        this.barricadePlacementMode = false;
        this.barricadeOrientationOverride = null;
        this.pushHudSnapshot();
      }
      return false;
    }

    this.sound.unlock();
    const p = this.player;
    const box = computeBarricadePlacement(
      worldX,
      worldY,
      p.x,
      p.y,
      this.barricadeOrientationOverride
    );
    const obs = this.getNearbyObstacles(box.cx, box.cy);
    if (!canPlaceBarricadeAt(box, obs)) {
      this.pushSystemStatusToast('YER UYGUN DEĞİL', 'warning', 1.8);
      this.pushHudSnapshot();
      return false;
    }

    this.materials -= 1;
    if (this.playerBarricades.length >= 14) {
      this.playerBarricades.shift();
    }
    this.playerBarricades.push({
      id: this.nextEntityId++,
      x: box.x,
      y: box.y,
      w: box.w,
      h: box.h,
      hp: 135,
      maxHp: 135,
      horizontal: box.horizontal,
      hitFlash: 0,
    });

    this.burstParticles(
      box.cx,
      box.cy,
      10,
      ['#c9a06a', '#8c643f', '#e8b43c', '#5c666e'],
      45,
      135,
      2.5,
      4.5,
      0.18,
      0.38
    );
    this.pushSystemStatusToast('BARİKAT KURULDU!', 'info', 2.0);
    this.sound.playUpgradeBuy();

    if (!keepModeOpen || this.materials <= 0) {
      this.barricadePlacementMode = false;
      this.barricadeOrientationOverride = null;
    }
    this.pushHudSnapshot();
    return true;
  }

  public placeBarricade(): boolean {
    if (
      this.phase !== 'playing' ||
      this.isRestingOnRoof ||
      this.activeVehicle ||
      this.activeHouseInterior ||
      this.materials <= 0
    ) {
      return false;
    }
    const p = this.player;
    const cx = p.x + Math.cos(p.aimAngle) * 58;
    const cy = p.y + Math.sin(p.aimAngle) * 58;
    return this.placeBarricadeAtWorld(cx, cy, false);
  }

  public toggleRoofRest(): boolean {
    if (this.phase !== 'playing') return false;
    this.sound.unlock();

    if (this.isRestingOnRoof) {
      // Descend from roof & clear all surrounding zombies + acid pools for safe exit!
      const building = this.restingBuilding;
      this.player.x = this.roofExitX;
      this.player.y = this.roofExitY;
      this.player.invulnTimer = 1.6;
      this.isRestingOnRoof = false;
      this.roofDroneManualControl = false;
      this.restingBuilding = null;
      this.clearInputs();

      const clearRadius = 460;
      const bCx = building ? building.x + building.w * 0.5 : this.player.x;
      const bCy = building ? building.y + building.h * 0.5 : this.player.y;

      let clearedCount = 0;
      for (let i = 0; i < this.zombies.length; i++) {
        const z = this.zombies[i];
        if (z.aiState === 'ko') continue;
        const distPlayer = Math.hypot(z.x - this.player.x, z.y - this.player.y);
        const distBuilding = Math.hypot(z.x - bCx, z.y - bCy);
        if (distPlayer <= clearRadius || distBuilding <= clearRadius) {
          const pushAngle = Math.atan2(z.y - this.player.y, z.x - this.player.x);
          if (z.isBoss) {
            // Keep Boss fight fair: shove Boss back safely instead of insta-killing it on roof exit
            z.knockVx = Math.cos(pushAngle) * 440;
            z.knockVy = Math.sin(pushAngle) * 440;
            z.aiState = 'recover';
            z.aiTimer = 0.9;
            z.hasAttackToken = false;
            continue;
          }
          z.aiState = 'ko';
          z.koTimer = 0.28;
          z.hasAttackToken = false;
          z.knockVx = Math.cos(pushAngle) * 260;
          z.knockVy = Math.sin(pushAngle) * 260;
          clearedCount++;
          this.burstParticles(
            z.x,
            z.y - 6,
            10,
            ['#6bf2c8', '#a8ffe6', '#f2bc46'],
            60,
            190,
            2.5,
            5,
            0.2,
            0.42
          );
        }
      }

      for (let i = this.acidPools.length - 1; i >= 0; i--) {
        const pool = this.acidPools[i];
        if (Math.hypot(pool.x - this.player.x, pool.y - this.player.y) <= clearRadius) {
          this.acidPools.splice(i, 1);
        }
      }

      this.burstParticles(
        this.player.x,
        this.player.y,
        18,
        ['#6bf2c8', '#a8ffe6', '#ffffff'],
        90,
        240,
        3,
        5.5,
        0.24,
        0.5
      );
      this.trauma = Math.min(0.45, this.trauma + 0.16);
      this.addFloatingText(
        this.player.x,
        this.player.y - 34,
        clearedCount > 0 ? `ÇEVRE TEMİZLENDİ! (${clearedCount})` : 'GÜVENLİ İNİŞ!',
        '#6bf2c8',
        1.12
      );
      this.sound.playChestOpen();
      this.pushHudSnapshot();
      return true;
    }

    if (!this.nearbySafeHouse) {
      this.updateSafeHouseProximity();
    }

    if (this.nearbySafeHouse && !this.activeVehicle) {
      this.roofExitX = this.player.x;
      this.roofExitY = this.player.y;
      this.restingBuilding = this.nearbySafeHouse;
      this.isRestingOnRoof = true;
      this.barricadePlacementMode = false;
      this.barricadeOrientationOverride = null;
      this.clearInputs();
      for (let i = 0; i < this.zombies.length; i++) {
        const z = this.zombies[i];
        if (z.aiState !== 'ko') {
          z.aiState = 'chase';
          z.aiTimer = 0;
          z.hasAttackToken = false;
        }
      }
      this.addFloatingText(
        this.restingBuilding.x + this.restingBuilding.w * 0.5,
        this.restingBuilding.y - 20,
        'ÇATIDA MOLA!',
        '#8affdc',
        1.15
      );
      this.sound.playUpgradeBuy();
      this.pushHudSnapshot();
      return true;
    }

    return false;
  }

  public toggleRoofDroneControl(): boolean {
    if (
      this.phase !== 'playing' ||
      !this.isRestingOnRoof ||
      !this.restingBuilding ||
      this.activeHouseInterior ||
      this.pendingGameOver
    ) {
      return false;
    }
    const rogueMods = computeRoguelikeModifiers(this.roguelikePerks);
    const droneStats = computeDroneStats(
      this.companionConfig.droneLevel,
      rogueMods.droneOverclockStacks
    );
    if (!droneStats.active) return false;

    this.sound.unlock();
    this.roofDroneManualControl = !this.roofDroneManualControl;
    this.clearInputs();
    this.addFloatingText(
      this.droneRuntime.x,
      this.droneRuntime.y - 46,
      this.roofDroneManualControl ? 'DRON KONTROLÜ AKTİF!' : 'OTONOM DRON MODU',
      this.roofDroneManualControl ? '#FFC461' : '#66D9C3',
      1.08
    );
    this.sound.playUpgradeBuy();
    this.pushHudSnapshot();
    return true;
  }

  public enterSafeHouseInterior(): boolean {
    if (this.phase !== 'playing' || !this.isRestingOnRoof || !this.restingBuilding) {
      return false;
    }
    this.roofDroneManualControl = false;
    this.sound.unlock();
    const b = this.restingBuilding;
    const buildingKey = `${Math.round(b.x)}_${Math.round(b.y)}`;
    let session = this.houseSessions.get(buildingKey);
    if (!session) {
      session = createHouseInteriorSession(
        buildingKey,
        this.hunterId,
        this.houseVisitCount,
        this.activeRunMapId
      );
      this.houseVisitCount += 1;
      this.houseSessions.set(buildingKey, session);
      this.callbacks.onStoryProgress?.('houses_visited', 1);
      if (this.storyState.equippedGearIds.includes('sanctuary_charm')) {
        this.coins += 35;
      }
    }
    this.activeHouseInterior = session;
    this.clearInputs();
    this.sound.setHordeAlarmActive(false);
    this.sound.playHouseDoor();
    this.pushHudSnapshot();
    return true;
  }

  public searchHouseSpot(spotId: string): boolean {
    const session = this.activeHouseInterior;
    if (this.phase !== 'playing' || !session) return false;
    const spot = session.spots.find((s) => s.id === spotId);
    if (!spot || spot.searched) return false;

    this.sound.unlock();
    const outcome = resolveHouseSpotLoot(spot, this.upgrades, this.round);
    spot.searched = true;
    spot.rewardSummary = outcome.summaryText;
    session.lastEventText = `${spot.label}: ${outcome.summaryText}`;
    session.lastEventKind = 'loot';

    this.applyHouseLootOutcome(outcome, `${spot.label} — Sürpriz Hediye!`);
    this.recordMissionEvent({ type: 'house_spot_found' });
    this.recordAchievementDelta({ houseDiscoveriesDelta: 1 });
    this.sound.playChestOpen();
    this.pushHudSnapshot();
    return true;
  }

  public kissHouseSurvivor(): boolean {
    const session = this.activeHouseInterior;
    if (this.phase !== 'playing' || !session || !session.survivor || session.survivor.kissed) {
      return false;
    }

    this.sound.unlock();
    const survivor = session.survivor;
    const outcome = resolveSurvivorKissGift(survivor, this.upgrades, this.round);
    survivor.kissed = true;
    survivor.rewardSummary = outcome.summaryText;
    session.lastEventText = `${survivor.name} sana güçlü sürpriz hediye verdi: ${outcome.summaryText}`;
    session.lastEventKind = 'kiss';

    this.applyHouseLootOutcome(outcome, `${survivor.name} · Güçlü Sürpriz Hediye!`);
    this.recordAchievementDelta({ houseDiscoveriesDelta: 1 });
    this.callbacks.onStoryProgress?.('survivors_kissed', 1);
    this.sound.playKissReward();
    triggerHaptic([22, 30, 28], this.vibrationEnabled);
    this.pushHudSnapshot();
    return true;
  }

  public exitSafeHouseBuilding(): boolean {
    if (this.phase !== 'playing' || !this.activeHouseInterior) return false;
    this.sound.unlock();
    this.activeHouseInterior = null;
    this.sound.playHouseDoor();
    if (this.isRestingOnRoof) {
      return this.toggleRoofRest();
    }
    this.pushHudSnapshot();
    return true;
  }

  private applyHouseLootOutcome(outcome: HouseLootOutcome, toastTitle: string): void {
    const wasAllMaxed = hasAllFourUpgradesMaxed(this.upgrades);
    this.upgrades = outcome.upgrades;
    this.coins += outcome.bonusCoins;
    this.materials += outcome.materialsGain;

    const stats = computePlayerStats(this.upgrades, false, false, this.hunterId);
    this.player.maxHp = stats.maxHp;
    this.player.maxShield = stats.maxShield;
    if (outcome.hpHeal > 0) {
      this.player.hp = Math.min(stats.maxHp, this.player.hp + outcome.hpHeal);
      this.player.displayHp = this.player.hp;
    }
    if (outcome.shieldRestore > 0) {
      this.player.shield = Math.min(stats.maxShield, this.player.shield + outcome.shieldRestore);
    }
    if (outcome.weaponBoostDuration > 0) {
      this.player.weaponBoostTimer = Math.max(
        this.player.weaponBoostTimer,
        outcome.weaponBoostDuration
      );
    }
    if (outcome.speedBoostDuration > 0) {
      this.player.speedBoostTimer = Math.max(
        this.player.speedBoostTimer,
        outcome.speedBoostDuration
      );
    }
    if (outcome.protectionDuration > 0) {
      this.player.protectionTimer = Math.max(
        this.player.protectionTimer,
        outcome.protectionDuration
      );
    }

    this.activeToast = {
      id: this.nextToastId++,
      type: outcome.toastType,
      title: toastTitle,
      detail: outcome.summaryText,
    };
    this.toastTimer = 4.2;
    this.checkAllFourMasteryUnlocked(wasAllMaxed);
  }

  public toggleVehicle(): boolean {
    if (this.phase !== 'playing' || this.pendingGameOver || this.isRestingOnRoof) return false;
    if (this.activeVehicle) {
      this.exitVehicle(false);
      return true;
    }
    if (this.nearbyVehicle && !this.nearbyVehicle.depleted && this.nearbyVehicle.fuel > 0) {
      this.enterVehicle(this.nearbyVehicle);
      return true;
    }
    return false;
  }

  private enterVehicle(v: DrivableVehicle): void {
    this.activeVehicle = v;
    this.nearbyVehicle = null;
    this.barricadePlacementMode = false;
    this.barricadeOrientationOverride = null;
    this.player.x = v.x;
    this.player.y = v.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.aimAngle = v.angle;
    this.player.facing = angleToDirection8(v.angle);
    this.sound.playVehicleEnter();
    this.burstParticles(
      v.x - Math.cos(v.angle) * 38,
      v.y - Math.sin(v.angle) * 38,
      10,
      ['#8a8d91', '#5a5d61', '#f2c14e'],
      35,
      110,
      3,
      6,
      0.22,
      0.48
    );
    this.pushSystemStatusToast('ARACA BİNİLDİ! ZOMBİLERİ EZ!', 'reward', 2.4);
    this.pushHudSnapshot();
  }

  private exitVehicle(fromFuelEmpty: boolean): void {
    const v = this.activeVehicle;
    if (!v) return;

    v.vx = 0;
    v.vy = 0;
    v.speed = 0;
    if (fromFuelEmpty) {
      v.fuel = 0;
      v.depleted = true;
    }

    // Choose a clean unobstructed spot next to the car door
    const perpX = -Math.sin(v.angle);
    const perpY = Math.cos(v.angle);
    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const candidates = [
      { x: v.x + perpX * 44, y: v.y + perpY * 44 },
      { x: v.x - perpX * 44, y: v.y - perpY * 44 },
      { x: v.x - fwdX * 52, y: v.y - fwdY * 52 },
      { x: v.x + fwdX * 52, y: v.y + fwdY * 52 },
      { x: v.x, y: v.y },
    ];
    let exitX = v.x;
    let exitY = v.y;
    for (const c of candidates) {
      const obs = this.getNearbyObstacles(c.x, c.y);
      if (!pointCollidesWithObstacles(c.x, c.y, this.player.radius + 4, obs)) {
        exitX = c.x;
        exitY = c.y;
        break;
      }
    }

    this.activeVehicle = null;
    this.player.x = exitX;
    this.player.y = exitY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.85);

    if (fromFuelEmpty) {
      this.sound.playFuelEmpty();
      this.burstParticles(
        v.x + fwdX * 26,
        v.y + fwdY * 26,
        16,
        ['#696c70', '#3d3f42', '#ff8547', '#b5b8bd'],
        30,
        125,
        3.5,
        7.5,
        0.35,
        0.8
      );
      this.pushSystemStatusToast('BENZİN BİTTİ!', 'warning', 2.8);
      this.activeToast = {
        id: this.nextToastId++,
        type: 'speed',
        title: 'Aracın Benzini Bitti!',
        detail: 'Araçtan inildi · Başka bir araca bin veya yaya devam et.',
      };
      this.toastTimer = 3.2;
    } else {
      this.pushSystemStatusToast('ARAÇTAN İNİLDİ', 'info', 2.0);
    }

    this.pushHudSnapshot();
  }

  public toggleMute(): boolean {
    const muted = this.sound.toggleMute();
    this.pushHudSnapshot();
    return muted;
  }

  public toggleAutoFire(): boolean {
    this.autoFire = !this.autoFire;
    this.pushHudSnapshot();
    return this.autoFire;
  }

  public setTouchMove(dx: number, dy: number): void {
    this.isTouchDevice = true;
    this.lastTouchInputAt = performance.now();
    const len = Math.hypot(dx, dy);
    if (len > 0.05) {
      this.sound.unlock();
    }
    if (len > 1) {
      this.touchMoveX = dx / len;
      this.touchMoveY = dy / len;
    } else {
      this.touchMoveX = dx;
      this.touchMoveY = dy;
    }
  }

  public setTouchFire(firing: boolean, aimDx?: number, aimDy?: number): void {
    this.isTouchDevice = true;
    this.lastTouchInputAt = performance.now();
    this.sound.unlock();
    this.touchFiring = firing;
    if (aimDx !== undefined && aimDy !== undefined) {
      const len = Math.hypot(aimDx, aimDy);
      if (len > 0.18) {
        this.touchAimX = aimDx / len;
        this.touchAimY = aimDy / len;
      } else {
        this.touchAimX = 0;
        this.touchAimY = 0;
      }
    } else if (!firing) {
      this.touchAimX = 0;
      this.touchAimY = 0;
    }
  }

  private setPhase(next: GamePhase, summary: RunSummary | null): void {
    this.phase = next;
    const activePlay = next === 'playing';
    if (!activePlay) {
      this.barricadePlacementMode = false;
      this.barricadeOrientationOverride = null;
      this.roofDroneManualControl = false;
    }
    this.sound.setAmbienceActive(activePlay);
    if (!activePlay) {
      this.sound.updateVehicleEngine(false, 0, 1);
      this.sound.setHordeAlarmActive(false);
    }
    if (typeof document !== 'undefined') {
      document.body.dataset.state = next;
    }
    this.render();
    this.callbacks.onPhaseChange(next, summary);
  }

  private clearInputs(): void {
    this.keysPressed.clear();
    this.mouseDown = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchFiring = false;
    this.touchAimX = 0;
    this.touchAimY = 0;
  }

  // ---- Event Listeners ----
  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewRun();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (code === 'Escape' && this.phase === 'playing' && this.barricadePlacementMode) {
        e.preventDefault();
        this.toggleBarricadePlacementMode(false);
        return;
      }
      if (this.phase === 'playing' || this.phase === 'paused') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'time_freeze') {
      if (code === 'Escape') {
        e.preventDefault();
        this.resumeFromTimeFreeze();
        return;
      }
      if (!this.zombieInspection && (code === 'KeyE' || code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        this.selectFrozenZombieForInspect();
        return;
      }
      return;
    }

    if (this.phase === 'playing') {
      if (this.activeHouseInterior) {
        return;
      }
      if (code === 'KeyT') {
        e.preventDefault();
        this.activateTimeFreeze();
        return;
      }
      if (code === 'KeyQ') {
        e.preventDefault();
        this.activateHunterSkill();
        return;
      }
      if (code === 'KeyG') {
        e.preventDefault();
        this.deployTacticalTrap();
        return;
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        e.preventDefault();
        if (this.activeVehicle) {
          this.triggerVehicleNitroAction();
        } else {
          this.triggerDashAction();
        }
        return;
      }
      if (code === 'Tab') {
        e.preventDefault();
        this.swapQuickWeapon();
        return;
      }
      if (code === 'KeyX') {
        e.preventDefault();
        this.toggleDualWield();
        return;
      }
      if (code === 'KeyP') {
        e.preventDefault();
        this.openPhotoReplayMode();
        return;
      }
      if (code === 'KeyH' && this.coopRoomCode) {
        e.preventDefault();
        this.triggerCoopSupplyDrop();
        return;
      }
      if (code === 'KeyF') {
        e.preventDefault();
        if (this.isRestingOnRoof) {
          this.toggleRoofRest();
        } else if (this.activeVehicle || this.nearbyVehicle) {
          this.toggleVehicle();
        } else if (this.nearbySafeHouse) {
          this.toggleRoofRest();
        } else {
          this.triggerMeleeAction();
        }
        return;
      }
      if (code === 'KeyV') {
        e.preventDefault();
        this.cycleTrapKind();
        return;
      }
      if (code === 'KeyC' && this.isRestingOnRoof && !this.activeHouseInterior) {
        e.preventDefault();
        this.toggleRoofDroneControl();
        return;
      }
      if (code.startsWith('Digit')) {
        const digitNum = Number(code.slice(5));
        const weaponIdx = digitNum === 0 ? 9 : digitNum - 1;
        const spec = WEAPONS_CATALOG[weaponIdx];
        if (spec && isWeaponUnlocked(this.weaponLevels, spec.id)) {
          e.preventDefault();
          this.equipWeapon(spec.id);
          return;
        }
      }
      if (code === 'KeyE') {
        e.preventDefault();
        if (this.coopRoomCode && this.triggerCoopRevive()) {
          return;
        }
        if (this.isRestingOnRoof) {
          this.enterSafeHouseInterior();
          return;
        }
        if (!this.activeVehicle && this.nearbySafeHouse) {
          this.toggleRoofRest();
          this.enterSafeHouseInterior();
          return;
        }
        this.toggleBarricadePlacementMode();
        return;
      }
      if (code === 'KeyB') {
        e.preventDefault();
        this.toggleBarricadePlacementMode();
        return;
      }
      if (code === 'KeyR') {
        if (this.barricadePlacementMode) {
          e.preventDefault();
          const worldPt = this.hasMouseMoved
            ? this.screenToWorld(this.mouseClientX, this.mouseClientY)
            : {
                x: this.player.x + Math.cos(this.player.aimAngle) * 58,
                y: this.player.y + Math.sin(this.player.aimAngle) * 58,
              };
          const current = computeBarricadePlacement(
            worldPt.x,
            worldPt.y,
            this.player.x,
            this.player.y,
            this.barricadeOrientationOverride
          );
          this.barricadeOrientationOverride = !current.horizontal;
          return;
        }
        if (this.baseDefenseState.active) {
          e.preventDefault();
          this.repairDefenseAsset();
          return;
        }
      }
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }
      this.sound.unlock();
      this.keysPressed.add(code);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  private onTouchStart = (e: TouchEvent) => {
    this.isTouchDevice = true;
    this.lastTouchInputAt = performance.now();

    if (
      this.phase === 'playing' &&
      this.barricadePlacementMode &&
      !this.isRestingOnRoof &&
      !this.activeVehicle &&
      !this.activeHouseInterior &&
      e.target === this.canvas
    ) {
      const touch = e.changedTouches[0];
      if (touch) {
        this.placeBarricadeAtScreen(touch.clientX, touch.clientY, false);
      }
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (performance.now() - this.lastTouchInputAt < 800) return;
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.hasMouseMoved = true;
    this.isTouchDevice = false;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (e.target !== this.canvas) return;

    if (
      e.button === 2 &&
      this.phase === 'playing' &&
      this.barricadePlacementMode
    ) {
      this.toggleBarricadePlacementMode(false);
      return;
    }

    if (e.button !== 0) return;

    if (this.phase === 'time_freeze' && !this.zombieInspection) {
      const worldPt = this.screenToWorld(e.clientX, e.clientY);
      let picked: ZombieEntity | null = null;
      let bestDist = 78;
      for (let i = 0; i < this.zombies.length; i++) {
        const z = this.zombies[i];
        if (z.aiState === 'ko') continue;
        const d = Math.hypot(z.x - worldPt.x, z.y - 14 - worldPt.y);
        if (d < bestDist + z.radius) {
          bestDist = d;
          picked = z;
        }
      }
      if (picked) {
        this.selectFrozenZombieForInspect(picked.id);
      }
      return;
    }

    if (this.phase !== 'playing') return;
    // Ignore synthetic compatibility mouse events emitted right after Android/mobile touch input
    if (performance.now() - this.lastTouchInputAt < 800) return;
    this.sound.unlock();
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.hasMouseMoved = true;

    if (this.barricadePlacementMode) {
      this.placeBarricadeAtScreen(e.clientX, e.clientY, e.shiftKey);
      return;
    }

    this.mouseDown = true;
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.phase === 'playing' && this.barricadePlacementMode) {
      e.preventDefault();
      this.toggleBarricadePlacementMode(false);
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.mouseDown = false;
    }
  };

  private onWindowBlur = () => {
    this.clearInputs();
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.clearInputs();
      this.flushDeferredPersistence(true);
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('touchstart', this.onTouchStart, { passive: true });
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    window.addEventListener('resize', this.handleResize);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('touchstart', this.onTouchStart);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('resize', this.handleResize);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    this.viewWidth = Math.max(320, width);
    this.viewHeight = Math.max(320, height);
    // Stable 1.0 DPR cap on mobile avoids GPU framebuffer reallocation & cuts Android fill-rate pressure
    const maxDpr = this.isMobilePerfMode ? 1.0 : 2;
    this.dpr = Math.max(0.85, Math.min(window.devicePixelRatio || 1, maxDpr));

    this.canvas.width = Math.round(this.viewWidth * this.dpr);
    this.canvas.height = Math.round(this.viewHeight * this.dpr);
    this.canvas.style.width = `${this.viewWidth}px`;
    this.canvas.style.height = `${this.viewHeight}px`;
    this.render();
  };

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: this.camX + (sx - rect.width * 0.5),
      y: this.camY + (sy - rect.height * 0.5) / WORLD_PERSPECTIVE_Y,
    };
  }

  // ---- Infinite City Chunk Management ----
  private ensureSurroundingChunks(
    wx: number,
    wy: number,
    radius: number,
    markVisited = false,
    populateZombies = false
  ): void {
    const pcx = worldToChunkCoord(wx);
    const pcy = worldToChunkCoord(wy);
    const diff = populateZombies ? this.getEffectiveWaveDifficulty(this.elapsedInRound) : null;
    let activeZombies = populateZombies
      ? this.zombies.reduce((sum, z) => sum + (z.aiState === 'ko' ? 0 : 1), 0)
      : 0;

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const cx = pcx + dx;
        const cy = pcy + dy;
        const key = getChunkKey(cx, cy);
        let chunk = this.chunks.get(key);
        if (!chunk) {
          chunk = generateCityChunk(cx, cy, this.worldSeed, this.activeRunMapId);
          this.chunks.set(key, chunk);
          this.nearbyStaticObsCache.clear();

          const chestSpec = getChunkSurpriseChestSpec(cx, cy, chunk, this.worldSeed);
          if (chestSpec && !this.chests.has(key)) {
            this.chests.set(key, {
              id: `chest_${key}`,
              x: chestSpec.x,
              y: chestSpec.y,
              chunkKey: key,
              rewardType: chestSpec.rewardType,
              opened: false,
              openAnim: 0,
              hp: 1,
              pulsePhase: (cx * 1.7 + cy * 2.3) % 6.28,
            });
          }

          if (!this.materialPickups.has(key)) {
            const matSpecs = getChunkMaterialSpecs(cx, cy, chunk, this.worldSeed);
            this.materialPickups.set(
              key,
              matSpecs.map((spec, idx) => ({
                id: this.nextEntityId++,
                x: spec.x,
                y: spec.y,
                chunkKey: key,
                amount: spec.amount,
                collected: false,
                pulsePhase: (cx * 1.3 + cy * 2.1 + idx) % 6.28,
              }))
            );
          }

          if (!this.explosiveBarrels.has(key)) {
            const barrelSpecs = getChunkExplosiveBarrelSpecs(cx, cy, chunk, this.worldSeed);
            this.explosiveBarrels.set(
              key,
              barrelSpecs.map((spec) => ({
                id: this.nextEntityId++,
                x: spec.x,
                y: spec.y,
                chunkKey: key,
                exploded: false,
                radius: 15,
              }))
            );
          }

          if (!this.spawnedVehicleChunks.has(key)) {
            this.spawnedVehicleChunks.add(key);
            const carSpecs = getChunkVehicleSpecs(cx, cy, chunk, this.worldSeed);
            const vehBonus = computeVehicleUpgradeBonus(this.marketVehicleUpgrades);
            for (const spec of carSpecs) {
              const model = getVehicleModelSpec(spec.variant);
              const upgradedMaxFuel = Math.round(model.maxFuel * vehBonus.maxFuelMult);
              this.vehicles.push({
                id: this.nextEntityId++,
                chunkKey: key,
                x: spec.x,
                y: spec.y,
                length: model.length,
                width: model.width,
                angle: spec.angle,
                vx: 0,
                vy: 0,
                speed: 0,
                variant: spec.variant,
                fuel: upgradedMaxFuel,
                maxFuel: upgradedMaxFuel,
                depleted: false,
                hitFlash: 0,
                ramCooldowns: {},
                turretCooldown: 0,
              });
            }
          }

          if (!this.chronoWatches.has(key)) {
            const watchSpec = getChunkChronoWatchSpec(cx, cy, chunk, this.worldSeed);
            if (watchSpec) {
              this.chronoWatches.set(key, {
                id: `watch_${key}`,
                x: watchSpec.x,
                y: watchSpec.y,
                chunkKey: key,
                collected: false,
                pulsePhase: (cx * 2.1 + cy * 1.9) % 6.28,
              });
            }
          }
        }

        // Randomly populate newly approached city districts with varied roaming zombies
        if (
          populateZombies &&
          diff &&
          !(dx === 0 && dy === 0) &&
          !this.populatedChunks.has(key)
        ) {
          this.populatedChunks.add(key);
          if (activeZombies < diff.maxActiveZombies + 4) {
            const spawnPreset = getZombieSpawnRatePreset(this.zombieSpawnRate);
            const rawPackSize = computeChunkRoamPackSize(
              getGameMapSpec(this.activeRunMapId),
              Math.random()
            );
            const packSize = Math.max(1, Math.min(7, Math.round(rawPackSize * spawnPreset.maxActiveMult)));
            const spots = findOpenSpotsInChunk(chunk, packSize, Math.random, 24);
            const districtWeights = getDistrictArchetypeWeights(diff.weights, chunk.district);
            for (const spot of spots) {
              if (Math.hypot(spot.x - this.player.x, spot.y - this.player.y) < 300) continue;
              const arch = pickZombieArchetype(districtWeights, Math.random());
              this.spawnZombieAt(spot.x, spot.y, arch, diff.hpScale, diff.speedScale);
              activeZombies++;
            }
          }
        }
      }
    }

    if (markVisited) {
      const ck = getChunkKey(pcx, pcy);
      if (!this.discoveredChunks.has(ck)) {
        this.discoveredChunks.add(ck);
        this.recordMissionEvent({
          type: 'district_discovered',
          totalChunks: this.discoveredChunks.size,
        });
        this.recordAchievementDelta({ areasDelta: 1 });
      }
    }

    // Bound world memory on long runs by pruning chunks far from the player (discoveredChunks stays intact)
    if (this.chunks.size > 49) {
      let pruned = false;
      for (const [k, c] of this.chunks.entries()) {
        if (Math.max(Math.abs(c.cx - pcx), Math.abs(c.cy - pcy)) > 4) {
          this.chunks.delete(k);
          pruned = true;
        }
      }
      if (pruned) {
        this.nearbyStaticObsCache.clear();
        // Prune distant unoccupied vehicles so obstacle scans & memory stay flat over long sessions
        for (let i = this.vehicles.length - 1; i >= 0; i--) {
          const v = this.vehicles[i];
          if (v === this.activeVehicle) continue;
          if (Math.abs(v.x - wx) > 2600 || Math.abs(v.y - wy) > 2600) {
            this.vehicles.splice(i, 1);
          }
        }
      }
    }
  }

  private getNearbyObstacles(wx: number, wy: number): RectObstacle[] {
    const cx = worldToChunkCoord(wx);
    const cy = worldToChunkCoord(wy);
    const cacheKey = getChunkKey(cx, cy);
    const cached = this.nearbyStaticObsCache.get(cacheKey);
    if (cached) return cached;

    const out: RectObstacle[] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const chunk = this.chunks.get(getChunkKey(cx + dx, cy + dy));
        if (chunk) {
          for (let i = 0; i < chunk.obstacles.length; i++) {
            out.push(chunk.obstacles[i]);
          }
        }
      }
    }
    for (let i = 0; i < this.sandboxCustomBuildings.length; i++) {
      out.push(this.sandboxCustomBuildings[i]);
    }
    this.nearbyStaticObsCache.set(cacheKey, out);
    return out;
  }

  private rebuildFrameDynamicObstacles(): void {
    this.frameBarricadeObstacles.length = 0;
    for (let i = 0; i < this.playerBarricades.length; i++) {
      const b = this.playerBarricades[i];
      this.frameBarricadeObstacles.push({
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        kind: 'barricade',
        variant: 0,
        roofTone: 0,
        floors: 1,
      });
    }

    this.frameVehicleObstacles.length = 0;
    const activeId = this.activeVehicle?.id;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.id === activeId) continue;
      const cos = Math.abs(Math.cos(v.angle));
      const sin = Math.abs(Math.sin(v.angle));
      const bw = Math.max(36, v.length * cos + v.width * sin - 8);
      const bh = Math.max(36, v.length * sin + v.width * cos - 8);
      this.frameVehicleObstacles.push({
        x: v.x - bw * 0.5,
        y: v.y - bh * 0.5,
        w: bw,
        h: bh,
        kind: 'car',
        variant: v.variant,
        roofTone: 0,
        floors: 1,
      });
    }
  }

  private getVehicleObstacleRects(ignoreVehicleId?: number): RectObstacle[] {
    const out: RectObstacle[] = [];
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.id === ignoreVehicleId) continue;
      const cos = Math.abs(Math.cos(v.angle));
      const sin = Math.abs(Math.sin(v.angle));
      const bw = Math.max(36, v.length * cos + v.width * sin - 8);
      const bh = Math.max(36, v.length * sin + v.width * cos - 8);
      out.push({
        x: v.x - bw * 0.5,
        y: v.y - bh * 0.5,
        w: bw,
        h: bh,
        kind: 'car',
        variant: v.variant,
        roofTone: 0,
        floors: 1,
      });
    }
    return out;
  }

  private getZombieObstacles(wx: number, wy: number): RectObstacle[] {
    const staticObs = this.getNearbyObstacles(wx, wy);
    const out = this.zombieObsScratch;
    out.length = 0;
    for (let i = 0; i < staticObs.length; i++) {
      out.push(staticObs[i]);
    }
    for (let i = 0; i < this.frameBarricadeObstacles.length; i++) {
      out.push(this.frameBarricadeObstacles[i]);
    }
    // Unoccupied parked vehicles block zombies; active driven vehicle rams through zombies
    for (let i = 0; i < this.frameVehicleObstacles.length; i++) {
      const c = this.frameVehicleObstacles[i];
      if (Math.abs(c.x - wx) < 320 && Math.abs(c.y - wy) < 320) {
        out.push(c);
      }
    }
    return out;
  }

  // ---- Pooled Particles ----
  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    maxLife: number,
    drag = 0.92,
    gravity = 0
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.color = color;
    p.alpha = 1;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.drag = drag;
    p.gravity = gravity;
  }

  private burstParticles(
    x: number,
    y: number,
    count: number,
    colors: string[],
    speedMin: number,
    speedMax: number,
    sizeMin: number,
    sizeMax: number,
    lifeMin: number,
    lifeMax: number
  ): void {
    const effectiveCount = this.lowEffectsMode
      ? Math.max(1, Math.ceil(count * 0.25))
      : count;
    for (let i = 0; i < effectiveCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      const sz = sizeMin + Math.random() * (sizeMax - sizeMin);
      const lf = lifeMin + Math.random() * (lifeMax - lifeMin);
      const c = colors[i % colors.length];
      this.spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, sz, c, lf, 0.9);
    }
  }

  private pushSystemStatusToast(
    text: string,
    tone: SystemStatusToast['tone'] = 'info',
    durationSec = 2.4
  ): void {
    this.systemStatusToast = {
      id: this.nextSystemToastId++,
      text,
      tone,
    };
    this.systemStatusToastTimer = durationSec;
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1,
    category: FloatingTextCategory = 'damage'
  ): void {
    pushPrioritizedFloatingText(
      this.floatingTexts,
      { x, y, text, color, scale, category },
      this.player
    );
  }

  // ---- Main Simulation Tick ----
  private update(dt: number): void {
    // When Chrono Watch freezes time, EVERYTHING freezes in stasis (zombies, rain, ash, bullets, timer)
    if (this.phase === 'time_freeze') {
      return;
    }

    this.worldTime += dt;

    // Map-specific ambient weather & atmospheric particles with camera-relative 3D depth parallax
    const mapId = this.activeRunMapId;
    const rawCamDx = this.camX - this.prevCamX;
    const rawCamDy = this.camY - this.prevCamY;
    this.prevCamX = this.camX;
    this.prevCamY = this.camY;
    const camDx = Math.abs(rawCamDx) < 120 ? rawCamDx : 0;
    const camDy = Math.abs(rawCamDy) < 120 ? rawCamDy : 0;

    for (let i = 0; i < this.ashMotes.length; i++) {
      const m = this.ashMotes[i];
      const parallaxFactor = (m.depth - 0.5) * 0.42;
      m.x -= camDx * parallaxFactor;
      m.y -= camDy * WORLD_PERSPECTIVE_Y * parallaxFactor;

      if (mapId === 'industrial_foundry' || mapId === 'obsidian_citadel') {
        // Rising glowing molten embers & forge sparks
        m.x += (m.vx * 0.7 + Math.sin(this.worldTime * 2.4 + i) * 14) * dt;
        m.y -= (Math.abs(m.vy) * 1.45 + 16) * dt;
        if (m.y < -12) {
          m.y = this.viewHeight + 10;
          m.x = Math.random() * this.viewWidth;
        }
        if (m.y > this.viewHeight + 12) m.y = -10;
        if (m.x < -10) m.x = this.viewWidth + 10;
        if (m.x > this.viewWidth + 10) m.x = -10;
      } else if (mapId === 'crimson_desert') {
        // Horizontal sweeping desert sand grains
        m.x -= (Math.abs(m.vx) * 2.8 + 52) * dt;
        m.y += m.vy * 0.35 * dt;
        if (m.x < -12) {
          m.x = this.viewWidth + 12;
          m.y = Math.random() * this.viewHeight;
        }
        if (m.x > this.viewWidth + 14) m.x = -10;
        if (m.y > this.viewHeight + 10) m.y = -10;
        if (m.y < -12) m.y = this.viewHeight + 10;
      } else if (mapId === 'toxic_harbor' || mapId === 'cursed_swamp') {
        // Floating chemical spores / misty bayou fireflies drifting lazily
        m.x += Math.sin(this.worldTime * 1.3 + i * 0.9) * 18 * dt;
        m.y += (m.vy * 0.55 - 4) * dt;
        if (m.x < -12) m.x = this.viewWidth + 10;
        if (m.x > this.viewWidth + 12) m.x = -10;
        if (m.y < -12) m.y = this.viewHeight + 10;
        if (m.y > this.viewHeight + 12) m.y = -10;
      } else if (mapId === 'ancient_jungle' || mapId === 'crystal_cavern') {
        // Bobbing jungle fireflies / shimmering crystal dust motes
        m.x += Math.cos(this.worldTime * 1.6 + i * 1.1) * 20 * dt;
        m.y += Math.sin(this.worldTime * 1.4 + i * 0.7) * 16 * dt;
        if (m.x < -10) m.x = this.viewWidth + 10;
        if (m.x > this.viewWidth + 10) m.x = -10;
        if (m.y < -10) m.y = this.viewHeight + 10;
        if (m.y > this.viewHeight + 10) m.y = -10;
      } else if (mapId === 'meteor_crater') {
        // Anti-gravity cosmic plasma shards drifting upward!
        m.x += Math.sin(this.worldTime * 1.8 + i) * 12 * dt;
        m.y -= (Math.abs(m.vy) * 1.2 + 18) * dt;
        if (m.y < -12) {
          m.y = this.viewHeight + 10;
          m.x = Math.random() * this.viewWidth;
        }
        if (m.y > this.viewHeight + 12) m.y = -10;
        if (m.x < -12) m.x = this.viewWidth + 10;
        if (m.x > this.viewWidth + 12) m.x = -10;
      } else if (mapId === 'sunken_temple') {
        // Warm shimmering golden oasis desert breeze
        m.x -= (Math.abs(m.vx) * 1.4 + 26) * dt;
        m.y += Math.sin(this.worldTime + i) * 8 * dt;
        if (m.x < -12) {
          m.x = this.viewWidth + 12;
          m.y = Math.random() * this.viewHeight;
        }
        if (m.x > this.viewWidth + 14) m.x = -10;
        if (m.y < -12) m.y = this.viewHeight + 10;
        if (m.y > this.viewHeight + 12) m.y = -10;
      } else {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < -10) m.x = this.viewWidth + 10;
        if (m.x > this.viewWidth + 12) m.x = -10;
        if (m.y > this.viewHeight + 10) m.y = -10;
        if (m.y < -12) m.y = this.viewHeight + 10;
      }
    }
    for (let i = 0; i < this.drizzleStreaks.length; i++) {
      const r = this.drizzleStreaks[i];
      if (mapId === 'crimson_desert' || mapId === 'sunken_temple') {
        r.x -= r.speed * 1.05 * dt;
        r.y += r.speed * 0.14 * dt;
      } else if (mapId === 'frozen_outpost') {
        r.x -= r.speed * 0.58 * dt;
        r.y += r.speed * 0.62 * dt;
      } else if (
        mapId === 'industrial_foundry' ||
        mapId === 'obsidian_citadel' ||
        mapId === 'meteor_crater'
      ) {
        r.x -= r.speed * 0.18 * dt;
        r.y -= r.speed * 0.45 * dt;
        if (r.y < -24) {
          r.x = Math.random() * (this.viewWidth + 160);
          r.y = this.viewHeight + 16 + Math.random() * 48;
        }
        continue;
      } else {
        r.x -= r.speed * 0.24 * dt;
        r.y += r.speed * dt;
      }
      if (r.y > this.viewHeight + 24 || r.x < -24) {
        r.x = Math.random() * (this.viewWidth + 160);
        r.y = -20 - Math.random() * 60;
      }
    }

    if (this.phase === 'title') {
      // Live World Camera Tour / gentle figure-eight drift around the crossroads
      this.camX = CHUNK_SIZE * 0.5 + Math.sin(this.worldTime * 0.25) * 95;
      this.camY = CHUNK_SIZE * 0.5 + Math.cos(this.worldTime * 0.19) * 58;
      this.ensureSurroundingChunks(this.camX, this.camY, 2);
      // Ambient wander for background zombies on title screen
      for (let i = 0; i < this.zombies.length; i++) {
        const z = this.zombies[i];
        z.angle += Math.sin(this.worldTime + z.id) * 0.6 * dt;
        z.vx = Math.cos(z.angle) * 22;
        z.vy = Math.sin(z.angle) * 22;
        z.x += z.vx * dt;
        z.y += z.vy * dt;
        z.walkDist += 22 * dt;
        z.facing = angleToDirection8(z.angle);
      }
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    // Visual-only timers always tick in real dt (even during hitstop)
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    if (this.player.hurtFlash > 0) this.player.hurtFlash = Math.max(0, this.player.hurtFlash - dt);
    if (this.player.displayHp > this.player.hp) {
      this.player.displayHp = Math.max(
        this.player.hp,
        this.player.displayHp - (this.player.displayHp - this.player.hp) * Math.min(1, dt * 6) - 18 * dt
      );
    } else {
      this.player.displayHp = this.player.hp;
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.activeToast = null;
    }
    if (this.missionToastTimer > 0) {
      this.missionToastTimer -= dt;
      if (this.missionToastTimer <= 0) this.missionToast = null;
    }
    if (this.achievementToastTimer > 0) {
      this.achievementToastTimer -= dt;
      if (this.achievementToastTimer <= 0) this.achievementToast = null;
    }
    if (this.hordeAlertToastTimer > 0) {
      this.hordeAlertToastTimer -= dt;
      if (this.hordeAlertToastTimer <= 0) this.hordeAlertToast = null;
    }
    if (this.hordeToastTimer > 0) {
      this.hordeToastTimer -= dt;
      if (this.hordeToastTimer <= 0) this.hordeToast = null;
    }
    if (this.systemStatusToastTimer > 0) {
      this.systemStatusToastTimer -= dt;
      if (this.systemStatusToastTimer <= 0) this.systemStatusToast = null;
    }

    // Track active survival seconds toward survival milestones & no-damage streak mission
    if (!this.pendingGameOver && !this.isRestingOnRoof && !this.activeHouseInterior) {
      this.survivalSecAccumulator += dt;
      if (this.survivalSecAccumulator >= 1) {
        const whole = Math.floor(this.survivalSecAccumulator);
        this.survivalSecAccumulator -= whole;
        this.pendingSurvivalSeconds += whole;
        const projected = this.achievementsProfile.stats.totalSurvivalSeconds + this.pendingSurvivalSeconds;
        const crossesThreshold = ACHIEVEMENTS_CATALOG.some(
          (spec) =>
            spec.statKey === 'totalSurvivalSeconds' &&
            !this.achievementsProfile.unlockedIds.includes(spec.id) &&
            projected >= spec.target
        );
        if (crossesThreshold || this.pendingSurvivalSeconds >= 5) {
          this.flushSurvivalSeconds(false);
        }
      }

      if (this.continuousMission.kind === 'no_damage_streak') {
        this.noDamageStreakAccum += dt;
        if (this.noDamageStreakAccum >= 1) {
          const whole = Math.floor(this.noDamageStreakAccum);
          this.noDamageStreakAccum -= whole;
          this.noDamageStreakSeconds += whole;
          this.recordMissionEvent({
            type: 'no_damage_second',
            streakSeconds: this.noDamageStreakSeconds,
          });
        }
      }

      this.storageFlushTimer += dt;
      if (this.storageFlushTimer >= 8) {
        this.storageFlushTimer = 0;
        this.flushDeferredPersistence(false);
      }
    }

    // Pause combat safely if a live Roguelike Perk modal is awaiting selection during Extraction mode
    if (this.pendingPerkChoices && this.phase === 'playing') {
      return;
    }

    // Handle defeat beat before showing Game Over modal
    if (this.pendingGameOver) {
      this.defeatDelayTimer -= dt;
      this.updateParticlesAndTexts(dt);
      if (this.defeatDelayTimer <= 0) {
        this.flushSurvivalSeconds(true);
        this.flushDeferredPersistence(true);
        this.pendingGameOver = false;
        const prevBest = this.bestScore;
        this.bestScore = saveBestScore(this.score);
        const ghostRecord: GhostRunRecord = {
          uid: 'local',
          displayName: 'Kişisel Rekor',
          hunterId: this.hunterId,
          mapId: this.activeRunMapId,
          finalScore: Math.round(this.score),
          finalKills: this.kills,
          finalRound: this.round,
          durationSec: Math.max(1, Math.round(this.runElapsedSec)),
          checkpoints: compressGhostCheckpoints([
            ...this.ghostCheckpoints,
            { t: Math.round(this.runElapsedSec), score: Math.round(this.score), kills: this.kills, round: this.round },
          ]),
        };
        this.callbacks.onRunGhostRecorded?.(ghostRecord);
        const curseFx = computeCurseEffects(this.activeCurses);
        const summary: RunSummary = {
          score: this.score,
          bestScore: this.bestScore,
          round: this.round,
          kills: this.kills,
          coins: this.coins,
          chunksDiscovered: this.discoveredChunks.size,
          isNewBest: this.score > prevBest && this.score > 0,
          gameMode: this.gameMode,
          extractedVictory: false,
          weeklyChallengeWeekId:
            this.gameMode === 'weekly_challenge' ? this.activeWeeklyChallenge.weekId : null,
          perksPicked: Object.keys(this.roguelikePerks) as RoguelikePerkId[],
          bossRushVictory: false,
          bossRushElapsedSec: this.bossRushState.active ? Math.round(this.bossRushState.elapsedSec) : undefined,
          bossCoresEarned: this.runBossCoresEarned,
          seasonXpEarned: this.runSeasonXpEarned,
          ghostRecord,
          baseDefenseVictory: false,
          tournamentCupId: this.gameMode === 'tournament' ? this.activeTournamentCup.cupId : null,
          tournamentLeague: this.gameMode === 'tournament' ? resolveLeagueTier(this.score).id : null,
          curseScoreMult: curseFx.scoreMult,
        };
        this.sound.setAdaptiveIntensity(0, false, false);
        this.setPhase('gameover', summary);
        this.pushHudSnapshot();
      }
      return;
    }

    // Handle Boss Defeated victory beat before entering Shop
    if (this.bossVictoryTimer > 0) {
      this.sound.setHordeAlarmActive(false);
      this.bossVictoryTimer -= dt;
      this.updateCoins(dt);
      this.updateParticlesAndTexts(dt);
      if (this.bossVictoryTimer <= 0) {
        this.clearInputs();
        this.recordMissionEvent({
          type: 'round_survived',
          tookDamage: this.tookDamageThisRound,
        });
        this.flushSurvivalSeconds(true);
        this.flushDeferredPersistence(true);
        this.bestScore = saveBestScore(this.score);
        const perkChoices = rollRoguelikePerkChoices(
          this.roguelikePerks,
          this.worldSeed + this.round * 97 + this.kills,
          3
        );
        this.pendingPerkChoices = perkChoices.length > 0 ? perkChoices : null;
        this.setPhase('shop', null);
        this.pushHudSnapshot();
      }
      return;
    }

    // Sim-level hitstop freeze (brief impact punch while shake/flash still tick)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Rooftop Safe-House rest mode: pauses 2-min countdown, gently restores HP + Shield,
    // keeps Combat Drone actively hunting over walls, and supports manual [C] drone piloting!
    if (this.isRestingOnRoof && this.restingBuilding) {
      this.sound.setHordeAlarmActive(false);
      const b = this.restingBuilding;
      const roofCx = b.x + b.w * 0.5;
      const roofCy = b.y + b.h * 0.5;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 10 * dt);
      this.player.displayHp = this.player.hp;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 18 * dt);

      this.rebuildFrameDynamicObstacles();
      this.updateZombies(dt);
      this.updateCorpses(dt);
      this.updateCombatDrone(dt, roofCx, roofCy);
      this.updateProjectiles(dt);
      this.updateCoins(dt);
      this.updateParticlesAndTexts(dt);

      const dr = this.droneRuntime;
      if (this.roofDroneManualControl) {
        this.ensureSurroundingChunks(dr.x, dr.y, 2, true, true);
        const targetCamX = dr.x + Math.cos(dr.aimAngle) * 40;
        const targetCamY = dr.y + Math.sin(dr.aimAngle) * 28;
        const followRate = 1 - Math.exp(-9.5 * dt);
        this.camX += (targetCamX - this.camX) * followRate;
        this.camY += (targetCamY - this.camY) * followRate;
      } else {
        const targetCamX = roofCx;
        const targetCamY = roofCy - 35;
        const followRate = 1 - Math.exp(-6.5 * dt);
        this.camX += (targetCamX - this.camX) * followRate;
        this.camY += (targetCamY - this.camY) * followRate;
      }

      this.hudSyncTimer += dt;
      const hudInterval = this.isMobilePerfMode ? 0.14 : HUD_SYNC_INTERVAL;
      if (this.hudSyncTimer >= hudInterval) {
        this.hudSyncTimer = 0;
        this.pushHudSnapshot();
      }
      return;
    }

    // Countdown 2-minute round timer (Boss Rush bypasses standard 2-min round countdown)
    this.elapsedInRound += dt;
    if (this.gameMode !== 'boss_rush') {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    }
    if (this.gameMode !== 'boss_rush' && this.timeRemaining <= 0) {
      if (this.gameMode === 'extraction' && this.extractionState.active && this.extractionState.phase !== 'extracted') {
        // In Extraction mode, escalate round intensity and award a mid-mission Roguelike Perk choice
        this.round += 1;
        this.persistHighestLevel(this.round);
        this.timeRemaining = this.roundDuration;
        this.elapsedInRound = 0;
        const perkChoices = rollRoguelikePerkChoices(
          this.roguelikePerks,
          this.worldSeed + this.round * 131 + this.kills,
          3
        );
        this.pendingPerkChoices = perkChoices.length > 0 ? perkChoices : null;
        this.sound.playRoundComplete();
        this.pushHudSnapshot();
        return;
      }
      if (this.activeVehicle) {
        this.exitVehicle(false);
      }
      this.clearInputs();
      if (isBossRound(this.round) && !this.bossDefeated) {
        // Survived the full 2 minutes against the Main Boss -> clears the Boss round!
        this.coins += 40;
        this.score += 450;
      }
      this.recordMissionEvent({
        type: 'round_survived',
        tookDamage: this.tookDamageThisRound,
      });
      this.sound.playRoundComplete();
      this.flushSurvivalSeconds(true);
      this.flushDeferredPersistence(true);
      this.bestScore = saveBestScore(this.score);
      const perkChoices = rollRoguelikePerkChoices(
        this.roguelikePerks,
        this.worldSeed + this.round * 97 + this.kills,
        3
      );
      this.pendingPerkChoices = perkChoices.length > 0 ? perkChoices : null;
      this.setPhase('shop', null);
      this.pushHudSnapshot();
      return;
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    this.updatePlayer(dt);
    this.ensureSurroundingChunks(this.player.x, this.player.y, 2, true, true);
    this.updateSafeHouseProximity();
    this.updateVehicleProximity(dt);
    this.updateMaterials(dt);
    this.updateBarricades(dt);
    this.rebuildFrameDynamicObstacles();
    this.updateHordeEvent(dt);
    this.updateSpawning(dt);
    this.updateZombies(dt);
    this.updateAmbientZombieAudio(dt);
    this.updateCorpses(dt);
    this.updateProjectiles(dt);
    this.updateAcidPools(dt);
    this.updateCoins(dt);
    this.updateChests(dt);
    this.updateChronoWatches();
    this.updateBiomeSystems(dt);
    this.updateExpansionSystems(dt);
    this.updateParticlesAndTexts(dt);
    this.updateShellCasings(dt);

    // Continuous speed-modulated V6 engine rumble while driving
    const activeCar = this.activeVehicle;
    this.sound.updateVehicleEngine(
      Boolean(activeCar && !activeCar.depleted && !this.isRestingOnRoof && !this.pendingGameOver),
      activeCar ? Math.min(1, activeCar.speed / 340) : 0,
      activeCar ? activeCar.fuel / Math.max(1, activeCar.maxFuel) : 1
    );

    // Smooth camera follow with subtle aim/velocity lead
    const leadDist = this.activeVehicle ? 64 : 28;
    const leadX = Math.cos(this.player.aimAngle) * leadDist;
    const leadY = Math.sin(this.player.aimAngle) * leadDist;
    const followRate = 1 - Math.exp(-8.5 * dt);
    this.camX += (this.player.x + leadX - this.camX) * followRate;
    this.camY += (this.player.y + leadY - this.camY) * followRate;

    // Throttled HUD update (~7Hz mobile / ~12Hz desktop)
    this.hudSyncTimer += dt;
    const hudInterval = this.isMobilePerfMode ? 0.14 : HUD_SYNC_INTERVAL;
    if (this.hudSyncTimer >= hudInterval) {
      this.hudSyncTimer = 0;
      this.pushHudSnapshot();
    }
  }

  private updateBiomeSystems(dt: number): void {
    // Decay visual chain-lightning / EMP arcs
    for (let i = this.biomeArcs.length - 1; i >= 0; i--) {
      this.biomeArcs[i].life -= dt;
      if (this.biomeArcs[i].life <= 0) {
        this.biomeArcs.splice(i, 1);
      }
    }

    const mapSpec = getGameMapSpec(this.activeRunMapId);
    if (mapSpec.realm !== 'wilderness') {
      this.inHealingSpring = false;
      this.inSwampWater = false;
      this.inCrystalResonance = false;
      this.solarPhase = 'idle';
      return;
    }

    const p = this.player;
    const pCx = worldToChunkCoord(p.x);
    const pCy = worldToChunkCoord(p.y);

    // Tick zone cooldowns in surrounding chunks
    const nearbyZones: BiomeInteractiveZone[] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ch = this.chunks.get(getChunkKey(pCx + dx, pCy + dy));
        if (!ch?.biomeZones) continue;
        for (let i = 0; i < ch.biomeZones.length; i++) {
          const z = ch.biomeZones[i];
          if (z.cooldown > 0) z.cooldown = Math.max(0, z.cooldown - dt);
          nearbyZones.push(z);
        }
      }
    }

    this.inHealingSpring = false;
    this.inSwampWater = false;
    this.inCrystalResonance = false;

    if (mapSpec.biomeSystem === 'spore_bloom') {
      // Ancient Jungle: Turquoise Healing Springs restore HP & Shield smoothly
      for (let i = 0; i < nearbyZones.length; i++) {
        const z = nearbyZones[i];
        if (z.kind !== 'healing_spring') continue;
        if (Math.hypot(p.x - z.x, p.y - z.y) <= z.radius + p.radius) {
          this.inHealingSpring = true;
          break;
        }
      }
      if (this.inHealingSpring && !this.pendingGameOver) {
        const mods = computeBiomeModifiers({ mapId: this.activeRunMapId, inHealingSpring: true });
        if (p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + mods.healingPerSec * dt);
          p.displayHp = Math.max(p.displayHp, p.hp);
        }
        if (p.shield < p.maxShield) {
          p.shield = Math.min(p.maxShield, p.shield + mods.shieldHealPerSec * dt);
        }
        if (Math.random() < dt * 7) {
          this.spawnParticle(
            p.x + (Math.random() - 0.5) * 26,
            p.y + (Math.random() - 0.5) * 16,
            (Math.random() - 0.5) * 14,
            -26 - Math.random() * 18,
            3,
            '#8cfce8',
            0.45,
            0.9
          );
        }
      }
    } else if (mapSpec.biomeSystem === 'bog_tide') {
      // Cursed Swamp: Bog water slow off wooden boardwalks + touchable/shootable Spirit Wisps
      this.inSwampWater = !this.activeVehicle && isPointInSwampBogWater(p.x, p.y, CHUNK_SIZE);
      for (let i = 0; i < nearbyZones.length; i++) {
        const z = nearbyZones[i];
        if (z.kind === 'spirit_wisp' && z.cooldown <= 0) {
          if (Math.hypot(p.x - z.x, p.y - z.y) <= z.radius + p.radius) {
            this.triggerBiomeZoneExplosion(z);
          }
        }
      }
    } else if (mapSpec.biomeSystem === 'solar_curse') {
      // Sunken Temple: 16s Solar Flare cycle (0..9.3 idle, 9.3..11.5 warning, 11.5..16 active)
      const prevPhase = this.solarPhase;
      this.solarCycleTimer = (this.solarCycleTimer + dt) % 16;
      if (this.solarCycleTimer >= 11.5) {
        this.solarPhase = 'active';
      } else if (this.solarCycleTimer >= 9.3) {
        this.solarPhase = 'warning';
      } else {
        this.solarPhase = 'idle';
      }
      if (this.solarPhase === 'active' && prevPhase !== 'active') {
        this.addFloatingText(p.x, p.y - 42, 'GÜNEŞ PATLAMASI! 2× ALTIN + HIZLI ATIŞ', '#ffe678', 1.15);
        this.trauma = Math.min(0.42, this.trauma + 0.16);
      }
      if (this.solarPhase === 'active') {
        for (let i = 0; i < nearbyZones.length; i++) {
          const z = nearbyZones[i];
          if (z.kind !== 'solar_altar') continue;
          const scorchDmg = 45 * dt;
          for (let zi = 0; zi < this.zombies.length; zi++) {
            const zombie = this.zombies[zi];
            if (zombie.aiState === 'ko') continue;
            if (Math.hypot(zombie.x - z.x, zombie.y - z.y) <= z.radius + zombie.radius) {
              this.hitZombie(zombie, scorchDmg, zombie.x - z.x, zombie.y - z.y);
            }
          }
        }
      }
    } else if (mapSpec.biomeSystem === 'crystal_resonance') {
      // Crystal Cavern: Fighting near Resonance Crystals grants +1 Pierce, Chain Lightning & 2x Shield Regen
      for (let i = 0; i < nearbyZones.length; i++) {
        const z = nearbyZones[i];
        if (z.kind !== 'resonance_crystal') continue;
        if (Math.hypot(p.x - z.x, p.y - z.y) <= z.radius + p.radius) {
          this.inCrystalResonance = true;
          break;
        }
      }
    } else if (mapSpec.biomeSystem === 'low_gravity') {
      // Meteor Crater: Touchable / shootable Plasma EMP Rifts!
      for (let i = 0; i < nearbyZones.length; i++) {
        const z = nearbyZones[i];
        if (z.kind === 'plasma_rift' && z.cooldown <= 0) {
          if (Math.hypot(p.x - z.x, p.y - z.y) <= z.radius + p.radius) {
            this.triggerBiomeZoneExplosion(z);
          }
        }
      }
    }
  }

  private triggerBiomeZoneExplosion(zone: BiomeInteractiveZone): void {
    if (zone.cooldown > 0) return;
    const isPlasma = zone.kind === 'plasma_rift';
    zone.cooldown = zone.maxCooldown || (isPlasma ? 18 : 16);
    const blastRadius = isPlasma ? 240 : 205;
    const blastDamage = isPlasma ? 110 : 85;
    const bonusCoins = isPlasma ? 35 : 25;
    const primaryColor = isPlasma ? '#ff70f5' : '#6efcf2';
    const secondaryColor = isPlasma ? '#66f5ff' : '#d8fffa';

    let hitCount = 0;
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.aiState === 'ko') continue;
      const dx = z.x - zone.x;
      const dy = z.y - zone.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= blastRadius + z.radius) {
        hitCount++;
        const pushScale = isPlasma ? 540 : 380;
        this.hitZombie(z, blastDamage, (dx / (dist || 1)) * pushScale, (dy / (dist || 1)) * pushScale);
        if (this.biomeArcs.length < 18) {
          this.biomeArcs.push({
            x1: zone.x,
            y1: zone.y - 10,
            x2: z.x,
            y2: z.y - 8,
            life: 0.28,
            maxLife: 0.28,
            color: primaryColor,
          });
        }
      }
    }

    this.coins += bonusCoins;
    this.burstParticles(
      zone.x,
      zone.y - 10,
      isPlasma ? 34 : 26,
      [primaryColor, secondaryColor, '#ffffff'],
      90,
      isPlasma ? 360 : 280,
      3,
      6.5,
      0.24,
      0.56
    );
    this.trauma = Math.min(0.65, this.trauma + (isPlasma ? 0.36 : 0.26));
    this.addFloatingText(
      zone.x,
      zone.y - 34,
      isPlasma
        ? `PLAZMA EMP! ${hitCount > 0 ? `${hitCount} ZOMBİ · ` : ''}+${bonusCoins} ALTIN`
        : `RUH PATLAMASI! ${hitCount > 0 ? `${hitCount} ZOMBİ · ` : ''}+${bonusCoins} ALTIN`,
      primaryColor,
      1.15
    );
    this.sound.playExplosion();
    triggerHaptic(22, this.vibrationEnabled);
  }

  private updateAmbientZombieAudio(dt: number): void {
    this.ambientGrowlTimer += dt;
    if (this.zombies.length === 0) return;

    const nearby: ZombieEntity[] = [];
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.aiState === 'ko') continue;
      const dist = Math.hypot(z.x - this.player.x, z.y - this.player.y);
      if (dist < 760) {
        nearby.push(z);
      }
    }

    if (shouldTriggerAmbientGrowl(this.ambientGrowlTimer, nearby.length, Math.random())) {
      this.ambientGrowlTimer = 0;
      const z = nearby[Math.floor(Math.random() * nearby.length)];
      const mix = computeSpatialAudioMix(z.x, z.y, this.player.x, this.player.y, 780);
      if (mix.volume > 0.08) {
        this.sound.playZombieAmbientGrowl(z.archetype, z.variant, mix.pan, mix.volume * 0.85);
      }
    }
  }

  private updateShellCasings(dt: number): void {
    for (let i = this.shellCasings.length - 1; i >= 0; i--) {
      const s = this.shellCasings[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shellCasings.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vz -= 420 * dt;
      s.z += s.vz * dt;
      s.rot += s.vrot * dt;

      if (s.z <= 0) {
        s.z = 0;
        if (Math.abs(s.vz) > 36) {
          s.vz = -s.vz * 0.42;
          s.vx *= 0.64;
          s.vy *= 0.64;
          s.vrot *= 0.58;
        } else {
          s.vz = 0;
          s.vx *= Math.pow(0.08, dt);
          s.vy *= Math.pow(0.08, dt);
          s.vrot *= Math.pow(0.05, dt);
        }
      }
    }
  }

  private updateVehicleProximity(dt: number): void {
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.hitFlash > 0) v.hitFlash = Math.max(0, v.hitFlash - dt);
      for (const idStr of Object.keys(v.ramCooldowns)) {
        const id = Number(idStr);
        v.ramCooldowns[id] -= dt;
        if (v.ramCooldowns[id] <= 0) {
          delete v.ramCooldowns[id];
        }
      }
    }

    if (this.activeVehicle || this.isRestingOnRoof) {
      this.nearbyVehicle = null;
      return;
    }

    const p = this.player;
    let best: DrivableVehicle | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.depleted || v.fuel <= 0) continue;
      const d = Math.hypot(p.x - v.x, p.y - v.y);
      if (canEnterVehicle(v.fuel, d, this.isRestingOnRoof) && d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    this.nearbyVehicle = best;
  }

  private spawnCorpseFromZombie(z: ZombieEntity, rammed = false): void {
    if (this.corpses.length >= MAX_CORPSES) {
      this.corpses.shift();
    }
    this.corpses.push({
      id: this.nextEntityId++,
      archetype: z.archetype,
      variant: z.variant,
      facing: z.facing,
      x: z.x,
      y: z.y,
      fallSide: z.flankSign >= 0 ? 1 : -1,
      age: 0,
      solidDuration: z.isBoss ? CORPSE_SOLID_DURATION + 2.5 : CORPSE_SOLID_DURATION,
      fadeDuration: CORPSE_FADE_DURATION,
      isBoss: z.isBoss,
      rammed,
      extraSkinIdx: z.extraSkinIdx,
    });
  }

  private updateCorpses(dt: number): void {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.age += dt;
      if (isCorpseExpired(c.age, c.solidDuration, c.fadeDuration)) {
        this.corpses.splice(i, 1);
      }
    }
  }

  private updateSafeHouseProximity(): void {
    const p = this.player;
    const obs = this.getNearbyObstacles(p.x, p.y);
    let found: RectObstacle | null = null;
    let bestDist = 84;

    for (let i = 0; i < obs.length; i++) {
      const o = obs[i];
      if (o.kind !== 'building' || !o.isSafeHouse) continue;
      const nearestX = Math.max(o.x, Math.min(p.x, o.x + o.w));
      const nearestY = Math.max(o.y, Math.min(p.y, o.y + o.h));
      const d = Math.hypot(p.x - nearestX, p.y - nearestY);
      if (d < bestDist) {
        bestDist = d;
        found = o;
      }
    }

    this.nearbySafeHouse = found;
  }

  private updateMaterials(_dt: number): void {
    const p = this.player;
    for (const list of this.materialPickups.values()) {
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (m.collected) continue;
        const d = Math.hypot(p.x - m.x, p.y - m.y);
        if (d < p.radius + 26) {
          m.collected = true;
          this.materials += m.amount;
          this.score += 35 * m.amount;
          this.sound.playCoin();
          this.addFloatingText(m.x, m.y - 22, `+${m.amount} BARİKAT MALZEMESİ`, '#8de8f5', 1.0);
          this.burstParticles(m.x, m.y, 10, ['#8de8f5', '#c9a06a', '#ffffff'], 45, 130, 2.5, 4.5, 0.18, 0.36);
          this.pushHudSnapshot();
        }
      }
    }
  }

  private updateBarricades(dt: number): void {
    for (let i = this.playerBarricades.length - 1; i >= 0; i--) {
      const b = this.playerBarricades[i];
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
      if (b.hp <= 0) {
        this.burstParticles(
          b.x + b.w * 0.5,
          b.y + b.h * 0.5,
          14,
          ['#8c643f', '#5c4026', '#e8b43c', '#3d454d'],
          55,
          170,
          3,
          5.5,
          0.22,
          0.45
        );
        this.playerBarricades.splice(i, 1);
      }
    }
  }

  private detonateExplosiveBarrel(barrel: ExplosiveBarrel): void {
    if (barrel.exploded) return;
    barrel.exploded = true;

    const blastRadius = 158;
    const blastDamage = 135;

    this.trauma = Math.min(0.95, this.trauma + 0.55);
    this.hitstopTimer = 0.045;
    const blastMix = computeSpatialAudioMix(barrel.x, barrel.y, this.player.x, this.player.y, 950);
    this.sound.playExplosion(blastMix.pan, Math.max(0.42, blastMix.volume));
    triggerHaptic(55, this.vibrationEnabled);
    this.burstParticles(
      barrel.x,
      barrel.y - 8,
      28,
      ['#ff6b2b', '#ffd166', '#d93226', '#2b2d30'],
      85,
      290,
      3.5,
      7.5,
      0.24,
      0.62
    );
    this.addFloatingText(barrel.x, barrel.y - 34, 'PATLAMA!', '#ffae42', 1.25);

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.aiState === 'ko') continue;
      const dx = z.x - barrel.x;
      const dy = z.y - barrel.y;
      const d = Math.hypot(dx, dy);
      if (d <= blastRadius) {
        const nx = d > 1 ? dx / d : 1;
        const ny = d > 1 ? dy / d : 0;
        this.hitZombie(z, blastDamage, nx * 420, ny * 420);
      }
    }

    // Chain-detonate adjacent barrels
    for (const list of this.explosiveBarrels.values()) {
      for (let i = 0; i < list.length; i++) {
        const other = list[i];
        if (!other.exploded && Math.hypot(other.x - barrel.x, other.y - barrel.y) < blastRadius * 0.85) {
          this.detonateExplosiveBarrel(other);
        }
      }
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 8);
    if (p.speedBoostTimer > 0) p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
    if (p.weaponBoostTimer > 0) p.weaponBoostTimer = Math.max(0, p.weaponBoostTimer - dt);
    if (p.protectionTimer > 0) p.protectionTimer = Math.max(0, p.protectionTimer - dt);

    const stats = this.getEffectivePlayerStats(
      p.weaponBoostTimer > 0,
      p.speedBoostTimer > 0
    );
    p.maxHp = stats.maxHp;
    p.maxShield = stats.maxShield;

    // Shield regeneration after brief out-of-combat delay + Hideout Medbay passive HP regen
    const hideoutBonuses = computeHideoutBonuses(this.hideoutState);
    if (hideoutBonuses.passiveHpRegenPerSec > 0 && p.hp < p.maxHp && !this.pendingGameOver) {
      p.hp = Math.min(p.maxHp, p.hp + hideoutBonuses.passiveHpRegenPerSec * dt);
      p.displayHp = Math.max(p.displayHp, p.hp);
    }
    if (p.shieldRegenDelay > 0) {
      p.shieldRegenDelay = Math.max(0, p.shieldRegenDelay - dt);
    } else if (p.shield < p.maxShield) {
      p.shield = Math.min(p.maxShield, p.shield + stats.shieldRegenRate * dt);
    }

    // Movement vector from keyboard + touch joystick
    let mx = this.touchMoveX;
    let my = this.touchMoveY;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) my -= 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) my += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) mx -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) mx += 1;

    // If driving a street car, run vehicle driving, fuel burn, and zombie ramming instead of on-foot movement
    if (this.activeVehicle) {
      this.updateActiveVehicle(dt, mx, my);
      return;
    }

    const mLen = Math.hypot(mx, my);
    if (this.dashState.activeRemaining > 0) {
      p.vx = this.dashState.dirX * stats.moveSpeed * DASH_SPEED_MULT;
      p.vy = this.dashState.dirY * stats.moveSpeed * DASH_SPEED_MULT;
      this.dashTrailFx.push({ x: p.x, y: p.y, life: 0.22, maxLife: 0.22 });
      if (this.dashTrailFx.length > 14) this.dashTrailFx.shift();
    } else if (mLen > 0.01) {
      const scale = mLen > 1 ? 1 / mLen : 1;
      p.vx = mx * scale * stats.moveSpeed;
      p.vy = my * scale * stats.moveSpeed;
    } else {
      p.vx = 0;
      p.vy = 0;
    }

    const nextX = p.x + p.vx * dt;
    const nextY = p.y + p.vy * dt;
    const obstacles = this.getNearbyObstacles(nextX, nextY);
    const parkedCars = this.getVehicleObstacleRects();
    for (let i = 0; i < parkedCars.length; i++) {
      const c = parkedCars[i];
      if (Math.abs(c.x - nextX) < 160 && Math.abs(c.y - nextY) < 160) {
        obstacles.push(c);
      }
    }
    const resolved = resolveCircleObstacles(nextX, nextY, p.radius, obstacles);
    const movedDist = Math.hypot(resolved.x - p.x, resolved.y - p.y);
    const prevWalkDist = p.walkDist;
    p.x = resolved.x;
    p.y = resolved.y;
    p.walkDist += movedDist;

    // Footstep-synced boot dust puffs & asphalt heel strikes on each alternating left/right plant
    const halfStride = getStridePixels('hunter') * 0.5;
    if (movedDist > 0.25 && Math.floor(prevWalkDist / halfStride) !== Math.floor(p.walkDist / halfStride)) {
      const stepIndex = Math.floor(p.walkDist / halfStride);
      const footSide = stepIndex % 2 === 0 ? -5.5 : 5.5;
      this.sound.playFootstep(p.speedBoostTimer > 0);
      this.spawnParticle(
        p.x + footSide,
        p.y + 6,
        -p.vx * 0.14 + (Math.random() - 0.5) * 18,
        -p.vy * 0.14 - 8,
        2.7,
        p.speedBoostTimer > 0 ? '#6ef2b8' : '#7b7467',
        0.24,
        0.84
      );
    }

    // Aiming priority:
    // 1) Twin-stick touch aim if dragging fire stick
    // 2) Auto-aim at nearest zombie when mobile firing or autoFire enabled (respects Auto-Aim Assist setting)
    // 3) Desktop mouse cursor aim
    // 4) Fallback to movement direction
    const aimAssistRange =
      this.mobileControlLayout.autoAimAssist === 'off'
        ? this.isTouchDevice
          ? 0
          : 450
        : this.mobileControlLayout.autoAimAssist === 'strong'
          ? 620
          : 450;
    const nearestZombie = aimAssistRange > 0 ? this.findNearestVisibleZombie(aimAssistRange) : null;

    if (Math.hypot(this.touchAimX, this.touchAimY) > 0.2) {
      p.aimAngle = Math.atan2(this.touchAimY, this.touchAimX);
    } else if ((this.isTouchDevice || this.autoFire) && nearestZombie) {
      p.aimAngle = Math.atan2(nearestZombie.y - p.y, nearestZombie.x - p.x);
    } else if (!this.isTouchDevice && this.hasMouseMoved) {
      const worldMouse = this.screenToWorld(this.mouseClientX, this.mouseClientY);
      p.aimAngle = Math.atan2(worldMouse.y - p.y, worldMouse.x - p.x);
    } else if (mLen > 0.1) {
      p.aimAngle = Math.atan2(p.vy, p.vx);
    }

    p.facing = angleToDirection8(p.aimAngle);

    const wantsFire =
      this.mouseDown ||
      this.touchFiring ||
      this.keysPressed.has('Space') ||
      (this.autoFire && nearestZombie !== null);

    if (wantsFire && p.fireCooldown <= 0) {
      this.firePlayerWeapon(stats);
    }
  }

  private updateActiveVehicle(dt: number, mx: number, my: number): void {
    const v = this.activeVehicle;
    if (!v) return;
    const spec = getVehicleModelSpec(v.variant);
    const vehBonus = computeVehicleUpgradeBonus(this.marketVehicleUpgrades);

    const prevAngle = v.angle;
    const nitroActive = this.vehicleNitroState.activeRemaining > 0;
    const kin = stepVehicleKinematics({
      angle: v.angle,
      vx: v.vx,
      vy: v.vy,
      fuel: v.fuel,
      inputX: mx,
      inputY: my,
      dt,
      maxSpeedMult: spec.speedMult * vehBonus.speedMult * (nitroActive ? VEHICLE_NITRO_SPEED_MULT : 1),
      accelMult: vehBonus.accelMult * (nitroActive ? 1.45 : 1),
      fuelBurnMult: vehBonus.fuelBurnMult,
    });
    v.angle = kin.angle;
    v.vx = kin.vx;
    v.vy = kin.vy;
    v.speed = kin.speed;
    v.fuel = kin.fuel;

    // Smooth visual front-wheel steering angle derived from heading delta
    const deltaAngle = Math.atan2(Math.sin(v.angle - prevAngle), Math.cos(v.angle - prevAngle));
    const targetSteer = dt > 0.0001 ? Math.max(-0.42, Math.min(0.42, (deltaAngle / dt) * 0.14)) : 0;
    this.vehicleSteerVisual += (targetSteer - this.vehicleSteerVisual) * Math.min(1, dt * 12);

    // Roof-mounted 360° Turret Modules (Minigun / Flamer / Tesla Shock Coil)
    const turretMod = VEHICLE_TURRET_MODULES[this.vehicleTurretLoadout.equippedModule] ?? VEHICLE_TURRET_MODULES.minigun;
    if ((spec.hasTurret || vehBonus.unlockTurretAll || this.vehicleTurretLoadout.unlockedModules.length > 0) && !v.depleted) {
      v.turretCooldown = Math.max(0, (v.turretCooldown ?? 0) - dt);
      if (v.turretCooldown <= 0) {
        const allMaxed = hasAllFourUpgradesMaxed(this.upgrades);
        const target = this.findNearestVisibleZombie(Math.max(440, turretMod.range));
        if (target) {
          v.turretCooldown = Math.max(0.09, turretMod.fireInterval * vehBonus.turretFireIntervalMult);
          const a = Math.atan2(target.y - v.y, target.x - v.x);
          const dmg = Math.round(turretMod.baseDamage + this.upgrades.weapon * 4.5 + vehBonus.turretDamageBonus);
          if (turretMod.id === 'shock_coil') {
            // Tesla Shock Coil: chain-lightning zap across up to 3 nearby zombies with stun!
            const hitTargets = this.zombies
              .filter((z) => z.aiState !== 'ko' && Math.hypot(z.x - v.x, z.y - v.y) <= turretMod.range + 40)
              .sort((aZ, bZ) => Math.hypot(aZ.x - v.x, aZ.y - v.y) - Math.hypot(bZ.x - v.x, bZ.y - v.y))
              .slice(0, 3);
            for (const zt of hitTargets) {
              zt.stunTimer = Math.max(zt.stunTimer ?? 0, 0.75);
              this.hitZombie(zt, dmg, 0, 0, true);
              this.biomeArcs.push({
                x1: v.x,
                y1: v.y - 12,
                x2: zt.x,
                y2: zt.y,
                life: 0.18,
                maxLife: 0.18,
                color: '#7BE8FF',
              });
            }
            this.sound.playShot(Math.max(3, this.upgrades.weapon), 'female');
          } else {
            const isFlamer = turretMod.id === 'flamer';
            const life = allMaxed ? 0.85 : isFlamer ? 0.56 : 0.62;
            this.projectiles.push({
              id: this.nextEntityId++,
              fromPlayer: true,
              x: v.x + Math.cos(a) * 18,
              y: v.y - 12 + Math.sin(a) * 18,
              vx: Math.cos(a) * (isFlamer ? 680 : 920),
              vy: Math.sin(a) * (isFlamer ? 680 : 920),
              radius: isFlamer ? 7.5 : 4.5,
              damage: dmg,
              life,
              maxLife: life,
              pierceLeft: 1 + vehBonus.turretExtraPierce,
              hitIds: [],
              color: isFlamer ? '#FF7465' : allMaxed ? '#8af7ff' : '#FFC461',
              splashRadius: isFlamer ? 72 : 0,
              element: isFlamer ? 'fire' : 'standard',
              pierceWalls: allMaxed,
            });
            this.sound.playShot(Math.max(2, this.upgrades.weapon), 'female');
          }
        }
      }
    }

    const nextX = v.x + v.vx * dt;
    const nextY = v.y + v.vy * dt;
    const obs = this.getNearbyObstacles(nextX, nextY);
    for (let i = 0; i < this.playerBarricades.length; i++) {
      const b = this.playerBarricades[i];
      obs.push({
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        kind: 'barricade',
        variant: 0,
        roofTone: 0,
        floors: 1,
      });
    }
    const otherCars = this.getVehicleObstacleRects(v.id);
    for (let i = 0; i < otherCars.length; i++) {
      const c = otherCars[i];
      if (Math.abs(c.x - nextX) < 180 && Math.abs(c.y - nextY) < 180) {
        obs.push(c);
      }
    }

    const resolved = resolveCircleObstacles(nextX, nextY, 22, obs);
    if (resolved.collided) {
      // Smooth wall sliding + sparks when scraping a curb at speed (reinforced chassis retains more glide)
      const dx = resolved.x - nextX;
      const dy = resolved.y - nextY;
      if (Math.abs(dx) > 0.1) v.vx *= vehBonus.wallBounceDamp;
      if (Math.abs(dy) > 0.1) v.vy *= vehBonus.wallBounceDamp;
      if (v.speed > 170) {
        this.trauma = Math.min(0.6, this.trauma + 0.08);
        this.burstParticles(
          resolved.x + Math.cos(v.angle) * 28,
          resolved.y + Math.sin(v.angle) * 28,
          6,
          ['#ffd166', '#ff8c42', '#cfd5db'],
          55,
          155,
          2,
          4,
          0.12,
          0.26
        );
      }
    }

    v.x = resolved.x;
    v.y = resolved.y;
    v.speed = Math.hypot(v.vx, v.vy);

    // Sync player coordinates with vehicle cabin
    this.player.x = v.x;
    this.player.y = v.y;
    this.player.vx = v.vx;
    this.player.vy = v.vy;
    this.player.aimAngle = v.angle;
    this.player.facing = angleToDirection8(v.angle);

    // Exhaust smoke & tire dust while driving
    if (kin.isDriving && Math.random() < dt * 22) {
      const tailX = v.x - Math.cos(v.angle) * 38;
      const tailY = v.y - Math.sin(v.angle) * 38;
      this.spawnParticle(
        tailX + (Math.random() - 0.5) * 10,
        tailY + (Math.random() - 0.5) * 8,
        -v.vx * 0.18 + (Math.random() - 0.5) * 28,
        -v.vy * 0.18 - 10,
        v.fuel < 25 ? 4.8 : 3.4,
        v.fuel < 25 ? '#4a4643' : '#7a7d82',
        0.34,
        0.88
      );
    }

    // Ram zombies on impact while moving above ramming speed!
    if (v.speed >= VEHICLE_RAM_MIN_SPEED) {
      const fwdX = Math.cos(v.angle);
      const fwdY = Math.sin(v.angle);
      for (let i = 0; i < this.zombies.length; i++) {
        const z = this.zombies[i];
        if (z.aiState === 'ko') continue;
        if ((v.ramCooldowns[z.id] ?? 0) > 0) continue;

        // Check both center and front bumper contact circles for responsive ramming
        const frontX = v.x + fwdX * 22;
        const frontY = v.y + fwdY * 22;
        const hitR = z.radius + 26 + spec.ramRadiusBonus + vehBonus.ramRadiusBonus;
        const dCenter = Math.hypot(z.x - v.x, z.y - v.y);
        const dFront = Math.hypot(z.x - frontX, z.y - frontY);
        if (dCenter <= hitR || dFront <= hitR) {
          const ram = computeVehicleRamDamage(v.speed, Boolean(z.isBoss), z.maxHp, {
            bossDamageMult: vehBonus.bossRamDamageMult,
            fuelCostMult: vehBonus.ramFuelCostMult,
          });
          if (!ram.canRam) continue;

          v.ramCooldowns[z.id] = z.isBoss ? 0.72 : 0.28;
          v.hitFlash = 0.08;
          v.fuel = Math.max(0, v.fuel - ram.fuelCost);

          // Launch zombie violently outward from the front bumper
          const sideSign = ((z.x - v.x) * -fwdY + (z.y - v.y) * fwdX) >= 0 ? 1 : -1;
          const pushX = (fwdX * 0.8 + -fwdY * sideSign * 0.55) * ram.knockbackSpeed;
          const pushY = (fwdY * 0.8 + fwdX * sideSign * 0.55) * ram.knockbackSpeed;

          const nitroMult = this.vehicleNitroState.activeRemaining > 0 ? VEHICLE_NITRO_RAM_MULT : 1;
          this.hitZombie(z, Math.round(ram.damage * nitroMult), pushX, pushY, true);
          const ramMix = computeSpatialAudioMix(z.x, z.y, v.x, v.y, 700);
          this.sound.playVehicleRam(ramMix.pan);
          this.trauma = Math.min(0.85, this.trauma + (z.isBoss ? 0.34 : 0.16));
          this.hitstopTimer = Math.max(this.hitstopTimer, z.isBoss ? 0.045 : 0.022);

          if (z.isBoss) {
            // Heavy rebound when ramming the giant Boss
            v.vx *= -0.35;
            v.vy *= -0.35;
          } else {
            // Slight momentum drag per zombie plowed (improved by Reinforced Chassis upgrade)
            v.vx *= vehBonus.ramMomentumKeep;
            v.vy *= vehBonus.ramMomentumKeep;
          }
        }
      }

      // Ramming explosive barrels detonates them safely (chassis shields the driver)
      for (const list of this.explosiveBarrels.values()) {
        for (let i = 0; i < list.length; i++) {
          const barrel = list[i];
          if (barrel.exploded) continue;
          if (Math.hypot(barrel.x - v.x, barrel.y - v.y) < 38) {
            this.detonateExplosiveBarrel(barrel);
          }
        }
      }
    }

    // When fuel runs dry, stop car and safely eject hunter
    if (kin.outOfFuel || v.fuel <= 0) {
      this.exitVehicle(true);
    }
  }

  private findNearestVisibleZombie(maxRange: number): ZombieEntity | null {
    const originX = this.player.x;
    const originY = this.player.y;
    const wallPierceMastery = hasAllFourUpgradesMaxed(this.upgrades);
    const effectiveRange = wallPierceMastery ? Math.max(maxRange, 640) : maxRange;
    const nearbyObstacles = wallPierceMastery ? null : this.getNearbyObstacles(originX, originY);
    let best: ZombieEntity | null = null;
    let bestDistSq = effectiveRange * effectiveRange;
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.aiState === 'ko') continue;
      const dx = z.x - originX;
      const dy = z.y - originY;
      const dSq = dx * dx + dy * dy;
      if (dSq >= bestDistSq) continue;
      // With 4/4 Mastery Gift, shots pierce all objects so targeting ignores wall/building occlusion.
      if (
        nearbyObstacles &&
        (!hasClearLineOfSight(originX, originY, z.x, z.y, nearbyObstacles, 3) ||
          !hasClearLineOfSight(originX, originY - 6, z.x, z.y, nearbyObstacles, 3))
      ) {
        continue;
      }
      bestDistSq = dSq;
      best = z;
    }
    return best;
  }

  private firePlayerWeapon(
    stats: ReturnType<GameEngine['getEffectivePlayerStats']>
  ): void {
    const p = this.player;
    p.fireCooldown = stats.fireInterval;
    p.recoil = 1;

    const holdSpec = getWeaponHandHoldSpec(this.equippedWeaponId);
    const muzzleOffset = holdSpec.muzzleDist;
    const mx = p.x + Math.cos(p.aimAngle) * muzzleOffset;
    const my = p.y - 6 + Math.sin(p.aimAngle) * muzzleOffset;
    this.muzzleX = mx;
    this.muzzleY = my;
    this.muzzleFlashTimer = 0.055;

    const allMaxed = hasAllFourUpgradesMaxed(this.upgrades);
    const bulletLife = allMaxed ? 1.05 : 0.78;
    const rogueMods = computeRoguelikeModifiers(this.roguelikePerks);
    const attSpec = getWeaponAttachmentSpec(this.weaponModLoadout.equippedAttachment);
    const railActive =
      this.activeSkill.skillId === 'rail_barrage' && this.activeSkill.activeRemaining > 0;
    this.shotsFiredCounter += 1;
    const storyBonuses = computeStoryGearBonuses(this.storyState);
    const guaranteedCrit =
      rogueMods.critEveryN > 0 && this.shotsFiredCounter % rogueMods.critEveryN === 0;
    const isCrit =
      guaranteedCrit || Math.random() < attSpec.critChanceBonus + storyBonuses.critChanceBonus;
    if (isCrit && rogueMods.critShieldRestore > 0) {
      p.shield = Math.min(p.maxShield, p.shield + rogueMods.critShieldRestore);
    }
    const shotDamage = isCrit
      ? Math.round(stats.damage * Math.max(1.55, rogueMods.critDamageMult))
      : stats.damage;
    const armorIgnoreFrac = railActive
      ? 1
      : Math.min(0.95, rogueMods.armorIgnoreFrac);

    const curseFx = computeCurseEffects(this.activeCurses);
    const dualBarrels = this.dualWieldLoadout.dualWieldActive && !curseFx.singleWeaponLocked;
    const barrelOffsets = dualBarrels ? [-9, 9] : [0];
    const perpX = -Math.sin(p.aimAngle);
    const perpY = Math.cos(p.aimAngle);

    const count = stats.pellets;
    for (let bIdx = 0; bIdx < barrelOffsets.length; bIdx++) {
      const lat = barrelOffsets[bIdx];
      const bx = mx + perpX * lat;
      const by = my + perpY * lat;
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0 : i / (count - 1) - 0.5;
        const jitter = (Math.random() - 0.5) * 0.04;
        const angle = p.aimAngle + t * stats.spreadRad + jitter;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: bx,
          y: by,
          vx: Math.cos(angle) * stats.bulletSpeed,
          vy: Math.sin(angle) * stats.bulletSpeed,
          radius: isCrit
            ? Math.max(5.5, stats.splashRadius > 0 ? 7.5 : 5.5)
            : stats.splashRadius > 0
              ? 7
              : this.upgrades.weapon >= 5
                ? 5
                : 4,
          damage: shotDamage,
          life: bulletLife,
          maxLife: bulletLife,
          pierceLeft: stats.pierce,
          hitIds: [],
          color: isCrit ? '#FFC461' : p.weaponBoostTimer > 0 ? '#ffcf56' : stats.bulletColor,
          splashRadius: stats.splashRadius,
          pierceWalls: allMaxed,
          element: this.weaponModLoadout.equippedElement,
          isCrit,
          armorIgnoreFrac,
        });
      }
    }

    // Muzzle sparks + per-weapon distinct bouncing ejected shell casing
    for (let i = 0; i < 6; i++) {
      const a = p.aimAngle + (Math.random() - 0.5) * 0.65;
      const sp = 140 + Math.random() * 200;
      this.spawnParticle(mx, my, Math.cos(a) * sp, Math.sin(a) * sp, 2.8, '#ffbd4a', 0.12, 0.85);
    }
    const casingSpec = getWeaponCasingSpec(this.equippedWeaponId);
    const sideAngle = p.aimAngle + Math.PI * 0.55 + (Math.random() - 0.5) * 0.35;
    const ejectSpeed =
      casingSpec.ejectSpeedMin +
      Math.random() * (casingSpec.ejectSpeedMax - casingSpec.ejectSpeedMin);
    if (this.shellCasings.length >= MAX_SHELL_CASINGS) {
      this.shellCasings.shift();
    }
    const ejectX = p.x + Math.cos(p.aimAngle) * 10;
    const ejectY = p.y - 3 + Math.sin(p.aimAngle) * 6;
    this.shellCasings.push({
      x: ejectX,
      y: ejectY,
      z: 16,
      vx: Math.cos(sideAngle) * ejectSpeed,
      vy: Math.sin(sideAngle) * ejectSpeed,
      vz: 85 + Math.random() * 45,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() > 0.5 ? 1 : -1) * (casingSpec.spinSpeed * (0.75 + Math.random() * 0.5)),
      life: 3.1,
      maxLife: 3.1,
      weaponId: this.equippedWeaponId,
    });

    // Extra ejection smoke puff for heavy/flare/40mm launcher shells
    if (casingSpec.smokePuff) {
      for (let i = 0; i < 4; i++) {
        this.spawnParticle(
          ejectX,
          ejectY - 4,
          Math.cos(sideAngle) * (25 + Math.random() * 28),
          Math.sin(sideAngle) * (25 + Math.random() * 28) - 18,
          4.5 + Math.random() * 2.5,
          '#c9c4ba',
          0.35,
          0.86
        );
      }
    }

    this.trauma = Math.min(0.45, this.trauma + 0.08 + this.upgrades.weapon * 0.01);
    this.sound.playShot(this.upgrades.weapon, this.hunterId);
    this.fireHaptic(10);
  }

  // ---- Dynamic Off-Screen Zombie Spawning ----
  private updateSpawning(dt: number): void {
    const hordeActive = this.hordeState.phase === 'active';
    const mapSpec = getGameMapSpec(this.activeRunMapId);
    const spawnPreset = getZombieSpawnRatePreset(this.zombieSpawnRate);
    const survivalProgress =
      hordeActive && this.hordeState.totalPhaseDuration > 0
        ? Math.max(0, Math.min(1, 1 - this.hordeState.timer / this.hordeState.totalPhaseDuration))
        : 0;
    const diff = applyHordeDifficulty(
      this.getEffectiveWaveDifficulty(this.elapsedInRound),
      hordeActive,
      {
        mapOrder: mapSpec.order,
        waveNumber: this.hordeState.waveNumber,
        survivalProgress,
      }
    );

    // Count active (non-KO) zombies and cull zombies that wandered extremely far away
    // so new zombies always respawn ahead of the player as they explore the infinite city
    let activeCount = 0;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const d = Math.hypot(z.x - this.player.x, z.y - this.player.y);
      if (d > 1180 && !z.isBoss) {
        this.zombies.splice(i, 1);
        continue;
      }
      if (z.aiState !== 'ko') activeCount++;
    }

    const effectiveCap = isBossRound(this.round)
      ? Math.max(hordeActive ? 14 : 6, Math.round(diff.maxActiveZombies * (hordeActive ? 0.85 : 0.65)))
      : diff.maxActiveZombies;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && activeCount < effectiveCap) {
      this.spawnTimer = diff.spawnInterval * (0.85 + Math.random() * 0.35);
      const mapBatch = computeMapSpawnBatch(mapSpec, activeCount, Math.random());
      const scaledBatch = Math.max(1, Math.min(5, Math.round(mapBatch * spawnPreset.burstMult)));
      const hordeExtra = mapSpec.order >= 3 ? 2 : 1;
      const batch = hordeActive
        ? Math.min(6, Math.max(scaledBatch + hordeExtra, Math.min(4, effectiveCap - activeCount)))
        : Math.min(scaledBatch, Math.max(1, effectiveCap - activeCount));
      for (let b = 0; b < batch; b++) {
        this.spawnZombieOffscreen(diff);
      }
    }
  }

  private spawnZombieOffscreen(diff: ReturnType<typeof computeWaveDifficulty>): void {
    const minDist = Math.max(this.viewWidth, this.viewHeight) * 0.52 + 80;
    const maxDist = minDist + 220;

    // Slight bias toward the player's movement direction so unexplored streets feel dangerous
    const moveAngle =
      Math.hypot(this.player.vx, this.player.vy) > 20
        ? Math.atan2(this.player.vy, this.player.vx)
        : Math.random() * Math.PI * 2;

    for (let attempt = 0; attempt < 8; attempt++) {
      const angle =
        attempt < 4
          ? moveAngle + (Math.random() - 0.5) * Math.PI * 1.35
          : Math.random() * Math.PI * 2;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const sx = this.player.x + Math.cos(angle) * dist;
      const sy = this.player.y + Math.sin(angle) * dist;

      this.ensureSurroundingChunks(sx, sy, 1);
      const obs = this.getNearbyObstacles(sx, sy);
      if (!pointCollidesWithObstacles(sx, sy, 22, obs)) {
        const chunk = this.chunks.get(getChunkKey(worldToChunkCoord(sx), worldToChunkCoord(sy)));
        const weights = chunk
          ? getDistrictArchetypeWeights(diff.weights, chunk.district)
          : diff.weights;
        const arch = pickZombieArchetype(weights, Math.random());
        this.spawnZombieAt(sx, sy, arch, diff.hpScale, diff.speedScale);
        return;
      }
    }
  }

  private spawnZombieAt(
    x: number,
    y: number,
    archetype: ZombieArchetype,
    _hpScale: number,
    speedScale: number,
    variant?: ZombieGender
  ): ZombieEntity {
    const spec = getZombieArchetypeSpec(archetype);
    const mapSpec = getGameMapSpec(this.activeRunMapId);
    const baseMaxHp = computeZombieMaxHp(this.round, archetype, this.upgrades, this.hunterId);
    const baseDamage = Math.round(spec.baseDamage * (1 + (this.round - 1) * 0.12));
    const scaled = scaleZombieStatsForMap(
      archetype,
      baseMaxHp,
      spec.baseSpeed * speedScale,
      baseDamage,
      spec.coinDrop,
      spec.scoreValue,
      mapSpec
    );
    const chosenVariant: ZombieGender = variant ?? (Math.random() < 0.5 ? 'female' : 'male');

    // Mix all 10 extra zombie visuals (female: 0,2,4,6,8; male: 1,3,5,7,9) with classic sheets
    let extraSkinIdx = -1;
    if (Math.random() < 0.78) {
      if (archetype === 'brute') {
        const pool = chosenVariant === 'male' ? [1, 7, 9] : [0, 4, 6];
        extraSkinIdx = pool[Math.floor(Math.random() * pool.length)];
      } else if (archetype === 'runner') {
        const pool = chosenVariant === 'male' ? [7, 5, 3] : [8, 0, 6];
        extraSkinIdx = pool[Math.floor(Math.random() * pool.length)];
      } else if (archetype === 'boss') {
        const pool = [1, 7, 9];
        extraSkinIdx = pool[Math.floor(Math.random() * pool.length)];
      } else {
        const pool = chosenVariant === 'female' ? [0, 2, 4, 6, 8] : [1, 3, 5, 7, 9];
        extraSkinIdx = pool[Math.floor(Math.random() * pool.length)];
      }
    }

    const entity: ZombieEntity = {
      id: this.nextEntityId++,
      archetype,
      variant: chosenVariant,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: spec.radius,
      hp: scaled.maxHp,
      maxHp: scaled.maxHp,
      armor: spec.armor,
      knockbackResist: spec.knockbackResist,
      speed: scaled.speed,
      damage: scaled.damage,
      scoreValue: scaled.scoreValue,
      coinDrop: scaled.coinDrop,
      facing: 'S',
      angle: Math.atan2(this.player.y - y, this.player.x - x),
      walkDist: 0,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      aiState: 'chase',
      aiTimer: 0,
      chargeDirX: 0,
      chargeDirY: 0,
      flankSign: Math.random() < 0.5 ? 1 : -1,
      koTimer: 0,
      hasAttackToken: false,
      isBoss: archetype === 'boss',
      bossAttackKind: archetype === 'boss' ? 'charge' : undefined,
      bossSpecialCooldown: archetype === 'boss' ? 2.6 : undefined,
      extraSkinIdx,
    };
    this.zombies.push(entity);
    return entity;
  }

  // ---- 4-Archetype Zombie AI + Telegraph + Attack Token Pool ----
  private updateZombies(dt: number): void {
    let activeTokens = 0;
    for (let i = 0; i < this.zombies.length; i++) {
      if (this.zombies[i].hasAttackToken) activeTokens++;
    }

    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);

      // KO topple animation -> leaves a fading grounded corpse remnant on the pavement
      if (z.aiState === 'ko') {
        z.koTimer -= dt;
        z.x += z.knockVx * dt;
        z.y += z.knockVy * dt;
        z.knockVx *= Math.pow(0.06, dt);
        z.knockVy *= Math.pow(0.06, dt);
        if (z.koTimer <= 0) {
          this.spawnCorpseFromZombie(z);
          this.zombies.splice(i, 1);
        }
        continue;
      }

      const dx = this.player.x - z.x;
      const dy = this.player.y - z.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;

      // Apply decaying knockback
      z.knockVx *= Math.pow(0.02, dt);
      z.knockVy *= Math.pow(0.02, dt);

      if (this.isRestingOnRoof) {
        // While hunter rests safely on a Safe-House roof, zombies mill around below without attacking
        const targetX = this.restingBuilding
          ? this.restingBuilding.x + this.restingBuilding.w * 0.5
          : this.player.x;
        const targetY = this.restingBuilding
          ? this.restingBuilding.y + this.restingBuilding.h + 36
          : this.player.y;
        const rdx = targetX - z.x;
        const rdy = targetY - z.y;
        const rDist = Math.hypot(rdx, rdy) || 1;
        const wander = rDist > 90 ? 0.55 : 0.15;
        z.vx = (rdx / rDist) * z.speed * wander;
        z.vy = (rdy / rDist) * z.speed * wander;
        z.angle = Math.atan2(rdy, rdx);
        z.facing = angleToDirection8(z.angle);
        const nextX = z.x + z.vx * dt;
        const nextY = z.y + z.vy * dt;
        const obs = this.getZombieObstacles(nextX, nextY);
        const res = resolveCircleObstacles(nextX, nextY, z.radius, obs);
        z.walkDist += Math.hypot(res.x - z.x, res.y - z.y);
        z.x = res.x;
        z.y = res.y;
        continue;
      }

      // Elemental Burn DoT, Frost Chill, EMP Stun & Biome Boss Phase 2 Enrage
      if (z.burnTimer && z.burnTimer > 0) {
        z.burnTimer = Math.max(0, z.burnTimer - dt);
        const burnTick = (z.burnDps ?? 18) * dt;
        if (burnTick > 0) {
          this.hitZombie(z, burnTick, 0, 0, false, 0.35);
          if (Math.random() < dt * 7) {
            this.spawnParticle(
              z.x + (Math.random() - 0.5) * 14,
              z.y - 12,
              (Math.random() - 0.5) * 24,
              -36 - Math.random() * 24,
              2.8,
              Math.random() < 0.5 ? '#FF7465' : '#FFC461',
              0.28,
              0.9
            );
          }
          if ((z.aiState as string) === 'ko') continue;
        }
      }
      if (z.chillTimer && z.chillTimer > 0) {
        z.chillTimer = Math.max(0, z.chillTimer - dt);
        if (z.chillTimer <= 0) z.chillFrac = 0;
      }
      if (z.stunTimer && z.stunTimer > 0) {
        z.stunTimer = Math.max(0, z.stunTimer - dt);
        z.vx = 0;
        z.vy = 0;
        if (Math.random() < dt * 6) {
          this.spawnParticle(
            z.x + (Math.random() - 0.5) * 16,
            z.y - 14,
            (Math.random() - 0.5) * 32,
            (Math.random() - 0.5) * 32,
            2.4,
            '#7BE8FF',
            0.2,
            0.85
          );
        }
        continue;
      }
      if (z.isBoss && !z.bossEnraged && isBossInEnragePhase(z.hp, z.maxHp)) {
        const biomeBoss = getBiomeBossSpec(this.activeRunMapId);
        z.bossEnraged = true;
        z.speed *= biomeBoss.enrageSpeedBonus;
        z.bossBaseCooldown = (z.bossBaseCooldown ?? 2.6) * biomeBoss.enrageCooldownMult;
        z.bossSpecialCooldown = 0.6;
        this.trauma = Math.min(0.85, this.trauma + 0.4);
        this.burstParticles(
          z.x,
          z.y,
          32,
          [biomeBoss.enrageAuraHex, biomeBoss.accentHex, '#ffffff'],
          90,
          300,
          3.5,
          7,
          0.26,
          0.65
        );
        this.addFloatingText(
          z.x,
          z.y - 54,
          `${biomeBoss.enrageTitleTr}!`,
          biomeBoss.enrageAuraHex,
          1.34
        );
        this.pushHudSnapshot();
      }

      if (z.aiState === 'windup') {
        z.aiTimer -= dt;
        z.vx = 0;
        z.vy = 0;
        if (z.archetype !== 'brute' && !(z.isBoss && z.bossAttackKind === 'charge')) {
          z.angle = Math.atan2(dy, dx);
          z.facing = angleToDirection8(z.angle);
        }
        if (z.aiTimer <= 0) {
          if (z.isBoss) {
            if (z.bossAttackKind === 'acid_nova') {
              // Radial biome boss volley (6-way normal, 10-way in Phase 2 Enrage!)
              const rays = z.bossEnraged ? 10 : 6;
              const projColor = z.bossBiomeAccent ?? '#ff5296';
              for (let k = 0; k < rays; k++) {
                const a = z.angle + (k * Math.PI * 2) / rays;
                this.projectiles.push({
                  id: this.nextEntityId++,
                  fromPlayer: false,
                  x: z.x + Math.cos(a) * 26,
                  y: z.y - 8 + Math.sin(a) * 26,
                  vx: Math.cos(a) * (z.bossEnraged ? 355 : 315),
                  vy: Math.sin(a) * (z.bossEnraged ? 355 : 315),
                  radius: 8.5,
                  damage: Math.round(z.damage * 0.72),
                  life: 1.4,
                  maxLife: 1.4,
                  pierceLeft: 0,
                  hitIds: [],
                  color: projColor,
                });
              }
              this.burstParticles(z.x, z.y, 18, [projColor, '#7be04a', '#ffd166'], 70, 220, 3, 6, 0.2, 0.5);
              z.aiState = 'recover';
              z.aiTimer = z.bossEnraged ? 0.58 : 0.78;
              z.bossSpecialCooldown = (z.bossBaseCooldown ?? 2.6) * 1.05;
            } else if (z.bossAttackKind === 'slam') {
              // Ground-shaking seismic AoE shockwave (wider radius in Phase 2 Enrage)
              this.trauma = Math.min(0.85, this.trauma + 0.42);
              const slamRadius = z.bossEnraged ? 172 : 138;
              this.skillWaveFx.push({
                x: z.x,
                y: z.y,
                radius: 26,
                maxRadius: slamRadius,
                color: z.bossBiomeAccent ?? '#FF7465',
                life: 0.36,
                maxLife: 0.36,
              });
              this.burstParticles(
                z.x,
                z.y,
                26,
                [z.bossBiomeAccent ?? '#ff3d8b', '#ff8c42', '#ffd166', '#ffffff'],
                110,
                310,
                3.5,
                6.5,
                0.24,
                0.55
              );
              if (dist < slamRadius + this.player.radius) {
                this.damagePlayer(Math.round(z.damage * 1.15), z.x, z.y, z);
              }
              z.aiState = 'recover';
              z.aiTimer = z.bossEnraged ? 0.6 : 0.8;
              z.bossSpecialCooldown = (z.bossBaseCooldown ?? 2.6) * 0.95;
            } else {
              z.aiState = 'attack';
              z.aiTimer = 0.54;
              z.bossSpecialCooldown = (z.bossBaseCooldown ?? 2.6) * 1.1;
            }
          } else if (z.archetype === 'brute') {
            z.aiState = 'attack';
            z.aiTimer = 0.48; // heavy charge burst
          } else if (z.archetype === 'spitter') {
            this.fireSpitterAcid(z, nx, ny);
            z.aiState = 'recover';
            z.aiTimer = 1.05;
            if (z.hasAttackToken) {
              z.hasAttackToken = false;
              activeTokens--;
            }
          } else {
            z.aiState = 'attack';
            z.chargeDirX = nx;
            z.chargeDirY = ny;
            z.aiTimer = 0.16; // melee lunge active window
          }
        }
      } else if (z.aiState === 'attack') {
        z.aiTimer -= dt;
        const burstSpeed = z.isBoss
          ? z.speed * 3.85
          : z.archetype === 'brute'
            ? z.speed * 3.4
            : z.speed * 2.1;
        z.vx = z.chargeDirX * burstSpeed;
        z.vy = z.chargeDirY * burstSpeed;

        // Check melee hit against hunter
        if (dist < z.radius + this.player.radius + 10) {
          this.damagePlayer(z.damage, z.x, z.y, z);
          z.aiState = 'recover';
          z.aiTimer = z.isBoss ? 0.9 : 0.65;
          if (z.hasAttackToken) {
            z.hasAttackToken = false;
            activeTokens--;
          }
        } else if (z.aiTimer <= 0) {
          z.aiState = 'recover';
          z.aiTimer = z.isBoss || z.archetype === 'brute' ? 0.85 : 0.45;
          if (z.hasAttackToken) {
            z.hasAttackToken = false;
            activeTokens--;
          }
        }
      } else if (z.aiState === 'recover') {
        z.aiTimer -= dt;
        z.vx = 0;
        z.vy = 0;
        if (z.aiTimer <= 0) {
          z.aiState = 'chase';
        }
      } else {
        // ---- CHASE / MOVEMENT POLICY BY ARCHETYPE ----
        let moveX = nx;
        let moveY = ny;

        if (z.isBoss) {
          // Main Boss: volcanic ember trail + 3 rotating telegraphed signature attacks
          if (Math.random() < dt * 10) {
            this.spawnParticle(
              z.x + (Math.random() - 0.5) * 26,
              z.y - 10,
              (Math.random() - 0.5) * 35,
              -30 - Math.random() * 40,
              3.2,
              Math.random() < 0.5 ? '#ff3d8b' : '#ff9944',
              0.42,
              0.92
            );
          }
          z.bossSpecialCooldown = Math.max(0, (z.bossSpecialCooldown ?? 2.5) - dt);
          if (z.bossSpecialCooldown <= 0 && dist < 440) {
            z.aiState = 'windup';
            if (dist < 150) {
              z.bossAttackKind = 'slam';
              z.aiTimer = 0.64;
            } else if (dist > 235 && Math.random() < 0.52) {
              z.bossAttackKind = 'acid_nova';
              z.aiTimer = 0.6;
            } else {
              z.bossAttackKind = 'charge';
              z.aiTimer = 0.66;
              z.chargeDirX = nx;
              z.chargeDirY = ny;
              z.angle = Math.atan2(ny, nx);
              z.facing = angleToDirection8(z.angle);
            }
            const bossMix = computeSpatialAudioMix(z.x, z.y, this.player.x, this.player.y, 900);
            this.sound.playTelegraphWarning('boss', z.variant, bossMix.pan, Math.max(0.55, bossMix.volume));
          }
        } else if (z.archetype === 'runner') {
          // Fast flanking sprinter: weaves aggressively & leaves crimson dust sparks
          const flankBlend = dist > 110 ? 0.52 * z.flankSign : 0;
          moveX = nx - ny * flankBlend;
          moveY = ny + nx * flankBlend;
          const len = Math.hypot(moveX, moveY) || 1;
          moveX /= len;
          moveY /= len;

          if (Math.random() < dt * 11) {
            this.spawnParticle(
              z.x - moveX * 10,
              z.y + 4,
              -moveX * 28 + (Math.random() - 0.5) * 18,
              -moveY * 28 + (Math.random() - 0.5) * 18,
              2.6,
              '#ff5272',
              0.24,
              0.88
            );
          }

          if (dist < 68 && activeTokens < MAX_ATTACK_TOKENS) {
            z.aiState = 'windup';
            z.aiTimer = 0.25;
            z.hasAttackToken = true;
            activeTokens++;
            const rMix = computeSpatialAudioMix(z.x, z.y, this.player.x, this.player.y);
            this.sound.playTelegraphWarning('runner', z.variant, rMix.pan, Math.max(0.45, rMix.volume));
          }
        } else if (z.archetype === 'spitter') {
          // Ranged kiter policy: keep 175-335px distance and lob toxic acid globs
          if (dist < 175) {
            moveX = -nx;
            moveY = -ny;
          } else if (dist <= 335) {
            // Strafe around hunter
            moveX = -ny * z.flankSign * 0.6;
            moveY = nx * z.flankSign * 0.6;
            if (activeTokens < MAX_ATTACK_TOKENS) {
              z.aiState = 'windup';
              z.aiTimer = 0.52;
              z.hasAttackToken = true;
              activeTokens++;
              const sMix = computeSpatialAudioMix(z.x, z.y, this.player.x, this.player.y);
              this.sound.playTelegraphWarning('spitter', z.variant, sMix.pan, Math.max(0.42, sMix.volume));
            }
          }
        } else if (z.archetype === 'brute') {
          // Heavy marcher -> telegraphed line-of-sight charge when within 230px
          if (dist < 225 && dist > 55 && activeTokens < MAX_ATTACK_TOKENS) {
            z.aiState = 'windup';
            z.aiTimer = 0.58;
            z.chargeDirX = nx;
            z.chargeDirY = ny;
            z.angle = Math.atan2(ny, nx);
            z.facing = angleToDirection8(z.angle);
            z.hasAttackToken = true;
            activeTokens++;
            const bMix = computeSpatialAudioMix(z.x, z.y, this.player.x, this.player.y);
            this.sound.playTelegraphWarning('brute', z.variant, bMix.pan, Math.max(0.5, bMix.volume));
          } else if (dist <= 55 && activeTokens < MAX_ATTACK_TOKENS) {
            z.aiState = 'windup';
            z.aiTimer = 0.36;
            z.chargeDirX = nx;
            z.chargeDirY = ny;
            z.hasAttackToken = true;
            activeTokens++;
            const bMix = computeSpatialAudioMix(z.x, z.y, this.player.x, this.player.y);
            this.sound.playTelegraphWarning('brute', z.variant, bMix.pan, Math.max(0.5, bMix.volume));
          }
        } else {
          // Walker: relentless direct pursuit + telegraphed close swipe
          if (dist < 56 && activeTokens < MAX_ATTACK_TOKENS) {
            z.aiState = 'windup';
            z.aiTimer = 0.34;
            z.hasAttackToken = true;
            activeTokens++;
            const wMix = computeSpatialAudioMix(z.x, z.y, this.player.x, this.player.y);
            this.sound.playTelegraphWarning('walker', z.variant, wMix.pan, Math.max(0.4, wMix.volume));
          }
        }

        // Soft separation from neighboring zombies so hordes spread organically
        let sepX = 0;
        let sepY = 0;
        if (!this.isMobilePerfMode || dist < 620) {
          for (let j = 0; j < this.zombies.length; j++) {
            if (i === j) continue;
            const other = this.zombies[j];
            if (other.aiState === 'ko') continue;
            const minSep = z.radius + other.radius + 6;
            const sdx = z.x - other.x;
            if (sdx >= minSep || sdx <= -minSep) continue;
            const sdy = z.y - other.y;
            if (sdy >= minSep || sdy <= -minSep) continue;
            const sDistSq = sdx * sdx + sdy * sdy;
            if (sDistSq > 0.1 && sDistSq < minSep * minSep) {
              const sDist = Math.sqrt(sDistSq);
              const push = (minSep - sDist) / minSep;
              sepX += (sdx / sDist) * push;
              sepY += (sdy / sDist) * push;
            }
          }
        }

        const swampSlowMult =
          this.activeRunMapId === 'cursed_swamp' && isPointInSwampBogWater(z.x, z.y, CHUNK_SIZE)
            ? 0.72
            : 1;
        const chillMult = z.chillTimer && z.chillTimer > 0 ? Math.max(0.35, 1 - (z.chillFrac ?? 0.35)) : 1;
        z.vx = (moveX + sepX * 0.9) * z.speed * swampSlowMult * chillMult;
        z.vy = (moveY + sepY * 0.9) * z.speed * swampSlowMult * chillMult;
        z.angle = Math.atan2(dy, dx);
        z.facing = angleToDirection8(z.angle);
      }

      const nextX = z.x + (z.vx + z.knockVx) * dt;
      const nextY = z.y + (z.vy + z.knockVy) * dt;
      const obs = this.getZombieObstacles(nextX, nextY);
      const res = resolveCircleObstacles(nextX, nextY, z.radius, obs);
      const stepDx = res.x - z.x;
      const stepDy = res.y - z.y;
      const step = Math.sqrt(stepDx * stepDx + stepDy * stepDy);
      z.x = res.x;
      z.y = res.y;
      z.walkDist += step;

      // Zombies blocked by hunter-placed barricades chew through them over time
      for (let bIdx = 0; bIdx < this.playerBarricades.length; bIdx++) {
        const bar = this.playerBarricades[bIdx];
        const nearX = Math.max(bar.x, Math.min(z.x, bar.x + bar.w));
        const nearY = Math.max(bar.y, Math.min(z.y, bar.y + bar.h));
        const bdx = z.x - nearX;
        const bdy = z.y - nearY;
        const chewR = z.radius + 9;
        if (bdx * bdx + bdy * bdy < chewR * chewR) {
          bar.hp -= z.damage * dt * 1.35;
          bar.hitFlash = 0.09;
          if (Math.random() < dt * 5) {
            this.spawnParticle(
              nearX,
              nearY - 6,
              (Math.random() - 0.5) * 90,
              (Math.random() - 0.5) * 90,
              3,
              '#a67b4b',
              0.24,
              0.88
            );
          }
        }
      }

      // Brute & Boss charge slam shockwave on hitting obstacles
      if ((z.archetype === 'brute' || z.isBoss) && z.aiState === 'attack' && res.collided) {
        this.burstParticles(
          z.x,
          z.y,
          z.isBoss ? 18 : 10,
          z.isBoss ? ['#ff3d8b', '#ff8c42', '#ffd166'] : ['#f28c28', '#8c7e6d', '#d6b87c'],
          60,
          190,
          3,
          6,
          0.18,
          0.45
        );
        this.trauma = Math.min(0.65, this.trauma + (z.isBoss ? 0.26 : 0.12));
        z.aiState = 'recover';
        z.aiTimer = 0.9;
        if (z.hasAttackToken) {
          z.hasAttackToken = false;
          activeTokens--;
        }
      }

      // Contact shove/damage if crowding directly onto player
      if (z.aiState === 'chase' && dist < z.radius + this.player.radius - 2) {
        this.damagePlayer(Math.round(z.damage * 0.7), z.x, z.y, z);
      }
    }
  }

  private fireSpitterAcid(z: ZombieEntity, nx: number, ny: number): void {
    const speed = 325;
    // Slight predictive lead against moving hunter
    const leadX = this.player.x + this.player.vx * 0.22 - z.x;
    const leadY = this.player.y + this.player.vy * 0.22 - z.y;
    const len = Math.hypot(leadX, leadY) || 1;
    const dirX = len > 40 ? leadX / len : nx;
    const dirY = len > 40 ? leadY / len : ny;

    this.projectiles.push({
      id: this.nextEntityId++,
      fromPlayer: false,
      x: z.x + dirX * 16,
      y: z.y - 6 + dirY * 16,
      vx: dirX * speed,
      vy: dirY * speed,
      radius: 7.5,
      damage: z.damage,
      life: 1.35,
      maxLife: 1.35,
      pierceLeft: 0,
      hitIds: [],
      color: '#7be04a',
    });
  }

  private spawnAcidPool(x: number, y: number, damage: number): void {
    if (this.acidPools.length > 14) {
      this.acidPools.shift();
    }
    this.acidPools.push({
      id: this.nextEntityId++,
      x,
      y,
      radius: 34,
      life: 3.6,
      maxLife: 3.6,
      tickTimer: 0.15,
      damage: Math.max(4, Math.round(damage * 0.45)),
    });
    this.burstParticles(x, y, 8, ['#7be04a', '#48992a', '#d7ff99'], 40, 120, 2.5, 4.5, 0.16, 0.36);
  }

  private updateAcidPools(dt: number): void {
    for (let i = this.acidPools.length - 1; i >= 0; i--) {
      const pool = this.acidPools[i];
      pool.life -= dt;
      if (pool.life <= 0) {
        this.acidPools.splice(i, 1);
        continue;
      }

      if (Math.random() < dt * 4) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * pool.radius * 0.75;
        this.spawnParticle(
          pool.x + Math.cos(a) * r,
          pool.y + Math.sin(a) * r,
          0,
          -18,
          2.2,
          '#9df765',
          0.32,
          0.95
        );
      }

      pool.tickTimer -= dt;
      if (pool.tickTimer <= 0) {
        const d = Math.hypot(this.player.x - pool.x, this.player.y - pool.y);
        if (d < pool.radius + this.player.radius * 0.4) {
          this.damagePlayer(pool.damage, pool.x, pool.y);
          pool.tickTimer = 0.75;
        }
      }
    }
  }

  private damagePlayer(amount: number, srcX: number, srcY: number, attacker?: ZombieEntity): void {
    const p = this.player;
    if (p.invulnTimer > 0 || this.pendingGameOver || this.isRestingOnRoof || this.bossVictoryTimer > 0) return;
    // Steel car cabin shields the hunter from zombie bites & acid while driving
    if (this.activeVehicle) return;
    // Dash invulnerability i-frames & Demir's Juggernaut Charge
    if (this.dashState.activeRemaining > 0) return;
    if (this.activeSkill.skillId === 'juggernaut_charge' && this.activeSkill.activeRemaining > 0) return;

    const stats = this.getEffectivePlayerStats(
      p.weaponBoostTimer > 0,
      p.speedBoostTimer > 0
    );
    const vehicleArmor = 0;
    const totalReduction = Math.min(
      0.82,
      stats.passiveDamageReduction + (p.protectionTimer > 0 ? 0.6 : 0) + vehicleArmor
    );
    const res = applyDamageToPlayer(p.hp, p.shield, amount, totalReduction);
    if (res.hpDamage > 0 || res.absorbedByShield > 0) {
      this.tookDamageThisRound = true;
      this.noDamageStreakSeconds = 0;
      this.noDamageStreakAccum = 0;
      if (this.continuousMission.kind === 'no_damage_streak') {
        this.recordMissionEvent({ type: 'no_damage_reset' });
      }
      this.fieldBountyState = recordFieldBountyProgress(this.fieldBountyState, 'player_damaged').next;
    }
    p.hp = res.hp;
    p.shield = res.shield;
    p.shieldRegenDelay = 4.2;
    p.invulnTimer = 0.58;
    p.hurtFlash = 0.22;

    // Post-Round-7 Bite Lifesteal: zombies heal for half of the hunter's lost HP
    if (attacker && attacker.aiState !== 'ko' && res.hpDamage > 0 && this.round > MAX_SHOTS_SCALING_ROUND) {
      const siphon = applyZombieBiteLifesteal(attacker.hp, attacker.maxHp, res.hpDamage, this.round);
      if (siphon.healed > 0) {
        attacker.hp = siphon.hp;
        this.addFloatingText(attacker.x, attacker.y - 34, `+${siphon.healed} CAN`, '#ff6b7a', 1.04);
        this.burstParticles(
          attacker.x,
          attacker.y - 10,
          10,
          ['#ff4d6d', '#6bf28d', '#ff99ac'],
          45,
          140,
          2.5,
          4.5,
          0.22,
          0.44
        );
      }
    }

    if (!this.activeVehicle) {
      const pushAngle = Math.atan2(p.y - srcY, p.x - srcX);
      const pushX = p.x + Math.cos(pushAngle) * 14;
      const pushY = p.y + Math.sin(pushAngle) * 14;
      const resolved = resolveCircleObstacles(pushX, pushY, p.radius, this.getNearbyObstacles(pushX, pushY));
      p.x = resolved.x;
      p.y = resolved.y;
    }

    const shieldOnly = res.hpDamage === 0 && res.absorbedByShield > 0;
    this.sound.playPlayerHurt(shieldOnly);
    triggerHaptic(shieldOnly ? 22 : 45, this.vibrationEnabled);
    this.trauma = Math.min(1, this.trauma + (shieldOnly ? 0.28 : 0.55));
    this.hitstopTimer = shieldOnly ? 0.025 : 0.045;

    this.burstParticles(
      p.x,
      p.y - 8,
      shieldOnly ? 10 : 14,
      p.protectionTimer > 0
        ? ['#6ef2ff', '#a5f8ff', '#ffffff']
        : shieldOnly
          ? ['#5eb0f5', '#a5d8ff', '#ffffff']
          : ['#c93232', '#8f1c1c', '#f2a154'],
      70,
      200,
      2.5,
      5,
      0.18,
      0.4
    );

    if (res.hpDamage > 0) {
      this.addFloatingText(p.x, p.y - 32, `-${Math.round(res.hpDamage)}`, '#f25757', 1.1);
    } else if (res.absorbedByShield > 0) {
      this.addFloatingText(p.x, p.y - 32, `KALKAN -${Math.round(res.absorbedByShield)}`, '#6bb8ff', 0.95);
    }

    if (res.dead) {
      if (this.activeVehicle) {
        this.exitVehicle(false);
      }
      const prevLives = this.lives;
      const lifeRes = resolvePlayerDeathLife(this.lives);
      this.lives = lifeRes.nextLives;
      if (lifeRes.revived && prevLives > MAX_LIVES && this.marketExtraLives > 0) {
        this.marketExtraLives = Math.max(0, this.marketExtraLives - 1);
        this.callbacks.onExtraLifeConsumed?.();
      }
      if (lifeRes.revived) {
        // Second-Wind Revival: consume 1 life, restore full HP/Shield, 3s invulnerability, and shockwave nearby threats
        p.hp = p.maxHp;
        p.displayHp = p.maxHp;
        p.shield = p.maxShield;
        p.invulnTimer = 3.0;
        p.hurtFlash = 0;

        for (let i = this.acidPools.length - 1; i >= 0; i--) {
          if (Math.hypot(this.acidPools[i].x - p.x, this.acidPools[i].y - p.y) < 300) {
            this.acidPools.splice(i, 1);
          }
        }
        for (let i = 0; i < this.zombies.length; i++) {
          const z = this.zombies[i];
          if (z.aiState === 'ko') continue;
          const d = Math.hypot(z.x - p.x, z.y - p.y);
          if (d < 280) {
            const ang = Math.atan2(z.y - p.y, z.x - p.x);
            z.knockVx = Math.cos(ang) * 460;
            z.knockVy = Math.sin(ang) * 460;
            if (!z.isBoss && d < 140) {
              z.aiState = 'ko';
              z.koTimer = 0.25;
              z.hasAttackToken = false;
            }
          }
        }

        this.burstParticles(
          p.x,
          p.y - 6,
          28,
          ['#ffd166', '#6bf2c8', '#ffffff', '#ff9e44'],
          95,
          290,
          3.5,
          6.5,
          0.26,
          0.62
        );
        this.trauma = 0.62;
        this.hitstopTimer = 0.06;
        this.sound.playChestOpen();
        this.addFloatingText(
          p.x,
          p.y - 44,
          `CAN HAKKI KULLANILDI! (${this.lives} KALDI)`,
          '#ffd166',
          1.22
        );
        this.activeToast = {
          id: this.nextToastId++,
          type: 'health',
          title: `Can Hakkı Kullanıldı! (${this.lives}/${this.maxLivesForRun})`,
          detail: 'Can ve kalkan yenilendi · 3sn dokunulmazlık aktif!',
        };
        this.toastTimer = 3.5;
      } else if (
        this.coopRoomCode &&
        this.coopTeammates.some((m) => !m.downed && m.hp > 0) &&
        this.coopDownedRemaining <= 0
      ) {
        // Co-Op Downed State: teammates have 20s to run close and press [E] to revive!
        this.coopDownedRemaining = COOP_DOWNED_DURATION_SEC;
        p.hp = 1;
        p.displayHp = 1;
        p.invulnTimer = 1.2;
        this.addFloatingText(p.x, p.y - 46, 'YERE DÜŞTÜN! TAKIMDAN YARDIM BEKLENİYOR (20s)', '#FF7465', 1.22);
        this.callbacks.onCoopSyncTick?.({
          x: p.x,
          y: p.y,
          aimAngle: p.aimAngle,
          hp: 0,
          maxHp: p.maxHp,
          downed: true,
          kills: this.kills,
          score: Math.round(this.score),
        });
      } else {
        this.pendingGameOver = true;
        this.defeatDelayTimer = 0.55;
        this.clearInputs();
        this.sound.playGameOver();
      }
    }

    this.pushHudSnapshot();
  }

  // ---- Projectiles ----
  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.life <= 0) {
        if (!b.fromPlayer) {
          this.spawnAcidPool(b.x, b.y, b.damage);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      // Wall impact check (skipped for player wall-piercing mastery projectiles)
      if (!(b.fromPlayer && b.pierceWalls)) {
        const obs = this.getNearbyObstacles(b.x, b.y);
        if (pointCollidesWithObstacles(b.x, b.y, b.radius, obs)) {
          if (!b.fromPlayer) {
            this.spawnAcidPool(b.x, b.y, b.damage);
          } else {
            if (b.splashRadius && b.splashRadius > 0) {
              this.detonateSplashShell(b.x, b.y, b.splashRadius, b.damage);
            } else {
              this.burstParticles(b.x, b.y, 5, ['#d6b87c', '#7a756c', '#e8a248'], 40, 140, 2, 3.5, 0.1, 0.25);
            }
          }
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (b.fromPlayer) {
        // Check explosive fuel barrel shot-to-detonate
        let hitBarrel = false;
        for (const list of this.explosiveBarrels.values()) {
          for (let j = 0; j < list.length; j++) {
            const barrel = list[j];
            if (barrel.exploded) continue;
            if (Math.hypot(b.x - barrel.x, b.y - barrel.y) < barrel.radius + b.radius + 8) {
              this.detonateExplosiveBarrel(barrel);
              this.projectiles.splice(i, 1);
              b.life = 0;
              hitBarrel = true;
              break;
            }
          }
          if (hitBarrel) break;
        }
        if (b.life <= 0) continue;

        // Check surprise chest shot-to-open
        for (const chest of this.chests.values()) {
          if (chest.opened) continue;
          if (Math.hypot(b.x - chest.x, b.y - chest.y) < 24) {
            this.openSurpriseChest(chest);
            this.projectiles.splice(i, 1);
            b.life = 0;
            break;
          }
        }
        if (b.life <= 0) continue;

        // Check shootable interactive biome zones (Cursed Swamp Spirit Wisps & Meteor Crater Plasma EMP Rifts)
        if (this.activeRunMapId === 'cursed_swamp' || this.activeRunMapId === 'meteor_crater') {
          const bChunk = this.chunks.get(getChunkKey(worldToChunkCoord(b.x), worldToChunkCoord(b.y)));
          if (bChunk?.biomeZones) {
            let triggeredZone = false;
            for (let zi = 0; zi < bChunk.biomeZones.length; zi++) {
              const bz = bChunk.biomeZones[zi];
              if (bz.cooldown > 0) continue;
              if (bz.kind !== 'spirit_wisp' && bz.kind !== 'plasma_rift') continue;
              if (Math.hypot(b.x - bz.x, b.y - bz.y) <= Math.max(26, bz.radius * 0.72) + b.radius) {
                this.triggerBiomeZoneExplosion(bz);
                this.projectiles.splice(i, 1);
                b.life = 0;
                triggeredZone = true;
                break;
              }
            }
            if (triggeredZone || b.life <= 0) continue;
          }
        }

        // Check zombie hits
        let destroyed = false;
        for (let zIdx = 0; zIdx < this.zombies.length; zIdx++) {
          const z = this.zombies[zIdx];
          if (z.aiState === 'ko' || b.hitIds.includes(z.id)) continue;

          const hitDist = z.radius + b.radius + 5;
          const dx = b.x - z.x;
          const dy = b.y - (z.y - 6);
          if (dx * dx + dy * dy <= hitDist * hitDist) {
            b.hitIds.push(z.id);
            if (b.splashRadius && b.splashRadius > 0) {
              this.detonateSplashShell(b.x, b.y, b.splashRadius, b.damage);
              destroyed = true;
              break;
            }
            this.hitZombie(z, b.damage, b.vx, b.vy, false, b.armorIgnoreFrac ?? 0);
            // Weapon Elemental Mods & Roguelike Elemental Perks (Fire burn, Ice slow, Electric chain)
            const rogueModsHit = computeRoguelikeModifiers(this.roguelikePerks);
            if (b.element === 'fire' || rogueModsHit.burnDps > 0) {
              const elSpec = getWeaponElementSpec('fire');
              z.burnTimer = Math.max(z.burnTimer ?? 0, 3.0);
              z.burnDps = Math.max(z.burnDps ?? 0, (b.element === 'fire' ? elSpec.burnDps : 0) + rogueModsHit.burnDps);
            }
            if (b.element === 'ice' || rogueModsHit.cryoSlowFrac > 0) {
              const elSpec = getWeaponElementSpec('ice');
              z.chillTimer = Math.max(z.chillTimer ?? 0, 2.8);
              z.chillFrac = Math.min(0.65, Math.max(z.chillFrac ?? 0, b.element === 'ice' ? elSpec.slowFrac : 0, rogueModsHit.cryoSlowFrac));
            }
            const shouldChain =
              (this.activeRunMapId === 'crystal_cavern' && this.inCrystalResonance) ||
              b.element === 'electric' ||
              (rogueModsHit.chainLightningChance > 0 && Math.random() < rogueModsHit.chainLightningChance);
            if (shouldChain) {
              const maxJumps = Math.max(
                1,
                (b.element === 'electric' ? 2 : 0) + rogueModsHit.chainLightningJumps
              );
              let fromX = z.x;
              let fromY = z.y;
              const visited = new Set<number>([z.id]);
              for (let jJump = 0; jJump < Math.min(3, maxJumps); jJump++) {
                let chainTarget: ZombieEntity | null = null;
                let bestDistSq = 165 * 165;
                for (let cz = 0; cz < this.zombies.length; cz++) {
                  const cand = this.zombies[cz];
                  if (visited.has(cand.id) || cand.aiState === 'ko') continue;
                  const dSq = (cand.x - fromX) ** 2 + (cand.y - fromY) ** 2;
                  if (dSq < bestDistSq) {
                    bestDistSq = dSq;
                    chainTarget = cand;
                  }
                }
                if (!chainTarget) break;
                visited.add(chainTarget.id);
                this.hitZombie(
                  chainTarget,
                  Math.max(6, Math.round(b.damage * 0.45)),
                  chainTarget.x - fromX,
                  chainTarget.y - fromY
                );
                if (this.biomeArcs.length < 24) {
                  this.biomeArcs.push({
                    x1: fromX,
                    y1: fromY - 10,
                    x2: chainTarget.x,
                    y2: chainTarget.y - 10,
                    life: 0.18,
                    maxLife: 0.18,
                    color: '#78f4ff',
                  });
                }
                fromX = chainTarget.x;
                fromY = chainTarget.y;
              }
            }
            if (b.pierceLeft > 0) {
              b.pierceLeft--;
            } else {
              destroyed = true;
              break;
            }
          }
        }
        if (destroyed) {
          this.projectiles.splice(i, 1);
        }
      } else {
        // Enemy acid projectile vs Hunter
        const d = Math.hypot(b.x - this.player.x, b.y - (this.player.y - 6));
        if (d < this.player.radius + b.radius) {
          this.damagePlayer(b.damage, b.x, b.y);
          this.spawnAcidPool(b.x, b.y, b.damage);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private hitZombie(
    z: ZombieEntity,
    damage: number,
    bvx: number,
    bvy: number,
    fromVehicleRam = false,
    armorIgnoreFrac = 0
  ): void {
    const bestiaryEntryId: BestiaryEntryId = z.isBoss
      ? (`boss_${this.activeRunMapId}` as BestiaryEntryId)
      : (z.archetype as BestiaryEntryId);
    const bestiaryDmg = computeBestiaryDamageMultiplier(
      this.bestiaryState,
      bestiaryEntryId,
      this.weaponModLoadout.equippedElement
    );
    const boostedDamage = Math.round(damage * bestiaryDmg.totalMult);
    if (bestiaryDmg.weaknessTriggered && (z.isBoss || z.archetype === 'brute') && Math.random() < 0.28) {
      this.addFloatingText(z.x, z.y - 34, 'ZAYIF NOKTA +30%', '#66D9C3', 0.96);
    }
    const baseArmor = fromVehicleRam && !z.isBoss ? 0 : z.armor;
    const effectiveArmor = baseArmor * Math.max(0, 1 - Math.max(0, Math.min(1, armorIgnoreFrac)));
    const dmgRes = applyDamageToZombie(z.hp, boostedDamage, effectiveArmor);
    z.hp = dmgRes.hp;
    z.hitFlash = 0.08;

    const rogueMods = computeRoguelikeModifiers(this.roguelikePerks);
    const bLen = Math.hypot(bvx, bvy) || 1;
    const biomeKbMult = this.activeRunMapId === 'meteor_crater' ? 2.1 : 1;
    const kb =
      (fromVehicleRam ? 320 : 195) *
      biomeKbMult *
      rogueMods.knockbackMult *
      (fromVehicleRam && !z.isBoss ? 1 : z.knockbackResist);
    z.knockVx += (bvx / bLen) * kb;
    z.knockVy += (bvy / bLen) * kb;

    this.burstParticles(
      z.x,
      z.y - 10,
      fromVehicleRam ? 12 : 6,
      z.archetype === 'spitter'
        ? ['#7be04a', '#3c6e26', '#26331c']
        : z.archetype === 'brute'
          ? ['#f2b35e', '#9e2424', '#c95b3c']
          : ['#9e2424', '#631414', '#c95b3c'],
      60,
      fromVehicleRam ? 240 : 190,
      2.5,
      fromVehicleRam ? 5.5 : 4.5,
      0.16,
      0.38
    );

    if (dmgRes.killed) {
      // Zombie killed -> KO topple transition into grounded corpse remnant + coins + score!
      z.aiState = 'ko';
      z.koTimer = fromVehicleRam ? 0.28 : 0.34;
      z.hasAttackToken = false;
      z.knockVx = (bvx / bLen) * (fromVehicleRam ? 360 : 220);
      z.knockVy = (bvy / bLen) * (fromVehicleRam ? 360 : 220);

      this.kills += 1;
      this.roundKills += 1;
      if (this.hordeState.phase === 'active') {
        this.hordeKillsDuringWave += 1;
      }
      this.combo += 1;
      this.comboTimer = 3.2;

      this.recordMissionEvent({
        type: 'zombie_killed',
        archetype: z.archetype,
        hunterId: this.hunterId,
        fromVehicleRam,
        combo: this.combo,
      });
      this.recordAchievementDelta({
        killsDelta: 1,
        bossKillsDelta: z.isBoss ? 1 : 0,
        vehicleKillsDelta: fromVehicleRam ? 1 : 0,
      });

      const weatherMult = this.weatherState.scoreBonusMult;
      const weeklyMult =
        this.gameMode === 'weekly_challenge' ? this.activeWeeklyChallenge.scoreBonusMult : 1;
      const hideoutScoreMult = computeHideoutBonuses(this.hideoutState).scoreMult;
      const radMult =
        this.worldEventState.activeEvent?.kind === 'radiation_zone' &&
        Math.hypot(
          this.player.x - this.worldEventState.activeEvent.x,
          this.player.y - this.worldEventState.activeEvent.y
        ) <= this.worldEventState.activeEvent.radius
          ? 2
          : 1;
      const curseFx = computeCurseEffects(this.activeCurses);
      const gainedScore = Math.round(
        calculateKillScore(z.scoreValue, this.combo) *
          weatherMult *
          weeklyMult *
          hideoutScoreMult *
          radMult *
          curseFx.scoreMult
      );
      this.score += gainedScore;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
      }
      // Bestiary kill tracking + Season XP award + Story & Field Bounty progress
      this.callbacks.onBestiaryKill?.(bestiaryEntryId);
      this.callbacks.onStoryProgress?.('zombies_slain', 1);
      if (z.isBoss) {
        this.callbacks.onStoryProgress?.('bosses_defeated', 1);
        if (curseFx.bonusBossCores > 0) {
          this.runBossCoresEarned += curseFx.bonusBossCores;
          this.callbacks.onBossCoreEarned?.(curseFx.bonusBossCores);
        }
      }
      // Field Bounty live kill progress
      const bountyEvents: Array<'melee_kill' | 'any_kill' | 'vehicle_or_blast_kill' | 'elemental_or_crit_kill'> = ['any_kill'];
      if (this.lastDamageSourceWasMelee) bountyEvents.push('melee_kill');
      if (fromVehicleRam) bountyEvents.push('vehicle_or_blast_kill');
      if (this.weaponModLoadout.equippedElement !== 'standard' || z.burnTimer || z.chillTimer || z.stunTimer) {
        bountyEvents.push('elemental_or_crit_kill');
      }
      for (const bEvt of bountyEvents) {
        const bRes = recordFieldBountyProgress(this.fieldBountyState, bEvt, 1);
        this.fieldBountyState = bRes.next;
        if (bRes.justCompleted) {
          this.grantFieldBountyReward(bRes.justCompleted);
        }
      }
      const killSeasonXp = z.isBoss ? 120 : z.archetype === 'brute' ? 18 : 8;
      this.runSeasonXpEarned += killSeasonXp;
      this.callbacks.onSeasonXpEarned?.(killSeasonXp);

      // Roguelike Vampiric Rounds heal on kill
      if (rogueMods.vampiricHealOnKill > 0 && !this.pendingGameOver && this.player.hp < this.player.maxHp) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + rogueMods.vampiricHealOnKill);
        this.player.displayHp = Math.max(this.player.displayHp, this.player.hp);
      }

      // Roguelike Corpse Detonation AoE explosion on kill
      if (rogueMods.corpseExplodeDamage > 0) {
        this.skillWaveFx.push({
          x: z.x,
          y: z.y,
          radius: 12,
          maxRadius: rogueMods.corpseExplodeRadius,
          color: '#FF7465',
          life: 0.24,
          maxLife: 0.24,
        });
        for (let ei = 0; ei < this.zombies.length; ei++) {
          const other = this.zombies[ei];
          if (other.id === z.id || other.aiState === 'ko') continue;
          const edx = other.x - z.x;
          const edy = other.y - z.y;
          const ed = Math.hypot(edx, edy);
          if (ed <= rogueMods.corpseExplodeRadius) {
            this.hitZombie(other, rogueMods.corpseExplodeDamage, edx, edy);
          }
        }
      }

      // Drop collectible coins (doubled during Sunken Temple Solar Flare, boosted by Vehicle Chassis upgrade on ram kills)
      const solarGoldMult =
        this.activeRunMapId === 'sunken_temple' && this.solarPhase === 'active' ? 2 : 1;
      const ramGoldMult = fromVehicleRam
        ? computeVehicleUpgradeBonus(this.marketVehicleUpgrades).vehicleKillCoinMult
        : 1;
      const coinCount = z.isBoss ? 8 : z.archetype === 'brute' ? 3 : z.archetype === 'spitter' ? 2 : 1;
      const valueEach = Math.max(2, Math.round((z.coinDrop * solarGoldMult * ramGoldMult) / coinCount));
      const autoMagnetize = Boolean(z.isBoss) || hasAllFourUpgradesMaxed(this.upgrades);
      for (let c = 0; c < coinCount; c++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 55 + Math.random() * (z.isBoss ? 120 : 65);
        this.coinPickups.push({
          id: this.nextEntityId++,
          x: z.x,
          y: z.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          value: valueEach,
          age: 0,
          magnetized: autoMagnetize,
        });
      }

      // Ancient Jungle Essence: 30% chance on zombie kill to release nature heal (+3 HP when injured)
      if (
        this.activeRunMapId === 'ancient_jungle' &&
        !this.pendingGameOver &&
        this.player.hp < this.player.maxHp &&
        Math.random() < 0.3
      ) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 3);
        this.player.displayHp = Math.max(this.player.displayHp, this.player.hp);
        this.addFloatingText(z.x, z.y - 24, '+3 DOĞA ŞİFASI', '#7efce0', 0.88);
      }

      // Rare Chrono Watch drop from slain Boss (45%) or Armored Brute (6%)
      if ((z.isBoss && Math.random() < 0.45) || (z.archetype === 'brute' && Math.random() < 0.06)) {
        const dropKey = `drop_${z.id}`;
        this.chronoWatches.set(dropKey, {
          id: dropKey,
          x: z.x + 12,
          y: z.y + 8,
          chunkKey: dropKey,
          collected: false,
          pulsePhase: Math.random() * 6.28,
        });
      }

      this.burstParticles(
        z.x,
        z.y - 8,
        z.isBoss ? 40 : 16,
        z.isBoss
          ? ['#ff3d8b', '#ffd166', '#ff8c42', '#ffffff']
          : z.archetype === 'spitter'
            ? ['#7be04a', '#48992a', '#2c4a1d', '#d7ff99']
            : ['#a82424', '#591212', '#3a4236', '#d69747'],
        75,
        z.isBoss ? 340 : 250,
        3,
        z.isBoss ? 8 : 6,
        0.22,
        z.isBoss ? 0.8 : 0.48
      );

      const spec = getZombieArchetypeSpec(z.archetype);
      const killLabel = z.isBoss
        ? `ANA BOSS YOK EDİLDİ! +${gainedScore}`
        : z.archetype === 'walker'
          ? this.combo >= 3
            ? `+${gainedScore} x${this.combo}`
            : `+${gainedScore}`
          : `${spec.label.toUpperCase()} +${gainedScore}`;

      this.addFloatingText(
        z.x,
        z.y - 26,
        killLabel,
        z.isBoss
          ? '#ffd166'
          : z.archetype === 'walker'
            ? this.combo >= 3
              ? '#f7c95c'
              : '#ede6d8'
            : spec.accentColor,
        z.isBoss ? 1.38 : z.archetype === 'brute' ? 1.15 : this.combo >= 3 ? 1.08 : 0.96
      );

      const zAudioMix = computeSpatialAudioMix(z.x, z.y, this.player.x, this.player.y, 820);
      if (z.isBoss) {
        this.runBossCoresEarned += 1;
        this.callbacks.onBossCoreEarned?.(1);
        this.hitstopTimer = 0.08;
        this.trauma = 0.9;
        this.sound.playZombieKill('boss', z.variant, zAudioMix.pan, 1);
        this.sound.playRoundComplete();

        if (this.gameMode === 'boss_rush' && this.bossRushState.active) {
          const rushAdv = advanceBossRushOnKill(this.bossRushState);
          this.bossRushState = rushAdv.state;
          if (rushAdv.justCompletedAll) {
            this.score += BOSS_RUSH_REWARD_SCORE;
            this.runBossCoresEarned += BOSS_RUSH_REWARD_CORES;
            this.flushEarnedScorePoints();
            this.callbacks.onBossRushVictory?.(BOSS_RUSH_REWARD_TL, BOSS_RUSH_REWARD_CORES);
            this.flushSurvivalSeconds(true);
            this.flushDeferredPersistence(true);
            const prevBest = this.bestScore;
            this.bestScore = saveBestScore(this.score);
            const ghostRecord: GhostRunRecord = {
              uid: 'local',
              displayName: 'Kişisel Rekor',
              hunterId: this.hunterId,
              mapId: this.activeRunMapId,
              finalScore: Math.round(this.score),
              finalKills: this.kills,
              finalRound: this.round,
              durationSec: Math.max(1, Math.round(this.runElapsedSec)),
              checkpoints: compressGhostCheckpoints([
                ...this.ghostCheckpoints,
                { t: Math.round(this.runElapsedSec), score: Math.round(this.score), kills: this.kills, round: this.round },
              ]),
            };
            this.callbacks.onRunGhostRecorded?.(ghostRecord);
            const summary: RunSummary = {
              score: Math.round(this.score),
              bestScore: this.bestScore,
              round: this.round,
              kills: this.kills,
              coins: Math.round(this.coins),
              chunksDiscovered: this.discoveredChunks.size,
              isNewBest: this.score > prevBest && this.score > 0,
              gameMode: 'boss_rush',
              extractedVictory: false,
              bossRushVictory: true,
              bossRushElapsedSec: Math.round(this.bossRushState.elapsedSec),
              bossCoresEarned: this.runBossCoresEarned,
              seasonXpEarned: this.runSeasonXpEarned,
              perksPicked: Object.keys(this.roguelikePerks) as RoguelikePerkId[],
              ghostRecord,
            };
            this.clearInputs();
            this.sound.setAdaptiveIntensity(0, false, false);
            this.setPhase('gameover', summary);
            this.pushHudSnapshot();
          } else if (rushAdv.nextMapId) {
            this.round += 1;
            this.activeRunMapId = rushAdv.nextMapId;
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.4));
            this.player.displayHp = this.player.hp;
            this.player.shield = this.player.maxShield;
            const perkChoices = rollRoguelikePerkChoices(
              this.roguelikePerks,
              this.worldSeed + this.bossRushState.defeatedCount * 149,
              3
            );
            this.pendingPerkChoices = perkChoices.length > 0 ? perkChoices : null;
            this.addFloatingText(
              this.player.x,
              this.player.y - 54,
              `BOSS ${this.bossRushState.defeatedCount}/11 DEVİRLDİ! +1 ÇEKİRDEK`,
              '#66D9C3',
              1.3
            );
            this.pushHudSnapshot();
          }
        } else {
          this.bossDefeated = true;
          this.bossVictoryTimer = 1.45;
          this.activeToast = {
            id: this.nextToastId++,
            type: 'weapon',
            title: 'Ana Boss Yok Edildi! (+1 Boss Çekirdeği)',
            detail: 'Kıyamet Tiranı devrildi! İkmal mağazasına geçiliyor...',
          };
          this.toastTimer = 3.2;
          this.pushHudSnapshot();
        }
      } else {
        this.hitstopTimer = z.archetype === 'brute' ? 0.055 : 0.03;
        this.trauma = Math.min(0.85, this.trauma + (z.archetype === 'brute' ? 0.36 : 0.16));
        this.sound.playZombieKill(z.archetype, z.variant, zAudioMix.pan, Math.max(0.36, zAudioMix.volume));
      }
    } else {
      const hitMix = computeSpatialAudioMix(z.x, z.y, this.player.x, this.player.y, 820);
      this.sound.playZombieHit(z.archetype, hitMix.pan, Math.max(0.35, hitMix.volume));
    }
  }

  // ---- Coins & Surprise Chests ----
  private updateCoins(dt: number): void {
    const globalMagnet = hasAllFourUpgradesMaxed(this.upgrades);
    const rogueMods = computeRoguelikeModifiers(this.roguelikePerks);
    const droneStats = computeDroneStats(this.companionConfig.droneLevel, rogueMods.droneOverclockStacks);
    const magnetRange = Math.round(135 * rogueMods.magnetRadiusMult + droneStats.lootMagnetRadius * 0.65);
    for (let i = this.coinPickups.length - 1; i >= 0; i--) {
      const c = this.coinPickups[i];
      c.age += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= Math.pow(0.04, dt);
      c.vy *= Math.pow(0.04, dt);

      const dx = this.player.x - c.x;
      const dy = this.player.y - c.y;
      const dist = Math.hypot(dx, dy);

      // When resting on roof or piloting the drone, the Combat Drone also magnetizes & collects coins
      const droneCollects = droneStats.active && (this.isRestingOnRoof || this.roofDroneManualControl);
      const dr = this.droneRuntime;
      const ddx = dr.x - c.x;
      const ddy = dr.y - c.y;
      const droneDist = droneCollects ? Math.hypot(ddx, ddy) : Infinity;
      const pullToDrone = droneCollects && (this.isRestingOnRoof || droneDist < dist);

      const activeDx = pullToDrone ? ddx : dx;
      const activeDy = pullToDrone ? ddy : dy;
      const activeDist = pullToDrone ? droneDist : dist;
      const activeMagnetRange = pullToDrone
        ? Math.max(130, droneStats.lootMagnetRadius)
        : magnetRange;

      if (globalMagnet || activeDist < activeMagnetRange) {
        c.magnetized = true;
      }

      if (c.magnetized && activeDist > 1) {
        const pullSpeed = globalMagnet
          ? Math.max(620, Math.min(1450, activeDist * 2.5))
          : 440;
        const step = Math.min(activeDist, pullSpeed * dt);
        c.x += (activeDx / activeDist) * step;
        c.y += (activeDy / activeDist) * step;
      }

      const collectDist = pullToDrone ? 32 : this.player.radius + 14;
      if (activeDist < collectDist) {
        const earned = Math.max(1, Math.round(c.value * rogueMods.coinValueMult));
        this.coins += earned;
        this.score += earned * 2;
        this.sound.playCoin();
        this.addFloatingText(c.x, c.y - 16, `+${earned} Altın`, '#f5cb5c', 0.9);
        this.burstParticles(c.x, c.y, 4, ['#ffe285', '#e5a92e'], 40, 100, 2, 3, 0.15, 0.28);
        this.coinPickups.splice(i, 1);
      } else if (!globalMagnet && c.age > 35) {
        this.coinPickups.splice(i, 1);
      }
    }
  }

  private updateChests(dt: number): void {
    for (const chest of this.chests.values()) {
      if (chest.opened) {
        chest.openAnim = Math.min(1, chest.openAnim + dt * 2.5);
        continue;
      }
      const dist = Math.hypot(this.player.x - chest.x, this.player.y - chest.y);
      if (dist < this.player.radius + 26) {
        this.openSurpriseChest(chest);
      }
    }
  }

  private openSurpriseChest(chest: SurpriseChest): void {
    if (chest.opened) return;
    chest.opened = true;
    chest.openAnim = 0.05;

    const wasAllMaxed = hasAllFourUpgradesMaxed(this.upgrades);
    const outcome = applySurpriseChestReward(chest.rewardType, this.upgrades);
    this.upgrades = outcome.upgrades;
    const stats = computePlayerStats(this.upgrades, false, false, this.hunterId);
    this.player.maxHp = stats.maxHp;
    this.player.maxShield = stats.maxShield;

    if (outcome.hpHeal > 0) {
      this.player.hp = Math.min(stats.maxHp, this.player.hp + outcome.hpHeal);
      this.player.displayHp = this.player.hp;
    }
    if (outcome.shieldRestore > 0) {
      this.player.shield = Math.min(stats.maxShield, this.player.shield + outcome.shieldRestore);
    }
    if (outcome.weaponBoostDuration > 0) {
      this.player.weaponBoostTimer = Math.max(this.player.weaponBoostTimer, outcome.weaponBoostDuration);
    }
    if (outcome.speedBoostDuration > 0) {
      this.player.speedBoostTimer = Math.max(this.player.speedBoostTimer, outcome.speedBoostDuration);
    }
    if (outcome.protectionDuration > 0) {
      this.player.protectionTimer = Math.max(this.player.protectionTimer, outcome.protectionDuration);
      this.burstParticles(
        this.player.x,
        this.player.y - 10,
        20,
        ['#6ef2ff', '#a8f9ff', '#ffd166', '#ffffff'],
        70,
        210,
        3,
        5.5,
        0.25,
        0.55
      );
      this.addFloatingText(this.player.x, this.player.y - 46, 'SÜPER KORUMA (-%60 HASAR)!', '#6ef2ff', 1.18);
    }

    this.coins += outcome.bonusCoins;
    this.score += 120;
    this.recordMissionEvent({ type: 'chest_opened' });
    this.recordAchievementDelta({ chestsDelta: 1 });

    this.activeToast = {
      id: this.nextToastId++,
      type: chest.rewardType,
      title: outcome.title,
      detail: outcome.detail,
    };
    this.toastTimer = outcome.protectionDuration > 0 ? 4.4 : 3.6;

    this.sound.playChestOpen();
    this.trauma = Math.min(0.6, this.trauma + 0.18);
    this.burstParticles(
      chest.x,
      chest.y,
      24,
      ['#ffd166', '#f2a93b', '#876542', '#ffffff'],
      80,
      260,
      3,
      6,
      0.28,
      0.6
    );
    this.addFloatingText(chest.x, chest.y - 30, outcome.title, '#ffd166', 1.15);
    this.checkAllFourMasteryUnlocked(wasAllMaxed);
    this.pushHudSnapshot();
  }

  private updateCombatDrone(dt: number, anchorX: number, anchorY: number): void {
    const rogueMods = computeRoguelikeModifiers(this.roguelikePerks);
    const droneStats = computeDroneStats(
      this.companionConfig.droneLevel,
      rogueMods.droneOverclockStacks
    );
    if (!droneStats.active) {
      this.roofDroneManualControl = false;
      return;
    }

    const dr = this.droneRuntime;
    const droneObs = this.getNearbyObstacles(dr.x, dr.y);
    const isOverWall = pointCollidesWithObstacles(dr.x, dr.y, 6, droneObs);
    if (dr.muzzleFlash > 0) dr.muzzleFlash = Math.max(0, dr.muzzleFlash - dt);
    dr.fireCooldown = Math.max(0, dr.fireCooldown - dt);

    const isManualPilot =
      this.isRestingOnRoof && this.roofDroneManualControl && !this.activeHouseInterior;

    if (isManualPilot) {
      const kbX =
        (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight') ? 1 : 0) -
        (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft') ? 1 : 0);
      const kbY =
        (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown') ? 1 : 0) -
        (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp') ? 1 : 0);
      const moveX = kbX + this.touchMoveX;
      const moveY = kbY + this.touchMoveY;

      stepManualDroneMovement(dr, anchorX, anchorY, droneStats, moveX, moveY, dt, isOverWall);

      let nearestInRange: ZombieEntity | null = null;
      let nearestDist = droneStats.range;
      for (let zi = 0; zi < this.zombies.length; zi++) {
        const z = this.zombies[zi];
        if (z.aiState === 'ko') continue;
        const d = Math.hypot(z.x - dr.x, z.y - dr.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestInRange = z;
        }
      }

      if (nearestInRange) {
        dr.targetZombieId = nearestInRange.id;
        dr.targetX = nearestInRange.x;
        dr.targetY = nearestInRange.y;
      } else {
        dr.targetZombieId = null;
        dr.targetX = null;
        dr.targetY = null;
      }

      const manualTrigger =
        this.mouseDown || this.keysPressed.has('Space') || this.touchFiring;
      const autoTrigger = this.autoFire && Boolean(nearestInRange);

      if (this.touchFiring && Math.hypot(this.touchAimX, this.touchAimY) > 0.12) {
        dr.aimAngle = Math.atan2(this.touchAimY, this.touchAimX);
      } else if (!this.isTouchDevice && this.hasMouseMoved && (manualTrigger || !nearestInRange)) {
        const worldMouse = this.screenToWorld(this.mouseClientX, this.mouseClientY);
        dr.aimAngle = Math.atan2(worldMouse.y - dr.y, worldMouse.x - dr.x);
      } else if (nearestInRange) {
        dr.aimAngle = Math.atan2(nearestInRange.y - dr.y, nearestInRange.x - dr.x);
      } else if (Math.hypot(moveX, moveY) > 0.1) {
        dr.aimAngle = Math.atan2(moveY, moveX);
      }

      if (dr.fireCooldown <= 0 && (manualTrigger || autoTrigger)) {
        dr.fireCooldown = droneStats.fireInterval;
        dr.muzzleFlash = 0.085;
        const projectileSpeed = 920;
        const projectileLife = Math.max(0.58, (droneStats.range + 110) / projectileSpeed);
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: dr.x + Math.cos(dr.aimAngle) * 11,
          y: dr.y - 6 + Math.sin(dr.aimAngle) * 11,
          vx: Math.cos(dr.aimAngle) * projectileSpeed,
          vy: Math.sin(dr.aimAngle) * projectileSpeed,
          radius: 4.0,
          damage: droneStats.damage,
          life: projectileLife,
          maxLife: projectileLife,
          pierceLeft: droneStats.level >= 4 ? 1 : 0,
          pierceWalls: true, // Aerial drone fires over walls, barricades, and rooftops
          hitIds: [],
          color: '#FFC461',
          element: this.weaponModLoadout.equippedElement,
        });
      }
      return;
    }

    // Autonomous wall-crossing zombie hunting (works on the ground AND while resting on the roof)
    const effectiveStats = this.isRestingOnRoof
      ? { ...droneStats, huntRadius: Math.round(droneStats.huntRadius * 1.25) }
      : droneStats;

    const candidates = this.zombies.map((z) => ({
      id: z.id,
      x: z.x,
      y: z.y,
      alive: z.aiState !== 'ko',
    }));
    const huntedTarget = stepCombatDroneMovement(
      dr,
      anchorX,
      anchorY,
      effectiveStats,
      candidates,
      dt,
      isOverWall
    );

    if (dr.fireCooldown <= 0) {
      let bestTarget: ZombieEntity | null = null;
      let bestD = droneStats.range;
      if (huntedTarget) {
        const dLocked = Math.hypot(huntedTarget.x - dr.x, huntedTarget.y - dr.y);
        if (dLocked <= droneStats.range) {
          bestTarget =
            this.zombies.find((z) => z.id === huntedTarget.id && z.aiState !== 'ko') ?? null;
          if (bestTarget) bestD = dLocked;
        }
      }
      if (!bestTarget) {
        for (let zi = 0; zi < this.zombies.length; zi++) {
          const z = this.zombies[zi];
          if (z.aiState === 'ko') continue;
          const d = Math.hypot(z.x - dr.x, z.y - dr.y);
          if (d < bestD) {
            bestD = d;
            bestTarget = z;
          }
        }
      }
      if (bestTarget) {
        dr.fireCooldown = droneStats.fireInterval;
        dr.aimAngle = Math.atan2(bestTarget.y - dr.y, bestTarget.x - dr.x);
        dr.muzzleFlash = 0.08;
        const projectileSpeed = 880;
        const projectileLife = Math.max(0.55, (droneStats.range + 90) / projectileSpeed);
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: dr.x + Math.cos(dr.aimAngle) * 10,
          y: dr.y - 6 + Math.sin(dr.aimAngle) * 10,
          vx: Math.cos(dr.aimAngle) * projectileSpeed,
          vy: Math.sin(dr.aimAngle) * projectileSpeed,
          radius: 3.8,
          damage: droneStats.damage,
          life: projectileLife,
          maxLife: projectileLife,
          pierceLeft: droneStats.level >= 4 ? 1 : 0,
          pierceWalls: true, // Aerial drone fires over walls, barricades, and rooftops
          hitIds: [],
          color: '#66D9C3',
          element: this.weaponModLoadout.equippedElement,
        });
      }
    }
  }

  private updateExpansionSystems(dt: number): void {
    const p = this.player;

    // 1. Hunter Active Skill cooldown & sustained effect tick
    this.activeSkill = tickActiveSkillState(this.activeSkill, dt);
    if (this.activeSkill.skillId === 'juggernaut_charge' && this.activeSkill.activeRemaining > 0) {
      // Demir's Juggernaut Charge crushes zombies on contact
      for (let i = 0; i < this.zombies.length; i++) {
        const z = this.zombies[i];
        if (z.aiState === 'ko') continue;
        const dx = z.x - p.x;
        const dy = z.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < z.radius + p.radius + 18) {
          this.hitZombie(z, Math.round(64 + this.upgrades.weapon * 10), dx * 12, dy * 12, true);
        }
      }
      if (Math.random() < dt * 14) {
        this.spawnParticle(
          p.x + (Math.random() - 0.5) * 18,
          p.y,
          -p.vx * 0.25,
          -p.vy * 0.25,
          3.4,
          '#FF7465',
          0.26,
          0.9
        );
      }
    }

    // 2. Skill shockwave FX rings
    for (let i = this.skillWaveFx.length - 1; i >= 0; i--) {
      const fx = this.skillWaveFx[i];
      fx.life -= dt;
      const t = 1 - Math.max(0, fx.life / fx.maxLife);
      fx.radius = 18 + (fx.maxRadius - 18) * t;
      if (fx.life <= 0) {
        this.skillWaveFx.splice(i, 1);
      }
    }

    // 3. Deployable Tactical Traps & Defense Turrets
    for (let i = this.deployedTraps.length - 1; i >= 0; i--) {
      const tr = this.deployedTraps[i];
      tr.life -= dt;
      tr.pulsePhase += dt * 4.5;
      if (tr.life <= 0) {
        this.deployedTraps.splice(i, 1);
        continue;
      }
      const spec = TACTICAL_TRAPS[tr.kind];
      if (tr.kind === 'mine') {
        let triggered = false;
        for (let zi = 0; zi < this.zombies.length; zi++) {
          const z = this.zombies[zi];
          if (z.aiState === 'ko') continue;
          if (Math.hypot(z.x - tr.x, z.y - tr.y) <= 44 + z.radius) {
            triggered = true;
            break;
          }
        }
        if (triggered) {
          const mineDmg = Math.round(spec.damage + this.upgrades.weapon * 18);
          this.skillWaveFx.push({
            x: tr.x,
            y: tr.y,
            radius: 16,
            maxRadius: tr.radius,
            color: '#FF7465',
            life: 0.32,
            maxLife: 0.32,
          });
          this.burstParticles(tr.x, tr.y, 24, ['#FF7465', '#FFC461', '#F4EFE6'], 90, 280, 3, 6.5, 0.2, 0.48);
          this.trauma = Math.min(0.8, this.trauma + 0.34);
          this.sound.playExplosion();
          this.fireHaptic(36);
          for (let zi = 0; zi < this.zombies.length; zi++) {
            const z = this.zombies[zi];
            if (z.aiState === 'ko') continue;
            const dx = z.x - tr.x;
            const dy = z.y - tr.y;
            const d = Math.hypot(dx, dy);
            if (d <= tr.radius) {
              this.hitZombie(z, mineDmg, dx * 6, dy * 6, false, 0.4);
            }
          }
          this.deployedTraps.splice(i, 1);
        }
      } else if (tr.kind === 'cryo') {
        tr.fireCooldown -= dt;
        if (tr.fireCooldown <= 0) {
          tr.fireCooldown = 0.7;
          for (let zi = 0; zi < this.zombies.length; zi++) {
            const z = this.zombies[zi];
            if (z.aiState === 'ko') continue;
            const d = Math.hypot(z.x - tr.x, z.y - tr.y);
            if (d <= tr.radius) {
              z.chillTimer = Math.max(z.chillTimer ?? 0, 2.2);
              z.chillFrac = Math.max(z.chillFrac ?? 0, 0.52);
              this.hitZombie(z, Math.round(spec.damage * 0.55), 0, 0);
            }
          }
          if (Math.random() < 0.7) {
            this.spawnParticle(
              tr.x + (Math.random() - 0.5) * tr.radius * 0.9,
              tr.y + (Math.random() - 0.5) * tr.radius * 0.9,
              0,
              -20,
              3,
              '#7BE8FF',
              0.38,
              0.9
            );
          }
        }
      } else if (tr.kind === 'turret') {
        tr.fireCooldown = Math.max(0, tr.fireCooldown - dt);
        if (tr.fireCooldown <= 0) {
          let target: ZombieEntity | null = null;
          let bestD = tr.radius;
          for (let zi = 0; zi < this.zombies.length; zi++) {
            const z = this.zombies[zi];
            if (z.aiState === 'ko') continue;
            const d = Math.hypot(z.x - tr.x, z.y - tr.y);
            if (d < bestD) {
              bestD = d;
              target = z;
            }
          }
          if (target) {
            tr.fireCooldown = 0.24;
            tr.aimAngle = Math.atan2(target.y - tr.y, target.x - tr.x);
            this.projectiles.push({
              id: this.nextEntityId++,
              fromPlayer: true,
              x: tr.x + Math.cos(tr.aimAngle) * 14,
              y: tr.y - 8 + Math.sin(tr.aimAngle) * 14,
              vx: Math.cos(tr.aimAngle) * 840,
              vy: Math.sin(tr.aimAngle) * 840,
              radius: 4,
              damage: Math.round(spec.damage + this.upgrades.weapon * 4),
              life: 0.52,
              maxLife: 0.52,
              pierceLeft: 0,
              hitIds: [],
              color: '#66D9C3',
            });
          }
        }
      }
    }

    // 4. Upgradeable Combat Drone (flies above walls & buildings to actively hunt zombies)
    this.updateCombatDrone(dt, p.x, p.y);

    // 5. AI Companion Hunter Squadmate
    if (this.aiAllyRuntime) {
      const ally = this.aiAllyRuntime;
      if (ally.muzzleFlash > 0) ally.muzzleFlash = Math.max(0, ally.muzzleFlash - dt);
      const anchorX = p.x - Math.cos(p.aimAngle) * 48 - Math.sin(p.aimAngle) * 34;
      const anchorY = p.y - Math.sin(p.aimAngle) * 48 + Math.cos(p.aimAngle) * 34;
      const adx = anchorX - ally.x;
      const ady = anchorY - ally.y;
      const adist = Math.hypot(adx, ady);
      if (adist > 360) {
        ally.x = anchorX;
        ally.y = anchorY;
        ally.vx = 0;
        ally.vy = 0;
      } else if (adist > 14) {
        const moveSp = Math.min(240, adist * 4.2);
        ally.vx = (adx / adist) * moveSp;
        ally.vy = (ady / adist) * moveSp;
        ally.x += ally.vx * dt;
        ally.y += ally.vy * dt;
        ally.walkDist += moveSp * dt;
      } else {
        ally.vx *= 0.8;
        ally.vy *= 0.8;
      }

      ally.fireCooldown = Math.max(0, ally.fireCooldown - dt);
      let target: ZombieEntity | null = null;
      let bestD = 360;
      for (let zi = 0; zi < this.zombies.length; zi++) {
        const z = this.zombies[zi];
        if (z.aiState === 'ko') continue;
        const d = Math.hypot(z.x - ally.x, z.y - ally.y);
        if (d < bestD) {
          bestD = d;
          target = z;
        }
      }
      if (target) {
        ally.aimAngle = Math.atan2(target.y - ally.y, target.x - ally.x);
        if (ally.fireCooldown <= 0) {
          ally.fireCooldown = 0.42;
          ally.muzzleFlash = 0.08;
          const allyDmg = Math.round(24 + this.upgrades.weapon * 4.5);
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            x: ally.x + Math.cos(ally.aimAngle) * 14,
            y: ally.y - 6 + Math.sin(ally.aimAngle) * 14,
            vx: Math.cos(ally.aimAngle) * 820,
            vy: Math.sin(ally.aimAngle) * 820,
            radius: 4,
            damage: allyDmg,
            life: 0.56,
            maxLife: 0.56,
            pierceLeft: 0,
            hitIds: [],
            color: '#FFC461',
          });
        }
      } else if (adist > 16) {
        ally.aimAngle = Math.atan2(ally.vy, ally.vx);
      }
    }

    // 6. Dynamic Weather & Blackout Darkness Waves
    const forcedBlackout =
      this.gameMode === 'weekly_challenge' && this.activeWeeklyChallenge.forcedBlackout;
    const weatherStep = stepWeatherState(
      this.weatherState,
      dt,
      this.activeRunMapId,
      this.round,
      forcedBlackout
    );
    this.weatherState = weatherStep.next;
    if (weatherStep.changed && this.weatherState.kind !== 'clear') {
      this.addFloatingText(
        p.x,
        p.y - 54,
        `${this.weatherState.labelTr.toUpperCase()}${this.weatherState.kind === 'blackout' ? ' (+%25 PUAN)' : ''}`,
        this.weatherState.accentHex,
        1.16
      );
      this.pushHudSnapshot();
    }

    // 7. Extraction Mode Objective (3 Generators + 45s Helipad Holdout -> Victory!)
    if (this.gameMode === 'extraction' && this.extractionState.active && this.extractionState.phase !== 'extracted') {
      const extRes = stepExtractionState(this.extractionState, p.x, p.y, dt);
      this.extractionState = extRes.state;
      if (extRes.generatorJustActivated !== null) {
        this.coins += 90;
        this.score += 450;
        this.sound.playRoundComplete();
        this.fireHaptic([28, 24, 48]);
        this.addFloatingText(
          p.x,
          p.y - 52,
          `JENERATÖR #${extRes.generatorJustActivated} AKTİF! (${this.extractionState.activatedCount}/3)`,
          '#66D9C3',
          1.28
        );
        this.pushHudSnapshot();
      }
      if (extRes.holdoutJustStarted) {
        this.addFloatingText(
          p.x,
          p.y - 72,
          'TÜM JENERATÖRLER AÇIK! HELİPEDE GİT VE 45 SN TUT!',
          '#FFC461',
          1.34
        );
        this.pushHudSnapshot();
      }
      if (extRes.extractionCompleted) {
        this.coins += EXTRACTION_REWARD_COINS;
        this.score += EXTRACTION_REWARD_SCORE;
        this.flushEarnedScorePoints();
        this.callbacks.onExtractionTlEarned?.(EXTRACTION_REWARD_TL);
        this.sound.playRoundComplete();
        this.fireHaptic([45, 30, 65, 30, 90]);
        this.flushSurvivalSeconds(true);
        this.flushDeferredPersistence(true);
        const prevBest = this.bestScore;
        this.bestScore = saveBestScore(this.score);
        const ghostRecord: GhostRunRecord = {
          uid: 'local',
          displayName: 'Kişisel Rekor',
          hunterId: this.hunterId,
          mapId: this.activeRunMapId,
          finalScore: Math.round(this.score),
          finalKills: this.kills,
          finalRound: this.round,
          durationSec: Math.max(1, Math.round(this.runElapsedSec)),
          checkpoints: compressGhostCheckpoints([
            ...this.ghostCheckpoints,
            { t: Math.round(this.runElapsedSec), score: Math.round(this.score), kills: this.kills, round: this.round },
          ]),
        };
        this.callbacks.onRunGhostRecorded?.(ghostRecord);
        const summary: RunSummary = {
          score: Math.round(this.score),
          bestScore: this.bestScore,
          round: this.round,
          kills: this.kills,
          coins: Math.round(this.coins),
          chunksDiscovered: this.discoveredChunks.size,
          isNewBest: this.score > prevBest && this.score > 0,
          gameMode: 'extraction',
          extractedVictory: true,
          weeklyChallengeWeekId: null,
          perksPicked: Object.keys(this.roguelikePerks) as RoguelikePerkId[],
          bossCoresEarned: this.runBossCoresEarned,
          seasonXpEarned: this.runSeasonXpEarned,
          ghostRecord,
        };
        this.clearInputs();
        this.sound.setAdaptiveIntensity(0, false, false);
        this.setPhase('gameover', summary);
        this.pushHudSnapshot();
      }
    }

    // 8. Wave-2: Dash & Melee timers + afterimage trail
    this.dashState = tickDashState(this.dashState, dt);
    this.meleeState = tickMeleeState(this.meleeState, dt);
    for (let i = this.dashTrailFx.length - 1; i >= 0; i--) {
      this.dashTrailFx[i].life -= dt;
      if (this.dashTrailFx[i].life <= 0) this.dashTrailFx.splice(i, 1);
    }

    // 9. Wave-2: Ghost Replay checkpoint recorder (every 5s)
    this.runElapsedSec += dt;
    this.ghostSampleAccum += dt;
    if (this.ghostSampleAccum >= 5) {
      this.ghostSampleAccum -= 5;
      this.ghostCheckpoints.push({
        t: Math.round(this.runElapsedSec),
        score: Math.round(this.score),
        kills: this.kills,
        round: this.round,
      });
      if (this.ghostCheckpoints.length > 180) {
        this.ghostCheckpoints = compressGhostCheckpoints(this.ghostCheckpoints);
      }
    }

    // 10. Wave-2: Dynamic Mid-Run World Events (Airdrop / Armored Convoy / Radiation Zone)
    if (this.gameMode !== 'boss_rush') {
      const weRes = stepWorldEvents(this.worldEventState, p.x, p.y, dt, !this.activeHouseInterior);
      this.worldEventState = weRes.next;
      if (weRes.justSpawned) {
        this.sound.playAirdropChime();
        this.addFloatingText(
          p.x,
          p.y - 60,
          `OLAY: ${weRes.justSpawned.titleTr.toUpperCase()}`,
          '#FFC461',
          1.22
        );
        this.pushHudSnapshot();
      }
      if (weRes.justCompleted) {
        this.coins += weRes.justCompleted.rewardCoins;
        this.materials += weRes.justCompleted.rewardMaterials;
        this.score += weRes.justCompleted.rewardScore;
        this.runSeasonXpEarned += 80;
        this.callbacks.onSeasonXpEarned?.(80);
        if (weRes.justCompleted.kind === 'airdrop') {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.25));
          this.player.displayHp = this.player.hp;
        }
        this.sound.playRoundComplete();
        this.addFloatingText(
          p.x,
          p.y - 54,
          `${weRes.justCompleted.titleTr.toUpperCase()} TAMAM! +${weRes.justCompleted.rewardCoins} COIN`,
          '#66D9C3',
          1.26
        );
        this.pushHudSnapshot();
      }
      if (weRes.playerInsideRadiation) {
        this.radiationTickAccum += dt;
        if (this.radiationTickAccum >= 1.4) {
          this.radiationTickAccum = 0;
          if (this.player.shield > 0) {
            this.player.shield = Math.max(0, this.player.shield - 4);
          } else if (this.player.hp > 15) {
            this.player.hp = Math.max(15, this.player.hp - 3);
          }
        }
      } else {
        this.radiationTickAccum = 0;
      }
    }

    // 11. Wave-2: Boss Rush Mode sequential 11-boss spawner
    if (this.gameMode === 'boss_rush' && this.bossRushState.active && !this.bossRushState.completed) {
      const hasLivingBoss = this.zombies.some((z) => z.isBoss && z.aiState !== 'ko');
      const rushStep = stepBossRushTimer(this.bossRushState, dt);
      this.bossRushState = rushStep.state;
      if (rushStep.shouldSpawnBossNow && !hasLivingBoss) {
        this.activeRunMapId = this.bossRushState.currentMapId;
        this.spawnRoundBoss();
        this.pushHudSnapshot();
      }
    }

    // 12. Wave-2: Adaptive Soundtrack Intensity
    const activeBoss = this.zombies.find((z) => z.isBoss && z.aiState !== 'ko');
    const livingCount = this.zombies.length;
    const rawIntensity = Math.min(
      1,
      (livingCount / 28) * 0.65 +
        (this.hordeState.phase === 'active' ? 0.45 : 0) +
        (activeBoss ? 0.35 : 0)
    );
    this.sound.setAdaptiveIntensity(
      rawIntensity,
      Boolean(activeBoss?.bossEnraged),
      this.weatherState.kind === 'blackout'
    );

    // 13. Wave-3: Vehicle Nitro timer + exhaust glow
    this.vehicleNitroState = tickVehicleNitro(this.vehicleNitroState, dt);
    if (this.activeVehicle && this.vehicleNitroState.activeRemaining > 0 && Math.random() < dt * 28) {
      const av = this.activeVehicle;
      this.spawnParticle(
        av.x - Math.cos(av.angle) * 34,
        av.y - Math.sin(av.angle) * 34,
        -Math.cos(av.angle) * 160,
        -Math.sin(av.angle) * 160,
        4.6,
        Math.random() < 0.5 ? '#7BE8FF' : '#FFC461',
        0.22,
        0.86
      );
    }

    // 14. Wave-3: Live Field Bounties (Saha Kontratları)
    const fbRes = stepFieldBountyTimer(
      this.fieldBountyState,
      dt,
      this.gameMode !== 'boss_rush' && !this.activeHouseInterior
    );
    this.fieldBountyState = fbRes.next;
    if (fbRes.justSpawned) {
      this.sound.playAirdropChime();
      this.addFloatingText(p.x, p.y - 56, `KONTRAT: ${fbRes.justSpawned.titleTr.toUpperCase()}`, '#FFC461', 1.15);
      this.pushHudSnapshot();
    }
    if (fbRes.justCompleted) {
      this.grantFieldBountyReward(fbRes.justCompleted);
    }

    // 15. Wave-3: Base Defense / Fortress Siege (Towers + Core Generator + 10-Wave Victory)
    if (this.baseDefenseState.active || this.baseDefenseState.towers.length > 0) {
      for (let ti = this.baseDefenseState.towers.length - 1; ti >= 0; ti--) {
        const tower = this.baseDefenseState.towers[ti];
        const spec = DEFENSE_TOWER_SPECS[tower.kind];
        tower.cooldown = Math.max(0, tower.cooldown - dt);
        tower.hitFlash = Math.max(0, tower.hitFlash - dt);
        tower.pulseFx = Math.max(0, tower.pulseFx - dt);
        if (tower.cooldown <= 0) {
          let nearest: ZombieEntity | null = null;
          let nearestD = spec.range;
          for (let zi = 0; zi < this.zombies.length; zi++) {
            const z = this.zombies[zi];
            if (z.aiState === 'ko') continue;
            const d = Math.hypot(z.x - tower.x, z.y - tower.y);
            if (d <= nearestD) {
              nearestD = d;
              nearest = z;
            }
          }
          if (nearest) {
            tower.angle = Math.atan2(nearest.y - tower.y, nearest.x - tower.x);
            tower.cooldown = spec.fireInterval;
            tower.pulseFx = 0.25;
            if (tower.kind === 'mine_field') {
              // Detonate mine field blast!
              this.detonateSplashShell(tower.x, tower.y, 120, spec.damage);
              this.baseDefenseState.towers.splice(ti, 1);
              continue;
            } else if (tower.kind === 'tesla_pylon') {
              const zapList = this.zombies
                .filter((z) => z.aiState !== 'ko' && Math.hypot(z.x - tower.x, z.y - tower.y) <= spec.range)
                .slice(0, 3);
              for (const zt of zapList) {
                zt.stunTimer = Math.max(zt.stunTimer ?? 0, 0.65);
                this.hitZombie(zt, spec.damage, 0, 0);
                this.biomeArcs.push({
                  x1: tower.x,
                  y1: tower.y - 16,
                  x2: zt.x,
                  y2: zt.y,
                  life: 0.2,
                  maxLife: 0.2,
                  color: '#7BE8FF',
                });
              }
            } else {
              const isFlame = tower.kind === 'flame_tower';
              this.projectiles.push({
                id: this.nextEntityId++,
                fromPlayer: true,
                x: tower.x + Math.cos(tower.angle) * 16,
                y: tower.y - 8 + Math.sin(tower.angle) * 16,
                vx: Math.cos(tower.angle) * (isFlame ? 580 : 860),
                vy: Math.sin(tower.angle) * (isFlame ? 580 : 860),
                radius: isFlame ? 7 : 4.2,
                damage: spec.damage,
                life: isFlame ? 0.45 : 0.65,
                maxLife: isFlame ? 0.45 : 0.65,
                pierceLeft: isFlame ? 1 : 0,
                hitIds: [],
                color: spec.accentHex,
                splashRadius: isFlame ? 62 : 0,
                element: isFlame ? 'fire' : 'standard',
              });
            }
          }
        }
      }

      if (this.baseDefenseState.active && !this.baseDefenseState.victory && !this.baseDefenseState.coreDestroyed) {
        // Zombies reaching the Core Generator at (0, 0) damage it!
        for (let zi = 0; zi < this.zombies.length; zi++) {
          const z = this.zombies[zi];
          if (z.aiState === 'ko') continue;
          const dc = Math.hypot(z.x - this.baseDefenseState.coreX, z.y - this.baseDefenseState.coreY);
          if (dc <= 68 + z.radius) {
            const dmgRes = damageBaseCore(this.baseDefenseState, z.damage * dt * 0.85);
            this.baseDefenseState = dmgRes.next;
            if (dmgRes.justDestroyed) {
              this.addFloatingText(0, -40, 'ANA JENERATÖR YOK EDİLDİ!', '#FF7465', 1.38);
              this.pendingGameOver = true;
              this.defeatDelayTimer = 0.55;
              this.clearInputs();
              this.sound.playGameOver();
              break;
            }
          }
        }
        const waveStep = stepBaseDefenseWave(this.baseDefenseState, dt);
        this.baseDefenseState = waveStep.next;
        if (waveStep.waveAdvancedTo !== null) {
          this.round = waveStep.waveAdvancedTo;
          this.materials += 2;
          this.coins += 90;
          this.sound.playRoundComplete();
          this.addFloatingText(
            p.x,
            p.y - 54,
            `ÜS SAVUNMA DALGA ${waveStep.waveAdvancedTo}/${this.baseDefenseState.totalWaves}! +2 MALZEME`,
            '#FFC461',
            1.22
          );
          if (waveStep.waveAdvancedTo % 5 === 0) {
            this.spawnRoundBoss();
          }
          this.pushHudSnapshot();
        }
        if (waveStep.justWon) {
          const prevBest = this.bestScore;
          this.score += BASE_DEFENSE_REWARD_SCORE;
          this.bestScore = saveBestScore(this.score);
          this.runBossCoresEarned += BASE_DEFENSE_REWARD_CORES;
          this.callbacks.onBaseDefenseVictory?.(BASE_DEFENSE_REWARD_TL, BASE_DEFENSE_REWARD_CORES);
          this.sound.playRoundComplete();
          const curseFx = computeCurseEffects(this.activeCurses);
          const summary: RunSummary = {
            score: Math.round(this.score),
            bestScore: this.bestScore,
            round: this.baseDefenseState.totalWaves,
            kills: this.kills,
            coins: Math.round(this.coins),
            chunksDiscovered: this.discoveredChunks.size,
            isNewBest: this.score > prevBest && this.score > 0,
            gameMode: 'base_defense',
            extractedVictory: false,
            weeklyChallengeWeekId: null,
            perksPicked: Object.keys(this.roguelikePerks) as RoguelikePerkId[],
            bossCoresEarned: this.runBossCoresEarned,
            seasonXpEarned: this.runSeasonXpEarned,
            baseDefenseVictory: true,
            curseScoreMult: curseFx.scoreMult,
          };
          this.clearInputs();
          this.setPhase('gameover', summary);
          this.pushHudSnapshot();
          return;
        }
      }
    }

    // 16. Wave-3: Weekend Tournament 5-Minute Fixed-Seed Sprint Cup Countdown
    if (this.gameMode === 'tournament' && !this.pendingGameOver) {
      this.tournamentRemainingSec = Math.max(0, this.tournamentRemainingSec - dt);
      if (this.tournamentRemainingSec <= 0) {
        const prevBest = this.bestScore;
        this.bestScore = saveBestScore(this.score);
        const curseFx = computeCurseEffects(this.activeCurses);
        const league = resolveLeagueTier(this.score);
        const summary: RunSummary = {
          score: Math.round(this.score),
          bestScore: this.bestScore,
          round: this.round,
          kills: this.kills,
          coins: Math.round(this.coins),
          chunksDiscovered: this.discoveredChunks.size,
          isNewBest: this.score > prevBest && this.score > 0,
          gameMode: 'tournament',
          extractedVictory: false,
          weeklyChallengeWeekId: null,
          perksPicked: Object.keys(this.roguelikePerks) as RoguelikePerkId[],
          bossCoresEarned: this.runBossCoresEarned,
          seasonXpEarned: this.runSeasonXpEarned,
          tournamentCupId: this.activeTournamentCup.cupId,
          tournamentLeague: league.id,
          curseScoreMult: curseFx.scoreMult,
        };
        this.clearInputs();
        this.sound.playRoundComplete();
        this.setPhase('gameover', summary);
        this.pushHudSnapshot();
        return;
      }
    }

    // 17. Wave-3: Real-Time Co-Op Sync Throttle, Downed Timer, Teammate Lerp & Shared Supply Pickup
    if (this.coopRoomCode) {
      if (this.coopSupplyCooldown > 0) {
        this.coopSupplyCooldown = Math.max(0, this.coopSupplyCooldown - dt);
      }
      if (this.coopDownedRemaining > 0) {
        this.coopDownedRemaining = Math.max(0, this.coopDownedRemaining - dt);
        this.player.vx = 0;
        this.player.vy = 0;
        if (this.coopDownedRemaining <= 0 && !this.pendingGameOver) {
          this.pendingGameOver = true;
          this.defeatDelayTimer = 0.45;
          this.clearInputs();
          this.sound.playGameOver();
        }
      }
      // Smoothly interpolate remote teammates at 60 FPS
      for (const mate of this.coopTeammates) {
        const cur = this.coopTeammateRenderPos.get(mate.uid);
        if (!cur) {
          this.coopTeammateRenderPos.set(mate.uid, { x: mate.x, y: mate.y, aimAngle: mate.aimAngle });
        } else {
          const tLerp = Math.min(1, dt * 8);
          cur.x += (mate.x - cur.x) * tLerp;
          cur.y += (mate.y - cur.y) * tLerp;
          cur.aimAngle = mate.aimAngle;
        }
      }
      // Check shared supply crate proximity pickup
      for (let di = this.coopSupplyDrops.length - 1; di >= 0; di--) {
        const drop = this.coopSupplyDrops[di];
        if (Math.hypot(drop.x - p.x, drop.y - p.y) <= 44) {
          this.coopClaimedDropIds.add(drop.id);
          this.coopSupplyDrops.splice(di, 1);
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.45));
          this.player.displayHp = this.player.hp;
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + Math.round(this.player.maxShield * 0.4));
          this.player.weaponBoostTimer = Math.max(this.player.weaponBoostTimer, 6);
          this.sound.playChestOpen();
          this.addFloatingText(p.x, p.y - 44, 'TAKIM İKMALİ ALINDI! (+CAN & GÜÇ)', '#66D9C3', 1.18);
          this.callbacks.onCoopClaimSupply?.(drop.id);
        }
      }
      // Throttled Firestore sync (~0.95s)
      this.coopSyncAccum += dt;
      if (this.coopSyncAccum >= 0.95) {
        this.coopSyncAccum = 0;
        this.callbacks.onCoopSyncTick?.({
          x: p.x,
          y: p.y,
          aimAngle: p.aimAngle,
          hp: p.hp,
          maxHp: p.maxHp,
          downed: this.coopDownedRemaining > 0,
          kills: this.kills,
          score: Math.round(this.score),
        });
      }
    }

    // 18. Wave-3: 15-Second 10Hz Circular Slow-Mo Replay Buffer Snapshot
    if (this.replayBuffer.shouldSample(dt)) {
      const stats = this.getEffectivePlayerStats(p.weaponBoostTimer > 0, p.speedBoostTimer > 0);
      this.replayBuffer.push({
        t: Number(this.runElapsedSec.toFixed(1)),
        playerX: Math.round(p.x),
        playerY: Math.round(p.y),
        aimAngle: Number(p.aimAngle.toFixed(2)),
        hpFrac: p.maxHp > 0 ? Number((p.hp / p.maxHp).toFixed(2)) : 0,
        score: Math.round(this.score),
        combo: this.combo,
        round: this.round,
        weaponName: stats.weaponName,
        zombies: this.zombies
          .filter((z) => z.aiState !== 'ko' && Math.hypot(z.x - p.x, z.y - p.y) <= 780)
          .slice(0, 40)
          .map((z) => ({
            x: Math.round(z.x),
            y: Math.round(z.y),
            r: z.radius,
            isBoss: Boolean(z.isBoss),
            archetype: z.archetype,
            hpFrac: z.maxHp > 0 ? Number((z.hp / z.maxHp).toFixed(2)) : 0,
          })),
        bullets: this.projectiles.slice(0, 35).map((b) => ({
          x: Math.round(b.x),
          y: Math.round(b.y),
          color: b.color,
          fromPlayer: b.fromPlayer,
        })),
      });
    }
  }

  private grantFieldBountyReward(done: ActiveFieldBounty): void {
    const curseFx = computeCurseEffects(this.activeCurses);
    const tlReward = Math.max(1, Math.round(done.rewardTl * curseFx.tlMult));
    this.coins += done.rewardCoins;
    this.materials += done.rewardMaterials;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.35));
    this.player.displayHp = this.player.hp;
    this.player.weaponBoostTimer = Math.max(this.player.weaponBoostTimer, 6);
    this.sound.playRoundComplete();
    this.addFloatingText(
      this.player.x,
      this.player.y - 54,
      `KONTRAT TAMAM! +${tlReward} TL · +${done.rewardCoins} COIN`,
      '#66D9C3',
      1.26
    );
    this.callbacks.onFieldBountyReward?.(tlReward, done.rewardCoins, this.fieldBountyState.completedCount);
    this.callbacks.onStoryProgress?.('bounties_done', 1);
    this.pushHudSnapshot();
  }

  private updateParticlesAndTexts(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.alpha = p.life / p.maxLife;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  // ---- HUD Snapshot Packaging ----
  private detonateSplashShell(x: number, y: number, radius: number, damage: number): void {
    this.burstParticles(
      x,
      y - 6,
      26,
      ['#ff5e3a', '#ffd166', '#ff9f43', '#423c37'],
      80,
      260,
      3.5,
      7.5,
      0.22,
      0.56
    );
    this.sound.playExplosion(0);
    this.trauma = Math.min(0.85, this.trauma + 0.34);
    triggerHaptic(32, this.vibrationEnabled);
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.aiState === 'ko') continue;
      const dist = Math.hypot(z.x - x, z.y - y);
      if (dist <= radius + z.radius) {
        const falloff = 1 - Math.max(0, dist / (radius + z.radius)) * 0.4;
        const angle = Math.atan2(z.y - y, z.x - x);
        this.hitZombie(z, Math.round(damage * falloff), Math.cos(angle) * 320, Math.sin(angle) * 320);
      }
    }
  }

  private updateChronoWatches(): void {
    const px = this.player.x;
    const py = this.player.y;
    for (const w of this.chronoWatches.values()) {
      if (w.collected) continue;
      if (Math.hypot(w.x - px, w.y - py) < 38) {
        w.collected = true;
        this.timeWatchCharges += 1;
        this.sound.playChestOpen();
        triggerHaptic([28, 25, 45], this.vibrationEnabled);
        this.addFloatingText(w.x, w.y - 32, '+1 ZAMAN SAATİ! [T]', '#72f4ff', 1.24);
        this.burstParticles(
          w.x,
          w.y - 10,
          20,
          ['#5ef2ff', '#a8fbff', '#ffd166', '#2188c4'],
          60,
          190,
          2.5,
          5.5,
          0.24,
          0.55
        );
        this.activeToast = {
          id: this.nextToastId++,
          type: 'shield',
          title: 'Zaman Saati Bulundu!',
          detail: 'İstediğin an [T] ile zamanı dondur ve bir zombinin üstünü büyüteçle ara!',
        };
        this.toastTimer = 3.6;
        this.pushHudSnapshot();
      }
    }
  }

  private pushHudSnapshot(): void {
    const p = this.player;
    const stats = this.getEffectivePlayerStats(
      p.weaponBoostTimer > 0,
      p.speedBoostTimer > 0
    );

    // Find nearest unopened surprise chest for compass guidance
    let nearestChestAngle: number | null = null;
    let nearestChestDist: number | null = null;
    for (const chest of this.chests.values()) {
      if (chest.opened) continue;
      const d = Math.hypot(chest.x - p.x, chest.y - p.y);
      if (nearestChestDist === null || d < nearestChestDist) {
        nearestChestDist = d;
        nearestChestAngle = Math.atan2(chest.y - p.y, chest.x - p.x);
      }
    }

    // Minimap blips within 680px radius
    const radarRange = 680;
    const minimapBlips: MinimapBlip[] = [];
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.aiState === 'ko') continue;
      const dx = z.x - p.x;
      const dy = z.y - p.y;
      if (dx * dx + dy * dy <= radarRange * radarRange) {
        minimapBlips.push({
          dx: dx / radarRange,
          dy: dy / radarRange,
          kind: z.archetype,
        });
      }
    }
    for (const chest of this.chests.values()) {
      if (chest.opened) continue;
      const dx = chest.x - p.x;
      const dy = chest.y - p.y;
      if (dx * dx + dy * dy <= radarRange * radarRange) {
        minimapBlips.push({
          dx: dx / radarRange,
          dy: dy / radarRange,
          kind: 'chest',
        });
      }
    }

    for (const list of this.materialPickups.values()) {
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (m.collected) continue;
        const dx = m.x - p.x;
        const dy = m.y - p.y;
        if (dx * dx + dy * dy <= radarRange * radarRange) {
          minimapBlips.push({
            dx: dx / radarRange,
            dy: dy / radarRange,
            kind: 'material',
          });
        }
      }
    }

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.depleted || v.fuel <= 0 || v === this.activeVehicle) continue;
      const dx = v.x - p.x;
      const dy = v.y - p.y;
      if (dx * dx + dy * dy <= radarRange * radarRange) {
        minimapBlips.push({
          dx: dx / radarRange,
          dy: dy / radarRange,
          kind: 'vehicle',
        });
      }
    }

    for (const w of this.chronoWatches.values()) {
      if (w.collected) continue;
      const dx = w.x - p.x;
      const dy = w.y - p.y;
      if (dx * dx + dy * dy <= radarRange * radarRange) {
        minimapBlips.push({
          dx: dx / radarRange,
          dy: dy / radarRange,
          kind: 'chrono_watch',
        });
      }
    }

    // Minimap blips for traps, AI companion, Extraction generators & helipad
    for (let i = 0; i < this.deployedTraps.length; i++) {
      const tr = this.deployedTraps[i];
      const dx = tr.x - p.x;
      const dy = tr.y - p.y;
      if (dx * dx + dy * dy <= radarRange * radarRange) {
        minimapBlips.push({ dx: dx / radarRange, dy: dy / radarRange, kind: 'trap' });
      }
    }
    if (this.aiAllyRuntime) {
      const dx = this.aiAllyRuntime.x - p.x;
      const dy = this.aiAllyRuntime.y - p.y;
      if (dx * dx + dy * dy <= radarRange * radarRange) {
        minimapBlips.push({ dx: dx / radarRange, dy: dy / radarRange, kind: 'ally' });
      }
    }
    if (this.extractionState.active) {
      for (let i = 0; i < this.extractionState.generators.length; i++) {
        const g = this.extractionState.generators[i];
        if (g.activated) continue;
        const dx = g.x - p.x;
        const dy = g.y - p.y;
        const clampedDist = Math.hypot(dx, dy) || 1;
        const factor = clampedDist > radarRange ? radarRange / clampedDist : 1;
        minimapBlips.push({
          dx: (dx * factor) / radarRange,
          dy: (dy * factor) / radarRange,
          kind: 'generator',
        });
      }
      if (this.extractionState.phase === 'holdout') {
        const dx = this.extractionState.helipadX - p.x;
        const dy = this.extractionState.helipadY - p.y;
        const clampedDist = Math.hypot(dx, dy) || 1;
        const factor = clampedDist > radarRange ? radarRange / clampedDist : 1;
        minimapBlips.push({
          dx: (dx * factor) / radarRange,
          dy: (dy * factor) / radarRange,
          kind: 'helipad',
        });
      }
    }
    if (this.worldEventState.activeEvent) {
      const ev = this.worldEventState.activeEvent;
      const dx = ev.x - p.x;
      const dy = ev.y - p.y;
      const clampedDist = Math.hypot(dx, dy) || 1;
      const factor = clampedDist > radarRange ? radarRange / clampedDist : 1;
      minimapBlips.push({
        dx: (dx * factor) / radarRange,
        dy: (dy * factor) / radarRange,
        kind: ev.kind === 'convoy_rescue' ? 'convoy' : 'airdrop',
      });
    }
    // Wave-3 Minimap Blips: Base Defense Core/Towers & Co-Op Teammates/Drops
    if (this.baseDefenseState.active) {
      const dx = this.baseDefenseState.coreX - p.x;
      const dy = this.baseDefenseState.coreY - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const factor = d > radarRange ? radarRange / d : 1;
      minimapBlips.push({ dx: (dx * factor) / radarRange, dy: (dy * factor) / radarRange, kind: 'core' });
    }
    for (const tw of this.baseDefenseState.towers) {
      const dx = tw.x - p.x;
      const dy = tw.y - p.y;
      if (dx * dx + dy * dy <= radarRange * radarRange) {
        minimapBlips.push({ dx: dx / radarRange, dy: dy / radarRange, kind: 'tower' });
      }
    }
    for (const mate of this.coopTeammates) {
      const dx = mate.x - p.x;
      const dy = mate.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const factor = d > radarRange ? radarRange / d : 1;
      minimapBlips.push({ dx: (dx * factor) / radarRange, dy: (dy * factor) / radarRange, kind: 'teammate' });
    }
    for (const drop of this.coopSupplyDrops) {
      const dx = drop.x - p.x;
      const dy = drop.y - p.y;
      if (dx * dx + dy * dy <= radarRange * radarRange) {
        minimapBlips.push({ dx: dx / radarRange, dy: dy / radarRange, kind: 'coop_drop' });
      }
    }

    const nearbyObs = this.getNearbyObstacles(p.x, p.y);
    const minimapObstacles: Array<{ dx: number; dy: number; w: number; h: number; isSafeHouse?: boolean }> = [];
    for (let i = 0; i < nearbyObs.length; i++) {
      const o = nearbyObs[i];
      if (o.kind !== 'building') continue;
      const cx = o.x + o.w * 0.5 - p.x;
      const cy = o.y + o.h * 0.5 - p.y;
      if (Math.abs(cx) < radarRange && Math.abs(cy) < radarRange) {
        minimapObstacles.push({
          dx: (o.x - p.x) / radarRange,
          dy: (o.y - p.y) / radarRange,
          w: o.w / radarRange,
          h: o.h / radarRange,
          isSafeHouse: o.isSafeHouse,
        });
      }
    }

    const activeBoss = this.zombies.find((z) => z.isBoss && z.aiState !== 'ko') ?? null;
    const activeBiomeBoss = activeBoss ? getBiomeBossSpec(this.activeRunMapId) : null;
    const extractionTarget = getExtractionObjectiveTarget(this.extractionState, p.x, p.y);
    const activeVehSpec = this.activeVehicle ? getVehicleModelSpec(this.activeVehicle.variant) : null;
    const livingZombiesCount = this.zombies.reduce((sum, z) => sum + (z.aiState === 'ko' ? 0 : 1), 0);

    this.callbacks.onHudUpdate({
      phase: this.phase,
      round: this.round,
      timeRemaining: this.timeRemaining,
      roundDuration: this.roundDuration,
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      coins: Math.round(this.coins),
      kills: this.kills,
      roundKills: this.roundKills,
      combo: this.combo,
      lives: this.lives,
      maxLives: this.maxLivesForRun,
      hp: Math.round(p.hp),
      displayHp: Math.round(p.displayHp),
      maxHp: Math.round(p.maxHp),
      shield: Math.round(p.shield),
      maxShield: Math.round(p.maxShield),
      upgrades: { ...this.upgrades },
      hunterId: this.hunterId,
      characterSkinId: this.characterSkinId,
      weaponName: stats.weaponName,
      speedBoostActive: p.speedBoostTimer > 0,
      weaponBoostActive: p.weaponBoostTimer > 0,
      protectionActive: p.protectionTimer > 0,
      protectionRemaining: Math.ceil(p.protectionTimer),
      hasSuperOrb: hasSuperOrb(this.upgrades),
      hasAllUpgradesMaxed: hasAllFourUpgradesMaxed(this.upgrades),
      isBossRound: isBossRound(this.round),
      bossName: activeBoss ? (activeBoss.bossName ?? getZombieArchetypeSpec('boss').label) : null,
      bossTier: activeBoss?.bossTier ?? 0,
      bossArmorPct: activeBoss ? Math.round(activeBoss.armor * 100) : 0,
      bossHp: activeBoss ? Math.round(activeBoss.hp) : 0,
      bossMaxHp: activeBoss ? Math.round(activeBoss.maxHp) : 0,
      bossDefeated: this.bossDefeated,
      chunksDiscovered: this.discoveredChunks.size,
      nearestChestAngle,
      nearestChestDist: nearestChestDist !== null ? Math.round(nearestChestDist) : null,
      chestToast: this.activeToast,
      materials: this.materials,
      activeBarricadeCount: this.playerBarricades.length,
      barricadePlacementMode: this.barricadePlacementMode,
      nearSafeHouse: this.nearbySafeHouse !== null,
      isRestingOnRoof: this.isRestingOnRoof,
      houseInterior: this.activeHouseInterior
        ? {
            ...this.activeHouseInterior,
            spots: this.activeHouseInterior.spots.map((s) => ({ ...s })),
            survivor: this.activeHouseInterior.survivor
              ? { ...this.activeHouseInterior.survivor }
              : null,
          }
        : null,
      inVehicle: this.activeVehicle !== null,
      nearVehicle: this.nearbyVehicle !== null,
      vehicleFuel: this.activeVehicle ? this.activeVehicle.fuel : 0,
      vehicleMaxFuel: this.activeVehicle ? this.activeVehicle.maxFuel : VEHICLE_MAX_FUEL,
      vehicleSpeedKmh: this.activeVehicle ? Math.round(this.activeVehicle.speed * 0.24) : 0,
      vehicleName: activeVehSpec ? activeVehSpec.nameTr : null,
      vehicleHasTurret: Boolean(
        activeVehSpec?.hasTurret ||
          computeVehicleUpgradeBonus(this.marketVehicleUpgrades).unlockTurretAll
      ),
      equippedWeaponId: this.equippedWeaponId,
      weaponLevels: { ...this.weaponLevels },
      equippedOutfitId: this.equippedOutfitId,
      outfitLevels: { ...this.outfitLevels },
      highestLevelReached: this.highestLevelReached,
      timeWatchCharges: this.timeWatchCharges,
      timeFrozen: this.phase === 'time_freeze',
      frozenZombieCount: livingZombiesCount,
      zombieInspection: this.zombieInspection
        ? {
            ...this.zombieInspection,
            spots: this.zombieInspection.spots.map((s) => ({ ...s })),
          }
        : null,
      lifestealActive: this.round > MAX_SHOTS_SCALING_ROUND,
      autoFire: this.autoFire,
      muted: this.sound.isMuted(),
      mapId: this.activeRunMapId,
      mapName: getGameMapSpec(this.activeRunMapId).nameTr,
      mapNameEn: getGameMapSpec(this.activeRunMapId).nameEn,
      biomeSystemStatus: this.buildBiomeSystemHudStatus(),
      hasPausedRun: this.hasPausedRun,
      continuousMission: { ...this.continuousMission },
      missionToast: this.missionToast,
      achievementToast: this.achievementToast,
      equippedTitleId: this.achievementsProfile.equippedTitleId,
      accountLevel: this.accountLevel,
      hordeEvent: toHordeHudState(
        this.hordeState,
        this.hordeState.phase === 'active'
          ? Math.max(this.hordeDangerIntensity, this.hordePeakDangerDuringWave)
          : this.hordeDangerIntensity,
        this.hordeKillsDuringWave
      ),
      hordeAlertToast: this.hordeAlertToast,
      hordeToast: this.hordeToast,
      systemStatusToast: this.systemStatusToast,
      bloodFilterEnabled: this.bloodFilterEnabled,
      lowEffectsMode: this.lowEffectsMode,
      tookDamageThisRound: this.tookDamageThisRound,
      minimapBlips,
      minimapObstacles,
      gameMode: this.gameMode,
      activeSkill: { ...this.activeSkill },
      roguelikePerks: { ...this.roguelikePerks },
      pendingPerkChoices: this.pendingPerkChoices ? [...this.pendingPerkChoices] : null,
      bossEnraged: Boolean(activeBoss?.bossEnraged),
      bossSpecialLabel: activeBiomeBoss
        ? activeBoss?.bossEnraged
          ? activeBiomeBoss.enrageTitleTr
          : activeBiomeBoss.specialDescTr
        : null,
      selectedTrapKind: this.selectedTrapKind,
      activeTrapCount: this.deployedTraps.length,
      equippedElement: this.weaponModLoadout.equippedElement,
      equippedAttachment: this.weaponModLoadout.equippedAttachment,
      droneLevel: this.companionConfig.droneLevel,
      droneActive: computeDroneStats(
        this.companionConfig.droneLevel,
        computeRoguelikeModifiers(this.roguelikePerks).droneOverclockStacks
      ).active,
      droneManualControl: this.isRestingOnRoof && this.roofDroneManualControl,
      allyHunterId: this.companionConfig.allyHunterId,
      extraction: {
        ...this.extractionState,
        generators: this.extractionState.generators.map((g) => ({ ...g })),
      },
      extractionTargetAngle: extractionTarget ? extractionTarget.angle : null,
      extractionTargetDist: extractionTarget ? Math.round(extractionTarget.dist) : null,
      extractionTargetLabel: extractionTarget ? extractionTarget.labelTr : null,
      weather: { ...this.weatherState },
      weeklyChallengeTitle:
        this.gameMode === 'weekly_challenge' ? this.activeWeeklyChallenge.titleTr : null,
      weeklyChallengeWeekId:
        this.gameMode === 'weekly_challenge' ? this.activeWeeklyChallenge.weekId : null,
      dash: { ...this.dashState },
      melee: { ...this.meleeState },
      worldEvent: this.worldEventState.activeEvent ? { ...this.worldEventState.activeEvent } : null,
      worldEventAngle: this.worldEventState.activeEvent
        ? Math.atan2(this.worldEventState.activeEvent.y - p.y, this.worldEventState.activeEvent.x - p.x)
        : null,
      worldEventDist: this.worldEventState.activeEvent
        ? Math.round(
            Math.hypot(this.worldEventState.activeEvent.x - p.x, this.worldEventState.activeEvent.y - p.y)
          )
        : null,
      bossRush: { ...this.bossRushState },
      ghostPaceDelta: (() => {
        const interp = interpolateGhostAtTime(this.activeGhostRun, this.runElapsedSec);
        return interp ? Math.round(this.score - interp.score) : null;
      })(),
      ghostName: this.activeGhostRun ? this.activeGhostRun.displayName : null,
      bossCores: this.weaponEvolutionState.bossCores,
      weaponEvolved: isWeaponEvolved(this.weaponEvolutionState, this.equippedWeaponId),
      hideoutDamageBonusPct: Math.round((computeHideoutBonuses(this.hideoutState).damageMult - 1) * 100),
      secondaryWeaponId: this.dualWieldLoadout.secondaryWeaponId,
      dualWieldActive: this.dualWieldLoadout.dualWieldActive,
      canDualWield: canActivateDualWield(
        this.equippedWeaponId,
        this.dualWieldLoadout.secondaryWeaponId,
        computeCurseEffects(this.activeCurses).singleWeaponLocked
      ),
      activeCurses: [...this.activeCurses],
      curseScoreMult: computeCurseEffects(this.activeCurses).scoreMult,
      baseDefense: {
        ...this.baseDefenseState,
        towers: this.baseDefenseState.towers.map((t) => ({ ...t })),
      },
      activeBounty: this.fieldBountyState.activeBounty ? { ...this.fieldBountyState.activeBounty } : null,
      vehicleTurretModule: this.vehicleTurretLoadout.equippedModule,
      vehicleNitro: { ...this.vehicleNitroState },
      tournamentRemainingSec: this.gameMode === 'tournament' ? Math.ceil(this.tournamentRemainingSec) : null,
      tournamentLeague: this.gameMode === 'tournament' ? resolveLeagueTier(this.score).id : null,
      coopRoomCode: this.coopRoomCode,
      coopTeammateCount: this.coopTeammates.length,
      coopSynergyPct: this.coopRoomCode
        ? Math.round((computeCoopSynergyMultiplier(p.x, p.y, this.coopTeammates).damageMult - 1) * 100)
        : 0,
      coopDownedRemaining: Math.ceil(this.coopDownedRemaining),
      coopCanReviveTeammate: Boolean(
        this.coopRoomCode &&
          this.coopDownedRemaining <= 0 &&
          this.coopTeammates.some((m) => m.downed && Math.hypot(m.x - p.x, m.y - p.y) <= COOP_REVIVE_RADIUS)
      ),
      replayFrameCount: this.replayBuffer.size(),
    });
  }

  private buildBiomeSystemHudStatus(): HudSnapshot['biomeSystemStatus'] {
    const spec = getGameMapSpec(this.activeRunMapId);
    if (spec.realm !== 'wilderness') return null;
    if (spec.biomeSystem === 'spore_bloom') {
      return {
        system: 'spore_bloom',
        labelTr: 'Şifa Pınarları & Orman Özü',
        labelEn: 'Healing Springs & Jungle Essence',
        activeBuffTr: this.inHealingSpring ? 'ŞİFA PINARI AKTİF (+CAN & KALKAN)' : null,
        activeBuffEn: this.inHealingSpring ? 'HEALING SPRING ACTIVE (+HP & SHIELD)' : null,
        accentColor: '#6ffce6',
      };
    }
    if (spec.biomeSystem === 'bog_tide') {
      return {
        system: 'bog_tide',
        labelTr: 'Ruh Fenerlerini Vur · Alan Patlaması',
        labelEn: 'Shoot Spirit Wisps · Spirit Nova',
        activeBuffTr: this.inSwampWater ? 'BATAKLIK SUYU (ZOMBİLER -%28 YAVAŞ)' : null,
        activeBuffEn: this.inSwampWater ? 'SWAMP MIRE (ZOMBIES -28% SLOW)' : null,
        accentColor: '#5cf7ee',
      };
    }
    if (spec.biomeSystem === 'solar_curse') {
      return {
        system: 'solar_curse',
        labelTr: 'Güneş Sunağı Döngüsü (16 sn)',
        labelEn: 'Solar Altar Cycle (16s)',
        activeBuffTr:
          this.solarPhase === 'active'
            ? 'GÜNEŞ PATLAMASI · 2× ALTIN & HIZLI ATIŞ'
            : this.solarPhase === 'warning'
              ? 'GÜNEŞ PATLAMASI YAKLAŞIYOR...'
              : null,
        activeBuffEn:
          this.solarPhase === 'active'
            ? 'SOLAR FLARE · 2× GOLD & RAPID FIRE'
            : this.solarPhase === 'warning'
              ? 'SOLAR FLARE INCOMING...'
              : null,
        accentColor: '#ffd966',
      };
    }
    if (spec.biomeSystem === 'crystal_resonance') {
      return {
        system: 'crystal_resonance',
        labelTr: 'Rezonans Kristali Yakınında Savaş',
        labelEn: 'Fight Near Resonance Crystals',
        activeBuffTr: this.inCrystalResonance
          ? 'KRİSTAL REZONANS · +1 DELME & ZİNCİR ŞİMŞEK'
          : null,
        activeBuffEn: this.inCrystalResonance
          ? 'CRYSTAL RESONANCE · +1 PIERCE & CHAIN LIGHTNING'
          : null,
        accentColor: '#8cf2ff',
      };
    }
    return {
      system: 'low_gravity',
      labelTr: 'Düşük Yerçekimi +%18 Hız · Plazma EMP',
      labelEn: 'Low Gravity +18% Speed · Plasma EMP',
      activeBuffTr: 'DÜŞÜK YERÇEKİMİ AKTİF (+%18 HIZ · 2× İTME)',
      activeBuffEn: 'LOW GRAVITY ACTIVE (+18% SPEED · 2× KNOCKBACK)',
      accentColor: '#ff70f3',
    };
  }

  private flushDeferredPersistence(force = false): void {
    if (this.achievementsStorageDirty) {
      this.achievementsStorageDirty = false;
      saveAchievementsProfile(this.achievementsProfile);
      if (force) {
        this.callbacks.onAchievementsUpdated?.(this.achievementsProfile, [], 0);
      }
    }
    if (this.missionStorageDirty) {
      this.missionStorageDirty = false;
      saveContinuousMissionState(this.continuousMission);
    }
    this.flushEarnedScorePoints();
  }

  private flushSurvivalSeconds(force: boolean): void {
    if (force) {
      this.flushEarnedScorePoints();
    }
    if (this.pendingSurvivalSeconds <= 0) return;
    if (!force && this.pendingSurvivalSeconds < 5) return;
    const secs = this.pendingSurvivalSeconds;
    this.pendingSurvivalSeconds = 0;
    this.recordAchievementDelta({ survivalSecondsDelta: secs });
  }

  private recordAchievementDelta(
    delta: Partial<{
      killsDelta: number;
      areasDelta: number;
      survivalSecondsDelta: number;
      roundReached: number;
      bossKillsDelta: number;
      chestsDelta: number;
      vehicleKillsDelta: number;
      houseDiscoveriesDelta: number;
    }>
  ): void {
    const res = evaluateAchievementProgress(this.achievementsProfile, delta);
    this.achievementsProfile = res.profile;
    this.achievementsStorageDirty = true;

    if (res.newlyUnlocked.length > 0) {
      this.achievementsStorageDirty = false;
      saveAchievementsProfile(res.profile);
      const lead = res.newlyUnlocked[res.newlyUnlocked.length - 1];
      this.achievementToast = {
        id: this.nextToastId++,
        achievementId: lead.id,
        nameTr: lead.nameTr,
        nameEn: lead.nameEn,
        titleTr: lead.titleTr,
        titleEn: lead.titleEn,
        tier: lead.tier,
        rewardTl: res.bonusTl,
      };
      this.achievementToastTimer = 5.4;
      this.sound.playMissionComplete();
      this.trauma = Math.min(0.6, this.trauma + 0.16);
      this.burstParticles(
        this.player.x,
        this.player.y - 14,
        28,
        ['#ffd966', '#f2b35e', '#ff85b3', '#ffffff'],
        75,
        245,
        3,
        6,
        0.28,
        0.65
      );
      this.addFloatingText(
        this.player.x,
        this.player.y - 54,
        `MADALYA: ${lead.nameTr.toUpperCase()} (+${res.bonusTl} ₺)`,
        '#ffd966',
        1.28
      );
      this.callbacks.onAchievementsUpdated?.(res.profile, res.newlyUnlocked, res.bonusTl);
      this.pushHudSnapshot();
    }
  }

  private recordMissionEvent(event: ContinuousMissionEvent): void {
    const res = applyContinuousMissionEvent(
      this.continuousMission,
      event,
      this.missionTargetOverride,
      this.getMissionContext()
    );
    if (!res.changed) return;

    this.continuousMission = res.state;
    this.missionStorageDirty = true;

    if (res.justCompleted && res.rewardTl > 0) {
      this.missionStorageDirty = false;
      saveContinuousMissionState(this.continuousMission);
      this.callbacks.onMissionTlEarned?.(res.rewardTl, { ...this.continuousMission });
      this.missionToast = {
        id: this.nextToastId++,
        title: res.completedTitle ?? this.continuousMission.title,
        rewardCoins: 0,
        rewardTl: res.rewardTl,
      };
      this.missionToastTimer = 4.8;
      this.sound.playMissionComplete();
      this.trauma = Math.min(0.55, this.trauma + 0.14);
      this.burstParticles(
        this.player.x,
        this.player.y - 12,
        26,
        ['#62e6b0', '#38d399', '#ffd166', '#ffffff'],
        75,
        240,
        3,
        6,
        0.26,
        0.62
      );
      this.addFloatingText(
        this.player.x,
        this.player.y - 50,
        `GÖREV TAMAM! +${res.rewardTl} ₺`,
        '#6ef2c8',
        1.28
      );
      this.pushHudSnapshot();
    }
  }

  // ---- 2.5D Oblique 3/4 Canvas2D Rendering ----
  private render(): void {
    this.cityRenderer.beginFrame();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Clear with deep charcoal night ground
    ctx.fillStyle = '#141618';
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    // Trauma-squared camera shake (disabled when Low-Effects Mode is active)
    const shakeMag = this.lowEffectsMode ? 0 : this.trauma * this.trauma * 13;
    const shakeX = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeY = shakeMag > 0 ? (Math.random() * 2 - 1) * shakeMag : 0;

    const S = WORLD_PERSPECTIVE_Y;
    const halfW = this.viewWidth * 0.5;
    const halfHWorld = (this.viewHeight * 0.5) / S;

    const camLeft = this.camX - halfW;
    const camRight = this.camX + halfW;
    const camTopWorld = this.camY - halfHWorld;
    const camBottomWorld = this.camY + halfHWorld;

    // Expanded chunk bounds account for steeper 3/4 oblique foreshortening & taller 3D building extrusion
    const minCx = worldToChunkCoord(camLeft - 180);
    const maxCx = worldToChunkCoord(camRight + 180);
    const minCy = worldToChunkCoord(camTopWorld - 160);
    const maxCy = worldToChunkCoord(camBottomWorld + 440);

    // ---- PASS A: Tilted Ground Plane (scaled by WORLD_PERSPECTIVE_Y = 0.72) ----
    ctx.save();
    ctx.translate(halfW + shakeX, this.viewHeight * 0.5 + shakeY);
    ctx.scale(1, S);
    ctx.translate(-this.camX, -this.camY);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const chunk = this.chunks.get(getChunkKey(cx, cy));
        if (chunk) {
          this.cityRenderer.renderChunkGround(ctx, chunk);
        }
      }
    }

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const chunk = this.chunks.get(getChunkKey(cx, cy));
        if (chunk) {
          this.cityRenderer.renderChunkCastShadows(ctx, chunk);
          this.cityRenderer.renderAnimatedGroundProps(ctx, chunk, this.worldTime);
        }
      }
    }

    this.renderAcidPools(ctx);
    this.renderTelegraphs(ctx);
    this.renderExpansionGround(ctx);
    // Tactical weapon flashlight beam sweeping the wet asphalt ahead of the hunter
    if (this.phase === 'playing' && !this.isRestingOnRoof && !this.activeVehicle) {
      this.renderTacticalFlashlight(ctx);
    }
    ctx.restore();

    // ---- PASS B: Upright 1:1 2.5D Y-Sorted Depth Pass ----
    ctx.save();
    ctx.translate(halfW + shakeX - this.camX, this.viewHeight * 0.5 + shakeY - this.camY * S);

    // 0. Grounded fallen zombie corpse remnants, interactive biome zones & spent bouncing shell casings
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const chunk = this.chunks.get(getChunkKey(cx, cy));
        if (chunk?.biomeZones && chunk.biomeZones.length > 0) {
          this.cityRenderer.renderBiomeZones(ctx, chunk, this.worldTime, {
            phase: this.solarPhase,
            progress: this.solarCycleTimer / 16,
          });
        }
      }
    }
    this.renderCorpses(ctx, camLeft, camRight, camTopWorld, camBottomWorld);
    this.renderShellCasings(ctx, camLeft, camRight, camTopWorld, camBottomWorld);

    const drawList: Array<{ sortY: number; draw: () => void }> = [];
    const p = this.player;

    // 1. Buildings, static barricades, and vertical city props (with strict viewport frustum culling)
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const chunk = this.chunks.get(getChunkKey(cx, cy));
        if (!chunk) continue;

        for (let i = 0; i < chunk.obstacles.length; i++) {
          const o = chunk.obstacles[i];
          if (o.kind === 'building') {
            const persp = computeBuildingPerspective3D(o, this.camX, this.camY);
            const minX = Math.min(o.x, persp.rx);
            const maxX = Math.max(o.x + o.w, persp.rx + o.w);
            const minYWorld = Math.min(o.y * S, persp.ry) / S;
            // Frustum cull offscreen buildings accounting for real-time 3D perspective roof shift & tall extrusion
            if (
              maxX < camLeft - 50 ||
              minX > camRight + 50 ||
              o.y + o.h < camTopWorld - 50 ||
              minYWorld > camBottomWorld + 50
            ) {
              continue;
            }
            const isRestingHere = this.isRestingOnRoof && this.restingBuilding === o;
            const highlightSafeHouse = Boolean(o.isSafeHouse && this.nearbySafeHouse === o);
            const fadeBehindPlayer =
              !this.isRestingOnRoof &&
              p.y < o.y + o.h &&
              p.x > minX - 24 &&
              p.x < maxX + 24 &&
              p.y * S > persp.ry - 24 &&
              p.y * S < (o.y + o.h) * S;

            drawList.push({
              sortY: o.y + o.h,
              draw: () => {
                this.cityRenderer.renderBuilding3D(ctx, o, this.worldTime, {
                  fadeBehindPlayer,
                  highlightSafeHouse,
                  isRestingHere,
                  camX: this.camX,
                  camY: this.camY,
                });
                // When resting on this Safe-House roof, draw Hunter standing on the perspective-shifted 3D roof deck!
                if (isRestingHere) {
                  const roofX = persp.rx + o.w * 0.5;
                  const roofY = persp.ry + o.h * S * 0.5;
                  this.renderPlayer(ctx, roofX, roofY);
                }
              },
            });
          } else if (o.kind === 'car') {
            if (
              o.x + o.w < camLeft - 60 ||
              o.x > camRight + 60 ||
              o.y + o.h < camTopWorld - 60 ||
              o.y > camBottomWorld + 80
            ) {
              continue;
            }
            drawList.push({
              sortY: o.y + o.h,
              draw: () => this.cityRenderer.renderWreckedCar3D(ctx, o),
            });
          } else if (o.kind === 'barricade') {
            if (
              o.x + o.w < camLeft - 60 ||
              o.x > camRight + 60 ||
              o.y + o.h < camTopWorld - 60 ||
              o.y > camBottomWorld + 80
            ) {
              continue;
            }
            drawList.push({
              sortY: o.y + o.h,
              draw: () => this.cityRenderer.renderStaticBarricade3D(ctx, o),
            });
          }
        }

        for (let i = 0; i < chunk.props.length; i++) {
          const prop = chunk.props[i];
          if (
            prop.x < camLeft - 90 ||
            prop.x > camRight + 90 ||
            prop.y < camTopWorld - 90 ||
            prop.y > camBottomWorld + 140
          ) {
            continue;
          }
          if (prop.kind === 'tree') {
            drawList.push({
              sortY: prop.y,
              draw: () => this.cityRenderer.renderDeadTree3D(ctx, prop, this.worldTime),
            });
          } else if (prop.kind === 'crate_pile') {
            drawList.push({
              sortY: prop.y,
              draw: () => this.cityRenderer.renderCratePile3D(ctx, prop),
            });
          } else if (prop.kind === 'barrel_fire') {
            drawList.push({
              sortY: prop.y,
              draw: () => this.cityRenderer.renderFireBarrel3D(ctx, prop, this.worldTime),
            });
          } else if (prop.kind === 'lamp') {
            drawList.push({
              sortY: prop.y,
              draw: () => this.cityRenderer.renderStreetLamp3D(ctx, prop, this.worldTime),
            });
          }
        }
      }
    }

    // 1b. Interactive 2.5D Drivable Street Vehicles
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (
        v.x < camLeft - 140 ||
        v.x > camRight + 140 ||
        v.y < camTopWorld - 140 ||
        v.y > camBottomWorld + 140
      ) {
        continue;
      }
      const isPlayerDriving = this.activeVehicle === v;
      const isNearbyPrompt = this.nearbyVehicle === v;
      const turretTarget = isPlayerDriving ? this.findNearestVisibleZombie(420) : null;
      const turretAngle = turretTarget
        ? Math.atan2(turretTarget.y - v.y, turretTarget.x - v.x)
        : v.angle;
      drawList.push({
        sortY: v.y + 14,
        draw: () =>
          this.cityRenderer.renderDrivableVehicle3D(ctx, v, this.worldTime, {
            isPlayerDriving,
            isNearbyPrompt,
            spritePair: this.sprites.vehicles[v.variant],
            turretAngle,
            steerAngle: isPlayerDriving ? this.vehicleSteerVisual : 0,
          }),
      });
    }

    // 1c. Rare Chrono Watch ("Zaman Saati") pickups
    for (const watch of this.chronoWatches.values()) {
      if (watch.collected) continue;
      if (
        watch.x > camLeft - 90 &&
        watch.x < camRight + 90 &&
        watch.y > camTopWorld - 90 &&
        watch.y < camBottomWorld + 90
      ) {
        drawList.push({
          sortY: watch.y,
          draw: () =>
            this.cityRenderer.renderChronoWatchPickup(
              ctx,
              watch,
              this.worldTime,
              this.sprites.chronoWatch
            ),
        });
      }
    }

    // 2. Player-deployed 3D barricades
    for (let i = 0; i < this.playerBarricades.length; i++) {
      const bar = this.playerBarricades[i];
      if (
        bar.x + bar.w < camLeft - 60 ||
        bar.x > camRight + 60 ||
        bar.y + bar.h < camTopWorld - 60 ||
        bar.y > camBottomWorld + 80
      ) {
        continue;
      }
      drawList.push({
        sortY: bar.y + bar.h,
        draw: () => this.cityRenderer.renderPlayerBarricade3D(ctx, bar),
      });
    }

    // 2b. Live mouse-cursor ghost preview while Web barricade placement mode is active
    if (
      this.phase === 'playing' &&
      this.barricadePlacementMode &&
      !this.isTouchDevice &&
      this.hasMouseMoved &&
      !this.isRestingOnRoof &&
      !this.activeVehicle &&
      !this.activeHouseInterior &&
      this.materials > 0
    ) {
      const worldPt = this.screenToWorld(this.mouseClientX, this.mouseClientY);
      const preview = computeBarricadePlacement(
        worldPt.x,
        worldPt.y,
        this.player.x,
        this.player.y,
        this.barricadeOrientationOverride
      );
      const previewValid = canPlaceBarricadeAt(
        preview,
        this.getNearbyObstacles(preview.cx, preview.cy)
      );
      drawList.push({
        sortY: preview.y + preview.h + 1,
        draw: () => {
          const S = WORLD_PERSPECTIVE_Y;
          const py = preview.y * S;
          const ph = preview.h * S;
          const ext = 26;
          const skew = 8;
          const rx = preview.x - skew;
          const ry = py - ext;
          const pulse = 0.72 + Math.sin(this.worldTime * 8) * 0.16;

          ctx.save();
          // Ground footprint shadow/glow
          ctx.fillStyle = previewValid
            ? `rgba(88, 232, 255, ${(0.22 * pulse).toFixed(3)})`
            : `rgba(255, 74, 74, ${(0.24 * pulse).toFixed(3)})`;
          ctx.fillRect(preview.x - 4, py - 3, preview.w + 8, ph + 6);

          // 3D Right oblique side wall
          ctx.fillStyle = previewValid
            ? 'rgba(22, 118, 146, 0.48)'
            : 'rgba(148, 32, 32, 0.48)';
          ctx.beginPath();
          ctx.moveTo(preview.x + preview.w, py);
          ctx.lineTo(preview.x + preview.w, py + ph);
          ctx.lineTo(rx + preview.w, ry + ph);
          ctx.lineTo(rx + preview.w, ry);
          ctx.closePath();
          ctx.fill();

          // 3D Front extruded face
          ctx.fillStyle = previewValid
            ? 'rgba(42, 168, 196, 0.44)'
            : 'rgba(196, 48, 48, 0.44)';
          ctx.beginPath();
          ctx.moveTo(preview.x, py + ph);
          ctx.lineTo(preview.x + preview.w, py + ph);
          ctx.lineTo(rx + preview.w, ry + ph);
          ctx.lineTo(rx, ry + ph);
          ctx.closePath();
          ctx.fill();

          // 3D Elevated top surface
          ctx.fillStyle = previewValid
            ? 'rgba(110, 238, 255, 0.36)'
            : 'rgba(255, 92, 92, 0.36)';
          ctx.fillRect(rx, ry, preview.w, ph);

          // Crisp 3D dashed wireframe edges
          ctx.strokeStyle = previewValid ? '#7df2ff' : '#ff6b6b';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(rx, ry, preview.w, ph);
          ctx.strokeRect(preview.x, py, preview.w, ph);
          ctx.beginPath();
          ctx.moveTo(preview.x, py + ph);
          ctx.lineTo(rx, ry + ph);
          ctx.moveTo(preview.x + preview.w, py + ph);
          ctx.lineTo(rx + preview.w, ry + ph);
          ctx.moveTo(preview.x + preview.w, py);
          ctx.lineTo(rx + preview.w, ry);
          ctx.stroke();
          ctx.setLineDash([]);

          if (!previewValid) {
            const cx = rx + preview.w * 0.5;
            const cy = ry + ph * 0.5;
            ctx.strokeStyle = '#ff9c9c';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(cx - 8, cy - 8);
            ctx.lineTo(cx + 8, cy + 8);
            ctx.moveTo(cx + 8, cy - 8);
            ctx.lineTo(cx - 8, cy + 8);
            ctx.stroke();
          }
          ctx.restore();
        },
      });
    }

    // 3. Surprise chests, material pickups, explosive barrels, coins
    for (const chest of this.chests.values()) {
      if (
        chest.x > camLeft - 90 &&
        chest.x < camRight + 90 &&
        chest.y > camTopWorld - 90 &&
        chest.y < camBottomWorld + 90
      ) {
        drawList.push({
          sortY: chest.y,
          draw: () => this.cityRenderer.renderSurpriseChest(ctx, chest, this.worldTime),
        });
      }
    }

    for (const list of this.materialPickups.values()) {
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (m.collected) continue;
        if (
          m.x > camLeft - 90 &&
          m.x < camRight + 90 &&
          m.y > camTopWorld - 90 &&
          m.y < camBottomWorld + 90
        ) {
          drawList.push({
            sortY: m.y,
            draw: () => this.cityRenderer.renderMaterialPickup(ctx, m, this.worldTime),
          });
        }
      }
    }

    for (const list of this.explosiveBarrels.values()) {
      for (let i = 0; i < list.length; i++) {
        const barrel = list[i];
        if (barrel.exploded) continue;
        if (
          barrel.x > camLeft - 90 &&
          barrel.x < camRight + 90 &&
          barrel.y > camTopWorld - 90 &&
          barrel.y < camBottomWorld + 90
        ) {
          drawList.push({
            sortY: barrel.y,
            draw: () => this.cityRenderer.renderExplosiveBarrel(ctx, barrel, this.worldTime),
          });
        }
      }
    }

    for (let i = 0; i < this.coinPickups.length; i++) {
      const coin = this.coinPickups[i];
      if (
        coin.x < camLeft - 48 ||
        coin.x > camRight + 48 ||
        coin.y < camTopWorld - 48 ||
        coin.y > camBottomWorld + 48
      ) {
        continue;
      }
      drawList.push({
        sortY: coin.y,
        draw: () => this.cityRenderer.renderCoin(ctx, coin, this.worldTime),
      });
    }

    // 4. Hunter (when on street level & not inside a vehicle) & Zombies
    if (!this.isRestingOnRoof && !this.activeVehicle) {
      drawList.push({
        sortY: p.y,
        draw: () => this.renderPlayer(ctx),
      });
    }

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (
        z.x < camLeft - 110 ||
        z.x > camRight + 110 ||
        z.y < camTopWorld - 110 ||
        z.y > camBottomWorld + 140
      ) {
        continue;
      }
      drawList.push({
        sortY: z.y,
        draw: () => this.renderZombie(ctx, z),
      });
    }

    // 4b. AI Companion Hunter (ground-sorted)
    if (this.aiAllyRuntime) {
      const allyRef = this.aiAllyRuntime;
      drawList.push({
        sortY: allyRef.y,
        draw: () => this.renderAiAlly(ctx, allyRef),
      });
    }

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (let i = 0; i < drawList.length; i++) {
      drawList[i].draw();
    }

    // 5. Projectiles, aerial Combat Drone (always flies above walls/rooftops) & muzzle flash
    this.renderProjectiles(ctx);
    const droneStatsDraw = computeDroneStats(
      this.companionConfig.droneLevel,
      computeRoguelikeModifiers(this.roguelikePerks).droneOverclockStacks
    );
    if (droneStatsDraw.active && this.phase === 'playing') {
      this.renderCombatDrone(ctx);
    }
    if (this.muzzleFlashTimer > 0) {
      const my = this.muzzleY * S - 14;
      const flashAlpha = Math.min(1, this.muzzleFlashTimer / 0.055);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bloom = ctx.createRadialGradient(this.muzzleX, my, 2, this.muzzleX, my, 82);
      bloom.addColorStop(0, `rgba(255, 245, 200, ${0.9 * flashAlpha})`);
      bloom.addColorStop(0.24, `rgba(255, 186, 78, ${0.48 * flashAlpha})`);
      bloom.addColorStop(0.65, `rgba(235, 118, 34, ${0.15 * flashAlpha})`);
      bloom.addColorStop(1, 'rgba(235, 118, 34, 0)');
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(this.muzzleX, my, 82, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5b. Active Crystal Chain-Lightning & EMP shock arcs
    if (this.biomeArcs.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < this.biomeArcs.length; i++) {
        const arc = this.biomeArcs[i];
        const alpha = Math.max(0, arc.life / arc.maxLife);
        const y1 = arc.y1 * S;
        const y2 = arc.y2 * S;
        const mx1 = arc.x1 + (arc.x2 - arc.x1) * 0.35 + (Math.random() - 0.5) * 18;
        const my1 = y1 + (y2 - y1) * 0.35 + (Math.random() - 0.5) * 14;
        const mx2 = arc.x1 + (arc.x2 - arc.x1) * 0.68 + (Math.random() - 0.5) * 18;
        const my2 = y1 + (y2 - y1) * 0.68 + (Math.random() - 0.5) * 14;
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(arc.x1, y1);
        ctx.lineTo(mx1, my1);
        ctx.lineTo(mx2, my2);
        ctx.lineTo(arc.x2, y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Particles & floating combat popups (projected to 2.5D oblique Y)
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      if (
        pt.x < camLeft - 24 ||
        pt.x > camRight + 24 ||
        pt.y < camTopWorld - 24 ||
        pt.y > camBottomWorld + 24
      ) {
        continue;
      }
      ctx.globalAlpha = Math.max(0, pt.alpha);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y * S - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      const alpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
      const fy = ft.y * S;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(15 * ft.scale)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0d0f11';
      ctx.fillText(ft.text, ft.x + 1, fy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, fy);
      ctx.restore();
    }

    ctx.restore(); // end Pass B world transform

    // 8. Screen-space biome atmosphere, night drizzle & floating ash/sparks (trimmed in Low-Effects Mode)
    const activePalette = getGameMapSpec(this.activeRunMapId).palette;
    if (!this.lowEffectsMode) {
      if (activePalette.atmosphereAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = activePalette.atmosphereAlpha;
        ctx.fillStyle = activePalette.atmosphereTint;
        ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle =
        this.activeRunMapId === 'frozen_outpost'
          ? 'rgba(226, 245, 255, 1)'
          : this.activeRunMapId === 'crimson_desert' || this.activeRunMapId === 'sunken_temple'
            ? 'rgba(248, 198, 122, 0.85)'
            : this.activeRunMapId === 'industrial_foundry'
              ? 'rgba(255, 162, 72, 0.85)'
              : this.activeRunMapId === 'obsidian_citadel'
                ? 'rgba(255, 92, 58, 0.9)'
                : this.activeRunMapId === 'toxic_harbor'
                  ? 'rgba(132, 245, 148, 0.72)'
                  : this.activeRunMapId === 'ancient_jungle'
                    ? 'rgba(164, 248, 152, 0.7)'
                    : this.activeRunMapId === 'cursed_swamp'
                      ? 'rgba(92, 245, 238, 0.68)'
                      : this.activeRunMapId === 'crystal_cavern'
                        ? 'rgba(148, 224, 255, 0.72)'
                        : this.activeRunMapId === 'meteor_crater'
                          ? 'rgba(248, 114, 255, 0.82)'
                          : 'rgba(182, 206, 224, 1)';
      ctx.lineWidth =
        this.activeRunMapId === 'frozen_outpost'
          ? 2.1
          : this.activeRunMapId === 'crimson_desert' || this.activeRunMapId === 'sunken_temple'
            ? 1.4
            : 1;
      // Batch all weather streaks into a single GPU stroke draw call
      ctx.globalAlpha = 0.08;
      ctx.beginPath();
      for (let i = 0; i < this.drizzleStreaks.length; i++) {
        const r = this.drizzleStreaks[i];
        if (this.activeRunMapId === 'crimson_desert' || this.activeRunMapId === 'sunken_temple') {
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - r.len * 1.45, r.y + r.len * 0.22);
        } else if (this.activeRunMapId === 'frozen_outpost') {
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - r.len * 0.45, r.y + r.len * 0.55);
        } else if (
          this.activeRunMapId === 'industrial_foundry' ||
          this.activeRunMapId === 'obsidian_citadel' ||
          this.activeRunMapId === 'meteor_crater'
        ) {
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x + 2, r.y + r.len * 0.35);
        } else {
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - r.len * 0.24, r.y + r.len);
        }
      }
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = activePalette.ambientSparkColor;
      for (let i = 0; i < this.ashMotes.length; i++) {
        const m = this.ashMotes[i];
        const dSize = m.size * (0.65 + m.depth * 0.55);
        ctx.globalAlpha = m.alpha * Math.min(1, 0.55 + m.depth * 0.45);
        if (
          this.activeRunMapId === 'frozen_outpost' ||
          this.activeRunMapId === 'toxic_harbor' ||
          isWildernessMap(this.activeRunMapId)
        ) {
          ctx.beginPath();
          ctx.arc(m.x, m.y, dSize * 0.72, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(m.x, m.y, dSize, dSize);
        }
      }
      ctx.globalAlpha = 1;

      // Cached 3D horizon atmospheric depth haze & peripheral night vignette (rebuilt ONLY on viewport resize)
      if (
        !this.cachedNightVignette ||
        !this.cachedDepthHaze ||
        this.cachedVigW !== this.viewWidth ||
        this.cachedVigH !== this.viewHeight
      ) {
        this.cachedVigW = this.viewWidth;
        this.cachedVigH = this.viewHeight;
        const haze = ctx.createLinearGradient(0, 0, 0, this.viewHeight * 0.32);
        haze.addColorStop(0, 'rgba(14, 24, 38, 0.20)');
        haze.addColorStop(0.55, 'rgba(14, 24, 38, 0.06)');
        haze.addColorStop(1, 'rgba(14, 24, 38, 0)');
        this.cachedDepthHaze = haze;

        const vig = ctx.createRadialGradient(
          this.viewWidth * 0.5,
          this.viewHeight * 0.5,
          Math.min(this.viewWidth, this.viewHeight) * 0.40,
          this.viewWidth * 0.5,
          this.viewHeight * 0.5,
          Math.max(this.viewWidth, this.viewHeight) * 0.74
        );
        vig.addColorStop(0, 'rgba(6, 10, 14, 0)');
        vig.addColorStop(1, 'rgba(5, 8, 12, 0.24)');
        this.cachedNightVignette = vig;
      }
      ctx.fillStyle = this.cachedDepthHaze;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight * 0.32);
      ctx.fillStyle = this.cachedNightVignette;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }

    // Dynamic Weather (Rain / Fog / Sandstorm) & Blackout Darkness Cone with Tactical Flashlight Cutout
    if (this.phase === 'playing' || this.phase === 'time_freeze') {
      this.renderDynamicWeatherOverlay(ctx, S);
    }

    // Critical low HP peripheral frame pulse (clean coral border cue preserved in all modes)
    if (this.phase === 'playing' && this.player.hp / this.player.maxHp < 0.32) {
      const pulse = this.lowEffectsMode ? 0.32 : 0.24 + Math.sin(this.worldTime * 7) * 0.1;
      ctx.strokeStyle = `rgba(255, 116, 101, ${pulse})`;
      ctx.lineWidth = this.lowEffectsMode ? 10 : 18;
      ctx.strokeRect(0, 0, this.viewWidth, this.viewHeight);
    }

    // Horde danger blood-splatter & peak crimson mist are rendered by dedicated RAF-optimized HordeDangerOverlay canvas.

    // Frozen-Time Chrono Stasis overlay & clickable zombie inspection targets
    if (this.phase === 'time_freeze') {
      ctx.save();
      ctx.fillStyle = 'rgba(14, 58, 86, 0.28)';
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
      ctx.strokeStyle = 'rgba(94, 242, 255, 0.65)';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, this.viewWidth - 6, this.viewHeight - 6);

      // Draw glowing cyan selection brackets over every frozen zombie in viewport
      if (!this.zombieInspection) {
        const halfW = this.viewWidth * 0.5;
        const halfH = this.viewHeight * 0.5;
        ctx.font = '700 12px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        for (let i = 0; i < this.zombies.length; i++) {
          const z = this.zombies[i];
          if (z.aiState === 'ko') continue;
          const sx = halfW + (z.x - this.camX);
          const sy = halfH + (z.y - this.camY) * WORLD_PERSPECTIVE_Y - 20;
          if (sx < -40 || sx > this.viewWidth + 40 || sy < -40 || sy > this.viewHeight + 40) continue;

          const r = z.radius + 18;
          ctx.strokeStyle = '#6cf6ff';
          ctx.lineWidth = 2.4;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = 'rgba(7, 22, 32, 0.92)';
          ctx.fillRect(sx - 56, sy - r - 22, 112, 18);
          ctx.strokeStyle = '#6cf6ff';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx - 56, sy - r - 22, 112, 18);
          ctx.fillStyle = '#a8fbff';
          ctx.fillText('ÜSTÜNÜ ARA (TIKLA)', sx, sy - r - 9);
        }
      }
      ctx.restore();
    }

    // Crisp tactical crosshair on desktop while playing
    if (this.phase === 'playing' && !this.isTouchDevice && this.hasMouseMoved) {
      const rect = this.canvas.getBoundingClientRect();
      const cx = this.mouseClientX - rect.left;
      const cy = this.mouseClientY - rect.top;
      this.renderCrosshair(ctx, cx, cy);
    }

    ctx.restore();
  }

  private renderTacticalFlashlight(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    const beamLen = 335;
    const halfSpread = 0.36; // ~41° tactical rail flashlight cone
    if (!this.cachedFlashlightMainGrad) {
      const grad = ctx.createRadialGradient(14, 0, 8, 14, 0, beamLen);
      grad.addColorStop(0, 'rgba(255, 244, 212, 0.19)');
      grad.addColorStop(0.38, 'rgba(240, 228, 192, 0.095)');
      grad.addColorStop(0.76, 'rgba(210, 218, 225, 0.032)');
      grad.addColorStop(1, 'rgba(210, 218, 225, 0)');
      this.cachedFlashlightMainGrad = grad;
    }
    if (!this.cachedFlashlightCoreGrad) {
      const coreGrad = ctx.createRadialGradient(14, 0, 4, 14, 0, beamLen * 0.72);
      coreGrad.addColorStop(0, 'rgba(255, 250, 228, 0.12)');
      coreGrad.addColorStop(0.55, 'rgba(255, 240, 200, 0.045)');
      coreGrad.addColorStop(1, 'rgba(255, 240, 200, 0)');
      this.cachedFlashlightCoreGrad = coreGrad;
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.aimAngle);
    ctx.globalCompositeOperation = 'lighter';

    ctx.fillStyle = this.cachedFlashlightMainGrad;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.arc(12, 0, beamLen, -halfSpread, halfSpread);
    ctx.closePath();
    ctx.fill();

    // Subtle tight central hot-spot beam
    ctx.fillStyle = this.cachedFlashlightCoreGrad;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.arc(12, 0, beamLen * 0.72, -halfSpread * 0.45, halfSpread * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private renderShellCasings(
    ctx: CanvasRenderingContext2D,
    camLeft: number,
    camRight: number,
    camTopWorld: number,
    camBottomWorld: number
  ): void {
    const S = WORLD_PERSPECTIVE_Y;
    for (let i = 0; i < this.shellCasings.length; i++) {
      const s = this.shellCasings[i];
      if (
        s.x < camLeft - 36 ||
        s.x > camRight + 36 ||
        s.y < camTopWorld - 36 ||
        s.y > camBottomWorld + 36
      ) {
        continue;
      }
      const spec = getWeaponCasingSpec(s.weaponId);
      const alpha = Math.min(1, s.life / 0.55);
      const sx = s.x;
      const groundY = s.y * S + 6;
      const bodyY = groundY - s.z;
      const halfL = spec.length * 0.5;
      const halfT = spec.thickness * 0.5;

      ctx.save();
      // Ground shadow scaled to casing size
      ctx.globalAlpha = alpha * 0.45;
      ctx.fillStyle = '#060709';
      ctx.beginPath();
      ctx.ellipse(sx, groundY, Math.max(2.4, halfL * 0.85), Math.max(1.2, halfT * 0.72), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha;
      ctx.translate(sx, bodyY);
      ctx.rotate(s.rot);

      if (spec.shape === 'shotgun_hull') {
        // Colored plastic hull (crimson / dark-green / flare-orange) + metallic brass rim base
        const hullLen = spec.length * 0.68;
        ctx.fillStyle = spec.bodyColor;
        ctx.fillRect(-halfL, -halfT, hullLen, spec.thickness);
        ctx.fillStyle = spec.rimColor;
        ctx.fillRect(-halfL + hullLen, -halfT, spec.length - hullLen, spec.thickness);
        ctx.fillStyle = spec.highlightColor;
        ctx.fillRect(-halfL + 0.6, -halfT + 0.4, hullLen * 0.65, Math.max(0.7, spec.thickness * 0.28));
      } else if (spec.shape === 'grenade_hull') {
        // Chunky 40mm grenade casing with brass base & red ordnance band
        ctx.fillStyle = spec.bodyColor;
        ctx.fillRect(-halfL, -halfT, spec.length * 0.72, spec.thickness);
        ctx.fillStyle = spec.rimColor;
        ctx.fillRect(halfL - spec.length * 0.3, -halfT - 0.3, spec.length * 0.3, spec.thickness + 0.6);
        if (spec.bandColor) {
          ctx.fillStyle = spec.bandColor;
          ctx.fillRect(-halfL + 1.2, -halfT, 2.2, spec.thickness);
        }
        ctx.fillStyle = spec.highlightColor;
        ctx.fillRect(-halfL + 0.8, -halfT + 0.5, spec.length * 0.55, 1.0);
      } else if (spec.shape === 'bottleneck') {
        // Tapered high-velocity rifle / sniper / AK cartridge
        const bodyLen = spec.length * 0.65;
        ctx.fillStyle = spec.bodyColor;
        ctx.fillRect(-halfL, -halfT, bodyLen, spec.thickness);
        // Tapered neck tip
        ctx.fillRect(-halfL + bodyLen, -halfT * 0.68, spec.length - bodyLen, spec.thickness * 0.68);
        // Base rim
        ctx.fillStyle = spec.rimColor;
        ctx.fillRect(-halfL - 0.4, -halfT - 0.25, 1.4, spec.thickness + 0.5);
        if (spec.bandColor) {
          ctx.fillStyle = spec.bandColor;
          ctx.fillRect(-halfL + bodyLen * 0.45, -halfT, 1.6, spec.thickness);
        }
        ctx.fillStyle = spec.highlightColor;
        ctx.fillRect(-halfL + 1.2, -halfT + 0.35, bodyLen * 0.6, 0.75);
      } else if (spec.shape === 'magnum') {
        // Thick rimmed copper-brass revolver magnum casing
        ctx.fillStyle = spec.bodyColor;
        ctx.fillRect(-halfL, -halfT, spec.length, spec.thickness);
        ctx.fillStyle = spec.rimColor;
        ctx.fillRect(-halfL - 0.5, -halfT - 0.4, 1.6, spec.thickness + 0.8);
        ctx.fillStyle = spec.highlightColor;
        ctx.fillRect(-halfL + 1.3, -halfT + 0.35, spec.length * 0.55, 0.8);
      } else {
        // Compact pistol brass or rapid-fire silver steel casing
        ctx.fillStyle = spec.bodyColor;
        ctx.fillRect(-halfL, -halfT, spec.length, spec.thickness);
        ctx.fillStyle = spec.rimColor;
        ctx.fillRect(-halfL, -halfT, 1.2, spec.thickness);
        ctx.fillStyle = spec.highlightColor;
        ctx.fillRect(-halfL + 1.2, -halfT + 0.3, spec.length * 0.55, 0.7);
      }
      ctx.restore();
    }
  }

  private renderAcidPools(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.acidPools.length; i++) {
      const pool = this.acidPools[i];
      const fade = Math.min(1, pool.life / 0.8);
      const pulse = 1 + Math.sin(this.worldTime * 6 + pool.id) * 0.05;
      ctx.save();
      ctx.globalAlpha = fade * 0.62;
      ctx.fillStyle = '#3d8f24';
      ctx.beginPath();
      ctx.ellipse(pool.x, pool.y, pool.radius * pulse, pool.radius * 0.72 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9cf55b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#a7ff6b';
      ctx.globalAlpha = fade * 0.45;
      ctx.beginPath();
      ctx.ellipse(pool.x - 6, pool.y - 3, pool.radius * 0.42, pool.radius * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderTelegraphs(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.aiState !== 'windup') continue;

      if (z.isBoss) {
        if (z.bossAttackKind === 'slam') {
          const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 18);
          ctx.fillStyle = `rgba(255, 61, 139, ${0.14 + pulse * 0.14})`;
          ctx.beginPath();
          ctx.arc(z.x, z.y, 136, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 92, 160, 0.92)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(z.x, z.y, 136, 0, Math.PI * 2);
          ctx.stroke();
        } else if (z.bossAttackKind === 'acid_nova') {
          ctx.strokeStyle = 'rgba(130, 245, 92, 0.88)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(z.x, z.y, z.radius + 18, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 6; k++) {
            const a = z.angle + (k * Math.PI * 2) / 6;
            ctx.beginPath();
            ctx.moveTo(z.x + Math.cos(a) * (z.radius + 8), z.y + Math.sin(a) * (z.radius + 8));
            ctx.lineTo(z.x + Math.cos(a) * (z.radius + 64), z.y + Math.sin(a) * (z.radius + 64));
            ctx.stroke();
          }
        } else {
          ctx.save();
          ctx.translate(z.x, z.y);
          ctx.rotate(Math.atan2(z.chargeDirY, z.chargeDirX));
          ctx.fillStyle = 'rgba(255, 61, 139, 0.25)';
          ctx.fillRect(0, -30, 225, 60);
          ctx.strokeStyle = 'rgba(255, 110, 170, 0.92)';
          ctx.lineWidth = 2.6;
          ctx.strokeRect(0, -30, 225, 60);
          ctx.restore();
        }
      } else if (z.archetype === 'brute') {
        // Red ground charge corridor telegraph
        ctx.save();
        ctx.translate(z.x, z.y);
        ctx.rotate(Math.atan2(z.chargeDirY, z.chargeDirX));
        ctx.fillStyle = 'rgba(218, 56, 46, 0.22)';
        ctx.fillRect(0, -22, 165, 44);
        ctx.strokeStyle = 'rgba(245, 92, 72, 0.78)';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, -22, 165, 44);
        ctx.restore();
      } else if (z.archetype === 'spitter') {
        // Glowing acid charge ring
        ctx.strokeStyle = 'rgba(123, 224, 74, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Melee swipe warning ring
        ctx.strokeStyle = 'rgba(235, 76, 66, 0.78)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D, overrideX?: number, overrideY?: number): void {
    const p = this.player;
    const S = WORLD_PERSPECTIVE_Y;
    const px = overrideX ?? p.x;
    const py = overrideY ?? p.y * S;
    const customDirMap =
      this.characterSkinId !== 'default'
        ? this.sprites.customHunters[this.characterSkinId]
        : undefined;
    const frames = customDirMap?.[p.facing] ?? this.sprites.hunters[this.hunterId][p.facing];
    const moving = overrideX === undefined && Math.hypot(p.vx, p.vy) > 10;
    const hunterStride = getStridePixels('hunter');
    const frameIdx = getWalkFrameIndex(p.walkDist, moving, hunterStride);
    const sprite = frames[frameIdx] || frames[0];

    // Articulated leg stride, knee lift, torso bob/lean, and head delay are baked into frames 1..8.
    // Keep only gentle idle breathing when standing still and crisp weapon recoil kick when firing.
    const strideAngle = (p.walkDist / hunterStride) * Math.PI * 2;
    const idleBreathY = moving ? 0 : Math.sin(this.worldTime * 3.1) * 0.9;
    const recoilTilt = overrideX !== undefined ? 0 : -Math.cos(p.aimAngle) * p.recoil * 0.065;
    const scaleX = moving ? 1 : 1 + Math.sin(this.worldTime * 3.1) * 0.012;
    const scaleY = moving ? 1 : 1 - Math.sin(this.worldTime * 3.1) * 0.012;
    const recoilX = overrideX !== undefined ? 0 : -Math.cos(p.aimAngle) * p.recoil * 4.2;
    const recoilY = overrideX !== undefined ? 0 : -Math.sin(p.aimAngle) * p.recoil * 4.2 * S;

    // Directional 3D human cast shadow extending toward bottom-right (matching unified world sun angle)
    const shadowScale = moving ? 1 - Math.abs(Math.sin(strideAngle)) * 0.075 : 1;
    ctx.fillStyle = 'rgba(4, 6, 10, 0.28)';
    ctx.beginPath();
    ctx.ellipse(px + 22, py + 17, 27 * shadowScale, 10.5 * shadowScale, 0.44, 0, Math.PI * 2);
    ctx.fill();
    // Cast head silhouette tip along the shadow axis
    ctx.fillStyle = 'rgba(4, 6, 10, 0.22)';
    ctx.beginPath();
    ctx.ellipse(px + 42, py + 27, 9.5 * shadowScale, 5.2 * shadowScale, 0.44, 0, Math.PI * 2);
    ctx.fill();

    // Soft 2-layer grounded contact AO shadow beneath boots
    ctx.fillStyle = 'rgba(5, 7, 10, 0.26)';
    ctx.beginPath();
    ctx.ellipse(px + 2, py + 9, 25 * shadowScale, 11.8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(5, 7, 10, 0.62)';
    ctx.beginPath();
    ctx.ellipse(px, py + 8, 18.5 * shadowScale, 8.4 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle ground-plane weapon shadow line when aiming on street level
    if (overrideX === undefined) {
      const aimCos = Math.cos(p.aimAngle);
      const aimSin = Math.sin(p.aimAngle);
      ctx.strokeStyle = 'rgba(4, 6, 10, 0.28)';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px + 10, py + 12);
      ctx.lineTo(px + 10 + aimCos * 26, py + 12 + aimSin * 26 * S);
      ctx.stroke();
    }

    // Crisp dual-stroke player foot locator ring (dark backing + off-white inner) for readability on all 11 biomes
    ctx.save();
    ctx.strokeStyle = 'rgba(21, 25, 30, 0.84)';
    ctx.lineWidth = p.hurtFlash > 0 ? 4.4 : 3.6;
    ctx.beginPath();
    ctx.ellipse(px, py + 7, 19.5, 9.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = p.hurtFlash > 0 ? '#FF7465' : 'rgba(244, 239, 230, 0.82)';
    ctx.lineWidth = p.hurtFlash > 0 ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.ellipse(px, py + 7, 19.5, 9.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Equipped Outfit Tier Trim Ring around hunter's boots (shows equipped armor tier clearly!)
    const outfitSpec = OUTFIT_MAP[this.equippedOutfitId];
    if (outfitSpec && outfitSpec.index > 0) {
      ctx.save();
      ctx.strokeStyle = outfitSpec.trimHex;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = outfitSpec.index >= 7 ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.ellipse(px, py + 7, 22, 10.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Active shield energy ring around hunter's feet when shield > 0 (Gece Devriyesi turquoise)
    if (p.shield > 0) {
      const shieldAlpha = 0.34 + (p.shield / Math.max(1, p.maxShield)) * 0.3;
      ctx.strokeStyle = `rgba(102, 217, 195, ${shieldAlpha})`;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(px, py + 7, 25.5, 12.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active speed/weapon chest buff aura
    if (p.speedBoostTimer > 0) {
      ctx.strokeStyle = 'rgba(63, 196, 132, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py + 7, 29, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (p.weaponBoostTimer > 0) {
      ctx.strokeStyle = 'rgba(245, 186, 62, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py + 7, 32, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Extra Zombie Protection dome from max-level Surprise Chests (-60% damage)
    if (p.protectionTimer > 0) {
      const pulse = 0.52 + 0.28 * Math.sin(this.worldTime * 7);
      ctx.save();
      ctx.fillStyle = `rgba(88, 232, 255, ${0.12 + pulse * 0.08})`;
      ctx.beginPath();
      ctx.ellipse(px, py - 18, 34, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(110, 242, 255, ${pulse})`;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.ellipse(px, py - 18, 35, 43, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Resting heal pulse ring on Safe-House roof
    if (overrideX !== undefined) {
      const pulse = 0.45 + 0.35 * Math.sin(this.worldTime * 4.5);
      ctx.strokeStyle = `rgba(110, 245, 204, ${pulse})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(px, py + 6, 30, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw articulated Hunter walk-cycle sprite (targetH=86 compensates for 16px vertical limb padding)
    const targetH = 86;
    const scale = targetH / sprite.height;
    const drawW = sprite.width * scale;
    const drawH = sprite.height * scale;

    const drawHeldWeapon = () => {
      if (overrideX !== undefined) return; // Resting safely on roof without gun drawn
      const weaponSprite = this.sprites.weapons[this.equippedWeaponId];
      if (!weaponSprite) return;
      const hold = getWeaponHandHoldSpec(this.equippedWeaponId);
      const aim = p.aimAngle;
      const facingLeft = Math.cos(aim) < 0;
      const drawW = hold.drawLength;
      const drawH = (weaponSprite.height / Math.max(1, weaponSprite.width)) * drawW;
      const handAnchorX = px + recoilX + Math.cos(aim) * hold.forwardOffset;
      const handAnchorY = py - 24 + idleBreathY + recoilY + Math.sin(aim) * (hold.forwardOffset * 0.55) + hold.gripOffsetY;

      ctx.save();
      if (p.invulnTimer > 0 && Math.floor(this.worldTime * 18) % 2 === 0 && this.phase === 'playing') {
        ctx.globalAlpha = 0.72;
      }
      ctx.translate(handAnchorX, handAnchorY);
      ctx.rotate(aim);
      if (facingLeft) {
        ctx.scale(1, -1);
      }
      // Subtle metallic rim aura when weapon boost buff is active (avoid costly shadowBlur on mobile)
      if (p.weaponBoostTimer > 0 && !this.isMobilePerfMode) {
        ctx.shadowColor = 'rgba(255, 206, 84, 0.85)';
        ctx.shadowBlur = 7;
      }
      // Draw sprite anchored slightly behind grip so barrel extends cleanly forward along +X
      ctx.drawImage(weaponSprite.canvas, -drawW * 0.26, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    };

    const aimingNorth = Math.sin(p.aimAngle) < -0.35;
    if (aimingNorth) {
      drawHeldWeapon();
    }

    ctx.save();
    if (p.invulnTimer > 0 && Math.floor(this.worldTime * 18) % 2 === 0 && this.phase === 'playing') {
      ctx.globalAlpha = 0.72;
    }

    ctx.translate(px + recoilX, py + recoilY + 8);
    ctx.rotate(recoilTilt);
    ctx.scale(scaleX, scaleY);
    ctx.drawImage(sprite.canvas, -drawW * 0.5, idleBreathY - drawH * sprite.footY, drawW, drawH);

    // Subtle crisp light silhouette halo & brief white/coral contour flash on hit
    if (p.hurtFlash > 0) {
      ctx.strokeStyle = 'rgba(255, 244, 236, 0.92)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, -28, 21, 31, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 116, 101, 0.30)';
      ctx.fill();
    }
    ctx.restore();

    if (!aimingNorth) {
      drawHeldWeapon();
    }

    // Orbiting Prismatic Super Orb (Süper Renkli Küre) with 3D ground shadow projection
    if (hasSuperOrb(this.upgrades)) {
      const orbAngle = this.worldTime * 3.1;
      const orbX = px + Math.cos(orbAngle) * 34;
      const orbY = py - 24 + Math.sin(orbAngle) * 14;
      const hue = (this.worldTime * 130) % 360;
      ctx.save();
      // Ground shadow directly beneath elevated orbiting orb
      ctx.fillStyle = 'rgba(4, 6, 10, 0.32)';
      ctx.beginPath();
      ctx.ellipse(orbX + 4, py + 10 + Math.sin(orbAngle) * 10, 8.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsla(${hue}, 95%, 64%, 0.35)`;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsl(${hue}, 95%, 65%)`;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(orbX - 2, orbY - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Second counter-orbiting golden-cyan Mastery Orb when all 4 upgrades are maxed
      if (hasAllFourUpgradesMaxed(this.upgrades)) {
        const masterAngle = -this.worldTime * 3.8 + Math.PI;
        const mx = px + Math.cos(masterAngle) * 40;
        const my = py - 26 + Math.sin(masterAngle) * 16;
        ctx.fillStyle = 'rgba(4, 6, 10, 0.28)';
        ctx.beginPath();
        ctx.ellipse(mx + 4, py + 10 + Math.sin(masterAngle) * 11, 7.5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(110, 242, 255, 0.34)';
        ctx.beginPath();
        ctx.arc(mx, my, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(mx, my, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(mx - 1.5, my - 1.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle directional aim laser hint when on street level
    if (this.phase === 'playing' && overrideX === undefined) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 206, 118, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(p.aimAngle) * 26, py - 6 + Math.sin(p.aimAngle) * 26 * S);
      ctx.lineTo(px + Math.cos(p.aimAngle) * 110, py - 6 + Math.sin(p.aimAngle) * 110 * S);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderZombie(ctx: CanvasRenderingContext2D, z: ZombieEntity): void {
    const S = WORLD_PERSPECTIVE_Y;
    const zx = z.x;
    const zy = z.y * S;
    const extraFrames =
      z.extraSkinIdx !== undefined && z.extraSkinIdx >= 0
        ? this.sprites.extraZombies[z.extraSkinIdx]?.[z.archetype]?.[z.facing]
        : undefined;
    const frames = extraFrames ?? this.sprites.zombies[z.variant][z.archetype][z.facing];
    const spec = getZombieArchetypeSpec(z.archetype);
    const isKo = z.aiState === 'ko';
    const koProgress = isKo ? 1 - Math.max(0, z.koTimer / 0.36) : 0;

    const zStride = getStridePixels(z.archetype);
    const zMoving =
      !isKo &&
      z.aiState !== 'windup' &&
      z.aiState !== 'recover' &&
      (this.phase === 'title' || Math.hypot(z.vx, z.vy) > 6);
    const phaseDist = z.walkDist + z.id * 11;
    const frameIdx = getWalkFrameIndex(phaseDist, zMoving, zStride);
    const sprite = frames[frameIdx] || frames[0];

    const scaleMult = spec.scale;
    const targetH = 82 * scaleMult;
    const scale = targetH / sprite.height;
    const drawW = sprite.width * scale;
    const drawH = sprite.height * scale;

    const strideAngle = (phaseDist / zStride) * Math.PI * 2;
    const shadowScale = zMoving ? 1 - Math.abs(Math.sin(strideAngle)) * 0.065 : 1;

    // Directional 3D cast shadow + soft 2-layer grounded contact AO shadow
    ctx.save();
    const baseShadowAlpha = isKo ? (1 - koProgress) * 0.45 : 0.56;
    if (!isKo || koProgress < 0.85) {
      ctx.globalAlpha = baseShadowAlpha * 0.5;
      ctx.fillStyle = '#04060a';
      ctx.beginPath();
      ctx.ellipse(
        zx + 21 * scaleMult,
        zy + 16 * scaleMult,
        25 * scaleMult * shadowScale,
        9.6 * scaleMult * shadowScale,
        0.44,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.globalAlpha = baseShadowAlpha * 0.36;
      ctx.beginPath();
      ctx.ellipse(
        zx + 39 * scaleMult,
        zy + 25 * scaleMult,
        8.6 * scaleMult * shadowScale,
        4.8 * scaleMult * shadowScale,
        0.44,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.globalAlpha = baseShadowAlpha * 0.44;
    ctx.fillStyle = '#050709';
    ctx.beginPath();
    ctx.ellipse(zx + 2, zy + 9, 22 * scaleMult * shadowScale, 10 * scaleMult * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = baseShadowAlpha;
    ctx.fillStyle = '#050709';
    ctx.beginPath();
    ctx.ellipse(zx, zy + 8, 16.5 * scaleMult * shadowScale, 7.4 * scaleMult * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Distinct diegetic tactical foot ring for specialty archetypes (Runner / Brute / Spitter / Boss)
    if (!isKo && z.archetype !== 'walker') {
      if (z.isBoss) {
        const bossPulse = 0.55 + 0.35 * Math.sin(this.worldTime * (z.bossEnraged ? 9.5 : 5.5));
        ctx.globalAlpha = bossPulse;
        ctx.strokeStyle = z.bossEnraged ? '#FF7465' : (z.bossBiomeAccent ?? '#ff3d8b');
        ctx.lineWidth = z.bossEnraged ? 4.8 : 3.5;
        ctx.beginPath();
        ctx.ellipse(zx, zy + 7, 24 * scaleMult, 11 * scaleMult, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = z.bossEnraged ? 0.72 : 0.4;
        ctx.strokeStyle = z.bossEnraged ? '#FFC461' : '#ffd166';
        ctx.lineWidth = z.bossEnraged ? 3 : 2;
        ctx.beginPath();
        ctx.ellipse(zx, zy + 7, (28 + bossPulse * 5) * scaleMult, (13 + bossPulse * 2.5) * scaleMult, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = z.archetype === 'brute' ? 0.78 : 0.62;
        ctx.strokeStyle = spec.accentColor;
        ctx.lineWidth = z.archetype === 'brute' ? 2.6 : 1.8;
        ctx.beginPath();
        ctx.ellipse(zx, zy + 7, 21 * scaleMult, 9.5 * scaleMult, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Elemental Burn / Frost Chill / EMP Stun visual indicator rings
    if (!isKo && ((z.burnTimer ?? 0) > 0 || (z.chillTimer ?? 0) > 0 || (z.stunTimer ?? 0) > 0)) {
      ctx.globalAlpha = 0.78;
      ctx.lineWidth = 2.2;
      ctx.strokeStyle =
        (z.stunTimer ?? 0) > 0
          ? '#7BE8FF'
          : (z.chillTimer ?? 0) > 0
            ? '#7EC8F2'
            : '#FF7465';
      ctx.setLineDash((z.stunTimer ?? 0) > 0 ? [4, 3] : []);
      ctx.beginPath();
      ctx.ellipse(zx, zy + 7, 19 * scaleMult, 8.8 * scaleMult, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    ctx.save();
    ctx.translate(zx, zy + 8);
    if (isKo) {
      // Smooth KO topple onto pavement (stays opaque so handoff to grounded corpse remnant is seamless)
      ctx.globalAlpha = 0.92;
      ctx.rotate(koProgress * 1.45 * z.flankSign);
      ctx.scale(1 + koProgress * 0.04, 1 - koProgress * 0.26);
    } else if (z.aiState === 'windup') {
      // Anticipation crouch squash + tremble before attack
      const shake = Math.sin(this.worldTime * 42) * 0.04;
      ctx.rotate(shake);
      ctx.scale(1.13, 0.87);
    } else if (z.aiState === 'attack') {
      ctx.rotate(Math.cos(z.angle) * 0.14);
      ctx.scale(1.08, 0.94);
    } else if (z.archetype === 'runner' && zMoving) {
      // Distinct forward-leaning sprint silhouette for runners
      ctx.rotate(Math.cos(z.angle) * 0.16);
      ctx.scale(0.96, 1.03);
    } else if (z.archetype === 'brute' && !z.isBoss) {
      // Broader shoulder silhouette for heavy brutes
      ctx.scale(1.12, 1.0);
    }

    ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * sprite.footY, drawW, drawH);

    // Glowing acid orb in Spitter's hands during ranged windup
    if (!isKo && z.archetype === 'spitter' && z.aiState === 'windup') {
      ctx.fillStyle = 'rgba(123, 224, 74, 0.45)';
      ctx.beginPath();
      ctx.arc(0, -drawH * 0.48, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b4ff78';
      ctx.beginPath();
      ctx.arc(0, -drawH * 0.48, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (z.hitFlash > 0) {
      ctx.fillStyle = 'rgba(255, 245, 220, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, -drawH * 0.4, drawW * 0.34, drawH * 0.39, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Compact diegetic health bar + non-color-only geometric archetype icon above Boss, Brute, Spitter, Runner
    const showBar = !isKo && (z.hp < z.maxHp || z.archetype === 'brute' || z.isBoss);
    if (showBar) {
      const bw = z.isBoss ? 78 : z.archetype === 'brute' ? 46 : 30;
      const bh = z.isBoss ? 6 : z.archetype === 'brute' ? 5 : 4;
      const bx = zx - bw * 0.5;
      const by = zy - drawH * 0.86;
      const pct = Math.max(0, z.hp / z.maxHp);

      ctx.fillStyle = 'rgba(10, 12, 14, 0.9)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = z.isBoss ? '#FF7465' : spec.accentColor;
      ctx.fillRect(bx, by, bw * pct, bh);
    }

    if (!isKo && this.phase === 'playing' && (z.isBoss || z.archetype !== 'walker')) {
      const iconY = showBar ? zy - drawH * 0.86 - 11 : zy - drawH * 0.86 - 5;
      ctx.save();
      if (z.isBoss) {
        // Coral danger triangle icon above boss
        ctx.fillStyle = '#FF7465';
        ctx.strokeStyle = '#15191E';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(zx, iconY - 7);
        ctx.lineTo(zx + 7, iconY + 4);
        ctx.lineTo(zx - 7, iconY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (z.archetype === 'runner') {
        // Double chevron speed mark (>>)
        ctx.strokeStyle = '#FFC461';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(zx - 5, iconY - 3);
        ctx.lineTo(zx - 1, iconY);
        ctx.lineTo(zx - 5, iconY + 3);
        ctx.moveTo(zx + 1, iconY - 3);
        ctx.lineTo(zx + 5, iconY);
        ctx.lineTo(zx + 1, iconY + 3);
        ctx.stroke();
      } else if (z.archetype === 'spitter') {
        // Acid droplet silhouette
        ctx.fillStyle = '#8BE872';
        ctx.strokeStyle = '#15191E';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(zx, iconY - 6);
        ctx.quadraticCurveTo(zx + 5.5, iconY + 1, zx, iconY + 5);
        ctx.quadraticCurveTo(zx - 5.5, iconY + 1, zx, iconY - 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (z.archetype === 'brute') {
        // Heavy shield emblem
        ctx.fillStyle = '#FFC461';
        ctx.strokeStyle = '#15191E';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(zx, iconY - 6);
        ctx.lineTo(zx + 5.5, iconY - 3.5);
        ctx.lineTo(zx + 4.5, iconY + 2);
        ctx.lineTo(zx, iconY + 5.5);
        ctx.lineTo(zx - 4.5, iconY + 2);
        ctx.lineTo(zx - 5.5, iconY - 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * Renders fallen zombie corpses lying on the city pavement with dark crimson/acid splatter pools
   * that linger visibly and then gradually fade out without cluttering living silhouettes.
   */
  private renderCorpses(
    ctx: CanvasRenderingContext2D,
    camLeft: number,
    camRight: number,
    camTopWorld: number,
    camBottomWorld: number
  ): void {
    const S = WORLD_PERSPECTIVE_Y;
    for (let i = 0; i < this.corpses.length; i++) {
      const c = this.corpses[i];
      if (
        c.x < camLeft - 110 ||
        c.x > camRight + 110 ||
        c.y < camTopWorld - 110 ||
        c.y > camBottomWorld + 110
      ) {
        continue;
      }

      const alpha = computeCorpseAlpha(c.age, c.solidDuration, c.fadeDuration);
      if (alpha <= 0.01) continue;

      const extraFrames =
        c.extraSkinIdx !== undefined && c.extraSkinIdx >= 0
          ? this.sprites.extraZombies[c.extraSkinIdx]?.[c.archetype]?.[c.facing]
          : undefined;
      const frames = extraFrames ?? this.sprites.zombies[c.variant][c.archetype][c.facing];
      const sprite = frames[0];
      if (!sprite) continue;

      const spec = getZombieArchetypeSpec(c.archetype);
      const scaleMult = spec.scale;
      const targetH = 82 * scaleMult;
      const scale = targetH / sprite.height;
      const drawW = sprite.width * scale;
      const drawH = sprite.height * scale;

      const cx = c.x;
      const cy = c.y * S + 8;

      ctx.save();
      // 1. Dried crimson / toxic-ichor splatter pool beneath the fallen zombie
      const poolColor =
        c.archetype === 'spitter'
          ? 'rgba(54, 128, 34, 0.56)'
          : c.isBoss
            ? 'rgba(115, 22, 62, 0.62)'
            : 'rgba(104, 18, 22, 0.58)';
      const poolInner =
        c.archetype === 'spitter'
          ? 'rgba(92, 184, 52, 0.42)'
          : c.isBoss
            ? 'rgba(168, 34, 88, 0.44)'
            : 'rgba(142, 24, 28, 0.42)';
      const spread = (c.rammed ? 1.28 : 1.0) * scaleMult;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = poolColor;
      ctx.beginPath();
      ctx.ellipse(cx + c.fallSide * 10, cy + 2, 26 * spread, 12 * spread, c.fallSide * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = poolInner;
      ctx.beginPath();
      ctx.ellipse(cx + c.fallSide * 16, cy + 4, 16 * spread, 7.5 * spread, -c.fallSide * 0.1, 0, Math.PI * 2);
      ctx.fill();

      // 2. Grounded fallen zombie body lying flat on the asphalt, fading gradually
      ctx.translate(cx, cy);
      ctx.rotate(1.45 * c.fallSide);
      ctx.scale(1.06, 0.78);
      ctx.globalAlpha = alpha * 0.9;
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * sprite.footY, drawW, drawH);

      // Subtle grounded shadow tint so fallen corpse stays clearly subordinate to upright living zombies
      ctx.globalAlpha = alpha * 0.14;
      ctx.fillStyle = '#090b0d';
      ctx.beginPath();
      ctx.ellipse(0, -drawH * 0.42, drawW * 0.34, drawH * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    const S = WORLD_PERSPECTIVE_Y;
    for (let i = 0; i < this.projectiles.length; i++) {
      const b = this.projectiles[i];
      const bx = b.x;
      const by = b.y * S;
      if (b.fromPlayer) {
        const angle = Math.atan2(b.vy * S, b.vx);
        const airY = by - 14;
        const groundY = by + 4;
        ctx.save();
        // Ground-plane tracer shadow directly beneath airborne round for crisp 3D height cue
        ctx.strokeStyle = 'rgba(4, 6, 10, 0.28)';
        ctx.lineWidth = Math.max(1.8, b.radius * 0.72);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx + 3, groundY);
        ctx.lineTo(bx + 3 - Math.cos(angle) * 18, groundY - Math.sin(angle) * 18);
        ctx.stroke();

        // Crisp elevated ballistic tracer
        if (b.pierceWalls) {
          ctx.strokeStyle = 'rgba(110, 242, 255, 0.52)';
          ctx.lineWidth = b.radius * 1.75;
          ctx.beginPath();
          ctx.moveTo(bx, airY);
          ctx.lineTo(bx - Math.cos(angle) * 28, airY - Math.sin(angle) * 28);
          ctx.stroke();
        }
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.radius * 0.9;
        ctx.beginPath();
        ctx.moveTo(bx, airY);
        ctx.lineTo(bx - Math.cos(angle) * 22, airY - Math.sin(angle) * 22);
        ctx.stroke();

        ctx.fillStyle = b.pierceWalls ? '#e6fcff' : '#fff9de';
        ctx.beginPath();
        ctx.arc(bx, airY, b.radius * 0.76, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Elevated 3D Spitter acid glob with ground shadow ellipse & specular highlight
        const airY = by - 13;
        ctx.fillStyle = 'rgba(8, 22, 6, 0.42)';
        ctx.beginPath();
        ctx.ellipse(bx + 3, by + 5, b.radius + 2.5, (b.radius + 2.5) * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(123, 224, 74, 0.34)';
        ctx.beginPath();
        ctx.arc(bx, airY, b.radius + 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#182412';
        ctx.beginPath();
        ctx.arc(bx, airY, b.radius + 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8ef054';
        ctx.beginPath();
        ctx.arc(bx, airY, b.radius, 0, Math.PI * 2);
        ctx.fill();
        // Glossy top 3D highlight on airborne acid glob
        ctx.fillStyle = '#e8ffc8';
        ctx.beginPath();
        ctx.arc(bx - b.radius * 0.32, airY - b.radius * 0.32, Math.max(1.5, b.radius * 0.32), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private renderCrosshair(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const spread = 6 + this.player.recoil * 8;
    ctx.save();
    ctx.strokeStyle = 'rgba(12, 14, 16, 0.9)';
    ctx.lineWidth = 3.5;
    this.strokeReticleLines(ctx, x, y, spread);

    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 1.8;
    this.strokeReticleLines(ctx, x, y, spread);

    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private strokeReticleLines(ctx: CanvasRenderingContext2D, x: number, y: number, gap: number): void {
    const len = 7;
    ctx.beginPath();
    ctx.moveTo(x - gap - len, y);
    ctx.lineTo(x - gap, y);
    ctx.moveTo(x + gap, y);
    ctx.lineTo(x + gap + len, y);
    ctx.moveTo(x, y - gap - len);
    ctx.lineTo(x, y - gap);
    ctx.moveTo(x, y + gap);
    ctx.lineTo(x, y + gap + len);
    ctx.stroke();
  }

  private renderExpansionGround(ctx: CanvasRenderingContext2D): void {
    const p = this.player;

    // 1. Tactical Laser Sight beam when 'laser_sight' attachment is equipped
    if (
      this.phase === 'playing' &&
      !this.isRestingOnRoof &&
      !this.activeVehicle &&
      getWeaponAttachmentSpec(this.weaponModLoadout.equippedAttachment).showLaserSight
    ) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 92, 92, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(p.aimAngle) * 18, p.y + Math.sin(p.aimAngle) * 18);
      ctx.lineTo(p.x + Math.cos(p.aimAngle) * 340, p.y + Math.sin(p.aimAngle) * 340);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Active Hunter Skill ground aura (Juggernaut / Rail Barrage / Blade Storm)
    if (this.phase === 'playing' && this.activeSkill.activeRemaining > 0) {
      const spec = getHunterActiveSkill(this.hunterId);
      const pulse = 0.55 + 0.35 * Math.sin(this.worldTime * 11);
      ctx.save();
      ctx.strokeStyle = spec.accentHex;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 28 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Expanding Skill / Mine / Boss Shockwave FX rings
    for (let i = 0; i < this.skillWaveFx.length; i++) {
      const fx = this.skillWaveFx[i];
      const alpha = Math.max(0, fx.life / fx.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 4.5 * alpha + 1.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Deployed Tactical Traps (Proximity Mine, Cryo Field, Auto Defense Turret)
    for (let i = 0; i < this.deployedTraps.length; i++) {
      const tr = this.deployedTraps[i];
      const spec = TACTICAL_TRAPS[tr.kind];
      const pulse = 0.5 + 0.5 * Math.sin(tr.pulsePhase);
      ctx.save();
      if (tr.kind === 'cryo') {
        ctx.fillStyle = 'rgba(123, 232, 255, 0.14)';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(123, 232, 255, 0.65)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (tr.kind === 'mine') {
        ctx.fillStyle = 'rgba(255, 116, 101, 0.16)';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#20262D';
        ctx.strokeStyle = spec.accentHex;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pulse > 0.5 ? '#FF7465' : '#FFC461';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 3.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Auto Defense Turret base + rotating barrel
        ctx.strokeStyle = 'rgba(102, 217, 195, 0.22)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#1C2229';
        ctx.strokeStyle = '#66D9C3';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#F4EFE6';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y);
        ctx.lineTo(tr.x + Math.cos(tr.aimAngle) * 20, tr.y + Math.sin(tr.aimAngle) * 20);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Extraction Mode Generators & Helipad Zone
    if (this.extractionState.active) {
      for (let i = 0; i < this.extractionState.generators.length; i++) {
        const g = this.extractionState.generators[i];
        const color = g.activated ? '#66D9C3' : '#FFC461';
        ctx.save();
        ctx.fillStyle = g.activated ? 'rgba(102, 217, 195, 0.16)' : 'rgba(255, 196, 97, 0.12)';
        ctx.beginPath();
        ctx.arc(g.x, g.y, 88, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
        if (g.progress > 0 && !g.activated) {
          ctx.strokeStyle = '#66D9C3';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(g.x, g.y, 82, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * g.progress);
          ctx.stroke();
        }
        // Central Generator housing
        ctx.fillStyle = '#20262D';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.fillRect(g.x - 16, g.y - 16, 32, 32);
        ctx.strokeRect(g.x - 16, g.y - 16, 32, 32);
        ctx.fillStyle = color;
        ctx.font = '700 13px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(g.activated ? 'OK' : `J${g.id}`, g.x, g.y + 4);
        ctx.restore();
      }

      if (this.extractionState.phase === 'holdout') {
        const hx = this.extractionState.helipadX;
        const hy = this.extractionState.helipadY;
        const hr = this.extractionState.helipadRadius;
        const pct = 1 - this.extractionState.holdoutRemaining / Math.max(1, this.extractionState.holdoutTotal);
        ctx.save();
        ctx.fillStyle = this.extractionState.playerInsideHelipad
          ? 'rgba(102, 217, 195, 0.22)'
          : 'rgba(255, 196, 97, 0.14)';
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#66D9C3';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#FFC461';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(hx, hy, hr - 8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
        ctx.stroke();
        // Helipad "H" marking
        ctx.fillStyle = '#F4EFE6';
        ctx.font = '800 54px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('H', hx, hy + 18);
        ctx.restore();
      }
    }

    // 6. Wave-2: Dash Ghost Afterimages
    if (this.dashTrailFx.length > 0) {
      ctx.save();
      for (let i = 0; i < this.dashTrailFx.length; i++) {
        const fx = this.dashTrailFx[i];
        const alpha = Math.max(0, (fx.life / fx.maxLife) * 0.42);
        ctx.fillStyle = `rgba(102, 217, 195, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 7. Wave-2: Melee 140-deg Sweeping Slash Arc
    if (this.meleeState.swingTimer > 0) {
      const alpha = Math.min(1, this.meleeState.swingTimer / 0.24);
      const a = this.meleeState.swingAngle;
      ctx.save();
      ctx.translate(this.player.x, this.player.y);
      ctx.fillStyle = `rgba(255, 196, 97, ${(alpha * 0.26).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, MELEE_ARC_RADIUS, a - 1.22, a + 1.22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(244, 239, 230, ${(alpha * 0.9).toFixed(3)})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, MELEE_ARC_RADIUS - 4, a - 1.22, a + 1.22);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Wave-2: Dynamic Mid-Run World Events (Airdrop / Convoy / Radiation Zone)
    if (this.worldEventState.activeEvent) {
      const ev = this.worldEventState.activeEvent;
      ctx.save();
      if (ev.kind === 'radiation_zone') {
        ctx.fillStyle = 'rgba(255, 116, 101, 0.14)';
        ctx.beginPath();
        ctx.arc(ev.x, ev.y, ev.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FF7465';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FFC461';
        ctx.font = '700 14px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('2× SKOR · RADYASYON', ev.x, ev.y - ev.radius + 22);
      } else {
        const ringColor = ev.kind === 'airdrop' ? '#FFC461' : '#66D9C3';
        ctx.fillStyle = ev.kind === 'airdrop' ? 'rgba(255, 196, 97, 0.14)' : 'rgba(102, 217, 195, 0.14)';
        ctx.beginPath();
        ctx.arc(ev.x, ev.y, ev.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        if (ev.progress > 0) {
          ctx.strokeStyle = '#66D9C3';
          ctx.lineWidth = 5.5;
          ctx.beginPath();
          ctx.arc(ev.x, ev.y, ev.radius - 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ev.progress);
          ctx.stroke();
        }
        ctx.fillStyle = '#20262D';
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2.2;
        ctx.fillRect(ev.x - 16, ev.y - 14, 32, 28);
        ctx.strokeRect(ev.x - 16, ev.y - 14, 32, 28);
        ctx.fillStyle = ringColor;
        ctx.font = '800 12px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ev.kind === 'airdrop' ? 'İKMAL' : 'KONVOY', ev.x, ev.y + 4);
      }
      ctx.restore();
    }

    // 9. Wave-3: Base Defense Core Generator & Placed Defense Towers
    if (this.baseDefenseState.active || this.baseDefenseState.towers.length > 0) {
      ctx.save();
      if (this.baseDefenseState.active) {
        const cx = this.baseDefenseState.coreX;
        const cy = this.baseDefenseState.coreY;
        const hpFrac = this.baseDefenseState.coreMaxHp > 0
          ? this.baseDefenseState.coreHp / this.baseDefenseState.coreMaxHp
          : 0;
        ctx.fillStyle = 'rgba(102, 217, 195, 0.14)';
        ctx.beginPath();
        ctx.arc(cx, cy, 62, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hpFrac > 0.35 ? '#66D9C3' : '#FF7465';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 52, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.max(0, hpFrac));
        ctx.stroke();
        ctx.fillStyle = '#20262D';
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFC461';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#F4EFE6';
        ctx.font = '800 12px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ÇEKİRDEK', cx, cy + 4);
      }
      for (const tw of this.baseDefenseState.towers) {
        const spec = DEFENSE_TOWER_SPECS[tw.kind];
        ctx.save();
        ctx.translate(tw.x, tw.y);
        if (tw.pulseFx > 0) {
          ctx.strokeStyle = spec.accentHex;
          ctx.globalAlpha = Math.min(0.45, tw.pulseFx * 1.5);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, Math.min(spec.range * 0.4, 72), 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = '#20262D';
        ctx.strokeStyle = spec.accentHex;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.rotate(tw.angle);
        ctx.fillStyle = spec.accentHex;
        ctx.fillRect(4, -3.5, 18, 7);
        ctx.restore();
      }
      ctx.restore();
    }

    // 9b. Wave-3: Sandbox Workshop Custom Structures
    if (this.sandboxCustomBuildings.length > 0) {
      ctx.save();
      for (const b of this.sandboxCustomBuildings) {
        ctx.fillStyle = '#242B34';
        ctx.strokeStyle = '#FFC461';
        ctx.lineWidth = 2;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = 'rgba(255, 196, 97, 0.14)';
        ctx.fillRect(b.x + 8, b.y + 8, b.w - 16, b.h - 16);
      }
      ctx.restore();
    }

    // 10. Wave-3: Vehicle Nitro Frontal Ramming Shield Glow
    if (this.activeVehicle && this.vehicleNitroState.activeRemaining > 0) {
      const av = this.activeVehicle;
      ctx.save();
      ctx.translate(av.x, av.y);
      ctx.rotate(av.angle);
      ctx.strokeStyle = '#7BE8FF';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(10, 0, 40, -0.9, 0.9);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 196, 97, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(14, 0, 44, -0.7, 0.7);
      ctx.stroke();
      ctx.restore();
    }

    // 11. Wave-3: Real-Time Co-Op Remote Teammates & Shared Supply Crates
    if (this.coopRoomCode) {
      ctx.save();
      for (const drop of this.coopSupplyDrops) {
        ctx.fillStyle = 'rgba(255, 196, 97, 0.2)';
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#20262D';
        ctx.strokeStyle = '#FFC461';
        ctx.lineWidth = 2.2;
        ctx.fillRect(drop.x - 14, drop.y - 12, 28, 24);
        ctx.strokeRect(drop.x - 14, drop.y - 12, 28, 24);
        ctx.fillStyle = '#FFC461';
        ctx.font = '800 11px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+İKMAL', drop.x, drop.y + 4);
      }
      for (const mate of this.coopTeammates) {
        const pos = this.coopTeammateRenderPos.get(mate.uid) ?? { x: mate.x, y: mate.y, aimAngle: mate.aimAngle };
        ctx.save();
        ctx.translate(pos.x, pos.y);
        if (mate.downed) {
          ctx.strokeStyle = '#FF7465';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 30 + Math.sin(this.worldTime * 8) * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = mate.downed ? '#FF7465' : '#66D9C3';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#F4EFE6';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.save();
        ctx.rotate(pos.aimAngle);
        ctx.fillStyle = '#FFC461';
        ctx.fillRect(10, -3, 18, 6);
        ctx.restore();
        // Teammate nameplate & mini HP bar
        ctx.fillStyle = '#15191E';
        ctx.fillRect(-26, -32, 52, 5);
        const mFrac = mate.maxHp > 0 ? Math.max(0, Math.min(1, mate.hp / mate.maxHp)) : 0;
        ctx.fillStyle = mate.downed ? '#FF7465' : '#66D9C3';
        ctx.fillRect(-26, -32, 52 * mFrac, 5);
        ctx.fillStyle = '#F4EFE6';
        ctx.font = '700 12px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(mate.downed ? `SOS [E] · ${mate.displayName}` : mate.displayName, 0, -37);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  private renderCombatDrone(ctx: CanvasRenderingContext2D): void {
    const dr = this.droneRuntime;
    const S = WORLD_PERSPECTIVE_Y;
    const dx = dr.x;
    const dy = dr.y * S;
    const baseAltitude = Number.isFinite(dr.altitude) ? dr.altitude : 40;
    const hoverY = dy - baseAltitude + Math.sin(this.worldTime * 5.2) * 3.5;

    ctx.save();
    // Subtle aerial target-lock sightline when hunting a zombie (including over walls)
    if (dr.isHunting && dr.targetX !== null && dr.targetY !== null) {
      const tx = dr.targetX;
      const ty = dr.targetY * S - 14;
      ctx.save();
      ctx.strokeStyle = dr.muzzleFlash > 0 ? 'rgba(255, 196, 97, 0.55)' : 'rgba(102, 217, 195, 0.28)';
      ctx.lineWidth = dr.muzzleFlash > 0 ? 1.8 : 1.1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(dx, hoverY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }

    // Ground/rooftop shadow scales down softly as altitude rises over walls
    const altScale = Math.max(0.55, 1 - (baseAltitude - 38) * 0.01);
    ctx.fillStyle = dr.isOverWall ? 'rgba(4, 6, 10, 0.22)' : 'rgba(4, 6, 10, 0.36)';
    ctx.beginPath();
    ctx.ellipse(dx, dy + 4, 11.5 * altScale, 5.2 * altScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Quad-rotor struts & spinning rotor discs
    const rotorSpin = Math.sin(this.worldTime * 30) * 3;
    ctx.strokeStyle = 'rgba(244, 239, 230, 0.68)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(dx - 15, hoverY - 3.5);
    ctx.lineTo(dx - 5.5 + rotorSpin * 0.25, hoverY - 3.5);
    ctx.moveTo(dx + 5.5, hoverY - 3.5);
    ctx.lineTo(dx + 15 - rotorSpin * 0.25, hoverY - 3.5);
    ctx.moveTo(dx - 11, hoverY + 4.5);
    ctx.lineTo(dx - 4.5 - rotorSpin * 0.2, hoverY + 4.5);
    ctx.moveTo(dx + 4.5, hoverY + 4.5);
    ctx.lineTo(dx + 11 + rotorSpin * 0.2, hoverY + 4.5);
    ctx.stroke();

    // Drone chassis
    ctx.fillStyle = '#20262D';
    ctx.strokeStyle = dr.isOverWall ? '#9BF5E4' : '#66D9C3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(dx, hoverY, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Directional micro-turret barrel pointing at aimAngle
    ctx.strokeStyle = '#E6E2D9';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dx, hoverY);
    ctx.lineTo(dx + Math.cos(dr.aimAngle) * 11, hoverY + Math.sin(dr.aimAngle) * 7.5);
    ctx.stroke();

    // Glowing teal/amber core
    const isPiloted = this.isRestingOnRoof && this.roofDroneManualControl;
    ctx.fillStyle = dr.muzzleFlash > 0 ? '#FFC461' : isPiloted ? '#FFC461' : dr.isHunting ? '#7FF5DF' : '#66D9C3';
    ctx.beginPath();
    ctx.arc(dx, hoverY, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Pilot HUD ring around drone when manually controlled from the rest roof
    if (isPiloted) {
      const pulse = 18 + Math.sin(this.worldTime * 7) * 2;
      ctx.strokeStyle = 'rgba(255, 196, 97, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(dx, hoverY, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  private renderAiAlly(ctx: CanvasRenderingContext2D, ally: AiAllyRuntime): void {
    const S = WORLD_PERSPECTIVE_Y;
    const ax = ally.x;
    const ay = ally.y * S;
    const facing = angleToDirection8(ally.aimAngle);
    const frames = this.sprites.hunters[ally.hunterId]?.[facing];
    const moving = Math.hypot(ally.vx, ally.vy) > 10;
    const frameIdx = getWalkFrameIndex(ally.walkDist, moving, getStridePixels('hunter'));
    const sprite = frames?.[frameIdx] ?? frames?.[0];

    ctx.save();
    // Ground shadow + teal companion ring
    ctx.fillStyle = 'rgba(5, 7, 10, 0.5)';
    ctx.beginPath();
    ctx.ellipse(ax, ay + 8, 17, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#66D9C3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ax, ay + 7, 19.5, 8.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (sprite) {
      const targetH = 74;
      const sc = targetH / sprite.height;
      const drawW = sprite.width * sc;
      const drawH = sprite.height * sc;
      ctx.drawImage(sprite.canvas, ax - drawW * 0.5, ay + 8 - drawH * sprite.footY, drawW, drawH);
    }

    // Compact "TAKIM" tag above companion
    ctx.fillStyle = 'rgba(21, 25, 30, 0.85)';
    ctx.fillRect(ax - 22, ay - 76, 44, 14);
    ctx.strokeStyle = '#66D9C3';
    ctx.lineWidth = 1;
    ctx.strokeRect(ax - 22, ay - 76, 44, 14);
    ctx.fillStyle = '#66D9C3';
    ctx.font = '700 10px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TAKIM', ax, ay - 66);
    ctx.restore();
  }

  private renderDynamicWeatherOverlay(ctx: CanvasRenderingContext2D, S: number): void {
    const w = this.weatherState;
    if (w.kind === 'clear' || w.intensity <= 0.02) return;
    const alpha = Math.max(0, Math.min(1, w.intensity));

    ctx.save();
    if (w.kind === 'rain') {
      ctx.fillStyle = `rgba(18, 34, 52, ${0.18 * alpha})`;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
      if (!this.lowEffectsMode) {
        ctx.strokeStyle = `rgba(164, 214, 248, ${0.34 * alpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const tShift = (this.worldTime * 540) % this.viewHeight;
        for (let i = 0; i < 42; i++) {
          const rx = ((i * 97 + this.worldTime * 120) % (this.viewWidth + 120)) - 60;
          const ry = (i * 53 + tShift) % this.viewHeight;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 9, ry + 26);
        }
        ctx.stroke();
      }
    } else if (w.kind === 'fog') {
      const fogGrad = ctx.createRadialGradient(
        this.viewWidth * 0.5,
        this.viewHeight * 0.5,
        Math.min(this.viewWidth, this.viewHeight) * 0.16,
        this.viewWidth * 0.5,
        this.viewHeight * 0.5,
        Math.max(this.viewWidth, this.viewHeight) * 0.64
      );
      fogGrad.addColorStop(0, 'rgba(168, 197, 192, 0.02)');
      fogGrad.addColorStop(0.6, `rgba(130, 156, 152, ${0.26 * alpha})`);
      fogGrad.addColorStop(1, `rgba(92, 114, 112, ${0.52 * alpha})`);
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    } else if (w.kind === 'sandstorm') {
      ctx.fillStyle = `rgba(176, 124, 58, ${0.24 * alpha})`;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
      if (!this.lowEffectsMode) {
        ctx.strokeStyle = `rgba(255, 208, 134, ${0.36 * alpha})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < 28; i++) {
          const sx = this.viewWidth - ((i * 113 + this.worldTime * 460) % (this.viewWidth + 180));
          const sy = (i * 41 + Math.sin(this.worldTime * 2 + i) * 18) % this.viewHeight;
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - 56, sy + 8);
        }
        ctx.stroke();
      }
    } else if (w.kind === 'blackout') {
      // Dramatic power-outage darkness wave with directional tactical flashlight cone cutout!
      const pxScreen = this.viewWidth * 0.5 + (this.player.x - this.camX);
      const pyScreen = this.viewHeight * 0.5 + (this.player.y - this.camY) * S - 10;
      const aimX = Math.cos(this.player.aimAngle);
      const aimY = Math.sin(this.player.aimAngle) * S;
      const screenAimAngle = Math.atan2(aimY, aimX);
      const coneLen = 390;
      const halfCone = 0.44;

      // Ambient darkness ring centered on hunter (outer pitch-black, inner soft lantern radius)
      const darkGrad = ctx.createRadialGradient(
        pxScreen,
        pyScreen,
        78,
        pxScreen,
        pyScreen,
        Math.max(this.viewWidth, this.viewHeight) * 0.62
      );
      darkGrad.addColorStop(0, `rgba(6, 9, 13, ${0.14 * alpha})`);
      darkGrad.addColorStop(0.28, `rgba(6, 9, 13, ${0.68 * alpha})`);
      darkGrad.addColorStop(1, `rgba(4, 6, 10, ${0.86 * alpha})`);

      // Clip out the flashlight beam wedge so enemies inside the beam stay crisp & bright!
      ctx.beginPath();
      ctx.rect(0, 0, this.viewWidth, this.viewHeight);
      ctx.moveTo(pxScreen, pyScreen);
      ctx.arc(pxScreen, pyScreen, coneLen, screenAimAngle - halfCone, screenAimAngle + halfCone);
      ctx.closePath();
      ctx.fillStyle = darkGrad;
      ctx.fill('evenodd');

      // Warm flashlight beam rim glow inside blackout
      const beamGrad = ctx.createRadialGradient(pxScreen, pyScreen, 16, pxScreen, pyScreen, coneLen);
      beamGrad.addColorStop(0, `rgba(255, 232, 178, ${0.24 * alpha})`);
      beamGrad.addColorStop(0.55, `rgba(255, 214, 140, ${0.09 * alpha})`);
      beamGrad.addColorStop(1, 'rgba(255, 214, 140, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(pxScreen, pyScreen);
      ctx.arc(pxScreen, pyScreen, coneLen, screenAimAngle - halfCone, screenAimAngle + halfCone);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
