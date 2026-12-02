import fs from 'node:fs';
import path from 'node:path';

export const MAIN_ACTIVITY_JAVA = `package com.zomshot.game;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;
import com.getcapacitor.BridgeActivity;
import java.util.Arrays;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final String ZOMSHOT_SCHEME = "zomshot";
    private volatile String pendingAuthCallbackUrl = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        captureAuthIntent(getIntent(), false);

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
            webView.addJavascriptInterface(new ZomshotAuthBridge(), "ZomshotAndroidAuth");
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureAuthIntent(intent, true);
    }

    private void captureAuthIntent(Intent intent, boolean dispatchImmediately) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data == null) return;
        if (!ZOMSHOT_SCHEME.equalsIgnoreCase(data.getScheme())) return;

        final String callbackUrl = data.toString();
        pendingAuthCallbackUrl = callbackUrl;

        if (dispatchImmediately) {
            dispatchCallbackToWebView(callbackUrl);
        }
    }

    private void dispatchCallbackToWebView(final String callbackUrl) {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        final WebView webView = getBridge().getWebView();
        final String js =
            "if (window.__zomshotHandleNativeAuthUrl) { window.__zomshotHandleNativeAuthUrl("
                + JSONObject.quote(callbackUrl)
                + "); }";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void launchInAppAuthSheet(final String url) {
        runOnUiThread(() -> {
            try {
                Uri uri = Uri.parse(url);
                CustomTabColorSchemeParams darkParams = new CustomTabColorSchemeParams.Builder()
                    .setToolbarColor(Color.parseColor("#111315"))
                    .setNavigationBarColor(Color.parseColor("#111315"))
                    .build();

                int screenHeight = getResources().getDisplayMetrics().heightPixels;
                int sheetHeight = Math.max(600, (int) (screenHeight * 0.84f));

                CustomTabsIntent.Builder builder = new CustomTabsIntent.Builder()
                    .setDefaultColorSchemeParams(darkParams)
                    .setColorScheme(CustomTabsIntent.COLOR_SCHEME_DARK)
                    .setShowTitle(false)
                    .setUrlBarHidingEnabled(true)
                    .setShareState(CustomTabsIntent.SHARE_STATE_OFF)
                    .setInitialActivityHeightPx(sheetHeight, CustomTabsIntent.ACTIVITY_HEIGHT_ADJUSTABLE)
                    .setToolbarCornerRadiusDp(18);

                CustomTabsIntent customTabsIntent = builder.build();

                String chromePackage = CustomTabsClient.getPackageName(
                    MainActivity.this,
                    Arrays.asList("com.android.chrome", "com.chrome.beta", "com.chrome.dev", "com.sec.android.app.sbrowser"),
                    true
                );
                if (chromePackage != null && !chromePackage.isEmpty()) {
                    customTabsIntent.intent.setPackage(chromePackage);
                }

                customTabsIntent.launchUrl(MainActivity.this, uri);
            } catch (Exception fallbackError) {
                try {
                    Intent viewIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(viewIntent);
                } catch (Exception ignored) {
                    // No browser available
                }
            }
        });
    }

    private final class ZomshotAuthBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public void openAuthOverlay(String url) {
            if (url == null || !url.startsWith("https://")) return;
            launchInAppAuthSheet(url);
        }

        @JavascriptInterface
        public void openExternalUrl(String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> {
                try {
                    Intent viewIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(viewIntent);
                } catch (Exception ignored) {
                    // No external browser/downloader available
                }
            });
        }

        @JavascriptInterface
        public String consumePendingCallbackUrl() {
            String url = pendingAuthCallbackUrl;
            pendingAuthCallbackUrl = null;
            return url != null ? url : "";
        }
    }
}
`;

export function patchAndroidBuildGradle(gradleContent) {
  if (gradleContent.includes('androidx.browser:browser')) {
    return gradleContent;
  }
  const depLine = '    implementation "androidx.browser:browser:1.8.0"';
  if (gradleContent.includes('dependencies {')) {
    return gradleContent.replace('dependencies {', `dependencies {\n${depLine}`);
  }
  return `${gradleContent}\ndependencies {\n${depLine}\n}\n`;
}

export function patchAndroidManifest(xmlContent) {
  let xml = xmlContent;

  // Ensure hardware acceleration is explicitly enabled for smooth 60fps Canvas2D gameplay on Android
  if (!xml.includes('android:hardwareAccelerated=')) {
    xml = xml.replace(
      /<application\b/,
      '<application\n        android:hardwareAccelerated="true"'
    );
  }

  // Ensure MainActivity uses singleTask so zomshot://auth closes the Custom Tab overlay and calls onNewIntent
  if (!xml.includes('android:launchMode="singleTask"')) {
    if (/android:launchMode="[^"]+"/.test(xml)) {
      xml = xml.replace(/android:launchMode="[^"]+"/, 'android:launchMode="singleTask"');
    } else {
      xml = xml.replace(
        /(<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*)/,
        '$1\n            android:launchMode="singleTask"'
      );
    }
  }

  // Register zomshot://auth deep-link intent filter inside MainActivity
  if (!xml.includes('android:scheme="zomshot"')) {
    const intentFilter = [
      '            <intent-filter>',
      '                <action android:name="android.intent.action.VIEW" />',
      '                <category android:name="android.intent.category.DEFAULT" />',
      '                <category android:name="android.intent.category.BROWSABLE" />',
      '                <data android:scheme="zomshot" android:host="auth" />',
      '            </intent-filter>',
    ].join('\n');
    xml = xml.replace('</activity>', `${intentFilter}\n        </activity>`);
  }

  // Allow Android 11+ (API 30+) package visibility for Chrome Custom Tabs service
  if (!xml.includes('android.support.customtabs.action.CustomTabsService')) {
    const queriesBlock = [
      '    <queries>',
      '        <intent>',
      '            <action android:name="android.support.customtabs.action.CustomTabsService" />',
      '        </intent>',
      '    </queries>',
    ].join('\n');
    xml = xml.replace('</manifest>', `${queriesBlock}\n</manifest>`);
  }

  return xml;
}

export function configureAndroidAuth(androidRoot = path.resolve('android')) {
  const buildGradlePath = path.join(androidRoot, 'app', 'build.gradle');
  const manifestPath = path.join(androidRoot, 'app', 'src', 'main', 'AndroidManifest.xml');
  const mainActivityPath = path.join(
    androidRoot,
    'app',
    'src',
    'main',
    'java',
    'com',
    'zomshot',
    'game',
    'MainActivity.java'
  );

  if (fs.existsSync(buildGradlePath)) {
    const updatedGradle = patchAndroidBuildGradle(fs.readFileSync(buildGradlePath, 'utf8'));
    fs.writeFileSync(buildGradlePath, updatedGradle, 'utf8');
  }

  if (fs.existsSync(manifestPath)) {
    const updatedManifest = patchAndroidManifest(fs.readFileSync(manifestPath, 'utf8'));
    fs.writeFileSync(manifestPath, updatedManifest, 'utf8');
  }

  fs.mkdirSync(path.dirname(mainActivityPath), { recursive: true });
  fs.writeFileSync(mainActivityPath, MAIN_ACTIVITY_JAVA, 'utf8');
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === path.resolve(new URL(import.meta.url).pathname)) {
  configureAndroidAuth();
  console.log('Configured Android in-app Chrome Custom Tab OAuth bridge and deep-link handler.');
}
