import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  completeGoogleRedirectSignIn,
  extractGoogleOAuthTokens,
  signInWithGoogleForBridge,
} from '../firebase';
import {
  buildNativeAuthDeepLink,
  isValidAuthState,
} from '../game/nativeAuth';

interface BridgeCopy {
  title: string;
  subtitle: string;
  continueGoogle: string;
  signingIn: string;
  successTitle: string;
  successSubtitle: string;
  returnApp: string;
  returnAppFallback: string;
  retry: string;
  cancelReturn: string;
  invalidRequest: string;
  missingToken: string;
  popupClosed: string;
  genericError: string;
}

const COPY_BY_LANG: Record<string, BridgeCopy> = {
  tr: {
    title: 'Zomshot Google Girişi',
    subtitle: 'Android uygulaman için güvenli Google hesabını seç. Girişten sonra oyuna otomatik döneceksin.',
    continueGoogle: 'Google Hesabı Seç ve Giriş Yap',
    signingIn: 'Google ile bağlanılıyor...',
    successTitle: 'Giriş Başarılı!',
    successSubtitle: 'Zomshot uygulamasına aktarılıyor. Otomatik açılmazsa aşağıdaki düğmeye dokun.',
    returnApp: 'Zomshot Uygulamasına Dön',
    returnAppFallback: 'Alternatif Olarak Uygulamayı Aç',
    retry: 'Tekrar Dene',
    cancelReturn: 'İptal Et ve Oyuna Dön',
    invalidRequest: 'Geçersiz giriş isteği. Lütfen Zomshot uygulamasından tekrar başlat.',
    missingToken: 'Google kimlik belirteci alınamadı. Lütfen tekrar dene.',
    popupClosed: 'Giriş penceresi kapatıldı. Devam etmek için tekrar dokun.',
    genericError: 'Google girişi tamamlanamadı. Lütfen tekrar dene.',
  },
  en: {
    title: 'Zomshot Google Sign-In',
    subtitle: 'Choose your Google account for the Android app. You will be returned to the game automatically.',
    continueGoogle: 'Choose Google Account & Sign In',
    signingIn: 'Connecting with Google...',
    successTitle: 'Sign-In Complete!',
    successSubtitle: 'Returning to Zomshot. If the app does not open automatically, tap the button below.',
    returnApp: 'Return to Zomshot App',
    returnAppFallback: 'Open App (Alternative)',
    retry: 'Try Again',
    cancelReturn: 'Cancel & Return to Game',
    invalidRequest: 'Invalid sign-in request. Please start again from the Zomshot app.',
    missingToken: 'Could not retrieve Google credentials. Please try again.',
    popupClosed: 'Sign-in window closed. Tap again to continue.',
    genericError: 'Google sign-in could not be completed. Please try again.',
  },
  de: {
    title: 'Zomshot Google-Anmeldung',
    subtitle: 'Wähle dein Google-Konto für die Android-App. Danach kehrst du automatisch ins Spiel zurück.',
    continueGoogle: 'Google-Konto wählen & anmelden',
    signingIn: 'Verbindung mit Google...',
    successTitle: 'Anmeldung erfolgreich!',
    successSubtitle: 'Rückkehr zu Zomshot. Falls die App nicht automatisch öffnet, tippe unten.',
    returnApp: 'Zurück zur Zomshot-App',
    returnAppFallback: 'App alternativ öffnen',
    retry: 'Erneut versuchen',
    cancelReturn: 'Abbrechen & zurück zum Spiel',
    invalidRequest: 'Ungültige Anfrage. Bitte starte die Anmeldung erneut in der Zomshot-App.',
    missingToken: 'Google-Anmeldedaten konnten nicht abgerufen werden.',
    popupClosed: 'Anmeldefenster geschlossen. Tippe erneut zum Fortfahren.',
    genericError: 'Google-Anmeldung fehlgeschlagen. Bitte erneut versuchen.',
  },
  fr: {
    title: 'Connexion Google Zomshot',
    subtitle: 'Choisis ton compte Google pour l’application Android. Tu reviendras automatiquement dans le jeu.',
    continueGoogle: 'Choisir un compte Google',
    signingIn: 'Connexion à Google...',
    successTitle: 'Connexion réussie !',
    successSubtitle: 'Retour vers Zomshot. Si l’application ne s’ouvre pas, appuie sur le bouton ci-dessous.',
    returnApp: 'Retourner dans Zomshot',
    returnAppFallback: 'Ouvrir l’application (alternatif)',
    retry: 'Réessayer',
    cancelReturn: 'Annuler et revenir au jeu',
    invalidRequest: 'Demande invalide. Relance la connexion depuis l’application Zomshot.',
    missingToken: 'Impossible de récupérer les identifiants Google.',
    popupClosed: 'Fenêtre fermée. Appuie à nouveau pour continuer.',
    genericError: 'Échec de la connexion Google. Veuillez réessayer.',
  },
  es: {
    title: 'Inicio con Google — Zomshot',
    subtitle: 'Elige tu cuenta de Google para la app de Android. Volverás al juego automáticamente.',
    continueGoogle: 'Elegir cuenta de Google',
    signingIn: 'Conectando con Google...',
    successTitle: '¡Inicio completado!',
    successSubtitle: 'Volviendo a Zomshot. Si no se abre automáticamente, pulsa el botón de abajo.',
    returnApp: 'Volver a la app Zomshot',
    returnAppFallback: 'Abrir app (alternativo)',
    retry: 'Intentar de nuevo',
    cancelReturn: 'Cancelar y volver al juego',
    invalidRequest: 'Solicitud no válida. Inicia el proceso de nuevo desde la app Zomshot.',
    missingToken: 'No se pudieron obtener las credenciales de Google.',
    popupClosed: 'Ventana cerrada. Pulsa de nuevo para continuar.',
    genericError: 'No se pudo completar el inicio con Google. Inténtalo de nuevo.',
  },
};

