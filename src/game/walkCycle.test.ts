import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WALK_CYCLE_FRAMES,
  computeWalkPose,
  getStridePixels,
  getWalkFrameIndex,
} from './walkCycle';

test('getWalkFrameIndex returns 0 when idle and cycles cleanly across 1..8 while walking', () => {
  assert.equal(getWalkFrameIndex(0, false, 88), 0);
  assert.equal(getWalkFrameIndex(45, false, 88), 0);

  const seen = new Set<number>();
  for (let d = 0; d < 88; d += 11) {
    const idx = getWalkFrameIndex(d, true, 88);
    assert.ok(idx >= 1 && idx <= WALK_CYCLE_FRAMES);
    seen.add(idx);
  }
  assert.equal(seen.size, WALK_CYCLE_FRAMES);
});

test('computeWalkPose produces neutral idle on frame 0 and anti-phase alternating legs across walk cycle', () => {
  const idle = computeWalkPose(0, 'E', 'hunter');
  assert.equal(idle.leftLeg.dx, 0);
  assert.equal(idle.rightLeg.dx, 0);
  assert.equal(idle.torso.dy, 0);

  // At frame 3 (phase = PI/2), sin(phase) = +1 so left leg strides forward & right leg strides backward
  const contactL = computeWalkPose(3, 'E', 'hunter');
  assert.ok(contactL.leftLeg.dx > 6, 'Left leg should extend forward on East contact frame');
  assert.ok(contactL.rightLeg.dx < -6, 'Right leg should push back opposite left leg');
  assert.ok(contactL.leftLeg.rot < 0 && contactL.rightLeg.rot > 0);

  // Half a cycle later (frame 7, phase = 3*PI/2), legs swap exact roles
  const contactR = computeWalkPose(7, 'E', 'hunter');
  assert.ok(contactR.leftLeg.dx < -6);
  assert.ok(contactR.rightLeg.dx > 6);

  // Passing frame 1 (phase = 0): left leg lifts high off ground while right leg stays planted
  const passingL = computeWalkPose(1, 'S', 'hunter');
  assert.ok(passingL.leftLeg.dy < -5, 'Left foot should lift during passing phase');
  assert.ok(passingL.rightLeg.dy >= 0, 'Right stance foot should stay grounded');
});

test('zombie archetypes have distinct gait amplitudes and stride lengths', () => {
  const runnerStride = computeWalkPose(3, 'E', 'runner');
  const walkerStride = computeWalkPose(3, 'E', 'walker');
  assert.ok(
    Math.abs(runnerStride.leftLeg.dx) > Math.abs(walkerStride.leftLeg.dx),
    'Runner should have wider sprint stride than Walker'
  );
  assert.ok(
    Math.abs(runnerStride.leftLeg.rot) > Math.abs(walkerStride.leftLeg.rot),
    'Runner should have larger leg swing angle than Walker'
  );
  assert.ok(getStridePixels('boss') > getStridePixels('walker'));
  assert.ok(getStridePixels('runner') > getStridePixels('walker'));
});
