import React from 'react';
import { X, CalendarCheck, Award, Check } from 'lucide-react';
import {
  DAILY_STREAK_REWARDS,
  SEASON_PASS_TIERS,
  canClaimDailyReward,
  getCurrentSeasonTier,
  getNextDailyStreakDay,
  type SeasonPassState,
} from '../game/seasonPass';

interface SeasonPassModalProps {
  open: boolean;
  onClose: () => void;
  seasonState: SeasonPassState;
  onClaimDaily: () => void;
  onClaimTier: (tier: number) => void;
  lang?: 'tr' | 'en';
}

export const SeasonPassModal: React.FC<SeasonPassModalProps> = ({
  open,
  onClose,
  seasonState,
  onClaimDaily,
  onClaimTier,
  lang = 'tr',
}) => {
  if (!open) return null;
  const isTr = lang === 'tr';
  const currentTier = getCurrentSeasonTier(seasonState.xp);
  const dailyReady = canClaimDailyReward(seasonState);
  const nextDay = getNextDailyStreakDay(seasonState);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E12]/80 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#15191E] border border-[#F4EFE6]/15 rounded-xl shadow-2xl overflow-hidden text-[#F4EFE6]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F4EFE6]/10 bg-[#20262D]/70">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-[#FFC461]" />
            <div>
              <h2 className="text-lg font-extrabold tracking-wide uppercase">
                {isTr ? 'Sezon 1: Gece Devriyesi & Günlük Seri' : 'Season 1: Night Patrol & Daily Streak'}
              </h2>
              <p className="text-xs text-[#B6B0A4]">
                {isTr
                  ? `Kademe ${currentTier} / 30 · ${seasonState.xp.toLocaleString('tr-TR')} Sezon XP`
                  : `Tier ${currentTier} / 30 · ${seasonState.xp.toLocaleString('en-US')} Season XP`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTr ? 'Kapat' : 'Close'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[#20262D] hover:bg-[#2A313A] border border-[#F4EFE6]/12"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {/* 7-Day Daily Streak */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-[#66D9C3]" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider">
                  {isTr ? '7 Günlük Giriş Serisi' : '7-Day Login Streak'}
                </h3>
              </div>
              <button
                type="button"
                disabled={!dailyReady}
                onClick={onClaimDaily}
                className="min-h-[44px] px-4 rounded-lg text-xs font-extrabold uppercase tracking-wide transition bg-[#66D9C3] text-[#15191E] hover:bg-[#7CE3D0] disabled:bg-[#20262D] disabled:text-[#B6B0A4] disabled:cursor-not-allowed"
              >
                {dailyReady
                  ? isTr
                    ? `Gün ${nextDay} Ödülünü Al`
                    : `Claim Day ${nextDay}`
                  : isTr
                    ? 'Bugünkü Ödül Alındı'
                    : 'Claimed Today'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
              {DAILY_STREAK_REWARDS.map((d) => {
                const claimed = d.day <= seasonState.dailyStreak && (!dailyReady || d.day < nextDay);
                const isTodayTarget = dailyReady && d.day === nextDay;
                return (
                  <div
                    key={d.day}
                    className={`p-2.5 rounded-lg border text-center flex flex-col justify-between gap-1 ${
                      isTodayTarget
                        ? 'bg-[#20262D] border-[#66D9C3]'
                        : claimed
                          ? 'bg-[#1A2026] border-[#F4EFE6]/10 opacity-70'
                          : 'bg-[#20262D]/60 border-[#F4EFE6]/10'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-[#B6B0A4]">
                      {isTr ? `GÜN ${d.day}` : `DAY ${d.day}`}
                    </div>
                    <div className="text-xs font-extrabold text-[#FFC461] leading-tight">
                      {isTr ? d.labelTr : d.labelEn}
                    </div>
                    <div className="text-[10px] font-bold text-[#66D9C3]">
                      {claimed ? '✓' : isTodayTarget ? (isTr ? 'HAZIR' : 'READY') : '·'}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 30-Tier Season Pass */}
          <section className="space-y-3">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#F4EFE6]">
              {isTr ? '30 Kademeli Ücretsiz Sezon Yolu' : '30-Tier Free Season Track'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {SEASON_PASS_TIERS.map((spec) => {
                const unlocked = spec.tier <= currentTier;
                const claimed = seasonState.claimedTiers.includes(spec.tier);
                return (
                  <div
                    key={spec.tier}
                    className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${
                      unlocked && !claimed
                        ? 'bg-[#20262D] border-[#FFC461]'
                        : 'bg-[#20262D]/60 border-[#F4EFE6]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#B6B0A4]">
                        {isTr ? `KADEME ${spec.tier}` : `TIER ${spec.tier}`}
                      </span>
                      <span className="text-[11px] text-[#B6B0A4]">{spec.xpRequired} XP</span>
                    </div>
                    <div className="text-sm font-bold text-[#F4EFE6]">
                      {isTr ? spec.labelTr : spec.labelEn}
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked || claimed}
                      onClick={() => onClaimTier(spec.tier)}
                      className="min-h-[44px] w-full rounded-lg text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 transition bg-[#FFC461] text-[#15191E] hover:bg-[#FFD27F] disabled:bg-[#15191E] disabled:text-[#B6B0A4] disabled:cursor-not-allowed"
                    >
                      {claimed ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#66D9C3]" />
                          <span>{isTr ? 'ALINDI' : 'CLAIMED'}</span>
                        </>
                      ) : unlocked ? (
                        <span>{isTr ? 'ÖDÜLÜ AL' : 'CLAIM'}</span>
                      ) : (
                        <span>{isTr ? 'KİLİTLİ' : 'LOCKED'}</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