const BRIDGE_STATE_STORAGE_KEY = 'zomshot_bridge_state_v1';

export const NativeAuthBridge: React.FC = () => {
  const { stateNonce, lang } = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const paramState = params.get('state');
    const paramLang = (params.get('lang') || navigator.language.slice(0, 2) || 'tr').toLowerCase();
    let resolvedState = paramState;

    try {
      if (isValidAuthState(paramState)) {
        sessionStorage.setItem(BRIDGE_STATE_STORAGE_KEY, paramState);
      } else {
        const stored = sessionStorage.getItem(BRIDGE_STATE_STORAGE_KEY);
        if (isValidAuthState(stored)) {
          resolvedState = stored;
        }
      }
    } catch {
      // Ignore storage access errors in private tabs
    }

    return {
      stateNonce: isValidAuthState(resolvedState) ? resolvedState : null,
      lang: COPY_BY_LANG[paramLang] ? paramLang : 'tr',
    };
  }, []);

  const copy = COPY_BY_LANG[lang] ?? COPY_BY_LANG.tr;
  const [status, setStatus] = useState<'ready' | 'busy' | 'returning' | 'error'>(
    stateNonce ? 'ready' : 'error'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(
    stateNonce ? null : copy.invalidRequest
  );
  const [returnLinks, setReturnLinks] = useState<{
    schemeUrl: string;
    intentUrl: string;
  } | null>(null);
  const checkedRedirectRef = useRef(false);

  const finishWithTokens = (idToken: string | null, accessToken: string | null) => {
    if (!stateNonce) {
      setStatus('error');
      setErrorMsg(copy.invalidRequest);
      return;
    }
    if (!idToken && !accessToken) {
      setStatus('error');
      setErrorMsg(copy.missingToken);
      return;
    }

    const links = buildNativeAuthDeepLink({
      idToken,
      accessToken,
      state: stateNonce,
    });
    setReturnLinks(links);
    setStatus('returning');
    setErrorMsg(null);

    try {
      sessionStorage.removeItem(BRIDGE_STATE_STORAGE_KEY);
    } catch {
      // Ignore
    }

    // Immediately bounce back into Zomshot MainActivity so the in-app overlay closes automatically.
    // A prominent clickable button also remains visible if Android asks for a confirmation tap.
    window.location.replace(links.schemeUrl);
  };

  useEffect(() => {
    if (!stateNonce || checkedRedirectRef.current) return;
    checkedRedirectRef.current = true;

    let cancelled = false;
    void (async () => {
      try {
        const redirectResult = await completeGoogleRedirectSignIn();
        if (cancelled || !redirectResult) return;
        const tokens = extractGoogleOAuthTokens(redirectResult);
        finishWithTokens(tokens.idToken, tokens.accessToken);
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : '';
        setStatus('error');
        setErrorMsg(
          msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')
            ? copy.popupClosed
            : copy.genericError
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [stateNonce, copy.genericError, copy.popupClosed]);

  const handleStartGoogleLogin = async () => {
    if (!stateNonce) {
      setStatus('error');
      setErrorMsg(copy.invalidRequest);
      return;
    }
    setStatus('busy');
    setErrorMsg(null);
    try {
      const result = await signInWithGoogleForBridge();
      if (!result) {
        // Redirect flow started in same tab; browser is navigating to Google.
        return;
      }
      const tokens = extractGoogleOAuthTokens(result);
      finishWithTokens(tokens.idToken, tokens.accessToken);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setStatus('error');
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setErrorMsg(copy.popupClosed);
      } else {
        setErrorMsg(copy.genericError);
      }
    }
  };

  const cancelUrl = stateNonce
    ? buildNativeAuthDeepLink({ state: stateNonce, error: 'cancelled' }).schemeUrl
    : null;

  return (
    <div className="min-h-screen w-full bg-[#111315] text-[#ede6d8] flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-2xl bg-[#161a1e] border border-[#2d3239] p-6 shadow-2xl text-center">
        <img
          src="./pwa-192x192.png"
          alt="Zomshot"
          className="w-20 h-20 rounded-2xl mx-auto mb-4 border-2 border-[#c95628]/70 shadow-lg"
        />
        <h1 className="text-2xl font-extrabold tracking-tight text-[#fff6ea] mb-2">
          {status === 'returning' ? copy.successTitle : copy.title}
        </h1>
        <p className="text-sm text-[#b9b2a6] leading-relaxed mb-6">
          {status === 'returning' ? copy.successSubtitle : copy.subtitle}
        </p>

        {errorMsg && (
          <div className="mb-5 rounded-xl bg-red-950/60 border border-red-500/40 px-4 py-3 text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        {status === 'returning' && returnLinks ? (
          <div className="flex flex-col gap-3">
            <a
              href={returnLinks.schemeUrl}
              className="block w-full rounded-xl bg-[#c95628] hover:bg-[#d86232] border border-[#f09e54] px-4 py-3.5 text-base font-bold text-[#fff6ea] transition"
            >
              {copy.returnApp}
            </a>
            <a
              href={returnLinks.intentUrl}
              className="block w-full rounded-xl bg-[#1f252b] hover:bg-[#283038] border border-[#3a424c] px-4 py-3 text-sm font-semibold text-[#ede6d8] transition"
            >
              {copy.returnAppFallback}
            </a>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleStartGoogleLogin}
              disabled={status === 'busy' || !stateNonce}
              className="w-full rounded-xl bg-[#c95628] hover:bg-[#d86232] disabled:opacity-60 border border-[#f09e54] px-4 py-3.5 text-base font-bold text-[#fff6ea] transition cursor-pointer"
            >
              {status === 'busy'
                ? copy.signingIn
                : status === 'error'
                  ? copy.retry
                  : copy.continueGoogle}
            </button>

            {cancelUrl && (
              <a
                href={cancelUrl}
                className="block w-full rounded-xl bg-[#1f252b] hover:bg-[#283038] border border-[#2d3239] px-4 py-3 text-sm font-medium text-[#b9b2a6] transition"
              >
                {copy.cancelReturn}
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
