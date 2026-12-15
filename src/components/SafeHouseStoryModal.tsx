import React from 'react';
import { BookOpen, CheckCircle2, Lock, Sparkles, X } from 'lucide-react';
import {
  SAFEHOUSE_STORY_CHAPTERS,
  STORY_GEAR_CATALOG,
  canClaimStoryChapter,
  type SafeHouseStoryState,
  type StoryGearSlotId,
} from '../game/safehouseStory';

interface SafeHouseStoryModalProps {
  open: boolean;
  storyState: SafeHouseStoryState;
  onClaimChapter: (chapter: number) => void;
  onToggleGear: (gearId: StoryGearSlotId) => void;
  onClose: () => void;
}

export const SafeHouseStoryModal: React.FC<SafeHouseStoryModalProps> = ({
  open,
  storyState,
  onClaimChapter,
  onToggleGear,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Güvenli Ev Hikâye ve Pasif Ekipmanlar"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#2C3540] bg-[#15191E] text-[#F4EFE6] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2A333D] px-5 py-4">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-[#66D9C3]" />
            <div>
              <h2 className="font-display text-xl font-extrabold uppercase tracking-wide">
                Güvenli Ev Hikâye Zinciri & Pasif Ekipmanlar
              </h2>
              <p className="text-xs text-[#B6B0A4]">
                5 bölümlük kurtulan görevlerini tamamla · Kalıcı pasif ekipman slotlarını aç ve kuşan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#2E3843] bg-[#20262D] text-[#B6B0A4] hover:text-[#F4EFE6]"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {/* 3 Unlockable Passive Gear Slots */}
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#FFC461]">
              <Sparkles className="h-4 w-4" />
              Pasif Ekipman Slotları ({storyState.equippedGearIds.length}/3 Aktif)
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {STORY_GEAR_CATALOG.map((gear) => {
                const unlocked = storyState.claimedChapters.includes(gear.unlockedByChapter);
                const equipped = storyState.equippedGearIds.includes(gear.id);
                return (
                  <button
                    key={gear.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onToggleGear(gear.id)}
                    className={`flex min-h-[104px] flex-col justify-between rounded-lg border p-3 text-left transition ${
                      !unlocked
                        ? 'cursor-not-allowed border-[#262E38] bg-[#191E24] opacity-60'
                        : equipped
                          ? 'border-[#66D9C3] bg-[#1C2E2F]'
                          : 'border-[#313C48] bg-[#20262D] hover:border-[#FFC461]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold uppercase text-[#F4EFE6]">
                          {gear.nameTr}
                        </span>
                        {!unlocked && <Lock className="h-3.5 w-3.5 text-[#B6B0A4]" />}
                      </div>
                      <p className="mt-1 text-[11px] text-[#B6B0A4]">{gear.bonusTr}</p>
                    </div>
                    <div className="mt-2 text-[10px] font-extrabold uppercase">
                      {!unlocked ? (
                        <span className="text-[#B6B0A4]">Bölüm {gear.unlockedByChapter} ile Açılır</span>
                      ) : equipped ? (
                        <span className="text-[#66D9C3]">KUŞANILDI</span>
                      ) : (
                        <span className="text-[#FFC461]">KUŞANMAK İÇİN DOKUN</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5 Narrative Story Chapters */}
          <div className="space-y-2.5">
            {SAFEHOUSE_STORY_CHAPTERS.map((ch) => {
              const current = storyState.counters[ch.objectiveKind] ?? 0;
              const pct = Math.min(100, Math.round((current / ch.targetCount) * 100));
              const claimed = storyState.claimedChapters.includes(ch.chapter);
              const claimable = canClaimStoryChapter(storyState, ch.chapter);

              return (
                <div
                  key={ch.chapter}
                  className={`rounded-lg border p-4 ${
                    claimed
                      ? 'border-[#2D4742] bg-[#182324]'
                      : claimable
                        ? 'border-[#FFC461] bg-[#26241C]'
                        : 'border-[#2C3540] bg-[#20262D]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#66D9C3]">
                        {ch.speakerName}
                      </div>
                      <h3 className="text-sm font-extrabold text-[#F4EFE6]">{ch.titleTr}</h3>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="text-[#FFC461]">+{ch.rewardTl} TL</span>
                      <span className="text-[#B6B0A4]">+{ch.rewardCoins} Coin</span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs italic text-[#B6B0A4]">“{ch.dialogueTr}”</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <div className="flex-1">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#15191E]">
                        <div
                          className="h-full bg-[#66D9C3] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-[#B6B0A4]">
                        İlerleme: {Math.min(current, ch.targetCount)} / {ch.targetCount}
                      </div>
                    </div>
                    {claimed ? (
                      <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1E3633] px-3 text-xs font-extrabold text-[#66D9C3]">
                        <CheckCircle2 className="h-4 w-4" />
                        Tamamlandı
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!claimable}
                        onClick={() => onClaimChapter(ch.chapter)}
                        className="min-h-[40px] rounded-lg bg-[#FFC461] px-4 text-xs font-extrabold uppercase text-[#15191E] hover:brightness-105 disabled:opacity-35"
                      >
                        Ödülü Al
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
