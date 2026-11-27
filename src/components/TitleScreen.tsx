import React from 'react';
import type { User } from 'firebase/auth';
import { Cloud, CloudCheck, Crosshair, LogOut, Settings, Shield, Trophy } from 'lucide-react';
import {
  OUTFITS_CATALOG,
  OUTFIT_MAP,
  WEAPON_MAP,
  isOutfitUnlocked,
  type OutfitId,
  type WeaponId,
  type WeaponLevelsMap,
} from '../game/arsenal';
import type { LeaderboardRow } from '../game/cloudSave';
import {
  formatTimeUntilNextDailyReset,
  type DailyMissionState,
} from '../game/dailyMission';
import type { Translations } from '../game/i18n';
import { HUNTER_PROFILES } from '../game/rules';
import type { GameLanguage } from '../game/settings';
import type { HunterId } from '../game/types';
import { CoinIcon, ZomshotEmblem } from './Icons';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  bestScore: number;
  selectedHunter: HunterId;
  portraits: Record<HunterId, string | null>;
  dailyMission: DailyMissionState;
  equippedWeaponId: WeaponId;
  weaponLevels: WeaponLevelsMap;
  equippedOutfitId: OutfitId;
  highestLevelReached: number;
  t: Translations;
  language: GameLanguage;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  cloudSyncing: boolean;
  leaderboard: LeaderboardRow[];
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onSelectHunter: (hunterId: HunterId) => void;
  onEquipOutfit: (outfitId: OutfitId) => void;
  onOpenArsenal: (tab?: 'weapons' | 'outfits') => void;
  onOpenSettings: () => void;
  onStart: () => void;
}

const HUNTER_ORDER: HunterId[] = ['male', 'female'];

