import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import {
  GUEST_ACCOUNT_SCOPE,
  getActiveAccountScope,
  getScopedStorageItem,
  setActiveAccountScope,
  setScopedStorageItem,
} from './accountStorage';
import {
  buildDefaultLeaderboardNickname,
  resolvePublicLeaderboardIdentity,
} from './cloudSave';
import { getTranslations } from './i18n';
import {
  createInitialMarketProfile,
  creditCoinVault,
  creditTurkishLira,
  loadMarketProfile,
  mergeMarketProfiles,
  purchaseMarketProduct,
  saveMarketProfile,
} from './market';
import {
  loadSavedRun,
  sanitizeSavedRunSnapshot,
  saveSavedRun,
} from './savedRun';
import {
  DEFAULT_GAME_SETTINGS,
  SUPPORTED_LANGUAGES,
  sanitizeGameSettings,
  sanitizeLeaderboardNickname,
} from './settings';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  public throwOnSet = false;

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }

  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    if (this.throwOnSet) {
      throw new Error('QuotaExceededError');
    }
    this.map.set(key, String(value));
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  (globalThis as unknown as { window?: unknown }).window = {
    localStorage: storage,
  };
  setActiveAccountScope(GUEST_ACCOUNT_SCOPE);
});

describe('Audit #2: Account-scoped storage & anti-resurrection wallet merge', () => {
  it('isolates localStorage state between guest, userA, and userB without leakage', () => {
    // Legacy un-scoped key should migrate ONLY into guest scope
    storage.setItem('zomshot_test_key', 'legacy-guest-val');
    assert.equal(getScopedStorageItem('zomshot_test_key', GUEST_ACCOUNT_SCOPE), 'legacy-guest-val');
    assert.equal(getScopedStorageItem('zomshot_test_key', 'userA'), null);
    assert.equal(getScopedStorageItem('zomshot_test_key', 'userB'), null);

    // Writing to userA never leaks to guest or userB
    setActiveAccountScope('userA');
    assert.equal(getActiveAccountScope(), 'uid:userA');
    const profileA = creditTurkishLira(createInitialMarketProfile(), 2500);
    saveMarketProfile(profileA);
    assert.equal(loadMarketProfile().tlBalance, 2500);

    // Switching to userB yields a clean profile
    setActiveAccountScope('userB');
    assert.equal(loadMarketProfile().tlBalance, 0);
    setScopedStorageItem('zomshot_test_key', 'only-b');
    assert.equal(getScopedStorageItem('zomshot_test_key', 'userA'), null);

    // Signing out back to guest returns guest's isolated profile
    setActiveAccountScope(GUEST_ACCOUNT_SCOPE);
    assert.equal(loadMarketProfile().tlBalance, 0);
  });

  it('does not resurrect spent TL or extra lives when merging newer local spend with stale cloud snapshot', () => {
    const cloudStale = creditCoinVault(
      creditTurkishLira(createInitialMarketProfile(), 1000),
      5000
    );
    // User spends 120 TL on an extra life locally (walletRevision increments!)
    const bought = purchaseMarketProduct(cloudStale, 'extra_life');
    assert.equal(bought.ok, true);
    assert.ok(bought.profile.walletRevision > cloudStale.walletRevision);
    assert.ok(bought.profile.tlBalance < cloudStale.tlBalance);
    assert.ok(bought.profile.totalTlSpent > cloudStale.totalTlSpent);

    const merged = mergeMarketProfiles(bought.profile, cloudStale);
    assert.equal(merged.tlBalance, bought.profile.tlBalance);
    assert.equal(merged.ownedExtraLives, bought.profile.ownedExtraLives);
    assert.equal(merged.walletRevision, bought.profile.walletRevision);
  });
});

