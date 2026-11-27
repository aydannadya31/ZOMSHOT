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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#090c0e]/92 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievements-modal-heading"
      data-testid="achievements-modal"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#13171a] border-2 border-[#755c34] rounded-lg shadow-[0_24px_60px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#181c20] border-b border-[#332c22] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#f2c864]">
              <Award className="w-4 h-4 shrink-0" />
              <span>{isTr ? 'MADALYALAR & OYUN İÇİ UNVANLAR' : 'MEDALS & IN-GAME TITLES'}</span>
            </div>
            <h2
              id="achievements-modal-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f6eedb] leading-tight mt-0.5"
            >
              {isTr ? 'BAŞARIMLAR' : 'ACHIEVEMENTS'}{' '}
              <span
                data-testid="achievements-unlocked-count"
                className="font-mono-num text-xl sm:text-2xl text-[#f2c864] ml-1"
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
            className="w-10 h-10 rounded-md bg-[#22272c] hover:bg-[#2d343b] border border-[#4a4236] text-[#e5dccb] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Strip: Active Equipped Title + Lifetime Milestones */}
        <div className="px-4 sm:px-6 py-3 bg-[#101417] border-b border-[#292722] flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md bg-[#1d1a13] border border-[#755c34] flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-[#f7cf6a]" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#a89e8c]">
                {isTr ? 'AKTİF KUŞANILAN UNVAN' : 'ACTIVE EQUIPPED TITLE'}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  data-testid="achievements-active-title"
                  className={`font-display text-lg font-bold tracking-wide ${
                    equippedInfo ? TIER_STYLES[equippedInfo.tier].accentText : 'text-[#8c8478]'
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
                    className="text-[11px] font-semibold text-[#c9beb0] hover:text-white underline underline-offset-2 cursor-pointer"
                  >
                    {isTr ? 'Kaldır' : 'Remove'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-t md:border-t-0 border-[#242320] pt-2.5 md:pt-0">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#9c9282]">
                {isTr ? 'Zombi Avı' : 'Zombies'}
              </div>
              <div
                data-testid="stat-total-kills"
                className="font-mono-num text-sm font-bold text-[#f5edd8]"
              >
                {profile.stats.totalKills.toLocaleString('tr-TR')}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#9c9282]">
                {isTr ? 'Keşfedilen Alan' : 'Areas'}
              </div>
              <div
                data-testid="stat-total-areas"
                className="font-mono-num text-sm font-bold text-[#7be0ad]"
              >
                {profile.stats.totalAreasDiscovered.toLocaleString('tr-TR')}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#9c9282]">
                {isTr ? 'Hayatta Kalma' : 'Survival'}
              </div>
              <div
                data-testid="stat-total-survival"
                className="font-mono-num text-sm font-bold text-[#7cc8f7]"
              >
                {formatSurvivalDuration(profile.stats.totalSurvivalSeconds, isTr)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#9c9282]">
                {isTr ? 'En Yüksek Tur' : 'Best Round'}
              </div>
              <div className="font-mono-num text-sm font-bold text-[#f2c864]">
                {profile.stats.highestRound}
              </div>
            </div>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div
          className="px-4 sm:px-6 py-2.5 bg-[#14181b] border-b border-[#262522] flex items-center gap-1.5 overflow-x-auto shrink-0"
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
                className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap border ${
                  active
                    ? 'bg-[#2a2417] border-[#e0ab43] text-[#ffdfa0]'
                    : 'bg-[#191d21] border-[#302e2a] text-[#b5aa98] hover:border-[#5c5345] hover:text-[#f2eadb]'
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
                    ? `${tierStyle.cardBg} ${tierStyle.cardBorder}`
                    : 'bg-[#14171a]/80 border-[#2b2a27]'
                }`}
              >
                <div className="shrink-0 pt-0.5">
                  <MedalEmblem tier={spec.tier} unlocked={unlocked} className="w-14 h-14" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          unlocked ? tierStyle.accentText : 'text-[#857e73]'
                        }`}
                      >
                        {isTr ? tierStyle.labelTr : tierStyle.labelEn}
                      </div>
                      <h3
                        className={`font-display text-lg font-bold tracking-wide leading-tight ${
                          unlocked ? 'text-[#f6eedb]' : 'text-[#b5aca0]'
                        }`}
                      >
                        {isTr ? spec.nameTr : spec.nameEn}
                      </h3>
                    </div>

                    <span
                      className={`font-mono-num text-xs font-bold shrink-0 ${
                        unlocked ? 'text-[#62f0b8]' : 'text-[#7f8c86]'
                      }`}
                    >
                      +{formatTl(spec.rewardTl)}
                    </span>
                  </div>

                  <p className="mt-0.5 text-xs text-[#aba292] leading-snug">
                    {isTr ? spec.descTr : spec.descEn}
                  </p>

                  {/* Progress bar */}
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono-num mb-1">
                      <span className={unlocked ? 'text-[#70f2bc] font-semibold' : 'text-[#968e80]'}>
                        {unlocked
                          ? isTr
                            ? 'Kazanıldı'
                            : 'Unlocked'
                          : isTr
                            ? 'İlerleme'
                            : 'Progress'}
                      </span>
                      <span className="text-[#ded6c6] font-bold">
                        {formatProgressValue(spec, currentVal)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#0e1113] border border-[#242422] overflow-hidden">
                      <div
                        className={`h-full transition-[width] duration-200 ${
                          unlocked
                            ? 'bg-gradient-to-r from-[#d4962a] to-[#ffd966]'
                            : 'bg-[#4f6e62]'
                        }`}
                        style={{ width: `${unlocked ? 100 : pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Special Title & Equip Action */}
                  <div className="mt-2.5 pt-2 border-t border-[#292723] flex items-center justify-between gap-2">
                    <div className="min-w-0 text-xs truncate">
                      <span className="text-[#8f877b]">{isTr ? 'Unvan: ' : 'Title: '}</span>
                      <span
                        className={`font-semibold ${
                          unlocked ? tierStyle.accentText : 'text-[#9c958a]'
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
                        className={`min-h-[32px] px-3 py-1 rounded text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors border shrink-0 ${
                          isEquipped
                            ? 'bg-[#1a3b2e] border-[#62f0b8] text-[#9ffce0]'
                            : 'bg-[#2a2216] hover:bg-[#3a2e1d] border-[#c49237] text-[#ffe1a6]'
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
                      <span className="text-[11px] font-semibold text-[#756f66] shrink-0">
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
