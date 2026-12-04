import React, { useEffect, useState } from 'react';
import { Check, Clock, Crosshair, Lock, Shield, UserCheck, X, Zap } from 'lucide-react';
import { HUNTER_SHOWCASE_IMAGES } from '../game/hunterMedia';
import {
  HUNTER_DOSSIERS,
  PLAYABLE_HUNTER_ORDER,
  UPCOMING_HUNTER_TEASERS,
  getHunterBaseStats,
  type UpcomingHunterTeaser,
} from '../game/hunters';
import type { GameLanguage } from '../game/settings';
import type { HunterId } from '../game/types';

interface CharacterSelectModalProps {
  selectedHunter: HunterId;
  portraits: Record<HunterId, string | null>;
  language: GameLanguage;
  onSelectHunter: (hunterId: HunterId) => void;
  onClose: () => void;
}

type InspectTarget =
  | { kind: 'playable'; id: HunterId }
  | { kind: 'upcoming'; teaser: UpcomingHunterTeaser };

export function CharacterSelectModal({
  selectedHunter,
  portraits,
  language,
  onSelectHunter,
  onClose,
}: CharacterSelectModalProps) {
  const isTr = language === 'tr';
  const [inspectTarget, setInspectTarget] = useState<InspectTarget>({
    kind: 'playable',
    id: selectedHunter,
  });
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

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
  const activeStats = activePlayableId ? getHunterBaseStats(activePlayableId) : null;
  const activeShowcaseSrc = activePlayableId ? HUNTER_SHOWCASE_IMAGES[activePlayableId] : null;
  const activeSpriteUrl = activePlayableId ? portraits[activePlayableId] : null;
  const isAlreadySelected = activePlayableId === selectedHunter;

  const handleConfirmSelection = () => {
    if (!activePlayableId) return;
    onSelectHunter(activePlayableId);
    onClose();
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
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#101316] border-b border-[#2b2722] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#c4b49a] flex items-center gap-2">
              <span>{isTr ? 'Avcı Kadrosu' : 'Hunter Roster'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#f09e54]">
                {isTr ? 'Yeni karakterler yakında eklenecek' : 'New characters coming soon'}
              </span>
            </div>
            <h2
              id="character-select-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f6eedb] leading-tight mt-0.5 text-balance"
            >
              {isTr ? 'Karakter Seçimi' : 'Character Selection'}
            </h2>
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

                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`roster-hunter-${id}`}
                        aria-pressed={isFocused}
                        onClick={() => setInspectTarget({ kind: 'playable', id })}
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
                          <div className="mt-0.5 text-[11px] text-[#9e9483] truncate">
                            {isTr ? dossier.signatureWeaponTr : dossier.signatureWeaponEn}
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
                        onClick={() => setInspectTarget({ kind: 'upcoming', teaser })}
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

          {/* Right Column: Detailed Full-Body Appearance + Character Dossier & Combat Stats */}
          <section
            className="lg:col-span-8 lg:overflow-y-auto p-4 sm:p-6 flex flex-col justify-between gap-5 bg-[#15181c]"
            data-testid="character-detail-panel"
          >
            {activeDossier && activeStats && activePlayableId ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                  {/* Detailed Character Visual Showcase */}
                  <div className="md:col-span-5 flex flex-col">
                    <div className="relative w-full aspect-[3/4] md:h-full md:aspect-auto md:min-h-[380px] rounded-md overflow-hidden border border-[#3e372e] bg-gradient-to-b from-[#1e2227] to-[#0d0f12] flex items-center justify-center">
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
                  </div>

                  {/* Character Info, Bio, Perk & Numerical Stats */}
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
                        className="mt-2.5 text-sm text-[#ddd4c3] leading-relaxed"
                      >
                        {isTr ? activeDossier.bioTr : activeDossier.bioEn}
                      </p>

                      {/* Signature Perk Block */}
                      <div className="mt-4 pt-3.5 border-t border-[#2a2722]">
                        <div className="text-xs font-semibold text-[#a89e8c]">
                          {isTr ? 'Özel Karakter Avantajı' : 'Signature Trait'}
                        </div>
                        <div className="mt-1 font-display text-lg font-bold text-[#f7d07a] leading-snug">
                          {isTr ? activeDossier.perkTitleTr : activeDossier.perkTitleEn}
                        </div>
                        <p className="mt-1 text-xs sm:text-sm text-[#c7beae] leading-relaxed">
                          {isTr ? activeDossier.perkDetailTr : activeDossier.perkDetailEn}
                        </p>
                      </div>

                      {/* Core Combat Stats (Real Computed Base Stats) */}
                      <div className="mt-4 pt-3.5 border-t border-[#2a2722]">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#a89e8c] mb-2.5">
                          <span>{isTr ? 'Temel Savaş Değerleri' : 'Base Combat Stats'}</span>
                          <span className="font-mono-num text-[#9a907f]">
                            {isTr ? 'Geliştirme Öncesi' : 'Base Level 1'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                          <StatMeter
                            label={isTr ? 'Başlangıç Canı' : 'Starting HP'}
                            value={`${activeStats.maxHp}`}
                            ratio={activeStats.maxHp / 140}
                            barClass="bg-[#d94d4d]"
                          />
                          <StatMeter
                            label={isTr ? 'Başlangıç Kalkanı' : 'Starting Shield'}
                            value={`${activeStats.maxShield}`}
                            ratio={activeStats.maxShield / 60}
                            barClass="bg-[#4fa3e3]"
                          />
                          <StatMeter
                            label={isTr ? 'Hareket Hızı' : 'Move Speed'}
                            value={`${activeStats.moveSpeed}`}
                            ratio={activeStats.moveSpeed / 250}
                            barClass="bg-[#49c98d]"
                          />
                          <StatMeter
                            label={isTr ? 'Temel Hasar' : 'Base Damage'}
                            value={`${activeStats.damage}`}
                            ratio={activeStats.damage / 36}
                            barClass="bg-[#f09e54]"
                          />
                        </div>
                      </div>

                      {/* Tactical Strengths List */}
                      <div className="mt-4 pt-3.5 border-t border-[#2a2722]">
                        <div className="text-xs font-semibold text-[#a89e8c] mb-1.5">
                          {isTr ? 'Öne Çıkan Güçler' : 'Key Strengths'}
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-[#d9d0bf]">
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

function StatMeter({
  label,
  value,
  ratio,
  barClass,
}: {
  label: string;
  value: string;
  ratio: number;
  barClass: string;
}) {
  const clamped = Math.max(0.08, Math.min(1, ratio));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-[#c7beae] truncate">{label}</span>
        <span className="font-mono-num tabular-nums font-bold text-[#f6eedb] shrink-0">
          {value}
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full bg-[#24282d] rounded-[1px] overflow-hidden">
        <div
          className={`h-full origin-left ${barClass}`}
          style={{ transform: `scaleX(${clamped.toFixed(3)})` }}
        />
      </div>
    </div>
  );
}
