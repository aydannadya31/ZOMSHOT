import React, { useMemo, useState } from 'react';
import { Award, Check, Compass, Crown, Flame, ShieldCheck, Skull, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  ACHIEVEMENT_BY_ID,
  formatSurvivalDuration,
  getEquippedTitleLabel,
  type AchievementCategory,
  type AchievementId,
  type AchievementSpec,
  type AchievementsProfileState,
  type MedalTier,
} from '../game/achievements';
import { formatTl } from '../game/market';
import type { GameLanguage } from '../game/settings';

interface AchievementsModalProps {
  profile: AchievementsProfileState;
  language: GameLanguage;
  onEquipTitle: (titleId: AchievementId | null) => void;
  onClose: () => void;
}

type CategoryFilter = 'all' | AchievementCategory;

const TIER_STYLES: Record<
  MedalTier,
  {
    labelTr: string;
    labelEn: string;
    rim: string;
    fillTop: string;
    fillBot: string;
    accentText: string;
    cardBorder: string;
    cardBg: string;
  }
> = {
  bronze: {
    labelTr: 'Bronz Madalya',
    labelEn: 'Bronze Medal',
    rim: '#d48a54',
    fillTop: '#9c5a2c',
    fillBot: '#4a2611',
    accentText: 'text-[#e8a974]',
    cardBorder: 'border-[#7a4f2f]',
    cardBg: 'bg-[#1a1613]',
  },
  silver: {
    labelTr: 'Gümüş Madalya',
    labelEn: 'Silver Medal',
    rim: '#cbd8e6',
    fillTop: '#8fa3b8',
    fillBot: '#394654',
    accentText: 'text-[#d4e3f2]',
    cardBorder: 'border-[#61748a]',
    cardBg: 'bg-[#151a1f]',
  },
  gold: {
    labelTr: 'Altın Madalya',
    labelEn: 'Gold Medal',
    rim: '#f7d154',
    fillTop: '#d99e26',
    fillBot: '#614209',
    accentText: 'text-[#ffd966]',
    cardBorder: 'border-[#9e7726]',
    cardBg: 'bg-[#1c1912]',
  },
  legendary: {
    labelTr: 'Efsanevi Madalya',
    labelEn: 'Legendary Medal',
    rim: '#ff6ba3',
    fillTop: '#d62f6e',
    fillBot: '#4d112b',
    accentText: 'text-[#ff85b3]',
    cardBorder: 'border-[#a63464]',
    cardBg: 'bg-[#1e1319]',
  },
};

export function MedalEmblem({
  tier,
  unlocked,
  className = 'w-12 h-12',
}: {
  tier: MedalTier;
  unlocked: boolean;
  className?: string;
}) {
  const style = TIER_STYLES[tier];
  const rim = unlocked ? style.rim : '#47433d';
  const fillTop = unlocked ? style.fillTop : '#2a2825';
  const fillBot = unlocked ? style.fillBot : '#181715';
  const ribbonColor = unlocked
    ? tier === 'legendary'
      ? '#b8255f'
      : tier === 'gold'
        ? '#b8761a'
        : tier === 'silver'
          ? '#4b6b8a'
          : '#8a4a24'
    : '#2b2926';
  const gradId = `medal-${tier}-${unlocked ? 'on' : 'off'}`;

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={fillTop} />
          <stop offset="100%" stopColor={fillBot} />
        </linearGradient>
      </defs>
      {/* Top Ribbons */}
      <polygon points="18,4 30,4 33,24 22,24" fill={ribbonColor} opacity={unlocked ? 0.95 : 0.45} />
      <polygon points="46,4 34,4 31,24 42,24" fill={ribbonColor} opacity={unlocked ? 0.78 : 0.35} />
      {/* Outer Rim */}
      <circle cx="32" cy="39" r="20" fill={`url(#${gradId})`} stroke={rim} strokeWidth="2.8" />
      <circle
        cx="32"
        cy="39"
        r="15.5"
        fill="none"
        stroke={rim}
        strokeWidth="1"
        strokeDasharray={unlocked ? 'none' : '3 3'}
        opacity={unlocked ? 0.85 : 0.4}
      />
      {/* Center Emblem Star / Crown */}
      {tier === 'legendary' ? (
        <path
          d="M22 44 L24 33 L29 38 L32 30 L35 38 L40 33 L42 44 Z"
          fill={unlocked ? '#fff4d4' : '#57524a'}
        />
      ) : (
        <polygon
          points="32,27 35.4,34.4 43.5,35.4 37.5,40.9 39.1,48.8 32,44.8 24.9,48.8 26.5,40.9 20.5,35.4 28.6,34.4"
          fill={unlocked ? '#fff6de' : '#57524a'}
        />
      )}
    </svg>
  );
}

