import React, { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Clock,
  Coins,
  Crosshair,
  Heart,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#090b0e]/92 backdrop-blur-[3px] pointer-events-auto"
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
      <div className="w-full max-w-5xl max-h-[94vh] flex flex-col bg-[#14171a] border border-[#4a4236] rounded-lg shadow-[0_24px_64px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-[#101316] border-b border-[#2b2722] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#c4b49a] flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{isTr ? 'Avcı Kadrosu' : 'Hunter Roster'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#f09e54]">
                {isTr ? 'Özellikleri TL ile geliştir' : 'Upgrade stats with TL'}
              </span>
            </div>
            <h2
              id="character-select-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f6eedb] leading-tight mt-0.5 text-balance"
            >
              {isTr ? 'Karakter Seçimi' : 'Character Selection'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              data-testid="character-modal-tl-balance"
              className="px-2.5 sm:px-3 py-1.5 rounded-md bg-[#12261f] border border-[#3d9c7a] flex items-center gap-2"
            >
              <div className="text-right leading-tight">
                <div className="text-[10px] font-semibold text-[#8edec0]">
                  {isTr ? 'TL Bakiye' : 'TL Balance'}
                </div>
                <div className="font-mono-num tabular-nums text-sm sm:text-base font-bold text-[#70f2bc]">
                  {formatTl(tlBalance)}
                </div>
              </div>
              <button
                type="button"
                data-testid="character-open-tl-exchange-btn"
                onClick={onOpenMarketExchange}
                className="min-h-[30px] px-2.5 py-1 rounded bg-[#2c2312] hover:bg-[#3d3018] border border-[#d6a74a] text-[11px] font-display font-bold uppercase tracking-wider text-[#ffe9ad] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Coins className="w-3 h-3 text-[#ffd15c] shrink-0" />
                <span>{isTr ? 'TL Al' : 'Buy TL'}</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="close-character-select-btn"
              onClick={onClose}
              aria-label={isTr ? 'Kapat' : 'Close'}
              className="w-10 h-10 rounded-md bg-[#1e2328] hover:bg-[#2a3138] border border-[#4a4236] text-[#e5dccb] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Responsive Split */}
        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Playable Roster + Upcoming Characters Notice */}
          <aside className="lg:col-span-4 lg:overflow-y-auto bg-[#111417] border-b lg:border-b-0 lg:border-r border-[#2a2722] p-4 sm:p-5 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-5">
              {/* Playable Hunters Section */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#a89d8b] mb-2.5">
                  <span>{isTr ? 'Oynanabilir Karakterler' : 'Playable Hunters'}</span>
                  <span className="font-mono-num tabular-nums text-[#d8cbb6]">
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
                        className={`min-h-[68px] w-full text-left rounded-md p-2.5 border flex items-center gap-3 transition-all cursor-pointer ${
                          isFocused
                            ? 'bg-[#21262c] border-[#f09e54] shadow-[0_6px_18px_rgba(0,0,0,0.45)]'
                            : 'bg-[#171b1f] border-[#2e2b26] hover:border-[#595043] hover:bg-[#1c2126]'
                        }`}
                      >
                        <div className="w-12 h-14 rounded bg-[#0d1013] border border-[#3a342c] overflow-hidden shrink-0 flex items-center justify-center">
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
                            <span className="font-display text-lg font-bold text-[#d4a359]">
                              {dossier.name[0]}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-lg font-bold text-[#f6eedb] leading-none truncate">
                              {dossier.name}
                            </span>
                            {isEquipped && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#62e6bc] shrink-0">
                                <Check className="w-3.5 h-3.5" />
                                <span>{isTr ? 'Seçili' : 'Active'}</span>
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-xs text-[#d6a95c] truncate">
                            {isTr ? dossier.roleTr : dossier.roleEn}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#9e9483] flex items-center gap-1.5 truncate">
                            <span className="truncate">
                              {isTr ? dossier.signatureWeaponTr : dossier.signatureWeaponEn}
                            </span>
                            {totalLv > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num tabular-nums font-semibold text-[#70f2bc] shrink-0">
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
              <div className="pt-4 border-t border-[#262420]" data-testid="upcoming-characters-section">
                <div className="flex items-center justify-between text-xs font-semibold text-[#a89d8b] mb-2">
                  <span>{isTr ? 'Yakında Gelecek Karakterler' : 'Upcoming Characters'}</span>
                  <span className="inline-flex items-center gap-1 text-[#f09e54]">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{isTr ? 'Yakında' : 'Soon'}</span>
                  </span>
                </div>

                <p className="text-xs text-[#9c9282] leading-relaxed mb-2.5">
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
                        className={`min-h-[58px] w-full text-left rounded-md p-2.5 border border-dashed flex items-center gap-3 transition-colors cursor-pointer ${
                          isFocused
                            ? 'bg-[#1c2026] border-[#a88954]'
                            : 'bg-[#14171b] border-[#32302b] hover:border-[#575044] hover:bg-[#181c21]'
                        }`}
                      >
                        <div className="w-10 h-11 rounded bg-[#0e1114] border border-[#2c2a26] flex items-center justify-center text-[#8a7f6d] shrink-0">
                          <Lock className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-base font-bold text-[#c7beae] leading-tight truncate">
                            {isTr ? teaser.codenameTr : teaser.codenameEn}
                          </div>
                          <div className="text-[11px] text-[#8d8475] truncate mt-0.5">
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
            className="lg:col-span-8 lg:overflow-y-auto p-4 sm:p-6 flex flex-col justify-between gap-5 bg-[#15181c]"
            data-testid="character-detail-panel"
          >
            {activeDossier && activeStats && activeBaseStats && activeLevels && activeBonus && activePlayableId ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  {/* Detailed Character Visual Showcase */}
                  <div className="md:col-span-5 flex flex-col">
                    <div className="relative w-full aspect-[3/4] md:min-h-[380px] rounded-md overflow-hidden border border-[#3e372e] bg-gradient-to-b from-[#1e2227] to-[#0d0f12] flex items-center justify-center">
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
                            <UserCheck className="w-14 h-14 text-[#d4a359]" />
                          )}
                          <span className="font-display text-2xl font-bold text-[#f6eedb]">
                            {activeDossier.name}
                          </span>
                        </div>
                      )}

                      {/* Bottom contrast scrim with character identity & in-game sprite inset */}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#090b0d]/95 via-[#090b0d]/70 to-transparent pt-12 pb-3 px-3.5 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#e0c89a] truncate">
                            {isTr ? activeDossier.codenameTr : activeDossier.codenameEn}
                          </div>
                          <h3
                            data-testid="detail-hunter-name"
                            className="font-display text-3xl font-bold text-[#faf4e8] leading-none mt-0.5"
                          >
                            {activeDossier.name}
                          </h3>
                        </div>

                        {activeSpriteUrl && (
                          <div
                            title={isTr ? 'Oyun İçi Görünüm' : 'In-Game Appearance'}
                            className="w-12 h-14 rounded bg-[#101316]/90 border border-[#52483b] p-1 flex flex-col items-center justify-center shrink-0"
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

                    {/* Tactical Strengths List beneath portrait on md+ */}
                    <div className="mt-4 pt-3.5 border-t border-[#2a2722]">
                      <div className="text-xs font-semibold text-[#a89e8c] mb-1.5">
                        {isTr ? 'Öne Çıkan Güçler' : 'Key Strengths'}
                      </div>
                      <ul className="space-y-1.5 text-xs text-[#d9d0bf]">
                        {(isTr ? activeDossier.strengthsTr : activeDossier.strengthsEn).map(
                          (line) => (
                            <li key={line} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#e8a948] shrink-0"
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
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#b8ae9c]">
                        <span className="font-semibold text-[#f2be6b]">
                          {isTr ? activeDossier.roleTr : activeDossier.roleEn}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isTr ? activeDossier.signatureWeaponTr : activeDossier.signatureWeaponEn}
                        </span>
                        {isAlreadySelected && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#62e6bc]">
                              {isTr ? 'Aktif Seçili Karakter' : 'Currently Selected'}
                            </span>
                          </>
                        )}
                      </div>

                      <p
                        data-testid="detail-hunter-bio"
                        className="mt-2 text-sm text-[#ddd4c3] leading-relaxed"
                      >
                        {isTr ? activeDossier.bioTr : activeDossier.bioEn}
                      </p>

                      {/* Signature Perk Block */}
                      <div className="mt-3.5 pt-3 border-t border-[#2a2722]">
                        <div className="text-xs font-semibold text-[#a89e8c]">
                          {isTr ? 'Özel Karakter Avantajı' : 'Signature Trait'}
                        </div>
                        <div className="mt-0.5 font-display text-lg font-bold text-[#f7d07a] leading-snug">
                          {isTr ? activeDossier.perkTitleTr : activeDossier.perkTitleEn}
                        </div>
                        <p className="mt-1 text-xs text-[#c7beae] leading-relaxed">
                          {isTr ? activeDossier.perkDetailTr : activeDossier.perkDetailEn}
                        </p>
                      </div>

                      {/* Interactive TL Character Stat Upgrades */}
                      <div
                        className="mt-4 pt-3.5 border-t border-[#2a2722]"
                        data-testid="character-tl-upgrades-section"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#a89e8c] mb-2">
                          <span className="text-[#f2e8d8]">
                            {isTr ? 'Özellikleri TL ile Geliştir' : 'Upgrade Character Stats (TL)'}
                          </span>
                          <span className="font-mono-num tabular-nums text-[#70f2bc]">
                            {isTr
                              ? `Toplam Sv.${activeTotalUpgradeLv}/${MAX_HUNTER_STAT_LEVEL * 4}`
                              : `Total Lv.${activeTotalUpgradeLv}/${MAX_HUNTER_STAT_LEVEL * 4}`}
                          </span>
                        </div>

                        {feedback && (
                          <div
                            role="status"
                            data-testid="character-upgrade-feedback"
                            className={`mb-2.5 px-3 py-1.5 rounded-md border text-xs font-semibold flex items-center justify-between gap-2 ${
                              feedback.kind === 'success'
                                ? 'bg-[#112920] border-[#42c994] text-[#c7ffe8]'
                                : 'bg-[#2c1515] border-[#c44d43] text-[#ffd4ce]'
                            }`}
                          >
                            <span>{feedback.text}</span>
                            {feedback.kind === 'error' && tlBalance < 35 && (
                              <button
                                type="button"
                                onClick={onOpenMarketExchange}
                                className="underline text-[#ffe49e] hover:text-white shrink-0 cursor-pointer"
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
                                ? 'bg-[#d94d4d]'
                                : spec.key === 'shield'
                                  ? 'bg-[#4fa3e3]'
                                  : spec.key === 'speed'
                                    ? 'bg-[#49c98d]'
                                    : 'bg-[#f09e54]';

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
                                className="rounded-md p-2.5 bg-[#101316] border border-[#2f2c26] flex flex-col justify-between gap-2"
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#e6dccb] truncate">
                                      <IconComp className="w-3.5 h-3.5 text-[#e8b454] shrink-0" />
                                      <span className="truncate">{label}</span>
                                    </span>
                                    <span className="font-mono-num tabular-nums text-[11px] font-bold text-[#a89d8b] shrink-0">
                                      {isTr ? `Sv.${lv}/${MAX_HUNTER_STAT_LEVEL}` : `Lv.${lv}/${MAX_HUNTER_STAT_LEVEL}`}
                                    </span>
                                  </div>

                                  <div className="mt-1 flex items-baseline justify-between gap-2">
                                    <div className="font-mono-num tabular-nums text-base font-bold text-[#faf4e8]">
                                      {currentValue}
                                      {bonusValue > 0 && (
                                        <span className="ml-1.5 text-xs font-semibold text-[#70f2bc]">
                                          (+{bonusValue})
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[11px] text-[#9e9483] font-mono-num tabular-nums">
                                      {isTr ? `Temel ${baseVal}` : `Base ${baseVal}`}
                                    </span>
                                  </div>

                                  <div className="mt-1.5 h-1.5 w-full bg-[#24282d] rounded-[1px] overflow-hidden">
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
                                  className={`min-h-[34px] w-full px-2.5 py-1 rounded font-display text-xs sm:text-sm font-bold tracking-wider uppercase border inline-flex items-center justify-between gap-1.5 whitespace-nowrap transition-all ${
                                    isMax
                                      ? 'bg-[#172821] border-[#387c62] text-[#7be8be] cursor-default'
                                      : canAfford
                                        ? 'bg-[#193b2e] hover:bg-[#224f3e] active:scale-[0.98] border-[#52d6a3] text-[#e8fff6] cursor-pointer'
                                        : 'bg-[#1a1d21] border-[#33302a] text-[#837a6d] cursor-not-allowed'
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
                        <p className="mt-2 text-[11px] text-[#8f8678]">
                          {isTr
                            ? 'İpucu: Geliştir butonuna basılı tutarak arka arkaya hızlı seviye atlayabilirsin. Geliştirmeler kalıcıdır.'
                            : 'Tip: Hold down any upgrade button to accelerate consecutive upgrades. All upgrades are permanent.'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Action Row */}
                <div className="pt-4 border-t border-[#2b2722] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#a89e8c] leading-snug">
                    <span className="font-semibold text-[#d9ccb4]">
                      {isTr ? 'Oyun Tarzı:' : 'Playstyle:'}
                    </span>{' '}
                    {isTr ? activeDossier.playstyleTr : activeDossier.playstyleEn}
                  </div>

                  <button
                    type="button"
                    data-testid="confirm-select-hunter-btn"
                    onClick={handleConfirmSelection}
                    className={`min-h-[46px] px-6 py-2.5 rounded-md font-display text-lg font-bold tracking-wider uppercase border inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-[0.98] ${
                      isAlreadySelected
                        ? 'bg-[#1c6b50] hover:bg-[#238261] border-[#64e8bb] text-[#ecfff8]'
                        : 'bg-[#c95628] hover:bg-[#db6432] border-[#f09e54] text-[#fff6ea] shadow-[0_8px_20px_rgba(0,0,0,0.55)]'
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
                <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8 rounded-md border border-dashed border-[#3d3932] bg-[#111417]">
                  <div className="w-20 h-20 rounded-full bg-[#1a1e23] border border-[#4a4236] flex items-center justify-center text-[#e8b454] mb-4">
                    <Lock className="w-9 h-9" />
                  </div>
                  <div className="text-xs font-semibold text-[#f09e54]">
                    {isTr ? 'Geliştirme Aşamasında · Yakında' : 'In Development · Coming Soon'}
                  </div>
                  <h3 className="mt-1 font-display text-3xl font-bold text-[#f6eedb]">
                    {inspectTarget.kind === 'upcoming'
                      ? isTr
                        ? inspectTarget.teaser.codenameTr
                        : inspectTarget.teaser.codenameEn
                      : ''}
                  </h3>
                  <div className="mt-1 text-sm font-medium text-[#b5aa98]">
                    {inspectTarget.kind === 'upcoming'
                      ? isTr
                        ? inspectTarget.teaser.roleTr
                        : inspectTarget.teaser.roleEn
                      : ''}
                  </div>
                  <p className="mt-4 max-w-md text-sm text-[#cfc6b6] leading-relaxed">
                    {inspectTarget.kind === 'upcoming'
                      ? isTr
                        ? inspectTarget.teaser.teaserTr
                        : inspectTarget.teaser.teaserEn
                      : ''}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#9c9282]">
                    <span className="inline-flex items-center gap-1.5">
                      <Crosshair className="w-3.5 h-3.5 text-[#f09e54]" />
                      {isTr ? 'Özel Silah Ustası' : 'Unique Weapon Mastery'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#62e6bc]" />
                      {isTr ? 'Yeni Pasif Yetenekler' : 'New Passive Abilities'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#ffd15c]" />
                      {isTr ? 'Yakında Güncellemeyle Geliyor' : 'Arriving in Future Updates'}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#2b2722] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#a89e8c]">
                    {isTr
                      ? `Şimdilik mevcut ${PLAYABLE_HUNTER_ORDER.length} zombi avcısından birini seçerek hemen oyuna başlayabilirsin.`
                      : `Select any of the ${PLAYABLE_HUNTER_ORDER.length} playable zombie hunters right now to jump into the fight.`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectTarget({ kind: 'playable', id: selectedHunter })}
                    className="min-h-[42px] px-5 py-2 rounded-md bg-[#23282e] hover:bg-[#2f363e] border border-[#5a5042] text-[#f5edd8] font-display text-base font-bold tracking-wider uppercase cursor-pointer transition-colors whitespace-nowrap"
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
