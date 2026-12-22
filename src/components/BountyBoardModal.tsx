import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Cpu,
  Crosshair,
  Flame,
  FlaskConical,
  Gift,
  Hammer,
  RefreshCw,
  ScrollText,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  DAILY_ALL_CLEAR_REWARD,
  DAILY_MISSION_COUNT,
  DAILY_PAID_REROLL_COINS,
  RARE_MATERIALS_CATALOG,
  RARE_MATERIAL_FORGE_RECIPES,
  RARE_MATERIAL_IDS,
  canCraftForgeRecipe,
  formatResetCountdown,
  getMsUntilNextUtcReset,
  isDailyAllClearReady,
  type BountyBoardState,
  type BountyDifficultyTier,
  type BountyRewardBundle,
  type RareMaterialId,
} from '../game/bountyBoard';
import type { GameLanguage } from '../game/settings';
import { useModalFocusTrap } from './useModalFocusTrap';

export type BountyBoardTab = 'daily' | 'quests' | 'forge';

interface BountyBoardModalProps {
  open: boolean;
  state: BountyBoardState;
  language: GameLanguage;
  tlBalance: number;
  coinVault: number;
  bossCores: number;
  feedbackMessage: string | null;
  onClaimDailyMission: (missionId: string) => void;
  onClaimDailyAllClear: () => void;
  onRerollDailyMission: (missionId: string) => void;
  onClaimQuestBounty: (questId: string) => void;
  onCraftForgeRecipe: (recipeId: string) => void;
  onClose: () => void;
}

const ROMAN_TIERS = ['I', 'II', 'III', 'IV', 'V'] as const;

function getDifficultyAccent(difficulty: BountyDifficultyTier): {
  border: string;
  text: string;
  labelTr: string;
  labelEn: string;
} {
  switch (difficulty) {
    case 'bronze':
      return {
        border: 'border-[#D99B66]/45',
        text: 'text-[#E3A974]',
        labelTr: 'BRONZ',
        labelEn: 'BRONZE',
      };
    case 'silver':
      return {
        border: 'border-[#9CC3E6]/45',
        text: 'text-[#B8D7F2]',
        labelTr: 'GÜMÜŞ',
        labelEn: 'SILVER',
      };
    case 'gold':
      return {
        border: 'border-[#FFC461]/55',
        text: 'text-[#FFC461]',
        labelTr: 'ALTIN',
        labelEn: 'GOLD',
      };
    case 'legendary':
      return {
        border: 'border-[#FF7465]/60',
        text: 'text-[#FF7465]',
        labelTr: 'EFSANEVİ',
        labelEn: 'LEGENDARY',
      };
  }
}

function MaterialIcon({ id, className }: { id: RareMaterialId; className?: string }) {
  if (id === 'titanium_alloy') return <Shield className={className} />;
  if (id === 'bio_catalyst') return <FlaskConical className={className} />;
  return <Cpu className={className} />;
}

function RewardStrip({ reward, isTr }: { reward: BountyRewardBundle; isTr: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num tabular-nums">
      {reward.tl > 0 && (
        <span className="font-bold text-[#66D9C3]">+{reward.tl} ₺</span>
      )}
      {reward.bossCores > 0 && (
        <span className="inline-flex items-center gap-1 font-bold text-[#FF7465]">
          <Flame className="w-3.5 h-3.5 shrink-0" />
          +{reward.bossCores} {isTr ? 'Çekirdek' : 'Core'}
        </span>
      )}
      {RARE_MATERIAL_IDS.map((matId) => {
        const amt = reward.materials[matId] ?? 0;
        if (amt <= 0) return null;
        const spec = RARE_MATERIALS_CATALOG[matId];
        return (
          <span
            key={matId}
            className="inline-flex items-center gap-1 font-semibold"
            style={{ color: spec.accentHex }}
            title={isTr ? spec.nameTr : spec.nameEn}
          >
            <MaterialIcon id={matId} className="w-3.5 h-3.5 shrink-0" />
            +{amt} {isTr ? spec.nameTr : spec.nameEn}
          </span>
        );
      })}
      {reward.coins > 0 && (
        <span className="inline-flex items-center gap-1 text-[#FFC461]">
          <Coins className="w-3.5 h-3.5 shrink-0" />
          +{reward.coins}
        </span>
      )}
      {reward.seasonXp > 0 && (
        <span className="text-[#B6B0A4]">+{reward.seasonXp} XP</span>
      )}
    </div>
  );
}