export function AchievementsModal({
  profile,
  language,
  onEquipTitle,
  onClose,
}: AchievementsModalProps) {
  const isTr = language === 'tr';
  const [category, setCategory] = useState<CategoryFilter>('all');

  const unlockedSet = useMemo(() => new Set<AchievementId>(profile.unlockedIds), [profile.unlockedIds]);
  const equippedInfo = getEquippedTitleLabel(profile.equippedTitleId, language);
  const equippedSpec = profile.equippedTitleId ? ACHIEVEMENT_BY_ID[profile.equippedTitleId] : null;

  const filteredItems = useMemo(() => {
    const list =
      category === 'all'
        ? ACHIEVEMENTS_CATALOG
        : ACHIEVEMENTS_CATALOG.filter((a) => a.category === category);
    // Show unlocked first within category, preserving natural tier order inside each group
    return [...list].sort((a, b) => {
      const aUnlocked = unlockedSet.has(a.id) ? 1 : 0;
      const bUnlocked = unlockedSet.has(b.id) ? 1 : 0;
      if (aUnlocked !== bUnlocked) return bUnlocked - aUnlocked;
      return 0;
    });
  }, [category, unlockedSet]);

  const categories: Array<{ id: CategoryFilter; label: string; icon: React.ReactNode }> = [
    {
      id: 'all',
      label: isTr ? 'Tümü' : 'All',
      icon: <Trophy className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'combat',
      label: isTr ? 'Avcılık' : 'Combat',
      icon: <Skull className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'exploration',
      label: isTr ? 'Keşif' : 'Exploration',
      icon: <Compass className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'survival',
      label: isTr ? 'Hayatta Kalma' : 'Survival',
      icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      id: 'mastery',
      label: isTr ? 'Ustalık' : 'Mastery',
      icon: <Flame className="w-3.5 h-3.5 shrink-0" />,
    },
  ];

  const formatProgressValue = (spec: AchievementSpec, rawVal: number): string => {
    if (spec.statKey === 'totalSurvivalSeconds') {
      return `${formatSurvivalDuration(Math.min(rawVal, spec.target), isTr)} / ${formatSurvivalDuration(spec.target, isTr)}`;
    }
    return `${Math.min(rawVal, spec.target).toLocaleString('tr-TR')} / ${spec.target.toLocaleString('tr-TR')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#15191E]/92 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievements-modal-heading"
      data-testid="achievements-modal"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#15191E] border border-[#F4EFE6]/16 rounded-lg shadow-[0_24px_60px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#20262D] border-b border-[#F4EFE6]/12 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FFC461]">
              <Award className="w-4 h-4 shrink-0" />
              <span>{isTr ? 'MADALYALAR & OYUN İÇİ UNVANLAR' : 'MEDALS & IN-GAME TITLES'}</span>
            </div>
            <h2
              id="achievements-modal-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#F4EFE6] leading-tight mt-0.5"
            >
              {isTr ? 'BAŞARIMLAR' : 'ACHIEVEMENTS'}{' '}
              <span
                data-testid="achievements-unlocked-count"
                className="font-mono-num text-xl sm:text-2xl text-[#FFC461] ml-1"
              >
                {profile.unlockedIds.length}/{ACHIEVEMENTS_CATALOG.length}
              </span>
            </h2>
          </div>

          <button
            type="button"
            data-testid="close-achievements-btn"
            onClick={onClose}
            aria-label={isTr ? 'Kapat' : 'Close'}
            className="w-11 h-11 rounded-md bg-[#15191E] hover:bg-[#2A323B] border border-[#F4EFE6]/16 text-[#F4EFE6] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Strip: Active Equipped Title + Lifetime Milestones */}
        <div className="px-4 sm:px-6 py-3 bg-[#15191E] border-b border-[#F4EFE6]/10 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md bg-[#20262D] border border-[#FFC461]/40 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-[#FFC461]" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'AKTİF KUŞANILAN UNVAN' : 'ACTIVE EQUIPPED TITLE'}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  data-testid="achievements-active-title"
                  className={`font-display text-lg font-bold tracking-wide ${
                    equippedInfo ? TIER_STYLES[equippedInfo.tier].accentText : 'text-[#B6B0A4]'
                  }`}
                >
                  {equippedInfo
                    ? equippedInfo.label
                    : isTr
                      ? 'Henüz unvan kuşanılmadı'
                      : 'No title equipped yet'}
                </span>
                {equippedSpec && (
                  <button
                    type="button"
                    data-testid="unequip-title-btn"
                    onClick={() => onEquipTitle(null)}
                    className="text-xs font-semibold text-[#B6B0A4] hover:text-[#F4EFE6] underline underline-offset-2 cursor-pointer"
                  >
                    {isTr ? 'Kaldır' : 'Remove'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-t md:border-t-0 border-[#F4EFE6]/10 pt-2.5 md:pt-0">
            <div>
              <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'Zombi Avı' : 'Zombies'}
              </div>
              <div
                data-testid="stat-total-kills"
                className="font-mono-num text-sm font-bold text-[#F4EFE6]"
              >
                {profile.stats.totalKills.toLocaleString('tr-TR')}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'Keşfedilen Alan' : 'Areas'}
              </div>
              <div
                data-testid="stat-total-areas"
                className="font-mono-num text-sm font-bold text-[#66D9C3]"
              >
                {profile.stats.totalAreasDiscovered.toLocaleString('tr-TR')}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'Hayatta Kalma' : 'Survival'}
              </div>
              <div
                data-testid="stat-total-survival"
                className="font-mono-num text-sm font-bold text-[#66D9C3]"
              >
                {formatSurvivalDuration(profile.stats.totalSurvivalSeconds, isTr)}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'En Yüksek Tur' : 'Best Round'}
              </div>
              <div className="font-mono-num text-sm font-bold text-[#FFC461]">
                {profile.stats.highestRound}
              </div>
            </div>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div
          className="px-4 sm:px-6 py-2.5 bg-[#191E24] border-b border-[#F4EFE6]/10 flex items-center gap-1.5 overflow-x-auto shrink-0"
          role="tablist"
          aria-label={isTr ? 'Başarım kategorileri' : 'Achievement categories'}
        >
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`achievement-tab-${cat.id}`}
                onClick={() => setCategory(cat.id)}
                className={`min-h-[44px] px-3.5 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap border ${
                  active
                    ? 'bg-[#20262D] border-[#FFC461] text-[#FFC461]'
                    : 'bg-[#15191E] border-[#F4EFE6]/12 text-[#B6B0A4] hover:border-[#F4EFE6]/30 hover:text-[#F4EFE6]'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Medal Cards Grid */}
        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredItems.map((spec) => {
            const unlocked = unlockedSet.has(spec.id);
            const isEquipped = profile.equippedTitleId === spec.id;
            const currentVal = profile.stats[spec.statKey];
            const pct = Math.max(0, Math.min(100, (currentVal / Math.max(1, spec.target)) * 100));
            const tierStyle = TIER_STYLES[spec.tier];

            return (
              <article
                key={spec.id}
                data-testid={`achievement-card-${spec.id}`}
                data-unlocked={unlocked ? 'true' : 'false'}
                className={`rounded-md p-3.5 border flex items-start gap-3.5 transition-colors ${
                  unlocked
                    ? `bg-[#20262D] ${tierStyle.cardBorder}`
                    : 'bg-[#191E24] border-[#F4EFE6]/10'
                }`}
              >
                <div className="shrink-0 pt-0.5">
                  <MedalEmblem tier={spec.tier} unlocked={unlocked} className="w-14 h-14" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-bold uppercase tracking-wider ${
                          unlocked ? tierStyle.accentText : 'text-[#B6B0A4]/75'
                        }`}
                      >
                        {isTr ? tierStyle.labelTr : tierStyle.labelEn}
                      </div>
                      <h3
                        className={`font-display text-lg font-bold tracking-wide leading-tight ${
                          unlocked ? 'text-[#F4EFE6]' : 'text-[#B6B0A4]'
                        }`}
                      >
                        {isTr ? spec.nameTr : spec.nameEn}
                      </h3>
                    </div>

                    <span
                      className={`font-mono-num text-xs font-bold shrink-0 ${
                        unlocked ? 'text-[#66D9C3]' : 'text-[#B6B0A4]/70'
                      }`}
                    >
                      +{formatTl(spec.rewardTl)}
                    </span>
                  </div>

                  <p className="mt-0.5 text-xs text-[#B6B0A4] leading-snug">
                    {isTr ? spec.descTr : spec.descEn}
                  </p>

                  {/* Progress bar */}
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-xs font-mono-num mb-1">
                      <span className={unlocked ? 'text-[#66D9C3] font-semibold' : 'text-[#B6B0A4]'}>
                        {unlocked
                          ? isTr
                            ? 'Kazanıldı'
                            : 'Unlocked'
                          : isTr
                            ? 'İlerleme'
                            : 'Progress'}
                      </span>
                      <span className="text-[#F4EFE6] font-bold">
                        {formatProgressValue(spec, currentVal)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#15191E] border border-[#F4EFE6]/10 overflow-hidden">
                      <div
                        className={`h-full transition-[width] duration-200 ${
                          unlocked
                            ? 'bg-[#FFC461]'
                            : 'bg-[#66D9C3]/70'
                        }`}
                        style={{ width: `${unlocked ? 100 : pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Special Title & Equip Action */}
                  <div className="mt-2.5 pt-2 border-t border-[#F4EFE6]/10 flex items-center justify-between gap-2">
                    <div className="min-w-0 text-xs truncate">
                      <span className="text-[#B6B0A4]">{isTr ? 'Unvan: ' : 'Title: '}</span>
                      <span
                        className={`font-semibold ${
                          unlocked ? tierStyle.accentText : 'text-[#B6B0A4]'
                        }`}
                      >
                        {isTr ? spec.titleTr : spec.titleEn}
                      </span>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        data-testid={`equip-title-${spec.id}`}
                        onClick={() => onEquipTitle(isEquipped ? null : spec.id)}
                        className={`min-h-[40px] px-3 py-1 rounded text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors border shrink-0 ${
                          isEquipped
                            ? 'bg-[#15191E] border-[#66D9C3] text-[#66D9C3]'
                            : 'bg-[#FFC461] hover:bg-[#FFD07A] border-[#FFE0A3] text-[#15191E]'
                        }`}
                      >
                        {isEquipped && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span>
                          {isEquipped
                            ? isTr
                              ? 'Kuşanıldı'
                              : 'Equipped'
                            : isTr
                              ? 'Unvanı Kuşan'
                              : 'Equip Title'}
                        </span>
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#B6B0A4]/60 shrink-0">
                        {isTr ? 'Kilitli' : 'Locked'}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
