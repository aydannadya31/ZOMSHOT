export const GUEST_ACCOUNT_SCOPE = 'guest';

let activeAccountScope: string = GUEST_ACCOUNT_SCOPE;

export function normalizeAccountScope(scope?: string | null): string {
  const cleaned = (scope ?? '').trim();
  if (!cleaned || cleaned === GUEST_ACCOUNT_SCOPE) {
    return GUEST_ACCOUNT_SCOPE;
  }
  return cleaned.startsWith('uid:') ? cleaned : `uid:${cleaned}`;
}

export function getActiveAccountScope(): string {
  return activeAccountScope;
}

export function setActiveAccountScope(scope?: string | null): string {
  activeAccountScope = normalizeAccountScope(scope);
  return activeAccountScope;
}

export function getScopedStorageKey(baseKey: string, scope?: string | null): string {
  const resolved = scope !== undefined ? normalizeAccountScope(scope) : activeAccountScope;
  return `${baseKey}::${resolved}`;
}

/**
 * Reads an account-scoped localStorage value.
 * For the `'guest'` scope only, falls back once to the legacy un-scoped key and migrates it
 * into the `'guest'` namespace so existing local guest progress is preserved without ever
 * leaking into signed-in Google accounts.
 */
export function getScopedStorageItem(baseKey: string, scope?: string | null): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  const resolved = scope !== undefined ? normalizeAccountScope(scope) : activeAccountScope;
  const scopedKey = `${baseKey}::${resolved}`;
  try {
    const scopedValue = window.localStorage.getItem(scopedKey);
    if (scopedValue !== null) {
      return scopedValue;
    }
    if (resolved === GUEST_ACCOUNT_SCOPE) {
      const legacyValue = window.localStorage.getItem(baseKey);
      if (legacyValue !== null) {
        try {
          window.localStorage.setItem(scopedKey, legacyValue);
        } catch {
          // Ignore quota error during migration; still return legacy value
        }
        return legacyValue;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function setScopedStorageItem(
  baseKey: string,
  value: string,
  scope?: string | null
): { ok: boolean; error?: string } {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ok: false, error: 'storage_unavailable' };
  }
  const resolved = scope !== undefined ? normalizeAccountScope(scope) : activeAccountScope;
  const scopedKey = `${baseKey}::${resolved}`;
  try {
    window.localStorage.setItem(scopedKey, value);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'storage_write_failed',
    };
  }
}

export function removeScopedStorageItem(baseKey: string, scope?: string | null): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const resolved = scope !== undefined ? normalizeAccountScope(scope) : activeAccountScope;
  const scopedKey = `${baseKey}::${resolved}`;
  try {
    window.localStorage.removeItem(scopedKey);
    if (resolved === GUEST_ACCOUNT_SCOPE) {
      window.localStorage.removeItem(baseKey);
    }
  } catch {
    // Ignore storage removal errors
  }
}

const GUEST_IMPORT_MARKER_PREFIX = 'zomshot_guest_imported_v1::';

export function hasGuestBeenImportedByUid(uid: string): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(`${GUEST_IMPORT_MARKER_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

export function markGuestImportedForUid(uid: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(`${GUEST_IMPORT_MARKER_PREFIX}${uid}`, '1');
  } catch {
    // Ignore storage errors
  }
}
