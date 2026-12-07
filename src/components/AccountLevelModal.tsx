import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Coins,
  Flame,
  Heart,
  Shield,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  computeAccountLevelBonus,
  computeLeaderboardRanking,
  formatScorePoints,
  getNextAccountLevelCost,
  type AccountProgressionState,
} from '../game/accountLevel';
import type { GameLanguage } from '../game/settings';
import { HoldRepeatButton } from './HoldRepeatButton';

interface AccountLevelModalProps {
  progression: AccountProgressionState;
  achievementsCount: number;
  highestRound: number;
  unlockedMapsCount: number;
  isGoogleSignedIn: boolean;
  language: GameLanguage;
  onBuyLevel: () => {
    ok: boolean;
    cost: number;
    newLevel?: number;
    reason?: 'insufficient_points' | 'max_level';
  };
  onClose: () => void;
}

export function AccountLevelModal({
  progression,
  achievementsCount,
  highestRound,
  unlockedMapsCount,
  isGoogleSignedIn,
  language,
  onBuyLevel,
  onClose,
}: AccountLevelModalProps) {
  const isTr = language === 'tr';
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const nextCost = getNextAccountLevelCost(progression.accountLevel);
  const canAfford = progression.scorePoints >= nextCost;

  const currentBonus = computeAccountLevelBonus(progression.accountLevel);
  const nextBonus = computeAccountLevelBonus(progression.accountLevel + 1);

  const currentRanking = computeLeaderboardRanking({
    scorePoints: progression.scorePoints,
    achievementsCount,
    accountLevel: progression.accountLevel,
    highestRound,
    unlockedMapsCount,
  });

  const projectedRanking = computeLeaderboardRanking({
    scorePoints: Math.max(0, progression.scorePoints - nextCost),
    achievementsCount,
    accountLevel: progression.accountLevel + 1,
    highestRound,
    unlockedMapsCount,
  });

  const rankingDelta = projectedRanking.rankingScore - currentRanking.rankingScore;

  const handleBuy = (): boolean => {
    const res = onBuyLevel();
    if (res.ok) {
      const newLv = res.newLevel ?? progression.accountLevel + 1;
      setFeedback({
        kind: 'success',
        text: isTr
          ? `Avcı Seviyesi Lv.${newLv} satın alındı! (-${formatScorePoints(res.cost)} Puan · Yeni oyunlara ekstra başlangıç avantajı aktif)`
          : `Hunter Level Lv.${newLv} unlocked! (-${formatScorePoints(res.cost)} pts · Extra starting advantage active for all new runs)`,
      });
    } else if (res.reason === 'max_level') {
      setFeedback({
        kind: 'error',
        text: isTr ? 'Maksimum Avcı Seviyesine ulaştın!' : 'Maximum Hunter Level reached!',
      });
    } else {
      setFeedback({
        kind: 'error',
        text: isTr
          ? `Yetersiz puan! Lv.${progression.accountLevel + 1} için ${formatScorePoints(res.cost)} Puan gerekiyor.`
          : `Not enough points! Need ${formatScorePoints(res.cost)} pts for Lv.${progression.accountLevel + 1}.`,
      });
    }
    return res.ok;
  };

  const statRows = [
    {
      icon: Heart,
      color: 'text-[#ff7582]',
      label: isTr ? 'Ekstra Başlangıç Canı' : 'Extra Starting HP',
      cur: `+${currentBonus.bonusMaxHp}`,
      next: `+${nextBonus.bonusMaxHp}`,
    },
    {
      icon: Shield,
      color: 'text-[#70c0ff]',
      label: isTr ? 'Ekstra Başlangıç Kalkanı' : 'Extra Starting Shield',
      cur: `+${currentBonus.bonusMaxShield}`,
      next: `+${nextBonus.bonusMaxShield}`,
    },
    {
      icon: Flame,
      color: 'text-[#ff9c4a]',
      label: isTr ? 'Ekstra Silah Hasarı' : 'Bonus Weapon Damage',
      cur: `+%${currentBonus.bonusDamagePct}`,
      next: `+%${nextBonus.bonusDamagePct}`,
    },
    {
      icon: Zap,
      color: 'text-[#6bf2c8]',
      label: isTr ? 'Ekstra Hareket Hızı' : 'Bonus Move Speed',
      cur: `+%${currentBonus.bonusSpeedPct}`,
      next: `+%${nextBonus.bonusSpeedPct}`,
    },
    {
      icon: Coins,
      color: 'text-[#ffd15c]',
      label: isTr ? 'Başlangıç Altını' : 'Starter Gold',
      cur: `+${currentBonus.startingCoins}`,
      next: `+${nextBonus.startingCoins}`,
    },
    {
      icon: Sparkles,
      color: 'text-[#c2a3ff]',
      label: isTr ? 'Pasif Zırh & Barikat' : 'Passive Armor & Barricades',
      cur: `+%${Math.round(currentBonus.bonusArmor * 100)} · +${currentBonus.bonusStartingMaterials}`,
      next: `+%${Math.round(nextBonus.bonusArmor * 100)} · +${nextBonus.bonusStartingMaterials}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#15191E]/92 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-level-title"
      data-testid="account-level-modal"
    >
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-[#15191E] border border-[#F4EFE6]/16 rounded-lg shadow-[0_24px_64px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#20262D] border-b border-[#F4EFE6]/12">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#FFC461]">
              <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{isTr ? 'KALICI AVCI GELİŞİMİ' : 'PERMANENT HUNTER PROGRESSION'}</span>
            </div>
            <h2
              id="account-level-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#F4EFE6] leading-tight mt-0.5"
            >
              {isTr ? 'PUANLA SEVİYE SATIN AL' : 'BUY PERMANENT LEVELS'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'Mevcut Puan' : 'Available Points'}
              </div>
              <div
                data-testid="account-score-points"
                className="font-mono-num text-xl sm:text-2xl font-bold text-[#FFC461] leading-none"
              >
                {formatScorePoints(progression.scorePoints)} P
              </div>
            </div>

            <button
              type="button"
              data-testid="close-account-level-btn"
              onClick={onClose}
              aria-label={isTr ? 'Kapat' : 'Close'}
              className="w-11 h-11 rounded-md bg-[#15191E] hover:bg-[#2A323B] border border-[#F4EFE6]/16 text-[#F4EFE6] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
          {/* Level Overview + Separate Advantage Explanation */}
          <div className="rounded-lg bg-[#20262D] border border-[#F4EFE6]/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-2.5">
                <span
                  data-testid="account-level-value"
                  className="font-display text-3xl font-bold text-[#FFC461] leading-none"
                >
                  Lv.{progression.accountLevel}
                </span>
                <span className="font-mono-num text-xs text-[#66D9C3] font-semibold">
                  ∞ {isTr ? 'Sınırsız' : 'Unlimited'}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#B6B0A4] leading-relaxed max-w-md">
                {isTr
                  ? 'Satın aldığın kalıcı leveller, her yeni oyuna sıfırdan başlarken oyun içi geliştirmelerden (W·H·S·A) ayrı olarak ekstra başlangıç avantajı sağlar.'
                  : 'Purchased permanent levels grant an extra starting advantage on every fresh run, completely separate from in-game W·H·S·A upgrades.'}
              </p>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">
                {isTr ? 'Harcanan Toplam Puan' : 'Total Points Spent'}
              </div>
              <div className="font-mono-num text-sm font-bold text-[#F4EFE6]">
                {formatScorePoints(progression.totalScoreSpent)} P
              </div>
            </div>
          </div>

          {feedback && (
            <div
              role="status"
              data-testid="account-level-feedback"
              className={`px-3.5 py-2.5 rounded-md border text-xs sm:text-sm font-semibold ${
                feedback.kind === 'success'
                  ? 'bg-[#20262D] border-[#66D9C3]/55 text-[#66D9C3]'
                  : 'bg-[#20262D] border-[#FF7465]/55 text-[#FF7465]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Separate Starting Bonus Grid */}
          <div>
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#B6B0A4] mb-2">
              <span>{isTr ? 'Oyun İçi Geliştirmelerden Ayrı Başlangıç Avantajları' : 'Separate Starting Advantages'}</span>
              <span className="font-mono-num text-[#FFC461]">
                Lv.{progression.accountLevel} → Lv.{progression.accountLevel + 1}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {statRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.label}
                    className="rounded-md bg-[#20262D] border border-[#F4EFE6]/10 px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${row.color}`} />
                      <span className="text-xs text-[#F4EFE6] truncate">{row.label}</span>
                    </div>
                    <div className="font-mono-num text-xs font-bold shrink-0">
                      <span className="text-[#F4EFE6]">{row.cur}</span>
                      <span className="text-[#B6B0A4]/60 mx-1">→</span>
                      <span className="text-[#66D9C3]">{row.next}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Leaderboard Impact Breakdown */}
          <div
            data-testid="account-level-leaderboard-impact"
            className="rounded-lg bg-[#20262D] border border-[#F4EFE6]/12 p-3.5"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFC461]">
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>{isTr ? 'Liderlik Tablosu Etkisi' : 'Leaderboard Ranking Impact'}</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#FFC461]">
                {formatScorePoints(currentRanking.rankingScore)}
                <span className={rankingDelta < 0 ? 'text-[#FF7465] ml-1.5' : 'text-[#66D9C3] ml-1.5'}>
                  ({rankingDelta >= 0 ? `+${rankingDelta}` : rankingDelta})
                </span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono-num">
              <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 py-1.5 px-2">
                <div className="text-[#B6B0A4] text-xs uppercase">{isTr ? 'Başarım' : 'Medals'}</div>
                <div className="font-bold text-[#FFC461]">{formatScorePoints(currentRanking.achievementScore)}</div>
              </div>
              <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 py-1.5 px-2">
                <div className="text-[#B6B0A4] text-xs uppercase">{isTr ? 'Gelişim' : 'Progress'}</div>
                <div className="font-bold text-[#66D9C3]">{formatScorePoints(currentRanking.developmentScore)}</div>
              </div>
              <div className="rounded bg-[#15191E] border border-[#F4EFE6]/10 py-1.5 px-2">
                <div className="text-[#B6B0A4] text-xs uppercase">{isTr ? 'Mevcut Puan' : 'Points'}</div>
                <div className="font-bold text-[#F4EFE6]">{formatScorePoints(currentRanking.pointsScore)}</div>
              </div>
            </div>
            <p className="mt-2 text-xs text-[#B6B0A4] leading-snug">
              {isTr
                ? isGoogleSignedIn
                  ? 'Puan harcadıkça mevcut puanın azalır ve liderlik sıralaman güncellenir; kalıcı gelişim puanın ise kalıcı olarak artar.'
                  : 'Liderlik tablosunda görünmek için Google hesabınla giriş yapmalısın. Puan harcamaların Google hesabınla eşitlenir.'
                : isGoogleSignedIn
                  ? 'Spending points lowers your live points score while permanently raising your development score on the leaderboard.'
                  : 'Sign in with Google to appear on the leaderboard. Level purchases stay synced with your Google profile.'}
            </p>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-4 sm:px-6 py-4 bg-[#20262D] border-t border-[#F4EFE6]/12 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#B6B0A4]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                {isTr ? 'Sonraki Seviye Bedeli:' : 'Next Level Cost:'}{' '}
                <strong data-testid="account-next-cost" className="font-mono-num text-[#FFC461]">
                  {formatScorePoints(nextCost)} P
                </strong>
              </span>
              <span className="text-xs font-mono-num text-[#B6B0A4]">
                (
                {progression.accountLevel <= 50
                  ? isTr
                    ? 'Her seviyede +%13 artar · Sınırsız'
                    : '+13% per level · Unlimited'
                  : isTr
                    ? 'Sınırsız seviye gelişimi'
                    : 'Unlimited level progression'}
                )
              </span>
            </div>
          </div>

          <HoldRepeatButton
            type="button"
            data-testid="buy-account-level-btn"
            disabled={!canAfford}
            onTrigger={handleBuy}
            className={`min-h-[46px] px-5 py-2 rounded-md font-display text-lg font-bold tracking-wider uppercase border inline-flex items-center gap-2 whitespace-nowrap transition-all ${
              canAfford
                ? 'bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.98] border-[#FFE0A3] text-[#15191E] cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.5)]'
                : 'bg-[#15191E] border-[#F4EFE6]/12 text-[#B6B0A4]/50 cursor-not-allowed'
            }`}
          >
            <ArrowUpCircle className="w-4 h-4 shrink-0" />
            <span>
              {isTr
                ? `Seviye ${progression.accountLevel + 1} Satın Al · ${formatScorePoints(nextCost)} P`
                : `Buy Level ${progression.accountLevel + 1} · ${formatScorePoints(nextCost)} P`}
            </span>
          </HoldRepeatButton>
        </div>
      </div>
    </div>
  );
}
