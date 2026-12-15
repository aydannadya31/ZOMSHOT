import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BASE_DEFENSE_TOTAL_WAVES,
  createInitialBaseDefenseState,
  damageBaseCore,
  placeDefenseTower,
  repairNearestDefenseAsset,
  stepBaseDefenseWave,
} from './baseDefense';
import {
  computeCoopSynergyMultiplier,
  normalizeRoomCode,
  type CoopPlayerState,
} from './coopMultiplayer';
import { computeCurseEffects, toggleCurseModifier } from './curseModifiers';
import {
  assignSecondaryWeapon,
  canActivateDualWield,
  computeDualWieldMultipliers,
  createInitialDualWieldLoadout,
  swapPrimaryAndSecondary,
  toggleDualWieldMode,
} from './dualWield';
import {
  createInitialFieldBountyState,
  recordFieldBountyProgress,
  spawnFieldBounty,
  stepFieldBountyTimer,
  type FieldBountyRuntimeState,
} from './fieldBounties';
import {
  PHOTO_FILTERS,
  REPLAY_MAX_FRAMES,
  ReplayRingBuffer,
  type ReplayFrame,
} from './replayAndPhoto';
import {
  canClaimStoryChapter,
  claimStoryChapter,
  computeStoryGearBonuses,
  createInitialStoryState,
  recordStoryProgress,
  toggleStoryGear,
} from './safehouseStory';
import {
  createDefaultSandboxMap,
  decodeShareableSandboxString,
  encodeShareableSandboxString,
} from './sandboxEditor';
import {
  TOURNAMENT_DURATION_SEC,
  getActiveTournamentCup,
  resolveLeagueTier,
} from './tournamentCup';
import {
  VEHICLE_NITRO_COOLDOWN_SEC,
  VEHICLE_NITRO_DURATION_SEC,
  createInitialVehicleNitroState,
  createInitialVehicleTurretLoadout,
  tickVehicleNitro,
  triggerVehicleNitro,
  unlockVehicleTurretModule,
} from './vehicleTurrets';

test('Wave-3 #1: Co-Op room code normalization and squad proximity synergy multiplier', () => {
  assert.equal(normalizeRoomCode('ab-12! cd99'), 'AB12CD');
  const teammates: CoopPlayerState[] = [
    {
      uid: 'u2',
      roomCode: 'AB12CD',
      displayName: 'Ece',
      hunterId: 'female',
      x: 100,
      y: 0,
      aimAngle: 0,
      hp: 90,
      maxHp: 100,
      downed: false,
      reviveRequestedBy: '',
      kills: 5,
      score: 500,
      ready: true,
    },
    {
      uid: 'u3',
      roomCode: 'AB12CD',
      displayName: 'Mert',
      hunterId: 'male2',
      x: 200,
      y: 0,
      aimAngle: 0,
      hp: 0,
      maxHp: 100,
      downed: true,
      reviveRequestedBy: '',
      kills: 2,
      score: 200,
      ready: true,
    },
    {
      uid: 'u4',
      roomCode: 'AB12CD',
      displayName: 'Defne',
      hunterId: 'female2',
      x: 1200,
      y: 0,
      aimAngle: 0,
      hp: 100,
      maxHp: 100,
      downed: false,
      reviveRequestedBy: '',
      kills: 7,
      score: 700,
      ready: true,
    },
  ];
  const syn = computeCoopSynergyMultiplier(0, 0, teammates);
  assert.equal(syn.nearbyCount, 1);
  assert.equal(syn.damageMult, 1.1);
});

test('Wave-3 #2: Sandbox Workshop map shareable string roundtrip preserves tiles and waves', () => {
  const starter = createDefaultSandboxMap();
  starter.title = 'Kuzey Barikatı';
  starter.waves.push({ wave: 4, zombieCount: 45, speedMult: 1.4, hasBoss: true });
  const encoded = encodeShareableSandboxString(starter);
  assert.ok(encoded.startsWith('ZMW1|'));
  const decoded = decodeShareableSandboxString(encoded);
  assert.ok(decoded);
  assert.equal(decoded.title, 'Kuzey Barikatı');
  assert.equal(decoded.tiles.length, starter.tiles.length);
  assert.deepEqual(decoded.tiles, starter.tiles);
  assert.equal(decoded.waves.length, 4);
  assert.equal(decoded.waves[3].hasBoss, true);
  assert.equal(decodeShareableSandboxString('invalid-payload'), null);
});

