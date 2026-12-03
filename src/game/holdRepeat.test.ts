import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOLD_INITIAL_DELAY_MS,
  HOLD_MIN_INTERVAL_MS,
  HOLD_TOUCH_HOLD_DELAY_MS,
  computeHoldRepeatDelayMs,
} from './holdRepeat';

test('computeHoldRepeatDelayMs starts with a tap-safe delay and accelerates monotonically down to min interval', () => {
  const mouseDelays = Array.from({ length: 12 }, (_, idx) =>
    computeHoldRepeatDelayMs(idx, false)
  );
  assert.equal(mouseDelays[0], HOLD_INITIAL_DELAY_MS);
  for (let i = 1; i < mouseDelays.length; i++) {
    assert.ok(
      mouseDelays[i] <= mouseDelays[i - 1],
      `Expected monotonic acceleration at step ${i}: ${mouseDelays[i]} <= ${mouseDelays[i - 1]}`
    );
  }
  assert.ok(mouseDelays[1] < mouseDelays[0], 'First repeat interval must be faster than initial hold delay');
  assert.ok(mouseDelays[5] < mouseDelays[2], 'Sustained hold must accelerate significantly');
  assert.equal(mouseDelays[mouseDelays.length - 1], HOLD_MIN_INTERVAL_MS);

  const touchDelays = Array.from({ length: 12 }, (_, idx) =>
    computeHoldRepeatDelayMs(idx, true)
  );
  assert.equal(touchDelays[0], HOLD_TOUCH_HOLD_DELAY_MS);
  for (let i = 1; i < touchDelays.length; i++) {
    assert.ok(touchDelays[i] <= touchDelays[i - 1]);
  }
  assert.equal(touchDelays[touchDelays.length - 1], HOLD_MIN_INTERVAL_MS);
});
