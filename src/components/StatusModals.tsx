import React, { useRef } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  Award,
  BookmarkCheck,
  Crown,
  Save,
  ScrollText,
  Settings,
  ShoppingBag,
} from 'lucide-react';
import {
  formatScorePoints,
  getNextAccountLevelCost,
  type AccountProgressionState,
} from '../game/accountLevel';
import { ACHIEVEMENTS_CATALOG, getEquippedTitleLabel } from '../game/achievements';
import type { Translations } from '../game/i18n';
import type { GameLanguage } from '../game/settings';
import type { HudSnapshot, RunSummary } from '../game/types';
import { useModalFocusTrap } from './useModalFocusTrap';

export type SaveRunStatus = 'idle' | 'saved' | 'error';

interface PauseModalProps {
  hud: HudSnapshot;
  t: Translations;
  language: GameLanguage;
  saveStatus: SaveRunStatus;
  unlockedAchievementsCount: number;
  bountyClaimableCount?: number;
  onResume: () => void;
  onSaveRun: () => void;
  onOpenBountyBoard?: () => void;
  onOpenMarket: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onSuspendToTitle: () => void;
}

export function PauseModal({
  hud,
  t,
  language,
  saveStatus,
  unlockedAchievementsCount,
  bountyClaimableCount = 0,
  onResume,
  onSaveRun,
  onOpenBountyBoard,
  onOpenMarket,
  onOpenAchievements,
  onOpenSettings,
  onRestart,
  onSuspendToTitle,
}: PauseModalProps) {
  const isTr = language === 'tr';
  const arenaName = isTr ? hud.mapName : hud.mapNameEn;
  const equippedTitle = getEquippedTitleLabel(hud.equippedTitleId, language);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalFocusTrap(dialogRef, true, onResume);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#15191E]/86 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
      data-testid="pause-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-sm bg-[#15191E] border border-[#F4EFE6]/16 rounded-lg p-6 shadow-[0_24px_56px_rgba(0,0,0,0.88)] outline-none"
      >
        <div className="text-xs font-semibold uppercase tracking-widest text-[#B6B0A4] truncate">
          {t.roundLabel} {hud.round} · {arenaName}
        </div>
        <h2
          id="pause-heading"
          className="font-display text-3xl font-bold tracking-wide text-[#F4EFE6] mt-0.5"
        >
          {t.pausedTitle}
        </h2>
        {equippedTitle && (
          <div
            data-testid="pause-equipped-title"
            className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFC461]"
          >
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>{equippedTitle.label}</span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#F4EFE6]/12 py-3 text-center">
          <div>
            <div className="text-xs text-[#B6B0A4] uppercase">{t.scoreLabel}</div>
            <div className="font-mono-num text-lg font-bold text-[#F4EFE6]">{hud.score}</div>
          </div>
          <div>
            <div className="text-xs text-[#B6B0A4] uppercase">{t.goldLabel}</div>
            <div className="font-mono-num text-lg font-bold text-[#FFC461]">{hud.coins}</div>
          </div>
          <div>
            <div className="text-xs text-[#B6B0A4] uppercase">{t.zombiesKilled}</div>
            <div className="font-mono-num text-lg font-bold text-[#FF7465]">{hud.kills}</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            data-testid="pause-resume-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onResume();
            }}
            className="min-h-[48px] w-full px-5 py-2.5 rounded-md bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.99] text-[#15191E] font-display text-xl font-bold tracking-wider uppercase border border-[#FFE0A3] cursor-pointer whitespace-nowrap transition-colors"
          >
            {t.resumeBtn}
          </button>

          <button
            type="button"
            data-testid="pause-save-run-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onSaveRun();
            }}
            className="min-h-[44px] w-full px-4 py-2 rounded-md bg-[#20262D] hover:bg-[#2A323B] text-[#F4EFE6] font-semibold text-sm border border-[#66D9C3]/40 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            {saveStatus === 'saved' ? (
              <BookmarkCheck className="w-4 h-4 text-[#66D9C3] shrink-0" />
            ) : saveStatus === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-[#FF7465] shrink-0" />
            ) : (
              <Save className="w-4 h-4 text-[#66D9C3] shrink-0" />
            )}
            <span>{t.saveRunBtn}</span>
          </button>

          {saveStatus === 'saved' && (
            <div
              role="status"
              data-testid="pause-save-feedback"
              className="text-xs font-medium text-[#66D9C3] bg-[#20262D] border border-[#66D9C3]/45 rounded px-3 py-1.5 text-center"
            >
              {t.saveRunSuccess}
            </div>
          )}

          {saveStatus === 'error' && (
            <div
              role="alert"
              data-testid="pause-save-error"
              className="text-xs font-medium text-[#FF7465] bg-[#20262D] border border-[#FF7465]/50 rounded px-3 py-1.5 text-center"
            >
              {t.saveRunError}
            </div>
          )}

          {onOpenBountyBoard && (
            <button
              type="button"
              data-testid="pause-bounty-board-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenBountyBoard();
              }}
              className="min-h-[44px] w-full px-5 py-2 rounded-md bg-[#20262D] hover:bg-[#2A323B] text-[#F4EFE6] font-semibold text-sm border border-[#FFC461]/40 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
            >
              <ScrollText className="w-4 h-4 text-[#FFC461]" />
              <span>{isTr ? 'Ödül Panosu · Görevler' : 'Bounty Board · Missions'}</span>
              {bountyClaimableCount > 0 && (
                <span className="font-mono-num text-xs font-bold text-[#66D9C3]">
                  ({bountyClaimableCount})
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            data-testid="pause-market-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMarket();
            }}
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-[#20262D] hover:bg-[#2A323B] text-[#F4EFE6] font-semibold text-sm border border-[#F4EFE6]/14 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-[#66D9C3]" />
            <span>{isTr ? 'Market · Coin → TL Al' : 'Market · Buy TL (Coins)'}</span>
          </button>

          <button
            type="button"
            data-testid="pause-achievements-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAchievements();
            }}
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-[#20262D] hover:bg-[#2A323B] text-[#F4EFE6] font-semibold text-sm border border-[#F4EFE6]/14 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Award className="w-4 h-4 text-[#FFC461]" />
            <span>
              {isTr ? 'Başarımlar' : 'Achievements'} ({unlockedAchievementsCount}/
              {ACHIEVEMENTS_CATALOG.length})
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-[#20262D] hover:bg-[#2A323B] text-[#F4EFE6] font-semibold text-sm border border-[#F4EFE6]/14 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Settings className="w-4 h-4 text-[#B6B0A4]" />
            <span>{t.settings}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-[#20262D] hover:bg-[#2A323B] text-[#F4EFE6] font-semibold text-sm border border-[#F4EFE6]/12 cursor-pointer whitespace-nowrap transition-colors"
          >
            {t.restartBtn}
          </button>

          <button
            type="button"
            data-testid="pause-main-menu-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onSuspendToTitle();
            }}
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-transparent hover:bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6] font-semibold text-sm border border-[#F4EFE6]/12 cursor-pointer whitespace-nowrap transition-colors"
          >
            {t.mainMenuBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  summary: RunSummary;
  accountProgression: AccountProgressionState;
  language: GameLanguage;
  t: Translations;
  onOpenAccountLevel: () => void;
  onOpenMarket: () => void;
  onDownloadSummaryCard?: () => void;
  onOpenPhotoReplay?: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function GameOverModal({
  summary,
  accountProgression,
  language,
  t,
  onOpenAccountLevel,
  onOpenMarket,
  onDownloadSummaryCard,
  onOpenPhotoReplay,
  onRestart,
  onTitle,
}: GameOverModalProps) {
  const isTr = language === 'tr';
  const nextCost = getNextAccountLevelCost(accountProgression.accountLevel);
  const canBuyLevel = nextCost > 0 && accountProgression.scorePoints >= nextCost;
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalFocusTrap(dialogRef, true);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#15191E]/88 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-heading"
      data-testid="gameover-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`w-full max-w-md bg-[#15191E] border rounded-lg p-6 shadow-[0_24px_56px_rgba(0,0,0,0.9)] outline-none ${
          summary.extractedVictory || summary.bossRushVictory || summary.baseDefenseVictory || summary.gameMode === 'tournament'
            ? 'border-[#66D9C3]/65'
            : 'border-[#FF7465]/45'
        }`}
      >
        <div
          className={`text-xs font-semibold uppercase tracking-widest ${
            summary.extractedVictory || summary.bossRushVictory || summary.baseDefenseVictory || summary.gameMode === 'tournament'
              ? 'text-[#66D9C3]'
              : 'text-[#FF7465]'
          }`}
        >
          {summary.baseDefenseVictory
            ? isTr
              ? 'ÜS SAVUNMA 10/10 ZAFERİ · +50 TL · +3 ÇEKİRDEK'
              : 'BASE DEFENSE 10/10 VICTORY · +50 TL · +3 CORES'
            : summary.gameMode === 'tournament'
              ? isTr
                ? `HAFTA SONU KUPASI (${summary.tournamentCupId ?? ''}) · LİG: ${(summary.tournamentLeague ?? 'bronze').toUpperCase()}`
                : `WEEKEND CUP (${summary.tournamentCupId ?? ''}) · LEAGUE: ${(summary.tournamentLeague ?? 'bronze').toUpperCase()}`
              : summary.bossRushVictory
                ? isTr
                  ? `BOSS RUSH 11/11 TAMAMLANDI · +40 TL · +3 ÇEKİRDEK`
                  : `BOSS RUSH 11/11 CLEARED · +40 TL · +3 CORES`
                : summary.extractedVictory
                  ? isTr
                    ? `TAHLİYE BAŞARILI · +25 TL · ${t.roundLabel} ${summary.round}`
                    : `EXTRACTION COMPLETE · +25 TL · ${t.roundLabel} ${summary.round}`
                  : `${t.allLivesLost} · ${t.roundLabel} ${summary.round}`}
        </div>
        <h2
          id="gameover-heading"
          className="font-display text-4xl font-bold tracking-wide text-[#F4EFE6] mt-1"
        >
          {summary.baseDefenseVictory
            ? isTr
              ? 'KALE KURTARILDI!'
              : 'FORTRESS SAVED!'
            : summary.gameMode === 'tournament'
              ? isTr
                ? 'TURNUVA TAMAMLANDI!'
                : 'TOURNAMENT COMPLETE!'
              : summary.bossRushVictory
                ? isTr
                  ? 'BOSS RUSH ŞAMPİYONU!'
                  : 'BOSS RUSH CHAMPION!'
                : summary.extractedVictory
                  ? isTr
                    ? 'HELİKOPTER TAHLİYESİ!'
                    : 'EXTRACTION VICTORY!'
                  : t.gameOverTitle}
        </h2>
        <p className="mt-1 text-xs text-[#B6B0A4]">
          {summary.baseDefenseVictory
            ? isTr
              ? 'Ana Jeneratör 10 kuşatma dalgasına dayandı! +50 TL, +3 Patron Çekirdeği ve +4500 Skor eklendi.'
              : 'Core Generator survived all 10 siege waves! +50 TL, +3 Boss Cores, and +4500 Score credited.'
            : summary.gameMode === 'tournament'
              ? isTr
                ? '5 dakikalık sabit-seed kupa skorun Hafta Sonu Ligine kaydedildi!'
                : 'Your 5-minute fixed-seed cup run has been submitted to the Weekend League!'
              : summary.bossRushVictory
                ? isTr
                  ? `11 biyom patronunun tamamı ${summary.bossRushElapsedSec ?? 0} sn içinde devrildi!`
                  : `All 11 biome bosses defeated in ${summary.bossRushElapsedSec ?? 0}s!`
                : summary.extractedVictory
                  ? isTr
                    ? 'Tüm jeneratörler çalıştırıldı ve heliped savunuldu. Ekstra Coin, Puan ve +25 TL hesabına eklendi!'
                    : 'All generators powered and helipad defended. Bonus Coins, Score, and +25 TL credited!'
                  : t.gameOverDesc}
        </p>
        {summary.curseScoreMult && summary.curseScoreMult > 1 && (
          <p className="mt-1 text-xs font-bold text-[#FF7465]">
            {isTr ? `Aktif Lanet Skor Çarpanı: ${summary.curseScoreMult.toFixed(2)}×` : `Active Curse Multiplier: ${summary.curseScoreMult.toFixed(2)}×`}
          </p>
        )}
        {summary.isNewBest && (
          <p className="mt-1 text-sm font-semibold text-[#FFC461]">{t.newRecord}</p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#F4EFE6]/12 py-4">
          <div className="bg-[#20262D] border border-[#F4EFE6]/10 rounded p-3">
            <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">{t.finalScore}</div>
            <div className="font-mono-num text-2xl font-bold text-[#F4EFE6] mt-0.5">
              {summary.score}
            </div>
          </div>
          <div className="bg-[#20262D] border border-[#F4EFE6]/10 rounded p-3">
            <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">
              {isTr ? 'Puan Bakiyesi' : 'Point Bank'}
            </div>
            <div className="font-mono-num text-2xl font-bold text-[#FFC461] mt-0.5">
              {formatScorePoints(accountProgression.scorePoints)} P
            </div>
          </div>
          <div className="bg-[#20262D] border border-[#F4EFE6]/10 rounded p-3">
            <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">{t.zombiesKilled}</div>
            <div className="font-mono-num text-xl font-bold text-[#FF7465] mt-0.5">
              {summary.kills}
            </div>
          </div>
          <div className="bg-[#20262D] border border-[#F4EFE6]/10 rounded p-3">
            <div className="text-xs uppercase tracking-wider text-[#B6B0A4]">
              {t.zonesExplored}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#66D9C3] mt-0.5">
              {summary.chunksDiscovered}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="gameover-account-level-btn"
          onClick={onOpenAccountLevel}
          className={`mt-3 w-full min-h-[44px] px-4 py-2 rounded-md border text-xs sm:text-sm font-bold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors ${
            canBuyLevel
              ? 'bg-[#20262D] hover:bg-[#2A323B] border-[#FFC461]/60 text-[#F4EFE6]'
              : 'bg-[#20262D] hover:bg-[#2A323B] border-[#F4EFE6]/14 text-[#B6B0A4]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <ArrowUpCircle className="w-4 h-4 text-[#FFC461] shrink-0" />
            <span>
              {isTr
                ? `Avcı Seviyesi (Lv.${accountProgression.accountLevel})`
                : `Hunter Level (Lv.${accountProgression.accountLevel})`}
            </span>
          </span>
          <span className="font-mono-num text-xs text-[#FFC461]">
            {canBuyLevel
              ? isTr
                ? `Seviye Al! (${formatScorePoints(nextCost)} P)`
                : `Upgrade! (${formatScorePoints(nextCost)} P)`
              : nextCost > 0
                ? `${formatScorePoints(nextCost)} P`
                : 'MAX'}
          </span>
        </button>

        <button
          type="button"
          data-testid="gameover-market-btn"
          onClick={onOpenMarket}
          className="mt-2.5 w-full min-h-[44px] px-4 py-2 rounded-md border bg-[#20262D] hover:bg-[#2A323B] border-[#66D9C3]/40 text-[#F4EFE6] text-xs sm:text-sm font-bold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors"
        >
          <span className="inline-flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-[#66D9C3] shrink-0" />
            <span>{isTr ? 'Market · Coin ile TL Al' : 'Market · Buy TL with Coins'}</span>
          </span>
          {summary.coins > 0 && (
            <span className="font-mono-num text-xs text-[#FFC461]">
              +{summary.coins} Coin
            </span>
          )}
        </button>

        {onDownloadSummaryCard && (
          <button
            type="button"
            data-testid="gameover-download-card-btn"
            onClick={onDownloadSummaryCard}
            className="mt-2.5 w-full min-h-[44px] px-4 py-2 rounded-md border bg-[#20262D] hover:bg-[#2A323B] border-[#FFC461]/45 text-[#FFC461] text-xs sm:text-sm font-bold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <span>{isTr ? 'Tur Özet Kartını İndir (PNG)' : 'Download Run Summary Card (PNG)'}</span>
            <span className="font-mono-num text-xs text-[#66D9C3]">
              +{summary.seasonXpEarned ?? 0} XP
            </span>
          </button>
        )}

        {onOpenPhotoReplay && (
          <button
            type="button"
            data-testid="gameover-watch-replay-btn"
            onClick={onOpenPhotoReplay}
            className="mt-2.5 w-full min-h-[44px] px-4 py-2 rounded-md border bg-[#20262D] hover:bg-[#2A323B] border-[#66D9C3]/55 text-[#66D9C3] text-xs sm:text-sm font-bold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <span>{isTr ? 'Son 15sn Ağır Çekim Tekrarı İzle & Fotoğraf Çek' : 'Watch Last 15s Slow-Mo Replay & Photo Mode'}</span>
            <span className="font-mono-num text-xs text-[#FFC461]">0.25×</span>
          </button>
        )}

        <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="flex-1 min-h-[48px] px-5 py-2.5 rounded-md bg-[#FFC461] hover:bg-[#FFD07A] active:scale-[0.99] text-[#15191E] font-display text-xl font-bold tracking-wider uppercase border border-[#FFE0A3] cursor-pointer whitespace-nowrap transition-colors"
          >
            {t.playAgainBtn}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTitle();
            }}
            className="min-h-[48px] px-5 py-2.5 rounded-md bg-[#20262D] hover:bg-[#2A323B] text-[#F4EFE6] font-semibold text-sm border border-[#F4EFE6]/14 cursor-pointer whitespace-nowrap transition-colors"
          >
            {t.mainMenuBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
