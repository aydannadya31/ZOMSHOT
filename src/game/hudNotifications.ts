import { formatTl } from './market';
import type { GameLanguage } from './settings';
import type { FloatingText, FloatingTextCategory, HudSnapshot } from './types';

export type HudNotificationTone = 'danger' | 'amber' | 'turquoise' | 'neutral';

export type HudNotificationSource =
  | 'horde_alert'
  | 'horde_reward'
  | 'achievement'
  | 'mission'
  | 'chest'
  | 'system';

export interface ActiveHudNotification {
  key: string;
  source: HudNotificationSource;
  tone: HudNotificationTone;
  eyebrow: string;
  title: string;
  detail?: string;
  testId: string;
  durationSec?: number;
}

/**
 * Consolidates all live HUD toast sources into a SINGLE prioritized notification slot
 * so notifications never stack on top of the player or overlap one another.
 * Priority: Horde Alert > Horde Reward > Achievement > Mission > Chest > System Status.
 */
export function resolveActiveHudNotification(
  hud: Pick<
    HudSnapshot,
    | 'hordeAlertToast'
    | 'hordeToast'
    | 'achievementToast'
    | 'missionToast'
    | 'chestToast'
    | 'systemStatusToast'
  >,
  language: GameLanguage
): ActiveHudNotification | null {
  const isTr = language === 'tr';

  if (hud.hordeAlertToast) {
    const isStarted = hud.hordeAlertToast.kind === 'started';
    return {
      key: `horde-alert-${hud.hordeAlertToast.id}`,
      source: 'horde_alert',
      tone: 'danger',
      eyebrow: isTr
        ? `ZOMBİ SÜRÜSÜ #${hud.hordeAlertToast.waveNumber}`
        : `ZOMBIE HORDE #${hud.hordeAlertToast.waveNumber}`,
      title: isStarted
        ? isTr
          ? `Sürü Saldırısı Başladı (+${hud.hordeAlertToast.burstCount})`
          : `Horde Surge Started (+${hud.hordeAlertToast.burstCount})`
        : isTr
          ? 'Sürü Yaklaşıyor!'
          : 'Horde Incoming!',
      detail: isTr
        ? `${Math.ceil(hud.hordeAlertToast.durationSec)} sn dayan · +${hud.hordeAlertToast.rewardCoins} Altın`
        : `Survive ${Math.ceil(hud.hordeAlertToast.durationSec)}s · +${hud.hordeAlertToast.rewardCoins} Gold`,
      testId: 'hud-horde-alert-toast',
      durationSec: hud.hordeAlertToast.durationSec,
    };
  }

  if (hud.hordeToast) {
    return {
      key: `horde-reward-${hud.hordeToast.id}`,
      source: 'horde_reward',
      tone: 'amber',
      eyebrow: isTr
        ? `SÜRÜ #${hud.hordeToast.waveNumber} TEMİZLENDİ`
        : `HORDE #${hud.hordeToast.waveNumber} CLEARED`,
      title: isTr ? 'Sürü Hayatta Kalma Ödülü' : 'Horde Survival Reward',
      detail: `+${hud.hordeToast.rewardCoins} ${isTr ? 'Altın' : 'Gold'} · +${hud.hordeToast.bonusScore} ${isTr ? 'Skor' : 'Score'}`,
      testId: 'hud-horde-toast',
    };
  }

  if (hud.achievementToast) {
    return {
      key: `ach-${hud.achievementToast.id}`,
      source: 'achievement',
      tone: 'amber',
      eyebrow: isTr ? 'MADALYA AÇILDI' : 'MEDAL UNLOCKED',
      title: isTr ? hud.achievementToast.nameTr : hud.achievementToast.nameEn,
      detail: `${isTr ? hud.achievementToast.titleTr : hud.achievementToast.titleEn} · +${formatTl(hud.achievementToast.rewardTl)}`,
      testId: 'hud-achievement-toast',
    };
  }

  if (hud.missionToast) {
    return {
      key: `mission-${hud.missionToast.id}`,
      source: 'mission',
      tone: 'turquoise',
      eyebrow: isTr ? 'GÖREV TAMAMLANDI' : 'MISSION COMPLETE',
      title: hud.missionToast.title,
      detail: `+${formatTl(hud.missionToast.rewardTl)} · +${hud.missionToast.rewardCoins} ${isTr ? 'Altın' : 'Gold'}`,
      testId: 'hud-mission-toast',
    };
  }

  if (hud.chestToast) {
    return {
      key: `chest-${hud.chestToast.id}`,
      source: 'chest',
      tone: 'amber',
      eyebrow: isTr ? 'KEŞİF ÖDÜLÜ' : 'LOOT REWARD',
      title: hud.chestToast.title,
      detail: hud.chestToast.detail,
      testId: 'hud-chest-toast',
    };
  }

  if (hud.systemStatusToast) {
    const tone: HudNotificationTone =
      hud.systemStatusToast.tone === 'warning'
        ? 'danger'
        : hud.systemStatusToast.tone === 'reward'
          ? 'amber'
          : 'turquoise';
    return {
      key: `sys-${hud.systemStatusToast.id}`,
      source: 'system',
      tone,
      eyebrow: isTr ? 'DURUM' : 'STATUS',
      title: hud.systemStatusToast.text,
      testId: 'hud-system-toast',
    };
  }

  return null;
}

export const MAX_TOTAL_FLOATING_TEXTS = 14;
export const MAX_PLAYER_NEAR_FLOATING_TEXTS = 3;

/**
 * Adds a world floating text while strictly capping total and player-adjacent popups
 * and vertically de-conflicting overlapping entries so labels never pile over the player or vehicle.
 */
export function pushPrioritizedFloatingText(
  list: FloatingText[],
  entry: {
    x: number;
    y: number;
    text: string;
    color: string;
    scale?: number;
    category?: FloatingTextCategory;
    life?: number;
  },
  playerPos: { x: number; y: number }
): void {
  const category = entry.category ?? 'damage';
  const maxLife = entry.life ?? (category === 'damage' ? 0.62 : 0.72);
  let targetY = entry.y;

  // De-conflict vertically against existing nearby popups so text never stacks on identical coordinates
  for (let i = list.length - 1; i >= 0; i--) {
    const existing = list[i];
    if (Math.abs(existing.x - entry.x) < 44 && Math.abs(existing.y - targetY) < 18) {
      targetY -= 18;
    }
  }

  // Enforce strict cap near player silhouette so action remains readable
  const nearPlayer = Math.hypot(entry.x - playerPos.x, entry.y - playerPos.y) < 110;
  if (nearPlayer) {
    let nearCount = 0;
    let oldestNearIdx = -1;
    for (let i = 0; i < list.length; i++) {
      const ft = list[i];
      if (Math.hypot(ft.x - playerPos.x, ft.y - playerPos.y) < 120) {
        nearCount++;
        if (oldestNearIdx === -1) oldestNearIdx = i;
      }
    }
    if (nearCount >= MAX_PLAYER_NEAR_FLOATING_TEXTS && oldestNearIdx !== -1) {
      list.splice(oldestNearIdx, 1);
    }
  }

  while (list.length >= MAX_TOTAL_FLOATING_TEXTS) {
    list.shift();
  }

  list.push({
    x: entry.x,
    y: targetY,
    vy: -42,
    text: entry.text,
    color: entry.color,
    life: maxLife,
    maxLife,
    scale: entry.scale ?? 1,
    category,
  });
}
