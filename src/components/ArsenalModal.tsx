import React, { useEffect, useState } from 'react';
import { Bot, Check, Crosshair, Eye, Flame, Lock, Shield, Sparkles, Users, Wrench, X, Zap } from 'lucide-react';
import {
  MAX_OUTFIT_UPGRADE_LEVEL,
  MAX_WEAPON_UPGRADE_LEVEL,
  OUTFIT_MAP,
  OUTFITS_CATALOG,
  WEAPON_MAP,
  WEAPONS_CATALOG,
  canAffordOutfitUpgrade,
  canAffordWeaponAction,
  computeOutfitStats,
  computeWeaponCombatStats,
  getOutfitUpgradeCost,
  getWeaponUpgradeCost,
  isOutfitUnlocked,
  isWeaponUnlocked,
  type OutfitId,
  type OutfitLevelsMap,
  type WeaponId,
  type WeaponLevelsMap,
} from '../game/arsenal';
import { HUNTER_DOSSIERS, PLAYABLE_HUNTER_ORDER } from '../game/hunters';
import type { GameLanguage } from '../game/settings';
import {
  MAX_DRONE_LEVEL,
  computeDroneStats,
  getDroneUpgradeCost,
  type CompanionConfig,
} from '../game/tacticalDefense';
import type { HunterId, UpgradeLevels } from '../game/types';
import {
  WEAPON_ATTACHMENTS,
  WEAPON_ELEMENTS,
  getWeaponAttachmentSpec,
  getWeaponElementSpec,
  type WeaponAttachmentId,
  type WeaponElementId,
  type WeaponModLoadout,
} from '../game/weaponMods';
import {
  WEAPON_EVOLUTIONS,
  isWeaponEvolved,
  type WeaponEvolutionState,
} from '../game/weaponEvolution';
import {
  canActivateDualWield,
  isDualWieldCompatible,
  type DualWieldLoadout,
} from '../game/dualWield';
import { Arsenal3DPreview } from './Arsenal3DPreview';
import { HoldRepeatButton } from './HoldRepeatButton';
import { CoinIcon } from './Icons';

interface ArsenalModalProps {
  coins: number;
  hunterId: HunterId;
  upgrades: UpgradeLevels;
  equippedWeaponId: WeaponId;
  weaponLevels: WeaponLevelsMap;
  equippedOutfitId: OutfitId;
  outfitLevels: OutfitLevelsMap;
  highestLevelReached: number;
  language: GameLanguage;
  initialTab?: 'weapons' | 'outfits' | 'mods';
  allowPurchasing?: boolean;
  weaponModLoadout?: WeaponModLoadout;
  companionConfig?: CompanionConfig;
  weaponEvolutionState?: WeaponEvolutionState;
  dualWieldLoadout?: DualWieldLoadout;
  onAssignSecondaryWeapon?: (id: WeaponId | null) => void;
  onToggleDualWield?: () => void;
  onEquipWeapon: (id: WeaponId) => void;
  onBuyOrUpgradeWeapon: (id: WeaponId) => boolean | void;
  onEquipOutfit: (id: OutfitId) => void;
  onUpgradeOutfit: (id: OutfitId) => boolean | void;
  onSelectElement?: (id: WeaponElementId) => void;
  onSelectAttachment?: (id: WeaponAttachmentId) => void;
  onUpgradeDrone?: () => void;
  onSelectAllyHunter?: (id: HunterId | null) => void;
  onEvolveWeapon?: (id: WeaponId) => void;
  onClose: () => void;
}

