import React from 'react';
import { Check, Download, Smartphone } from 'lucide-react';
import type { Translations } from '../game/i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  t: Translations;
  compact?: boolean;
}

export function PWAInstallButton({ t, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();

  if (isInstalled) {
    return (
      <span
        data-testid="pwa-installed-badge"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6be8c3] px-2.5 py-1.5 rounded-md bg-[#122620]/90 border border-[#2f7d64]"
      >
        <Check className="w-3.5 h-3.5 shrink-0" />
        <span>{t.appInstalled}</span>
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => {
          void promptInstall();
        }}
        className={`inline-flex items-center gap-2 rounded-md bg-[#1a2730]/92 hover:bg-[#233642] border border-[#4c94d8] text-[#dff1ff] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-3 py-1.5 text-xs min-h-[38px]' : 'px-4 py-2 text-xs sm:text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0 text-[#76c7ff]" />
        <span>{t.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <div className="inline-flex items-center gap-2 text-[11px] text-[#b5aa98] bg-[#16191c]/90 border border-[#3a342c] px-3 py-1.5 rounded-md">
        <Smartphone className="w-3.5 h-3.5 shrink-0 text-[#f2b35e]" />
        <span>{t.iosInstallTip}</span>
      </div>
    );
  }

  return null;
}
