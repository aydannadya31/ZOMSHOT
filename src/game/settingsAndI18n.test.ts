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
  isValidGameLanguage,
  isValidHordeFrequency,
  sanitizeGameSettings,
  type GameLanguage,
  type HordeFrequency,
} from './settings';

test('Settings sanitization validates booleans, horde frequency, and 5 supported languages', () => {
  assert.deepEqual(sanitizeGameSettings(null), DEFAULT_GAME_SETTINGS);
  assert.equal(DEFAULT_GAME_SETTINGS.bloodFilterEnabled, true);
  assert.equal(DEFAULT_GAME_SETTINGS.hordeFrequency, 'medium');
  assert.deepEqual(
    sanitizeGameSettings({
      vibrationEnabled: false,
      musicEnabled: false,
      sfxEnabled: true,
      bloodFilterEnabled: false,
      hordeFrequency: 'high',
      language: 'de',
    }),
    {
      vibrationEnabled: false,
      musicEnabled: false,
      sfxEnabled: true,
      bloodFilterEnabled: false,
      hordeFrequency: 'high',
      language: 'de',
    }
  );
  // Missing bloodFilterEnabled / hordeFrequency fall back cleanly to defaults
  assert.equal(sanitizeGameSettings({ language: 'en' }).bloodFilterEnabled, true);
  assert.equal(sanitizeGameSettings({ language: 'en' }).hordeFrequency, 'medium');
  // Invalid language or horde frequency falls back cleanly
  assert.equal(
    sanitizeGameSettings({ language: 'xx' as GameLanguage }).language,
    'tr'
  );
  assert.equal(
    sanitizeGameSettings({ hordeFrequency: 'extreme' as HordeFrequency }).hordeFrequency,
    'medium'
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
    assert.ok(dict.hordeFrequencyLabel.length > 0, `hordeFrequencyLabel empty for ${lang}`);
    assert.ok(dict.hordeFrequencyDesc.length > 0, `hordeFrequencyDesc empty for ${lang}`);
    for (const freq of HORDE_FREQUENCIES) {
      assert.ok(dict.hordeFrequencyOptions[freq].length > 0, `hordeFrequencyOptions.${freq} empty for ${lang}`);
      assert.ok(dict.hordeFrequencyHints[freq].length > 0, `hordeFrequencyHints.${freq} empty for ${lang}`);
    }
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

