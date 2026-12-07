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
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#66D9C3] px-3 py-1.5 rounded-md bg-[#20262D]/90 border border-[#66D9C3]/40"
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
        className={`inline-flex items-center gap-2 rounded-md bg-[#20262D]/92 hover:bg-[#2A323B] border border-[#66D9C3]/45 text-[#F4EFE6] font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[44px] ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0 text-[#66D9C3]" />
        <span>{t.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <div className="inline-flex items-center gap-2 text-xs text-[#B6B0A4] bg-[#20262D]/90 border border-[#F4EFE6]/14 px-3 py-1.5 rounded-md">
        <Smartphone className="w-3.5 h-3.5 shrink-0 text-[#FFC461]" />
        <span>{t.iosInstallTip}</span>
      </div>
    );
  }

  return null;
}
