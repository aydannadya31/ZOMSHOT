export const HOLD_INITIAL_DELAY_MS = 360;
export const HOLD_TOUCH_HOLD_DELAY_MS = 240;
export const HOLD_START_INTERVAL_MS = 240;
export const HOLD_MIN_INTERVAL_MS = 35;
export const HOLD_DECAY_FACTOR = 0.76;
export const HOLD_SCROLL_CANCEL_PX = 14;

/**
 * Computes the delay (in ms) before the next repeated purchase tick while a
 * purchase button is held down. Starts gently so quick clicks never double-buy,
 * then accelerates exponentially down to HOLD_MIN_INTERVAL_MS for rapid bulk upgrades.
 */
export function computeHoldRepeatDelayMs(
  repeatIndex: number,
  isTouchHold = false
): number {
  if (repeatIndex <= 0) {
    return isTouchHold ? HOLD_TOUCH_HOLD_DELAY_MS : HOLD_INITIAL_DELAY_MS;
  }
  const base = isTouchHold ? Math.round(HOLD_START_INTERVAL_MS * 0.85) : HOLD_START_INTERVAL_MS;
  const interval = Math.round(base * Math.pow(HOLD_DECAY_FACTOR, repeatIndex - 1));
  return Math.max(HOLD_MIN_INTERVAL_MS, interval);
}