describe('Audit #3: Saved Run v2 world state & honest localStorage error reporting', () => {
  it('sanitizes and preserves bossState, barricades, vehicles (single active), zombies, and coinPickups', () => {
    const raw = {
      version: 2,
      savedAtMs: Date.now(),
      mapId: 'standard',
      worldSeed: 12345,
      hunterId: 'male',
      round: 3,
      timeRemaining: 28,
      elapsedInRound: 32,
      score: 4200,
      coins: 150,
      kills: 40,
      roundKills: 12,
      lives: 3,
      maxLives: 4,
      hp: 80,
      shield: 20,
      playerX: 120,
      playerY: -90,
      materials: 5,
      timeWatchCharges: 1,
      equippedWeaponId: 'pipe_pistol',
      weaponLevels: { pipe_pistol: 2 },
      equippedOutfitId: 'street_leather',
      outfitLevels: { street_leather: 1 },
      highestLevelReached: 3,
      upgrades: { weapon: 2, health: 2, speed: 1, shield: 1 },
      chunksDiscovered: 4,
      bossState: { defeated: true, hp: 0, maxHp: 900, x: 200, y: 150 },
      barricades: [{ x: 100, y: 100, hp: 75, maxHp: 120 }],
      vehicles: [
        { id: 'car_1', modelId: 'pickup', x: 50, y: 50, angle: 0.4, fuel: 70, maxFuel: 100, hp: 180, maxHp: 200, active: true },
        { id: 'car_2', modelId: 'sedan', x: 90, y: 80, angle: 1.2, fuel: 50, maxFuel: 100, hp: 100, maxHp: 150, active: true },
      ],
      zombies: [{ kind: 'runner', x: 240, y: 310, hp: 45, maxHp: 60 }],
      coinPickups: [{ x: 110, y: 115, value: 15 }],
    };

    const snap = sanitizeSavedRunSnapshot(raw);
    assert.ok(snap);
    assert.equal(snap.version, 2);
    assert.equal(snap.bossState?.defeated, true);
    assert.equal(snap.barricades?.length, 1);
    assert.equal(snap.vehicles?.length, 2);
    // Only the first active vehicle remains active
    assert.equal(snap.vehicles?.[0].active, true);
    assert.equal(snap.vehicles?.[1].active, false);
    assert.equal(snap.zombies?.length, 1);
    assert.equal(snap.coinPickups?.length, 1);
  });

  it('returns ok:false without corrupting prior saved run when localStorage throws', () => {
    const valid = sanitizeSavedRunSnapshot({
      version: 2,
      savedAtMs: 1000,
      mapId: 'standard',
      worldSeed: 777,
      hunterId: 'female',
      round: 2,
      timeRemaining: 40,
      elapsedInRound: 20,
      score: 900,
      coins: 45,
      kills: 15,
      roundKills: 8,
      lives: 3,
      maxLives: 3,
      hp: 95,
      shield: 30,
      playerX: 10,
      playerY: 10,
      materials: 2,
      timeWatchCharges: 0,
      equippedWeaponId: 'pipe_pistol',
      weaponLevels: { pipe_pistol: 1 },
      equippedOutfitId: 'street_leather',
      highestLevelReached: 2,
      upgrades: { weapon: 1, health: 1, speed: 1, shield: 1 },
      chunksDiscovered: 2,
    })!;

    assert.equal(saveSavedRun(valid).ok, true);
    assert.equal(loadSavedRun()?.score, 900);

    // Simulate quota error on subsequent save
    storage.throwOnSet = true;
    const failed = saveSavedRun({ ...valid, score: 9999 });
    assert.equal(failed.ok, false);
    assert.ok(failed.error);
    storage.throwOnSet = false;
    assert.equal(loadSavedRun()?.score, 900);
  });
});

describe('Audit #4: Leaderboard privacy opt-in & non-PII defaults', () => {
  it('defaults leaderboardOptIn and leaderboardShowGooglePhoto to false', () => {
    assert.equal(DEFAULT_GAME_SETTINGS.leaderboardOptIn, false);
    assert.equal(DEFAULT_GAME_SETTINGS.leaderboardShowGooglePhoto, false);
    assert.equal(DEFAULT_GAME_SETTINGS.leaderboardNickname, '');
    const sanitized = sanitizeGameSettings({});
    assert.equal(sanitized.leaderboardOptIn, false);
    assert.equal(sanitized.leaderboardShowGooglePhoto, false);
  });

  it('never leaks Google real name, email prefix, or photoURL without explicit opt-in', () => {
    const identity = resolvePublicLeaderboardIdentity(
      {
        uid: 'uid-sensitive-1234',
        photoURL: 'https://lh3.googleusercontent.com/real-photo.jpg',
      },
      DEFAULT_GAME_SETTINGS
    );
    assert.equal(identity.displayName, buildDefaultLeaderboardNickname('uid-sensitive-1234'));
    assert.match(identity.displayName, /^Avcı #\d{4}$/);
    assert.equal(identity.photoURL, '');

    const optedIn = resolvePublicLeaderboardIdentity(
      {
        uid: 'uid-sensitive-1234',
        photoURL: 'https://lh3.googleusercontent.com/real-photo.jpg',
      },
      {
        leaderboardNickname: '  Gölge   Avcı!  ',
        leaderboardShowGooglePhoto: true,
      }
    );
    assert.equal(optedIn.displayName, sanitizeLeaderboardNickname('  Gölge   Avcı!  '));
    assert.equal(optedIn.photoURL, 'https://lh3.googleusercontent.com/real-photo.jpg');
  });
});

describe('Audit #8: Complete localization keys across all 5 languages', () => {
  it('provides non-empty pageTitle, save feedback, and leaderboard status strings for every supported language', () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      const tr = getTranslations(lang.code);
      assert.ok(tr.pageTitle.length > 5, `pageTitle missing for ${lang.code}`);
      assert.ok(tr.saveRunBtn.length > 3, `saveRunBtn missing for ${lang.code}`);
      assert.ok(tr.saveRunSuccess.length > 5, `saveRunSuccess missing for ${lang.code}`);
      assert.ok(tr.saveRunError.length > 5, `saveRunError missing for ${lang.code}`);
      assert.ok(tr.leaderboardLoading.length > 3, `leaderboardLoading missing for ${lang.code}`);
      assert.ok(tr.leaderboardOffline.length > 3, `leaderboardOffline missing for ${lang.code}`);
      assert.ok(tr.leaderboardError.length > 3, `leaderboardError missing for ${lang.code}`);
      assert.ok(tr.leaderboardUnverifiedNote.length > 5, `leaderboardUnverifiedNote missing for ${lang.code}`);
    }
    assert.notEqual(getTranslations('en').pageTitle, getTranslations('tr').pageTitle);
  });
});
