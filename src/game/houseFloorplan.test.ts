import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AUTO_DISCOVER_RADIUS,
  HOUSE_WORLD_H,
  HOUSE_WORLD_W,
  buildHouseFloorplan,
  computeSignalReading,
  getCurrentHouseRoom,
  isNearSurvivor,
  resolveHouseMovement,
} from './houseFloorplan';
import { createHouseInteriorSession } from './safeHouseInterior';

test('House floorplan generates 4 interconnected walkable rooms with valid spawn, survivor & hidden spots', () => {
  const session = createHouseInteriorSession('house-alpha-12', 'male', 2);
  const fp = buildHouseFloorplan(session.buildingKey, session.spots);

  assert.equal(fp.rooms.length, 4);
  assert.equal(fp.width, HOUSE_WORLD_W);
  assert.equal(fp.height, HOUSE_WORLD_H);
  assert.equal(Object.keys(fp.hiddenSpotCoords).length, session.spots.length);

  // Spawn must remain un-pushed (clear of walls/furniture)
  const resolvedSpawn = resolveHouseMovement(fp.playerSpawn.x, fp.playerSpawn.y, fp);
  assert.ok(
    Math.hypot(resolvedSpawn.x - fp.playerSpawn.x, resolvedSpawn.y - fp.playerSpawn.y) < 1,
    'Player spawn must not overlap walls or furniture'
  );

  // Resident must be clear of walls/furniture
  const resolvedSurv = resolveHouseMovement(fp.survivorPos.x, fp.survivorPos.y, fp);
  assert.ok(
    Math.hypot(resolvedSurv.x - fp.survivorPos.x, resolvedSurv.y - fp.survivorPos.y) < 1,
    'Resident position must be clear of solid furniture'
  );

  // All hidden spots must be reachable (clear of walls/furniture)
  for (const spot of session.spots) {
    const coord = fp.hiddenSpotCoords[spot.id];
    assert.ok(coord, `Missing coordinate for spot ${spot.id}`);
    const resolvedSpot = resolveHouseMovement(coord.x, coord.y, fp);
    assert.ok(
      Math.hypot(resolvedSpot.x - coord.x, resolvedSpot.y - coord.y) < 4,
      `Hidden spot ${spot.id} should be reachable without solid collision`
    );
  }
});

test('Player is blocked by walls but walks freely through interior doorways between rooms', () => {
  const session = createHouseInteriorSession('house-doorway-test', 'female', 1);
  const fp = buildHouseFloorplan(session.buildingKey, session.spots);

  // Exterior wall clamping
  const clamped = resolveHouseMovement(-50, -50, fp);
  assert.ok(clamped.x >= 30 && clamped.y >= 30);

  // Doorway from Hallway to Living Room at X=235, Y=284
  const throughDoor = resolveHouseMovement(235, 284, fp);
  assert.ok(Math.abs(throughDoor.x - 235) < 1 && Math.abs(throughDoor.y - 284) < 1);

  // Walking north into Living Room updates current room correctly
  const livingRoom = getCurrentHouseRoom(235, 180, fp);
  assert.equal(livingRoom.id, 'living');
  const hallwayRoom = getCurrentHouseRoom(120, 410, fp);
  assert.equal(hallwayRoom.id, 'hallway');
});

test('Signal Tracker increases smoothly near hidden items and auto-discovers on close proximity', () => {
  const session = createHouseInteriorSession('house-signal-test', 'male', 1);
  const fp = buildHouseFloorplan(session.buildingKey, session.spots);

  const firstSpot = session.spots[0];
  const target = fp.hiddenSpotCoords[firstSpot.id];

  // Mark other spots searched so we test pure monotonic approach to firstSpot
  const singleActiveSpots = session.spots.map((s) =>
    s.id === firstSpot.id ? { ...s, searched: false } : { ...s, searched: true }
  );

  const far = computeSignalReading(target.x + 280, target.y, singleActiveSpots, fp.hiddenSpotCoords);
  const mid = computeSignalReading(target.x + 140, target.y, singleActiveSpots, fp.hiddenSpotCoords);
  const near = computeSignalReading(target.x + 65, target.y, singleActiveSpots, fp.hiddenSpotCoords);
  const found = computeSignalReading(
    target.x + AUTO_DISCOVER_RADIUS - 8,
    target.y,
    singleActiveSpots,
    fp.hiddenSpotCoords
  );

  assert.ok(far.signalPct < mid.signalPct, 'Signal must rise moving closer (far -> mid)');
  assert.ok(mid.signalPct < near.signalPct, 'Signal must rise moving closer (mid -> near)');
  assert.equal(near.autoDiscoverSpotId, null, 'Should not auto-discover outside discovery radius');
  assert.equal(found.autoDiscoverSpotId, firstSpot.id, 'Must auto-discover within discovery radius');
  assert.equal(found.signalPct, 100);
  assert.equal(found.bars, 5);

  // Once all spots are searched, tracker reports done
  const allFoundSpots = session.spots.map((s) => ({ ...s, searched: true }));
  const done = computeSignalReading(target.x, target.y, allFoundSpots, fp.hiddenSpotCoords);
  assert.equal(done.tier, 'done');
  assert.equal(done.remainingCount, 0);
  assert.equal(done.autoDiscoverSpotId, null);

  // Survivor proximity check
  assert.equal(isNearSurvivor(fp.survivorPos.x + 20, fp.survivorPos.y, fp), true);
  assert.equal(isNearSurvivor(fp.survivorPos.x + 220, fp.survivorPos.y, fp), false);
});

test('Multi-room doorway waypoint pathfinder simulates snag-free walking to all 3 resident rooms', async () => {
  const { computeHouseWaypoints } = await import('./houseFloorplan');
  const targets = [
    { name: 'living', x: 312, y: 156 },
    { name: 'bedroom', x: 562, y: 392 },
    { name: 'kitchen', x: 710, y: 156 },
  ];

  const session = createHouseInteriorSession('house-path-test', 'male', 1);
  const fp = buildHouseFloorplan(session.buildingKey, session.spots);

  for (const t of targets) {
    const destX = t.x;
    const destY = t.y + 34;
    const queue = computeHouseWaypoints(fp.playerSpawn.x, fp.playerSpawn.y, destX, destY, fp);
    assert.ok(queue.length >= 2, `Route to ${t.name} must include doorway waypoints`);

    let px = fp.playerSpawn.x;
    let py = fp.playerSpawn.y;
    let steps = 0;
    while (queue.length > 0 && steps < 400) {
      steps++;
      const wt = queue[0];
      const dx = wt.x - px;
      const dy = wt.y - py;
      const dist = Math.hypot(dx, dy);
      if (dist <= 8) {
        queue.shift();
        continue;
      }
      const step = Math.min(dist, 9);
      const resolved = resolveHouseMovement(px + (dx / dist) * step, py + (dy / dist) * step, fp);
      const moved = Math.hypot(resolved.x - px, resolved.y - py);
      assert.ok(moved > 1.5, `Walk to ${t.name} snagged at (${px.toFixed(1)}, ${py.toFixed(1)}) -> (${wt.x}, ${wt.y})`);
      px = resolved.x;
      py = resolved.y;
    }

    assert.equal(queue.length, 0, `Walk to ${t.name} must finish all waypoints`);
    assert.ok(
      Math.hypot(px - t.x, py - t.y) <= 62,
      `Final position (${px.toFixed(1)}, ${py.toFixed(1)}) must be within kiss range of ${t.name} resident (${t.x}, ${t.y})`
    );
  }
});
