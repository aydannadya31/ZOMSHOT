import React, { useState } from 'react';
import {
  ArrowRightLeft,
  ArrowUpCircle,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crosshair,
  Flame,
  Fuel,
  Gauge,
  Gem,
  Heart,
  Lock,
  Map,
  Shield,
  ShoppingBag,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  computeAccountLevelBonus,
  type AccountProgressionState,
} from '../game/accountLevel';
import {
  computeOutfitStats,
  computeWeaponCombatStats,
  getVehicleModelSpec,
  MAX_OUTFIT_UPGRADE_LEVEL,
  MAX_WEAPON_UPGRADE_LEVEL,
  OUTFITS_CATALOG,
  VEHICLES_CATALOG,
  WEAPONS_CATALOG,
  type OutfitId,
  type WeaponId,
} from '../game/arsenal';
import { getPaidGameMaps, isMapUnlocked, type GameMapId, type MapRealm } from '../game/maps';
import { useLazyMapPreviews } from '../game/mapMedia';
import {
  COIN_TO_TL_BASE_RATE,
  COIN_TO_TL_MIN_CONVERT,
  COIN_TO_TL_PACKAGES,
  formatTl,
  getMarketOutfitUpgradePriceTl,
  getMarketWeaponUpgradePriceTl,
  getVehicleUpgradePriceTl,
  LV_CRYSTAL_PRICE_TL,
  MARKET_PRODUCT_BY_ID,
  type CoinToTlPackageId,
  type MarketProductId,
  type MarketProfileState,
} from '../game/market';
import { MAX_LIVES } from '../game/rules';
import type { GameLanguage } from '../game/settings';
import {
  computeVehicleUpgradeBonus,
  getVehicleTotalUpgradeLevel,
  MAX_VEHICLE_UPGRADE_LEVEL,
  VEHICLE_MAX_SPEED,
  VEHICLE_UPGRADE_SPECS,
  type VehicleUpgradeKey,
} from '../game/vehiclesAndCorpses';
import {
  VEHICLE_TURRET_MODULES,
  type VehicleTurretLoadout,
  type VehicleTurretModuleId,
} from '../game/vehicleTurrets';
import { Arsenal3DPreview } from './Arsenal3DPreview';
import { HoldRepeatButton } from './HoldRepeatButton';
import { CoinIcon } from './Icons';

export type MarketModalTab = 'exchange' | 'products' | 'weapons' | 'outfits' | 'vehicles' | 'maps';

interface MarketModalProps {
  profile: MarketProfileState;
  activeRunCoins: number;
  accountProgression: AccountProgressionState;
  language: GameLanguage;
  initialTab?: MarketModalTab;
  onBuyTlPackage: (packageId: CoinToTlPackageId) => {
    ok: boolean;
    coinsSpent: number;
    tlGained: number;
    reason?: 'insufficient_coins';
  };
  onConvertAllCoinsToTl: () => {
    ok: boolean;
    coinsSpent: number;
    tlGained: number;
    reason?: 'insufficient_coins';
  };
  onBuyProduct: (productId: MarketProductId) => { ok: boolean; reason?: 'insufficient_tl' | 'max_stock' };
  onBuyLevelCrystal: () => { ok: boolean; newLevel?: number; reason?: 'insufficient_tl' | 'max_level' };
  onBuyWeaponUpgrade: (weaponId: WeaponId) => {
    ok: boolean;
    newLevel?: number;
    action?: 'unlock' | 'upgrade' | 'none';
    reason?: 'insufficient_tl' | 'max_level';
  };
  onBuyOutfitUpgrade: (outfitId: OutfitId) => {
    ok: boolean;
    newLevel?: number;
    reason?: 'insufficient_tl' | 'max_level';
  };
  onBuyVehicleUpgrade: (upgradeKey: VehicleUpgradeKey) => {
    ok: boolean;
    newLevel?: number;
    reason?: 'insufficient_tl' | 'max_level';
  };
  vehicleTurretLoadout?: VehicleTurretLoadout;
  onSelectOrUnlockTurretModule?: (moduleId: VehicleTurretModuleId) => { ok: boolean; tlCost: number };
  onBuyMap: (mapId: GameMapId) => { ok: boolean; reason?: 'already_unlocked' | 'insufficient_tl' };
  onSelectMapAndClose: (mapId: GameMapId) => void;
  onClose: () => void;
}

