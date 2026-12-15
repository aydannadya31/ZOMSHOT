import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
  type UserCredential,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getFirestore,
  setLogLevel,
  type Firestore,
} from 'firebase/firestore/lite';
import firebaseConfig from '../firebase-applet-config.json';
import {
  buildNativeAuthBridgeUrl,
  createAuthStateNonce,
  detectAuthEnvironment,
  isValidAuthState,
  parseNativeAuthCallbackUrl,
} from './game/nativeAuth';

interface CapacitorPluginListenerHandle {
  remove: () => Promise<void> | void;
}

interface CapacitorRuntime {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    App?: {
      addListener?: (
        eventName: 'appUrlOpen',
        listenerFunc: (event: { url: string }) => void
      ) => Promise<CapacitorPluginListenerHandle> | CapacitorPluginListenerHandle;
      getLaunchUrl?: () => Promise<{ url?: string } | null | undefined>;
    };
    Browser?: {
      open?: (options: { url: string }) => Promise<void>;
      close?: () => Promise<void>;
    };
  };
}

interface ZomshotAndroidAuthBridge {
  isAvailable?: () => boolean;
  openAuthOverlay?: (url: string) => void;
  openExternalUrl?: (url: string) => void;
  consumePendingCallbackUrl?: () => string;
}

declare global {
  interface Window {
    Capacitor?: CapacitorRuntime;
    ZomshotAndroidAuth?: ZomshotAndroidAuthBridge;
    __zomshotHandleNativeAuthUrl?: (url: string) => void;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

try {
  // Suppress noisy internal SDK console.error logs for transient fetch drops (e.g. RPC_ERROR HTTP error has no status);
  // real application errors still reject Promises and are handled by handleFirestoreError / isFirestoreOfflineError.
  setLogLevel('silent');
  appInstance = initializeApp(firebaseConfig);
  authInstance = getAuth(appInstance);
  void setPersistence(authInstance, browserLocalPersistence).catch(() => {
    // Fallback to Firebase default persistence if storage is restricted.
  });
  const databaseId = firebaseConfig.firestoreDatabaseId || undefined;
  dbInstance = databaseId ? getFirestore(appInstance, databaseId) : getFirestore(appInstance);
} catch (err) {
  console.error('Firebase initialization failed:', err);
}

export const app = appInstance;
export const auth = authInstance;
export const db = dbInstance;

let realtimeDbPromise: Promise<import('firebase/firestore').Firestore | null> | null = null;
export function getRealtimeDb(): Promise<import('firebase/firestore').Firestore | null> {
  if (!appInstance) return Promise.resolve(null);
  if (!realtimeDbPromise) {
    realtimeDbPromise = import('firebase/firestore')
      .then((mod) => {
        const databaseId = firebaseConfig.firestoreDatabaseId || undefined;
        return databaseId
          ? mod.getFirestore(appInstance!, databaseId)
          : mod.getFirestore(appInstance!);
      })
      .catch(() => null);
  }
  return realtimeDbPromise;
}

export function isFirestoreOfflineError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  const message = error instanceof Error ? error.message.toLowerCase() : String(error ?? '').toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    code === 'deadline-exceeded' ||
    code === 'cancelled' ||
    (code === 'unknown' &&
      (message.includes('http error') ||
        message.includes('rpc_error') ||
        message.includes('fetch') ||
        message.includes('network'))) ||
    message.includes('the client is offline') ||
    message.includes('client is offline') ||
    message.includes('could not reach cloud firestore') ||
    message.includes("backend didn't respond") ||
    message.includes('has not been used in project') ||
    message.includes('service_disabled') ||
    message.includes('http error has no status') ||
    message.includes('rpc_error') ||
    message.includes('network error') ||
    message.includes('networkerror') ||
    message.includes('failed to fetch') ||
    message.includes('load failed') ||
    message.includes('err_network') ||
    message.includes('err_internet_disconnected')
  );
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const NATIVE_AUTH_STATE_STORAGE_KEY = 'zomshot_native_auth_state_v1';
const NATIVE_AUTH_STATE_TTL_MS = 15 * 60 * 1000;

interface StoredNativeAuthState {
  state: string;
  createdAt: number;
}

function getCapacitorRuntime(): CapacitorRuntime | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.Capacitor;
}

function getAndroidAuthBridge(): ZomshotAndroidAuthBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.ZomshotAndroidAuth;
}

