import React, { useRef } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  Award,
  BookmarkCheck,
  Crown,
  Save,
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
  onResume: () => void;
  onSaveRun: () => void;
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
  onResume,
  onSaveRun,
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
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0d0f]/82 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
      data-testid="pause-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-sm bg-[#171a1c] border-2 border-[#4d4437] rounded-lg p-6 shadow-[0_18px_42px_rgba(0,0,0,0.85)] outline-none"
      >
        <div className="text-xs font-semibold uppercase tracking-widest text-[#b5aa98] truncate">
          {t.roundLabel} {hud.round} · {arenaName}
        </div>
        <h2
          id="pause-heading"
          className="font-display text-3xl font-bold tracking-wide text-[#f5edd8] mt-0.5"
        >
          {t.pausedTitle}
        </h2>
        {equippedTitle && (
          <div
            data-testid="pause-equipped-title"
            className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#ffd966]"
          >
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>{equippedTitle.label}</span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#2c2a26] py-3 text-center">
          <div>
            <div className="text-[11px] text-[#9c9282] uppercase">{t.scoreLabel}</div>
            <div className="font-mono-num text-lg font-bold text-[#f5edd8]">{hud.score}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#9c9282] uppercase">{t.goldLabel}</div>
            <div className="font-mono-num text-lg font-bold text-[#f5c851]">{hud.coins}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#9c9282] uppercase">{t.zombiesKilled}</div>
            <div className="font-mono-num text-lg font-bold text-[#e87f35]">{hud.kills}</div>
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
            className="min-h-[48px] w-full px-5 py-2.5 rounded-md bg-[#c95628] hover:bg-[#db6432] text-[#fff6ea] font-display text-xl font-bold tracking-wider uppercase border border-[#f09e54] cursor-pointer whitespace-nowrap"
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
            className="min-h-[44px] w-full px-4 py-2 rounded-md bg-[#162d26] hover:bg-[#1e3d33] text-[#d5ffef] font-semibold text-sm border border-[#45b88f] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
          >
            {saveStatus === 'saved' ? (
              <BookmarkCheck className="w-4 h-4 text-[#62f0b8] shrink-0" />
            ) : saveStatus === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-[#ff8585] shrink-0" />
            ) : (
              <Save className="w-4 h-4 text-[#62f0b8] shrink-0" />
            )}
            <span>{t.saveRunBtn}</span>
          </button>

          {saveStatus === 'saved' && (
            <div
              role="status"
              data-testid="pause-save-feedback"
              className="text-xs font-medium text-[#70f2bc] bg-[#10241d] border border-[#328564] rounded px-3 py-1.5 text-center"
            >
              {t.saveRunSuccess}
            </div>
          )}

          {saveStatus === 'error' && (
            <div
              role="alert"
              data-testid="pause-save-error"
              className="text-xs font-medium text-[#ffd0d0] bg-[#2a1214] border border-[#a83e46] rounded px-3 py-1.5 text-center"
            >
              {t.saveRunError}
            </div>
          )}

          <button
            type="button"
            data-testid="pause-market-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMarket();
            }}
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-[#182c24] hover:bg-[#203c31] text-[#dcfff1] font-semibold text-sm border border-[#45b88f] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 text-[#62f0b8]" />
            <span>{isTr ? 'Market · Coin → TL Al' : 'Market · Buy TL (Coins)'}</span>
          </button>

          <button
            type="button"
            data-testid="pause-achievements-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAchievements();
            }}
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-[#211c14] hover:bg-[#2e261a] text-[#f7ebd2] font-semibold text-sm border border-[#8a6c34] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Award className="w-4 h-4 text-[#ffd15c]" />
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
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-[#1f252b] hover:bg-[#2a3138] text-[#f2e8d8] font-semibold text-sm border border-[#4a4236] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-[#f2b35e]" />
            <span>{t.settings}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-[#23272a] hover:bg-[#2d3236] text-[#e5dccb] font-semibold text-sm border border-[#423d35] cursor-pointer whitespace-nowrap"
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
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-transparent hover:bg-[#23272a] text-[#d6cbb8] font-semibold text-sm border border-[#423d35] cursor-pointer whitespace-nowrap"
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
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0d0f]/86 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-heading"
      data-testid="gameover-modal"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md bg-[#171a1c] border-2 border-[#6e3229] rounded-lg p-6 shadow-[0_18px_48px_rgba(0,0,0,0.88)] outline-none"
      >
        <div className="text-xs font-semibold uppercase tracking-widest text-[#e06353]">
          {t.allLivesLost} · {t.roundLabel} {summary.round}
        </div>
        <h2
          id="gameover-heading"
          className="font-display text-4xl font-bold tracking-wide text-[#f5edd8] mt-1"
        >
          {t.gameOverTitle}
        </h2>
        <p className="mt-1 text-xs text-[#a89e8c]">{t.gameOverDesc}</p>
        {summary.isNewBest && (
          <p className="mt-1 text-sm font-semibold text-[#f5c851]">{t.newRecord}</p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#2d2926] py-4">
          <div className="bg-[#121517] border border-[#2b2926] rounded p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#9c9282]">{t.finalScore}</div>
            <div className="font-mono-num text-2xl font-bold text-[#f5edd8] mt-0.5">
              {summary.score}
            </div>
          </div>
          <div className="bg-[#121517] border border-[#2b2926] rounded p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#9c9282]">
              {isTr ? 'Puan Bakiyesi' : 'Point Bank'}
            </div>
            <div className="font-mono-num text-2xl font-bold text-[#f5c851] mt-0.5">
              {formatScorePoints(accountProgression.scorePoints)} P
            </div>
          </div>
          <div className="bg-[#121517] border border-[#2b2926] rounded p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#9c9282]">{t.zombiesKilled}</div>
            <div className="font-mono-num text-xl font-bold text-[#e87f35] mt-0.5">
              {summary.kills}
            </div>
          </div>
          <div className="bg-[#121517] border border-[#2b2926] rounded p-3">
            <div className="text-[11px] uppercase tracking-wider text-[#9c9282]">
              {t.zonesExplored}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#75c48c] mt-0.5">
              {summary.chunksDiscovered}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="gameover-account-level-btn"
          onClick={onOpenAccountLevel}
          className={`mt-3 w-full min-h-[42px] px-4 py-2 rounded-md border text-xs sm:text-sm font-bold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors ${
            canBuyLevel
              ? 'bg-[#2a2113] hover:bg-[#382b17] border-[#e0a642] text-[#ffe8ad]'
              : 'bg-[#1b1f23] hover:bg-[#23292e] border-[#423b31] text-[#cfc6b6]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <ArrowUpCircle className="w-4 h-4 text-[#ffd15c] shrink-0" />
            <span>
              {isTr
                ? `Avcı Seviyesi (Lv.${accountProgression.accountLevel})`
                : `Hunter Level (Lv.${accountProgression.accountLevel})`}
            </span>
          </span>
          <span className="font-mono-num text-xs text-[#ffd15c]">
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
          className="mt-2.5 w-full min-h-[42px] px-4 py-2 rounded-md border bg-[#152922] hover:bg-[#1c382e] border-[#45b88f] text-[#e6fff5] text-xs sm:text-sm font-bold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors"
        >
          <span className="inline-flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-[#62f0b8] shrink-0" />
            <span>{isTr ? 'Market · Coin ile TL Al' : 'Market · Buy TL with Coins'}</span>
          </span>
          {summary.coins > 0 && (
            <span className="font-mono-num text-xs text-[#ffd15c]">
              +{summary.coins} Coin
            </span>
          )}
        </button>

        <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="flex-1 min-h-[48px] px-5 py-2.5 rounded-md bg-[#c95628] hover:bg-[#db6432] text-[#fff6ea] font-display text-xl font-bold tracking-wider uppercase border border-[#f09e54] cursor-pointer whitespace-nowrap"
          >
            {t.playAgainBtn}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTitle();
            }}
            className="min-h-[48px] px-5 py-2.5 rounded-md bg-[#23272a] hover:bg-[#2d3236] text-[#d6cbb8] font-semibold text-sm border border-[#423d35] cursor-pointer whitespace-nowrap"
          >
            {t.mainMenuBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
