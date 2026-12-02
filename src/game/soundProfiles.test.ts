import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSpatialAudioMix,
  getHordeAlarmProfile,
  getWeaponAcousticProfile,
  getZombieVocalProfile,
  shouldTriggerAmbientGrowl,
} from './soundProfiles';

test('zombie vocal profiles differentiate pitch, rasp, and formants across archetypes, genders, and moods', () => {
  const maleWalker = getZombieVocalProfile('walker', 'male', 'ambient');
  const femaleWalker = getZombieVocalProfile('walker', 'female', 'ambient');
  const runner = getZombieVocalProfile('runner', 'female', 'aggro');
  const brute = getZombieVocalProfile('brute', 'male', 'ambient');
  const boss = getZombieVocalProfile('boss', 'male', 'aggro');
  const death = getZombieVocalProfile('walker', 'male', 'death');

  assert.ok(femaleWalker.basePitchHz > maleWalker.basePitchHz, 'female zombie voice should sit higher');
  assert.ok(brute.basePitchHz < maleWalker.basePitchHz, 'armored brute growl should be deeper');
  assert.ok(boss.basePitchHz < brute.basePitchHz, 'boss roar should be the deepest');
  assert.ok(runner.basePitchHz > maleWalker.basePitchHz, 'fast runner snarl should be higher and sharper');
  assert.ok(death.endPitchHz < maleWalker.endPitchHz, 'death rattle should drop down in pitch');
  assert.ok(
    maleWalker.formant1Hz < maleWalker.formant2Hz && maleWalker.formant2Hz < maleWalker.formant3Hz,
    'vocal tract formants must be ordered F1 < F2 < F3'
  );
});

test('spatial audio mix pans cleanly left/right and attenuates smoothly to silent beyond range', () => {
  const center = computeSpatialAudioMix(100, 100, 100, 100);
  assert.equal(center.pan, 0);
  assert.equal(center.volume, 1);
  assert.equal(center.audible, true);

  const rightNear = computeSpatialAudioMix(300, 100, 100, 100);
  assert.ok(rightNear.pan > 0.3 && rightNear.pan <= 0.85);
  assert.ok(rightNear.volume > 0.3 && rightNear.volume < 0.8);

  const leftFar = computeSpatialAudioMix(-500, 100, 100, 100);
  assert.ok(leftFar.pan < -0.5 && leftFar.pan >= -0.85);
  assert.ok(leftFar.volume > 0 && leftFar.volume < rightNear.volume);

  const outOfRange = computeSpatialAudioMix(1200, 100, 100, 100, 780);
  assert.equal(outOfRange.audible, false);
  assert.equal(outOfRange.volume, 0);
});

test('weapon acoustic profiles separate heavy shotgun pump-action from crisp marksman rifle', () => {
  const shotgun = getWeaponAcousticProfile('male', 1);
  const rifle = getWeaponAcousticProfile('female', 1);

  assert.equal(shotgun.hasPumpRack, true);
  assert.equal(shotgun.hasBrassPing, false);
  assert.equal(rifle.hasPumpRack, false);
  assert.equal(rifle.hasBrassPing, true);
  assert.ok(rifle.crackFreqHz > shotgun.crackFreqHz, 'marksman rifle crack should be brighter');
  assert.ok(shotgun.blastDurationSec > rifle.blastDurationSec, 'shotgun boom should sustain longer');
});

test('ambient growl throttling prevents spam when few zombies are nearby', () => {
  assert.equal(shouldTriggerAmbientGrowl(5.0, 0, 0.01), false);
  assert.equal(shouldTriggerAmbientGrowl(0.8, 8, 0.01), false);
  assert.equal(shouldTriggerAmbientGrowl(3.2, 2, 0.1), true);
  assert.equal(shouldTriggerAmbientGrowl(3.2, 2, 0.99), false);
});

test('horde alarm profile produces high-tempo tense siren pulses escalating from warning to peak active danger', () => {
  const warning = getHordeAlarmProfile('warning', 0.2, 1);
  const activeLow = getHordeAlarmProfile('active', 0.25, 1);
  const activePeak = getHordeAlarmProfile('active', 0.95, 4);

  assert.ok(warning.bpm >= 145, 'warning alarm should already be high-tempo');
  assert.ok(activeLow.bpm > warning.bpm, 'active horde alarm should accelerate beyond warning tempo');
  assert.ok(activePeak.bpm > activeLow.bpm, 'peak danger + later waves should further accelerate tempo');
  assert.ok(activePeak.pulseIntervalSec < activeLow.pulseIntervalSec);
  assert.ok(activePeak.sirenHighHz > activeLow.sirenHighHz);
  assert.ok(warning.dissonanceRatio > 1.35 && warning.dissonanceRatio < 1.48, 'tritone tension harmonic');
  assert.ok(activePeak.klaxonGain <= 0.2 && activePeak.heartbeatGain <= 0.25, 'safe gain bounds');
});
