import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import type { Translations } from '../game/i18n';

export function OfflineIndicator({ t }: { t: Translations }) {
  const [offline, setOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      data-testid="offline-indicator"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#20262D]/95 border border-[#FFC461]/60 text-[#F4EFE6] text-xs font-semibold shadow-lg pointer-events-none"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#FFC461]" />
      <span>{t.offlineBanner}</span>
    </div>
  );
}
