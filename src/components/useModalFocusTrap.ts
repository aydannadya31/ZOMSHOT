import { useEffect, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.getAttribute('aria-hidden') === 'true') return false;
    return el.offsetParent !== null || el.getClientRects().length > 0;
  });
}

/**
 * Accessible dialog focus manager:
 * - Captures previously focused element on open
 * - Moves initial focus inside the dialog container
 * - Traps Tab / Shift+Tab cycling within the dialog
 * - Calls optional onEscape handler on Escape key
 * - Restores previous focus cleanly on unmount / close
 */
export function useModalFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  onEscape?: () => void
): void {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const container = containerRef.current;
    if (!container) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    // Move focus into the dialog on the next frame so buttons are mounted
    const focusTimer = window.setTimeout(() => {
      const target = containerRef.current;
      if (!target) return;
      if (target.contains(document.activeElement)) return;
      const focusables = getFocusableElements(target);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        target.focus();
      }
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = containerRef.current;
      if (!target) return;

      if (e.key === 'Escape' && onEscape) {
        e.preventDefault();
        e.stopPropagation();
        onEscape();
        return;
      }

      if (e.key !== 'Tab') return;
      const focusables = getFocusableElements(target);
      if (focusables.length === 0) {
        e.preventDefault();
        target.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!active || active === first || !target.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (!active || active === last || !target.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown, true);
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, [containerRef, isOpen, onEscape]);
}
