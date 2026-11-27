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
  MAX_ACCOUNT_LEVEL,
  computeAccountLevelBonus,
  computeLeaderboardRanking,
  formatScorePoints,
  getNextAccountLevelCost,
  type AccountProgressionState,
} from '../game/accountLevel';
import type { GameLanguage } from '../game/settings';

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

  const isMax = progression.accountLevel >= MAX_ACCOUNT_LEVEL;
  const nextCost = getNextAccountLevelCost(progression.accountLevel);
  const canAfford = !isMax && progression.scorePoints >= nextCost;

  const currentBonus = computeAccountLevelBonus(progression.accountLevel);
  const nextBonus = computeAccountLevelBonus(
    Math.min(MAX_ACCOUNT_LEVEL, progression.accountLevel + 1)
  );

  const currentRanking = computeLeaderboardRanking({
    scorePoints: progression.scorePoints,
    achievementsCount,
    accountLevel: progression.accountLevel,
    highestRound,
    unlockedMapsCount,
  });

  const projectedRanking = !isMax
    ? computeLeaderboardRanking({
        scorePoints: Math.max(0, progression.scorePoints - nextCost),
        achievementsCount,
        accountLevel: progression.accountLevel + 1,
        highestRound,
        unlockedMapsCount,
      })
    : currentRanking;

  const rankingDelta = projectedRanking.rankingScore - currentRanking.rankingScore;

  const handleBuy = () => {
    const res = onBuyLevel();
    if (res.ok) {
      const newLv = progression.accountLevel + 1;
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#090c0e]/92 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-level-title"
      data-testid="account-level-modal"
    >
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-[#14171a] border-2 border-[#7a5d32] rounded-lg shadow-[0_24px_64px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#101316] border-b border-[#332c22]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#ffd15c]">
              <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{isTr ? 'KALICI AVCI GELİŞİMİ' : 'PERMANENT HUNTER PROGRESSION'}</span>
            </div>
            <h2
              id="account-level-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f6eedb] leading-tight mt-0.5"
            >
              {isTr ? 'PUANLA SEVİYE SATIN AL' : 'BUY PERMANENT LEVELS'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9f9585]">
                {isTr ? 'Mevcut Puan' : 'Available Points'}
              </div>
              <div
                data-testid="account-score-points"
                className="font-mono-num text-xl sm:text-2xl font-bold text-[#ffd15c] leading-none"
              >
                {formatScorePoints(progression.scorePoints)} P
              </div>
            </div>

            <button
              type="button"
              data-testid="close-account-level-btn"
              onClick={onClose}
              aria-label={isTr ? 'Kapat' : 'Close'}
              className="w-10 h-10 rounded-md bg-[#1e2328] hover:bg-[#2a3138] border border-[#4a4236] text-[#e5dccb] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
          {/* Level Overview + Separate Advantage Explanation */}
          <div className="rounded-lg bg-[#191d21] border border-[#4d4232] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-2.5">
                <span
                  data-testid="account-level-value"
                  className="font-display text-3xl font-bold text-[#ffd15c] leading-none"
                >
                  Lv.{progression.accountLevel}
                </span>
                <span className="font-mono-num text-xs text-[#a89e8c]">
                  / {MAX_ACCOUNT_LEVEL}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#cfc6b6] leading-relaxed max-w-md">
                {isTr
                  ? 'Satın aldığın kalıcı leveller, her yeni oyuna sıfırdan başlarken oyun içi geliştirmelerden (W·H·S·A) ayrı olarak ekstra başlangıç avantajı sağlar.'
                  : 'Purchased permanent levels grant an extra starting advantage on every fresh run, completely separate from in-game W·H·S·A upgrades.'}
              </p>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <div className="text-[10px] uppercase tracking-wider text-[#9c9282]">
                {isTr ? 'Harcanan Toplam Puan' : 'Total Points Spent'}
              </div>
              <div className="font-mono-num text-sm font-bold text-[#d9ccb6]">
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
                  ? 'bg-[#112920] border-[#42c994] text-[#c7ffe8]'
                  : 'bg-[#2c1515] border-[#c44d43] text-[#ffd4ce]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Separate Starting Bonus Grid */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#b5aa98] mb-2">
              <span>{isTr ? 'Oyun İçi Geliştirmelerden Ayrı Başlangıç Avantajları' : 'Separate Starting Advantages'}</span>
              {!isMax && (
                <span className="font-mono-num text-[#ffd15c]">
                  Lv.{progression.accountLevel} → Lv.{progression.accountLevel + 1}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {statRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.label}
                    className="rounded-md bg-[#161a1d] border border-[#2f2c26] px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${row.color}`} />
                      <span className="text-xs text-[#d6cbb8] truncate">{row.label}</span>
                    </div>
                    <div className="font-mono-num text-xs font-bold shrink-0">
                      <span className="text-[#f5edd8]">{row.cur}</span>
                      {!isMax && (
                        <>
                          <span className="text-[#787065] mx-1">→</span>
                          <span className="text-[#6bf2c8]">{row.next}</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Leaderboard Impact Breakdown */}
          <div
            data-testid="account-level-leaderboard-impact"
            className="rounded-lg bg-[#15181c] border border-[#363d45] p-3.5"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#e8b454]">
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>{isTr ? 'Liderlik Tablosu Etkisi' : 'Leaderboard Ranking Impact'}</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#f7cf6a]">
                {formatScorePoints(currentRanking.rankingScore)}
                {!isMax && (
                  <span className={rankingDelta < 0 ? 'text-[#ff8d7a] ml-1.5' : 'text-[#6bf2c8] ml-1.5'}>
                    ({rankingDelta >= 0 ? `+${rankingDelta}` : rankingDelta})
                  </span>
                )}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono-num">
              <div className="rounded bg-[#1b1f24] border border-[#2c3138] py-1.5 px-2">
                <div className="text-[#9e9585] text-[10px] uppercase">{isTr ? 'Başarım' : 'Medals'}</div>
                <div className="font-bold text-[#ffd15c]">{formatScorePoints(currentRanking.achievementScore)}</div>
              </div>
              <div className="rounded bg-[#1b1f24] border border-[#2c3138] py-1.5 px-2">
                <div className="text-[#9e9585] text-[10px] uppercase">{isTr ? 'Gelişim' : 'Progress'}</div>
                <div className="font-bold text-[#6bf2c8]">{formatScorePoints(currentRanking.developmentScore)}</div>
              </div>
              <div className="rounded bg-[#1b1f24] border border-[#2c3138] py-1.5 px-2">
                <div className="text-[#9e9585] text-[10px] uppercase">{isTr ? 'Mevcut Puan' : 'Points'}</div>
                <div className="font-bold text-[#f5edd8]">{formatScorePoints(currentRanking.pointsScore)}</div>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-[#9c9282] leading-snug">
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
        <div className="px-4 sm:px-6 py-4 bg-[#101316] border-t border-[#2e2a23] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#b5aa98]">
            {isMax ? (
              <span className="text-[#ffd15c] font-bold">
                {isTr ? 'En yüksek kalıcı seviyedesin!' : 'Maximum permanent level reached!'}
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  {isTr ? 'Sonraki Seviye Bedeli:' : 'Next Level Cost:'}{' '}
                  <strong data-testid="account-next-cost" className="font-mono-num text-[#ffd15c]">
                    {formatScorePoints(nextCost)} P
                  </strong>
                </span>
                <span className="text-[11px] font-mono-num text-[#9f9585]">
                  ({isTr ? 'Her seviyede +%13 artar' : '+13% per level'})
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="buy-account-level-btn"
            disabled={!canAfford}
            onClick={handleBuy}
            className={`min-h-[46px] px-5 py-2 rounded-md font-display text-lg font-bold tracking-wider uppercase border inline-flex items-center gap-2 whitespace-nowrap transition-all ${
              canAfford
                ? 'bg-[#c95628] hover:bg-[#db6432] active:scale-[0.98] border-[#f09e54] text-[#fff6ea] cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.6)]'
                : 'bg-[#202428] border-[#36332d] text-[#7f786d] cursor-not-allowed'
            }`}
          >
            <ArrowUpCircle className="w-4 h-4 shrink-0" />
            <span>
              {isMax
                ? isTr
                  ? 'Maksimum Seviye'
                  : 'Max Level'
                : isTr
                  ? `Seviye ${progression.accountLevel + 1} Satın Al · ${formatScorePoints(nextCost)} P`
                  : `Buy Level ${progression.accountLevel + 1} · ${formatScorePoints(nextCost)} P`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
