import type { ActiveSkillRuntimeState } from './activeSkills';
import type { AchievementId, MedalTier } from './achievements';
import type {
  OutfitId,
  OutfitLevelsMap,
  WeaponId,
  WeaponLevelsMap,
  ZombieInspectionSession,
} from './arsenal';
import type { BossRushState } from './bossRush';
import type { GhostRunRecord } from './clansAndGhosts';
import type { DashRuntimeState, MeleeRuntimeState } from './combatActions';
import type { ContinuousMissionState } from './continuousMissions';
import type { ExtractionState, GameModeId } from './extractionMode';
import type { HordeAlertToast, HordeHudState, HordeRewardToast } from './hordeEvent';
import type { GameMapId, MapBiomeSystem } from './maps';
import type { RoguelikePerkId, RoguelikePerkSpec, RoguelikePerkStacks } from './roguelikePerks';
import type { TacticalTrapKind } from './tacticalDefense';
import type { WeaponAttachmentId, WeaponElementId } from './weaponMods';
import type { WeatherRuntimeState } from './weatherSystem';
import type { ActiveWorldEvent } from './worldEvents';
import type { BaseDefenseState } from './baseDefense';
import type { CurseModifierId } from './curseModifiers';
import type { ActiveFieldBounty } from './fieldBounties';
import type { LeagueTierId } from './tournamentCup';
import type { VehicleNitroState, VehicleTurretModuleId } from './vehicleTurrets';

export type GamePhase = 'title' | 'playing' | 'time_freeze' | 'shop' | 'paused' | 'gameover';

export type UpgradeKey = 'weapon' | 'health' | 'speed' | 'shield';

export type HunterId = 'male' | 'female' | 'female2' | 'male3' | 'male2' | 'female3';

export type ZombieGender = 'male' | 'female';

export type Direction8 = 'S' | 'SE' | 'E' | 'NE' | 'N' | 'NW' | 'W' | 'SW';

export type ZombieArchetype = 'walker' | 'runner' | 'brute' | 'spitter' | 'boss';

export type UpgradeTier = 'base' | 'star' | 'diamond' | 'orb';

export interface UpgradeMastery {
  totalLevel: number;
  tier: UpgradeTier;
  marks: number; // 0 for base, 1..5 for star/diamond, 1 for orb
  subLevel: number; // 1..8 within current tier
  isTierMax: boolean; // subLevel === 8 (ready to promote to next star/diamond/orb)
  isUltimate: boolean; // reached Prismatic Super Orb (final evolution)
  nextPromotionKind: 'level' | 'star' | 'diamond' | 'orb' | 'max';
  tierLabel: string;
}

export interface UpgradeLevels {
  weapon: number;
  health: number;
  speed: number;
  shield: number;
}

export interface PlayerStats {
  maxHp: number;
  maxShield: number;
  shieldRegenRate: number; // per second after delay
  moveSpeed: number; // px/s
  damage: number;
  fireInterval: number; // seconds between shots
  pellets: number;
  spreadRad: number;
  bulletSpeed: number;
  pierce: number;
  weaponName: string;
  passiveDamageReduction: number; // bonus armor from high prestige tiers
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  aimAngle: number;
  facing: Direction8;
  hp: number;
  displayHp: number; // trailing damage ghost bar
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRegenDelay: number;
  fireCooldown: number;
  recoil: number;
  walkDist: number;
  invulnTimer: number;
  hurtFlash: number;
  speedBoostTimer: number;
  weaponBoostTimer: number;
  protectionTimer: number; // extra zombie protection from max-level surprise chests
}

export interface ZombieEntity {
  id: number;
  archetype: ZombieArchetype;
  variant: ZombieGender;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  armor: number; // fraction [0..0.5] of incoming damage absorbed
  knockbackResist: number; // multiplier on knockback impulse (<1 = heavier)
  speed: number;
  damage: number;
  scoreValue: number;
  coinDrop: number;
  facing: Direction8;
  angle: number;
  walkDist: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  // State machine for telegraphed attacks & KO dissolve
  aiState: 'chase' | 'windup' | 'attack' | 'recover' | 'ko';
  aiTimer: number;
  chargeDirX: number;
  chargeDirY: number;
  flankSign: number;
  koTimer: number;
  hasAttackToken: boolean;
  isBoss?: boolean;
  bossName?: string;
  bossTier?: number;
  bossBaseCooldown?: number;
  bossAttackKind?: 'charge' | 'acid_nova' | 'slam';
  bossSpecialCooldown?: number;
  bossEnraged?: boolean;
  bossBiomeAccent?: string;
  burnTimer?: number;
  burnDps?: number;
  chillTimer?: number;
  chillFrac?: number;
  stunTimer?: number;
  extraSkinIdx?: number; // -1 for base sheet, 0..9 for extra zombie gallery
}

