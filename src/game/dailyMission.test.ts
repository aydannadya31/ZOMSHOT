import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_MISSION_POOL,
  applyDailyMissionEvent,
  createDailyMissionState,
  formatTimeUntilNextDailyReset,
  getDailyMissionForDate,
  getLocalDateKey,
} from './dailyMission';

test('each calendar day deterministically maps to one unique mission without repeating across 10 consecutive days', () => {
  const seen = new Set<string>();
  for (let d = 1; d <= DAILY_MISSION_POOL.length; d++) {
    const key = `2026-11-${String(d).padStart(2, '0')}`;
    const m1 = getDailyMissionForDate(key);
    const m2 = getDailyMissionForDate(key);
    assert.equal(m1.id, m2.id, 'same date must always produce identical daily mission');
    seen.add(m1.id);
  }
  assert.equal(
    seen.size,
    DAILY_MISSION_POOL.length,
    'every mission in the pool should appear uniquely across a full 10-day cycle'
  );
});

test('shotgun mission counts male firearm kills, ignores vehicle rams and rifle kills, and rewards bonus coins once', () => {
  let state = createDailyMissionState('2026-11-26', 'shotgun_kills_50', 3);
  assert.equal(state.progress, 0);
  assert.equal(state.completed, false);

  // Female rifle kill should not increment shotgun mission
  const ignored1 = applyDailyMissionEvent(state, {
    type: 'zombie_killed',
    archetype: 'walker',
    hunterId: 'female',
    fromVehicleRam: false,
    combo: 1,
  });
  assert.equal(ignored1.changed, false);
  assert.equal(ignored1.state.progress, 0);

  // Vehicle ram kill should not increment shotgun mission
  const ignored2 = applyDailyMissionEvent(state, {
    type: 'zombie_killed',
    archetype: 'runner',
    hunterId: 'male',
    fromVehicleRam: true,
    combo: 2,
  });
  assert.equal(ignored2.changed, false);

  // 3 valid shotgun kills complete the mission and award bonus coins exactly once
  let res = applyDailyMissionEvent(state, {
    type: 'zombie_killed',
    archetype: 'walker',
    hunterId: 'male',
    fromVehicleRam: false,
    combo: 1,
  });
  assert.equal(res.state.progress, 1);
  assert.equal(res.justCompleted, false);
  state = res.state;

  res = applyDailyMissionEvent(state, {
    type: 'zombie_killed',
    archetype: 'brute',
    hunterId: 'male',
    fromVehicleRam: false,
    combo: 2,
  });
  assert.equal(res.state.progress, 2);
  assert.equal(res.justCompleted, false);
  state = res.state;

  res = applyDailyMissionEvent(state, {
    type: 'zombie_killed',
    archetype: 'spitter',
    hunterId: 'male',
    fromVehicleRam: false,
    combo: 3,
  });
  assert.equal(res.state.progress, 3);
  assert.equal(res.justCompleted, true);
  assert.equal(res.state.completed, true);
  assert.equal(res.state.claimed, true);
  assert.equal(res.rewardCoins, state.rewardCoins);
  state = res.state;

  // Extra kills after completion must NOT grant bonus coins again
  const duplicate = applyDailyMissionEvent(state, {
    type: 'zombie_killed',
    archetype: 'walker',
    hunterId: 'male',
    fromVehicleRam: false,
    combo: 4,
  });
  assert.equal(duplicate.changed, false);
  assert.equal(duplicate.justCompleted, false);
  assert.equal(duplicate.rewardCoins, 0);
});

test('flawless rounds mission only increments on rounds survived without taking damage', () => {
  let state = createDailyMissionState('2026-11-26', 'flawless_rounds_3');
  assert.equal(state.target, 3);

  const damaged = applyDailyMissionEvent(state, { type: 'round_survived', tookDamage: true });
  assert.equal(damaged.changed, false);
  assert.equal(damaged.state.progress, 0);

  for (let i = 1; i <= 3; i++) {
    const res = applyDailyMissionEvent(state, { type: 'round_survived', tookDamage: false });
    state = res.state;
    assert.equal(state.progress, i);
    if (i < 3) {
      assert.equal(res.justCompleted, false);
    } else {
      assert.equal(res.justCompleted, true);
      assert.equal(res.rewardCoins, 240);
    }
  }
});

test('vehicle ram, surprise chest, combo streak, and district exploration missions track accurately', () => {
  const ramState = createDailyMissionState('2026-11-26', 'vehicle_ram_20', 2);
  const ram1 = applyDailyMissionEvent(ramState, {
    type: 'zombie_killed',
    archetype: 'walker',
    hunterId: 'female',
    fromVehicleRam: true,
    combo: 1,
  });
  assert.equal(ram1.state.progress, 1);

  const chestState = createDailyMissionState('2026-11-26', 'surprise_chests_4', 2);
  const c1 = applyDailyMissionEvent(chestState, { type: 'chest_opened' });
  const c2 = applyDailyMissionEvent(c1.state, { type: 'chest_opened' });
  assert.equal(c2.justCompleted, true);
  assert.equal(c2.rewardCoins, 150);

  const comboState = createDailyMissionState('2026-11-26', 'combo_streak_12');
  const k1 = applyDailyMissionEvent(comboState, {
    type: 'zombie_killed',
    archetype: 'runner',
    hunterId: 'male',
    fromVehicleRam: false,
    combo: 7,
  });
  assert.equal(k1.state.progress, 7);
  const k2 = applyDailyMissionEvent(k1.state, {
    type: 'zombie_killed',
    archetype: 'runner',
    hunterId: 'male',
    fromVehicleRam: false,
    combo: 12,
  });
  assert.equal(k2.justCompleted, true);

  const exploreState = createDailyMissionState('2026-11-26', 'explore_districts_8');
  const e1 = applyDailyMissionEvent(exploreState, { type: 'district_discovered', totalChunks: 5 });
  assert.equal(e1.state.progress, 5);
  const e2 = applyDailyMissionEvent(e1.state, { type: 'district_discovered', totalChunks: 8 });
  assert.equal(e2.justCompleted, true);
});

test('getLocalDateKey and reset countdown format cleanly', () => {
  const sampleDate = new Date(2026, 10, 26, 21, 30, 0); // Nov 26, 2026 21:30:00 local
  assert.equal(getLocalDateKey(sampleDate), '2026-11-26');
  assert.equal(formatTimeUntilNextDailyReset(sampleDate), '02s 30dk');
});
