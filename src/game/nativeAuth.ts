export const NATIVE_AUTH_SCHEME = 'zomshot';
export const NATIVE_AUTH_HOST = 'auth';
export const NATIVE_AUTH_PACKAGE = 'com.zomshot.game';
export const NATIVE_AUTH_BRIDGE_ORIGIN = 'https://aydannadya31.github.io/ZOMSHOT/';

export type AuthEnvironment = 'capacitor-native' | 'iframe' | 'standalone-mobile' | 'web';

export interface AuthEnvironmentSignals {
  isCapacitorNative: boolean;
  isInIframe: boolean;
  isStandalonePwa: boolean;
  userAgent: string;
}

export interface NativeAuthDeepLinkPayload {
  idToken?: string | null;
  accessToken?: string | null;
  state: string;
  error?: string | null;
}

export interface ParsedNativeAuthCallback {
  idToken: string | null;
  accessToken: string | null;
  state: string | null;
  error: string | null;
}

const VALID_STATE_PATTERN = /^[a-zA-Z0-9_-]{16,128}$/;

export function isValidAuthState(state: string | null | undefined): state is string {
  return typeof state === 'string' && VALID_STATE_PATTERN.test(state);
}

export function createAuthStateNonce(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  const fallback = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random()
    .toString(36)
    .slice(2)}`;
  return fallback.replace(/[^a-zA-Z0-9_-]/g, '').padEnd(24, '0').slice(0, 48);
}

export function isMobileUserAgent(userAgent: string): boolean {
  return /Android|iPhone|iPad|iPod|Mobile|wv\b/i.test(userAgent);
}

export function detectAuthEnvironment(signals: AuthEnvironmentSignals): AuthEnvironment {
  if (signals.isCapacitorNative) {
    return 'capacitor-native';
  }
  if (signals.isInIframe) {
    return 'iframe';
  }
  if (signals.isStandalonePwa && isMobileUserAgent(signals.userAgent)) {
    return 'standalone-mobile';
  }
  return 'web';
}

export function isNativeAuthBridgeMode(search: string): boolean {
  try {
    const params = new URLSearchParams(search);
    return params.get('nativeAuth') === '1';
  } catch {
    return false;
  }
}

export function buildNativeAuthBridgeUrl(state: string, lang?: string): string {
  if (!isValidAuthState(state)) {
    throw new Error('Invalid native auth state nonce.');
  }
  const url = new URL(NATIVE_AUTH_BRIDGE_ORIGIN);
  url.searchParams.set('nativeAuth', '1');
  url.searchParams.set('state', state);
  if (lang && /^[a-z]{2}$/i.test(lang)) {
    url.searchParams.set('lang', lang.toLowerCase());
  }
  return url.toString();
}

export function buildNativeAuthDeepLink(payload: NativeAuthDeepLinkPayload): {
  schemeUrl: string;
  intentUrl: string;
} {
  if (!isValidAuthState(payload.state)) {
    throw new Error('Invalid native auth state nonce.');
  }
  const fragmentParams = new URLSearchParams();
  if (payload.idToken) {
    fragmentParams.set('id_token', payload.idToken);
  }
  if (payload.accessToken) {
    fragmentParams.set('access_token', payload.accessToken);
  }
  if (payload.error) {
    fragmentParams.set('error', payload.error);
  }
  fragmentParams.set('state', payload.state);

  const fragment = fragmentParams.toString();
  const schemeUrl = `${NATIVE_AUTH_SCHEME}://${NATIVE_AUTH_HOST}#${fragment}`;
  const intentUrl = `intent://${NATIVE_AUTH_HOST}?${fragment}#Intent;scheme=${NATIVE_AUTH_SCHEME};package=${NATIVE_AUTH_PACKAGE};end`;

  return { schemeUrl, intentUrl };
}

export function parseNativeAuthCallbackUrl(rawUrl: string): ParsedNativeAuthCallback | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  const expectedPrefix = `${NATIVE_AUTH_SCHEME}://${NATIVE_AUTH_HOST}`;
  if (!trimmed.toLowerCase().startsWith(expectedPrefix)) {
    return null;
  }

  let hashString = '';
  let queryString = '';
  const hashIdx = trimmed.indexOf('#');
  const queryIdx = trimmed.indexOf('?');

  if (hashIdx >= 0) {
    hashString = trimmed.slice(hashIdx + 1);
  }
  if (queryIdx >= 0 && (hashIdx < 0 || queryIdx < hashIdx)) {
    queryString = trimmed.slice(queryIdx + 1, hashIdx >= 0 ? hashIdx : undefined);
  }

  const hashParams = new URLSearchParams(hashString);
  const queryParams = new URLSearchParams(queryString);
  const pick = (key: string): string | null => {
    const val = hashParams.get(key) ?? queryParams.get(key);
    return val && val.trim().length > 0 ? val.trim() : null;
  };

  return {
    idToken: pick('id_token'),
    accessToken: pick('access_token'),
    state: pick('state'),
    error: pick('error'),
  };
}
