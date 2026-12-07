import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  MAX_PLAYER_NEAR_FLOATING_TEXTS,
  MAX_TOTAL_FLOATING_TEXTS,
  pushPrioritizedFloatingText,
  resolveActiveHudNotification,
} from './hudNotifications';
import { getCachedMapPreviewImage, hasLazyMapPreview } from './mapMedia';
import { GAME_MAPS, getGameMapSpec } from './maps';
import { DEFAULT_GAME_SETTINGS, sanitizeGameSettings } from './settings';
import type { FloatingText, HudSnapshot } from './types';

function makeEmptyToastHud(): Pick<
  HudSnapshot,
  | 'hordeAlertToast'
  | 'hordeToast'
  | 'achievementToast'
  | 'missionToast'
  | 'chestToast'
  | 'systemStatusToast'
> {
  return {
    hordeAlertToast: null,
    hordeToast: null,
    achievementToast: null,
    missionToast: null,
    chestToast: null,
    systemStatusToast: null,
  };
}

test('P1 Single Right-Edge HUD Notification Queue prioritizes critical events without stacking', () => {
  const empty = makeEmptyToastHud();
  assert.equal(resolveActiveHudNotification(empty, 'tr'), null);

  const systemOnly = resolveActiveHudNotification(
    {
      ...empty,
      systemStatusToast: { id: 1, text: 'KAYITLI OYUN YÜKLENDİ!', tone: 'info' },
    },
    'tr'
  );
  assert.equal(systemOnly?.source, 'system');
  assert.equal(systemOnly?.title, 'KAYITLI OYUN YÜKLENDİ!');

  // Mission overrides chest & system
  const withMissionAndChest = resolveActiveHudNotification(
    {
      ...empty,
      systemStatusToast: { id: 1, text: 'BARİKAT KURULDU!', tone: 'info' },
      chestToast: { id: 2, type: 'weapon', title: 'Silah Sandığı', detail: '+1 Seviye' },
      missionToast: { id: 3, title: '20 Zombi Avla', rewardCoins: 80, rewardTl: 500 },
    },
    'tr'
  );
  assert.equal(withMissionAndChest?.source, 'mission');
  assert.equal(withMissionAndChest?.tone, 'turquoise');

  // Horde Alert takes top priority over all other toasts
  const withAll = resolveActiveHudNotification(
    {
      hordeAlertToast: {
        id: 10,
        kind: 'started',
        waveNumber: 2,
        burstCount: 14,
        durationSec: 18,
        rewardCoins: 150,
      },
      hordeToast: { id: 9, waveNumber: 1, rewardCoins: 120, bonusScore: 600 },
      achievementToast: {
        id: 8,
        achievementId: 'kills_25',
        nameTr: 'İlk Kıvılcım',
        nameEn: 'First Spark',
        titleTr: 'Avcı',
        titleEn: 'Hunter',
        tier: 'bronze',
        rewardTl: 300,
      },
      missionToast: { id: 3, title: '20 Zombi Avla', rewardCoins: 80, rewardTl: 500 },
      chestToast: { id: 2, type: 'weapon', title: 'Silah Sandığı', detail: '+1 Seviye' },
      systemStatusToast: { id: 1, text: 'BARİKAT KURULDU!', tone: 'info' },
    },
    'tr'
  );
  assert.equal(withAll?.source, 'horde_alert');
  assert.equal(withAll?.tone, 'danger');
  assert.ok(withAll?.title.includes('+14'));
});

test('P2 Floating text prioritization enforces total cap, player-adjacent cap, and vertical de-confliction', () => {
  const list: FloatingText[] = [];
  const playerPos = { x: 200, y: 200 };

  // Overlapping labels at identical coordinates de-conflict vertically
  pushPrioritizedFloatingText(
    list,
    { x: 200, y: 180, text: '+10 Altın', color: '#FFC461', category: 'reward' },
    playerPos
  );
  pushPrioritizedFloatingText(
    list,
    { x: 200, y: 180, text: '-24', color: '#FF7465', category: 'damage' },
    playerPos
  );
  assert.equal(list.length, 2);
  assert.ok(list[1].y < list[0].y, 'Second overlapping floating text should be shifted upward');

  // Strict cap near player silhouette
  for (let i = 0; i < 8; i++) {
    pushPrioritizedFloatingText(
      list,
      { x: 205, y: 195, text: `HIT ${i}`, color: '#F4EFE6', category: 'damage' },
      playerPos
    );
  }
  const nearCount = list.filter((ft) => Math.hypot(ft.x - playerPos.x, ft.y - playerPos.y) < 120).length;
  assert.ok(nearCount <= MAX_PLAYER_NEAR_FLOATING_TEXTS);

  // Strict global cap
  for (let i = 0; i < 25; i++) {
    pushPrioritizedFloatingText(
      list,
      { x: 600 + i * 50, y: 600, text: `DMG ${i}`, color: '#F4EFE6', category: 'damage' },
      playerPos
    );
  }
  assert.ok(list.length <= MAX_TOTAL_FLOATING_TEXTS);
});

test('P2 All 11 maps enforce Gece Devriyesi readability bounds and standard uses dark asphalt & amber tokens', () => {
  const standard = getGameMapSpec('standard');
  assert.equal(standard.palette.asphaltBase.toUpperCase(), '#15191E');
  assert.equal(standard.palette.ambientSparkColor.toUpperCase(), '#FFC461');

  assert.equal(GAME_MAPS.length, 11);
  const hexRe = /^#[0-9a-fA-F]{6}$/;
  for (const map of GAME_MAPS) {
    assert.ok(
      map.palette.atmosphereAlpha <= 0.10,
      `Expected restrained atmosphereAlpha <= 0.10 for ${map.id}, got ${map.palette.atmosphereAlpha}`
    );
    assert.match(map.palette.asphaltBase, hexRe, `Expected valid hex asphaltBase for ${map.id}`);
    assert.match(map.palette.ambientSparkColor, hexRe, `Expected valid hex ambientSparkColor for ${map.id}`);
  }
});

test('P3 Low-Effects Mode defaults off, sanitizes cleanly, and non-initial maps load lazily', () => {
  assert.equal(DEFAULT_GAME_SETTINGS.lowEffectsMode, false);
  assert.equal(sanitizeGameSettings({ lowEffectsMode: true }).lowEffectsMode, true);
  assert.equal(sanitizeGameSettings({ lowEffectsMode: 'yes' as unknown as boolean }).lowEffectsMode, false);

  // Non-initial arenas are backed by dynamic lazy preview loaders rather than eager static imports
  for (const map of GAME_MAPS) {
    if (map.id === 'standard') {
      assert.equal(hasLazyMapPreview(map.id), false);
      assert.equal(getCachedMapPreviewImage(map.id), null);
    } else {
      assert.equal(hasLazyMapPreview(map.id), true, `Expected lazy preview loader for ${map.id}`);
    }
  }

  // Ensure Gece Devriyesi tokens exist in src/index.css
  const css = fs.readFileSync(path.resolve(process.cwd(), 'src', 'index.css'), 'utf8');
  assert.ok(css.includes('--color-asphalt: #15191E'));
  assert.ok(css.includes('--color-amber: #FFC461'));
  assert.ok(css.includes('--color-turquoise: #66D9C3'));
  assert.ok(css.includes('--color-coral: #FF7465'));
});