test('Wave-3 #3: Curse modifiers stack score/TL multipliers, boss cores, and combat penalties', () => {
  let active = toggleCurseModifier([], 'no_shield');
  active = toggleCurseModifier(active, 'mega_swarm');
  active = toggleCurseModifier(active, 'glass_cannon');
  const fx = computeCurseEffects(active);
  assert.equal(fx.noShield, true);
  assert.equal(fx.zombieCountMult, 1.5);
  assert.equal(fx.playerMaxHpMult, 0.6);
  assert.equal(fx.playerDamageMult, 1.35);
  assert.equal(fx.bonusBossCores, 2);
  assert.ok(fx.scoreMult > 2.0);
  assert.ok(fx.tlMult > 1.7);
});

test('Wave-3 #4: Dual Wield compatibility, quick swap, and dual-barrel multipliers', () => {
  let loadout = createInitialDualWieldLoadout('pipe_pistol');
  loadout = assignSecondaryWeapon(loadout, 'scrap_smg');
  assert.equal(canActivateDualWield(loadout.primaryWeaponId, loadout.secondaryWeaponId), true);
  assert.equal(canActivateDualWield('pipe_pistol', 'scrap_smg', true), false);

  const toggled = toggleDualWieldMode(loadout);
  assert.equal(toggled.active, true);
  const mults = computeDualWieldMultipliers(toggled.next.dualWieldActive);
  assert.equal(mults.dualBarrels, true);
  assert.equal(mults.damageMultPerHand, 0.78);

  const swapped = swapPrimaryAndSecondary(toggled.next);
  assert.equal(swapped.swapped, true);
  assert.equal(swapped.next.primaryWeaponId, 'scrap_smg');
  assert.equal(swapped.next.secondaryWeaponId, 'pipe_pistol');
});

test('Wave-3 #5: Base Defense tower placement, repair, core damage, and 10-wave victory', () => {
  let state = createInitialBaseDefenseState(true);
  // Too close to generator core should fail
  const tooClose = placeDefenseTower(state, 'auto_turret', 20, 20, 10, 500);
  assert.equal(tooClose.ok, false);
  assert.equal(tooClose.reason, 'too_close');

  const placed = placeDefenseTower(state, 'auto_turret', 160, 0, 10, 500);
  assert.equal(placed.ok, true);
  state = placed.next;
  assert.equal(state.towers.length, 1);

  const damaged = damageBaseCore(state, 400);
  assert.equal(damaged.justDestroyed, false);
  assert.equal(damaged.next.coreHp, 800);

  const repaired = repairNearestDefenseAsset(damaged.next, 40, 20, 2);
  assert.equal(repaired.repaired, true);
  assert.equal(repaired.next.coreHp, 1080);

  // Advance to final wave victory
  let waveState = { ...repaired.next, wave: BASE_DEFENSE_TOTAL_WAVES, waveTimeRemaining: 1 };
  const fin = stepBaseDefenseWave(waveState, 2);
  assert.equal(fin.justWon, true);
  assert.equal(fin.next.victory, true);
});

test('Wave-3 #6: Field Bounty spawn, damage reset on no-damage contract, and completion rewards', () => {
  const initial = createInitialFieldBountyState();
  const spawned = stepFieldBountyTimer(initial, 20, true);
  assert.ok(spawned.justSpawned);
  assert.equal(spawned.justSpawned.kind, 'melee_kills');

  let rt = spawned.next;
  for (let i = 0; i < 6; i++) {
    const res = recordFieldBountyProgress(rt, 'melee_kill', 1);
    rt = res.next;
    if (i === 5) {
      assert.ok(res.justCompleted);
      assert.equal(rt.completedCount, 1);
    }
  }

  // Test no-damage bounty resets progress when player takes damage
  const noDmg = spawnFieldBounty(1);
  assert.equal(noDmg.kind, 'no_damage_survive');
  let ndState: FieldBountyRuntimeState = { ...rt, activeBounty: noDmg };
  ndState = stepFieldBountyTimer(ndState, 10, true).next;
  assert.equal(ndState.activeBounty?.progress, 10);
  ndState = recordFieldBountyProgress(ndState, 'player_damaged').next;
  assert.equal(ndState.activeBounty?.progress, 0);
});

