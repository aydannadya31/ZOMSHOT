import React, { useState } from 'react';
import { Check, Heart, Lock, Map, ShoppingBag, Sparkles, X } from 'lucide-react';
import { getPaidGameMaps, isMapUnlocked, type GameMapId } from '../game/maps';
import {
  MARKET_PRODUCTS,
  formatTl,
  type MarketProductId,
  type MarketProfileState,
} from '../game/market';
import { MAX_LIVES } from '../game/rules';
import type { GameLanguage } from '../game/settings';

interface MarketModalProps {
  profile: MarketProfileState;
  language: GameLanguage;
  initialTab?: 'products' | 'maps';
  onBuyProduct: (productId: MarketProductId) => { ok: boolean; reason?: 'insufficient_tl' | 'max_stock' };
  onBuyMap: (mapId: GameMapId) => { ok: boolean; reason?: 'already_unlocked' | 'insufficient_tl' };
  onSelectMapAndClose: (mapId: GameMapId) => void;
  onClose: () => void;
}

export function MarketModal({
  profile,
  language,
  initialTab = 'products',
  onBuyProduct,
  onBuyMap,
  onSelectMapAndClose,
  onClose,
}: MarketModalProps) {
  const isTr = language === 'tr';
  const [tab, setTab] = useState<'products' | 'maps'>(initialTab);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const paidMaps = getPaidGameMaps();

  const handleBuyProductClick = (productId: MarketProductId, name: string) => {
    const res = onBuyProduct(productId);
    if (res.ok) {
      setFeedback({
        kind: 'success',
        text: isTr
          ? `${name} satın alındı! Yeni ve devam eden oyunlara eklendi.`
          : `${name} purchased! Added to your active life stock.`,
      });
    } else if (res.reason === 'max_stock') {
      setFeedback({
        kind: 'error',
        text: isTr
          ? 'Maksimum ekstra can hakkı stoğuna ulaştın (10/10).'
          : 'You already hold the maximum extra life stock (10/10).',
      });
    } else {
      setFeedback({
        kind: 'error',
        text: isTr
          ? 'Yetersiz Türk Lirası! Oyun içi devamlı görevleri yaparak TL biriktir.'
          : 'Not enough TL! Complete continuous in-game missions to earn more TL.',
      });
    }
  };

  const handleBuyMapClick = (mapId: GameMapId, name: string) => {
    const res = onBuyMap(mapId);
    if (res.ok) {
      setFeedback({
        kind: 'success',
        text: isTr
          ? `${name} haritası açıldı! Artık Haritalar bölümünden seçip oynayabilirsin.`
          : `${name} unlocked! You can now select and play this arena.`,
      });
    } else if (res.reason === 'insufficient_tl') {
      setFeedback({
        kind: 'error',
        text: isTr
          ? 'Bu haritayı açmak için yeterli TL yok. Devamlı görevlerle TL kazan!'
          : 'Insufficient TL for this arena. Complete continuous missions to earn TL!',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#090c0e]/92 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-modal-title"
      data-testid="market-modal"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-[#14171a] border-2 border-[#594b36] rounded-lg shadow-[0_24px_64px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#101316] border-b border-[#2e2a23]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#6ce8b7]">
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>{isTr ? 'TÜRK LİRASI MAĞAZASI' : 'TURKISH LIRA MARKET'}</span>
            </div>
            <h2
              id="market-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f6eedb] leading-tight mt-0.5"
            >
              {isTr ? 'OYUN MARKETİ' : 'GAME MARKET'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9f9585]">
                {isTr ? 'Cüzdan Bakiyesi' : 'Wallet Balance'}
              </div>
              <div
                data-testid="market-tl-balance"
                className="font-mono-num text-xl sm:text-2xl font-bold text-[#62f0b8] leading-none"
              >
                {formatTl(profile.tlBalance)}
              </div>
            </div>

            <button
              type="button"
              data-testid="close-market-btn"
              onClick={onClose}
              aria-label={isTr ? 'Marketi Kapat' : 'Close Market'}
              className="w-10 h-10 rounded-md bg-[#1e2328] hover:bg-[#2a3138] border border-[#4a4236] text-[#e5dccb] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Segmented Tabs + Live Feedback */}
        <div className="px-4 sm:px-6 pt-3 pb-2 bg-[#121518] border-b border-[#292620] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'products'}
              data-testid="market-tab-products"
              onClick={() => {
                setTab('products');
                setFeedback(null);
              }}
              className={`min-h-[40px] px-4 py-1.5 rounded-md font-display text-base font-bold tracking-wider uppercase border inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'products'
                  ? 'bg-[#2a2217] border-[#f0a44b] text-[#fff2d6]'
                  : 'bg-[#191d21] border-[#38332b] text-[#b5aa98] hover:border-[#695c48]'
              }`}
            >
              <Heart className="w-4 h-4 text-[#f05664]" />
              <span>{isTr ? 'Ürünler & Takviyeler' : 'Items & Boosts'}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'maps'}
              data-testid="market-tab-maps"
              onClick={() => {
                setTab('maps');
                setFeedback(null);
              }}
              className={`min-h-[40px] px-4 py-1.5 rounded-md font-display text-base font-bold tracking-wider uppercase border inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'maps'
                  ? 'bg-[#182923] border-[#5ee0b2] text-[#e8fff7]'
                  : 'bg-[#191d21] border-[#38332b] text-[#b5aa98] hover:border-[#695c48]'
              }`}
            >
              <Map className="w-4 h-4 text-[#62e6b0]" />
              <span>
                {isTr ? 'Harita Lisansları' : 'Arena Maps'} ({profile.unlockedMapIds.length - 1}/5)
              </span>
            </button>
          </div>

          <div className="text-xs text-[#b5aa98] font-medium">
            {isTr ? (
              <>
                Can Stoğu:{' '}
                <strong className="font-mono-num text-[#f26b78]">
                  {MAX_LIVES} + {profile.ownedExtraLives} = {MAX_LIVES + profile.ownedExtraLives} Can
                </strong>
              </>
            ) : (
              <>
                Lives:{' '}
                <strong className="font-mono-num text-[#f26b78]">
                  {MAX_LIVES} + {profile.ownedExtraLives} = {MAX_LIVES + profile.ownedExtraLives}
                </strong>
              </>
            )}
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            data-testid="market-feedback"
            className={`mx-4 sm:mx-6 mt-3 px-3.5 py-2 rounded-md border text-xs sm:text-sm font-semibold ${
              feedback.kind === 'success'
                ? 'bg-[#112920] border-[#42c994] text-[#c7ffe8]'
                : 'bg-[#2c1515] border-[#c44d43] text-[#ffd4ce]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'products' ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {MARKET_PRODUCTS.map((item) => {
                  const stock = profile.ownedExtraLives;
                  const atMax = stock >= item.maxStock;
                  const canAfford = profile.tlBalance >= item.priceTl && !atMax;
                  const name = isTr ? item.nameTr : item.nameEn;

                  return (
                    <div
                      key={item.id}
                      data-testid={`market-product-${item.id}`}
                      className="rounded-lg bg-[#191d21] border border-[#4a4134] p-4 flex flex-col justify-between gap-4 shadow-md"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-14 h-14 rounded-md bg-[#291519] border border-[#963641] flex items-center justify-center shrink-0">
                          <Heart className="w-7 h-7 text-[#f25263] fill-current" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-display text-xl font-bold text-[#f6eedb] tracking-wide leading-tight">
                              {name}
                            </h3>
                            <span className="font-mono-num text-base font-bold text-[#62f0b8] shrink-0">
                              {formatTl(item.priceTl)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#cfc6b6] leading-relaxed">
                            {isTr ? item.shortDescTr : item.shortDescEn}
                          </p>
                          <p className="mt-1 text-[11px] text-[#9b9180] leading-relaxed">
                            {isTr ? item.detailTr : item.detailEn}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#2b2924]">
                        <div className="text-xs text-[#bfb5a3]">
                          {isTr ? 'Stok:' : 'Stock:'}{' '}
                          <span
                            data-testid="market-extra-lives-stock"
                            className="font-mono-num font-bold text-[#f5edd8]"
                          >
                            {stock}/{item.maxStock}
                          </span>
                        </div>

                        <button
                          type="button"
                          data-testid={`buy-product-${item.id}`}
                          disabled={!canAfford}
                          onClick={() => handleBuyProductClick(item.id, name)}
                          className={`min-h-[42px] px-4 py-2 rounded-md font-display text-base font-bold tracking-wider uppercase border whitespace-nowrap transition-all ${
                            canAfford
                              ? 'bg-[#1c7555] hover:bg-[#238f68] active:scale-[0.98] border-[#66e8b8] text-[#f0fff9] cursor-pointer'
                              : 'bg-[#202428] border-[#36332d] text-[#7f786d] cursor-not-allowed'
                          }`}
                        >
                          {atMax
                            ? isTr
                              ? 'Stok Dolu'
                              : 'Max Stock'
                            : isTr
                              ? `Satın Al · ${formatTl(item.priceTl)}`
                              : `Buy · ${formatTl(item.priceTl)}`}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Extensible catalog placeholder for upcoming TL items */}
                <div className="rounded-lg bg-[#15181b] border border-dashed border-[#36332c] p-4 flex flex-col justify-center gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#d4a359]">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{isTr ? 'Genişleyen Market Rafı' : 'Expanding Market Shelf'}</span>
                  </div>
                  <p className="text-xs text-[#9c9282] leading-relaxed">
                    {isTr
                      ? 'Devamlı görevlerden biriktirdiğin Türk Liraları güvenle hesabında kalır. Yeni taktiksel ürünler eklendikçe buradan satın alabilir veya 5 özel harita lisansını açabilirsin.'
                      : 'Turkish Lira earned from continuous missions stays safely on your profile for upcoming tactical items and all 5 special arena licenses.'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paidMaps.map((m) => {
                const unlocked = isMapUnlocked(m.id, profile.unlockedMapIds);
                const canAfford = profile.tlBalance >= m.priceTl;
                const name = isTr ? m.nameTr : m.nameEn;

                return (
                  <div
                    key={m.id}
                    data-testid={`market-map-card-${m.id}`}
                    className={`rounded-lg overflow-hidden border flex flex-col justify-between bg-[#181c20] ${
                      unlocked ? 'border-[#3d8f70]' : 'border-[#453d32]'
                    }`}
                  >
                    <div>
                      <div className="relative aspect-[4/3] w-full bg-[#101316] overflow-hidden">
                        {m.previewImage && (
                          <img
                            src={m.previewImage}
                            alt={name}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-cover ${unlocked ? '' : 'brightness-75 saturate-75'}`}
                            draggable={false}
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#121518] via-[#121518]/75 to-transparent" />
                        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold uppercase tracking-widest text-[#f2b35e]">
                              {isTr ? m.difficultyLabelTr : m.difficultyLabelEn}
                            </div>
                            <h3 className="font-display text-xl font-bold text-[#f7efe0] leading-tight truncate">
                              {name}
                            </h3>
                          </div>
                          <span className="font-mono-num text-sm font-bold text-[#62f0b8] shrink-0">
                            {unlocked ? (isTr ? 'AÇIK' : 'OWNED') : formatTl(m.priceTl)}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5">
                        <p className="text-xs text-[#c7beae] leading-snug">
                          {isTr ? m.subtitleTr : m.subtitleEn}
                        </p>
                        <div className="mt-2.5 text-[11px] font-mono-num text-[#e6d7bd] flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>
                            {isTr ? 'Zombi' : 'Swarm'} ×{m.zombieCountMult.toFixed(2)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {isTr ? 'Can' : 'HP'} ×{m.zombieHpMult.toFixed(2)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {isTr ? 'Hız' : 'Speed'} ×{m.zombieSpeedMult.toFixed(2)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#f5c851]">
                            {isTr ? 'Ödül' : 'Bonus'} +%{m.rewardBonusPct}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-3.5 pb-3.5 pt-2 border-t border-[#292620] flex items-center justify-between gap-2">
                      {unlocked ? (
                        <button
                          type="button"
                          data-testid={`market-select-map-${m.id}`}
                          onClick={() => onSelectMapAndClose(m.id)}
                          className="w-full min-h-[40px] px-4 py-1.5 rounded-md bg-[#1f6b51] hover:bg-[#278263] border border-[#62e6b0] text-[#ebfff7] font-display text-base font-bold tracking-wider uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-4 h-4 shrink-0" />
                          <span>
                            {profile.selectedMapId === m.id
                              ? isTr
                                ? 'Seçili Harita'
                                : 'Selected Arena'
                              : isTr
                                ? 'Haritayı Seç'
                                : 'Select Arena'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`buy-map-${m.id}`}
                          disabled={!canAfford}
                          onClick={() => handleBuyMapClick(m.id, name)}
                          className={`w-full min-h-[40px] px-4 py-1.5 rounded-md font-display text-base font-bold tracking-wider uppercase border inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
                            canAfford
                              ? 'bg-[#c95628] hover:bg-[#db6432] active:scale-[0.98] border-[#f09e54] text-[#fff6ea] cursor-pointer'
                              : 'bg-[#202428] border-[#36332d] text-[#847c70] cursor-not-allowed'
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {isTr
                              ? `Satın Al · ${formatTl(m.priceTl)}`
                              : `Unlock · ${formatTl(m.priceTl)}`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
