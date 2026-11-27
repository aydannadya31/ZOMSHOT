import React from 'react';
import { Globe, Music, Smartphone, Volume2, X } from 'lucide-react';
import type { Translations } from '../game/i18n';
import {
  SUPPORTED_LANGUAGES,
  triggerHaptic,
  type GameLanguage,
  type GameSettings,
} from '../game/settings';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  settings: GameSettings;
  t: Translations;
  onUpdate: (next: GameSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, t, onUpdate, onClose }: SettingsModalProps) {
  const toggleField = (field: 'vibrationEnabled' | 'musicEnabled' | 'sfxEnabled') => {
    const nextValue = !settings[field];
    const nextSettings: GameSettings = {
      ...settings,
      [field]: nextValue,
    };
    if (field === 'vibrationEnabled' && nextValue) {
      triggerHaptic(24, true);
    }
    onUpdate(nextSettings);
  };

  const selectLanguage = (lang: GameLanguage) => {
    onUpdate({
      ...settings,
      language: lang,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#090b0d]/86 overflow-y-auto pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-heading"
      data-testid="settings-modal"
    >
      <div className="w-full max-w-lg bg-[#16191c] border-2 border-[#4d4437] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.88)] overflow-hidden my-auto">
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
            className="min-h-[44px] px-6 py-2 rounded-md bg-[#c95628] hover:bg-[#db6432] active:scale-[0.98] text-[#fff6ea] font-display text-lg font-bold tracking-wider uppercase border border-[#f09e54] cursor-pointer"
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
  return (
    <div className="flex items-center justify-between gap-3 bg-[#1b1f23] border border-[#312d27] rounded-lg px-3.5 py-2.5">
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-md bg-[#121518] border border-[#2c2823] flex items-center justify-center shrink-0 mt-0.5">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#f5edd8] leading-tight">{label}</div>
          <div className="text-xs text-[#9c9282] leading-snug mt-0.5">{description}</div>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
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
