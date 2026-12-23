import React, { useRef } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  Award,
  BookmarkCheck,
  Crown,
  Download,
  Film,
  LogOut,
  Play,
  RotateCcw,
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
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0D1014]/84 backdrop-blur-sm pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
      data-testid="pause-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md panel-3d-modal rounded-xl p-5 sm:p-6 outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#B6B0A4] truncate">
              {t.roundLabel} {hud.round} · {arenaName}
            </div>
            <h2
              id="pause-heading"
              className="font-display text-3xl font-bold tracking-wide text-[#F4EFE6] mt-0.5 leading-none"
            >
              {t.pausedTitle}
            </h2>
          </div>
          {equippedTitle && (
            <div
              data-testid="pause-equipped-title"
              className="shrink-0 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFC461] pt-1"
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span>{equippedTitle.label}</span>
            </div>
          )}
        </div>

        {/* Recessed 3-Stat Telemetry Bar */}
        <div className="mt-4 panel-3d-recessed rounded-lg grid grid-cols-3 divide-x divide-[#F4EFE6]/10 py-2.5 text-center">
          <div className="px-2">
            <div className="text-[11px] text-[#B6B0A4] uppercase tracking-wider">{t.scoreLabel}</div>
            <div className="font-mono-num text-lg font-bold text-[#F4EFE6]">{hud.score}</div>
          </div>
          <div className="px-2">
            <div className="text-[11px] text-[#B6B0A4] uppercase tracking-wider">{t.goldLabel}</div>
            <div className="font-mono-num text-lg font-bold text-[#FFC461]">{hud.coins}</div>
          </div>
          <div className="px-2">
            <div className="text-[11px] text-[#B6B0A4] uppercase tracking-wider">{t.zombiesKilled}</div>
            <div className="font-mono-num text-lg font-bold text-[#FF7465]">{hud.kills}</div>
          </div>
        </div>

        {/* Dominant Primary Resume CTA */}
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            data-testid="pause-resume-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onResume();
            }}
            className="btn-3d-primary min-h-[52px] w-full px-5 py-2.5 rounded-lg font-display text-xl font-extrabold tracking-wider uppercase cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>{t.resumeBtn}</span>
          </button>

          {saveStatus === 'saved' && (
            <div
              role="status"
              data-testid="pause-save-feedback"
              className="text-xs font-medium text-[#66D9C3] bg-[#182624] border border-[#66D9C3]/45 rounded-md px-3 py-1.5 text-center"
            >
              {t.saveRunSuccess}
            </div>
          )}

          {saveStatus === 'error' && (
            <div
              role="alert"
              data-testid="pause-save-error"
              className="text-xs font-medium text-[#FF7465] bg-[#2D1919] border border-[#FF7465]/50 rounded-md px-3 py-1.5 text-center"
            >
              {t.saveRunError}
            </div>
          )}

          {/* Clean 2-Column Tactile 3D Utility Grid */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="pause-save-run-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onSaveRun();
              }}
              className="tile-3d min-h-[46px] px-3 py-2 rounded-lg text-[#F4EFE6] font-semibold text-xs sm:text-sm border-[#66D9C3]/35 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {saveStatus === 'saved' ? (
                <BookmarkCheck className="w-4 h-4 text-[#66D9C3] shrink-0" />
              ) : saveStatus === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-[#FF7465] shrink-0" />
              ) : (
                <Save className="w-4 h-4 text-[#66D9C3] shrink-0" />
              )}
              <span className="truncate">{t.saveRunBtn}</span>
            </button>

            {onOpenBountyBoard && (
              <button
                type="button"
                data-testid="pause-bounty-board-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenBountyBoard();
                }}
                className="tile-3d min-h-[46px] px-3 py-2 rounded-lg text-[#F4EFE6] font-semibold text-xs sm:text-sm border-[#FFC461]/35 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ScrollText className="w-4 h-4 text-[#FFC461] shrink-0" />
                <span className="truncate">{isTr ? 'Ödül Panosu' : 'Bounties'}</span>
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
              className="tile-3d min-h-[46px] px-3 py-2 rounded-lg text-[#F4EFE6] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#66D9C3] shrink-0" />
              <span className="truncate">{isTr ? 'Market · TL' : 'Market · TL'}</span>
            </button>

            <button
              type="button"
              data-testid="pause-achievements-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenAchievements();
              }}
              className="tile-3d min-h-[46px] px-3 py-2 rounded-lg text-[#F4EFE6] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Award className="w-4 h-4 text-[#FFC461] shrink-0" />
              <span className="truncate">
                {isTr ? 'Başarım' : 'Awards'} ({unlockedAchievementsCount}/{ACHIEVEMENTS_CATALOG.length})
              </span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className="tile-3d min-h-[46px] px-3 py-2 rounded-lg text-[#F4EFE6] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#B6B0A4] shrink-0" />
              <span className="truncate">{t.settings}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="tile-3d min-h-[46px] px-3 py-2 rounded-lg text-[#F4EFE6] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#FF7465] shrink-0" />
              <span className="truncate">{t.restartBtn}</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="pause-main-menu-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onSuspendToTitle();
            }}
            className="min-h-[42px] w-full px-5 py-2 rounded-lg bg-transparent hover:bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6] font-semibold text-sm border border-[#F4EFE6]/12 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors mt-0.5"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t.mainMenuBtn}</span>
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

  const isVictory = Boolean(
    summary.extractedVictory ||
      summary.bossRushVictory ||
      summary.baseDefenseVictory ||
      summary.gameMode === 'tournament'
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0D1014]/86 backdrop-blur-sm pointer-events-auto overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-heading"
      data-testid="gameover-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`w-full max-w-lg panel-3d-modal rounded-xl p-5 sm:p-6 outline-none my-auto ${
          isVictory ? 'border-[#66D9C3]/60' : 'border-[#FF7465]/45'
        }`}
      >
        <div
          className={`text-xs font-semibold uppercase tracking-widest ${
            isVictory ? 'text-[#66D9C3]' : 'text-[#FF7465]'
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
          className="font-display text-4xl font-bold tracking-wide text-[#F4EFE6] mt-1 leading-none"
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
        <p className="mt-1.5 text-xs text-[#B6B0A4] leading-snug">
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
            {isTr
              ? `Aktif Lanet Skor Çarpanı: ${summary.curseScoreMult.toFixed(2)}×`
              : `Active Curse Multiplier: ${summary.curseScoreMult.toFixed(2)}×`}
          </p>
        )}
        {summary.isNewBest && (
          <p className="mt-1 text-sm font-semibold text-[#FFC461]">{t.newRecord}</p>
        )}

        {/* 4-Cell Recessed Telemetry Grid */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="panel-3d-recessed rounded-lg p-2.5">
            <div className="text-[11px] uppercase tracking-wider text-[#B6B0A4]">{t.finalScore}</div>
            <div className="font-mono-num text-xl font-bold text-[#F4EFE6] mt-0.5">
              {summary.score}
            </div>
          </div>
          <div className="panel-3d-recessed rounded-lg p-2.5">
            <div className="text-[11px] uppercase tracking-wider text-[#B6B0A4]">
              {isTr ? 'Puan Banka' : 'Points'}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#FFC461] mt-0.5">
              {formatScorePoints(accountProgression.scorePoints)}
            </div>
          </div>
          <div className="panel-3d-recessed rounded-lg p-2.5">
            <div className="text-[11px] uppercase tracking-wider text-[#B6B0A4]">
              {t.zombiesKilled}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#FF7465] mt-0.5">
              {summary.kills}
            </div>
          </div>
          <div className="panel-3d-recessed rounded-lg p-2.5">
            <div className="text-[11px] uppercase tracking-wider text-[#B6B0A4]">
              {t.zonesExplored}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#66D9C3] mt-0.5">
              {summary.chunksDiscovered}
            </div>
          </div>
        </div>

        {/* Clean 2-Column Post-Run Utility Grid */}
        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="gameover-account-level-btn"
            onClick={onOpenAccountLevel}
            className={`tile-3d min-h-[46px] px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
              canBuyLevel ? 'border-[#FFC461]/65 text-[#F4EFE6]' : 'text-[#B6B0A4]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <ArrowUpCircle className="w-4 h-4 text-[#FFC461] shrink-0" />
              <span className="truncate">
                {isTr
                  ? `Seviye (Lv.${accountProgression.accountLevel})`
                  : `Level (Lv.${accountProgression.accountLevel})`}
              </span>
            </span>
            <span className="font-mono-num text-xs text-[#FFC461] shrink-0">
              {canBuyLevel
                ? isTr
                  ? 'Yükselt!'
                  : 'Upgrade!'
                : nextCost > 0
                  ? `${formatScorePoints(nextCost)} P`
                  : 'MAX'}
            </span>
          </button>

          <button
            type="button"
            data-testid="gameover-market-btn"
            onClick={onOpenMarket}
            className="tile-3d min-h-[46px] px-3 py-2 rounded-lg border-[#66D9C3]/40 text-[#F4EFE6] text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <ShoppingBag className="w-4 h-4 text-[#66D9C3] shrink-0" />
              <span className="truncate">{isTr ? 'Market · TL Al' : 'Market · Buy TL'}</span>
            </span>
            {summary.coins > 0 && (
              <span className="font-mono-num text-xs text-[#FFC461] shrink-0">
                +{summary.coins} C
              </span>
            )}
          </button>

          {onDownloadSummaryCard && (
            <button
              type="button"
              data-testid="gameover-download-card-btn"
              onClick={onDownloadSummaryCard}
              className="tile-3d min-h-[46px] px-3 py-2 rounded-lg border-[#FFC461]/40 text-[#FFC461] text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Download className="w-4 h-4 shrink-0" />
                <span className="truncate">{isTr ? 'Özet Kartı (PNG)' : 'Summary Card (PNG)'}</span>
              </span>
              <span className="font-mono-num text-xs text-[#66D9C3] shrink-0">
                +{summary.seasonXpEarned ?? 0} XP
              </span>
            </button>
          )}

          {onOpenPhotoReplay && (
            <button
              type="button"
              data-testid="gameover-watch-replay-btn"
              onClick={onOpenPhotoReplay}
              className="tile-3d min-h-[46px] px-3 py-2 rounded-lg border-[#66D9C3]/45 text-[#66D9C3] text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Film className="w-4 h-4 shrink-0" />
                <span className="truncate">{isTr ? '15sn Tekrar & Foto' : '15s Replay & Photo'}</span>
              </span>
              <span className="font-mono-num text-xs text-[#FFC461] shrink-0">0.25×</span>
            </button>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="mt-4 pt-3 border-t border-[#F4EFE6]/10 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="btn-3d-primary flex-1 min-h-[50px] px-5 py-2.5 rounded-lg font-display text-xl font-extrabold tracking-wider uppercase cursor-pointer whitespace-nowrap"
          >
            {t.playAgainBtn}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTitle();
            }}
            className="btn-3d-secondary min-h-[50px] px-5 py-2.5 rounded-lg font-semibold text-sm cursor-pointer whitespace-nowrap"
          >
            {t.mainMenuBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
