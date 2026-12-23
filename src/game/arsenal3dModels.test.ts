import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { OUTFITS_CATALOG, WEAPONS_CATALOG } from './arsenal';
import { WEAPON_ATTACHMENTS, WEAPON_ELEMENTS } from './weaponMods';
import {
  OUTFIT_3D_PROFILES,
  WEAPON_3D_PROFILES,
  buildOutfit3DModel,
  buildWeapon3DModel,
  disposeObject3D,
  getOutfit3DProfile,
  getWeapon3DProfile,
} from './arsenal3dModels';

function countMeshes(root: THREE.Object3D): number {
  let count = 0;
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      count += 1;
    }
  });
  return count;
}

test('all 10 weapons build composite 3D models with distinct silhouettes and dispose cleanly', () => {
  assert.equal(Object.keys(WEAPON_3D_PROFILES).length, WEAPONS_CATALOG.length);

  for (const weapon of WEAPONS_CATALOG) {
    const profile = getWeapon3DProfile(weapon.id);
    assert.equal(profile.kind, 'weapon');
    assert.equal(profile.id, weapon.id);
    assert.ok(profile.defaultCameraDistance >= 2.8 && profile.defaultCameraDistance <= 5.2);

    const model = buildWeapon3DModel({
      weaponId: weapon.id,
      level: 5,
      attachmentId: 'none',
      elementId: 'standard',
      evolved: false,
      isSoftwareGl: true,
    });

    const meshCount = countMeshes(model);
    assert.ok(
      meshCount >= 10,
      `Expected composite 3D weapon "${weapon.id}" to have >= 10 meshes, got ${meshCount}`
    );

    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    assert.ok(size.x > 0.8, `Expected weapon "${weapon.id}" length > 0.8, got ${size.x}`);
    assert.ok(bounds.min.y >= 0, `Expected weapon "${weapon.id}" grounded at y >= 0, got ${bounds.min.y}`);

    disposeObject3D(model);
  }
});

test('weapon attachments, elemental ammo, and legendary evolution visibly augment the 3D weapon model', () => {
  const baseModel = buildWeapon3DModel({
    weaponId: 'wasteland_ak',
    level: 6,
    attachmentId: 'none',
    elementId: 'standard',
    evolved: false,
  });
  const baseMeshes = countMeshes(baseModel);
  disposeObject3D(baseModel);

  for (const att of WEAPON_ATTACHMENTS) {
    if (att.id === 'none') continue;
    const withAtt = buildWeapon3DModel({
      weaponId: 'wasteland_ak',
      level: 6,
      attachmentId: att.id,
      elementId: 'standard',
      evolved: false,
    });
    assert.ok(
      withAtt.getObjectByName(`mod_${att.id}`),
      `Expected attachment group "mod_${att.id}" on 3D weapon`
    );
    assert.ok(countMeshes(withAtt) > baseMeshes, `Expected "${att.id}" to add meshes`);
    disposeObject3D(withAtt);
  }

  for (const el of WEAPON_ELEMENTS) {
    if (el.id === 'standard') continue;
    const withEl = buildWeapon3DModel({
      weaponId: 'scope_sniper',
      level: 10,
      attachmentId: 'none',
      elementId: el.id,
      evolved: false,
    });
    assert.ok(
      withEl.getObjectByName(`mod_element_${el.id}`),
      `Expected elemental group "mod_element_${el.id}" on 3D weapon`
    );
    disposeObject3D(withEl);
  }

  const evolvedModel = buildWeapon3DModel({
    weaponId: 'rotary_launcher',
    level: 12,
    attachmentId: 'heavy_barrel',
    elementId: 'electric',
    evolved: true,
  });
  assert.ok(evolvedModel.getObjectByName('evolution_halo'), 'Expected evolution halo ring on evolved weapon');
  disposeObject3D(evolvedModel);
});

test('all 10 outfits build grounded composite 3D armor figures and dispose cleanly', () => {
  assert.equal(Object.keys(OUTFIT_3D_PROFILES).length, OUTFITS_CATALOG.length);

  for (const outfit of OUTFITS_CATALOG) {
    const profile = getOutfit3DProfile(outfit.id);
    assert.equal(profile.kind, 'outfit');
    assert.equal(profile.id, outfit.id);

    const model = buildOutfit3DModel({
      outfitId: outfit.id,
      level: 7,
      locked: false,
      isSoftwareGl: true,
    });

    const meshCount = countMeshes(model);
    assert.ok(
      meshCount >= 22,
      `Expected composite 3D outfit "${outfit.id}" to have >= 22 meshes, got ${meshCount}`
    );

    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    assert.ok(size.y >= 1.8 && size.y <= 2.4, `Expected outfit "${outfit.id}" height in [1.8, 2.4], got ${size.y}`);
    assert.ok(
      bounds.min.y >= 0 && bounds.min.y <= 0.05,
      `Expected outfit "${outfit.id}" boots grounded near y=0, got ${bounds.min.y}`
    );

    disposeObject3D(model);
  }
});

