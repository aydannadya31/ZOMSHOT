import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { UPLOADED_CHARACTERS, getCustomCharacterById, isValidCharacterSkinId } from './customCharacters';
import { TRANSLATIONS, getTranslations } from './i18n';
import { FEMALE_SURVIVORS, MALE_SURVIVORS } from './safeHouseInterior';
import {
  DEFAULT_GAME_SETTINGS,
  HORDE_FREQUENCIES,
  SUPPORTED_LANGUAGES,
  ZOMBIE_SPAWN_RATES,
  getZombieSpawnRatePreset,
  isValidGameLanguage,
  isValidHordeFrequency,
  isValidZombieSpawnRate,
  sanitizeGameSettings,
  type GameLanguage,
  type HordeFrequency,
  type ZombieSpawnRate,
} from './settings';

test('Settings sanitization validates booleans, horde frequency, zombie spawn rate, and 5 supported languages', () => {
  assert.deepEqual(sanitizeGameSettings(null), DEFAULT_GAME_SETTINGS);
  assert.equal(DEFAULT_GAME_SETTINGS.bloodFilterEnabled, true);
  assert.equal(DEFAULT_GAME_SETTINGS.lowEffectsMode, false);
  assert.equal(DEFAULT_GAME_SETTINGS.hordeFrequency, 'medium');
  assert.equal(DEFAULT_GAME_SETTINGS.zombieSpawnRate, 'normal');
  assert.deepEqual(
    sanitizeGameSettings({
      vibrationEnabled: false,
      musicEnabled: false,
      sfxEnabled: true,
      bloodFilterEnabled: false,
      lowEffectsMode: true,
      hordeFrequency: 'high',
      zombieSpawnRate: 'extreme',
      language: 'de',
    }),
    {
      vibrationEnabled: false,
      musicEnabled: false,
      sfxEnabled: true,
      bloodFilterEnabled: false,
      lowEffectsMode: true,
      hordeFrequency: 'high',
      zombieSpawnRate: 'extreme',
      language: 'de',
      leaderboardOptIn: false,
      leaderboardNickname: '',
      leaderboardShowGooglePhoto: false,
    }
  );
  // Missing bloodFilterEnabled / lowEffectsMode / hordeFrequency / zombieSpawnRate fall back cleanly to defaults
  assert.equal(sanitizeGameSettings({ language: 'en' }).bloodFilterEnabled, true);
  assert.equal(sanitizeGameSettings({ language: 'en' }).lowEffectsMode, false);
  assert.equal(sanitizeGameSettings({ language: 'en' }).hordeFrequency, 'medium');
  assert.equal(sanitizeGameSettings({ language: 'en' }).zombieSpawnRate, 'normal');
  // Invalid language, horde frequency, or zombie spawn rate falls back cleanly
  assert.equal(
    sanitizeGameSettings({ language: 'xx' as GameLanguage }).language,
    'tr'
  );
  assert.equal(
    sanitizeGameSettings({ hordeFrequency: 'extreme' as HordeFrequency }).hordeFrequency,
    'medium'
  );
  assert.equal(
    sanitizeGameSettings({ zombieSpawnRate: 'insane' as ZombieSpawnRate }).zombieSpawnRate,
    'normal'
  );
  assert.equal(SUPPORTED_LANGUAGES.length, 5);
  for (const lang of ['tr', 'en', 'de', 'fr', 'es']) {
    assert.equal(isValidGameLanguage(lang), true);
  }
  assert.deepEqual(HORDE_FREQUENCIES, ['low', 'medium', 'high']);
  for (const freq of HORDE_FREQUENCIES) {
    assert.equal(isValidHordeFrequency(freq), true);
  }
  assert.equal(isValidHordeFrequency('invalid'), false);
  assert.deepEqual(ZOMBIE_SPAWN_RATES, ['low', 'normal', 'high', 'extreme']);
  for (const rate of ZOMBIE_SPAWN_RATES) {
    assert.equal(isValidZombieSpawnRate(rate), true);
  }
  assert.equal(isValidZombieSpawnRate('invalid'), false);
  assert.ok(
    getZombieSpawnRatePreset('low').spawnRateMult < getZombieSpawnRatePreset('normal').spawnRateMult &&
      getZombieSpawnRatePreset('normal').spawnRateMult < getZombieSpawnRatePreset('high').spawnRateMult &&
      getZombieSpawnRatePreset('high').spawnRateMult < getZombieSpawnRatePreset('extreme').spawnRateMult
  );
});