export interface BossProfile {
  tier: number;
  name: string;
  titleTag: string;
  maxHp: number;
  damage: number;
  armor: number;
  speed: number;
  specialCooldown: number;
  coinDrop: number;
  scoreValue: number;
  powerLevel: number;
}

export type HouseSpotRewardKind = 'weapon' | 'health' | 'speed' | 'shield' | 'coins' | 'materials';

export interface HouseLootSpot {
  id: string;
  label: string;
  hint: string;
  xPct: number;
  yPct: number;
  rewardKind: HouseSpotRewardKind;
  searched: boolean;
  rewardSummary: string | null;
}

export interface HouseSurvivorProfile {
  id: string;
  gender: 'male' | 'female';
  name: string;
  role: string;
  imageUrl: string;
  greeting: string;
  kissReply: string;
  giftCategory: UpgradeKey;
  secondaryCategory: UpgradeKey;
  giftTitle: string;
}

export interface HouseSurvivorState extends HouseSurvivorProfile {
  kissed: boolean;
  rewardSummary: string | null;
}

export interface HouseInteriorSession {
  buildingKey: string;
  mapId?: GameMapId;
  roomId: string;
  roomTitle: string;
  roomSubtitle: string;
  imageUrl: string;
  spots: HouseLootSpot[];
  survivor: HouseSurvivorState | null;
  lastEventText: string | null;
  lastEventKind: 'loot' | 'kiss' | null;
}

export interface ZombieCorpse {
  id: number;
  archetype: ZombieArchetype;
  variant: ZombieGender;
  facing: Direction8;
  x: number;
  y: number;
  fallSide: number; // +1 or -1 topple lean
  age: number;
  solidDuration: number;
  fadeDuration: number;
  isBoss?: boolean;
  rammed?: boolean;
  extraSkinIdx?: number;
}

export interface DrivableVehicle {
  id: number;
  chunkKey: string;
  x: number;
  y: number;
  length: number;
  width: number;
  angle: number;
  vx: number;
  vy: number;
  speed: number;
  variant: number;
  fuel: number;
  maxFuel: number;
  depleted: boolean;
  hitFlash: number;
  ramCooldowns: Record<number, number>;
  turretCooldown?: number;
}

export interface ChronoWatchPickup {
  id: string;
  x: number;
  y: number;
  chunkKey: string;
  collected: boolean;
  pulsePhase: number;
}

export interface Projectile {
  id: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  pierceLeft: number;
  hitIds: number[];
  color: string;
  splashRadius?: number;
  pierceWalls?: boolean;
  element?: WeaponElementId;
  isCrit?: boolean;
  armorIgnoreFrac?: number;
}

export interface AcidPool {
  id: number;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  damage: number;
}

export interface CoinPickup {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  age: number;
  magnetized: boolean;
}

export interface SurpriseChest {
  id: string;
  x: number;
  y: number;
  chunkKey: string;
  rewardType: UpgradeKey;
  opened: boolean;
  openAnim: number;
  hp: number;
  pulsePhase: number;
}

export type FloatingTextCategory = 'damage' | 'reward' | 'system';

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  category?: FloatingTextCategory;
}

export type ObstacleArchitecture =
  | 'apartment'
  | 'foundry_hall'
  | 'smelter_vat'
  | 'container'
  | 'harbor_warehouse'
  | 'arctic_dome'
  | 'ice_bunker'
  | 'desert_ruin'
  | 'sand_bunker'
  | 'obsidian_bastion'
  | 'lava_tower'
  | 'jungle_banyan'
  | 'jungle_temple'
  | 'swamp_shack'
  | 'cypress_mound'
  | 'temple_obelisk'
  | 'pharaoh_sanctum'
  | 'cavern_stalagmite'
  | 'crystal_spire'
  | 'meteor_monolith'
  | 'alien_hive';

