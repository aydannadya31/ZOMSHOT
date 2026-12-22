import React, { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Box,
  Check,
  Clock,
  Coins,
  Crosshair,
  Heart,
  Image as ImageIcon,
  Lock,
  Shield,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { HUNTER_SHOWCASE_IMAGES } from '../game/hunterMedia';
import {
  computeHunterUpgradeBonus,
  createInitialHunterStatLevels,
  getHunterBaseStats,
  getHunterEffectiveStats,
  getHunterTotalUpgradeLevel,
  HUNTER_DOSSIERS,
  HUNTER_STAT_UPGRADE_SPECS,
  MAX_HUNTER_STAT_LEVEL,
  PLAYABLE_HUNTER_ORDER,
  UPCOMING_HUNTER_TEASERS,
  type HunterStatKey,
  type HunterUpgradesMap,
  type UpcomingHunterTeaser,
} from '../game/hunters';
import { formatTl, getHunterStatUpgradePriceTl } from '../game/market';
import type { GameLanguage } from '../game/settings';
import type { HunterId } from '../game/types';
import { Arsenal3DPreview } from './Arsenal3DPreview';
import { HoldRepeatButton } from './HoldRepeatButton';

interface CharacterSelectModalProps {
  selectedHunter: HunterId;
  portraits: Record<HunterId, string | null>;
  tlBalance: number;
  hunterUpgrades: HunterUpgradesMap;
  language: GameLanguage;
  onSelectHunter: (hunterId: HunterId) => void;
  onUpgradeHunterStat: (
    hunterId: HunterId,
    statKey: HunterStatKey
  ) => { ok: boolean; newLevel?: number; reason?: 'insufficient_tl' | 'max_level' };
  onOpenMarketExchange: () => void;
  onClose: () => void;
}

type InspectTarget =
  | { kind: 'playable'; id: HunterId }
  | { kind: 'upcoming'; teaser: UpcomingHunterTeaser };

export function CharacterSelectModal({
  selectedHunter,
  portraits,
  tlBalance,
  hunterUpgrades,
  language,
  onSelectHunter,
  onUpgradeHunterStat,
  onOpenMarketExchange,
  onClose,
}: CharacterSelectModalProps) {
  const isTr = language === 'tr';
  const [inspectTarget, setInspectTarget] = useState<InspectTarget>({
    kind: 'playable',
    id: selectedHunter,
  });
  const [visualMode, setVisualMode] = useState<'3d' | '2d'>('3d');
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const activePlayableId: HunterId | null =
    inspectTarget.kind === 'playable' ? inspectTarget.id : null;
  const activeDossier = activePlayableId ? HUNTER_DOSSIERS[activePlayableId] : null;
  const activeLevels = activePlayableId
    ? (hunterUpgrades[activePlayableId] ?? createInitialHunterStatLevels())
    : null;
  const activeBaseStats = activePlayableId ? getHunterBaseStats(activePlayableId) : null;
  const activeStats =
    activePlayableId && activeLevels
      ? getHunterEffectiveStats(activePlayableId, activeLevels)
      : null;
  const activeBonus = activeLevels ? computeHunterUpgradeBonus(activeLevels) : null;
  const activeTotalUpgradeLv = activeLevels ? getHunterTotalUpgradeLevel(activeLevels) : 0;
  const activeShowcaseSrc = activePlayableId ? HUNTER_SHOWCASE_IMAGES[activePlayableId] : null;
  const activeSpriteUrl = activePlayableId ? portraits[activePlayableId] : null;
  const isAlreadySelected = activePlayableId === selectedHunter;

  const handleConfirmSelection = () => {
    if (!activePlayableId) return;
    onSelectHunter(activePlayableId);
    onClose();
  };

  const handleUpgradeStatClick = (statKey: HunterStatKey, label: string): boolean => {
    if (!activePlayableId || !activeDossier) return false;
    const res = onUpgradeHunterStat(activePlayableId, statKey);
    if (res.ok) {
      setFeedback({
        kind: 'success',
        text: isTr
          ? `${activeDossier.name} · ${label} Sv.${res.newLevel} seviyesine yükseltildi!`
          : `${activeDossier.name} · ${label} upgraded to Lv.${res.newLevel}!`,
      });
      return true;
    }
    if (res.reason === 'max_level') {
      setFeedback({
        kind: 'error',
        text: isTr
          ? `${label} zaten maksimum seviyede (Sv.${MAX_HUNTER_STAT_LEVEL}).`
          : `${label} is already at maximum level (Lv.${MAX_HUNTER_STAT_LEVEL}).`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: isTr
          ? 'Yetersiz TL! Marketten Coin ile TL alabilir veya görev tamamlayabilirsin.'
          : 'Not enough TL! Convert Coins to TL in the Market or complete missions.',
      });
    }
    return false;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#15191E]/92 backdrop-blur-[4px] pointer-events-auto"
      style={{
        paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="character-select-title"
      data-testid="character-select-modal"
    >
      <div className="w-full max-w-5xl max-h-[94vh] flex flex-col bg-[#15191E] border border-[#F4EFE6]/16 rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#20262D] border-b border-[#F4EFE6]/12 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#B6B0A4] flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{isTr ? 'Avcı Kadrosu' : 'Hunter Roster'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#FFC461] font-semibold">
                {isTr ? 'Özellikleri TL ile geliştir' : 'Upgrade stats with TL'}
              </span>
            </div>
            <h2
              id="character-select-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#F4EFE6] leading-tight mt-0.5 text-balance"
            >
              {isTr ? 'Karakter Seçimi' : 'Character Selection'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              data-testid="character-modal-tl-balance"
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#15191E] border border-[#66D9C3]/40 flex items-center gap-2.5"
            >
              <div className="text-right leading-tight">
                <div className="text-xs font-semibold text-[#B6B0A4]">
                  {isTr ? 'TL Bakiye' : 'TL Balance'}
                </div>
                <div className="font-mono-num tabular-nums text-sm sm:text-base font-bold text-[#66D9C3]">
                  {formatTl(tlBalance)}
                </div>
              </div>
              <button
                type="button"
                data-testid="character-open-tl-exchange-btn"
                onClick={onOpenMarketExchange}
                className="min-h-[38px] px-3 py-1 rounded-lg bg-[#20262D] hover:bg-[#2B333D] border border-[#FFC461]/55 text-xs font-display font-bold uppercase tracking-wider text-[#FFC461] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Coins className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
                <span>{isTr ? 'TL Al' : 'Buy TL'}</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="close-character-select-btn"
              onClick={onClose}
              aria-label={isTr ? 'Kapat' : 'Close'}
              className="w-11 h-11 rounded-lg bg-[#15191E] hover:bg-[#2B333D] border border-[#F4EFE6]/16 text-[#F4EFE6] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Responsive Split */}
        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Playable Roster + Upcoming Characters Notice */}
          <aside className="lg:col-span-4 lg:overflow-y-auto bg-[#15191E] border-b lg:border-b-0 lg:border-r border-[#F4EFE6]/12 p-4 sm:p-5 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-5">
              {/* Playable Hunters Section */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#B6B0A4] mb-2.5">
                  <span>{isTr ? 'Oynanabilir Karakterler' : 'Playable Hunters'}</span>
                  <span className="font-mono-num tabular-nums text-[#F4EFE6]">
                    {PLAYABLE_HUNTER_ORDER.length}
                  </span>
                </div>

                <div className="flex flex-col gap-2" data-testid="character-roster-list">
                  {PLAYABLE_HUNTER_ORDER.map((id) => {
                    const dossier = HUNTER_DOSSIERS[id];
                    const isFocused = inspectTarget.kind === 'playable' && inspectTarget.id === id;
                    const isEquipped = selectedHunter === id;
                    const thumbSrc = HUNTER_SHOWCASE_IMAGES[id];
                    const totalLv = getHunterTotalUpgradeLevel(hunterUpgrades[id]);

                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`roster-hunter-${id}`}
                        aria-pressed={isFocused}
                        onClick={() => {
                          setInspectTarget({ kind: 'playable', id });
                          setFeedback(null);
                        }}
                        className={`min-h-[68px] w-full text-left rounded-lg p-2.5 border flex items-center gap-3 transition-colors cursor-pointer ${
                          isFocused
                            ? 'bg-[#20262D] border-[#FFC461] shadow-[0_6px_18px_rgba(0,0,0,0.45)]'
                            : 'bg-[#20262D]/55 border-[#F4EFE6]/12 hover:border-[#F4EFE6]/30 hover:bg-[#20262D]'
                        }`}
                      >
                        <div className="w-12 h-14 rounded-md bg-[#15191E] border border-[#F4EFE6]/16 overflow-hidden shrink-0 flex items-center justify-center">
                          {!imgFailed[id] ? (
                            <img
                              src={thumbSrc}
                              alt={dossier.name}
                              referrerPolicy="no-referrer"
                              onError={() => setImgFailed((prev) => ({ ...prev, [id]: true }))}
                              className="w-full h-full object-cover object-top"
                              draggable={false}
                            />
                          ) : portraits[id] ? (
                            <img
                              src={portraits[id]!}
                              alt={dossier.name}
                              className="w-full h-full object-contain"
                              style={{ imageRendering: 'pixelated' }}
                              draggable={false}
                            />
                          ) : (
                            <span className="font-display text-lg font-bold text-[#FFC461]">
                              {dossier.name[0]}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-lg font-bold text-[#F4EFE6] leading-none truncate">
                              {dossier.name}
                            </span>
                            {isEquipped && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#66D9C3] shrink-0">
                                <Check className="w-3.5 h-3.5" />
                                <span>{isTr ? 'Seçili' : 'Active'}</span>
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-xs text-[#FFC461] truncate">
                            {isTr ? dossier.roleTr : dossier.roleEn}
                          </div>
                          <div className="mt-0.5 text-xs text-[#B6B0A4] flex items-center gap-1.5 truncate">
                            <span className="truncate">
                              {isTr ? dossier.signatureWeaponTr : dossier.signatureWeaponEn}
                            </span>
                            {totalLv > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num tabular-nums font-semibold text-[#66D9C3] shrink-0">
                                  {isTr ? `Sv.+${totalLv}` : `Lv.+${totalLv}`}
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

              {/* Upcoming Characters Teaser Section */}
              <div className="pt-4 border-t border-[#F4EFE6]/12" data-testid="upcoming-characters-section">
                <div className="flex items-center justify-between text-xs font-semibold text-[#B6B0A4] mb-2">
                  <span>{isTr ? 'Yakında Gelecek Karakterler' : 'Upcoming Characters'}</span>
                  <span className="inline-flex items-center gap-1 text-[#FFC461]">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{isTr ? 'Yakında' : 'Soon'}</span>
                  </span>
                </div>

                <p className="text-xs text-[#B6B0A4] leading-relaxed mb-2.5">
                  {isTr
                    ? 'Özel silahları ve farklı hayatta kalma yetenekleriyle yeni karakterler yakında oyuna eklenecek.'
                    : 'New playable hunters with unique weapons and survival abilities will be added in upcoming updates.'}
                </p>

                <div className="flex flex-col gap-2">
                  {UPCOMING_HUNTER_TEASERS.map((teaser) => {
                    const isFocused =
                      inspectTarget.kind === 'upcoming' && inspectTarget.teaser.id === teaser.id;
                    return (
                      <button
                        key={teaser.id}
                        type="button"
                        data-testid={`roster-${teaser.id}`}
                        aria-pressed={isFocused}
                        onClick={() => {
                          setInspectTarget({ kind: 'upcoming', teaser });
                          setFeedback(null);
                        }}
                        className={`min-h-[60px] w-full text-left rounded-lg p-2.5 border border-dashed flex items-center gap-3 transition-colors cursor-pointer ${
                          isFocused
                            ? 'bg-[#20262D] border-[#FFC461]/70'
                            : 'bg-[#20262D]/45 border-[#F4EFE6]/16 hover:border-[#F4EFE6]/35 hover:bg-[#20262D]'
                        }`}
                      >
                        <div className="w-10 h-11 rounded-md bg-[#15191E] border border-[#F4EFE6]/12 flex items-center justify-center text-[#B6B0A4] shrink-0">
                          <Lock className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-base font-bold text-[#F4EFE6]/90 leading-tight truncate">
                            {isTr ? teaser.codenameTr : teaser.codenameEn}
                          </div>
                          <div className="text-xs text-[#B6B0A4] truncate mt-0.5">
                            {isTr ? teaser.roleTr : teaser.roleEn}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>

          {/* Right Column: Detailed Full-Body Appearance + Character Dossier & TL Stat Upgrades */}
          <section
            className="lg:col-span-8 lg:overflow-y-auto p-4 sm:p-6 flex flex-col justify-between gap-5 bg-[#15191E]"
            data-testid="character-detail-panel"
          >
            {activeDossier && activeStats && activeBaseStats && activeLevels && activeBonus && activePlayableId ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  {/* Detailed Character Visual Showcase (Interactive 3D Studio + 2D Portrait Toggle) */}
                  <div className="md:col-span-5 flex flex-col">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FFC461]">
                        {visualMode === '3d'
                          ? isTr
                            ? '3D Canlı Karakter Modeli'
                            : '3D Live Character Model'
                          : isTr
                            ? 'Karakter Portresi'
                            : 'Character Portrait'}
                      </span>
                      <div className="inline-flex items-center rounded-lg border border-[#F4EFE6]/16 bg-[#20262D] p-0.5">
                        <button
                          type="button"
                          data-testid="character-view-mode-3d"
                          onClick={() => setVisualMode('3d')}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            visualMode === '3d'
                              ? 'bg-[#FFC461] text-[#15191E]'
                              : 'text-[#B6B0A4] hover:text-[#F4EFE6]'
                          }`}
                        >
                          <Box className="w-3 h-3" />
                          <span>3D</span>
                        </button>
                        <button
                          type="button"
                          data-testid="character-view-mode-2d"
                          onClick={() => setVisualMode('2d')}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            visualMode === '2d'
                              ? 'bg-[#66D9C3] text-[#15191E]'
                              : 'text-[#B6B0A4] hover:text-[#F4EFE6]'
                          }`}
                        >
                          <ImageIcon className="w-3 h-3" />
                          <span>{isTr ? 'Portre' : 'Art'}</span>
                        </button>
                      </div>
                    </div>

                    {visualMode === '3d' ? (
                      <div className="flex flex-col gap-2.5">
                        <Arsenal3DPreview
                          mode="hunter"
                          hunterId={activePlayableId}
                          hunterTotalUpgradeLevel={activeTotalUpgradeLv}
                          itemName={activeDossier.name}
                          itemMetaLine={`${isTr ? activeDossier.roleTr : activeDossier.roleEn} · ${isTr ? activeDossier.signatureWeaponTr : activeDossier.signatureWeaponEn}`}
                          isEquipped={isAlreadySelected}
                          isLocked={false}
                          statusLabel={
                            isAlreadySelected
                              ? isTr
                                ? 'Seçili Avcı'
                                : 'Active Hunter'
                              : isTr
                                ? `Sv.+${activeTotalUpgradeLv}`
                                : `Lv.+${activeTotalUpgradeLv}`
                          }
                          fallbackImageUrl={activeShowcaseSrc ?? activeSpriteUrl}
                          language={language}
                          className="h-[320px] sm:h-[365px]"
                        />

                        {/* Identity Bar below 3D stage (keeps 3D canvas unobstructed) */}
                        <div className="rounded-lg bg-[#20262D] border border-[#F4EFE6]/14 px-3.5 py-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#FFC461] truncate">
                              {isTr ? activeDossier.codenameTr : activeDossier.codenameEn}
                            </div>
                            <h3
                              data-testid="detail-hunter-name"
                              className="font-display text-2xl font-bold text-[#F4EFE6] leading-tight mt-0.5"
                            >
                              {activeDossier.name}
                            </h3>
                          </div>

                          {activeSpriteUrl && (
                            <div
                              title={isTr ? 'Oyun İçi Görünüm' : 'In-Game Appearance'}
                              className="w-11 h-12 rounded-lg bg-[#15191E] border border-[#F4EFE6]/20 p-1 flex flex-col items-center justify-center shrink-0"
                            >
                              <img
                                src={activeSpriteUrl}
                                alt={`${activeDossier.name} sprite`}
                                className="w-8 h-9 object-contain"
                                style={{ imageRendering: 'pixelated' }}
                                draggable={false}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="relative w-full aspect-[3/4] md:min-h-[380px] rounded-xl overflow-hidden border border-[#F4EFE6]/16 bg-gradient-to-b from-[#20262D] to-[#15191E] flex items-center justify-center">
                        {activeShowcaseSrc && !imgFailed[activePlayableId] ? (
                          <img
                            src={activeShowcaseSrc}
                            alt={activeDossier.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImgFailed((prev) => ({ ...prev, [activePlayableId]: true }))
                            }
                            className="w-full h-full object-cover object-top"
                            draggable={false}
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
                            {activeSpriteUrl ? (
                              <img
                                src={activeSpriteUrl}
                                alt={activeDossier.name}
                                className="w-28 h-36 object-contain"
                                style={{ imageRendering: 'pixelated' }}
                                draggable={false}
                              />
                            ) : (
                              <UserCheck className="w-14 h-14 text-[#FFC461]" />
                            )}
                            <span className="font-display text-2xl font-bold text-[#F4EFE6]">
                              {activeDossier.name}
                            </span>
                          </div>
                        )}

                        {/* Bottom contrast scrim with character identity & in-game sprite inset */}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#15191E]/95 via-[#15191E]/75 to-transparent pt-12 pb-3 px-3.5 flex items-end justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#FFC461] truncate">
                              {isTr ? activeDossier.codenameTr : activeDossier.codenameEn}
                            </div>
                            <h3
                              data-testid="detail-hunter-name"
                              className="font-display text-3xl font-bold text-[#F4EFE6] leading-none mt-0.5"
                            >
                              {activeDossier.name}
                            </h3>
                          </div>

                          {activeSpriteUrl && (
                            <div
                              title={isTr ? 'Oyun İçi Görünüm' : 'In-Game Appearance'}
                              className="w-12 h-14 rounded-lg bg-[#15191E]/90 border border-[#F4EFE6]/20 p-1 flex flex-col items-center justify-center shrink-0"
                            >
                              <img
                                src={activeSpriteUrl}
                                alt={`${activeDossier.name} sprite`}
                                className="w-9 h-10 object-contain"
                                style={{ imageRendering: 'pixelated' }}
                                draggable={false}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Tactical Strengths List beneath portrait on md+ */}
                    <div className="mt-4 pt-3.5 border-t border-[#F4EFE6]/12">
                      <div className="text-xs font-semibold text-[#B6B0A4] mb-1.5">
                        {isTr ? 'Öne Çıkan Güçler' : 'Key Strengths'}
                      </div>
                      <ul className="space-y-1.5 text-xs text-[#F4EFE6]/85">
                        {(isTr ? activeDossier.strengthsTr : activeDossier.strengthsEn).map(
                          (line) => (
                            <li key={line} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#FFC461] shrink-0"
                              />
                              <span>{line}</span>
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  </div>

                  {/* Character Info, Bio, Perk & TL Stat Upgrades */}
                  <div className="md:col-span-7 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#B6B0A4]">
                        <span className="font-semibold text-[#FFC461]">
                          {isTr ? activeDossier.roleTr : activeDossier.roleEn}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isTr ? activeDossier.signatureWeaponTr : activeDossier.signatureWeaponEn}
                        </span>
                        {isAlreadySelected && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#66D9C3]">
                              {isTr ? 'Aktif Seçili Karakter' : 'Currently Selected'}
                            </span>
                          </>
                        )}
                      </div>

                      <p
                        data-testid="detail-hunter-bio"
                        className="mt-2 text-sm text-[#F4EFE6]/90 leading-relaxed"
                      >
                        {isTr ? activeDossier.bioTr : activeDossier.bioEn}
                      </p>

                      {/* Signature Perk Block */}
                      <div className="mt-3.5 pt-3 border-t border-[#F4EFE6]/12">
                        <div className="text-xs font-semibold text-[#B6B0A4]">
                          {isTr ? 'Özel Karakter Avantajı' : 'Signature Trait'}
                        </div>
                        <div className="mt-0.5 font-display text-lg font-bold text-[#FFC461] leading-snug">
                          {isTr ? activeDossier.perkTitleTr : activeDossier.perkTitleEn}
                        </div>
                        <p className="mt-1 text-xs text-[#B6B0A4] leading-relaxed">
                          {isTr ? activeDossier.perkDetailTr : activeDossier.perkDetailEn}
                        </p>
                      </div>

                      {/* Interactive TL Character Stat Upgrades */}
                      <div
                        className="mt-4 pt-3.5 border-t border-[#F4EFE6]/12"
                        data-testid="character-tl-upgrades-section"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#B6B0A4] mb-2">
                          <span className="text-[#F4EFE6]">
                            {isTr ? 'Özellikleri TL ile Geliştir' : 'Upgrade Character Stats (TL)'}
                          </span>
                          <span className="font-mono-num tabular-nums text-[#66D9C3]">
                            {isTr
                              ? `Toplam Sv.${activeTotalUpgradeLv}/${MAX_HUNTER_STAT_LEVEL * 4}`
                              : `Total Lv.${activeTotalUpgradeLv}/${MAX_HUNTER_STAT_LEVEL * 4}`}
                          </span>
                        </div>

                        {feedback && (
                          <div
                            role="status"
                            data-testid="character-upgrade-feedback"
                            className={`mb-2.5 px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 ${
                              feedback.kind === 'success'
                                ? 'bg-[#66D9C3]/15 border-[#66D9C3]/55 text-[#F4EFE6]'
                                : 'bg-[#FF7465]/15 border-[#FF7465]/60 text-[#F4EFE6]'
                            }`}
                          >
                            <span>{feedback.text}</span>
                            {feedback.kind === 'error' && tlBalance < 35 && (
                              <button
                                type="button"
                                onClick={onOpenMarketExchange}
                                className="underline text-[#FFC461] hover:text-[#FFD07A] shrink-0 cursor-pointer"
                              >
                                {isTr ? 'TL Al' : 'Buy TL'}
                              </button>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {HUNTER_STAT_UPGRADE_SPECS.map((spec) => {
                            const lv = activeLevels[spec.key] ?? 0;
                            const isMax = lv >= MAX_HUNTER_STAT_LEVEL;
                            const priceTl = getHunterStatUpgradePriceTl(spec.key, lv);
                            const canAfford = !isMax && tlBalance >= priceTl;

                            const currentValue =
                              spec.key === 'hp'
                                ? activeStats.maxHp
                                : spec.key === 'shield'
                                  ? activeStats.maxShield
                                  : spec.key === 'speed'
                                    ? activeStats.moveSpeed
                                    : activeStats.damage;

                            const bonusValue =
                              spec.key === 'hp'
                                ? activeBonus.hpBonus
                                : spec.key === 'shield'
                                  ? activeBonus.shieldBonus
                                  : spec.key === 'speed'
                                    ? activeBonus.speedBonus
                                    : activeBonus.damageBonus;

                            const baseVal =
                              spec.key === 'hp'
                                ? activeBaseStats.maxHp
                                : spec.key === 'shield'
                                  ? activeBaseStats.maxShield
                                  : spec.key === 'speed'
                                    ? activeBaseStats.moveSpeed
                                    : activeBaseStats.damage;

                            const barClass =
                              spec.key === 'hp'
                                ? 'bg-[#FF7465]'
                                : spec.key === 'shield'
                                  ? 'bg-[#66D9C3]'
                                  : spec.key === 'speed'
                                    ? 'bg-[#66D9C3]'
                                    : 'bg-[#FFC461]';

                            const IconComp =
                              spec.key === 'hp'
                                ? Heart
                                : spec.key === 'shield'
                                  ? Shield
                                  : spec.key === 'speed'
                                    ? Zap
                                    : Crosshair;

                            const label = isTr ? spec.labelTr : spec.labelEn;

                            return (
                              <div
                                key={spec.key}
                                data-testid={`hunter-stat-card-${spec.key}`}
                                className="rounded-lg p-3 bg-[#20262D] border border-[#F4EFE6]/12 flex flex-col justify-between gap-2.5"
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4EFE6] truncate">
                                      <IconComp className="w-3.5 h-3.5 text-[#FFC461] shrink-0" />
                                      <span className="truncate">{label}</span>
                                    </span>
                                    <span className="font-mono-num tabular-nums text-xs font-bold text-[#B6B0A4] shrink-0">
                                      {isTr ? `Sv.${lv}/${MAX_HUNTER_STAT_LEVEL}` : `Lv.${lv}/${MAX_HUNTER_STAT_LEVEL}`}
                                    </span>
                                  </div>

                                  <div className="mt-1 flex items-baseline justify-between gap-2">
                                    <div className="font-mono-num tabular-nums text-base font-bold text-[#F4EFE6]">
                                      {currentValue}
                                      {bonusValue > 0 && (
                                        <span className="ml-1.5 text-xs font-semibold text-[#66D9C3]">
                                          (+{bonusValue})
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-xs text-[#B6B0A4] font-mono-num tabular-nums">
                                      {isTr ? `Temel ${baseVal}` : `Base ${baseVal}`}
                                    </span>
                                  </div>

                                  <div className="mt-1.5 h-1.5 w-full bg-[#15191E] rounded-full overflow-hidden">
                                    <div
                                      className={`h-full origin-left ${barClass} transition-transform`}
                                      style={{
                                        transform: `scaleX(${Math.max(0.06, lv / MAX_HUNTER_STAT_LEVEL).toFixed(3)})`,
                                      }}
                                    />
                                  </div>
                                </div>

                                <HoldRepeatButton
                                  type="button"
                                  data-testid={`upgrade-hunter-stat-${spec.key}`}
                                  disabled={isMax || !canAfford}
                                  onTrigger={() => handleUpgradeStatClick(spec.key, label)}
                                  className={`min-h-[44px] w-full px-3 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center justify-between gap-1.5 whitespace-nowrap transition-all ${
                                    isMax
                                      ? 'bg-[#66D9C3]/15 border-[#66D9C3]/50 text-[#66D9C3] cursor-default'
                                      : canAfford
                                        ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                                        : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1 truncate">
                                    <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>
                                      {isMax
                                        ? isTr
                                          ? 'Maksimum'
                                          : 'Maxed'
                                        : `+${spec.perLevelGain}`}
                                    </span>
                                  </span>
                                  {!isMax && (
                                    <span className="font-mono-num tabular-nums text-xs shrink-0">
                                      {formatTl(priceTl)}
                                    </span>
                                  )}
                                </HoldRepeatButton>
                              </div>
                            );
                          })}
                        </div>
                        <p className="mt-2.5 text-xs text-[#B6B0A4]">
                          {isTr
                            ? 'İpucu: Geliştir butonuna basılı tutarak arka arkaya hızlı seviye atlayabilirsin. Geliştirmeler kalıcıdır.'
                            : 'Tip: Hold down any upgrade button to accelerate consecutive upgrades. All upgrades are permanent.'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Action Row */}
                <div className="pt-4 border-t border-[#F4EFE6]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#B6B0A4] leading-snug">
                    <span className="font-semibold text-[#F4EFE6]">
                      {isTr ? 'Oyun Tarzı:' : 'Playstyle:'}
                    </span>{' '}
                    {isTr ? activeDossier.playstyleTr : activeDossier.playstyleEn}
                  </div>

                  <button
                    type="button"
                    data-testid="confirm-select-hunter-btn"
                    onClick={handleConfirmSelection}
                    className={`min-h-[48px] px-6 py-2.5 rounded-lg font-display text-lg font-bold tracking-wider uppercase border inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-[0.98] ${
                      isAlreadySelected
                        ? 'bg-[#20262D] hover:bg-[#2B333D] border-[#66D9C3] text-[#66D9C3]'
                        : 'bg-[#FFC461] hover:bg-[#FFD07A] border-[#FFE0A3] text-[#15191E] shadow-[0_8px_20px_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      {isAlreadySelected
                        ? isTr
                          ? `${activeDossier.name} Seçili · Devam Et`
                          : `${activeDossier.name} Selected · Continue`
                        : isTr
                          ? `${activeDossier.name} Karakterini Seç`
                          : `Select ${activeDossier.name}`}
                    </span>
                  </button>
                </div>
              </>
            ) : (
              /* Upcoming Locked Character Preview View */
              <div className="flex-1 flex flex-col justify-between gap-6">
                <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8 rounded-xl border border-dashed border-[#F4EFE6]/20 bg-[#20262D]">
                  <div className="w-20 h-20 rounded-full bg-[#15191E] border border-[#FFC461]/40 flex items-center justify-center text-[#FFC461] mb-4">
                    <Lock className="w-9 h-9" />
                  </div>
                  <div className="text-xs font-semibold text-[#FFC461]">
                    {isTr ? 'Geliştirme Aşamasında · Yakında' : 'In Development · Coming Soon'}
                  </div>
                  <h3 className="mt-1 font-display text-3xl font-bold text-[#F4EFE6]">
                    {inspectTarget.kind === 'upcoming'
                      ? isTr
                        ? inspectTarget.teaser.codenameTr
                        : inspectTarget.teaser.codenameEn
                      : ''}
                  </h3>
                  <div className="mt-1 text-sm font-medium text-[#B6B0A4]">
                    {inspectTarget.kind === 'upcoming'
                      ? isTr
                        ? inspectTarget.teaser.roleTr
                        : inspectTarget.teaser.roleEn
                      : ''}
                  </div>
                  <p className="mt-4 max-w-md text-sm text-[#F4EFE6]/85 leading-relaxed">
                    {inspectTarget.kind === 'upcoming'
                      ? isTr
                        ? inspectTarget.teaser.teaserTr
                        : inspectTarget.teaser.teaserEn
                      : ''}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#B6B0A4]">
                    <span className="inline-flex items-center gap-1.5">
                      <Crosshair className="w-3.5 h-3.5 text-[#FFC461]" />
                      {isTr ? 'Özel Silah Ustası' : 'Unique Weapon Mastery'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#66D9C3]" />
                      {isTr ? 'Yeni Pasif Yetenekler' : 'New Passive Abilities'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#FFC461]" />
                      {isTr ? 'Yakında Güncellemeyle Geliyor' : 'Arriving in Future Updates'}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F4EFE6]/12 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#B6B0A4]">
                    {isTr
                      ? `Şimdilik mevcut ${PLAYABLE_HUNTER_ORDER.length} zombi avcısından birini seçerek hemen oyuna başlayabilirsin.`
                      : `Select any of the ${PLAYABLE_HUNTER_ORDER.length} playable zombie hunters right now to jump into the fight.`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectTarget({ kind: 'playable', id: selectedHunter })}
                    className="min-h-[44px] px-5 py-2 rounded-lg bg-[#20262D] hover:bg-[#2B333D] border border-[#F4EFE6]/20 text-[#F4EFE6] font-display text-base font-bold tracking-wider uppercase cursor-pointer transition-colors whitespace-nowrap"
                  >
                    {isTr ? 'Mevcut Karakterlere Dön' : 'Back to Playable Hunters'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
