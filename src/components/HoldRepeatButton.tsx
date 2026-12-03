import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  HOLD_SCROLL_CANCEL_PX,
  computeHoldRepeatDelayMs,
} from '../game/holdRepeat';

export interface HoldRepeatButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  /**
   * Invoked on click/tap and repeatedly (with acceleration) while held down.
   * Returning `false` stops the active hold-repeat loop immediately.
   */
  onTrigger: () => boolean | void;
}

/**
 * Purchase / upgrade button with accelerating press-and-hold repeat:
 * - Mouse: fires immediately on pointerdown, then accelerates while held down.
 * - Touch/Android: scroll-safe (dragging >14px cancels without buying); quick tap
 *   fires once on release; holding still starts accelerating rapid purchases.
 * - Keyboard / programmatic click: fires cleanly via standard onClick without double-triggering.
 */
export function HoldRepeatButton({
  onTrigger,
  disabled,
  className = '',
  children,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  onContextMenu,
  ...rest
}: HoldRepeatButtonProps) {
  const onTriggerRef = useRef(onTrigger);
  onTriggerRef.current = onTrigger;

  const disabledRef = useRef(Boolean(disabled));
  disabledRef.current = Boolean(disabled);

  const timerRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pointerTypeRef = useRef<string>('mouse');
  const startPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const firedDuringPointerRef = useRef(false);
  const cancelledByScrollRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const repeatCountRef = useRef(0);

  const [isRepeating, setIsRepeating] = useState(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopHold = useCallback(() => {
    clearTimer();
    activePointerIdRef.current = null;
    repeatCountRef.current = 0;
    setIsRepeating(false);
  }, [clearTimer]);

  useEffect(() => {
    if (disabled) {
      stopHold();
    }
  }, [disabled, stopHold]);

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  const scheduleNextTick = useCallback(
    (isTouch: boolean) => {
      clearTimer();
      const delay = computeHoldRepeatDelayMs(repeatCountRef.current, isTouch);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (disabledRef.current || activePointerIdRef.current === null) {
          stopHold();
          return;
        }
        firedDuringPointerRef.current = true;
        setIsRepeating(true);
        const result = onTriggerRef.current();
        if (result === false || disabledRef.current) {
          stopHold();
          return;
        }
        repeatCountRef.current += 1;
        scheduleNextTick(isTouch);
      }, delay);
    },
    [clearTimer, stopHold]
  );

  const releaseClickSuppressionSoon = useCallback(() => {
    window.setTimeout(() => {
      suppressNextClickRef.current = false;
    }, 0);
  }, []);

  useEffect(() => {
    const handleWindowRelease = (e: PointerEvent) => {
      if (activePointerIdRef.current === null || e.pointerId !== activePointerIdRef.current) {
        return;
      }
      const isTouch = pointerTypeRef.current === 'touch' || pointerTypeRef.current === 'pen';
      const shouldFireTap =
        isTouch &&
        !firedDuringPointerRef.current &&
        !cancelledByScrollRef.current &&
        !disabledRef.current;

      stopHold();
      releaseClickSuppressionSoon();
      if (shouldFireTap) {
        suppressNextClickRef.current = true;
        onTriggerRef.current();
      }
    };

    const handleWindowBlur = () => {
      stopHold();
      releaseClickSuppressionSoon();
    };

    window.addEventListener('pointerup', handleWindowRelease);
    window.addEventListener('pointercancel', handleWindowBlur);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('pointerup', handleWindowRelease);
      window.removeEventListener('pointercancel', handleWindowBlur);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [releaseClickSuppressionSoon, stopHold]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (disabledRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    stopHold();
    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    activePointerIdRef.current = e.pointerId;
    pointerTypeRef.current = e.pointerType;
    startPosRef.current = { x: e.clientX, y: e.clientY };
    firedDuringPointerRef.current = false;
    cancelledByScrollRef.current = false;
    suppressNextClickRef.current = true;
    repeatCountRef.current = 0;

    if (!isTouch) {
      // Mouse press fires immediately, then accelerates while held
      firedDuringPointerRef.current = true;
      const result = onTriggerRef.current();
      if (result === false || disabledRef.current) {
        stopHold();
        return;
      }
      scheduleNextTick(false);
    } else {
      // Touch press waits briefly so scrolling over buttons never triggers accidental buys
      scheduleNextTick(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (activePointerIdRef.current !== e.pointerId) return;
    const isTouch = pointerTypeRef.current === 'touch' || pointerTypeRef.current === 'pen';
    if (!isTouch) return;
    const dist = Math.hypot(
      e.clientX - startPosRef.current.x,
      e.clientY - startPosRef.current.y
    );
    if (dist > HOLD_SCROLL_CANCEL_PX) {
      cancelledByScrollRef.current = true;
      stopHold();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerUp?.(e);
    // Actual release handling is centralized on window pointerup so releasing outside also stops cleanly
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerCancel?.(e);
    if (activePointerIdRef.current === e.pointerId) {
      cancelledByScrollRef.current = true;
      stopHold();
      releaseClickSuppressionSoon();
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    if (activePointerIdRef.current === e.pointerId && e.pointerType === 'mouse') {
      stopHold();
      releaseClickSuppressionSoon();
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (disabledRef.current) return;
    // Supports keyboard activation (Enter/Space) and programmatic .click()
    onTriggerRef.current();
    void e;
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    onContextMenu?.(e);
  };

  return (
    <button
      {...rest}
      type={rest.type ?? 'button'}
      disabled={disabled}
      data-holding={isRepeating ? 'true' : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      className={`select-none ${isRepeating ? 'brightness-115 scale-[0.985]' : ''} ${className}`}
    >
      {children}
    </button>
  );
}
