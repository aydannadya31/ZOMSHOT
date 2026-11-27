import React from 'react';
import { Settings } from 'lucide-react';
import type { Translations } from '../game/i18n';
import type { HudSnapshot, RunSummary } from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  t: Translations;
  onResume: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({
  hud,
  t,
  onResume,
  onOpenSettings,
  onRestart,
  onTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0d0f]/82 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
      data-testid="pause-modal"
    >
      <div className="w-full max-w-sm bg-[#171a1c] border-2 border-[#4d4437] rounded-lg p-6 shadow-[0_18px_42px_rgba(0,0,0,0.85)]">
        <div className="text-xs font-semibold uppercase tracking-widest text-[#b5aa98]">
          {t.roundLabel} {hud.round}
        </div>
        <h2
          id="pause-heading"
          className="font-display text-3xl font-bold tracking-wide text-[#f5edd8] mt-0.5"
        >
          {t.pausedTitle}
        </h2>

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
            onClick={(e) => {
              e.currentTarget.blur();
              onTitle();
            }}
            className="min-h-[44px] w-full px-5 py-2 rounded-md bg-transparent hover:bg-[#23272a] text-[#b0a694] font-semibold text-sm border border-[#302d28] cursor-pointer whitespace-nowrap"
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
  t: Translations;
  onRestart: () => void;
  onTitle: () => void;
}

export function GameOverModal({ summary, t, onRestart, onTitle }: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0d0f]/86 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-heading"
      data-testid="gameover-modal"
    >
      <div className="w-full max-w-md bg-[#171a1c] border-2 border-[#6e3229] rounded-lg p-6 shadow-[0_18px_48px_rgba(0,0,0,0.88)]">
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
            <div className="text-[11px] uppercase tracking-wider text-[#9c9282]">{t.bestScore}</div>
            <div className="font-mono-num text-2xl font-bold text-[#f5c851] mt-0.5">
              {summary.bestScore}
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

        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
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