export interface RectObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'building' | 'car' | 'barricade' | 'crate_prop';
  variant: number;
  roofTone: number;
  floors: number;
  isSafeHouse?: boolean;
  isRoadblock?: boolean;
  architecture?: ObstacleArchitecture;
  accentColor?: string;
}

export interface PlayerBarricade {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  horizontal: boolean;
  hitFlash: number;
}

export interface MaterialPickup {
  id: number;
  x: number;
  y: number;
  chunkKey: string;
  amount: number;
  collected: boolean;
  pulsePhase: number;
}

export interface ExplosiveBarrel {
  id: number;
  x: number;
  y: number;
  chunkKey: string;
  exploded: boolean;
  radius: number;
}

export interface CityProp {
  x: number;
  y: number;
  kind: 'barrel_fire' | 'lamp' | 'rubble' | 'puddle' | 'manhole' | 'tree' | 'crate_pile';
  seed: number;
}

export type BiomeZoneKind =
  | 'healing_spring'
  | 'spirit_wisp'
  | 'solar_altar'
  | 'resonance_crystal'
  | 'plasma_rift';

export interface BiomeInteractiveZone {
  id: string;
  kind: BiomeZoneKind;
  x: number;
  y: number;
  radius: number;
  seed?: number;
  cooldown: number; // >0 while recharging after activation (for spirit_wisp / plasma_rift)
  maxCooldown: number;
  pulsePhase: number;
}

export interface CityChunk {
  cx: number;
  cy: number;
  key: string;
  mapId?: GameMapId;
  district: 'avenue' | 'residential' | 'industrial' | 'courtyard';
  obstacles: RectObstacle[];
  props: CityProp[];
  biomeZones?: BiomeInteractiveZone[];
  roadHorizontal: boolean;
  roadVertical: boolean;
}

export interface ChestToast {
  id: number;
  type: UpgradeKey;
  title: string;
  detail: string;
}

export interface DailyMissionToast {
  id: number;
  title: string;
  rewardCoins: number;
  rewardTl: number;
}

export interface AchievementToast {
  id: number;
  achievementId: AchievementId;
  nameTr: string;
  nameEn: string;
  titleTr: string;
  titleEn: string;
  tier: MedalTier;
  rewardTl: number;
}

export interface SystemStatusToast {
  id: number;
  text: string;
  tone: 'info' | 'warning' | 'reward';
}

export interface MinimapBlip {
  dx: number;
  dy: number;
  kind:
    | 'walker'
    | 'runner'
    | 'brute'
    | 'spitter'
    | 'boss'
    | 'chest'
    | 'safehouse'
    | 'material'
    | 'vehicle'
    | 'chrono_watch'
    | 'generator'
    | 'helipad'
    | 'ally'
    | 'trap'
    | 'airdrop'
    | 'convoy'
    | 'core'
    | 'tower'
    | 'teammate'
    | 'coop_drop';
}