test('All 5 languages (TR, EN, DE, FR, ES) have complete non-empty translations', () => {
  const trKeys = Object.keys(TRANSLATIONS.tr);
  for (const lang of ['tr', 'en', 'de', 'fr', 'es'] as GameLanguage[]) {
    const dict = getTranslations(lang);
    assert.deepEqual(Object.keys(dict), trKeys, `Missing keys for language ${lang}`);
    assert.ok(dict.googleSignIn.length > 0, `googleSignIn empty for ${lang}`);
    assert.ok(dict.settingsTitle.length > 0, `settingsTitle empty for ${lang}`);
    assert.ok(dict.vibrationLabel.length > 0, `vibrationLabel empty for ${lang}`);
    assert.ok(dict.musicLabel.length > 0, `musicLabel empty for ${lang}`);
    assert.ok(dict.sfxLabel.length > 0, `sfxLabel empty for ${lang}`);
    assert.ok(dict.bloodFilterLabel.length > 0, `bloodFilterLabel empty for ${lang}`);
    assert.ok(dict.bloodFilterDesc.length > 0, `bloodFilterDesc empty for ${lang}`);
    assert.ok(dict.lowEffectsLabel.length > 0, `lowEffectsLabel empty for ${lang}`);
    assert.ok(dict.lowEffectsDesc.length > 0, `lowEffectsDesc empty for ${lang}`);
    assert.ok(dict.hordeFrequencyLabel.length > 0, `hordeFrequencyLabel empty for ${lang}`);
    assert.ok(dict.hordeFrequencyDesc.length > 0, `hordeFrequencyDesc empty for ${lang}`);
    for (const freq of HORDE_FREQUENCIES) {
      assert.ok(dict.hordeFrequencyOptions[freq].length > 0, `hordeFrequencyOptions.${freq} empty for ${lang}`);
      assert.ok(dict.hordeFrequencyHints[freq].length > 0, `hordeFrequencyHints.${freq} empty for ${lang}`);
    }
    assert.ok(dict.zombieSpawnRateLabel.length > 0, `zombieSpawnRateLabel empty for ${lang}`);
    assert.ok(dict.zombieSpawnRateDesc.length > 0, `zombieSpawnRateDesc empty for ${lang}`);
    for (const rate of ZOMBIE_SPAWN_RATES) {
      assert.ok(dict.zombieSpawnRateOptions[rate].length > 0, `zombieSpawnRateOptions.${rate} empty for ${lang}`);
      assert.ok(dict.zombieSpawnRateHints[rate].length > 0, `zombieSpawnRateHints.${rate} empty for ${lang}`);
    }
    assert.ok(dict.androidApkLabel.length > 0, `androidApkLabel empty for ${lang}`);
    assert.ok(dict.androidApkDesc.length > 0, `androidApkDesc empty for ${lang}`);
    assert.ok(dict.androidApkBtn.length > 0, `androidApkBtn empty for ${lang}`);
    assert.ok(dict.leaderboardGuestNotice.length > 0, `leaderboardGuestNotice empty for ${lang}`);
    assert.ok(dict.leaderboardNextRefreshLabel.length > 0, `leaderboardNextRefreshLabel empty for ${lang}`);
    assert.ok(dict.leaderboardRefreshing.length > 0, `leaderboardRefreshing empty for ${lang}`);
    assert.ok(dict.startGame.length > 0, `startGame empty for ${lang}`);
    assert.ok(dict.upgradeAction(dict.upgradeNames.weapon).length > 0);
    assert.ok(dict.starPromo(1).includes('1'));
    assert.ok(dict.diamondPromo(3).includes('3'));
  }
});

test('All 10 user-uploaded character PNGs exist and map to Safe-House household residents', () => {
  assert.equal(UPLOADED_CHARACTERS.length, 10);
  const females = UPLOADED_CHARACTERS.filter((c) => c.gender === 'female');
  const males = UPLOADED_CHARACTERS.filter((c) => c.gender === 'male');
  assert.equal(females.length, 5);
  assert.equal(males.length, 5);

  for (const char of UPLOADED_CHARACTERS) {
    const relPath = char.portraitUrl.replace(/^\.\//, '');
    const absPath = path.resolve(process.cwd(), 'public', relPath);
    assert.ok(fs.existsSync(absPath), `Missing sliced household resident image: ${absPath}`);
    assert.equal(isValidCharacterSkinId(char.id), true);
    assert.equal(getCustomCharacterById(char.id)?.name, char.name);
  }

  assert.equal(isValidCharacterSkinId('default'), true);
  assert.equal(isValidCharacterSkinId('unknown_skin'), false);

  // All 10 Safe-House household residents (5 female + 5 male) reference the exact sliced character portraits
  assert.equal(FEMALE_SURVIVORS.length, 5);
  assert.equal(MALE_SURVIVORS.length, 5);
  for (const s of [...FEMALE_SURVIVORS, ...MALE_SURVIVORS]) {
    assert.ok(
      s.imageUrl.startsWith('./assets/aistudio/survivors/'),
      `Safe-House household resident ${s.name} should use uploaded character asset`
    );
  }
});

test('All 10 extra zombie sprite PNGs exist on disk', () => {
  for (let i = 0; i < 10; i++) {
    const absPath = path.resolve(process.cwd(), 'public', 'assets', 'aistudio', 'zombies', `z${i}.png`);
    assert.ok(fs.existsSync(absPath), `Missing extra zombie sprite: ${absPath}`);
  }
});