test('all 15 drivable vehicles build grounded composite 3D models with live turrets and upgrades', async () => {
  const { VEHICLES_CATALOG } = await import('./arsenal');
  const { buildVehicle3DModel, getVehicle3DProfile } = await import('./vehicleAndHunter3dModels');

  assert.equal(VEHICLES_CATALOG.length, 15);
  for (const veh of VEHICLES_CATALOG) {
    const profile = getVehicle3DProfile(veh.variant);
    assert.equal(profile.id, veh.id);
    assert.ok(profile.defaultCameraDistance >= 3.8 && profile.defaultCameraDistance <= 5.5);

    const model = buildVehicle3DModel({
      variant: veh.variant,
      hasTurret: true,
      turretModule: veh.variant % 3 === 0 ? 'minigun' : veh.variant % 3 === 1 ? 'flamer' : 'shock_coil',
      engineLevel: 4,
      armorLevel: 3,
      ramLevel: 5,
      turretLevel: 2,
      isSoftwareGl: true,
    });

    const meshCount = countMeshes(model);
    assert.ok(
      meshCount >= 22,
      `Expected composite 3D vehicle "${veh.id}" to have >= 22 meshes, got ${meshCount}`
    );
    assert.ok(model.getObjectByName('vehicle_turret_group'), `Expected turret group on "${veh.id}"`);
    assert.ok(model.getObjectByName('upgrade_ram_bar'), `Expected ram bar upgrade on "${veh.id}"`);
    assert.ok(model.getObjectByName('upgrade_armor_plates'), `Expected armor upgrade on "${veh.id}"`);

    const bounds = new THREE.Box3().setFromObject(model);
    assert.ok(
      bounds.min.y >= 0 && bounds.min.y <= 0.05,
      `Expected vehicle "${veh.id}" tires grounded near y=0, got ${bounds.min.y}`
    );

    disposeObject3D(model);
  }
});

test('all 6 playable in-game hunters build grounded 3D models with signature weapons and dispose cleanly', async () => {
  const { PLAYABLE_HUNTER_ORDER } = await import('./hunters');
  const { buildHunter3DModel, getHunter3DProfile } = await import('./vehicleAndHunter3dModels');

  assert.equal(PLAYABLE_HUNTER_ORDER.length, 6);
  for (const hunterId of PLAYABLE_HUNTER_ORDER) {
    const profile = getHunter3DProfile(hunterId);
    assert.equal(profile.id, hunterId);

    const model = buildHunter3DModel({
      hunterId,
      totalUpgradeLevel: 16,
      isSoftwareGl: true,
    });

    const meshCount = countMeshes(model);
    assert.ok(
      meshCount >= 24,
      `Expected composite 3D hunter "${hunterId}" to have >= 24 meshes, got ${meshCount}`
    );
    assert.ok(
      model.getObjectByName(`hunter_signature_weapon_${hunterId}`),
      `Expected signature 3D weapon group for hunter "${hunterId}"`
    );
    assert.ok(
      model.getObjectByName('evolution_halo'),
      `Expected rank halo on Lv.16 upgraded hunter "${hunterId}"`
    );

    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    assert.ok(size.y >= 1.8 && size.y <= 2.4, `Expected hunter "${hunterId}" height in [1.8, 2.4], got ${size.y}`);
    assert.ok(
      bounds.min.y >= 0 && bounds.min.y <= 0.05,
      `Expected hunter "${hunterId}" boots grounded near y=0, got ${bounds.min.y}`
    );

    disposeObject3D(model);
  }
});

test('photoSculpt3d selects 1:1 original artwork mode for clean-backdrop items and handles Node safely', async () => {
  const { buildPhotoSculpted3DModel, supportsDefaultPhotoSculpt } = await import('./photoSculpt3d');

  assert.equal(supportsDefaultPhotoSculpt('weapon'), true);
  assert.equal(supportsDefaultPhotoSculpt('outfit'), true);
  assert.equal(supportsDefaultPhotoSculpt('vehicle'), false);
  assert.equal(supportsDefaultPhotoSculpt('hunter', 'male'), false);
  assert.equal(supportsDefaultPhotoSculpt('hunter', 'female'), false);
  assert.equal(supportsDefaultPhotoSculpt('hunter', 'female2'), true);
  assert.equal(supportsDefaultPhotoSculpt('hunter', 'male3'), true);
  assert.equal(supportsDefaultPhotoSculpt('hunter', 'male2'), true);
  assert.equal(supportsDefaultPhotoSculpt('hunter', 'female3'), true);

  // In Node (no DOM canvas/Image), buildPhotoSculpted3DModel safely resolves null without throwing
  const nodeResult = await buildPhotoSculpted3DModel({
    kind: 'weapon',
    weaponId: 'wasteland_ak',
  });
  assert.equal(nodeResult, null);
});