test('Wave-3 #7: Armored Vehicle Roof Turret unlock and Nitro Shield cooldown cycle', () => {
  const base = createInitialVehicleTurretLoadout();
  const failUnlock = unlockVehicleTurretModule(base, 'flamer', 10);
  assert.equal(failUnlock.ok, false);
  const okUnlock = unlockVehicleTurretModule(base, 'flamer', 100);
  assert.equal(okUnlock.ok, true);
  assert.equal(okUnlock.tlCost, 45);
  assert.equal(okUnlock.next.equippedModule, 'flamer');

  let nitro = createInitialVehicleNitroState();
  const trig = triggerVehicleNitro(nitro);
  assert.equal(trig.triggered, true);
  assert.equal(trig.next.activeRemaining, VEHICLE_NITRO_DURATION_SEC);
  assert.equal(trig.next.ready, false);

  nitro = tickVehicleNitro(trig.next, VEHICLE_NITRO_COOLDOWN_SEC + 0.2);
  assert.equal(nitro.activeRemaining, 0);
  assert.equal(nitro.ready, true);
});

test('Wave-3 #8: Safe House Story quest chain claims rewards and unlocks toggleable passive gear', () => {
  let story = createInitialStoryState();
  assert.equal(canClaimStoryChapter(story, 1), false);
  story = recordStoryProgress(story, 'houses_visited', 2);
  assert.equal(canClaimStoryChapter(story, 1), true);

  const claimed = claimStoryChapter(story, 1);
  assert.equal(claimed.ok, true);
  assert.equal(claimed.unlockedGearId, 'tactical_belt');
  assert.equal(claimed.next.equippedGearIds.includes('tactical_belt'), true);

  const bonuses = computeStoryGearBonuses(claimed.next);
  assert.equal(bonuses.speedMultBonus, 0.12);
  assert.equal(bonuses.bonusStartMaterials, 1);

  const unequipped = toggleStoryGear(claimed.next, 'tactical_belt');
  assert.equal(computeStoryGearBonuses(unequipped).speedMultBonus, 0);
});

test('Wave-3 #9: Weekend Tournament Cup deterministic weekly seed and 5-tier league ranking', () => {
  const cupA = getActiveTournamentCup(Date.UTC(2026, 4, 15));
  const cupB = getActiveTournamentCup(Date.UTC(2026, 4, 16));
  assert.equal(cupA.cupId, cupB.cupId);
  assert.equal(cupA.fixedSeed, cupB.fixedSeed);
  assert.equal(cupA.durationSec, TOURNAMENT_DURATION_SEC);

  assert.equal(resolveLeagueTier(0).id, 'bronze');
  assert.equal(resolveLeagueTier(2600).id, 'silver');
  assert.equal(resolveLeagueTier(6500).id, 'gold');
  assert.equal(resolveLeagueTier(13000).id, 'diamond');
  assert.equal(resolveLeagueTier(25000).id, 'legend');
});

test('Wave-3 #10: Replay Ring Buffer enforces 15-second (150-frame) cap and 5 cinematic filters exist', () => {
  assert.equal(PHOTO_FILTERS.length, 5);
  const buf = new ReplayRingBuffer();
  assert.equal(buf.shouldSample(0.05), false);
  assert.equal(buf.shouldSample(0.06), true);

  for (let i = 0; i < REPLAY_MAX_FRAMES + 25; i++) {
    const frame: ReplayFrame = {
      t: i * 0.1,
      playerX: i,
      playerY: 0,
      aimAngle: 0,
      hpFrac: 1,
      score: i * 10,
      combo: 1,
      round: 1,
      weaponName: 'Boru Tabanca',
      zombies: [],
      bullets: [],
    };
    buf.push(frame);
  }
  assert.equal(buf.size(), REPLAY_MAX_FRAMES);
  const frames = buf.getFrames();
  assert.equal(frames[0].playerX, 25);
  assert.equal(frames[frames.length - 1].playerX, REPLAY_MAX_FRAMES + 24);
});