export function isCapacitorNativeEnvironment(): boolean {
  const androidBridge = getAndroidAuthBridge();
  try {
    if (androidBridge && typeof androidBridge.isAvailable === 'function' && androidBridge.isAvailable()) {
      return true;
    }
  } catch {
    // Ignore bridge probe failure
  }

  const cap = getCapacitorRuntime();
  if (!cap) return false;
  try {
    if (typeof cap.isNativePlatform === 'function') {
      return Boolean(cap.isNativePlatform());
    }
    if (typeof cap.getPlatform === 'function') {
      const platform = cap.getPlatform();
      return platform === 'android' || platform === 'ios';
    }
  } catch {
    return false;
  }
  return false;
}

function isWindowInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isStandalonePwaMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const mediaStandalone =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches;
    const iosStandalone = Boolean(
      (window.navigator as Navigator & { standalone?: boolean }).standalone
    );
    return mediaStandalone || iosStandalone;
  } catch {
    return false;
  }
}

function getCurrentAuthEnvironment() {
  return detectAuthEnvironment({
    isCapacitorNative: isCapacitorNativeEnvironment(),
    isInIframe: isWindowInIframe(),
    isStandalonePwa: isStandalonePwaMode(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
  });
}

function savePendingNativeAuthState(state: string): void {
  const payload: StoredNativeAuthState = { state, createdAt: Date.now() };
  try {
    localStorage.setItem(NATIVE_AUTH_STATE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

function readPendingNativeAuthState(): StoredNativeAuthState | null {
  try {
    const raw = localStorage.getItem(NATIVE_AUTH_STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredNativeAuthState>;
    if (
      !isValidAuthState(parsed.state) ||
      typeof parsed.createdAt !== 'number' ||
      Date.now() - parsed.createdAt > NATIVE_AUTH_STATE_TTL_MS
    ) {
      localStorage.removeItem(NATIVE_AUTH_STATE_STORAGE_KEY);
      return null;
    }
    return { state: parsed.state, createdAt: parsed.createdAt };
  } catch {
    return null;
  }
}

function clearPendingNativeAuthState(): void {
  try {
    localStorage.removeItem(NATIVE_AUTH_STATE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function isPopupFallbackError(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : '';
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/internal-error' ||
    msg.includes('popup-blocked') ||
    msg.includes('operation-not-supported-in-this-environment')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testFirebaseConnection(): Promise<void> {
  if (connectionTested || !db) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  connectionTested = true;
  try {
    // In firebase/firestore/lite, getDoc always hits the server directly over HTTPS REST
    await getDoc(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    // Permission errors on test/connection or transient offline blips are non-fatal.
  }
}

export function extractGoogleOAuthTokens(result: UserCredential): {
  idToken: string | null;
  accessToken: string | null;
} {
  const credential = GoogleAuthProvider.credentialFromResult(result);
  return {
    idToken: credential?.idToken ?? null,
    accessToken: credential?.accessToken ?? null,
  };
}

export async function signInWithGoogleForBridge(): Promise<UserCredential | null> {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err) {
    if (isPopupFallbackError(err)) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function completeGoogleRedirectSignIn(): Promise<UserCredential | null> {
  if (!auth) return null;
  return await getRedirectResult(auth);
}

export async function signInWithGoogle(
  lang?: string
): Promise<{ user: User | null; pendingExternal: boolean }> {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized.');
  }

  const env = getCurrentAuthEnvironment();

  if (env === 'capacitor-native') {
    const state = createAuthStateNonce();
    savePendingNativeAuthState(state);
    const bridgeUrl = buildNativeAuthBridgeUrl(state, lang);
    const androidBridge = getAndroidAuthBridge();
    const cap = getCapacitorRuntime();

    // Open in-app Chrome Custom Tab overlay right on top of Zomshot (never switches to a separate browser app).
    if (androidBridge && typeof androidBridge.openAuthOverlay === 'function') {
      androidBridge.openAuthOverlay(bridgeUrl);
      return { user: null, pendingExternal: true };
    }

    if (cap?.Plugins?.Browser?.open) {
      await cap.Plugins.Browser.open({ url: bridgeUrl });
      return { user: null, pendingExternal: true };
    }

    window.location.href = bridgeUrl;
    return { user: null, pendingExternal: true };
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return { user: cred.user, pendingExternal: false };
  } catch (err) {
    if (env !== 'iframe' && isPopupFallbackError(err)) {
      await signInWithRedirect(auth, googleProvider);
      return { user: null, pendingExternal: true };
    }
    throw err;
  }
}

export async function signInWithNativeCallbackUrl(rawUrl: string): Promise<User | null> {
  const parsed = parseNativeAuthCallbackUrl(rawUrl);
  if (!parsed) return null;

  const pending = readPendingNativeAuthState();
  if (!pending || !parsed.state || pending.state !== parsed.state) {
    throw new Error('auth/invalid-native-state');
  }
  clearPendingNativeAuthState();

  const cap = getCapacitorRuntime();
  if (cap?.Plugins?.Browser?.close) {
    void cap.Plugins.Browser.close().catch(() => {
      // Ignore if Browser plugin was not used
    });
  }

  if (parsed.error) {
    if (parsed.error === 'cancelled') {
      throw new Error('auth/popup-closed-by-user');
    }
    throw new Error(`auth/${parsed.error}`);
  }

  if (!auth) {
    throw new Error('Firebase Auth is not initialized.');
  }
  if (!parsed.idToken && !parsed.accessToken) {
    throw new Error('auth/missing-native-token');
  }

  try {
    const credential = GoogleAuthProvider.credential(
      parsed.idToken ?? null,
      parsed.accessToken ?? null
    );
    const result = await signInWithCredential(auth, credential);
    return result.user;
  } catch (err) {
    // If idToken encounters a nonce/validation mismatch while accessToken is available, retry with accessToken.
    if (parsed.idToken && parsed.accessToken) {
      const fallbackCredential = GoogleAuthProvider.credential(null, parsed.accessToken);
      const result = await signInWithCredential(auth, fallbackCredential);
      return result.user;
    }
    throw err;
  }
}

export function subscribeToNativeAuthDeepLinks(callbacks: {
  onStart?: () => void;
  onSuccess?: (user: User) => void;
  onError?: (err: unknown) => void;
}): () => void {
  if (!isCapacitorNativeEnvironment()) {
    return () => {};
  }

  let disposed = false;
  const processedUrls = new Set<string>();

  const handleIncomingUrl = async (url?: string | null) => {
    if (disposed || !url || processedUrls.has(url)) return;
    if (!parseNativeAuthCallbackUrl(url)) return;
    processedUrls.add(url);
    callbacks.onStart?.();
    try {
      const signedInUser = await signInWithNativeCallbackUrl(url);
      if (!disposed && signedInUser) {
        callbacks.onSuccess?.(signedInUser);
      }
    } catch (err) {
      if (!disposed) {
        callbacks.onError?.(err);
      }
    }
  };

  // Primary channel: direct callback injected by MainActivity.onNewIntent (zero plugin-sync dependency)
  window.__zomshotHandleNativeAuthUrl = (url: string) => {
    void handleIncomingUrl(url);
  };

  const checkPendingBridgeUrl = () => {
    const androidBridge = getAndroidAuthBridge();
    if (!androidBridge || typeof androidBridge.consumePendingCallbackUrl !== 'function') return;
    try {
      const pendingUrl = androidBridge.consumePendingCallbackUrl();
      if (pendingUrl) {
        void handleIncomingUrl(pendingUrl);
      }
    } catch {
      // Ignore bridge error
    }
  };

  // Check immediately on mount (cold start) and whenever the overlay closes and returns focus to the game
  checkPendingBridgeUrl();
  const handleVisibilityOrFocus = () => {
    if (document.visibilityState === 'visible') {
      checkPendingBridgeUrl();
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityOrFocus);
  window.addEventListener('focus', checkPendingBridgeUrl);

  // Secondary channel: Capacitor App plugin if installed & synced
  const appPlugin = getCapacitorRuntime()?.Plugins?.App;
  let listenerHandle: CapacitorPluginListenerHandle | null = null;
  if (appPlugin && typeof appPlugin.addListener === 'function') {
    const maybePromise = appPlugin.addListener('appUrlOpen', (event) => {
      void handleIncomingUrl(event?.url);
    });
    if (maybePromise && typeof (maybePromise as Promise<CapacitorPluginListenerHandle>).then === 'function') {
      void (maybePromise as Promise<CapacitorPluginListenerHandle>)
        .then((handle) => {
          if (disposed) {
            void handle.remove();
          } else {
            listenerHandle = handle;
          }
        })
        .catch(() => {});
    } else if (maybePromise) {
      listenerHandle = maybePromise as CapacitorPluginListenerHandle;
    }
  }

  if (appPlugin && typeof appPlugin.getLaunchUrl === 'function') {
    void appPlugin
      .getLaunchUrl()
      .then((launch) => {
        if (launch?.url) {
          void handleIncomingUrl(launch.url);
        }
      })
      .catch(() => {});
  }

  return () => {
    disposed = true;
    delete window.__zomshotHandleNativeAuthUrl;
    document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    window.removeEventListener('focus', checkPendingBridgeUrl);
    if (listenerHandle) {
      void listenerHandle.remove();
    }
  };
}

export async function signOutGoogle(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