export function ArsenalModal({
  coins,
  hunterId,
  upgrades,
  equippedWeaponId,
  weaponLevels,
  equippedOutfitId,
  outfitLevels,
  highestLevelReached,
  language,
  initialTab = 'weapons',
  allowPurchasing = true,
  weaponModLoadout,
  companionConfig,
  weaponEvolutionState,
  dualWieldLoadout,
  onAssignSecondaryWeapon,
  onToggleDualWield,
  onEquipWeapon,
  onBuyOrUpgradeWeapon,
  onEquipOutfit,
  onUpgradeOutfit,
  onSelectElement,
  onSelectAttachment,
  onUpgradeDrone,
  onSelectAllyHunter,
  onEvolveWeapon,
  onClose,
}: ArsenalModalProps) {
  const [tab, setTab] = useState<'weapons' | 'outfits' | 'mods'>(initialTab);
  const [previewWeaponId, setPreviewWeaponId] = useState<WeaponId>(equippedWeaponId);
  const [previewOutfitId, setPreviewOutfitId] = useState<OutfitId>(equippedOutfitId);
  const [previewHunterId, setPreviewHunterId] = useState<HunterId>(hunterId);
  const [inspectHunter3D, setInspectHunter3D] = useState<boolean>(false);
  const isTr = language === 'tr';

  useEffect(() => {
    setPreviewWeaponId(equippedWeaponId);
  }, [equippedWeaponId]);

  useEffect(() => {
    setPreviewOutfitId(equippedOutfitId);
  }, [equippedOutfitId]);

  useEffect(() => {
    setPreviewHunterId(hunterId);
  }, [hunterId]);

  const unlockedWeaponCount = WEAPONS_CATALOG.filter((w) => isWeaponUnlocked(weaponLevels, w.id)).length;
  const unlockedOutfitCount = OUTFITS_CATALOG.filter((o) =>
    isOutfitUnlocked(o.id, highestLevelReached, outfitLevels)
  ).length;

  const previewMode: 'weapon' | 'outfit' | 'hunter' = inspectHunter3D
    ? 'hunter'
    : tab === 'outfits'
      ? 'outfit'
      : 'weapon';
  const activeHunterDossier = HUNTER_DOSSIERS[previewHunterId] ?? HUNTER_DOSSIERS.male;
  const activeWeaponSpec = WEAPON_MAP[previewWeaponId] ?? WEAPONS_CATALOG[0];
  const activeWeaponLv = weaponLevels[activeWeaponSpec.id] ?? 0;
  const activeWeaponUnlocked = isWeaponUnlocked(weaponLevels, activeWeaponSpec.id);
  const activeWeaponEvolved = Boolean(
    weaponEvolutionState && isWeaponEvolved(weaponEvolutionState, activeWeaponSpec.id)
  );
  const activeWeaponStats = computeWeaponCombatStats(
    activeWeaponSpec.id,
    Math.max(1, activeWeaponLv),
    upgrades.weapon,
    false,
    hunterId
  );
  const activeElementSpec = getWeaponElementSpec(weaponModLoadout?.equippedElement ?? 'standard');
  const activeAttachmentSpec = getWeaponAttachmentSpec(weaponModLoadout?.equippedAttachment ?? 'none');

  const activeOutfitSpec = OUTFIT_MAP[previewOutfitId] ?? OUTFITS_CATALOG[0];
  const activeOutfitLv = Math.max(1, outfitLevels[activeOutfitSpec.id] ?? 1);
  const activeOutfitUnlocked = isOutfitUnlocked(
    activeOutfitSpec.id,
    highestLevelReached,
    outfitLevels
  );
  const activeOutfitStats = computeOutfitStats(activeOutfitSpec.id, activeOutfitLv);

  const previewItemName =
    previewMode === 'hunter'
      ? activeHunterDossier.name
      : previewMode === 'weapon'
        ? activeWeaponEvolved
          ? isTr
            ? WEAPON_EVOLUTIONS[activeWeaponSpec.id].evolvedNameTr
            : WEAPON_EVOLUTIONS[activeWeaponSpec.id].evolvedNameEn
          : isTr
            ? activeWeaponSpec.nameTr
            : activeWeaponSpec.nameEn
        : isTr
          ? activeOutfitSpec.nameTr
          : activeOutfitSpec.nameEn;

  const previewMetaLine =
    previewMode === 'hunter'
      ? `${isTr ? activeHunterDossier.roleTr : activeHunterDossier.roleEn} · ${
          isTr ? activeHunterDossier.signatureWeaponTr : activeHunterDossier.signatureWeaponEn
        }`
      : previewMode === 'weapon'
        ? [
            activeWeaponUnlocked
              ? `Lv ${activeWeaponLv}/${MAX_WEAPON_UPGRADE_LEVEL}`
              : isTr
                ? 'Kilitli'
                : 'Locked',
            `${isTr ? 'Hasar' : 'DMG'} ${activeWeaponStats.damage}${activeWeaponStats.pellets > 1 ? `×${activeWeaponStats.pellets}` : ''}`,
            `${(1 / Math.max(0.05, activeWeaponStats.fireInterval)).toFixed(1)}/s`,
            weaponModLoadout?.equippedElement && weaponModLoadout.equippedElement !== 'standard'
              ? isTr
                ? activeElementSpec.nameTr
                : activeElementSpec.nameEn
              : null,
            weaponModLoadout?.equippedAttachment && weaponModLoadout.equippedAttachment !== 'none'
              ? isTr
                ? activeAttachmentSpec.nameTr
                : activeAttachmentSpec.nameEn
              : null,
          ]
            .filter(Boolean)
            .join(' · ')
        : [
            activeOutfitUnlocked
              ? `Lv ${activeOutfitLv}/${MAX_OUTFIT_UPGRADE_LEVEL}`
              : isTr
                ? `Sv ${activeOutfitSpec.unlockLevel}`
                : `Lv ${activeOutfitSpec.unlockLevel}`,
            `+${activeOutfitStats.bonusHp} HP`,
            `+%${Math.round(activeOutfitStats.bonusArmor * 100)} ${isTr ? 'Zırh' : 'Armor'}`,
            `+${activeOutfitStats.bonusShield} SH`,
          ].join(' · ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#15191E]/90 backdrop-blur-[4px] overflow-y-auto pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="arsenal-modal-title"
      data-testid="arsenal-modal"
    >
      <div className="w-full max-w-6xl bg-[#15191E] border border-[#F4EFE6]/16 rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.88)] overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 bg-[#20262D] border-b border-[#F4EFE6]/12 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFC461]">
              {isTr
                ? `Savaşçı Donanımı · Ulaşılan Seviye ${highestLevelReached}`
                : `Warrior Loadout · Highest Level ${highestLevelReached}`}
            </div>
            <h2
              id="arsenal-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#F4EFE6] leading-tight"
            >
              {isTr ? 'Silah Cephaneliği & Kıyafetler' : 'Weapon Arsenal & Outfits'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {allowPurchasing && (
              <div className="flex items-center gap-1.5 bg-[#15191E] border border-[#FFC461]/30 px-3 py-1.5 rounded-lg">
                <CoinIcon className="w-4 h-4 shrink-0" />
                <span
                  className="font-mono-num text-base sm:text-lg font-bold text-[#FFC461]"
                  data-testid="arsenal-coins"
                >
                  {coins}
                </span>
              </div>
            )}
            <button
              type="button"
              data-testid="close-arsenal-btn"
              onClick={onClose}
              aria-label={isTr ? 'Kapat' : 'Close'}
              className="w-11 h-11 rounded-lg bg-[#15191E] hover:bg-[#2B333D] border border-[#F4EFE6]/16 text-[#F4EFE6] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          className="px-4 py-2.5 sm:px-6 bg-[#15191E] border-b border-[#F4EFE6]/12 flex items-center gap-2 shrink-0"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'weapons'}
            data-testid="arsenal-tab-weapons"
            onClick={() => setTab('weapons')}
            className={`min-h-[44px] px-4 py-2 rounded-lg font-display text-base sm:text-lg font-bold tracking-wider uppercase border flex items-center gap-2 transition-colors cursor-pointer ${
              tab === 'weapons'
                ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
            }`}
          >
            <Crosshair className="w-4 h-4 shrink-0" />
            <span>
              {isTr ? 'Silahlar' : 'Weapons'} ({unlockedWeaponCount}/{WEAPONS_CATALOG.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'outfits'}
            data-testid="arsenal-tab-outfits"
            onClick={() => setTab('outfits')}
            className={`min-h-[44px] px-4 py-2 rounded-lg font-display text-base sm:text-lg font-bold tracking-wider uppercase border flex items-center gap-2 transition-colors cursor-pointer ${
              tab === 'outfits'
                ? 'bg-[#20262D] border-[#66D9C3] text-[#66D9C3]'
                : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
            }`}
          >
            <Shield className="w-4 h-4 shrink-0" />
            <span>
              {isTr ? 'Kıyafetler' : 'Outfits'} ({unlockedOutfitCount}/{OUTFITS_CATALOG.length})
            </span>
          </button>

          {weaponModLoadout && companionConfig && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'mods'}
              data-testid="arsenal-tab-mods"
              onClick={() => setTab('mods')}
              className={`min-h-[44px] px-4 py-2 rounded-lg font-display text-base sm:text-lg font-bold tracking-wider uppercase border flex items-center gap-2 transition-colors cursor-pointer ${
                tab === 'mods'
                  ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                  : 'bg-transparent border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
              }`}
            >
              <Wrench className="w-4 h-4 shrink-0" />
              <span>{isTr ? 'Mod & Takım' : 'Mods & Squad'}</span>
            </button>
          )}
        </div>

        {/* Body: Live 3D Showcase + Scrollable Catalog */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Left / Top 3D Live Preview Studio */}
          <aside className="p-3.5 sm:p-4 lg:w-[375px] xl:w-[405px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#F4EFE6]/12 bg-[#12161B]/65 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.1em]">
              <span className={previewMode === 'outfit' ? 'text-[#66D9C3]' : 'text-[#FFC461]'}>
                {previewMode === 'hunter'
                  ? isTr
                    ? '3D Canlı Avcı Modeli'
                    : '3D Live Hunter Model'
                  : previewMode === 'outfit'
                    ? isTr
                      ? '3D Canlı Zırh Önizleme'
                      : '3D Live Outfit Preview'
                    : isTr
                      ? '3D Canlı Silah Önizleme'
                      : '3D Live Weapon Preview'}
              </span>
              <button
                type="button"
                data-testid="arsenal-toggle-hunter-3d"
                onClick={() => {
                  setPreviewHunterId(companionConfig?.allyHunterId ?? hunterId);
                  setInspectHunter3D((prev) => !prev);
                }}
                className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  inspectHunter3D
                    ? 'bg-[#FFC461] border-[#FFE0A3] text-[#15191E]'
                    : 'bg-[#1A2027] border-[#2C343E] text-[#C6CDD5] hover:text-[#F4EFE6]'
                }`}
              >
                {inspectHunter3D
                  ? isTr
                    ? 'Donanıma Dön'
                    : 'Show Gear'
                  : isTr
                    ? 'Avcıyı Gör (3D)'
                    : 'View Hunter'}
              </button>
            </div>

            <Arsenal3DPreview
              mode={previewMode}
              weaponId={activeWeaponSpec.id}
              weaponLevel={Math.max(1, activeWeaponLv)}
              attachmentId={weaponModLoadout?.equippedAttachment ?? 'none'}
              elementId={weaponModLoadout?.equippedElement ?? 'standard'}
              evolved={activeWeaponEvolved}
              outfitId={activeOutfitSpec.id}
              outfitLevel={activeOutfitLv}
              hunterId={activeHunterDossier.id}
              hunterTotalUpgradeLevel={upgrades.weapon + upgrades.health + upgrades.speed + upgrades.shield}
              itemName={previewItemName}
              itemMetaLine={previewMetaLine}
              isEquipped={
                previewMode === 'hunter'
                  ? activeHunterDossier.id === hunterId
                  : previewMode === 'weapon'
                    ? equippedWeaponId === activeWeaponSpec.id
                    : equippedOutfitId === activeOutfitSpec.id
              }
              isLocked={
                previewMode === 'hunter'
                  ? false
                  : previewMode === 'weapon'
                    ? !activeWeaponUnlocked
                    : !activeOutfitUnlocked
              }
              statusLabel={
                previewMode === 'hunter'
                  ? activeHunterDossier.id === hunterId
                    ? isTr
                      ? 'Ana Avcı'
                      : 'Active Hunter'
                    : isTr
                      ? 'Takım Arkadaşı'
                      : 'AI Squadmate'
                  : undefined
              }
              fallbackImageUrl={
                previewMode === 'weapon' ? activeWeaponSpec.imageUrl : activeOutfitSpec.imageUrl
              }
              language={language}
            />

            {/* Compact Live Stat Readout for Inspected Model */}
            <div className="rounded-lg bg-[#1A2027] border border-[#F4EFE6]/10 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#F4EFE6] truncate">{previewItemName}</div>
                {previewMode === 'weapon' && activeWeaponEvolved && (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFC461] shrink-0">
                    {isTr ? 'Efsanevi Evrim' : 'Evolved'}
                  </span>
                )}
                {previewMode === 'hunter' && (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#66D9C3] shrink-0">
                    {isTr ? activeHunterDossier.codenameTr : activeHunterDossier.codenameEn}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#B6B0A4] leading-snug">
                {previewMode === 'hunter'
                  ? isTr
                    ? activeHunterDossier.perkTitleTr
                    : activeHunterDossier.perkTitleEn
                  : previewMode === 'weapon'
                    ? isTr
                      ? activeWeaponSpec.descTr
                      : activeWeaponSpec.descEn
                    : isTr
                      ? activeOutfitSpec.descTr
                      : activeOutfitSpec.descEn}
              </p>

              {previewMode === 'weapon' ? (
                <div className="grid grid-cols-3 gap-1.5 pt-1 text-xs font-mono-num tabular-nums">
                  <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                    <div className="text-[10px] text-[#9BA4AE] uppercase">{isTr ? 'Hasar' : 'DMG'}</div>
                    <div className="font-bold text-[#FFC461]">
                      {activeWeaponStats.damage}
                      {activeWeaponStats.pellets > 1 ? `×${activeWeaponStats.pellets}` : ''}
                    </div>
                  </div>
                  <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                    <div className="text-[10px] text-[#9BA4AE] uppercase">{isTr ? 'Atış' : 'ROF'}</div>
                    <div className="font-bold text-[#66D9C3]">
                      {(1 / Math.max(0.05, activeWeaponStats.fireInterval)).toFixed(1)}/s
                    </div>
                  </div>
                  <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                    <div className="text-[10px] text-[#9BA4AE] uppercase">
                      {activeWeaponStats.splashRadius > 0
                        ? 'AoE'
                        : isTr
                          ? 'Delme'
                          : 'Pierce'}
                    </div>
                    <div className="font-bold text-[#F4EFE6]">
                      {activeWeaponStats.splashRadius > 0
                        ? `${Math.round(activeWeaponStats.splashRadius)}px`
                        : activeWeaponStats.pierce}
                    </div>
                  </div>
                </div>
              ) : previewMode === 'hunter' ? (
                <div className="grid grid-cols-2 gap-1.5 pt-1 text-xs">
                  <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5 min-w-0">
                    <div className="text-[10px] text-[#9BA4AE] uppercase">{isTr ? 'Rol' : 'Role'}</div>
                    <div className="font-bold text-[#FFC461] truncate">
                      {isTr ? activeHunterDossier.roleTr : activeHunterDossier.roleEn}
                    </div>
                  </div>
                  <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5 min-w-0">
                    <div className="text-[10px] text-[#9BA4AE] uppercase">
                      {isTr ? 'İmza Silah' : 'Signature'}
                    </div>
                    <div className="font-bold text-[#66D9C3] truncate">
                      {isTr ? activeHunterDossier.signatureWeaponTr : activeHunterDossier.signatureWeaponEn}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1.5 pt-1 text-xs font-mono-num tabular-nums">
                  <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                    <div className="text-[10px] text-[#9BA4AE] uppercase">HP</div>
                    <div className="font-bold text-[#FF7465]">+{activeOutfitStats.bonusHp}</div>
                  </div>
                  <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                    <div className="text-[10px] text-[#9BA4AE] uppercase">{isTr ? 'Zırh' : 'Arm'}</div>
                    <div className="font-bold text-[#66D9C3]">
                      +{Math.round(activeOutfitStats.bonusArmor * 100)}%
                    </div>
                  </div>
                  <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                    <div className="text-[10px] text-[#9BA4AE] uppercase">SH</div>
                    <div className="font-bold text-[#F4EFE6]">+{activeOutfitStats.bonusShield}</div>
                  </div>
                  <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                    <div className="text-[10px] text-[#9BA4AE] uppercase">{isTr ? 'Hız' : 'Spd'}</div>
                    <div className="font-bold text-[#FFC461]">+{activeOutfitStats.bonusSpeedPct}%</div>
                  </div>
                </div>
              )}

              <div className="text-[11px] text-[#9BA4AE] flex items-center gap-1.5 pt-0.5">
                <Eye className="w-3.5 h-3.5 text-[#66D9C3] shrink-0" />
                <span>
                  {isTr
                    ? 'Herhangi bir karta tıklayarak 3D modelini canlı incele.'
                    : 'Click any item card to inspect its live 3D model.'}
                </span>
              </div>
            </div>
          </aside>

          {/* Right / Bottom Scrollable Catalog */}
          <div className="p-3.5 sm:p-5 lg:overflow-y-auto flex-1 min-h-0">
            {tab === 'weapons' ? (
              <div className="space-y-3">
              {dualWieldLoadout && onToggleDualWield && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#303B48] bg-[#20262D] px-3.5 py-2.5 text-xs">
                  <div>
                    <div className="font-extrabold uppercase tracking-wide text-[#FFC461]">
                      {isTr ? 'Hızlı Çift Yuva [Tab] & İkili Kullanım [X]' : 'Quick Swap [Tab] & Dual Wield [X]'}
                    </div>
                    <div className="text-[#B6B0A4]">
                      {isTr
                        ? `2. Yuva: ${dualWieldLoadout.secondaryWeaponId ? WEAPONS_CATALOG.find((w) => w.id === dualWieldLoadout.secondaryWeaponId)?.nameTr ?? 'Seçili' : 'Seçilmedi'} · Tabanca/SMG kombinasyonuyla çift namlu ateş et!`
                        : `Slot 2: ${dualWieldLoadout.secondaryWeaponId ?? 'None'} · Pair compact firearms for dual barrels!`}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canActivateDualWield(equippedWeaponId, dualWieldLoadout.secondaryWeaponId)}
                    onClick={onToggleDualWield}
                    className={`min-h-[40px] rounded-lg border px-3.5 font-extrabold uppercase tracking-wider transition ${
                      dualWieldLoadout.dualWieldActive
                        ? 'border-[#66D9C3] bg-[#1C3332] text-[#66D9C3]'
                        : canActivateDualWield(equippedWeaponId, dualWieldLoadout.secondaryWeaponId)
                          ? 'border-[#FFC461] bg-[#FFC461] text-[#15191E]'
                          : 'border-[#333F4C] bg-[#15191E] text-[#B6B0A4]/50 cursor-not-allowed'
                    }`}
                  >
                    {dualWieldLoadout.dualWieldActive
                      ? isTr ? 'İkili Kullanım: AÇIK' : 'Dual Wield: ON'
                      : isTr ? 'İkili Kullanımı Aç' : 'Enable Dual Wield'}
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-3" data-testid="arsenal-weapons-grid">
              {WEAPONS_CATALOG.map((spec) => {
                const lv = weaponLevels[spec.id] ?? 0;
                const unlocked = isWeaponUnlocked(weaponLevels, spec.id);
                const equipped = equippedWeaponId === spec.id;
                const isMax = lv >= MAX_WEAPON_UPGRADE_LEVEL;
                const cost = getWeaponUpgradeCost(spec.id, lv);
                const affordable = allowPurchasing && canAffordWeaponAction(coins, spec.id, weaponLevels);
                const computed = computeWeaponCombatStats(
                  spec.id,
                  Math.max(1, lv),
                  upgrades.weapon,
                  false,
                  hunterId
                );
                const shotsPerSec = (1 / Math.max(0.05, computed.fireInterval)).toFixed(1);

                const isPreviewing = previewWeaponId === spec.id;

                return (
                  <div
                    key={spec.id}
                    data-testid={`weapon-card-${spec.id}`}
                    onClick={() => {
                      setInspectHunter3D(false);
                      setPreviewWeaponId(spec.id);
                    }}
                    className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 transition-colors cursor-pointer ${
                      isPreviewing
                        ? 'bg-[#222932] border-[#FFC461] shadow-[0_0_0_1px_rgba(255,196,97,0.42)]'
                        : equipped
                          ? 'bg-[#20262D] border-[#FFC461]/70 shadow-[0_0_0_1px_rgba(255,196,97,0.25)]'
                          : unlocked
                            ? 'bg-[#20262D] border-[#F4EFE6]/12 hover:border-[#F4EFE6]/30'
                            : 'bg-[#15191E] border-[#F4EFE6]/10 hover:border-[#F4EFE6]/25'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-lg bg-[#15191E] border border-[#F4EFE6]/12 flex items-center justify-center overflow-hidden shrink-0">
                        <img
                          src={spec.imageUrl}
                          alt={isTr ? spec.nameTr : spec.nameEn}
                          className={`w-full h-full object-contain p-1 ${!unlocked ? 'opacity-65 grayscale-[35%]' : ''}`}
                          draggable={false}
                        />
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#15191E]/95 border border-[#F4EFE6]/16 font-mono-num text-xs font-bold text-[#FFC461]">
                          {spec.index === 9 ? '0' : spec.index + 1}
                        </span>
                        {!unlocked && (
                          <span className="absolute bottom-1 right-1 w-6 h-6 rounded bg-[#15191E]/90 border border-[#F4EFE6]/16 flex items-center justify-center text-[#B6B0A4]">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#F4EFE6] leading-tight truncate">
                            {isTr ? spec.nameTr : spec.nameEn}
                          </h3>
                          {unlocked ? (
                            <span className="font-mono-num text-xs font-bold text-[#FFC461] shrink-0">
                              Lv {lv}/{MAX_WEAPON_UPGRADE_LEVEL}
                            </span>
                          ) : (
                            <span className="text-xs font-bold uppercase tracking-wider text-[#B6B0A4] shrink-0">
                              {isTr ? 'Kilitli' : 'Locked'}
                            </span>
                          )}
                        </div>

                        <p className="mt-0.5 text-xs text-[#B6B0A4] leading-snug">
                          {isTr ? spec.descTr : spec.descEn}
                        </p>

                        {/* Compact Stat Strip */}
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num text-[#F4EFE6]/85">
                          <span>
                            {isTr ? 'Hasar' : 'DMG'}:{' '}
                            <strong className="text-[#FFC461]">
                              {computed.damage}
                              {computed.pellets > 1 ? `×${computed.pellets}` : ''}
                            </strong>
                          </span>
                          <span>
                            {isTr ? 'Hız' : 'ROF'}: <strong className="text-[#66D9C3]">{shotsPerSec}/s</strong>
                          </span>
                          {computed.pierce > 1 && (
                            <span>
                              {isTr ? 'Delme' : 'Pierce'}: <strong className="text-[#66D9C3]">{computed.pierce}</strong>
                            </span>
                          )}
                          {computed.splashRadius > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[#FF7465] font-bold">
                              <Flame className="w-3.5 h-3.5" />
                              AoE
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Weapon Level Progress Bar */}
                    <div className="grid grid-cols-12 gap-0.5" aria-hidden="true">
                      {Array.from({ length: MAX_WEAPON_UPGRADE_LEVEL }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-1.5 rounded-[1px] ${
                            idx < lv ? 'bg-[#FFC461]' : 'bg-[#F4EFE6]/10'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Action Row */}
                    <div className="flex flex-wrap items-center gap-2">
                      {unlocked && (
                        <button
                          type="button"
                          disabled={equipped}
                          data-testid={`equip-weapon-${spec.id}`}
                          onClick={() => onEquipWeapon(spec.id)}
                          className={`min-h-[44px] flex-1 px-3 py-2 rounded-lg font-display text-sm sm:text-base font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 border transition-colors ${
                            equipped
                              ? 'bg-[#66D9C3]/15 border-[#66D9C3]/65 text-[#66D9C3] cursor-default'
                              : 'bg-[#15191E] hover:bg-[#2B333D] border-[#F4EFE6]/20 text-[#F4EFE6] cursor-pointer'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>{isTr ? 'Kuşanıldı' : 'Equipped'}</span>
                            </>
                          ) : (
                            <span>{isTr ? 'Kuşan' : 'Equip'}</span>
                          )}
                        </button>
                      )}

                      {unlocked && !equipped && onAssignSecondaryWeapon && dualWieldLoadout && (
                        <button
                          type="button"
                          data-testid={`secondary-weapon-${spec.id}`}
                          onClick={() =>
                            onAssignSecondaryWeapon(
                              dualWieldLoadout.secondaryWeaponId === spec.id ? null : spec.id
                            )
                          }
                          className={`min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider border transition-colors cursor-pointer ${
                            dualWieldLoadout.secondaryWeaponId === spec.id
                              ? 'bg-[#FFC461]/20 border-[#FFC461] text-[#FFC461]'
                              : 'bg-[#15191E] hover:bg-[#2B333D] border-[#F4EFE6]/16 text-[#B6B0A4] hover:text-[#F4EFE6]'
                          }`}
                        >
                          {dualWieldLoadout.secondaryWeaponId === spec.id
                            ? isTr ? '2. Yuva ✓' : 'Slot 2 ✓'
                            : isDualWieldCompatible(spec.id)
                              ? isTr ? '2. Yuva (Çift)' : 'Slot 2 (Dual)'
                              : isTr ? '2. Yuva' : 'Slot 2'}
                        </button>
                      )}

                      {allowPurchasing && (
                        <HoldRepeatButton
                          type="button"
                          disabled={!affordable || isMax}
                          data-testid={`upgrade-weapon-${spec.id}`}
                          onTrigger={() => onBuyOrUpgradeWeapon(spec.id)}
                          className={`min-h-[44px] flex-1 px-3 py-2 rounded-lg font-display text-sm sm:text-base font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 border transition-colors ${
                            isMax
                              ? 'bg-[#15191E] border-[#66D9C3]/40 text-[#66D9C3] cursor-not-allowed'
                              : affordable
                                ? 'bg-[#FFC461] hover:bg-[#FFD07A] border-[#FFE0A3] text-[#15191E] cursor-pointer active:scale-[0.98]'
                                : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                          }`}
                        >
                          {isMax ? (
                            <span>{isTr ? 'MAKSİMUM' : 'MAXED'}</span>
                          ) : (
                            <>
                              <span>
                                {unlocked
                                  ? isTr
                                    ? 'Geliştir'
                                    : 'Upgrade'
                                  : isTr
                                    ? 'Satın Al'
                                    : 'Unlock'}
                              </span>
                              <span className="inline-flex items-center gap-1 font-mono-num text-xs sm:text-sm">
                                <CoinIcon className="w-3.5 h-3.5" />
                                {cost}
                              </span>
                            </>
                          )}
                        </HoldRepeatButton>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          ) : tab === 'outfits' ? (
            <div>
              <div className="mb-3.5 px-3.5 py-2.5 rounded-lg bg-[#20262D] border border-[#66D9C3]/30 text-xs text-[#F4EFE6]/90 flex flex-wrap items-center justify-between gap-2">
                <span>
                  {isTr
                    ? 'Açılan tüm kıyafetleri tıpkı silahlar gibi altınla Seviye 12’ye kadar geliştirip Can, Zırh, Kalkan ve Hız değerlerini artırabilirsin!'
                    : 'Upgrade every unlocked outfit with coins up to Level 12 just like weapons to boost HP, Armor, Shield, and Speed!'}
                </span>
                <span className="font-mono-num font-bold text-[#66D9C3]">
                  {isTr ? `Seviye ${highestLevelReached}` : `Level ${highestLevelReached}`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="arsenal-outfits-grid">
                {OUTFITS_CATALOG.map((outfit) => {
                  const unlocked = isOutfitUnlocked(outfit.id, highestLevelReached, outfitLevels);
                  const equipped = equippedOutfitId === outfit.id;
                  const isPreviewing = previewOutfitId === outfit.id;
                  const lv = Math.max(1, outfitLevels[outfit.id] ?? 1);
                  const isMax = lv >= MAX_OUTFIT_UPGRADE_LEVEL;
                  const cost = getOutfitUpgradeCost(outfit.id, lv);
                  const affordable = canAffordOutfitUpgrade(coins, outfit.id, outfitLevels, highestLevelReached);
                  const stats = computeOutfitStats(outfit.id, lv);

                  return (
                    <div
                      key={outfit.id}
                      data-testid={`outfit-card-${outfit.id}`}
                      onClick={() => {
                        setInspectHunter3D(false);
                        setPreviewOutfitId(outfit.id);
                      }}
                      className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 transition-all cursor-pointer ${
                        isPreviewing
                          ? 'bg-[#222932] border-[#66D9C3] shadow-[0_0_0_1px_rgba(102,217,195,0.45)]'
                          : equipped
                            ? 'bg-[#20262D] border-[#66D9C3]/75 shadow-[0_0_0_1px_rgba(102,217,195,0.25)]'
                            : unlocked
                              ? 'bg-[#20262D] border-[#F4EFE6]/12 hover:border-[#F4EFE6]/30'
                              : 'bg-[#15191E] border-[#F4EFE6]/10 hover:border-[#F4EFE6]/25'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative w-20 h-24 rounded-lg bg-[#15191E] border border-[#F4EFE6]/12 shrink-0 overflow-hidden flex items-center justify-center">
                          <img
                            src={outfit.imageUrl}
                            alt={isTr ? outfit.nameTr : outfit.nameEn}
                            className={`w-full h-full object-contain p-1 ${
                              !unlocked ? 'opacity-45 grayscale-[60%]' : ''
                            }`}
                            draggable={false}
                          />
                          {!unlocked && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#15191E]/60">
                              <Lock className="w-5 h-5 text-[#FFC461] drop-shadow" />
                              <span className="mt-1 px-1.5 py-0.5 rounded bg-[#15191E]/95 border border-[#FFC461]/40 text-xs font-bold text-[#FFC461]">
                                {isTr ? `Sv ${outfit.unlockLevel}` : `Lv ${outfit.unlockLevel}`}
                              </span>
                            </div>
                          )}
                          {equipped && (
                            <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#15191E] border border-[#66D9C3] flex items-center justify-center text-[#66D9C3]">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <h3 className="font-display text-base font-bold text-[#F4EFE6] leading-tight truncate">
                              {isTr ? outfit.nameTr : outfit.nameEn}
                            </h3>
                            <span
                              data-testid={`outfit-level-${outfit.id}`}
                              className={`px-1.5 py-0.5 rounded text-xs font-mono-num font-bold shrink-0 ${
                                unlocked
                                  ? isMax
                                    ? 'bg-[#15191E] text-[#FFC461] border border-[#FFC461]/45'
                                    : 'bg-[#15191E] text-[#66D9C3] border border-[#66D9C3]/40'
                                  : 'bg-[#15191E] text-[#B6B0A4] border border-[#F4EFE6]/12'
                              }`}
                            >
                              {unlocked
                                ? `Lv ${lv}/${MAX_OUTFIT_UPGRADE_LEVEL}`
                                : isTr
                                  ? `Kilitli`
                                  : `Locked`}
                            </span>
                          </div>

                          <div className="mt-1.5 grid grid-cols-2 gap-1 text-xs font-mono-num tabular-nums">
                            <span className="px-1.5 py-0.5 rounded bg-[#15191E] border border-[#F4EFE6]/10 text-[#FF7465]">
                              +{stats.bonusHp} HP
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#15191E] border border-[#F4EFE6]/10 text-[#66D9C3]">
                              +%{Math.round(stats.bonusArmor * 100)} {isTr ? 'Zırh' : 'Armor'}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#15191E] border border-[#F4EFE6]/10 text-[#66D9C3] inline-flex items-center gap-0.5">
                              <Zap className="w-3 h-3 shrink-0" />+{stats.bonusSpeedPct}%
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#15191E] border border-[#F4EFE6]/10 text-[#F4EFE6]">
                              +{stats.bonusShield} SH
                            </span>
                          </div>

                          {unlocked && !isMax && (
                            <p className="mt-1.5 text-xs text-[#B6B0A4] font-mono-num tabular-nums leading-snug">
                              {isTr
                                ? `+${outfit.hpPerLevel} HP · +${outfit.shieldPerLevel} SH · +%${(outfit.armorPerLevel * 100).toFixed(1)} Zırh`
                                : `+${outfit.hpPerLevel} HP · +${outfit.shieldPerLevel} SH · +${(outfit.armorPerLevel * 100).toFixed(1)}% Armor`}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* 12-Segment Upgrade Progress Bar (mirrors weapons!) */}
                      <div className="grid grid-cols-12 gap-0.5">
                        {Array.from({ length: MAX_OUTFIT_UPGRADE_LEVEL }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`h-1.5 rounded-[1px] ${
                              unlocked && idx < lv ? 'bg-[#66D9C3]' : 'bg-[#F4EFE6]/10'
                            }`}
                          />
                        ))}
                      </div>

                      {/* Action Row: Equip + Upgrade */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!unlocked || equipped}
                          data-testid={`equip-outfit-${outfit.id}`}
                          onClick={() => onEquipOutfit(outfit.id)}
                          className={`min-h-[44px] flex-1 px-2.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase border transition-colors flex items-center justify-center gap-1 ${
                            equipped
                              ? 'bg-[#66D9C3]/15 border-[#66D9C3]/65 text-[#66D9C3] cursor-default'
                              : unlocked
                                ? 'bg-[#15191E] hover:bg-[#2B333D] border-[#F4EFE6]/20 text-[#F4EFE6] cursor-pointer'
                                : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>{isTr ? 'Giyili' : 'Equipped'}</span>
                            </>
                          ) : unlocked ? (
                            <span>{isTr ? 'Kıyafeti Giy' : 'Equip'}</span>
                          ) : (
                            <span>{isTr ? `Seviye ${outfit.unlockLevel}` : `Lv ${outfit.unlockLevel}`}</span>
                          )}
                        </button>

                        {allowPurchasing && unlocked && (
                          <HoldRepeatButton
                            type="button"
                            disabled={!affordable || isMax}
                            data-testid={`upgrade-outfit-${outfit.id}`}
                            onTrigger={() => onUpgradeOutfit(outfit.id)}
                            className={`min-h-[44px] flex-1 px-2.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 border transition-colors ${
                              isMax
                                ? 'bg-[#15191E] border-[#66D9C3]/40 text-[#66D9C3] cursor-not-allowed'
                                : affordable
                                  ? 'bg-[#FFC461] hover:bg-[#FFD07A] border-[#FFE0A3] text-[#15191E] cursor-pointer active:scale-[0.98]'
                                  : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                            }`}
                          >
                            {isMax ? (
                              <span>{isTr ? 'MAKSİMUM' : 'MAXED'}</span>
                            ) : (
                              <>
                                <span>{isTr ? 'Geliştir' : 'Upgrade'}</span>
                                <span className="inline-flex items-center gap-1 font-mono-num text-xs">
                                  <CoinIcon className="w-3.5 h-3.5" />
                                  {cost}
                                </span>
                              </>
                            )}
                          </HoldRepeatButton>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {tab === 'mods' && weaponModLoadout && companionConfig && (
            <div className="space-y-5" data-testid="arsenal-mods-panel">
              {/* 1. Weapon Elements */}
              <section>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h3 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFC461] flex items-center gap-2">
                    <Flame className="w-4 h-4 shrink-0" />
                    <span>{isTr ? 'Mermi Elementleri' : 'Ammo Elements'}</span>
                  </h3>
                  <span className="text-xs text-[#B6B0A4]">
                    {isTr ? 'Tüm silahlara anında uygulanır' : 'Applies immediately to all weapons'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {WEAPON_ELEMENTS.map((el) => {
                    const unlocked = weaponModLoadout.unlockedElements.includes(el.id);
                    const equipped = weaponModLoadout.equippedElement === el.id;
                    const canAfford = coins >= el.unlockCostCoins;
                    return (
                      <div
                        key={el.id}
                        data-testid={`element-card-${el.id}`}
                        className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 ${
                          equipped
                            ? 'bg-[#20262D] border-[#FFC461]'
                            : 'bg-[#15191E] border-[#F4EFE6]/12'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-base font-bold text-[#F4EFE6]">
                              {isTr ? el.nameTr : el.nameEn}
                            </span>
                            <span
                              className="w-3 h-3 rounded-full shrink-0 border border-[#F4EFE6]/30"
                              style={{ backgroundColor: el.bulletTint }}
                            />
                          </div>
                          <p className="mt-1 text-xs text-[#B6B0A4] leading-snug">
                            {isTr ? el.descTr : el.descEn}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={equipped || (!unlocked && !canAfford)}
                          data-testid={`select-element-${el.id}`}
                          onClick={() => onSelectElement?.(el.id)}
                          className={`min-h-[44px] w-full px-3 py-2 rounded-lg font-display text-sm font-bold uppercase tracking-wider border flex items-center justify-center gap-1.5 transition-colors ${
                            equipped
                              ? 'bg-[#66D9C3]/15 border-[#66D9C3]/65 text-[#66D9C3] cursor-default'
                              : unlocked
                                ? 'bg-[#20262D] hover:bg-[#2B333D] border-[#F4EFE6]/20 text-[#F4EFE6] cursor-pointer'
                                : canAfford
                                  ? 'bg-[#FFC461] hover:bg-[#FFD07A] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                                  : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/50 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>{isTr ? 'Aktif' : 'Active'}</span>
                            </>
                          ) : unlocked ? (
                            <span>{isTr ? 'Seç' : 'Equip'}</span>
                          ) : (
                            <>
                              <span>{isTr ? 'Aç' : 'Unlock'}</span>
                              <span className="inline-flex items-center gap-1 font-mono-num text-xs">
                                <CoinIcon className="w-3.5 h-3.5" />
                                {el.unlockCostCoins}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 2. Weapon Attachments */}
              <section>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h3 className="font-display text-lg font-bold uppercase tracking-wider text-[#66D9C3] flex items-center gap-2">
                    <Wrench className="w-4 h-4 shrink-0" />
                    <span>{isTr ? 'Silah Eklentileri' : 'Weapon Attachments'}</span>
                  </h3>
                  <span className="text-xs text-[#B6B0A4]">
                    {isTr ? 'Nişangâh, şarjör ve ağır namlu' : 'Optics, mags & heavy barrel'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {WEAPON_ATTACHMENTS.map((att) => {
                    const unlocked = weaponModLoadout.unlockedAttachments.includes(att.id);
                    const equipped = weaponModLoadout.equippedAttachment === att.id;
                    const canAfford = coins >= att.unlockCostCoins;
                    return (
                      <div
                        key={att.id}
                        data-testid={`attachment-card-${att.id}`}
                        className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 ${
                          equipped
                            ? 'bg-[#20262D] border-[#66D9C3]'
                            : 'bg-[#15191E] border-[#F4EFE6]/12'
                        }`}
                      >
                        <div>
                          <div className="font-display text-base font-bold text-[#F4EFE6]">
                            {isTr ? att.nameTr : att.nameEn}
                          </div>
                          <p className="mt-1 text-xs text-[#B6B0A4] leading-snug">
                            {isTr ? att.descTr : att.descEn}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={equipped || (!unlocked && !canAfford)}
                          data-testid={`select-attachment-${att.id}`}
                          onClick={() => onSelectAttachment?.(att.id)}
                          className={`min-h-[44px] w-full px-3 py-2 rounded-lg font-display text-sm font-bold uppercase tracking-wider border flex items-center justify-center gap-1.5 transition-colors ${
                            equipped
                              ? 'bg-[#66D9C3]/15 border-[#66D9C3]/65 text-[#66D9C3] cursor-default'
                              : unlocked
                                ? 'bg-[#20262D] hover:bg-[#2B333D] border-[#F4EFE6]/20 text-[#F4EFE6] cursor-pointer'
                                : canAfford
                                  ? 'bg-[#FFC461] hover:bg-[#FFD07A] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                                  : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/50 cursor-not-allowed'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>{isTr ? 'Takılı' : 'Equipped'}</span>
                            </>
                          ) : unlocked ? (
                            <span>{isTr ? 'Tak' : 'Attach'}</span>
                          ) : (
                            <>
                              <span>{isTr ? 'Aç' : 'Unlock'}</span>
                              <span className="inline-flex items-center gap-1 font-mono-num text-xs">
                                <CoinIcon className="w-3.5 h-3.5" />
                                {att.unlockCostCoins}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 3. Combat Drone & AI Squadmate */}
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {/* Combat Drone */}
                {(() => {
                  const droneStats = computeDroneStats(companionConfig.droneLevel);
                  const isMax = companionConfig.droneLevel >= MAX_DRONE_LEVEL;
                  const upgradeCost = getDroneUpgradeCost(companionConfig.droneLevel);
                  const canAfford = coins >= upgradeCost;
                  return (
                    <div
                      data-testid="arsenal-drone-card"
                      className="rounded-lg bg-[#20262D] border border-[#66D9C3]/40 p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-lg font-bold uppercase tracking-wider text-[#66D9C3] flex items-center gap-2">
                            <Bot className="w-4 h-4 shrink-0" />
                            <span>{isTr ? 'Savaş Dronu' : 'Combat Drone'}</span>
                          </h3>
                          <span className="font-mono-num text-xs font-bold text-[#FFC461]">
                            Lv {companionConfig.droneLevel}/{MAX_DRONE_LEVEL}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#B6B0A4] leading-snug">
                          {isTr
                            ? 'Duvarları ve binaları aşarak zombileri havadan avlar, duvar arkasına ateş açar ve yerdeki altınları mıknatıs gibi çeker.'
                            : 'Flies over walls and buildings to hunt zombies from above, fires over obstacles, and pulls coins magnetically.'}
                        </p>
                        <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-xs font-mono-num">
                          <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                            <div className="text-[10px] text-[#B6B0A4] uppercase">
                              {isTr ? 'Hasar' : 'DMG'}
                            </div>
                            <div className="font-bold text-[#FFC461]">{droneStats.damage}</div>
                          </div>
                          <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                            <div className="text-[10px] text-[#B6B0A4] uppercase">
                              {isTr ? 'Menzil' : 'Range'}
                            </div>
                            <div className="font-bold text-[#66D9C3]">{droneStats.range}px</div>
                          </div>
                          <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 px-2 py-1.5">
                            <div className="text-[10px] text-[#B6B0A4] uppercase">
                              {isTr ? 'Mıknatıs' : 'Magnet'}
                            </div>
                            <div className="font-bold text-[#F4EFE6]">
                              {droneStats.lootMagnetRadius}px
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isMax || !canAfford}
                        data-testid="upgrade-drone-btn"
                        onClick={() => onUpgradeDrone?.()}
                        className={`min-h-[44px] w-full px-3 py-2 rounded-lg font-display text-sm font-bold uppercase tracking-wider border flex items-center justify-center gap-2 transition-colors ${
                          isMax
                            ? 'bg-[#15191E] border-[#66D9C3]/40 text-[#66D9C3] cursor-not-allowed'
                            : canAfford
                              ? 'bg-[#FFC461] hover:bg-[#FFD07A] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                              : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/50 cursor-not-allowed'
                        }`}
                      >
                        {isMax ? (
                          <span>{isTr ? 'MAKSİMUM SEVİYE' : 'MAX LEVEL'}</span>
                        ) : (
                          <>
                            <span>{isTr ? 'Dronu Geliştir' : 'Upgrade Drone'}</span>
                            <span className="inline-flex items-center gap-1 font-mono-num text-xs">
                              <CoinIcon className="w-3.5 h-3.5" />
                              {upgradeCost}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })()}

                {/* AI Squadmate Hunter */}
                <div
                  data-testid="arsenal-ally-card"
                  className="rounded-lg bg-[#20262D] border border-[#F4EFE6]/14 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold uppercase tracking-wider text-[#F4EFE6] flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#FFC461] shrink-0" />
                        <span>{isTr ? 'AI Takım Arkadaşı' : 'AI Squadmate'}</span>
                      </h3>
                      <span className="text-xs font-semibold text-[#66D9C3]">
                        {companionConfig.allyHunterId
                          ? HUNTER_DOSSIERS[companionConfig.allyHunterId].name
                          : isTr
                            ? 'Devre Dışı'
                            : 'None'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#B6B0A4] leading-snug">
                      {isTr
                        ? 'Seçtiğin yapay zekâ avcı yanında çatışır ve zombi sürülerini çapraz ateşe alır.'
                        : 'Selected AI hunter fights alongside you and provides automatic covering fire.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      data-testid="select-ally-none"
                      onClick={() => onSelectAllyHunter?.(null)}
                      className={`min-h-[44px] px-2 py-1.5 rounded-lg border text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                        companionConfig.allyHunterId === null
                          ? 'bg-[#66D9C3]/18 border-[#66D9C3] text-[#66D9C3]'
                          : 'bg-[#15191E] border-[#F4EFE6]/12 text-[#B6B0A4] hover:text-[#F4EFE6]'
                      }`}
                    >
                      {isTr ? 'Yok' : 'None'}
                    </button>
                    {PLAYABLE_HUNTER_ORDER.map((id) => {
                      const isSelf = id === hunterId;
                      const selected = companionConfig.allyHunterId === id;
                      const dossier = HUNTER_DOSSIERS[id];
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={isSelf}
                          data-testid={`select-ally-${id}`}
                          onClick={() => {
                            onSelectAllyHunter?.(id);
                            setPreviewHunterId(id);
                            setInspectHunter3D(true);
                          }}
                          className={`min-h-[44px] px-2 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                            selected
                              ? 'bg-[#FFC461]/20 border-[#FFC461] text-[#FFC461] cursor-pointer'
                              : isSelf
                                ? 'bg-[#15191E]/60 border-[#F4EFE6]/08 text-[#B6B0A4]/40 cursor-not-allowed'
                                : 'bg-[#15191E] border-[#F4EFE6]/14 text-[#F4EFE6] hover:border-[#FFC461]/55 cursor-pointer'
                          }`}
                        >
                          {dossier.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* 4. Legendary Weapon Evolution (Boss Cores) */}
              {weaponEvolutionState && onEvolveWeapon && (
                <section className="pt-2 border-t border-[#F4EFE6]/10" data-testid="arsenal-evolution-section">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <h3 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFC461] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>{isTr ? 'Efsanevi Silah Evrimi' : 'Legendary Weapon Evolution'}</span>
                    </h3>
                    <span className="text-xs font-extrabold text-[#66D9C3]">
                      {isTr ? 'Boss Çekirdeği' : 'Boss Cores'}: {weaponEvolutionState.bossCores}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {WEAPONS_CATALOG.map((w) => {
                      const evo = WEAPON_EVOLUTIONS[w.id];
                      const evolved = isWeaponEvolved(weaponEvolutionState, w.id);
                      const lv = weaponLevels[w.id] ?? 0;
                      const meetsLv = lv >= evo.requiredWeaponLevel;
                      const canAfford =
                        !evolved &&
                        meetsLv &&
                        weaponEvolutionState.bossCores >= evo.coreCost &&
                        coins >= evo.coinCost;
                      return (
                        <div
                          key={w.id}
                          onClick={() => setPreviewWeaponId(w.id)}
                          className={`rounded-lg border p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors ${
                            previewWeaponId === w.id
                              ? 'bg-[#222932] border-[#FFC461]'
                              : evolved
                                ? 'bg-[#20262D] border-[#66D9C3]'
                                : 'bg-[#15191E] border-[#F4EFE6]/12 hover:border-[#F4EFE6]/28'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-sm font-bold text-[#F4EFE6]">
                                {isTr ? evo.evolvedNameTr : evo.evolvedNameEn}
                              </span>
                              <span className="text-[11px] font-bold text-[#B6B0A4]">
                                {isTr ? w.nameTr : w.nameEn} (Lv.{lv})
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#B6B0A4] leading-snug">
                              {isTr ? evo.perkDescTr : evo.perkDescEn}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onEvolveWeapon(w.id)}
                            className={`min-h-[44px] w-full px-3 py-1.5 rounded-lg font-display text-xs font-bold uppercase tracking-wider border transition-colors ${
                              evolved
                                ? 'bg-[#66D9C3]/15 border-[#66D9C3]/65 text-[#66D9C3] cursor-default'
                                : canAfford
                                  ? 'bg-[#FFC461] hover:bg-[#FFD07A] border-[#FFE0A3] text-[#15191E] cursor-pointer'
                                  : 'bg-[#15191E] border-[#F4EFE6]/10 text-[#B6B0A4]/60 cursor-not-allowed'
                            }`}
                          >
                            {evolved
                              ? isTr
                                ? 'EVRİM TAMAMLANDI'
                                : 'EVOLVED'
                              : !meetsLv
                                ? isTr
                                  ? `Silah Lv.${evo.requiredWeaponLevel} Gerekli`
                                  : `Requires Weapon Lv.${evo.requiredWeaponLevel}`
                                : `${isTr ? 'Evrimleştir' : 'Evolve'} · ${evo.coreCost} Çekirdek + ${evo.coinCost} Coin`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