export function MarketModal({
  profile,
  activeRunCoins,
  accountProgression,
  language,
  initialTab = 'products',
  onBuyTlPackage,
  onConvertAllCoinsToTl,
  onBuyProduct,
  onBuyLevelCrystal,
  onBuyWeaponUpgrade,
  onBuyOutfitUpgrade,
  onBuyVehicleUpgrade,
  vehicleTurretLoadout,
  onSelectOrUnlockTurretModule,
  onBuyMap,
  onSelectMapAndClose,
  onClose,
}: MarketModalProps) {
  const isTr = language === 'tr';
  const [tab, setTab] = useState<MarketModalTab>(initialTab);
  const [mapRealmFilter, setMapRealmFilter] = useState<'all' | MapRealm>('all');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [vehicleImgFailed, setVehicleImgFailed] = useState<Record<string, boolean>>({});
  const [previewVehicleVariant, setPreviewVehicleVariant] = useState<number>(14);
  const activeVehicleSpec = getVehicleModelSpec(previewVehicleVariant);
  const paidMaps = getPaidGameMaps();
  const visiblePaidMaps =
    mapRealmFilter === 'all' ? paidMaps : paidMaps.filter((m) => m.realm === mapRealmFilter);
  const lazyMapPreviews = useLazyMapPreviews(
    tab === 'maps' ? visiblePaidMaps.map((m) => m.id) : []
  );
  const urbanPaidCount = paidMaps.filter((m) => m.realm === 'urban').length;
  const wildernessPaidCount = paidMaps.filter((m) => m.realm === 'wilderness').length;
  const safeRunCoins = Math.max(0, Math.floor(activeRunCoins));
  const totalCoins = safeRunCoins + profile.coinVault;
  const convertAllTl = Math.floor(totalCoins / COIN_TO_TL_BASE_RATE);
  const convertAllSpendCoins = convertAllTl * COIN_TO_TL_BASE_RATE;
  const canConvertAll = totalCoins >= COIN_TO_TL_MIN_CONVERT && convertAllTl > 0;
  const vehicleBonus = computeVehicleUpgradeBonus(profile.vehicleUpgrades);
  const totalVehicleUpgradeLv = getVehicleTotalUpgradeLevel(profile.vehicleUpgrades);

  const extraLifeSpec = MARKET_PRODUCT_BY_ID.extra_life;
  const crystalSpec = MARKET_PRODUCT_BY_ID.lv_crystal;
  const currentLevel = accountProgression.accountLevel;
  const canAffordCrystal = profile.tlBalance >= LV_CRYSTAL_PRICE_TL;
  const nextLevelBonus = computeAccountLevelBonus(currentLevel + 1);

  const handleBuyVehicleUpgradeClick = (upgradeKey: VehicleUpgradeKey, name: string): boolean => {
    const res = onBuyVehicleUpgrade(upgradeKey);
    if (res.ok) {
      setFeedback({
        kind: 'success',
        text: isTr
          ? `${name} Sv.${res.newLevel} seviyesine yükseltildi! Tüm oyun içi araçlara uygulandı.`
          : `${name} upgraded to Lv.${res.newLevel}! Applied to all in-game vehicles.`,
      });
      return true;
    }
    if (res.reason === 'max_level') {
      setFeedback({
        kind: 'error',
        text: isTr
          ? `${name} zaten maksimum seviyede (Sv.${MAX_VEHICLE_UPGRADE_LEVEL}).`
          : `${name} is already at maximum level (Lv.${MAX_VEHICLE_UPGRADE_LEVEL}).`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: isTr
          ? 'Yetersiz TL! Coin ile TL Al sekmesinden TL alabilir veya görev tamamlayabilirsin.'
          : 'Not enough TL! Buy TL with Coins or complete missions.',
      });
    }
    return false;
  };

  const handleBuyTlPackageClick = (packageId: CoinToTlPackageId, label: string): boolean => {
    const res = onBuyTlPackage(packageId);
    if (res.ok) {
      setFeedback({
        kind: 'success',
        text: isTr
          ? `${res.coinsSpent.toLocaleString('tr-TR')} Coin ile ${formatTl(res.tlGained)} (${label}) satın alındı! Artık tüm market ürünlerinde harcayabilirsin.`
          : `Purchased ${formatTl(res.tlGained)} (${label}) for ${res.coinsSpent.toLocaleString('en-US')} Coins! Ready to spend anywhere in the Market.`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: isTr
          ? 'Bu paket için yeterli Coinin yok. Zombi avlayıp sandık açarak daha fazla Coin topla!'
          : 'Not enough Coins for this pack. Hunt zombies and open chests to earn more Coins!',
      });
    }
    return res.ok;
  };

  const handleConvertAllClick = () => {
    const res = onConvertAllCoinsToTl();
    if (res.ok) {
      setFeedback({
        kind: 'success',
        text: isTr
          ? `${res.coinsSpent.toLocaleString('tr-TR')} Coin → ${formatTl(res.tlGained)} olarak cüzdanına eklendi!`
          : `Converted ${res.coinsSpent.toLocaleString('en-US')} Coins → ${formatTl(res.tlGained)} into your wallet!`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: isTr
          ? `TL dönüşümü için en az ${COIN_TO_TL_MIN_CONVERT} Coin gerekiyor (10 Coin = 1 ₺).`
          : `At least ${COIN_TO_TL_MIN_CONVERT} Coins required to convert to TL (10 Coins = 1 ₺).`,
      });
    }
  };

  const handleBuyProductClick = (productId: MarketProductId, name: string): boolean => {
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
          ? 'Yetersiz Türk Lirası! "TL Al (Coin)" sekmesinden coinlerinle TL alabilir veya görevleri tamamlayabilirsin.'
          : 'Not enough TL! Buy TL with your in-game Coins in the "Buy TL (Coins)" tab or complete missions.',
      });
    }
    return res.ok;
  };

  const handleBuyCrystalClick = (): boolean => {
    const res = onBuyLevelCrystal();
    if (res.ok) {
      const nextLv = res.newLevel ?? currentLevel + 1;
      setFeedback({
        kind: 'success',
        text: isTr
          ? `+LV Kristali kullanıldı! Kalıcı Avcı Seviyen Lv.${nextLv} oldu!`
          : `+LV Crystal activated! Permanent Hunter Level is now Lv.${nextLv}!`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: isTr
          ? `+LV Kristali için ${formatTl(LV_CRYSTAL_PRICE_TL)} gerekiyor. "TL Al (Coin)" sekmesinden coinlerini TL'ye çevirebilirsin!`
          : `${formatTl(LV_CRYSTAL_PRICE_TL)} required for +LV Crystal. Convert your Coins in the "Buy TL (Coins)" tab!`,
      });
    }
    return res.ok;
  };

  const handleBuyWeaponClick = (weaponId: WeaponId, name: string): boolean => {
    const res = onBuyWeaponUpgrade(weaponId);
    if (res.ok) {
      setFeedback({
        kind: 'success',
        text:
          res.action === 'unlock'
            ? isTr
              ? `${name} kalıcı olarak açıldı (Sv.${res.newLevel ?? 1})!`
              : `${name} permanently unlocked (Lv.${res.newLevel ?? 1})!`
            : isTr
              ? `${name} kalıcı olarak Sv.${res.newLevel} seviyesine yükseltildi!`
              : `${name} permanently upgraded to Lv.${res.newLevel}!`,
      });
    } else if (res.reason === 'max_level') {
      setFeedback({
        kind: 'error',
        text: isTr ? `${name} maksimum seviyede.` : `${name} is already at max level.`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: isTr
          ? `${name} geliştirmesi için yeterli TL yok. "TL Al (Coin)" sekmesinden coinle TL alabilirsin.`
          : `Not enough TL to upgrade ${name}. Buy TL with Coins in the "Buy TL (Coins)" tab.`,
      });
    }
    return res.ok;
  };

  const handleBuyOutfitClick = (outfitId: OutfitId, name: string): boolean => {
    const res = onBuyOutfitUpgrade(outfitId);
    if (res.ok) {
      setFeedback({
        kind: 'success',
        text: isTr
          ? `${name} kalıcı olarak Sv.${res.newLevel} seviyesine geliştirildi!`
          : `${name} permanently upgraded to Lv.${res.newLevel}!`,
      });
    } else if (res.reason === 'max_level') {
      setFeedback({
        kind: 'error',
        text: isTr ? `${name} maksimum seviyede.` : `${name} is already at max level.`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: isTr
          ? `${name} geliştirmesi için yeterli TL yok. "TL Al (Coin)" sekmesinden coinle TL alabilirsin.`
          : `Not enough TL to upgrade ${name}. Buy TL with Coins in the "Buy TL (Coins)" tab.`,
      });
    }
    return res.ok;
  };

  const handleBuyMapClick = (mapId: GameMapId, name: string): boolean => {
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
          ? 'Bu haritayı açmak için yeterli TL yok. "TL Al (Coin)" sekmesinden coinlerinle TL satın al!'
          : 'Insufficient TL for this arena. Buy TL with your Coins in the "Buy TL (Coins)" tab!',
      });
    }
    return res.ok;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 short:p-2 bg-[#15191E]/92 backdrop-blur-[4px] pointer-events-auto"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-modal-title"
      data-testid="market-modal"
    >
      <div className="w-full max-w-4xl max-h-[94vh] flex flex-col bg-[#15191E] border border-[#F4EFE6]/16 rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-6 py-3 sm:py-4 bg-[#20262D] border-b border-[#F4EFE6]/12 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#66D9C3]">
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>{isTr ? 'TÜRK LİRASI MAĞAZASI' : 'TURKISH LIRA MARKET'}</span>
            </div>
            <h2
              id="market-modal-title"
              className="font-display text-xl sm:text-3xl font-bold tracking-wide text-[#F4EFE6] leading-tight mt-0.5"
            >
              {isTr ? 'OYUN MARKETİ' : 'GAME MARKET'}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              data-testid="market-coin-balance-btn"
              onClick={() => {
                setTab('exchange');
                setFeedback(null);
              }}
              className="min-h-[44px] px-3 py-1 rounded-lg bg-[#15191E] hover:bg-[#2B333D] border border-[#FFC461]/40 text-right cursor-pointer transition-colors"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'Coin → TL Al' : 'Coins → TL'}
              </div>
              <div
                data-testid="market-coin-balance"
                className="font-mono-num text-sm sm:text-base font-bold text-[#FFC461] leading-none inline-flex items-center justify-end gap-1"
              >
                <CoinIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{totalCoins.toLocaleString(isTr ? 'tr-TR' : 'en-US')}</span>
              </div>
            </button>

            <div className="hidden sm:block px-3 py-1.5 rounded-lg bg-[#15191E] border border-[#F4EFE6]/16 text-right">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'Seviye' : 'Level'}
              </div>
              <div
                data-testid="market-account-level"
                className="font-mono-num text-sm sm:text-base font-bold text-[#F4EFE6] leading-none"
              >
                Lv.{currentLevel}
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'Cüzdan' : 'Wallet'}
              </div>
              <div
                data-testid="market-tl-balance"
                className="font-mono-num text-lg sm:text-2xl font-bold text-[#66D9C3] leading-none"
              >
                {formatTl(profile.tlBalance)}
              </div>
            </div>

            <button
              type="button"
              data-testid="close-market-btn"
              onClick={onClose}
              aria-label={isTr ? 'Marketi Kapat' : 'Close Market'}
              className="w-11 h-11 rounded-lg bg-[#15191E] hover:bg-[#2B333D] border border-[#F4EFE6]/16 text-[#F4EFE6] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 6 Segmented Tabs */}
        <div className="px-3 sm:px-6 py-2.5 bg-[#15191E] border-b border-[#F4EFE6]/12 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'exchange'}
              data-testid="market-tab-exchange"
              onClick={() => {
                setTab('exchange');
                setFeedback(null);
              }}
              className={`min-h-[44px] px-3 sm:px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'exchange'
                  ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                  : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
              }`}
            >
              <Coins className="w-3.5 h-3.5 text-[#FFC461]" />
              <span>{isTr ? 'TL Al (Coin)' : 'Buy TL (Coins)'}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'products'}
              data-testid="market-tab-products"
              onClick={() => {
                setTab('products');
                setFeedback(null);
              }}
              className={`min-h-[44px] px-3 sm:px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'products'
                  ? 'bg-[#20262D] border-[#66D9C3] text-[#66D9C3]'
                  : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
              }`}
            >
              <Gem className="w-3.5 h-3.5 text-[#66D9C3]" />
              <span>{isTr ? '+LV & Takviye' : '+LV & Boosts'}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'weapons'}
              data-testid="market-tab-weapons"
              onClick={() => {
                setTab('weapons');
                setFeedback(null);
              }}
              className={`min-h-[44px] px-3 sm:px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'weapons'
                  ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                  : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5 text-[#FFC461]" />
              <span>{isTr ? 'Silahlar' : 'Weapons'}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'outfits'}
              data-testid="market-tab-outfits"
              onClick={() => {
                setTab('outfits');
                setFeedback(null);
              }}
              className={`min-h-[44px] px-3 sm:px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'outfits'
                  ? 'bg-[#20262D] border-[#66D9C3] text-[#66D9C3]'
                  : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-[#66D9C3]" />
              <span>{isTr ? 'Kıyafetler' : 'Outfits'}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'vehicles'}
              data-testid="market-tab-vehicles"
              onClick={() => {
                setTab('vehicles');
                setFeedback(null);
              }}
              className={`min-h-[44px] px-3 sm:px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'vehicles'
                  ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                  : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
              }`}
            >
              <Car className="w-3.5 h-3.5 text-[#FFC461]" />
              <span>
                {isTr ? 'Araçlar' : 'Vehicles'}
                {totalVehicleUpgradeLv > 0 ? ` (+${totalVehicleUpgradeLv})` : ''}
              </span>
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
              className={`min-h-[44px] px-3 sm:px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                tab === 'maps'
                  ? 'bg-[#20262D] border-[#66D9C3] text-[#66D9C3]'
                  : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
              }`}
            >
              <Map className="w-3.5 h-3.5 text-[#66D9C3]" />
              <span>
                {isTr ? 'Haritalar' : 'Maps'} ({profile.unlockedMapIds.length - 1}/{paidMaps.length})
              </span>
            </button>
          </div>

          <div className="hidden md:block text-xs text-[#B6B0A4] font-medium">
            {isTr ? (
              <>
                Can Stoğu:{' '}
                <strong className="font-mono-num text-[#FF7465]">
                  {MAX_LIVES} + {profile.ownedExtraLives} = {MAX_LIVES + profile.ownedExtraLives} Can
                </strong>
              </>
            ) : (
              <>
                Lives:{' '}
                <strong className="font-mono-num text-[#FF7465]">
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
            className={`mx-3 sm:mx-6 mt-2.5 px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold shrink-0 ${
              feedback.kind === 'success'
                ? 'bg-[#66D9C3]/15 border-[#66D9C3]/55 text-[#F4EFE6]'
                : 'bg-[#FF7465]/15 border-[#FF7465]/60 text-[#F4EFE6]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5">
          {tab === 'exchange' && (
            <div className="flex flex-col gap-3.5 sm:gap-4" data-testid="market-exchange-panel">
              {/* Coin Bank Summary Banner */}
              <div className="rounded-xl bg-[#20262D] border border-[#FFC461]/35 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#FFC461]">
                    <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                    <span>{isTr ? 'COİN → TÜRK LİRASI BOZDURMA' : 'COIN → TURKISH LIRA EXCHANGE'}</span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#F4EFE6]/90 leading-snug">
                    {isTr
                      ? 'Oyun içinde kazandığın coinlerle hemen TL satın al; kazandığın TL ile +LV Kristali, Ekstra Can, Silah, Kıyafet ve Harita alabilirsin.'
                      : 'Convert in-game Coins into TL and spend it on +LV Crystals, Extra Lives, Weapons, Outfits, and Arenas.'}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-mono-num text-[#B6B0A4]">
                    <span>
                      {isTr ? 'Temel Kur:' : 'Base Rate:'}{' '}
                      <strong className="text-[#FFC461]">{COIN_TO_TL_BASE_RATE} Coin = 1 ₺</strong>
                    </span>
                    {(safeRunCoins > 0 || profile.coinVault > 0) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isTr ? 'Aktif Oyun:' : 'Active Run:'}{' '}
                          <strong className="text-[#F4EFE6]">
                            {safeRunCoins.toLocaleString(isTr ? 'tr-TR' : 'en-US')}
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isTr ? 'Coin Kasası:' : 'Coin Vault:'}{' '}
                          <strong className="text-[#F4EFE6]">
                            {profile.coinVault.toLocaleString(isTr ? 'tr-TR' : 'en-US')}
                          </strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-lg bg-[#15191E] border border-[#FFC461]/30 px-3.5 py-2 text-right shrink-0">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#B6B0A4]">
                    {isTr ? 'Harcanabilir Coin' : 'Spendable Coins'}
                  </div>
                  <div
                    data-testid="exchange-total-coins"
                    className="font-mono-num text-xl sm:text-2xl font-bold text-[#FFC461] inline-flex items-center gap-1.5 leading-tight"
                  >
                    <CoinIcon className="w-5 h-5 shrink-0" />
                    <span>{totalCoins.toLocaleString(isTr ? 'tr-TR' : 'en-US')}</span>
                  </div>
                </div>
              </div>

              {/* 4 TL Packages Grid (Higher packs grant bonus TL) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COIN_TO_TL_PACKAGES.map((pack) => {
                  const canAfford = totalCoins >= pack.coinCost;
                  const label = isTr ? pack.labelTr : pack.labelEn;
                  return (
                    <div
                      key={pack.id}
                      data-testid={`tl-pack-card-${pack.id}`}
                      className={`rounded-xl bg-[#20262D] border p-4 flex flex-col justify-between gap-3 ${
                        canAfford ? 'border-[#FFC461]/45' : 'border-[#F4EFE6]/12'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4EFE6] tracking-wide leading-tight">
                              {label}
                            </h3>
                            {pack.bonusPct > 0 && (
                              <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-[#15191E] border border-[#66D9C3]/50 text-[#66D9C3]">
                                +%{pack.bonusPct} {isTr ? 'BONUS' : 'BONUS'}
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 font-mono-num text-2xl sm:text-3xl font-extrabold text-[#66D9C3] leading-none">
                            +{formatTl(pack.tlAmount)}
                          </div>
                        </div>
                        <div className="px-2.5 py-1.5 rounded-lg bg-[#15191E] border border-[#F4EFE6]/12 text-right shrink-0">
                          <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">
                            {isTr ? 'Fiyat' : 'Cost'}
                          </div>
                          <div className="font-mono-num text-sm font-bold text-[#FFC461] inline-flex items-center gap-1">
                            <CoinIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{pack.coinCost.toLocaleString(isTr ? 'tr-TR' : 'en-US')}</span>
                          </div>
                        </div>
                      </div>

                      <HoldRepeatButton
                        type="button"
                        data-testid={`buy-tl-pack-${pack.id}`}
                        disabled={!canAfford}
                        onTrigger={() => handleBuyTlPackageClick(pack.id, label)}
                        className={`min-h-[44px] w-full px-4 py-2 rounded-lg font-display text-sm sm:text-base font-bold tracking-wider uppercase border inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
                          canAfford
                            ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                            : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                        }`}
                      >
                        <CoinIcon className="w-4 h-4 shrink-0" />
                        <span>
                          {isTr
                            ? `${pack.coinCost.toLocaleString('tr-TR')} Coin → ${formatTl(pack.tlAmount)} Al`
                            : `${pack.coinCost.toLocaleString('en-US')} Coins → Buy ${formatTl(pack.tlAmount)}`}
                        </span>
                      </HoldRepeatButton>
                    </div>
                  );
                })}
              </div>

              {/* Convert All Coins Card */}
              <div className="rounded-xl bg-[#20262D] border border-[#F4EFE6]/16 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#F4EFE6] tracking-wide">
                    {isTr ? "Tüm Coinleri TL'ye Çevir" : 'Convert All Coins to TL'}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#B6B0A4] leading-snug">
                    {canConvertAll
                      ? isTr
                        ? `${convertAllSpendCoins.toLocaleString('tr-TR')} Coin harcanıp anında +${formatTl(convertAllTl)} bakiyene eklenir (artık coinler kasanda kalır).`
                        : `Spends ${convertAllSpendCoins.toLocaleString('en-US')} Coins and adds +${formatTl(convertAllTl)} to your wallet immediately.`
                      : isTr
                        ? `Hızlı dönüşüm için en az ${COIN_TO_TL_MIN_CONVERT} Coin gerekir (10 Coin = 1 ₺).`
                        : `Requires at least ${COIN_TO_TL_MIN_CONVERT} Coins for quick conversion (10 Coins = 1 ₺).`}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="convert-all-coins-btn"
                  disabled={!canConvertAll}
                  onClick={handleConvertAllClick}
                  className={`min-h-[44px] px-4 py-2 rounded-lg font-display text-sm sm:text-base font-bold tracking-wider uppercase border inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                    canConvertAll
                      ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                      : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                  }`}
                >
                  <ArrowRightLeft className="w-4 h-4 shrink-0" />
                  <span>
                    {canConvertAll
                      ? isTr
                        ? `Hepsini Çevir (+${formatTl(convertAllTl)})`
                        : `Convert All (+${formatTl(convertAllTl)})`
                      : isTr
                        ? `En Az ${COIN_TO_TL_MIN_CONVERT} Coin`
                        : `Min ${COIN_TO_TL_MIN_CONVERT} Coins`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {/* +LV Crystal Card */}
              <div
                data-testid="market-product-lv_crystal"
                className="rounded-xl bg-[#20262D] border border-[#66D9C3]/55 p-4 flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-lg bg-[#15191E] border border-[#66D9C3]/65 flex flex-col items-center justify-center shrink-0">
                    <Gem className="w-6 h-6 text-[#66D9C3]" />
                    <span className="font-display text-xs font-extrabold tracking-wider text-[#F4EFE6] leading-none mt-0.5">
                      +LV
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4EFE6] tracking-wide leading-tight">
                        {isTr ? crystalSpec.nameTr : crystalSpec.nameEn}
                      </h3>
                      <span className="font-mono-num text-sm sm:text-base font-bold text-[#66D9C3] shrink-0">
                        {formatTl(LV_CRYSTAL_PRICE_TL)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#F4EFE6]/90 leading-relaxed">
                      {isTr ? crystalSpec.shortDescTr : crystalSpec.shortDescEn}
                    </p>
                    <p className="mt-1 text-xs text-[#B6B0A4] leading-relaxed">
                      {isTr ? crystalSpec.detailTr : crystalSpec.detailEn}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-[#15191E] border border-[#F4EFE6]/12 px-3 py-2 text-xs text-[#F4EFE6] flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-bold text-[#66D9C3]">
                    Lv.{currentLevel} → Lv.{currentLevel + 1}
                  </span>
                  <span className="font-mono-num text-[#B6B0A4]">
                    +{nextLevelBonus.bonusMaxHp} HP · +%{nextLevelBonus.bonusDamagePct}{' '}
                    {isTr ? 'Hasar' : 'DMG'} · +{nextLevelBonus.startingCoins}{' '}
                    {isTr ? 'Altın' : 'Gold'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#F4EFE6]/12">
                  <div className="text-xs text-[#B6B0A4]">
                    {isTr ? 'Seviye:' : 'Level:'}{' '}
                    <span
                      data-testid="market-lv-crystal-level"
                      className="font-mono-num font-bold text-[#F4EFE6]"
                    >
                      Lv.{currentLevel} · ∞
                    </span>
                  </div>

                  <HoldRepeatButton
                    type="button"
                    data-testid="buy-product-lv_crystal"
                    disabled={!canAffordCrystal}
                    onTrigger={handleBuyCrystalClick}
                    className={`min-h-[44px] px-4 py-2 rounded-lg font-display text-sm sm:text-base font-bold tracking-wider uppercase border whitespace-nowrap inline-flex items-center gap-1.5 transition-all ${
                      canAffordCrystal
                        ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                        : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                    }`}
                  >
                    <Gem className="w-4 h-4 shrink-0" />
                    <span>
                      {isTr
                        ? `+LV Al · ${formatTl(LV_CRYSTAL_PRICE_TL)}`
                        : `Buy +LV · ${formatTl(LV_CRYSTAL_PRICE_TL)}`}
                    </span>
                  </HoldRepeatButton>
                </div>
              </div>

              {/* Extra Life Card */}
              {(() => {
                const stock = profile.ownedExtraLives;
                const atMax = stock >= extraLifeSpec.maxStock;
                const canAfford = profile.tlBalance >= extraLifeSpec.priceTl && !atMax;
                const name = isTr ? extraLifeSpec.nameTr : extraLifeSpec.nameEn;

                return (
                  <div
                    data-testid="market-product-extra_life"
                    className="rounded-xl bg-[#20262D] border border-[#F4EFE6]/16 p-4 flex flex-col justify-between gap-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-14 h-14 rounded-lg bg-[#15191E] border border-[#FF7465]/50 flex items-center justify-center shrink-0">
                        <Heart className="w-7 h-7 text-[#FF7465] fill-current" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4EFE6] tracking-wide leading-tight">
                            {name}
                          </h3>
                          <span className="font-mono-num text-sm sm:text-base font-bold text-[#66D9C3] shrink-0">
                            {formatTl(extraLifeSpec.priceTl)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#F4EFE6]/90 leading-relaxed">
                          {isTr ? extraLifeSpec.shortDescTr : extraLifeSpec.shortDescEn}
                        </p>
                        <p className="mt-1 text-xs text-[#B6B0A4] leading-relaxed">
                          {isTr ? extraLifeSpec.detailTr : extraLifeSpec.detailEn}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#F4EFE6]/12">
                      <div className="text-xs text-[#B6B0A4]">
                        {isTr ? 'Stok:' : 'Stock:'}{' '}
                        <span
                          data-testid="market-extra-lives-stock"
                          className="font-mono-num font-bold text-[#F4EFE6]"
                        >
                          {stock}/{extraLifeSpec.maxStock}
                        </span>
                      </div>

                      <HoldRepeatButton
                        type="button"
                        data-testid="buy-product-extra_life"
                        disabled={!canAfford}
                        onTrigger={() => handleBuyProductClick('extra_life', name)}
                        className={`min-h-[44px] px-4 py-2 rounded-lg font-display text-sm sm:text-base font-bold tracking-wider uppercase border whitespace-nowrap transition-all ${
                          canAfford
                            ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                            : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                        }`}
                      >
                        {atMax
                          ? isTr
                            ? 'Stok Dolu'
                            : 'Max Stock'
                          : isTr
                            ? `Satın Al · ${formatTl(extraLifeSpec.priceTl)}`
                            : `Buy · ${formatTl(extraLifeSpec.priceTl)}`}
                      </HoldRepeatButton>
                    </div>
                  </div>
                );
              })()}

              {/* Quick Navigation Banner to Weapons & Outfits */}
              <div className="md:col-span-2 rounded-xl bg-[#20262D] border border-[#F4EFE6]/12 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Sparkles className="w-4 h-4 text-[#FFC461] shrink-0" />
                  <p className="text-xs text-[#B6B0A4] leading-snug">
                    {isTr
                      ? 'Silahlar ve Kıyafetler sekmelerinden her ekipmanı TL ile kalıcı olarak ayrı ayrı geliştirebilirsin.'
                      : 'Upgrade every weapon and outfit permanently using TL in the Weapons and Outfits tabs.'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('weapons');
                      setFeedback(null);
                    }}
                    className="min-h-[44px] px-3.5 rounded-lg bg-[#15191E] hover:bg-[#2B333D] border border-[#FFC461]/45 text-[#FFC461] font-display text-xs sm:text-sm font-bold tracking-wider uppercase cursor-pointer transition-colors"
                  >
                    {isTr ? 'Silah Geliştir' : 'Weapons'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('outfits');
                      setFeedback(null);
                    }}
                    className="min-h-[44px] px-3.5 rounded-lg bg-[#15191E] hover:bg-[#2B333D] border border-[#66D9C3]/45 text-[#66D9C3] font-display text-xs sm:text-sm font-bold tracking-wider uppercase cursor-pointer transition-colors"
                  >
                    {isTr ? 'Kıyafet Geliştir' : 'Outfits'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'weapons' && (
            <div className="flex flex-col gap-3">
              <div className="text-xs text-[#B6B0A4] bg-[#20262D] border border-[#F4EFE6]/12 rounded-lg px-3.5 py-2.5">
                {isTr
                  ? 'Marketten alınan silah geliştirmeleri kalıcıdır — her yeni oyuna yükselttiğin seviyeyle başlarsın.'
                  : 'Weapon upgrades purchased in the Market are permanent and carry into every new run.'}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {WEAPONS_CATALOG.map((spec) => {
                  const lv = profile.weaponLevels[spec.id] ?? (spec.unlockCost === 0 ? 1 : 0);
                  const unlocked = lv >= 1;
                  const atMax = lv >= MAX_WEAPON_UPGRADE_LEVEL;
                  const priceTl = getMarketWeaponUpgradePriceTl(spec.id, lv);
                  const canAfford = !atMax && profile.tlBalance >= priceTl;
                  const name = isTr ? spec.nameTr : spec.nameEn;
                  const stats = computeWeaponCombatStats(spec.id, Math.max(1, lv), 1, false, 'male');
                  const nextStats = !atMax
                    ? computeWeaponCombatStats(spec.id, Math.max(1, lv + 1), 1, false, 'male')
                    : null;

                  return (
                    <div
                      key={spec.id}
                      data-testid={`market-weapon-card-${spec.id}`}
                      className={`rounded-xl bg-[#20262D] border p-3.5 flex flex-col justify-between gap-3 ${
                        unlocked ? 'border-[#FFC461]/35' : 'border-[#F4EFE6]/12'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-lg bg-[#15191E] border border-[#F4EFE6]/12 flex items-center justify-center p-1.5 shrink-0">
                          <img
                            src={spec.imageUrl}
                            alt={name}
                            draggable={false}
                            className={`w-full h-full object-contain ${unlocked ? '' : 'opacity-65 grayscale-[40%]'}`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <h3 className="font-display text-base sm:text-lg font-bold text-[#F4EFE6] leading-tight truncate">
                              {name}
                            </h3>
                            <span
                              data-testid={`market-weapon-level-${spec.id}`}
                              className={`font-mono-num text-xs font-bold px-2 py-0.5 rounded shrink-0 ${
                                unlocked
                                  ? 'bg-[#15191E] border border-[#FFC461]/45 text-[#FFC461]'
                                  : 'bg-[#15191E] border border-[#F4EFE6]/12 text-[#B6B0A4]'
                              }`}
                            >
                              {unlocked
                                ? `Sv.${lv}/${MAX_WEAPON_UPGRADE_LEVEL}`
                                : isTr
                                  ? 'Kilitli'
                                  : 'Locked'}
                            </span>
                          </div>
                          <p className="text-xs text-[#B6B0A4] leading-snug mt-0.5 line-clamp-1">
                            {isTr ? spec.descTr : spec.descEn}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-num text-[#F4EFE6]/85">
                            <span>
                              {isTr ? 'Hasar' : 'DMG'}: <strong>{stats.damage}</strong>
                              {nextStats && unlocked && nextStats.damage > stats.damage && (
                                <span className="text-[#66D9C3]"> → {nextStats.damage}</span>
                              )}
                            </span>
                            <span>·</span>
                            <span>
                              {spec.pellets > 1
                                ? `${stats.pellets}×`
                                : `${(1 / stats.fireInterval).toFixed(1)}/s`}
                            </span>
                            {stats.pierce > 1 && (
                              <>
                                <span>·</span>
                                <span className="text-[#66D9C3]">
                                  {isTr ? 'Delme' : 'Pierce'} {stats.pierce}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[#F4EFE6]/12 flex items-center justify-between gap-2">
                        <span className="text-xs font-mono-num font-bold text-[#66D9C3]">
                          {atMax ? (isTr ? 'MAKSİMUM' : 'MAXED') : formatTl(priceTl)}
                        </span>
                        <HoldRepeatButton
                          type="button"
                          data-testid={`buy-market-weapon-${spec.id}`}
                          disabled={!canAfford}
                          onTrigger={() => handleBuyWeaponClick(spec.id, name)}
                          className={`min-h-[44px] px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                            canAfford
                              ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                              : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                          }`}
                        >
                          {atMax ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{isTr ? 'Maks Sv.12' : 'Max Lv.12'}</span>
                            </>
                          ) : unlocked ? (
                            <>
                              <ArrowUpCircle className="w-3.5 h-3.5" />
                              <span>
                                {isTr
                                  ? `Geliştir (Sv.${lv + 1}) · ${formatTl(priceTl)}`
                                  : `Upgrade (Lv.${lv + 1}) · ${formatTl(priceTl)}`}
                              </span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>
                                {isTr
                                  ? `Silahı Aç · ${formatTl(priceTl)}`
                                  : `Unlock · ${formatTl(priceTl)}`}
                              </span>
                            </>
                          )}
                        </HoldRepeatButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'outfits' && (
            <div className="flex flex-col gap-3">
              <div className="text-xs text-[#B6B0A4] bg-[#20262D] border border-[#F4EFE6]/12 rounded-lg px-3.5 py-2.5">
                {isTr
                  ? 'Marketten geliştirilen kıyafetler kalıcı olarak güçlenir ve tüm yeni oyunlara daha yüksek Can, Kalkan ve Zırhla başlarsın.'
                  : 'Outfits upgraded in the Market permanently keep their enhanced HP, Shield, Armor, and Speed across all runs.'}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {OUTFITS_CATALOG.map((spec) => {
                  const lv = profile.outfitLevels[spec.id] ?? 1;
                  const atMax = lv >= MAX_OUTFIT_UPGRADE_LEVEL;
                  const priceTl = getMarketOutfitUpgradePriceTl(spec.id, lv);
                  const canAfford = !atMax && profile.tlBalance >= priceTl;
                  const name = isTr ? spec.nameTr : spec.nameEn;
                  const stats = computeOutfitStats(spec.id, lv);
                  const nextStats = !atMax ? computeOutfitStats(spec.id, lv + 1) : null;

                  return (
                    <div
                      key={spec.id}
                      data-testid={`market-outfit-card-${spec.id}`}
                      className="rounded-xl bg-[#20262D] border border-[#F4EFE6]/14 p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-14 h-14 rounded-lg bg-[#15191E] border flex items-center justify-center p-1 shrink-0"
                          style={{ borderColor: spec.trimHex }}
                        >
                          <img
                            src={spec.imageUrl}
                            alt={name}
                            draggable={false}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <h3 className="font-display text-base sm:text-lg font-bold text-[#F4EFE6] leading-tight truncate">
                              {name}
                            </h3>
                            <span
                              data-testid={`market-outfit-level-${spec.id}`}
                              className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-[#15191E] border border-[#66D9C3]/40 text-[#66D9C3] shrink-0"
                            >
                              Sv.{lv}/{MAX_OUTFIT_UPGRADE_LEVEL}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-num text-[#F4EFE6]/85">
                            <span>
                              +{stats.bonusHp}
                              {nextStats && (
                                <span className="text-[#66D9C3]">→{nextStats.bonusHp}</span>
                              )}{' '}
                              HP
                            </span>
                            <span>·</span>
                            <span>
                              +{stats.bonusShield}
                              {nextStats && (
                                <span className="text-[#66D9C3]">→{nextStats.bonusShield}</span>
                              )}{' '}
                              {isTr ? 'Klk' : 'Shd'}
                            </span>
                            <span>·</span>
                            <span>
                              +%{Math.round(stats.bonusArmor * 100)}
                              {nextStats && (
                                <span className="text-[#66D9C3]">
                                  →{Math.round(nextStats.bonusArmor * 100)}%
                                </span>
                              )}{' '}
                              {isTr ? 'Zırh' : 'Arm'}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-[#B6B0A4]">
                            {isTr ? 'Hız' : 'Speed'}: +%{stats.bonusSpeedPct}
                            {lv > 1 && (
                              <span className="ml-1.5 text-[#66D9C3] font-semibold">
                                · {isTr ? 'Kalıcı Açık' : 'Unlocked'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[#F4EFE6]/12 flex items-center justify-between gap-2">
                        <span className="text-xs font-mono-num font-bold text-[#66D9C3]">
                          {atMax ? (isTr ? 'MAKSİMUM' : 'MAXED') : formatTl(priceTl)}
                        </span>
                        <HoldRepeatButton
                          type="button"
                          data-testid={`buy-market-outfit-${spec.id}`}
                          disabled={!canAfford}
                          onTrigger={() => handleBuyOutfitClick(spec.id, name)}
                          className={`min-h-[44px] px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                            canAfford
                              ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                              : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                          }`}
                        >
                          {atMax ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{isTr ? 'Maks Sv.12' : 'Max Lv.12'}</span>
                            </>
                          ) : (
                            <>
                              <ArrowUpCircle className="w-3.5 h-3.5" />
                              <span>
                                {isTr
                                  ? `Geliştir (Sv.${lv + 1}) · ${formatTl(priceTl)}`
                                  : `Upgrade (Lv.${lv + 1}) · ${formatTl(priceTl)}`}
                              </span>
                            </>
                          )}
                        </HoldRepeatButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'maps' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F4EFE6]/12">
                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={isTr ? 'Harita Kategorisi' : 'Map Category'}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mapRealmFilter === 'all'}
                    data-testid="market-maps-filter-all"
                    onClick={() => setMapRealmFilter('all')}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border cursor-pointer transition-colors ${
                      mapRealmFilter === 'all'
                        ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                        : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
                    }`}
                  >
                    {isTr ? `Tümü (${paidMaps.length})` : `All (${paidMaps.length})`}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mapRealmFilter === 'wilderness'}
                    data-testid="market-maps-filter-wilderness"
                    onClick={() => setMapRealmFilter('wilderness')}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      mapRealmFilter === 'wilderness'
                        ? 'bg-[#20262D] border-[#66D9C3] text-[#66D9C3]'
                        : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#66D9C3]/40'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#66D9C3] shrink-0" />
                    <span>
                      {isTr ? `Yeni Vahşi Dünyalar (${wildernessPaidCount})` : `New Wilderness Worlds (${wildernessPaidCount})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mapRealmFilter === 'urban'}
                    data-testid="market-maps-filter-urban"
                    onClick={() => setMapRealmFilter('urban')}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border cursor-pointer transition-colors ${
                      mapRealmFilter === 'urban'
                        ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                        : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
                    }`}
                  >
                    {isTr ? `Şehir (${urbanPaidCount})` : `Urban (${urbanPaidCount})`}
                  </button>
                </div>
                <span className="text-xs text-[#B6B0A4]">
                  {isTr
                    ? 'Her dünya kalıcı olarak açılır ve kendine özgü sistemler sunar.'
                    : 'Every world unlocks permanently with its own combat mechanics.'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visiblePaidMaps.map((m) => {
                  const unlocked = isMapUnlocked(m.id, profile.unlockedMapIds);
                  const canAfford = profile.tlBalance >= m.priceTl;
                  const name = isTr ? m.nameTr : m.nameEn;
                  const previewSrc = lazyMapPreviews[m.id] ?? m.previewImage;
                  const isWilderness = m.realm === 'wilderness';

                  return (
                    <div
                      key={m.id}
                      data-testid={`market-map-card-${m.id}`}
                      className={`rounded-xl overflow-hidden border flex flex-col justify-between bg-[#20262D] ${
                        unlocked
                          ? 'border-[#66D9C3]/60'
                          : isWilderness
                            ? 'border-[#66D9C3]/30'
                            : 'border-[#F4EFE6]/14'
                      }`}
                    >
                      <div>
                        <div
                          className="relative aspect-[4/3] w-full bg-[#15191E] overflow-hidden"
                          style={{
                            background: previewSrc
                              ? undefined
                              : `radial-gradient(circle at 30% 25%, ${m.palette.asphaltLight} 0%, ${m.palette.asphaltBase} 60%, #15191E 100%)`,
                          }}
                        >
                          {previewSrc && (
                            <img
                              src={previewSrc}
                              alt={name}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full object-cover ${unlocked ? '' : 'brightness-75 saturate-75'}`}
                              draggable={false}
                            />
                          )}
                          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#15191E] via-[#15191E]/75 to-transparent" />
                          <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                            <div className="min-w-0">
                              <div
                                className="text-xs font-bold uppercase tracking-widest"
                                style={{ color: isWilderness ? m.palette.ambientSparkColor : '#FFC461' }}
                              >
                                {isTr ? m.difficultyLabelTr : m.difficultyLabelEn}
                              </div>
                              <h3 className="font-display text-xl font-bold text-[#F4EFE6] leading-tight truncate">
                                {name}
                              </h3>
                            </div>
                            <span className="font-mono-num text-sm font-bold text-[#66D9C3] shrink-0">
                              {unlocked ? (isTr ? 'AÇIK' : 'OWNED') : formatTl(m.priceTl)}
                            </span>
                          </div>
                        </div>

                        <div className="p-3.5">
                          <p className="text-xs text-[#B6B0A4] leading-snug">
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
                                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{isTr ? m.systemNameTr : m.systemNameEn}</span>
                              </div>
                              <p className="mt-0.5 text-xs text-[#F4EFE6]/85 leading-snug">
                                {isTr ? m.systemDescTr : m.systemDescEn}
                              </p>
                            </div>
                          )}
                          <div className="mt-2.5 text-xs font-mono-num text-[#F4EFE6]/85 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-[#FFC461]">
                              {isTr ? 'Doğma' : 'Spawn'}{' '}
                              {m.spawnRateMult <= 1 ? 'Normal' : `×${m.spawnRateMult.toFixed(2)}`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {isTr ? 'Zombi' : 'Swarm'} ×{m.zombieCountMult.toFixed(2)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {isTr ? 'Can' : 'HP'} ×{m.zombieHpMult.toFixed(2)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#66D9C3]">
                              {isTr ? 'Ödül' : 'Bonus'} +%{m.rewardBonusPct}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#F4EFE6]/12 flex items-center justify-between gap-2">
                        {unlocked ? (
                          <button
                            type="button"
                            data-testid={`market-select-map-${m.id}`}
                            onClick={() => onSelectMapAndClose(m.id)}
                            className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-[#15191E] hover:bg-[#2B333D] border border-[#66D9C3]/65 text-[#66D9C3] font-display text-base font-bold tracking-wider uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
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
                          <HoldRepeatButton
                            type="button"
                            data-testid={`buy-map-${m.id}`}
                            disabled={!canAfford}
                            onTrigger={() => handleBuyMapClick(m.id, name)}
                            className={`w-full min-h-[44px] px-4 py-2 rounded-lg font-display text-base font-bold tracking-wider uppercase border inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
                              canAfford
                                ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                                : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                            }`}
                          >
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {isTr
                                ? `Satın Al · ${formatTl(m.priceTl)}`
                                : `Unlock · ${formatTl(m.priceTl)}`}
                            </span>
                          </HoldRepeatButton>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'vehicles' && (
            <div className="space-y-4" data-testid="market-vehicles-panel">
              {/* Fleet Bonus Summary Bar */}
              <div className="rounded-xl p-3.5 sm:p-4 bg-[#20262D] border border-[#F4EFE6]/14 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-display text-base sm:text-lg font-bold text-[#F4EFE6] flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-[#FFC461] shrink-0" />
                    <span>
                      {isTr
                        ? 'Araç Garajı · Kalıcı TL Geliştirmeleri'
                        : 'Vehicle Garage · Permanent TL Upgrades'}
                    </span>
                  </div>
                  <p className="text-xs text-[#B6B0A4] mt-0.5">
                    {isTr
                      ? 'Burada yaptığın geliştirmeler haritada bulduğun tüm 15 sürülebilir araca kalıcı olarak uygulanır.'
                      : 'Upgrades purchased here permanently enhance all 15 drivable vehicles you find on the map.'}
                  </p>
                </div>
                <div className="font-mono-num tabular-nums text-xs text-[#F4EFE6]/85 flex flex-wrap items-center gap-x-2 gap-y-0.5 shrink-0">
                  <span className="text-[#66D9C3] font-bold">
                    {isTr
                      ? `Sv.${totalVehicleUpgradeLv}/${MAX_VEHICLE_UPGRADE_LEVEL * 5}`
                      : `Lv.${totalVehicleUpgradeLv}/${MAX_VEHICLE_UPGRADE_LEVEL * 5}`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isTr ? 'Hız' : 'Speed'} +%{Math.round((vehicleBonus.speedMult - 1) * 100)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isTr ? 'Yakıt' : 'Fuel'} +%{Math.round((vehicleBonus.maxFuelMult - 1) * 100)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={vehicleBonus.unlockTurretAll ? 'text-[#66D9C3] font-semibold' : ''}>
                    {vehicleBonus.unlockTurretAll
                      ? isTr
                        ? 'Taret: Tüm Araçlar'
                        : 'Turret: All Vehicles'
                      : isTr
                        ? 'Taret: Sadece Zırhlı'
                        : 'Turret: Armored Only'}
                  </span>
                </div>
              </div>

              {/* Live 3D Vehicle Garage Preview (All 15 Vehicles + Live Roof Turret & Upgrades) */}
              {(() => {
                const topKmh = Math.round(
                  VEHICLE_MAX_SPEED * activeVehicleSpec.speedMult * vehicleBonus.speedMult * 0.24
                );
                const maxFuel = Math.round(activeVehicleSpec.maxFuel * vehicleBonus.maxFuelMult);
                const hasTurretNow = activeVehicleSpec.hasTurret || vehicleBonus.unlockTurretAll;
                const activeTurretMod = vehicleTurretLoadout?.equippedModule ?? 'minigun';
                const turretSpec = VEHICLE_TURRET_MODULES[activeTurretMod];
                const metaParts = [
                  `${topKmh} km/s`,
                  `${isTr ? 'Yakıt' : 'Fuel'} ${maxFuel}`,
                  activeVehicleSpec.isArmored ? (isTr ? 'Zırhlı' : 'Armored') : null,
                  hasTurretNow ? (isTr ? turretSpec.nameTr : turretSpec.nameEn) : null,
                ].filter(Boolean);

                return (
                  <div
                    data-testid="market-vehicle-3d-garage"
                    className="rounded-xl border border-[#2F3B47] bg-[#161B21] p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em]">
                        <Car className="w-4 h-4 text-[#FFC461] shrink-0" />
                        <span className="text-[#FFC461]">
                          {isTr ? '3D Canlı Araç Garajı' : '3D Live Vehicle Garage'}
                        </span>
                        <span className="text-[#5C6673]">·</span>
                        <span className="font-mono-num tabular-nums text-[#9BA4AE]">
                          {activeVehicleSpec.variant + 1}/{VEHICLES_CATALOG.length}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid="vehicle-3d-prev-btn"
                          onClick={() =>
                            setPreviewVehicleVariant(
                              (prev) => (prev - 1 + VEHICLES_CATALOG.length) % VEHICLES_CATALOG.length
                            )
                          }
                          aria-label={isTr ? 'Önceki araç' : 'Previous vehicle'}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#20262D] hover:bg-[#2B333D] border border-[#F4EFE6]/16 text-[#F4EFE6] inline-flex items-center gap-1 text-xs font-bold cursor-pointer transition-colors"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          <span className="hidden sm:inline">{isTr ? 'Önceki' : 'Prev'}</span>
                        </button>
                        <button
                          type="button"
                          data-testid="vehicle-3d-next-btn"
                          onClick={() =>
                            setPreviewVehicleVariant((prev) => (prev + 1) % VEHICLES_CATALOG.length)
                          }
                          aria-label={isTr ? 'Sonraki araç' : 'Next vehicle'}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#20262D] hover:bg-[#2B333D] border border-[#F4EFE6]/16 text-[#F4EFE6] inline-flex items-center gap-1 text-xs font-bold cursor-pointer transition-colors"
                        >
                          <span className="hidden sm:inline">{isTr ? 'Sonraki' : 'Next'}</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <Arsenal3DPreview
                      mode="vehicle"
                      vehicleVariant={activeVehicleSpec.variant}
                      vehicleTurretModule={activeTurretMod}
                      vehicleHasTurret={hasTurretNow}
                      vehicleEngineLevel={profile.vehicleUpgrades?.engine ?? 0}
                      vehicleArmorLevel={profile.vehicleUpgrades?.armor ?? 0}
                      vehicleRamLevel={profile.vehicleUpgrades?.ram ?? 0}
                      vehicleTurretLevel={profile.vehicleUpgrades?.turret ?? 0}
                      itemName={isTr ? activeVehicleSpec.nameTr : activeVehicleSpec.nameEn}
                      itemMetaLine={metaParts.join(' · ')}
                      isEquipped={hasTurretNow}
                      isLocked={false}
                      statusLabel={
                        hasTurretNow
                          ? isTr
                            ? 'Taret Aktif'
                            : 'Turret Ready'
                          : isTr
                            ? '3D Garaj'
                            : '3D Garage'
                      }
                      fallbackImageUrl={activeVehicleSpec.imageUrl}
                      language={language}
                      className="h-[245px] sm:h-[290px]"
                    />
                  </div>
                );
              })()}

              {/* Roof-Mounted 360° Vehicle Turret Modules + Nitro Shield Info */}
              {vehicleTurretLoadout && onSelectOrUnlockTurretModule && (
                <div className="rounded-xl border border-[#2F3B47] bg-[#1B2027] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-display text-sm sm:text-base font-extrabold uppercase tracking-wide text-[#66D9C3]">
                      {isTr ? '360° Tavan Taret Modülleri & Nitro Çarpışma Kalkanı [Shift]' : '360° Roof Turret Modules & Nitro Ram Shield [Shift]'}
                    </div>
                    <span className="text-[11px] text-[#B6B0A4]">
                      {isTr ? 'Sürerken [Shift] ile 3.5sn Nitro Kalkan aç!' : 'Press [Shift] while driving for 3.5s Nitro Shield!'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['minigun', 'flamer', 'shock_coil'] as VehicleTurretModuleId[]).map((modId) => {
                      const mod = VEHICLE_TURRET_MODULES[modId];
                      const unlocked = vehicleTurretLoadout.unlockedModules.includes(modId);
                      const equipped = vehicleTurretLoadout.equippedModule === modId;
                      const affordable = profile.tlBalance >= mod.unlockCostTl;
                      return (
                        <button
                          key={modId}
                          type="button"
                          onClick={() => {
                            const res = onSelectOrUnlockTurretModule(modId);
                            setFeedback({
                              kind: res.ok ? 'success' : 'error',
                              text: res.ok
                                ? isTr
                                  ? `${mod.nameTr} aktif edildi!`
                                  : `${mod.nameEn} equipped!`
                                : isTr
                                  ? `Yetersiz TL (${mod.unlockCostTl} ₺ gerekli).`
                                  : `Not enough TL (${mod.unlockCostTl} TL needed).`,
                            });
                          }}
                          className={`flex min-h-[100px] flex-col justify-between rounded-lg border p-3 text-left transition cursor-pointer ${
                            equipped
                              ? 'border-[#66D9C3] bg-[#1C2F30]'
                              : unlocked
                                ? 'border-[#34404D] bg-[#20262D] hover:border-[#FFC461]'
                                : affordable
                                  ? 'border-[#FFC461]/55 bg-[#20262D] hover:border-[#FFC461]'
                                  : 'border-[#27303A] bg-[#15191E] opacity-65'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-extrabold uppercase" style={{ color: mod.accentHex }}>
                              {isTr ? mod.nameTr : mod.nameEn}
                            </div>
                            <p className="mt-1 text-[11px] text-[#B6B0A4]">
                              {isTr ? mod.descTr : mod.descEn}
                            </p>
                          </div>
                          <div className="mt-2 text-[11px] font-extrabold uppercase">
                            {equipped ? (
                              <span className="text-[#66D9C3]">{isTr ? 'TAKILI' : 'EQUIPPED'}</span>
                            ) : unlocked ? (
                              <span className="text-[#F4EFE6]">{isTr ? 'SEÇ' : 'SELECT'}</span>
                            ) : (
                              <span className="text-[#FFC461]">{formatTl(mod.unlockCostTl)} AÇ</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 5 Vehicle Subsystem Upgrade Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {VEHICLE_UPGRADE_SPECS.map((spec) => {
                  const lv = profile.vehicleUpgrades?.[spec.key] ?? 0;
                  const isMax = lv >= MAX_VEHICLE_UPGRADE_LEVEL;
                  const priceTl = getVehicleUpgradePriceTl(spec.key, lv);
                  const canAfford = !isMax && profile.tlBalance >= priceTl;
                  const name = isTr ? spec.nameTr : spec.nameEn;

                  const IconComp =
                    spec.key === 'engine'
                      ? Gauge
                      : spec.key === 'fuel'
                        ? Fuel
                        : spec.key === 'ram'
                          ? Flame
                          : spec.key === 'armor'
                            ? Shield
                            : Crosshair;

                  const currentStatText =
                    spec.key === 'engine'
                      ? isTr
                        ? `Hız +%${Math.round((vehicleBonus.speedMult - 1) * 100)} · İvme +%${Math.round((vehicleBonus.accelMult - 1) * 100)}`
                        : `Speed +${Math.round((vehicleBonus.speedMult - 1) * 100)}% · Accel +${Math.round((vehicleBonus.accelMult - 1) * 100)}%`
                      : spec.key === 'fuel'
                        ? isTr
                          ? `Depo +%${Math.round((vehicleBonus.maxFuelMult - 1) * 100)} · Tüketim -%${Math.round((1 - vehicleBonus.fuelBurnMult) * 100)}`
                          : `Tank +${Math.round((vehicleBonus.maxFuelMult - 1) * 100)}% · Burn -${Math.round((1 - vehicleBonus.fuelBurnMult) * 100)}%`
                        : spec.key === 'ram'
                          ? isTr
                            ? `Boss Hasarı +%${Math.round((vehicleBonus.bossRamDamageMult - 1) * 100)} · +${vehicleBonus.ramRadiusBonus}px Alan`
                            : `Boss Dmg +${Math.round((vehicleBonus.bossRamDamageMult - 1) * 100)}% · +${vehicleBonus.ramRadiusBonus}px Width`
                          : spec.key === 'armor'
                            ? isTr
                              ? `Ezme Altını +%${Math.round((vehicleBonus.vehicleKillCoinMult - 1) * 100)} · Hız Koruma %${Math.round(vehicleBonus.ramMomentumKeep * 100)}`
                              : `Ram Gold +${Math.round((vehicleBonus.vehicleKillCoinMult - 1) * 100)}% · Keep ${Math.round(vehicleBonus.ramMomentumKeep * 100)}%`
                            : vehicleBonus.unlockTurretAll
                              ? isTr
                                ? `Tüm Araçlarda Aktif · +${vehicleBonus.turretDamageBonus} Hasar · Delici ${1 + vehicleBonus.turretExtraPierce}`
                                : `Active on All · +${vehicleBonus.turretDamageBonus} Dmg · Pierce ${1 + vehicleBonus.turretExtraPierce}`
                              : isTr
                                ? 'Henüz Geliştirilmedi (Sv.1 tüm araçlara taret ekler)'
                                : 'Not upgraded (Lv.1 adds turret to all vehicles)';

                  return (
                    <div
                      key={spec.key}
                      data-testid={`vehicle-upgrade-card-${spec.key}`}
                      className="rounded-xl p-3.5 bg-[#20262D] border border-[#F4EFE6]/12 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-[#15191E] border border-[#FFC461]/35 flex items-center justify-center text-[#FFC461] shrink-0">
                              <IconComp className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-display text-base sm:text-lg font-bold text-[#F4EFE6] leading-tight truncate">
                                {name}
                              </h3>
                              <div className="text-xs font-medium text-[#FFC461] truncate">
                                {isTr ? spec.perLevelSummaryTr : spec.perLevelSummaryEn}
                              </div>
                            </div>
                          </div>

                          <span className="font-mono-num tabular-nums text-xs font-bold text-[#66D9C3] shrink-0">
                            {isTr
                              ? `Sv.${lv}/${MAX_VEHICLE_UPGRADE_LEVEL}`
                              : `Lv.${lv}/${MAX_VEHICLE_UPGRADE_LEVEL}`}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-[#B6B0A4] leading-relaxed">
                          {isTr ? spec.shortDescTr : spec.shortDescEn}
                        </p>

                        <div className="mt-2.5 text-xs font-mono-num tabular-nums text-[#F4EFE6]">
                          {currentStatText}
                        </div>

                        <div className="mt-1.5 h-1.5 w-full bg-[#15191E] rounded-full overflow-hidden">
                          <div
                            className="h-full origin-left bg-[#FFC461] transition-transform"
                            style={{
                              transform: `scaleX(${Math.max(0.05, lv / MAX_VEHICLE_UPGRADE_LEVEL).toFixed(3)})`,
                            }}
                          />
                        </div>
                      </div>

                      <HoldRepeatButton
                        type="button"
                        data-testid={`buy-vehicle-upgrade-${spec.key}`}
                        disabled={isMax || !canAfford}
                        onTrigger={() => handleBuyVehicleUpgradeClick(spec.key, name)}
                        className={`w-full min-h-[44px] px-4 py-2 rounded-lg font-display text-sm sm:text-base font-bold tracking-wider uppercase border inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
                          isMax
                            ? 'bg-[#66D9C3]/15 border-[#66D9C3]/50 text-[#66D9C3] cursor-default'
                            : canAfford
                              ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                              : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                        }`}
                      >
                        <ArrowUpCircle className="w-4 h-4 shrink-0" />
                        <span>
                          {isMax
                            ? isTr
                              ? 'Maksimum Seviye'
                              : 'Max Level'
                            : isTr
                              ? `Geliştir · ${formatTl(priceTl)}`
                              : `Upgrade · ${formatTl(priceTl)}`}
                        </span>
                      </HoldRepeatButton>
                    </div>
                  );
                })}
              </div>

              {/* Live In-Game Fleet Preview (All 15 Drivable Vehicles) */}
              <div className="pt-3 border-t border-[#F4EFE6]/12">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h4 className="font-display text-base font-bold text-[#F4EFE6]">
                    {isTr
                      ? `Oyun İçi Araç Filosu (${VEHICLES_CATALOG.length} Araç)`
                      : `In-Game Vehicle Fleet (${VEHICLES_CATALOG.length} Vehicles)`}
                  </h4>
                  <span className="text-xs text-[#B6B0A4]">
                    {isTr
                      ? 'Canlı geliştirilmiş değerler'
                      : 'Live upgraded specs'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                  {VEHICLES_CATALOG.map((veh) => {
                    const topKmh = Math.round(
                      VEHICLE_MAX_SPEED * veh.speedMult * vehicleBonus.speedMult * 0.24
                    );
                    const maxFuel = Math.round(veh.maxFuel * vehicleBonus.maxFuelMult);
                    const hasTurretNow = veh.hasTurret || vehicleBonus.unlockTurretAll;

                    const isPreviewing = previewVehicleVariant === veh.variant;

                    return (
                      <button
                        key={veh.id}
                        type="button"
                        data-testid={`vehicle-fleet-card-${veh.id}`}
                        onClick={() => setPreviewVehicleVariant(veh.variant)}
                        className={`rounded-lg p-2 border flex flex-col justify-between gap-1.5 text-left transition-colors cursor-pointer ${
                          isPreviewing
                            ? 'bg-[#242C36] border-[#FFC461] shadow-[0_0_0_1px_rgba(255,196,97,0.42)]'
                            : 'bg-[#20262D] border-[#F4EFE6]/12 hover:border-[#F4EFE6]/32'
                        }`}
                      >
                        <div className="h-14 rounded-md bg-[#15191E] border border-[#F4EFE6]/10 flex items-center justify-center overflow-hidden p-1">
                          {!vehicleImgFailed[veh.id] ? (
                            <img
                              src={veh.imageUrl}
                              alt={isTr ? veh.nameTr : veh.nameEn}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setVehicleImgFailed((prev) => ({ ...prev, [veh.id]: true }))
                              }
                              className="w-full h-full object-contain"
                              draggable={false}
                            />
                          ) : (
                            <Car className="w-6 h-6 text-[#B6B0A4]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F4EFE6] truncate">
                            {isTr ? veh.nameTr : veh.nameEn}
                          </div>
                          <div className="mt-0.5 text-xs font-mono-num tabular-nums text-[#B6B0A4] flex flex-wrap items-center gap-x-1">
                            <span>{topKmh} km/s</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {isTr ? 'Yakıt' : 'Fuel'} {maxFuel}
                            </span>
                            {hasTurretNow && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#66D9C3] font-semibold">
                                  {isTr ? 'Taret' : 'Turret'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
