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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#090c0e]/92 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="maps-modal-title"
      data-testid="maps-modal"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-[#14171a] border-2 border-[#4d4537] rounded-lg shadow-[0_24px_64px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#101316] border-b border-[#2e2a23]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#e8b454]">
              <Map className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isTr
                  ? `OYUN ALANLARI · ${unlockedPaidCount}/${paidMapsCount} ÖZEL HARİTA AÇIK`
                  : `GAME ARENAS · ${unlockedPaidCount}/${paidMapsCount} SPECIAL MAPS UNLOCKED`}
              </span>
            </div>
            <h2
              id="maps-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f6eedb] leading-tight mt-0.5"
            >
              {isTr ? 'HARİTALAR & YENİ DÜNYALAR' : 'ARENA MAPS & WORLDS'}
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              data-testid="maps-open-market-btn"
              onClick={onOpenMarketForMaps}
              className="min-h-[40px] px-3.5 py-1.5 rounded-md bg-[#162922] hover:bg-[#1e382e] border border-[#49b88e] text-[#c7ffe8] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4 text-[#62f0b8] shrink-0" />
              <span>
                {isTr ? 'Market' : 'Market'} ·{' '}
                <strong className="font-mono-num">{formatTl(profile.tlBalance)}</strong>
              </span>
            </button>

            <button
              type="button"
              data-testid="close-maps-btn"
              onClick={onClose}
              aria-label={isTr ? 'Haritaları Kapat' : 'Close Maps'}
              className="w-10 h-10 rounded-md bg-[#1e2328] hover:bg-[#2a3138] border border-[#4a4236] text-[#e5dccb] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Realm Filter Tabs & Info Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#121518] border-b border-[#292620] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={isTr ? 'Harita Kategorisi' : 'Map Category'}>
            <button
              type="button"
              role="tab"
              aria-selected={realmFilter === 'all'}
              data-testid="maps-filter-all"
              onClick={() => setRealmFilter('all')}
              className={`min-h-[34px] px-3 py-1 rounded-md font-display text-xs sm:text-sm font-bold tracking-wider uppercase border cursor-pointer transition-colors ${
                realmFilter === 'all'
                  ? 'bg-[#2a2319] border-[#e8b454] text-[#fff3d6]'
                  : 'bg-[#171b1f] border-[#343029] text-[#b5aa98] hover:border-[#695c48]'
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
              className={`min-h-[34px] px-3 py-1 rounded-md font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                realmFilter === 'wilderness'
                  ? 'bg-[#122925] border-[#5ee0b2] text-[#e4fff5]'
                  : 'bg-[#171b1f] border-[#343029] text-[#b5aa98] hover:border-[#4c967a]'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-[#62f0b8] shrink-0" />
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
              className={`min-h-[34px] px-3 py-1 rounded-md font-display text-xs sm:text-sm font-bold tracking-wider uppercase border cursor-pointer transition-colors ${
                realmFilter === 'urban'
                  ? 'bg-[#26201a] border-[#d69752] text-[#fff1de]'
                  : 'bg-[#171b1f] border-[#343029] text-[#b5aa98] hover:border-[#695c48]'
              }`}
            >
              {isTr ? `Şehir Haritaları (${urbanCount})` : `Urban Arenas (${urbanCount})`}
            </button>
          </div>

          <span className="text-[11px] sm:text-xs text-[#bfb5a3]">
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
                  className={`rounded-lg overflow-hidden border-2 flex flex-col justify-between transition-colors ${
                    isSelected
                      ? 'bg-[#1b221e] border-[#5ee0b2] shadow-[0_8px_24px_rgba(0,0,0,0.65)]'
                      : unlocked
                        ? isWilderness
                          ? 'bg-[#171d22] border-[#3c5952] hover:border-[#67b89c]'
                          : 'bg-[#181c20] border-[#453e34] hover:border-[#786a55]'
                        : isWilderness
                          ? 'bg-[#14191d] border-[#2d3a3c]'
                          : 'bg-[#14171a] border-[#2f2c27]'
                  }`}
                >
                  <div>
                    {/* 4:3 Preview Header */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#101316]">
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

                      <div className="absolute inset-x-0 bottom-0 h-22 bg-gradient-to-t from-[#101316] via-[#101316]/80 to-transparent" />

                      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                        <span
                          className={`px-2 py-0.5 rounded border ${
                            isWilderness
                              ? 'bg-[#0c1c1b]/90 text-[#72f5cb] border-[#377d69]'
                              : 'bg-[#0e1114]/88 text-[#f2b35e] border-[#594b36]'
                          }`}
                        >
                          {isTr ? m.difficultyLabelTr : m.difficultyLabelEn}
                        </span>
                        {!unlocked && (
                          <span className="bg-[#1c1312]/92 text-[#ffbe9e] px-2 py-0.5 rounded border border-[#8f4434] inline-flex items-center gap-1 font-mono-num">
                            <Lock className="w-3 h-3" />
                            {formatTl(m.priceTl)}
                          </span>
                        )}
                        {unlocked && isSelected && (
                          <span className="bg-[#122e24]/92 text-[#70f2bc] px-2 py-0.5 rounded border border-[#44c98e] inline-flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            {isTr ? 'SEÇİLİ' : 'ACTIVE'}
                          </span>
                        )}
                      </div>

                      <h3 className="absolute bottom-2 left-3 right-3 font-display text-xl font-bold text-[#f7efe0] leading-tight truncate">
                        {name}
                      </h3>
                    </div>

                    {/* Telemetry, Description & Active Biome System */}
                    <div className="p-3.5">
                      <p className="text-xs text-[#c7beae] leading-snug min-h-[34px]">
                        {isTr ? m.subtitleTr : m.subtitleEn}
                      </p>

                      {isWilderness && (
                        <div
                          className="mt-2.5 pl-2.5 py-1.5 pr-2 bg-[#0f161a]/90 border-l-2 rounded-r"
                          style={{ borderLeftColor: m.palette.ambientSparkColor }}
                        >
                          <div
                            className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide"
                            style={{ color: m.palette.ambientSparkColor }}
                          >
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span className="truncate">{isTr ? m.systemNameTr : m.systemNameEn}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#d9d2c4] leading-snug">
                            {isTr ? m.systemDescTr : m.systemDescEn}
                          </p>
                        </div>
                      )}

                      <div className="mt-3 pt-2.5 border-t border-[#282621] grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between text-[#a89e8c]">
                          <span>{isTr ? 'Doğma Sıklığı' : 'Spawn Rate'}</span>
                          <strong className="font-mono-num text-[#ffae66]">
                            {m.spawnRateMult <= 1 ? (isTr ? 'Normal' : 'Normal') : `×${m.spawnRateMult.toFixed(2)}`}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between text-[#a89e8c]">
                          <span>{isTr ? 'Zombi Sayısı' : 'Zombie Count'}</span>
                          <strong className="font-mono-num text-[#f5edd8]">
                            ×{m.zombieCountMult.toFixed(2)}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between text-[#a89e8c]">
                          <span>{isTr ? 'Zombi Canı' : 'Zombie HP'}</span>
                          <strong className="font-mono-num text-[#f5edd8]">
                            ×{m.zombieHpMult.toFixed(2)}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between text-[#a89e8c]">
                          <span>{isTr ? 'Skor & Altın' : 'Score & Gold'}</span>
                          <strong className="font-mono-num text-[#f5c851]">
                            +%{m.rewardBonusPct}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-[#282621] flex items-center gap-2">
                    {unlocked ? (
                      <>
                        {!isSelected && (
                          <button
                            type="button"
                            data-testid={`select-map-${m.id}`}
                            onClick={() => onSelectMap(m.id)}
                            className="flex-1 min-h-[40px] px-3 py-1.5 rounded-md bg-[#23282e] hover:bg-[#2e353d] border border-[#52493b] text-[#f2e8d8] font-display text-sm font-bold tracking-wider uppercase cursor-pointer whitespace-nowrap"
                          >
                            {isTr ? 'Seç' : 'Select'}
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid={`play-map-${m.id}`}
                          onClick={() => onPlaySelectedMap(m.id)}
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-md bg-[#c95628] hover:bg-[#db6432] border border-[#f09e54] text-[#fff6ea] font-display text-sm font-bold tracking-wider uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-md bg-[#1c2329] hover:bg-[#263038] border border-[#574936] text-[#e8d9be] font-display text-sm font-bold tracking-wider uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-[#62f0b8] shrink-0" />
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
