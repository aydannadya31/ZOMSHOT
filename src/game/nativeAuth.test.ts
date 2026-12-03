import assert from 'node:assert/strict';
import test from 'node:test';
import {
  NATIVE_AUTH_BRIDGE_ORIGIN,
  buildNativeAuthBridgeUrl,
  buildNativeAuthDeepLink,
  createAuthStateNonce,
  detectAuthEnvironment,
  isNativeAuthBridgeMode,
  isValidAuthState,
  parseNativeAuthCallbackUrl,
} from './nativeAuth';

test('detectAuthEnvironment classifies Capacitor native, iframe, standalone mobile, and web accurately', () => {
  assert.equal(
    detectAuthEnvironment({
      isCapacitorNative: true,
      isInIframe: false,
      isStandalonePwa: false,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36',
    }),
    'capacitor-native'
  );

  assert.equal(
    detectAuthEnvironment({
      isCapacitorNative: false,
      isInIframe: true,
      isStandalonePwa: false,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36',
    }),
    'iframe'
  );

  assert.equal(
    detectAuthEnvironment({
      isCapacitorNative: false,
      isInIframe: false,
      isStandalonePwa: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36',
    }),
    'standalone-mobile'
  );

  assert.equal(
    detectAuthEnvironment({
      isCapacitorNative: false,
      isInIframe: false,
      isStandalonePwa: false,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/130.0.0.0',
    }),
    'web'
  );
});

test('createAuthStateNonce generates valid nonces and rejects unsafe state strings', () => {
  const nonceA = createAuthStateNonce();
  const nonceB = createAuthStateNonce();
  assert.equal(isValidAuthState(nonceA), true);
  assert.equal(isValidAuthState(nonceB), true);
  assert.notEqual(nonceA, nonceB);

  assert.equal(isValidAuthState('short'), false);
  assert.equal(isValidAuthState('bad state with spaces 1234567890'), false);
  assert.equal(isValidAuthState('javascript:alert(1)1234567890'), false);
  assert.equal(isValidAuthState(null), false);
});

test('buildNativeAuthBridgeUrl builds GitHub Pages bridge URL with state and sanitized language', () => {
  const state = 'abcdef1234567890abcdef12';
  const url = buildNativeAuthBridgeUrl(state, 'TR');
  assert.ok(url.startsWith(NATIVE_AUTH_BRIDGE_ORIGIN));
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get('nativeAuth'), '1');
  assert.equal(parsed.searchParams.get('state'), state);
  assert.equal(parsed.searchParams.get('lang'), 'tr');

  const urlBadLang = buildNativeAuthBridgeUrl(state, '../evil');
  assert.equal(new URL(urlBadLang).searchParams.get('lang'), null);
});

test('buildNativeAuthDeepLink and parseNativeAuthCallbackUrl round-trip tokens safely', () => {
  const state = '9876543210abcdef98765432';
  const { schemeUrl, intentUrl } = buildNativeAuthDeepLink({
    idToken: 'eyJhbGciOiJSUzI1NiJ9.payload.sig',
    accessToken: 'ya29.test_access_token',
    state,
  });

  assert.ok(schemeUrl.startsWith('zomshot://auth#'));
  assert.ok(intentUrl.startsWith('intent://auth?'));
  assert.ok(intentUrl.endsWith('#Intent;scheme=zomshot;package=com.zomshot.game;end'));

  // Hash-based zomshot:// callback
  const parsedHash = parseNativeAuthCallbackUrl(schemeUrl);
  assert.deepEqual(parsedHash, {
    idToken: 'eyJhbGciOiJSUzI1NiJ9.payload.sig',
    accessToken: 'ya29.test_access_token',
    state,
    error: null,
  });

  // Query-based zomshot:// callback (delivered via Android intent:// fallback)
  const simulatedIntentDelivery = `zomshot://auth?id_token=tok123&access_token=acc456&state=${state}`;
  const parsedQuery = parseNativeAuthCallbackUrl(simulatedIntentDelivery);
  assert.deepEqual(parsedQuery, {
    idToken: 'tok123',
    accessToken: 'acc456',
    state,
    error: null,
  });

  // Error callback
  const cancelDeepLink = buildNativeAuthDeepLink({ state, error: 'cancelled' }).schemeUrl;
  assert.deepEqual(parseNativeAuthCallbackUrl(cancelDeepLink), {
    idToken: null,
    accessToken: null,
    state,
    error: 'cancelled',
  });

  // Non-matching schemes are ignored
  assert.equal(parseNativeAuthCallbackUrl('https://example.com/auth#id_token=abc'), null);
  assert.equal(parseNativeAuthCallbackUrl('zomshot://other#state=123'), null);
});

test('isNativeAuthBridgeMode detects ?nativeAuth=1 cleanly', () => {
  assert.equal(isNativeAuthBridgeMode('?nativeAuth=1&state=abcdef1234567890'), true);
  assert.equal(isNativeAuthBridgeMode('?nativeAuth=0'), false);
  assert.equal(isNativeAuthBridgeMode(''), false);
});

test('Android auth configurator patches Chrome Custom Tab overlay, deep link, hardware acceleration, and TitleScreen keeps a single Google Sign-In button', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const mod = await import('../../scripts/configure-android-auth.mjs');

  const patchedGradle = mod.patchAndroidBuildGradle('dependencies {\n    implementation "foo:bar:1.0"\n}\n');
  assert.match(patchedGradle, /androidx\.browser:browser:1\.8\.0/);

  const sampleManifest = `<manifest><application><activity android:name=".MainActivity"></activity></application></manifest>`;
  const patchedManifest = mod.patchAndroidManifest(sampleManifest);
  assert.match(patchedManifest, /android:hardwareAccelerated="true"/);
  assert.match(patchedManifest, /android:launchMode="singleTask"/);
  assert.match(patchedManifest, /android:scheme="zomshot" android:host="auth"/);
  assert.match(patchedManifest, /android\.support\.customtabs\.action\.CustomTabsService/);

  assert.match(mod.MAIN_ACTIVITY_JAVA, /ZomshotAndroidAuth/);
  assert.match(mod.MAIN_ACTIVITY_JAVA, /CustomTabsIntent/);
  assert.doesNotMatch(
    mod.MAIN_ACTIVITY_JAVA,
    /LAYER_TYPE_HARDWARE/,
    'WebView must not override LAYER_TYPE_HARDWARE (causes double-FBO freezes on Android GPUs)'
  );
  assert.match(mod.MAIN_ACTIVITY_JAVA, /__zomshotHandleNativeAuthUrl/);

  // Ensure desynchronized: true is NOT passed to Canvas2D getContext calls (causes Android WebView freezes)
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/engine.ts'), 'utf8');
  const overlaySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/HordeDangerOverlay.tsx'),
    'utf8'
  );
  assert.doesNotMatch(engineSrc, /getContext\([^)]*desynchronized:\s*true/);
  assert.doesNotMatch(overlaySrc, /getContext\([^)]*desynchronized:\s*true/);

  // Ensure only a single Google Sign-In button exists on the TitleScreen
  const titleScreenSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TitleScreen.tsx'),
    'utf8'
  );
  const googleSignInCalls = titleScreenSrc.match(/onSignInGoogle/g) || [];
  // 1 prop declaration + 1 destructured prop + 1 single top-bar button click handler
  assert.equal(googleSignInCalls.length, 3, 'TitleScreen should only wire one Google Sign-In button');
});


