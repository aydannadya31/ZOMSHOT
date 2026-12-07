import React, { useState } from 'react';
import { Check, Compass, Lock, Map, Play, ShoppingBag, Skull, Sparkles, X } from 'lucide-react';
import {
  GAME_MAPS,
  getPaidGameMaps,
  isMapUnlocked,
  type GameMapId,
  type MapRealm,
} from '../game/maps';
import { useLazyMapPreviews } from '../game/mapMedia';
import { formatTl, type MarketProfileState } from '../game/market';
import type { GameLanguage } from '../game/settings';

interface MapsModalProps {
  profile: MarketProfileState;
  language: GameLanguage;
  onSelectMap: (mapId: GameMapId) => void;
  onPlaySelectedMap: (mapId: GameMapId) => void;
  onOpenMarketForMaps: () => void;
  onClose: () => void;
}

export function MapsModal({
  profile,
  language,
  onSelectMap,
  onPlaySelectedMap,
  onOpenMarketForMaps,
  onClose,
}: MapsModalProps) {
  const isTr = language === 'tr';
  const [realmFilter, setRealmFilter] = useState<'all' | MapRealm>('all');
  const paidMapsCount = getPaidGameMaps().length;
  const unlockedPaidCount = Math.max(0, profile.unlockedMapIds.length - 1);
  const urbanCount = GAME_MAPS.filter((m) => m.realm === 'urban').length;
  const wildernessCount = GAME_MAPS.filter((m) => m.realm === 'wilderness').length;
  const visibleMaps =
    realmFilter === 'all' ? GAME_MAPS : GAME_MAPS.filter((m) => m.realm === realmFilter);
  const lazyPreviews = useLazyMapPreviews(visibleMaps.map((m) => m.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#15191E]/92 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="maps-modal-title"
      data-testid="maps-modal"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#15191E] border border-[#F4EFE6]/16 rounded-lg shadow-[0_24px_64px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#20262D] border-b border-[#F4EFE6]/12">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FFC461]">
              <Map className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isTr
                  ? `OYUN ALANLARI · ${unlockedPaidCount}/${paidMapsCount} ÖZEL HARİTA AÇIK`
                  : `GAME ARENAS · ${unlockedPaidCount}/${paidMapsCount} SPECIAL MAPS UNLOCKED`}
              </span>
            </div>
            <h2
              id="maps-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#F4EFE6] leading-tight mt-0.5"
            >
              {isTr ? 'HARİTALAR & YENİ DÜNYALAR' : 'ARENA MAPS & WORLDS'}
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              data-testid="maps-open-market-btn"
              onClick={onOpenMarketForMaps}
              className="min-h-[44px] px-3.5 py-2 rounded-md bg-[#15191E] hover:bg-[#2A323B] border border-[#66D9C3]/45 text-[#F4EFE6] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-[#66D9C3] shrink-0" />
              <span>
                {isTr ? 'Market' : 'Market'} ·{' '}
                <strong className="font-mono-num text-[#66D9C3]">{formatTl(profile.tlBalance)}</strong>
              </span>
            </button>

            <button
              type="button"
              data-testid="close-maps-btn"
              onClick={onClose}
              aria-label={isTr ? 'Haritaları Kapat' : 'Close Maps'}
              className="w-11 h-11 rounded-md bg-[#15191E] hover:bg-[#2A323B] border border-[#F4EFE6]/16 text-[#F4EFE6] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Realm Filter Tabs & Info Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#15191E] border-b border-[#F4EFE6]/10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={isTr ? 'Harita Kategorisi' : 'Map Category'}>
            <button
              type="button"
              role="tab"
              aria-selected={realmFilter === 'all'}
              data-testid="maps-filter-all"
              onClick={() => setRealmFilter('all')}
              className={`min-h-[44px] px-3.5 py-1.5 rounded-md font-display text-xs sm:text-sm font-bold tracking-wider uppercase border cursor-pointer transition-colors ${
                realmFilter === 'all'
                  ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                  : 'bg-[#15191E] border-[#F4EFE6]/14 text-[#B6B0A4] hover:text-[#F4EFE6]'
              }`}
            >
              {isTr ? `Tümü (${GAME_MAPS.length})` : `All (${GAME_MAPS.length})`}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={realmFilter === 'wilderness'}
              data-testid="maps-filter-wilderness"
              onClick={() => setRealmFilter('wilderness')}
              className={`min-h-[44px] px-3.5 py-1.5 rounded-md font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                realmFilter === 'wilderness'
                  ? 'bg-[#20262D] border-[#66D9C3] text-[#66D9C3]'
                  : 'bg-[#15191E] border-[#F4EFE6]/14 text-[#B6B0A4] hover:text-[#F4EFE6]'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-[#66D9C3] shrink-0" />
              <span>
                {isTr ? `Vahşi & Yeni Dünyalar (${wildernessCount})` : `Wilderness Worlds (${wildernessCount})`}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={realmFilter === 'urban'}
              data-testid="maps-filter-urban"
              onClick={() => setRealmFilter('urban')}
              className={`min-h-[44px] px-3.5 py-1.5 rounded-md font-display text-xs sm:text-sm font-bold tracking-wider uppercase border cursor-pointer transition-colors ${
                realmFilter === 'urban'
                  ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                  : 'bg-[#15191E] border-[#F4EFE6]/14 text-[#B6B0A4] hover:text-[#F4EFE6]'
              }`}
            >
              {isTr ? `Şehir Haritaları (${urbanCount})` : `Urban Arenas (${urbanCount})`}
            </button>
          </div>

          <span className="text-xs text-[#B6B0A4]">
            {isTr
              ? 'Şehir dışındaki 5 yeni dünya kendine özgü doğa yapıları ve aktif oyun sistemleri içerir.'
              : '5 non-city worlds introduce distinct terrain structures and active gameplay systems.'}
          </span>
        </div>

        {/* Arena Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleMaps.map((m) => {
              const unlocked = isMapUnlocked(m.id, profile.unlockedMapIds);
              const isSelected = profile.selectedMapId === m.id;
              const name = isTr ? m.nameTr : m.nameEn;
              const previewSrc = lazyPreviews[m.id] ?? m.previewImage;
              const isWilderness = m.realm === 'wilderness';

              return (
                <article
                  key={m.id}
                  data-testid={`map-card-${m.id}`}
                  className={`rounded-lg overflow-hidden border flex flex-col justify-between transition-colors ${
                    isSelected
                      ? 'bg-[#20262D] border-[#66D9C3] shadow-[0_8px_24px_rgba(0,0,0,0.65)]'
                      : unlocked
                        ? 'bg-[#20262D] border-[#F4EFE6]/14 hover:border-[#F4EFE6]/30'
                        : 'bg-[#191E24] border-[#F4EFE6]/10'
                  }`}
                >
                  <div>
                    {/* 4:3 Preview Header */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#15191E]">
                      {previewSrc ? (
                        <img
                          src={previewSrc}
                          alt={name}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover ${
                            unlocked ? '' : 'grayscale-[35%] brightness-60'
                          }`}
                          draggable={false}
                        />
                      ) : (
                        <div
                          className="w-full h-full flex flex-col items-center justify-center p-4"
                          style={{
                            background:
                              `radial-gradient(circle at 30% 25%, ${m.palette.asphaltLight} 0%, ${m.palette.asphaltBase} 58%, #15191E 100%)`,
                          }}
                        >
                          <Skull className="w-10 h-10 text-[#FFC461] opacity-85" />
                          <span className="mt-2 font-display text-xs uppercase tracking-[0.2em] text-[#B6B0A4]">
                            {m.id === 'standard'
                              ? isTr
                                ? 'STANDART BÖLGE'
                                : 'STANDARD ZONE'
                              : isTr
                                ? 'ÖNİZLEME YÜKLENİYOR'
                                : 'LOADING PREVIEW'}
                          </span>
                        </div>
                      )}

                      <div className="absolute inset-x-0 bottom-0 h-22 bg-gradient-to-t from-[#15191E] via-[#15191E]/80 to-transparent" />

                      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider">
                        <span
                          className={`px-2 py-0.5 rounded border ${
                            isWilderness
                              ? 'bg-[#15191E]/90 text-[#66D9C3] border-[#66D9C3]/45'
                              : 'bg-[#15191E]/90 text-[#FFC461] border-[#FFC461]/40'
                          }`}
                        >
                          {isTr ? m.difficultyLabelTr : m.difficultyLabelEn}
                        </span>
                        {!unlocked && (
                          <span className="bg-[#15191E]/92 text-[#FF7465] px-2 py-0.5 rounded border border-[#FF7465]/45 inline-flex items-center gap-1 font-mono-num">
                            <Lock className="w-3 h-3" />
                            {formatTl(m.priceTl)}
                          </span>
                        )}
                        {unlocked && isSelected && (
                          <span className="bg-[#15191E]/92 text-[#66D9C3] px-2 py-0.5 rounded border border-[#66D9C3] inline-flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            {isTr ? 'SEÇİLİ' : 'ACTIVE'}
                          </span>
                        )}
                      </div>

                      <h3 className="absolute bottom-2 left-3 right-3 font-display text-xl font-bold text-[#F4EFE6] leading-tight truncate">
                        {name}
                      </h3>
                    </div>

                    {/* Telemetry, Description & Active Biome System */}
                    <div className="p-3.5">
                      <p className="text-xs text-[#B6B0A4] leading-snug min-h-[34px]">
                        {isTr ? m.subtitleTr : m.subtitleEn}
                      </p>

                      {isWilderness && (
                        <div
                          className="mt-2.5 pl-2.5 py-1.5 pr-2 bg-[#15191E]/90 border-l-2 rounded-r"
                          style={{ borderLeftColor: m.palette.ambientSparkColor }}
                        >
                          <div
                            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                            style={{ color: m.palette.ambientSparkColor }}
                          >
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span className="truncate">{isTr ? m.systemNameTr : m.systemNameEn}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#F4EFE6]/85 leading-snug">
                            {isTr ? m.systemDescTr : m.systemDescEn}
                          </p>
                        </div>
                      )}

                      <div className="mt-3 pt-2.5 border-t border-[#F4EFE6]/10 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-[#B6B0A4]">
                          <span>{isTr ? 'Doğma Sıklığı' : 'Spawn Rate'}</span>
                          <strong className="font-mono-num text-[#FF7465]">
                            {m.spawnRateMult <= 1 ? (isTr ? 'Normal' : 'Normal') : `×${m.spawnRateMult.toFixed(2)}`}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between text-[#B6B0A4]">
                          <span>{isTr ? 'Zombi Sayısı' : 'Zombie Count'}</span>
                          <strong className="font-mono-num text-[#F4EFE6]">
                            ×{m.zombieCountMult.toFixed(2)}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between text-[#B6B0A4]">
                          <span>{isTr ? 'Zombi Canı' : 'Zombie HP'}</span>
                          <strong className="font-mono-num text-[#F4EFE6]">
                            ×{m.zombieHpMult.toFixed(2)}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between text-[#B6B0A4]">
                          <span>{isTr ? 'Skor & Altın' : 'Score & Gold'}</span>
                          <strong className="font-mono-num text-[#FFC461]">
                            +%{m.rewardBonusPct}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-[#F4EFE6]/10 flex items-center gap-2">
                    {unlocked ? (
                      <>
                        {!isSelected && (
                          <button
                            type="button"
                            data-testid={`select-map-${m.id}`}
                            onClick={() => onSelectMap(m.id)}
                            className="flex-1 min-h-[44px] px-3 py-1.5 rounded-md bg-[#15191E] hover:bg-[#2A323B] border border-[#F4EFE6]/16 text-[#F4EFE6] font-display text-sm font-bold tracking-wider uppercase cursor-pointer whitespace-nowrap transition-colors"
                          >
                            {isTr ? 'Seç' : 'Select'}
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid={`play-map-${m.id}`}
                          onClick={() => onPlaySelectedMap(m.id)}
                          className="flex-1 min-h-[44px] px-3 py-1.5 rounded-md bg-[#FFC461] hover:bg-[#FFD07A] border border-[#FFE0A3] text-[#15191E] font-display text-sm font-bold tracking-wider uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                          <span>{isTr ? 'Oyna' : 'Play'}</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        data-testid={`locked-map-market-btn-${m.id}`}
                        onClick={onOpenMarketForMaps}
                        className="w-full min-h-[44px] px-3 py-1.5 rounded-md bg-[#15191E] hover:bg-[#2A323B] border border-[#66D9C3]/35 text-[#F4EFE6] font-display text-sm font-bold tracking-wider uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-[#66D9C3] shrink-0" />
                        <span>
                          {isTr
                            ? `Markette Satın Al · ${formatTl(m.priceTl)}`
                            : `Buy in Market · ${formatTl(m.priceTl)}`}
                        </span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