export interface HudSnapshot {
  phase: GamePhase;
  hunterId: HunterId;
  characterSkinId: string;
  round: number;
  timeRemaining: number;
  roundDuration: number;
  score: number;
  bestScore: number;
  coins: number;
  kills: number;
  roundKills: number;
  combo: number;
  lives: number;
  maxLives: number;
  hp: number;
  displayHp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  upgrades: UpgradeLevels;
  weaponName: string;
  speedBoostActive: boolean;
  weaponBoostActive: boolean;
  protectionActive: boolean;
  protectionRemaining: number;
  hasSuperOrb: boolean;
  hasAllUpgradesMaxed: boolean;
  isBossRound: boolean;
  bossName: string | null;
  bossTier: number;
  bossArmorPct: number;
  bossHp: number;
  bossMaxHp: number;
  bossDefeated: boolean;
  chunksDiscovered: number;
  nearestChestAngle: number | null;
  nearestChestDist: number | null;
  chestToast: ChestToast | null;
  materials: number;
  activeBarricadeCount: number;
  barricadePlacementMode: boolean;
  nearSafeHouse: boolean;
  isRestingOnRoof: boolean;
  houseInterior: HouseInteriorSession | null;
  inVehicle: boolean;
  nearVehicle: boolean;
  vehicleFuel: number;
  vehicleMaxFuel: number;
  vehicleSpeedKmh: number;
  vehicleName: string | null;
  vehicleHasTurret: boolean;
  equippedWeaponId: WeaponId;
  weaponLevels: WeaponLevelsMap;
  equippedOutfitId: OutfitId;
  outfitLevels: OutfitLevelsMap;
  highestLevelReached: number;
  timeWatchCharges: number;
  timeFrozen: boolean;
  frozenZombieCount: number;
  zombieInspection: ZombieInspectionSession | null;
  lifestealActive: boolean;
  autoFire: boolean;
  muted: boolean;
  mapId: GameMapId;
  mapName: string;
  mapNameEn: string;
  biomeSystemStatus?: {
    system: MapBiomeSystem;
    labelTr: string;
    labelEn: string;
    activeBuffTr: string | null;
    activeBuffEn: string | null;
    accentColor: string;
  } | null;
  hasPausedRun: boolean;
  continuousMission: ContinuousMissionState;
  missionToast: DailyMissionToast | null;
  achievementToast: AchievementToast | null;
  equippedTitleId: AchievementId | null;
  accountLevel: number;
  hordeEvent: HordeHudState;
  hordeAlertToast: HordeAlertToast | null;
  hordeToast: HordeRewardToast | null;
  systemStatusToast?: SystemStatusToast | null;
  bloodFilterEnabled: boolean;
  lowEffectsMode?: boolean;
  tookDamageThisRound: boolean;
  minimapBlips: MinimapBlip[];
  minimapObstacles: Array<{ dx: number; dy: number; w: number; h: number; isSafeHouse?: boolean }>;
  // New 10-feature expansion HUD fields
  gameMode: GameModeId;
  activeSkill: ActiveSkillRuntimeState;
  roguelikePerks: RoguelikePerkStacks;
  pendingPerkChoices: RoguelikePerkSpec[] | null;
  bossEnraged: boolean;
  bossSpecialLabel: string | null;
  selectedTrapKind: TacticalTrapKind;
  activeTrapCount: number;
  equippedElement: WeaponElementId;
  equippedAttachment: WeaponAttachmentId;
  droneLevel: number;
  droneActive: boolean;
  droneManualControl: boolean;
  allyHunterId: HunterId | null;
  extraction: ExtractionState;
  extractionTargetAngle: number | null;
  extractionTargetDist: number | null;
  extractionTargetLabel: string | null;
  weather: WeatherRuntimeState;
  weeklyChallengeTitle: string | null;
  weeklyChallengeWeekId: string | null;
  // Wave-2 expansion HUD fields
  dash: DashRuntimeState;
  melee: MeleeRuntimeState;
  worldEvent: ActiveWorldEvent | null;
  worldEventAngle: number | null;
  worldEventDist: number | null;
  bossRush: BossRushState;
  ghostPaceDelta: number | null;
  ghostName: string | null;
  bossCores: number;
  weaponEvolved: boolean;
  hideoutDamageBonusPct: number;
  // Wave-3 expansion HUD fields
  secondaryWeaponId: WeaponId | null;
  dualWieldActive: boolean;
  canDualWield: boolean;
  activeCurses: CurseModifierId[];
  curseScoreMult: number;
  baseDefense: BaseDefenseState;
  activeBounty: ActiveFieldBounty | null;
  vehicleTurretModule: VehicleTurretModuleId;
  vehicleNitro: VehicleNitroState;
  tournamentRemainingSec: number | null;
  tournamentLeague: LeagueTierId | null;
  coopRoomCode: string | null;
  coopTeammateCount: number;
  coopSynergyPct: number;
  coopDownedRemaining: number;
  coopCanReviveTeammate: boolean;
  replayFrameCount: number;
}

export interface RunSummary {
  score: number;
  bestScore: number;
  round: number;
  kills: number;
  coins: number;
  chunksDiscovered: number;
  isNewBest: boolean;
  gameMode?: GameModeId;
  extractedVictory?: boolean;
  weeklyChallengeWeekId?: string | null;
  perksPicked?: RoguelikePerkId[];
  bossRushVictory?: boolean;
  bossRushElapsedSec?: number;
  bossCoresEarned?: number;
  seasonXpEarned?: number;
  ghostRecord?: GhostRunRecord | null;
  baseDefenseVictory?: boolean;
  tournamentCupId?: string | null;
  tournamentLeague?: LeagueTierId | null;
  curseScoreMult?: number;
}