export function BountyBoardModal({
  open,
  state,
  language,
  tlBalance,
  coinVault,
  bossCores,
  feedbackMessage,
  onClaimDailyMission,
  onClaimDailyAllClear,
  onRerollDailyMission,
  onClaimQuestBounty,
  onCraftForgeRecipe,
  onClose,
}: BountyBoardModalProps) {
  const isTr = language === 'tr';
  const [activeTab, setActiveTab] = useState<BountyBoardTab>('daily');
  const [countdownLabel, setCountdownLabel] = useState(() =>
    formatResetCountdown(getMsUntilNextUtcReset())
  );
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(dialogRef, open, onClose);

  useEffect(() => {
    if (!open) return;
    const tick = () => {
      setCountdownLabel(formatResetCountdown(getMsUntilNextUtcReset()));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  if (!open) return null;

  const dailyClaimedCount = state.dailyMissions.filter((m) => m.claimed).length;
  const dailyAllClearReady = isDailyAllClearReady(state);
  const dailyClaimableCount =
    state.dailyMissions.filter((m) => !m.claimed && m.progress >= m.target).length +
    (dailyAllClearReady ? 1 : 0);
  const questClaimableCount = state.questBounties.filter(
    (q) => !q.completedMax && q.progress >= q.target
  ).length;
  const craftableCount = RARE_MATERIAL_FORGE_RECIPES.filter((r) =>
    canCraftForgeRecipe(state.rareMaterials, r)
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#0D1014]/88 backdrop-blur-[2px] pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bounty-board-heading"
      data-testid="bounty-board-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-5xl max-h-[92vh] bg-[#15191E] border border-[#F4EFE6]/16 rounded-lg shadow-[0_28px_72px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden outline-none"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#1A2027] border-b border-[#F4EFE6]/12 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#B6B0A4]">
              <span className="inline-flex items-center gap-1.5 text-[#FFC461]">
                <ScrollText className="w-3.5 h-3.5" />
                {isTr ? 'GÜNLÜK GÖREV & ÖDÜL PANOSU' : 'DAILY MISSION & QUEST BOUNTY BOARD'}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-[#66D9C3]">
                <Clock className="w-3.5 h-3.5" />
                {isTr ? 'Yenilenme:' : 'Reset:'} {countdownLabel} UTC
              </span>
            </div>
            <h2
              id="bounty-board-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#F4EFE6] mt-0.5"
            >
              {isTr ? 'Avcı Kontratları & Nadir Malzeme' : 'Hunter Contracts & Rare Materials'}
            </h2>
          </div>

          <button
            type="button"
            data-testid="close-bounty-board-btn"
            onClick={onClose}
            aria-label={isTr ? 'Kapat' : 'Close'}
            className="min-h-[40px] min-w-[40px] rounded-md bg-[#20262D] hover:bg-[#2B333D] border border-[#F4EFE6]/14 text-[#F4EFE6] inline-flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Currencies & Rare Materials Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#12161B] border-b border-[#F4EFE6]/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm font-mono-num tabular-nums">
            <div className="flex items-center gap-1.5">
              <span className="text-[#B6B0A4] uppercase text-[11px] font-sans font-semibold">
                {isTr ? 'Bakiye' : 'Balance'}:
              </span>
              <span className="font-bold text-[#66D9C3]" data-testid="bounty-tl-balance">
                {tlBalance} ₺
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-[#FFC461]" />
              <span className="font-bold text-[#FFC461]">{coinVault}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#FF7465]" />
              <span className="font-bold text-[#FF7465]">
                {bossCores} {isTr ? 'Boss Çekirdeği' : 'Boss Cores'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-num tabular-nums">
            {RARE_MATERIAL_IDS.map((matId) => {
              const spec = RARE_MATERIALS_CATALOG[matId];
              return (
                <div
                  key={matId}
                  data-testid={`bounty-mat-${matId}`}
                  className="inline-flex items-center gap-1.5"
                  style={{ color: spec.accentHex }}
                >
                  <MaterialIcon id={matId} className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-sans text-[11px] text-[#C8C2B8]">
                    {isTr ? spec.nameTr : spec.nameEn}:
                  </span>
                  <span className="font-bold">{state.rareMaterials[matId]}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 pt-3 bg-[#15191E] border-b border-[#F4EFE6]/12 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            data-testid="bounty-tab-daily"
            onClick={() => setActiveTab('daily')}
            className={`min-h-[42px] px-4 py-2 border-b-2 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === 'daily'
                ? 'border-[#FFC461] text-[#FFC461]'
                : 'border-transparent text-[#B6B0A4] hover:text-[#F4EFE6]'
            }`}
          >
            <Crosshair className="w-4 h-4" />
            <span>{isTr ? 'Günlük Görevler' : 'Daily Missions'}</span>
            {dailyClaimableCount > 0 && (
              <span className="font-mono-num text-xs font-bold text-[#66D9C3]">
                ({dailyClaimableCount})
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="bounty-tab-quests"
            onClick={() => setActiveTab('quests')}
            className={`min-h-[42px] px-4 py-2 border-b-2 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === 'quests'
                ? 'border-[#FFC461] text-[#FFC461]'
                : 'border-transparent text-[#B6B0A4] hover:text-[#F4EFE6]'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>{isTr ? 'Ödül İlanları' : 'Quest Bounties'}</span>
            {questClaimableCount > 0 && (
              <span className="font-mono-num text-xs font-bold text-[#66D9C3]">
                ({questClaimableCount})
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="bounty-tab-forge"
            onClick={() => setActiveTab('forge')}
            className={`min-h-[42px] px-4 py-2 border-b-2 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === 'forge'
                ? 'border-[#FFC461] text-[#FFC461]'
                : 'border-transparent text-[#B6B0A4] hover:text-[#F4EFE6]'
            }`}
          >
            <Hammer className="w-4 h-4" />
            <span>{isTr ? 'Nadir Malzeme Atölyesi' : 'Rare Material Forge'}</span>
            {craftableCount > 0 && (
              <span className="font-mono-num text-xs font-bold text-[#FFC461]">
                ({craftableCount})
              </span>
            )}
          </button>
        </div>

        {/* Inline Feedback Banner */}
        {feedbackMessage && (
          <div
            role="status"
            data-testid="bounty-feedback-banner"
            className="mx-4 sm:mx-6 mt-3 px-3.5 py-2 rounded-md bg-[#1D2B2A] border border-[#66D9C3]/45 text-xs sm:text-sm font-medium text-[#D9FBF2] flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[#66D9C3] shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {activeTab === 'daily' && (
            <>
              {/* Daily All-Clear Bonus Chest */}
              <div
                data-testid="daily-all-clear-card"
                className={`rounded-lg border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  dailyAllClearReady
                    ? 'bg-[#1D2824] border-[#66D9C3]/60'
                    : 'bg-[#1B2027] border-[#F4EFE6]/14'
                }`}
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Gift className="w-5 h-5 text-[#FFC461] shrink-0" />
                    <h3 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#F4EFE6]">
                      {isTr ? 'Günlük Tamamlama Sandığı' : 'Daily All-Clear Bounty Chest'}
                    </h3>
                    <span className="font-mono-num tabular-nums text-xs font-bold text-[#FFC461]">
                      {dailyClaimedCount}/{DAILY_MISSION_COUNT}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#B6B0A4]">
                    {isTr
                      ? 'Bugünün 4 günlük görevini tamamlayıp teslim ettiğinde büyük TL ve nadir malzeme sandığı açılır.'
                      : 'Claim all 4 daily missions today to unlock the high-value Turkish Lira and rare material chest.'}
                  </p>
                  <RewardStrip reward={DAILY_ALL_CLEAR_REWARD} isTr={isTr} />
                </div>

                <div className="shrink-0 flex items-center gap-3">
                  {state.dailyBonusClaimed ? (
                    <div className="px-4 py-2.5 rounded-md bg-[#20262D] border border-[#66D9C3]/35 text-[#66D9C3] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isTr ? 'Alındı' : 'Claimed'}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid="claim-daily-all-clear-btn"
                      disabled={!dailyAllClearReady}
                      onClick={onClaimDailyAllClear}
                      className={`min-h-[44px] px-5 py-2 rounded-md font-display text-base font-bold tracking-wider uppercase transition-colors ${
                        dailyAllClearReady
                          ? 'bg-[#FFC461] hover:bg-[#FFD07A] text-[#15191E] border border-[#FFE0A3] cursor-pointer'
                          : 'bg-[#20262D] text-[#7E7A72] border border-[#F4EFE6]/10 cursor-not-allowed'
                      }`}
                    >
                      {isTr ? 'Sandığı Aç' : 'Claim Chest'}
                    </button>
                  )}
                </div>
              </div>

              {/* 4 Daily Mission Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {state.dailyMissions.map((mission) => {
                  const diff = getDifficultyAccent(mission.difficulty);
                  const pct = Math.min(100, Math.round((mission.progress / Math.max(1, mission.target)) * 100));
                  const isReady = !mission.claimed && mission.progress >= mission.target;
                  const canAffordReroll =
                    state.freeRerollsLeft > 0 || coinVault >= DAILY_PAID_REROLL_COINS;

                  return (
                    <div
                      key={mission.id}
                      data-testid={`daily-mission-card-${mission.templateId}`}
                      className={`rounded-lg border p-4 flex flex-col justify-between gap-3 bg-[#1A2027] ${
                        mission.claimed
                          ? 'border-[#66D9C3]/25 opacity-75'
                          : isReady
                            ? 'border-[#66D9C3]/65 bg-[#1B2725]'
                            : diff.border
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className={`text-[11px] font-bold uppercase tracking-[0.14em] ${diff.text}`}>
                              {isTr ? diff.labelTr : diff.labelEn}
                            </div>
                            <h4 className="font-display text-lg font-bold tracking-wide text-[#F4EFE6] leading-tight">
                              {isTr ? mission.titleTr : mission.titleEn}
                            </h4>
                          </div>
                          {!mission.claimed && !isReady && (
                            <button
                              type="button"
                              data-testid={`reroll-mission-${mission.templateId}`}
                              disabled={!canAffordReroll}
                              onClick={() => onRerollDailyMission(mission.id)}
                              title={
                                state.freeRerollsLeft > 0
                                  ? isTr
                                    ? 'Günlük 1 ücretsiz görev değişimi'
                                    : '1 free daily mission reroll'
                                  : isTr
                                    ? `${DAILY_PAID_REROLL_COINS} Coin ile görevi değiştir`
                                    : `Reroll mission for ${DAILY_PAID_REROLL_COINS} Coins`
                              }
                              className={`min-h-[34px] px-2.5 py-1 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                                canAffordReroll
                                  ? 'bg-[#20262D] hover:bg-[#2B333D] border-[#F4EFE6]/16 text-[#F4EFE6] cursor-pointer'
                                  : 'bg-[#171B20] border-[#F4EFE6]/8 text-[#6E6B65] cursor-not-allowed'
                              }`}
                            >
                              <RefreshCw className="w-3.5 h-3.5 text-[#FFC461]" />
                              <span>
                                {state.freeRerollsLeft > 0
                                  ? isTr
                                    ? 'Ücretsiz'
                                    : 'Free'
                                  : `${DAILY_PAID_REROLL_COINS} C`}
                              </span>
                            </button>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm text-[#B6B0A4]">
                          {isTr ? mission.descriptionTr : mission.descriptionEn}
                        </p>

                        {/* Progress Bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-mono-num tabular-nums">
                            <span className="text-[#B6B0A4]">{isTr ? 'İlerleme' : 'Progress'}</span>
                            <span className={isReady || mission.claimed ? 'text-[#66D9C3] font-bold' : 'text-[#F4EFE6] font-semibold'}>
                              {mission.progress} / {mission.target}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-sm bg-[#101418] overflow-hidden border border-[#F4EFE6]/10">
                            <div
                              className={`h-full transition-all duration-300 ${
                                mission.claimed || isReady ? 'bg-[#66D9C3]' : 'bg-[#FFC461]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#F4EFE6]/10 flex flex-wrap items-center justify-between gap-2">
                        <RewardStrip reward={mission.reward} isTr={isTr} />

                        {mission.claimed ? (
                          <span className="text-xs font-bold uppercase tracking-wider text-[#66D9C3] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" />
                            {isTr ? 'Teslim Edildi' : 'Claimed'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`claim-daily-${mission.templateId}`}
                            disabled={!isReady}
                            onClick={() => onClaimDailyMission(mission.id)}
                            className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-colors ${
                              isReady
                                ? 'bg-[#66D9C3] hover:bg-[#7DE5D1] text-[#11171B] cursor-pointer'
                                : 'bg-[#20262D] text-[#7E7A72] border border-[#F4EFE6]/10 cursor-not-allowed'
                            }`}
                          >
                            {isReady
                              ? isTr
                                ? 'Ödülü Al'
                                : 'Claim Reward'
                              : isTr
                                ? 'Devam Ediyor'
                                : 'In Progress'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'quests' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {state.questBounties.map((quest) => {
                const pct = Math.min(100, Math.round((quest.progress / Math.max(1, quest.target)) * 100));
                const isReady = !quest.completedMax && quest.progress >= quest.target;
                const roman = ROMAN_TIERS[Math.min(ROMAN_TIERS.length - 1, quest.tier - 1)];

                return (
                  <div
                    key={quest.id}
                    data-testid={`quest-bounty-card-${quest.id}`}
                    className={`rounded-lg border p-4 flex flex-col justify-between gap-3 bg-[#1A2027] ${
                      quest.completedMax
                        ? 'border-[#66D9C3]/30 opacity-80'
                        : isReady
                          ? 'border-[#FFC461]/70 bg-[#23211A]'
                          : 'border-[#F4EFE6]/14'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFC461]">
                            {isTr ? `KADEME ${roman} / V` : `TIER ${roman} / V`}
                          </div>
                          <h4 className="font-display text-lg font-bold tracking-wide text-[#F4EFE6] leading-tight">
                            {isTr ? quest.titleTr : quest.titleEn}
                          </h4>
                        </div>
                        <span className="font-mono-num text-xs font-bold text-[#66D9C3] shrink-0">
                          +{quest.reward.tl} ₺
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-[#B6B0A4]">
                        {isTr ? quest.descriptionTr : quest.descriptionEn}
                      </p>

                      {/* Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono-num tabular-nums">
                          <span className="text-[#B6B0A4]">{isTr ? 'Kontrat İlerlemesi' : 'Contract Progress'}</span>
                          <span className={isReady || quest.completedMax ? 'text-[#FFC461] font-bold' : 'text-[#F4EFE6] font-semibold'}>
                            {quest.progress} / {quest.target}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-sm bg-[#101418] overflow-hidden border border-[#F4EFE6]/10">
                          <div
                            className={`h-full transition-all duration-300 ${
                              quest.completedMax ? 'bg-[#66D9C3]' : isReady ? 'bg-[#FFC461]' : 'bg-[#7FD1FF]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#F4EFE6]/10 flex flex-wrap items-center justify-between gap-2">
                      <RewardStrip reward={quest.reward} isTr={isTr} />

                      {quest.completedMax ? (
                        <span className="text-xs font-bold uppercase tracking-wider text-[#66D9C3] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          {isTr ? 'Tamamlandı' : 'Maxed'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-testid={`claim-quest-${quest.id}`}
                          disabled={!isReady}
                          onClick={() => onClaimQuestBounty(quest.id)}
                          className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-colors ${
                            isReady
                              ? 'bg-[#FFC461] hover:bg-[#FFD07A] text-[#15191E] cursor-pointer'
                              : 'bg-[#20262D] text-[#7E7A72] border border-[#F4EFE6]/10 cursor-not-allowed'
                          }`}
                        >
                          {isReady
                            ? quest.tier < quest.maxTier
                              ? isTr
                                ? 'Ödülü Al & Yükselt'
                                : 'Claim & Escalate'
                              : isTr
                                ? 'Son Ödülü Al'
                                : 'Claim Final'
                            : isTr
                              ? 'Aktif Kontrat'
                              : 'Active'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'forge' && (
            <div className="space-y-4">
              {/* Rare Materials Inventory Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {RARE_MATERIAL_IDS.map((matId) => {
                  const spec = RARE_MATERIALS_CATALOG[matId];
                  const qty = state.rareMaterials[matId];
                  return (
                    <div
                      key={matId}
                      className="rounded-lg bg-[#1A2027] border border-[#F4EFE6]/14 p-3.5 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-9 h-9 rounded-md bg-[#12161B] border border-[#F4EFE6]/12 flex items-center justify-center shrink-0"
                            style={{ color: spec.accentHex }}
                          >
                            <MaterialIcon id={matId} className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div
                              className="text-[10px] font-bold uppercase tracking-[0.14em]"
                              style={{ color: spec.accentHex }}
                            >
                              {spec.rarity}
                            </div>
                            <div className="font-display text-base font-bold text-[#F4EFE6] truncate">
                              {isTr ? spec.nameTr : spec.nameEn}
                            </div>
                          </div>
                        </div>
                        <span
                          className="font-mono-num tabular-nums text-2xl font-bold"
                          style={{ color: spec.accentHex }}
                        >
                          {qty}
                        </span>
                      </div>
                      <p className="text-xs text-[#B6B0A4] leading-snug">
                        {isTr ? spec.descriptionTr : spec.descriptionEn}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Forge Recipes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {RARE_MATERIAL_FORGE_RECIPES.map((recipe) => {
                  const craftable = canCraftForgeRecipe(state.rareMaterials, recipe);
                  return (
                    <div
                      key={recipe.id}
                      data-testid={`forge-recipe-${recipe.id}`}
                      className={`rounded-lg border p-4 flex flex-col justify-between gap-3 bg-[#1A2027] ${
                        craftable ? 'border-[#66D9C3]/55' : 'border-[#F4EFE6]/12'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <h4
                          className="font-display text-lg font-bold tracking-wide"
                          style={{ color: recipe.accentHex }}
                        >
                          {isTr ? recipe.titleTr : recipe.titleEn}
                        </h4>
                        <p className="text-xs sm:text-sm text-[#B6B0A4]">
                          {isTr ? recipe.descriptionTr : recipe.descriptionEn}
                        </p>

                        {/* Cost Strip */}
                        <div className="pt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num tabular-nums">
                          <span className="font-sans text-[11px] uppercase tracking-wider text-[#8C877E]">
                            {isTr ? 'Gereken:' : 'Cost:'}
                          </span>
                          {RARE_MATERIAL_IDS.map((matId) => {
                            const req = recipe.cost[matId] ?? 0;
                            if (req <= 0) return null;
                            const owned = state.rareMaterials[matId];
                            const hasEnough = owned >= req;
                            const spec = RARE_MATERIALS_CATALOG[matId];
                            return (
                              <span
                                key={matId}
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  hasEnough ? 'text-[#F4EFE6]' : 'text-[#FF7465]'
                                }`}
                              >
                                <MaterialIcon id={matId} className="w-3.5 h-3.5 shrink-0" />
                                {owned}/{req} {isTr ? spec.nameTr : spec.nameEn}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#F4EFE6]/10 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num tabular-nums">
                          {recipe.reward.tl > 0 && (
                            <span className="font-bold text-[#66D9C3]">+{recipe.reward.tl} ₺</span>
                          )}
                          {recipe.reward.bossCores > 0 && (
                            <span className="font-bold text-[#FF7465]">
                              +{recipe.reward.bossCores} {isTr ? 'Çekirdek' : 'Cores'}
                            </span>
                          )}
                          {recipe.reward.coins > 0 && (
                            <span className="font-bold text-[#FFC461]">+{recipe.reward.coins} Coin</span>
                          )}
                          {recipe.reward.seasonXp > 0 && (
                            <span className="text-[#B6B0A4]">+{recipe.reward.seasonXp} XP</span>
                          )}
                        </div>

                        <button
                          type="button"
                          data-testid={`craft-recipe-${recipe.id}`}
                          disabled={!craftable}
                          onClick={() => onCraftForgeRecipe(recipe.id)}
                          className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-colors ${
                            craftable
                              ? 'bg-[#FFC461] hover:bg-[#FFD07A] text-[#15191E] cursor-pointer'
                              : 'bg-[#20262D] text-[#7E7A72] border border-[#F4EFE6]/10 cursor-not-allowed'
                          }`}
                        >
                          {isTr ? 'Rafine Et' : 'Refine'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Lifetime Summary */}
        <div className="px-4 sm:px-6 py-3 bg-[#12161B] border-t border-[#F4EFE6]/12 flex flex-wrap items-center justify-between gap-2 text-xs text-[#B6B0A4]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-num tabular-nums">
            <span>
              {isTr ? 'Toplam Ödül TL:' : 'Board TL Earned:'}{' '}
              <strong className="text-[#66D9C3]">{state.totalTlEarnedFromBoard} ₺</strong>
            </span>
            <span>
              {isTr ? 'Tamamlanan Günlük:' : 'Dailies Cleared:'}{' '}
              <strong className="text-[#F4EFE6]">{state.totalDailyCompleted}</strong>
            </span>
            <span>
              {isTr ? 'Kontrat Kademesi:' : 'Bounties Cleared:'}{' '}
              <strong className="text-[#FFC461]">{state.totalQuestsCompleted}</strong>
            </span>
          </div>
          <span className="text-[11px] text-[#8C877E]">
            {isTr
              ? 'Görevler her gece 00:00 UTC saatinde otomatik yenilenir.'
              : 'Daily missions refresh automatically every day at 00:00 UTC.'}
          </span>
        </div>
      </div>
    </div>
  );
}
