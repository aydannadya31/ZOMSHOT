import React, { useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Droplets,
  Flame,
  Globe,
  Image as ImageIcon,
  Music,
  RotateCcw,
  ShieldCheck,
  Skull,
  Smartphone,
  Trash2,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { buildDefaultLeaderboardNickname } from '../game/cloudSave';
import type { Translations } from '../game/i18n';
import {
  HORDE_FREQUENCIES,
  SUPPORTED_LANGUAGES,
  ZOMBIE_SPAWN_RATES,
  sanitizeLeaderboardNickname,
  triggerHaptic,
  type GameLanguage,
  type GameSettings,
  type HordeFrequency,
  type ZombieSpawnRate,
} from '../game/settings';
import { PWAInstallButton } from './PWAInstallButton';
import { useModalFocusTrap } from './useModalFocusTrap';

export const LATEST_ANDROID_APK_URL =
  'https://github.com/aydannadya31/ZOMSHOT/releases/latest/download/Zomshot-android.apk';

interface SettingsModalProps {
  settings: GameSettings;
  t: Translations;
  isGoogleUser?: boolean;
  userUid?: string | null;
  onUpdate: (next: GameSettings) => void;
  onRemoveFromLeaderboard?: () => Promise<boolean>;
  onOpenControlEditor?: () => void;
  onResetGame: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  t,
  isGoogleUser = false,
  userUid = null,
  onUpdate,
  onRemoveFromLeaderboard,
  onOpenControlEditor,
  onResetGame,
  onClose,
}: SettingsModalProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [removingBoard, setRemovingBoard] = useState(false);
  const [removedBoardFeedback, setRemovedBoardFeedback] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(settings.leaderboardNickname);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const nicknameInputId = useId();
  useModalFocusTrap(dialogRef, true, onClose);

  const toggleField = (
    field:
      | 'vibrationEnabled'
      | 'musicEnabled'
      | 'sfxEnabled'
      | 'bloodFilterEnabled'
      | 'lowEffectsMode'
      | 'leaderboardOptIn'
      | 'leaderboardShowGooglePhoto'
  ) => {
    const nextValue = !settings[field];
    const nextSettings: GameSettings = {
      ...settings,
      [field]: nextValue,
    };
    if (field === 'vibrationEnabled' && nextValue) {
      triggerHaptic(24, true);
    }
    if (field === 'leaderboardOptIn' && nextValue) {
      setRemovedBoardFeedback(false);
    }
    onUpdate(nextSettings);
  };

  const commitNickname = () => {
    const cleaned = sanitizeLeaderboardNickname(nicknameDraft);
    setNicknameDraft(cleaned);
    if (cleaned !== settings.leaderboardNickname) {
      onUpdate({
        ...settings,
        leaderboardNickname: cleaned,
      });
    }
  };

  const handleRemoveBoardEntry = async () => {
    if (!onRemoveFromLeaderboard || removingBoard) return;
    setRemovingBoard(true);
    try {
      await onRemoveFromLeaderboard();
      setRemovedBoardFeedback(true);
    } finally {
      setRemovingBoard(false);
    }
  };

  const selectLanguage = (lang: GameLanguage) => {
    onUpdate({
      ...settings,
      language: lang,
    });
  };

  const selectHordeFrequency = (freq: HordeFrequency) => {
    onUpdate({
      ...settings,
      hordeFrequency: freq,
    });
  };

  const selectZombieSpawnRate = (rate: ZombieSpawnRate) => {
    onUpdate({
      ...settings,
      zombieSpawnRate: rate,
    });
  };

  const handleConfirmReset = () => {
    setConfirmingReset(false);
    onResetGame();
  };

  const defaultNicknameHint = userUid
    ? buildDefaultLeaderboardNickname(userUid)
    : t.leaderboardNicknamePlaceholder;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#090b0d]/86 overflow-y-auto pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-heading"
      data-testid="settings-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg bg-[#16191c] border-2 border-[#4d4437] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.88)] overflow-hidden my-auto outline-none"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#1e2226] border-b border-[#34302a] flex items-center justify-between gap-3">
          <div>
            <h2
              id="settings-heading"
              className="font-display text-2xl font-bold tracking-wide uppercase text-[#f6eedb] leading-none"
            >
              {t.settingsTitle}
            </h2>
            <p className="mt-1 text-xs text-[#aba190]">{t.settingsSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeSettings}
            data-testid="settings-close-x"
            className="w-9 h-9 rounded-md bg-[#14171a] border border-[#3a342c] hover:border-[#786852] text-[#d6cbb8] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-3.5">
          {/* Audio & Haptics Toggles */}
          <ToggleRow
            icon={<Smartphone className="w-4 h-4 text-[#f2b35e]" />}
            label={t.vibrationLabel}
            description={t.vibrationDesc}
            enabled={settings.vibrationEnabled}
            onLabel={t.toggleOn}
            offLabel={t.toggleOff}
            testId="setting-vibration-toggle"
            onToggle={() => toggleField('vibrationEnabled')}
          />

          {onOpenControlEditor && (
            <div className="flex items-center justify-between gap-3 bg-[#1b1f23] border border-[#312d27] rounded-lg px-3.5 py-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-md bg-[#121518] border border-[#2c2823] flex items-center justify-center shrink-0 mt-0.5">
                  <Smartphone className="w-4 h-4 text-[#66D9C3]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#f5edd8] leading-tight">
                    {settings.language === 'en'
                      ? 'Mobile Control Layout & Haptics'
                      : 'Mobil Kontrol Düzeni & Titreşim'}
                  </div>
                  <div className="text-xs text-[#9c9282] leading-snug mt-0.5">
                    {settings.language === 'en'
                      ? 'Left/Right hand mode, button size, position & auto-aim assist'
                      : 'Sol/Sağ el düzeni, buton boyutu, konum ve oto-nişan desteği'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="setting-open-control-editor-btn"
                onClick={onOpenControlEditor}
                className="min-h-[44px] px-3.5 rounded-md border border-[#66D9C3]/60 bg-[#172b25] hover:bg-[#1f3b32] text-[#e9fff7] text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0 transition-colors"
              >
                {settings.language === 'en' ? 'Customize' : 'Düzenle'}
              </button>
            </div>
          )}

          <ToggleRow
            icon={<Music className="w-4 h-4 text-[#6ee0ac]" />}
            label={t.musicLabel}
            description={t.musicDesc}
            enabled={settings.musicEnabled}
            onLabel={t.toggleOn}
            offLabel={t.toggleOff}
            testId="setting-music-toggle"
            onToggle={() => toggleField('musicEnabled')}
          />

          <ToggleRow
            icon={<Volume2 className="w-4 h-4 text-[#7ec0fa]" />}
            label={t.sfxLabel}
            description={t.sfxDesc}
            enabled={settings.sfxEnabled}
            onLabel={t.toggleOn}
            offLabel={t.toggleOff}
            testId="setting-sfx-toggle"
            onToggle={() => toggleField('sfxEnabled')}
          />

          <ToggleRow
            icon={<Droplets className="w-4 h-4 text-[#FF7465]" />}
            label={t.bloodFilterLabel}
            description={t.bloodFilterDesc}
            enabled={settings.bloodFilterEnabled}
            onLabel={t.toggleOn}
            offLabel={t.toggleOff}
            testId="setting-blood-filter-toggle"
            onToggle={() => toggleField('bloodFilterEnabled')}
          />

          <ToggleRow
            icon={<Zap className="w-4 h-4 text-[#FFC461]" />}
            label={t.lowEffectsLabel}
            description={t.lowEffectsDesc}
            enabled={settings.lowEffectsMode}
            onLabel={t.toggleOn}
            offLabel={t.toggleOff}
            testId="setting-low-effects-toggle"
            onToggle={() => toggleField('lowEffectsMode')}
          />

          {/* Zombie Horde Frequency Selector (Low / Medium / High) */}
          <div
            className="bg-[#1b1f23] border border-[#312d27] rounded-lg px-3.5 py-3 flex flex-col gap-2.5"
            data-testid="setting-horde-frequency-section"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[#121518] border border-[#2c2823] flex items-center justify-center shrink-0 mt-0.5">
                <Flame className="w-4 h-4 text-[#ff7340]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#f5edd8] leading-tight">
                  {t.hordeFrequencyLabel}
                </div>
                <div className="text-xs text-[#9c9282] leading-snug mt-0.5">
                  {t.hordeFrequencyDesc}
                </div>
              </div>
            </div>

            <div
              className="grid grid-cols-3 gap-2"
              role="radiogroup"
              aria-label={t.hordeFrequencyLabel}
            >
              {HORDE_FREQUENCIES.map((freq) => {
                const active = settings.hordeFrequency === freq;
                const activeStyles =
                  freq === 'low'
                    ? 'bg-[#172b25] border-[#4cd6a3] text-[#e9fff7] shadow-[0_0_0_1px_rgba(76,214,163,0.3)]'
                    : freq === 'medium'
                      ? 'bg-[#2c2217] border-[#f09e54] text-[#fff4de] shadow-[0_0_0_1px_rgba(240,158,84,0.35)]'
                      : 'bg-[#31171a] border-[#f05252] text-[#fff0f0] shadow-[0_0_0_1px_rgba(240,82,82,0.35)]';
                const hintStyles =
                  freq === 'low'
                    ? active
                      ? 'text-[#7be3bc]'
                      : 'text-[#847c70]'
                    : freq === 'medium'
                      ? active
                        ? 'text-[#f2be7a]'
                        : 'text-[#847c70]'
                      : active
                        ? 'text-[#ff9494]'
                        : 'text-[#847c70]';

                return (
                  <button
                    key={freq}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`setting-horde-freq-${freq}`}
                    onClick={() => selectHordeFrequency(freq)}
                    className={`min-h-[46px] px-2 py-1.5 rounded-md border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                      active
                        ? activeStyles
                        : 'bg-[#14171a] border-[#322e28] text-[#b5aa98] hover:border-[#63594a] hover:text-[#f5edd8]'
                    }`}
                  >
                    <span className="text-xs font-bold uppercase tracking-wider leading-tight">
                      {t.hordeFrequencyOptions[freq]}
                    </span>
                    <span className={`font-mono-num text-[10px] leading-none ${hintStyles}`}>
                      {t.hordeFrequencyHints[freq]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zombie Spawn Rate Selector (Low / Normal / High / Extreme) */}
          <div
            className="bg-[#1b1f23] border border-[#312d27] rounded-lg px-3.5 py-3 flex flex-col gap-2.5"
            data-testid="setting-zombie-spawn-rate-section"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[#121518] border border-[#2c2823] flex items-center justify-center shrink-0 mt-0.5">
                <Skull className="w-4 h-4 text-[#a7f37a]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#f5edd8] leading-tight">
                  {t.zombieSpawnRateLabel}
                </div>
                <div className="text-xs text-[#9c9282] leading-snug mt-0.5">
                  {t.zombieSpawnRateDesc}
                </div>
              </div>
            </div>

            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
              role="radiogroup"
              aria-label={t.zombieSpawnRateLabel}
            >
              {ZOMBIE_SPAWN_RATES.map((rate) => {
                const active = settings.zombieSpawnRate === rate;
                const activeStyles =
                  rate === 'low'
                    ? 'bg-[#162925] border-[#4cd6a3] text-[#e9fff7] shadow-[0_0_0_1px_rgba(76,214,163,0.3)]'
                    : rate === 'normal'
                      ? 'bg-[#262319] border-[#e8b454] text-[#fff6df] shadow-[0_0_0_1px_rgba(232,180,84,0.35)]'
                      : rate === 'high'
                        ? 'bg-[#301e15] border-[#f08340] text-[#fff1e6] shadow-[0_0_0_1px_rgba(240,131,64,0.35)]'
                        : 'bg-[#36151b] border-[#ff4d5e] text-[#fff0f2] shadow-[0_0_0_1px_rgba(255,77,94,0.4)]';
                const hintStyles =
                  rate === 'low'
                    ? active
                      ? 'text-[#7be3bc]'
                      : 'text-[#847c70]'
                    : rate === 'normal'
                      ? active
                        ? 'text-[#f2cc7a]'
                        : 'text-[#847c70]'
                      : rate === 'high'
                        ? active
                          ? 'text-[#ffae73]'
                          : 'text-[#847c70]'
                        : active
                          ? 'text-[#ff8a96]'
                          : 'text-[#847c70]';

                return (
                  <button
                    key={rate}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`setting-zombie-spawn-${rate}`}
                    onClick={() => selectZombieSpawnRate(rate)}
                    className={`min-h-[46px] px-2 py-1.5 rounded-md border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                      active
                        ? activeStyles
                        : 'bg-[#14171a] border-[#322e28] text-[#b5aa98] hover:border-[#63594a] hover:text-[#f5edd8]'
                    }`}
                  >
                    <span className="text-xs font-bold uppercase tracking-wider leading-tight">
                      {t.zombieSpawnRateOptions[rate]}
                    </span>
                    <span className={`font-mono-num text-[10px] leading-none ${hintStyles}`}>
                      {t.zombieSpawnRateHints[rate]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5-Language Selector */}
          <div className="mt-1 pt-3.5 border-t border-[#2c2823]">
            <div className="flex items-center gap-2 mb-1">
              <Globe className="w-4 h-4 text-[#f09e54]" />
              <span className="text-sm font-bold text-[#f5edd8]">{t.languageLabel}</span>
            </div>
            <p className="text-xs text-[#9c9282] mb-2.5">{t.languageDesc}</p>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" role="radiogroup" aria-label={t.languageLabel}>
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = settings.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`lang-btn-${lang.code}`}
                    onClick={() => selectLanguage(lang.code)}
                    className={`min-h-[46px] px-2 py-2 rounded-md border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#2a2219] border-[#f09e54] text-[#fff4de] shadow-[0_0_0_1px_rgba(240,158,84,0.35)]'
                        : 'bg-[#1a1e21] border-[#322e28] text-[#b5aa98] hover:border-[#63594a] hover:text-[#f5edd8]'
                    }`}
                  >
                    <span className="font-mono-num text-[11px] font-bold tracking-widest text-[#e8b454]">
                      {lang.shortCode}
                    </span>
                    <span className="text-xs font-semibold leading-none">{lang.nativeName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Leaderboard Privacy & Opt-In Controls (Google Accounts) */}
          {isGoogleUser && (
            <div
              className="mt-1 pt-3.5 border-t border-[#2c2823] flex flex-col gap-2.5"
              data-testid="setting-leaderboard-privacy-section"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#62f0b8]" />
                <span className="text-sm font-bold text-[#f5edd8]">{t.leaderboardPrivacyTitle}</span>
              </div>

              <ToggleRow
                icon={<Trophy className="w-4 h-4 text-[#ffd15c]" />}
                label={t.leaderboardOptInLabel}
                description={t.leaderboardOptInDesc}
                enabled={settings.leaderboardOptIn}
                onLabel={t.toggleOn}
                offLabel={t.toggleOff}
                testId="setting-leaderboard-optin-toggle"
                onToggle={() => toggleField('leaderboardOptIn')}
              />

              <div className="bg-[#1b1f23] border border-[#312d27] rounded-lg px-3.5 py-2.5 flex flex-col gap-1.5">
                <label
                  htmlFor={nicknameInputId}
                  className="text-xs font-bold text-[#f5edd8]"
                >
                  {t.leaderboardNicknameLabel}
                </label>
                <input
                  id={nicknameInputId}
                  type="text"
                  maxLength={24}
                  value={nicknameDraft}
                  onChange={(e) => setNicknameDraft(e.target.value)}
                  onBlur={commitNickname}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder={defaultNicknameHint}
                  data-testid="setting-leaderboard-nickname-input"
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-md bg-[#121518] border border-[#3a342c] focus:border-[#62f0b8] focus:outline-none text-sm text-[#f5edd8] placeholder:text-[#7c7468]"
                />
              </div>

              <ToggleRow
                icon={<ImageIcon className="w-4 h-4 text-[#8ec5ff]" />}
                label={t.leaderboardPhotoLabel}
                description={t.leaderboardPhotoDesc}
                enabled={settings.leaderboardShowGooglePhoto}
                onLabel={t.toggleOn}
                offLabel={t.toggleOff}
                testId="setting-leaderboard-photo-toggle"
                onToggle={() => toggleField('leaderboardShowGooglePhoto')}
              />

              {onRemoveFromLeaderboard && (
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={removingBoard}
                    data-testid="setting-leaderboard-remove-btn"
                    onClick={() => void handleRemoveBoardEntry()}
                    className="min-h-[38px] px-3.5 py-2 rounded-md border border-[#6e3838] bg-[#241618] hover:bg-[#331c1f] text-[#ffd4d4] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.leaderboardRemoveBtn}</span>
                  </button>
                  {removedBoardFeedback && (
                    <div
                      role="status"
                      data-testid="setting-leaderboard-removed-msg"
                      className="text-xs text-[#70f2bc] bg-[#10241d] border border-[#328564] rounded px-3 py-1.5 text-center"
                    >
                      {t.leaderboardRemovedMsg}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Reset Game Section */}
          <div className="mt-1 pt-3.5 border-t border-[#2c2823]">
            <div className="bg-[#211517] border border-[#5c2b30] rounded-lg px-3.5 py-3">
              {!confirmingReset ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-[#2d1619] border border-[#6e3138] flex items-center justify-center shrink-0 mt-0.5">
                      <RotateCcw className="w-4 h-4 text-[#f06565]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#ffd8d8] leading-tight">
                        {t.resetGameLabel}
                      </div>
                      <div className="text-xs text-[#c79999] leading-snug mt-0.5">
                        {t.resetGameDesc}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="setting-reset-game-btn"
                    onClick={() => setConfirmingReset(true)}
                    className="min-h-[38px] px-3.5 rounded-md border border-[#e05252] bg-[#8c2329] hover:bg-[#a82b32] active:scale-[0.98] text-[#fff0f0] text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0 transition-colors"
                  >
                    {t.resetGameBtn}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5" data-testid="setting-reset-confirm-box">
                  <div className="flex items-start gap-2 text-xs text-[#ffd2d2]">
                    <AlertTriangle className="w-4 h-4 text-[#ff7373] shrink-0 mt-0.5" />
                    <span className="leading-snug font-medium">{t.resetGameConfirmPrompt}</span>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      data-testid="setting-reset-cancel-btn"
                      onClick={() => setConfirmingReset(false)}
                      className="min-h-[36px] px-3.5 rounded-md border border-[#4a433b] bg-[#22262a] hover:bg-[#2c3136] text-[#d6cbb8] text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      {t.resetGameCancelBtn}
                    </button>
                    <button
                      type="button"
                      data-testid="setting-reset-confirm-btn"
                      onClick={handleConfirmReset}
                      className="min-h-[36px] px-3.5 rounded-md border border-[#ff7070] bg-[#b8252d] hover:bg-[#d12d36] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      {t.resetGameConfirmBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Latest Android APK Download (Visible on both Web and Android) */}
          <div className="mt-1 pt-3.5 border-t border-[#2c2823]">
            <div
              className="bg-[#15241f] border border-[#2f6e58] rounded-lg px-3.5 py-3 flex items-center justify-between gap-3"
              data-testid="setting-android-apk-section"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-md bg-[#111e1a] border border-[#3a876c] flex items-center justify-center shrink-0 mt-0.5">
                  <Download className="w-4 h-4 text-[#6ef2c4]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#e6fff6] leading-tight">
                    {t.androidApkLabel}
                  </div>
                  <div className="text-xs text-[#9ac8b8] leading-snug mt-0.5">
                    {t.androidApkDesc}
                  </div>
                </div>
              </div>
              <a
                href={LATEST_ANDROID_APK_URL}
                target="_blank"
                rel="noopener noreferrer"
                download="Zomshot-android.apk"
                data-testid="setting-android-apk-download-link"
                onClick={(e) => {
                  if (typeof window !== 'undefined' && window.ZomshotAndroidAuth?.openExternalUrl) {
                    e.preventDefault();
                    window.ZomshotAndroidAuth.openExternalUrl(LATEST_ANDROID_APK_URL);
                  }
                }}
                className="min-h-[38px] px-3.5 rounded-md border border-[#5ee0b5] bg-[#1f6b52] hover:bg-[#278264] active:scale-[0.98] text-[#f0fff9] text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0 transition-colors inline-flex items-center gap-1.5 no-underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.androidApkBtn}</span>
              </a>
            </div>
          </div>

          {/* Optional PWA Install Action */}
          <div className="pt-1 flex justify-start">
            <PWAInstallButton t={t} compact />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#131618] border-t border-[#2e2a24] flex justify-end">
          <button
            type="button"
            data-testid="settings-save-close"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 rounded-md bg-[#FFC461] hover:bg-[#ffd080] active:scale-[0.98] text-[#15191E] font-display text-lg font-bold tracking-wider uppercase border border-[#ffe1a6] cursor-pointer"
          >
            {t.closeSettings}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ToggleRowProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  enabled: boolean;
  onLabel: string;
  offLabel: string;
  testId: string;
  onToggle: () => void;
}

function ToggleRow({
  icon,
  label,
  description,
  enabled,
  onLabel,
  offLabel,
  testId,
  onToggle,
}: ToggleRowProps) {
  const labelId = useId();
  const descId = useId();

  return (
    <div className="flex items-center justify-between gap-3 bg-[#1b1f23] border border-[#312d27] rounded-lg px-3.5 py-2.5">
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-md bg-[#121518] border border-[#2c2823] flex items-center justify-center shrink-0 mt-0.5">
          {icon}
        </div>
        <div className="min-w-0">
          <div id={labelId} className="text-sm font-bold text-[#f5edd8] leading-tight">
            {label}
          </div>
          <div id={descId} className="text-xs text-[#9c9282] leading-snug mt-0.5">
            {description}
          </div>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-labelledby={labelId}
        aria-describedby={descId}
        data-testid={testId}
        onClick={onToggle}
        className={`min-h-[38px] min-w-[82px] px-3 rounded-md border text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 ${
          enabled
            ? 'bg-[#1f6b52] hover:bg-[#278264] border-[#5ee0b5] text-[#f0fff9]'
            : 'bg-[#26292c] hover:bg-[#313539] border-[#44403a] text-[#9c9487]'
        }`}
      >
        {enabled ? onLabel : offLabel}
      </button>
    </div>
  );
}
