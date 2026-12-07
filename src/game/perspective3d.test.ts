import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORLD_PERSPECTIVE_Y,
  WORLD_SHADOW_DX,
  WORLD_SHADOW_DY,
  computeBuildingPerspective3D,
  getBuildingExtrusionHeight,
  getBuildingSideSkew,
} from './cityRenderer';
import type { RectObstacle } from './types';

function makeBuilding(overrides?: Partial<RectObstacle>): RectObstacle {
  return {
    x: 400,
    y: 300,
    w: 160,
    h: 120,
    kind: 'building',
    variant: 0,
    roofTone: 0,
    floors: 3,
    ...overrides,
  };
}

test('3D projection constants maintain steep 3/4 oblique camera pitch and directional shadows', () => {
  assert.equal(WORLD_PERSPECTIVE_Y, 0.72);
  assert.ok(WORLD_SHADOW_DX > 0.5 && WORLD_SHADOW_DY > 0.25);
});

test('getBuildingExtrusionHeight scales architecture height and side skew consistently', () => {
  const std3 = makeBuilding({ floors: 3 });
  const obelisk = makeBuilding({ architecture: 'temple_obelisk', floors: 3 });
  const container = makeBuilding({ architecture: 'container', floors: 1 });

  const hStd = getBuildingExtrusionHeight(std3);
  const hObelisk = getBuildingExtrusionHeight(obelisk);
  const hContainer = getBuildingExtrusionHeight(container);

  assert.ok(hStd >= 140, `Expected tall 3-story extrusion >= 140, got ${hStd}`);
  assert.ok(hObelisk > hStd, 'Obelisk spire should extrude higher than standard building');
  assert.ok(hContainer > 30 && hContainer < hStd, 'Container should be shorter than multi-story building');
  assert.equal(getBuildingSideSkew(hStd), Math.round(hStd * 0.28));
});

test('computeBuildingPerspective3D falls back to static oblique right-wall projection without camera', () => {
  const b = makeBuilding();
  const p = computeBuildingPerspective3D(b);

  assert.equal(p.extH, getBuildingExtrusionHeight(b));
  assert.equal(p.perspX, -getBuildingSideSkew(p.extH));
  assert.equal(p.perspY, 0);
  assert.equal(p.visExtH, p.extH);
  assert.equal(p.rx, b.x + p.perspX);
  assert.equal(p.ry, b.y * WORLD_PERSPECTIVE_Y - p.extH);
  assert.equal(p.showRightWall, true);
  assert.equal(p.showLeftWall, false);
});

test('computeBuildingPerspective3D shifts roof outward from camera and swaps visible 3D side walls', () => {
  const b = makeBuilding({ x: 400, y: 300, w: 160, h: 120, floors: 4 });
  const centerX = b.x + b.w * 0.5;
  const centerY = b.y + b.h * 0.5;

  // Camera directly centered on building: roof aligns horizontally, neither extreme side wall forced
  const centered = computeBuildingPerspective3D(b, centerX, centerY);
  assert.equal(centered.perspX, 0);
  assert.equal(centered.showLeftWall, false);
  assert.equal(centered.showRightWall, false);

  // Camera far to the left of the building: roof shifts right (+perspX), revealing the sunlit West (left) wall
  const camLeft = computeBuildingPerspective3D(b, centerX - 420, centerY);
  assert.ok(camLeft.perspX > 1.5, `Expected positive perspX, got ${camLeft.perspX}`);
  assert.equal(camLeft.showLeftWall, true);
  assert.equal(camLeft.showRightWall, false);
  assert.ok(camLeft.rx > b.x);

  // Camera far to the right of the building: roof shifts left (-perspX), revealing the shaded East (right) wall
  const camRight = computeBuildingPerspective3D(b, centerX + 420, centerY);
  assert.ok(camRight.perspX < -1.5, `Expected negative perspX, got ${camRight.perspX}`);
  assert.equal(camRight.showRightWall, true);
  assert.equal(camRight.showLeftWall, false);
  assert.ok(camRight.rx < b.x);

  // Extreme camera distance stays clamped smoothly without runaway roof distortion
  const camFar = computeBuildingPerspective3D(b, centerX - 10_000, centerY - 10_000);
  const maxSkewX = Math.max(20, camFar.extH * 0.48);
  assert.ok(Math.abs(camFar.perspX) <= maxSkewX + 0.001);
  assert.ok(camFar.visExtH >= 18);
});