export function TitleScreen({
  bestScore,
  selectedHunter,
  portraits,
  dailyMission,
  equippedWeaponId,
  weaponLevels,
  equippedOutfitId,
  highestLevelReached,
  t,
  language,
  user,
  authLoading,
  authError,
  cloudSyncing,
  leaderboard,
  onSignInGoogle,
  onSignOutGoogle,
  onSelectHunter,
  onEquipOutfit,
  onOpenArsenal,
  onOpenSettings,
  onStart,
}: TitleScreenProps) {
  const isTr = language === 'tr';
  const activeWeapon = WEAPON_MAP[equippedWeaponId];
  const activeOutfit = OUTFIT_MAP[equippedOutfitId];
  const unlockedOutfits = OUTFITS_CATALOG.filter((o) => isOutfitUnlocked(o.id, highestLevelReached));
  const unlockedWeaponCount = Object.values(weaponLevels).filter((lv) => lv > 0).length;
  const missionPct = Math.max(
    0,
    Math.min(100, (dailyMission.progress / Math.max(1, dailyMission.target)) * 100)
  );
  const resetCountdown = formatTimeUntilNextDailyReset();

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-3.5 sm:p-7 lg:p-9 pointer-events-auto overflow-y-auto"
      style={{
        background:
          'linear-gradient(105deg, rgba(11,13,15,0.94) 0%, rgba(13,15,17,0.82) 55%, rgba(11,13,15,0.44) 100%)',
      }}
      data-testid="title-screen"
    >
      {/* Top Bar: Best Score + Google Auth Account Bar + Settings & PWA Install */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          {bestScore > 0 && (
            <div className="text-xs sm:text-sm font-medium text-[#b5aa98] bg-[#14171a]/88 border border-[#363129] px-3 py-1.5 rounded-md">
              {t.bestScore}{' '}
              <span className="font-mono-num font-bold text-[#f2c864] ml-1">{bestScore}</span>
            </div>
          )}

          {/* Google Sign-In / Signed-In User Bar */}
          {user ? (
            <div
              data-testid="google-user-card"
              className="flex items-center gap-2.5 bg-[#151c19]/92 border border-[#366b56] px-3 py-1.5 rounded-md shadow-md"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Player'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full border border-[#5ee0b5]/60 object-cover shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#244236] border border-[#5ee0b5]/60 flex items-center justify-center text-xs font-bold text-[#e5fff5] shrink-0">
                  {(user.displayName ?? 'A')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-bold text-[#f5edd8] truncate max-w-[140px] sm:max-w-[190px]">
                  {user.displayName || user.email?.split('@')[0] || 'Player'}
                </div>
                <div className="flex items-center gap-1 text-[10px] text-[#7aeec4]">
                  {cloudSyncing ? (
                    <>
                      <Cloud className="w-3 h-3 shrink-0" />
                      <span>{t.cloudSyncing}</span>
                    </>
                  ) : (
                    <>
                      <CloudCheck className="w-3 h-3 shrink-0" />
                      <span>{t.cloudSynced}</span>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                data-testid="google-signout-btn"
                onClick={onSignOutGoogle}
                title={t.signOut}
                className="ml-1 inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1f2624] hover:bg-[#2c3633] border border-[#3e524a] text-[11px] font-semibold text-[#d3e6de] cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              data-testid="google-signin-btn"
              onClick={onSignInGoogle}
              className="min-h-[40px] px-3.5 py-1.5 rounded-md bg-[#f8fafc] hover:bg-white active:scale-[0.98] text-[#171a1d] font-semibold text-xs sm:text-sm border border-[#cbd5e1] shadow-[0_4px_14px_rgba(0,0,0,0.45)] inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
            >
              <GoogleMarkIcon className="w-4 h-4 shrink-0" />
              <span>{authLoading ? t.googleSigningIn : t.googleSignIn}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton t={t} compact />
          <button
            type="button"
            data-testid="open-settings-btn"
            onClick={onOpenSettings}
            className="min-h-[40px] px-3.5 py-1.5 rounded-md bg-[#181c20]/92 hover:bg-[#23292f] active:scale-[0.98] border border-[#4a4236] hover:border-[#8a7659] text-[#f2e8d8] font-semibold text-xs sm:text-sm inline-flex items-center gap-2 shadow-md transition-all cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-[#f2b35e] shrink-0" />
            <span>{t.settings}</span>
          </button>
        </div>
      </div>

      {authError && (
        <div
          role="alert"
          data-testid="auth-error-banner"
          className="mt-2 max-w-md text-xs text-[#ffd2c7] bg-[#2c1514]/92 border border-[#a84336] px-3 py-1.5 rounded-md"
        >
          {authError}
        </div>
      )}

      {/* Main Content Row */}
      <div className="my-auto py-3 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 lg:gap-8">
        {/* Left Column: Title Lockup + Characters + Start CTA */}
        <div className="max-w-xl w-full">
          <ZomshotEmblem className="w-[210px] sm:w-[310px] h-auto -ml-1 drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)]" />

          <p className="mt-2 text-xs sm:text-sm text-[#ded6c6] leading-relaxed max-w-lg hud-text-shadow">
            {t.titleSubtitle}
          </p>

          {/* Playable Combat Warriors: ONLY Kaan & Elif (10 household residents appear exclusively inside houses) */}
          <div className="mt-3.5 max-w-xl" role="group" aria-label={t.selectCharacter}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#b5aa98] hud-text-shadow">
                {t.selectCharacter}
              </span>
              <span className="text-[11px] text-[#9b907f]">{t.huntersTab}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5" data-testid="playable-hunters-grid">
              {HUNTER_ORDER.map((id) => {
                const profile = HUNTER_PROFILES[id];
                const isSelected = selectedHunter === id;
                const portraitUrl = portraits[id];

                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    data-testid={`select-hunter-${id}`}
                    onClick={() => onSelectHunter(id)}
                    className={`min-h-[72px] text-left rounded-md p-2.5 flex items-center gap-2.5 border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#23272c]/95 border-[#f09e54] shadow-[0_6px_18px_rgba(0,0,0,0.65)]'
                        : 'bg-[#15191c]/88 border-[#38332c] hover:border-[#665b4c] hover:bg-[#1b2024]/92'
                    }`}
                  >
                    <div
                      className={`w-12 h-13 rounded shrink-0 flex items-center justify-center overflow-hidden border ${
                        isSelected
                          ? 'bg-[#121518] border-[#785432]'
                          : 'bg-[#101315] border-[#282622]'
                      }`}
                    >
                      {portraitUrl ? (
                        <img
                          src={portraitUrl}
                          alt={profile.name}
                          className="w-full h-full object-contain scale-105"
                          style={{ imageRendering: 'pixelated' }}
                          draggable={false}
                        />
                      ) : (
                        <div className="w-6 h-8 rounded-sm bg-[#272c30]" aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-base sm:text-lg font-bold tracking-wide text-[#f6eedb] leading-none truncate">
                          {profile.name}
                        </span>
                        {isSelected && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#f2b35e] shrink-0">
                            {t.selectedBadge}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-[#d4a359] truncate">
                        {t.hunterWeapon[id]}
                      </div>
                      <div className="text-[10px] text-[#a69d8c] truncate">{t.hunterPerk[id]}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Compact Starter Loadout Strip: Active Weapon + Warrior Outfit Selector */}
            <div
              className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2"
              data-testid="title-loadout-strip"
            >
              <button
                type="button"
                data-testid="title-open-weapons-btn"
                onClick={() => onOpenArsenal('weapons')}
                className="rounded-md p-2 bg-[#15191c]/90 hover:bg-[#1c2126] border border-[#3e362c] hover:border-[#d4964a] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded bg-[#0c0e11] border border-[#322d26] flex items-center justify-center overflow-hidden shrink-0">
                  <img
                    src={activeWeapon.imageUrl}
                    alt={isTr ? activeWeapon.nameTr : activeWeapon.nameEn}
                    className="w-full h-full object-contain p-0.5"
                    draggable={false}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#e8b454]">
                    <Crosshair className="w-3 h-3 shrink-0" />
                    <span>
                      {isTr ? 'Silah Seçimi' : 'Weapon'} ({unlockedWeaponCount}/10)
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#f5edd8] truncate">
                    {isTr ? activeWeapon.nameTr : activeWeapon.nameEn}
                  </div>
                </div>
              </button>

              <div className="rounded-md p-2 bg-[#15191c]/90 border border-[#34403d] flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid="title-open-outfits-btn"
                  onClick={() => onOpenArsenal('outfits')}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
                >
                  <div className="w-11 h-11 rounded bg-[#0c0e11] border border-[#304742] flex items-center justify-center overflow-hidden shrink-0">
                    <img
                      src={activeOutfit.imageUrl}
                      alt={isTr ? activeOutfit.nameTr : activeOutfit.nameEn}
                      className="w-full h-full object-contain p-0.5"
                      draggable={false}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#62e6bc]">
                      <Shield className="w-3 h-3 shrink-0" />
                      <span>
                        {isTr ? 'Kıyafet' : 'Outfit'} ({unlockedOutfits.length}/10)
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[#f5edd8] truncate group-hover:text-[#9ef5d8]">
                      {isTr ? activeOutfit.nameTr : activeOutfit.nameEn}
                    </div>
                  </div>
                </button>
                {unlockedOutfits.length > 1 && (
                  <button
                    type="button"
                    data-testid="title-cycle-outfit-btn"
                    onClick={() => {
                      const idx = unlockedOutfits.findIndex((o) => o.id === equippedOutfitId);
                      const next = unlockedOutfits[(idx + 1) % unlockedOutfits.length];
                      if (next) onEquipOutfit(next.id);
                    }}
                    className="px-2 py-1.5 rounded bg-[#1d2b27] hover:bg-[#273c36] border border-[#457a6b] text-[10px] font-bold uppercase tracking-wider text-[#c5ffeb] shrink-0 cursor-pointer"
                  >
                    {isTr ? 'Değiştir' : 'Switch'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Primary Actions Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="min-h-[48px] px-7 py-2 rounded-md bg-[#c95628] hover:bg-[#db6432] active:scale-[0.98] text-[#fff6ea] font-display text-xl sm:text-2xl font-bold tracking-wider uppercase border border-[#f09e54] shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition-all cursor-pointer whitespace-nowrap"
            >
              {t.startGame}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[48px] px-4 py-2 rounded-md bg-[#1a1f24]/92 hover:bg-[#242b31] active:scale-[0.98] text-[#ece2d0] font-display text-lg font-bold tracking-wider uppercase border border-[#4a4236] hover:border-[#857255] inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 text-[#f2b35e]" />
              <span>{t.settings}</span>
            </button>
          </div>

          {/* Concise mechanic highlights */}
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#ada391]">
            <span>{t.featureInfiniteCity}</span>
            <span aria-hidden="true">·</span>
            <span>{t.featureTwoMinRounds}</span>
            <span aria-hidden="true">·</span>
            <span>{t.featureSurpriseChests}</span>
            <span aria-hidden="true">·</span>
            <span>{t.featureDailyMissions}</span>
          </div>
        </div>

        {/* Right Column: Cloud Save / Leaderboard + Daily Mission */}
        <div className="w-full max-w-md lg:max-w-[330px] flex flex-col gap-3">
          {/* Cloud Leaderboard / Google Account Info Card */}
          <section
            aria-label={t.topScores}
            data-testid="cloud-leaderboard-card"
            className="rounded-md p-3.5 bg-[#15181b]/92 border border-[#3d382f] shadow-[0_10px_28px_rgba(0,0,0,0.72)] backdrop-blur-[2px]"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#e8b454]">
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>{t.topScores}</span>
              </div>
              <span className="text-[10px] font-semibold text-[#968c7d]">
                {user ? t.cloudSynced : t.guestMode}
              </span>
            </div>

            {user ? (
              leaderboard.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  {leaderboard.slice(0, 4).map((row, index) => (
                    <div
                      key={row.uid}
                      className={`flex items-center justify-between gap-2 text-xs px-2 py-1 rounded ${
                        row.uid === user.uid
                          ? 'bg-[#212b26] border border-[#3a6e59]'
                          : 'bg-[#1a1d20]/80'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-num text-[11px] font-bold text-[#d4a359] w-4">
                          #{index + 1}
                        </span>
                        <span className="text-[#f2eadb] font-semibold truncate">
                          {row.displayName}
                        </span>
                      </div>
                      <span className="font-mono-num font-bold text-[#f7cf6a] shrink-0">
                        {row.bestScore}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#9c9282] leading-snug">{t.noLeaderboardYet}</p>
              )
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-[#b5aa98] leading-snug">{t.googleSignInHint}</p>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onSignInGoogle}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded bg-[#f8fafc] hover:bg-white text-[#171a1d] font-semibold text-xs border border-[#cbd5e1] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <GoogleMarkIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{authLoading ? t.googleSigningIn : t.googleSignIn}</span>
                </button>
              </div>
            )}
          </section>

          {/* Daily Mission Card */}
          <section
            aria-label={t.dailyMission}
            data-testid="title-daily-mission"
            className={`rounded-md p-3.5 border shadow-[0_10px_28px_rgba(0,0,0,0.72)] backdrop-blur-[2px] ${
              dailyMission.completed
                ? 'bg-[#12201b]/92 border-[#3fa67d]'
                : 'bg-[#15181b]/92 border-[#4d4232]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-bold uppercase tracking-[0.14em] ${
                  dailyMission.completed ? 'text-[#62e6b0]' : 'text-[#e8b454]'
                }`}
              >
                {dailyMission.completed ? t.dailyMissionCompleted : t.dailyMission}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-num text-xs sm:text-sm font-bold text-[#f7cf6a]">
                <CoinIcon className="w-4 h-4 shrink-0" />
                +{dailyMission.rewardCoins}
              </span>
            </div>

            <h2 className="mt-1 font-display text-lg font-bold tracking-wide text-[#f6eedb] leading-snug">
              {dailyMission.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#a89e8c] leading-snug">{dailyMission.hint}</p>

            <div className="mt-2.5">
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="text-[#bfb5a3] font-medium">
                  {dailyMission.completed ? t.dailyMissionRewardClaimed : t.progressLabel}
                </span>
                <span
                  className={`font-mono-num font-bold ${
                    dailyMission.completed ? 'text-[#62e6b0]' : 'text-[#f5edd8]'
                  }`}
                  data-testid="title-daily-progress"
                >
                  {dailyMission.progress}/{dailyMission.target}
                </span>
              </div>
              <div className="h-2 bg-[#23201b] border border-[#0b0d0e] overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-200 ${
                    dailyMission.completed
                      ? 'bg-[#44c98e]'
                      : 'bg-gradient-to-r from-[#c97a28] to-[#f5c851]'
                  }`}
                  style={{ width: `${missionPct}%` }}
                />
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] text-[#968c7d]">
              <span>{dailyMission.dateKey}</span>
              <span className="font-mono-num">
                {t.nextMissionIn}: {resetCountdown}
              </span>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Control Hint Line */}
      <div className="text-[11px] sm:text-xs text-[#9c9383] hud-text-shadow shrink-0 pt-1">
        {t.controlsHint}
      </div>
    </div>
  );
}

function GoogleMarkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.86c2.26-2.08 3.58-5.15 3.58-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.86-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l3.99 3.09c.95-2.85 3.6-4.97 6.73-4.97Z"
      />
    </svg>
  );
}
