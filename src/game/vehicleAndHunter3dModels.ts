import * as THREE from 'three';
import { getVehicleModelSpec, VEHICLES_CATALOG } from './arsenal';
import type { Arsenal3DModelProfile } from './arsenal3dModels';
import { HUNTER_DOSSIERS } from './hunters';
import type { HunterId } from './types';
import {
  VEHICLE_TURRET_MODULES,
  type VehicleTurretModuleId,
} from './vehicleTurrets';

export interface Vehicle3DBuildOptions {
  variant: number;
  turretModule?: VehicleTurretModuleId;
  hasTurret?: boolean;
  engineLevel?: number;
  armorLevel?: number;
  ramLevel?: number;
  turretLevel?: number;
  isSoftwareGl?: boolean;
}

export interface Hunter3DBuildOptions {
  hunterId: HunterId;
  totalUpgradeLevel?: number;
  isSoftwareGl?: boolean;
}

export interface Vehicle3DProfile extends Arsenal3DModelProfile {
  kind: 'weapon' | 'outfit';
  variant: number;
  chassisType: 'sedan' | 'van' | 'bus' | 'fire_truck' | 'suv' | 'pickup' | 'apc';
}

interface VehicleVisualConfig {
  chassisType: 'sedan' | 'van' | 'bus' | 'fire_truck' | 'suv' | 'pickup' | 'apc';
  bodyHex: string;
  secondaryHex: string;
  accentHex: string;
  cameraDist: number;
}

const VEHICLE_VISUAL_CONFIGS: Record<string, VehicleVisualConfig> = {
  wreck_sedan: { chassisType: 'sedan', bodyHex: '#4f6273', secondaryHex: '#2f3842', accentHex: '#d99a56', cameraDist: 4.15 },
  yellow_taxi: { chassisType: 'sedan', bodyHex: '#e2b22b', secondaryHex: '#1b1e23', accentHex: '#ffd147', cameraDist: 4.15 },
  police_cruiser: { chassisType: 'sedan', bodyHex: '#1c222b', secondaryHex: '#e8edf2', accentHex: '#4da3ff', cameraDist: 4.15 },
  city_bus: { chassisType: 'bus', bodyHex: '#4b6578', secondaryHex: '#28343d', accentHex: '#66d9c3', cameraDist: 4.9 },
  white_van: { chassisType: 'van', bodyHex: '#dce2e8', secondaryHex: '#2f363e', accentHex: '#b8c4d0', cameraDist: 4.35 },
  orange_camper: { chassisType: 'van', bodyHex: '#d46a2c', secondaryHex: '#efe5d3', accentHex: '#ff9b54', cameraDist: 4.35 },
  beige_sedan: { chassisType: 'sedan', bodyHex: '#baa584', secondaryHex: '#40392f', accentHex: '#e0c79c', cameraDist: 4.15 },
  polis_tr: { chassisType: 'sedan', bodyHex: '#ecf1f6', secondaryHex: '#1c4f94', accentHex: '#4da3ff', cameraDist: 4.15 },
  turret_van: { chassisType: 'van', bodyHex: '#4c5b46', secondaryHex: '#252c24', accentHex: '#8eb87a', cameraDist: 4.4 },
  dark_cargo: { chassisType: 'van', bodyHex: '#252b33', secondaryHex: '#15191f', accentHex: '#94a3b8', cameraDist: 4.35 },
  fire_truck: { chassisType: 'fire_truck', bodyHex: '#c82b23', secondaryHex: '#e8edf2', accentHex: '#ff6457', cameraDist: 4.95 },
  war_suv: { chassisType: 'suv', bodyHex: '#5d523c', secondaryHex: '#26241f', accentHex: '#e6a24c', cameraDist: 4.45 },
  saw_pickup: { chassisType: 'pickup', bodyHex: '#6b4733', secondaryHex: '#2b2522', accentHex: '#ff8a4c', cameraDist: 4.6 },
  war_bus: { chassisType: 'bus', bodyHex: '#3c453a', secondaryHex: '#222621', accentHex: '#ffc461', cameraDist: 5.0 },
  war_apc: { chassisType: 'apc', bodyHex: '#3c4752', secondaryHex: '#20262d', accentHex: '#66d9c3', cameraDist: 4.9 },
};

export function getVehicle3DProfile(variant: number): {
  id: string;
  variant: number;
  chassisType: VehicleVisualConfig['chassisType'];
  defaultCameraDistance: number;
  targetY: number;
  accentHex: string;
} {
  const spec = getVehicleModelSpec(variant);
  const cfg = VEHICLE_VISUAL_CONFIGS[spec.id] ?? VEHICLE_VISUAL_CONFIGS.wreck_sedan;
  return {
    id: spec.id,
    variant: spec.variant,
    chassisType: cfg.chassisType,
    defaultCameraDistance: cfg.cameraDist,
    targetY: cfg.chassisType === 'bus' || cfg.chassisType === 'fire_truck' ? 0.62 : 0.54,
    accentHex: cfg.accentHex,
  };
}

export function getHunter3DProfile(hunterId: HunterId): {
  id: HunterId;
  defaultCameraDistance: number;
  targetY: number;
  accentHex: string;
} {
  const dossier = HUNTER_DOSSIERS[hunterId] ?? HUNTER_DOSSIERS.male;
  return {
    id: dossier.id,
    defaultCameraDistance: hunterId === 'male3' ? 4.3 : 4.1,
    targetY: 1.08,
    accentHex: dossier.accentHex,
  };
}

// ============================================================================
// Shared Mesh & Procedural Surface Helpers (Node-Safe & Browser-Safe)
// ============================================================================

function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  name?: string
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function createPaintTexture(isSoftwareGl: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#d4d8dd';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle metallic paint flake & battle-worn grime streaks
  for (let i = 0; i < 160; i++) {
    const x = (i * 47) % 256;
    const y = (i * 83) % 256;
    const w = 8 + (i % 24);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,24,28,0.08)';
    ctx.fillRect(x, y, w, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = isSoftwareGl ? 1 : 4;
  return tex;
}

// ============================================================================
// 1. PROCEDURAL 3D VEHICLE BUILDER (ALL 15 VEHICLES + TURRETS + UPGRADES)
// ============================================================================

export function buildVehicle3DModel(options: Vehicle3DBuildOptions): THREE.Group {
  const spec = getVehicleModelSpec(options.variant);
  const cfg = VEHICLE_VISUAL_CONFIGS[spec.id] ?? VEHICLE_VISUAL_CONFIGS.wreck_sedan;
  const engineLv = Math.max(0, options.engineLevel ?? 0);
  const armorLv = Math.max(0, options.armorLevel ?? 0);
  const ramLv = Math.max(0, options.ramLevel ?? 0);
  const turretLv = Math.max(0, options.turretLevel ?? 0);
  const showTurret = options.hasTurret ?? (spec.hasTurret || turretLv > 0);
  const turretMod = options.turretModule ?? 'minigun';

  const root = new THREE.Group();
  root.name = `vehicle_root_${spec.id}`;
  const body = new THREE.Group();
  body.name = `vehicle_body_${spec.id}`;
  root.add(body);

  const paintTex = createPaintTexture(Boolean(options.isSoftwareGl));

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.bodyHex),
    map: paintTex,
    metalness: spec.isArmored ? 0.58 : 0.42,
    roughness: spec.isArmored ? 0.48 : 0.34,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.secondaryHex),
    map: paintTex,
    metalness: 0.38,
    roughness: 0.44,
  });

  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#252b33'),
    metalness: 0.82,
    roughness: 0.4,
  });

  const steelBrightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9aa6b4'),
    metalness: 0.9,
    roughness: 0.25,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#192430'),
    metalness: 0.85,
    roughness: 0.14,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#16181c'),
    metalness: 0.05,
    roughness: 0.9,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8e9aa8'),
    metalness: 0.88,
    roughness: 0.28,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff1c7'),
    emissive: new THREE.Color('#ffd97d'),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ff4d42'),
    emissive: new THREE.Color('#ff3b30'),
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  const blueSirenMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b9eff'),
    emissive: new THREE.Color('#2288ff'),
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.accentHex),
    metalness: 0.65,
    roughness: 0.32,
  });

  // Wheel helper (axis along Z, tire outer radius = r, width = w)
  const addWheel = (x: number, y: number, z: number, r: number, w: number, name?: string) => {
    const wg = new THREE.Group();
    if (name) wg.name = name;
    wg.position.set(x, y, z);
    addMesh(wg, new THREE.CylinderGeometry(r, r, w, 18), tireMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
    addMesh(wg, new THREE.CylinderGeometry(r * 0.58, r * 0.58, w + 0.02, 14), rimMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
    addMesh(wg, new THREE.CylinderGeometry(r * 0.24, r * 0.24, w + 0.035, 10), steelDarkMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
    body.add(wg);
  };

  let frontX = 1.05;
  let rearX = -1.05;
  let halfW = 0.46;
  let roofY = 0.86;
  let turretX = 0.0;
  let hoodX = 0.68;
  let hoodY = 0.56;
  let chassisBaseY = 0.24;

  // --- Chassis Construction by Vehicle Archetype ---
  if (cfg.chassisType === 'sedan') {
    frontX = 1.08;
    rearX = -1.06;
    halfW = 0.46;
    roofY = 0.86;
    turretX = -0.05;
    hoodX = 0.68;
    hoodY = 0.55;
    chassisBaseY = 0.24;

    // 4 Sedan wheels
    for (const wx of [0.68, -0.66]) {
      for (const side of [-1, 1]) {
        addWheel(wx, 0.2, side * (halfW + 0.01), 0.2, 0.14);
      }
    }
    // Lower chassis & fenders
    addMesh(body, new THREE.BoxGeometry(2.14, 0.28, halfW * 2), bodyMat, [0, 0.36, 0], [0, 0, 0], 'lower_body');
    addMesh(body, new THREE.BoxGeometry(2.18, 0.09, halfW * 2.04), steelDarkMat, [0, 0.2, 0], [0, 0, 0], 'underbody');
    // Hood & trunk sculpting
    addMesh(body, new THREE.BoxGeometry(0.74, 0.12, halfW * 1.92), bodyMat, [0.66, 0.51, 0], [0, 0, -0.04], 'hood');
    addMesh(body, new THREE.BoxGeometry(0.56, 0.11, halfW * 1.92), bodyMat, [-0.74, 0.52, 0], [0, 0, 0.03], 'trunk');
    // Cabin greenhouse + roof
    const cabinMat = spec.id === 'police_cruiser' ? secondaryMat : bodyMat;
    addMesh(body, new THREE.BoxGeometry(1.04, 0.34, halfW * 1.76), cabinMat, [-0.06, 0.69, 0], [0, 0, 0], 'cabin');
    // Tinted windshield, rear glass, side windows
    addMesh(body, new THREE.BoxGeometry(0.08, 0.3, halfW * 1.62), glassMat, [0.46, 0.68, 0], [0, 0, 0.32], 'windshield');
    addMesh(body, new THREE.BoxGeometry(0.08, 0.28, halfW * 1.62), glassMat, [-0.58, 0.68, 0], [0, 0, -0.35], 'rear_glass');
    addMesh(body, new THREE.BoxGeometry(0.86, 0.23, halfW * 1.8), glassMat, [-0.06, 0.69, 0], [0, 0, 0], 'side_windows');

    // Vehicle-specific sedan trim
    if (spec.id === 'yellow_taxi') {
      addMesh(body, new THREE.BoxGeometry(0.24, 0.1, 0.34), headlightMat, [0.02, 0.91, 0], [0, 0, 0], 'taxi_sign');
      addMesh(body, new THREE.BoxGeometry(2.04, 0.06, halfW * 2.03), secondaryMat, [0, 0.36, 0], [0, 0, 0], 'taxi_stripe');
    } else if (spec.id === 'police_cruiser' || spec.id === 'polis_tr') {
      // Police side stripe / door contrast
      if (spec.id === 'polis_tr') {
        addMesh(body, new THREE.BoxGeometry(2.1, 0.1, halfW * 2.04), secondaryMat, [0, 0.37, 0]);
        addMesh(body, new THREE.BoxGeometry(0.68, 0.04, halfW * 1.3), secondaryMat, [0.68, 0.58, 0]);
      } else {
        addMesh(body, new THREE.BoxGeometry(0.92, 0.26, halfW * 2.04), secondaryMat, [-0.04, 0.37, 0]);
      }
      // Red/Blue glowing emergency lightbar
      addMesh(body, new THREE.BoxGeometry(0.14, 0.08, 0.62), steelDarkMat, [0.04, 0.89, 0]);
      addMesh(body, new THREE.BoxGeometry(0.12, 0.09, 0.26), taillightMat, [0.04, 0.91, -0.18], [0, 0, 0], 'siren_red');
      addMesh(body, new THREE.BoxGeometry(0.12, 0.09, 0.26), blueSirenMat, [0.04, 0.91, 0.18], [0, 0, 0], 'siren_blue');
      // Police steel push bumper
      addMesh(body, new THREE.BoxGeometry(0.12, 0.28, 0.58), steelDarkMat, [1.14, 0.36, 0], [0, 0, 0], 'push_bar');
    } else if (spec.id === 'beige_sedan') {
      addMesh(body, new THREE.BoxGeometry(0.14, 0.06, halfW * 1.84), secondaryMat, [-1.0, 0.62, 0], [0, 0, 0.12], 'spoiler');
    } else if (spec.id === 'wreck_sedan') {
      addMesh(body, new THREE.BoxGeometry(0.42, 0.06, 0.44), steelDarkMat, [0.66, 0.59, 0], [0, 0, 0], 'hood_scoop');
      addMesh(body, new THREE.BoxGeometry(0.12, 0.22, 0.66), steelBrightMat, [1.13, 0.34, 0]);
    }
  } else if (cfg.chassisType === 'van') {
    frontX = 1.12;
    rearX = -1.12;
    halfW = 0.5;
    roofY = 1.04;
    turretX = -0.1;
    hoodX = 0.82;
    hoodY = 0.62;
    chassisBaseY = 0.26;

    for (const wx of [0.7, -0.7]) {
      for (const side of [-1, 1]) {
        addWheel(wx, 0.22, side * (halfW + 0.01), 0.22, 0.16);
      }
    }
    // High-roof box van body
    addMesh(body, new THREE.BoxGeometry(2.2, 0.78, halfW * 2), bodyMat, [-0.04, 0.64, 0], [0, 0, 0], 'van_body');
    addMesh(body, new THREE.BoxGeometry(0.46, 0.42, halfW * 1.96), bodyMat, [0.92, 0.46, 0], [0, 0, 0], 'van_nose');
    addMesh(body, new THREE.BoxGeometry(2.28, 0.1, halfW * 2.04), steelDarkMat, [0, 0.22, 0]);
    // Front windshield & side cab windows
    addMesh(body, new THREE.BoxGeometry(0.1, 0.36, halfW * 1.78), glassMat, [0.92, 0.82, 0], [0, 0, 0.26], 'windshield');
    addMesh(body, new THREE.BoxGeometry(0.56, 0.28, halfW * 2.04), glassMat, [0.6, 0.8, 0]);

    if (spec.id === 'orange_camper') {
      // Cream camper pop-top roof + luggage rack + rear spare tire
      addMesh(body, new THREE.BoxGeometry(1.78, 0.14, halfW * 1.88), secondaryMat, [-0.14, 1.08, 0], [0, 0, 0], 'camper_top');
      addMesh(body, new THREE.BoxGeometry(0.86, 0.08, halfW * 1.5), steelBrightMat, [-0.48, 1.19, 0], [0, 0, 0], 'roof_rack');
      addMesh(body, new THREE.BoxGeometry(2.14, 0.12, halfW * 2.04), secondaryMat, [-0.04, 0.46, 0]);
      addMesh(body, new THREE.CylinderGeometry(0.21, 0.21, 0.14, 16), tireMat, [-1.2, 0.56, 0], [0, 0, Math.PI / 2], 'spare_tire');
    } else if (spec.id === 'white_van') {
      addMesh(body, new THREE.BoxGeometry(1.56, 0.06, 0.06), steelBrightMat, [-0.22, 1.08, 0.42]);
      addMesh(body, new THREE.BoxGeometry(1.56, 0.06, 0.06), steelBrightMat, [-0.22, 1.08, -0.42]);
    } else if (spec.id === 'turret_van' || spec.id === 'dark_cargo') {
      // Welded armored side plates & window louver slats
      addMesh(body, new THREE.BoxGeometry(1.64, 0.4, halfW * 2.08), secondaryMat, [-0.28, 0.52, 0], [0, 0, 0], 'armor_skirts');
      addMesh(body, new THREE.BoxGeometry(0.14, 0.32, halfW * 1.72), steelDarkMat, [1.18, 0.36, 0]);
    }
  } else if (cfg.chassisType === 'bus' || cfg.chassisType === 'fire_truck') {
    frontX = 1.32;
    rearX = -1.32;
    halfW = 0.54;
    roofY = cfg.chassisType === 'fire_truck' ? 1.04 : 1.12;
    turretX = 0.0;
    hoodX = 1.04;
    hoodY = 0.72;
    chassisBaseY = 0.28;

    for (const wx of [0.84, -0.82]) {
      for (const side of [-1, 1]) {
        addWheel(wx, 0.25, side * (halfW + 0.02), 0.25, 0.18);
      }
    }

    if (cfg.chassisType === 'fire_truck') {
      // Heavy Fire Engine Cab + Equipment Body + Chrome Pump Panels + Roof Extension Ladder!
      addMesh(body, new THREE.BoxGeometry(0.84, 0.82, halfW * 2), bodyMat, [0.88, 0.66, 0], [0, 0, 0], 'fire_cab');
      addMesh(body, new THREE.BoxGeometry(1.74, 0.72, halfW * 1.98), bodyMat, [-0.42, 0.62, 0], [0, 0, 0], 'fire_body');
      addMesh(body, new THREE.BoxGeometry(2.64, 0.12, halfW * 2.06), steelBrightMat, [0, 0.25, 0]);
      // Side reflective white stripe + silver pump shutters
      addMesh(body, new THREE.BoxGeometry(2.58, 0.09, halfW * 2.04), secondaryMat, [0, 0.46, 0]);
      addMesh(body, new THREE.BoxGeometry(0.46, 0.42, halfW * 2.06), steelBrightMat, [-0.15, 0.62, 0], [0, 0, 0], 'pump_panel');
      addMesh(body, new THREE.BoxGeometry(0.46, 0.42, halfW * 2.06), steelBrightMat, [-0.82, 0.62, 0]);
      // Windshield + Emergency Red Beacon Bar
      addMesh(body, new THREE.BoxGeometry(0.08, 0.38, halfW * 1.82), glassMat, [1.29, 0.84, 0]);
      addMesh(body, new THREE.BoxGeometry(0.14, 0.1, 0.84), taillightMat, [1.02, 1.12, 0], [0, 0, 0], 'fire_beacon');
      // Sculpted silver aluminum roof extension ladder
      addMesh(body, new THREE.BoxGeometry(1.94, 0.06, 0.06), steelBrightMat, [-0.3, 1.06, 0.2], [0, 0, 0.04], 'ladder_rail_l');
      addMesh(body, new THREE.BoxGeometry(1.94, 0.06, 0.06), steelBrightMat, [-0.3, 1.06, -0.2], [0, 0, 0.04], 'ladder_rail_r');
      for (let i = 0; i < 8; i++) {
        addMesh(body, new THREE.BoxGeometry(0.04, 0.04, 0.38), steelBrightMat, [-1.12 + i * 0.24, 1.03 + i * 0.01, 0]);
      }
    } else {
      // City Bus or Armored War Bus
      addMesh(body, new THREE.BoxGeometry(2.62, 0.86, halfW * 2), bodyMat, [0, 0.69, 0], [0, 0, 0], 'bus_hull');
      addMesh(body, new THREE.BoxGeometry(2.68, 0.12, halfW * 2.06), steelDarkMat, [0, 0.25, 0]);
      // Panoramic windows
      addMesh(body, new THREE.BoxGeometry(0.08, 0.44, halfW * 1.84), glassMat, [1.3, 0.84, 0], [0, 0, 0.08], 'windshield');
      for (let i = 0; i < 5; i++) {
        addMesh(body, new THREE.BoxGeometry(0.38, 0.34, halfW * 2.04), glassMat, [-0.94 + i * 0.47, 0.84, 0]);
      }
      // Roof AC pods
      addMesh(body, new THREE.BoxGeometry(0.56, 0.12, 0.64), secondaryMat, [0.46, 1.18, 0]);
      addMesh(body, new THREE.BoxGeometry(0.56, 0.12, 0.64), secondaryMat, [-0.52, 1.18, 0]);

      if (spec.id === 'city_bus') {
        addMesh(body, new THREE.BoxGeometry(2.58, 0.11, halfW * 2.04), accentMat, [0, 0.48, 0]);
      } else {
        // War Bus: armored window grates + twin smokestacks + colossal angled steel V-plow ram!
        for (let i = 0; i < 5; i++) {
          addMesh(body, new THREE.BoxGeometry(0.4, 0.05, halfW * 2.1), steelBrightMat, [-0.94 + i * 0.47, 0.84, 0]);
        }
        addMesh(body, new THREE.CylinderGeometry(0.05, 0.05, 0.9, 10), steelBrightMat, [-0.9, 0.92, halfW + 0.05], [0, 0, 0], 'stack_l');
        addMesh(body, new THREE.CylinderGeometry(0.05, 0.05, 0.9, 10), steelBrightMat, [-0.9, 0.92, -(halfW + 0.05)], [0, 0, 0], 'stack_r');
        // Angled steel V-plow ram
        addMesh(body, new THREE.BoxGeometry(0.42, 0.5, 0.68), steelDarkMat, [1.48, 0.38, 0.28], [0, -0.45, 0.25], 'vplow_l');
        addMesh(body, new THREE.BoxGeometry(0.42, 0.5, 0.68), steelDarkMat, [1.48, 0.38, -0.28], [0, 0.45, 0.25], 'vplow_r');
        addMesh(body, new THREE.BoxGeometry(0.14, 0.52, 0.14), accentMat, [1.66, 0.38, 0], [0, 0, 0.25], 'vplow_spine');
      }
    }
  } else if (cfg.chassisType === 'suv' || cfg.chassisType === 'pickup') {
    frontX = 1.18;
    rearX = -1.14;
    halfW = 0.52;
    roofY = 1.02;
    turretX = cfg.chassisType === 'pickup' ? -0.52 : -0.14;
    hoodX = 0.78;
    hoodY = 0.66;
    chassisBaseY = 0.32;

    // Lifted oversized rugged off-road wheels
    for (const wx of [0.74, -0.72]) {
      for (const side of [-1, 1]) {
        addWheel(wx, 0.26, side * (halfW + 0.04), 0.26, 0.2);
      }
    }
    // High-clearance chassis frame + fenders
    addMesh(body, new THREE.BoxGeometry(2.26, 0.3, halfW * 2), bodyMat, [0, 0.46, 0], [0, 0, 0], 'lower_hull');
    addMesh(body, new THREE.BoxGeometry(2.3, 0.1, halfW * 1.94), steelDarkMat, [0, 0.3, 0]);
    addMesh(body, new THREE.BoxGeometry(0.76, 0.16, halfW * 1.9), bodyMat, [0.74, 0.64, 0], [0, 0, -0.04], 'hood');

    if (cfg.chassisType === 'suv') {
      // Lifted Armored 4x4 SUV + External Roll Cage + Front Ram Spikes + Spare Wheel
      addMesh(body, new THREE.BoxGeometry(1.26, 0.42, halfW * 1.84), bodyMat, [-0.32, 0.81, 0], [0, 0, 0], 'suv_cabin');
      addMesh(body, new THREE.BoxGeometry(0.08, 0.36, halfW * 1.66), glassMat, [0.33, 0.8, 0], [0, 0, 0.22]);
      addMesh(body, new THREE.BoxGeometry(1.12, 0.28, halfW * 1.88), glassMat, [-0.32, 0.81, 0]);
      // External roof rollbar rails
      addMesh(body, new THREE.CylinderGeometry(0.032, 0.032, 1.32, 8), steelBrightMat, [-0.32, 1.05, 0.44], [0, 0, Math.PI / 2]);
      addMesh(body, new THREE.CylinderGeometry(0.032, 0.032, 1.32, 8), steelBrightMat, [-0.32, 1.05, -0.44], [0, 0, Math.PI / 2]);
      // 5 front steel ram spikes!
      addMesh(body, new THREE.BoxGeometry(0.14, 0.22, halfW * 2.04), steelDarkMat, [1.2, 0.44, 0]);
      for (let i = -2; i <= 2; i++) {
        addMesh(body, new THREE.ConeGeometry(0.052, 0.26, 8), steelBrightMat, [1.38, 0.44, i * 0.2], [0, 0, -Math.PI / 2], `suv_spike_${i}`);
      }
      addMesh(body, new THREE.CylinderGeometry(0.24, 0.24, 0.18, 16), tireMat, [-1.22, 0.64, 0], [0, 0, Math.PI / 2], 'rear_spare');
    } else {
      // Sawblade Pickup: Cab + Open Bed + Rollbar + Signature Twin Front Circular Sawblades!
      addMesh(body, new THREE.BoxGeometry(0.76, 0.42, halfW * 1.86), bodyMat, [0.06, 0.81, 0], [0, 0, 0], 'pickup_cab');
      addMesh(body, new THREE.BoxGeometry(0.08, 0.36, halfW * 1.7), glassMat, [0.46, 0.8, 0], [0, 0, 0.22]);
      addMesh(body, new THREE.BoxGeometry(0.62, 0.28, halfW * 1.9), glassMat, [0.06, 0.81, 0]);
      // Open flatbed side rails + rollbar + twin floodlights
      addMesh(body, new THREE.BoxGeometry(0.84, 0.22, 0.1), secondaryMat, [-0.72, 0.66, halfW - 0.05]);
      addMesh(body, new THREE.BoxGeometry(0.84, 0.22, 0.1), secondaryMat, [-0.72, 0.66, -(halfW - 0.05)]);
      addMesh(body, new THREE.BoxGeometry(0.1, 0.22, halfW * 1.9), secondaryMat, [-1.1, 0.66, 0]);
      addMesh(body, new THREE.CylinderGeometry(0.036, 0.036, 0.46, 8), steelBrightMat, [-0.36, 0.82, 0.42]);
      addMesh(body, new THREE.CylinderGeometry(0.036, 0.036, 0.46, 8), steelBrightMat, [-0.36, 0.82, -0.42]);
      addMesh(body, new THREE.CylinderGeometry(0.036, 0.036, 0.88, 8), steelBrightMat, [-0.36, 1.04, 0], [Math.PI / 2, 0, 0]);
      // Twin Front Circular Sawblades mounted on hydraulic arms!
      for (const side of [-1, 1]) {
        addMesh(body, new THREE.BoxGeometry(0.46, 0.08, 0.08), steelDarkMat, [1.32, 0.38, side * 0.32]);
        addMesh(body, new THREE.CylinderGeometry(0.28, 0.28, 0.032, 20), steelBrightMat, [1.56, 0.38, side * 0.32], [0, 0, 0], `sawblade_${side}`);
        addMesh(body, new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), accentMat, [1.56, 0.38, side * 0.32]);
        for (let t = 0; t < 8; t++) {
          const ang = (t / 8) * Math.PI * 2;
          addMesh(
            body,
            new THREE.ConeGeometry(0.04, 0.09, 4),
            steelBrightMat,
            [1.56 + Math.cos(ang) * 0.29, 0.38, side * 0.32 + Math.sin(ang) * 0.29],
            [0, -ang, -Math.PI / 2]
          );
        }
      }
    }
  } else {
    // 6x6 Armored War APC (3 axles = 6 massive military wheels + sloped glacis armor hull!)
    frontX = 1.3;
    rearX = -1.28;
    halfW = 0.56;
    roofY = 1.04;
    turretX = 0.14;
    hoodX = 0.92;
    hoodY = 0.78;
    chassisBaseY = 0.32;

    for (const wx of [0.84, 0.0, -0.84]) {
      for (const side of [-1, 1]) {
        addWheel(wx, 0.27, side * (halfW + 0.04), 0.27, 0.22, `apc_wheel_${wx}_${side}`);
      }
    }
    // Heavy angular military APC hull
    addMesh(body, new THREE.BoxGeometry(2.38, 0.52, halfW * 2.02), bodyMat, [-0.04, 0.62, 0], [0, 0, 0], 'apc_main_hull');
    addMesh(body, new THREE.BoxGeometry(1.94, 0.24, halfW * 1.72), bodyMat, [-0.14, 0.94, 0], [0, 0, 0], 'apc_upper_deck');
    // Sloped armored glacis front plate
    addMesh(body, new THREE.BoxGeometry(0.68, 0.44, halfW * 1.92), bodyMat, [1.06, 0.64, 0], [0, 0, -0.48], 'apc_glacis');
    // Armored slit viewports + reactive armor bricks along flanks
    addMesh(body, new THREE.BoxGeometry(0.1, 0.11, 0.3), glassMat, [0.92, 0.89, 0.22]);
    addMesh(body, new THREE.BoxGeometry(0.1, 0.11, 0.3), glassMat, [0.92, 0.89, -0.22]);
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        addMesh(body, new THREE.BoxGeometry(0.42, 0.22, 0.08), secondaryMat, [-0.74 + i * 0.48, 0.64, side * (halfW + 0.04)]);
      }
    }
    // Rear exhaust louvers + commander hatch
    addMesh(body, new THREE.CylinderGeometry(0.22, 0.24, 0.08, 14), secondaryMat, [-0.66, 1.08, 0]);
    addMesh(body, new THREE.BoxGeometry(0.14, 0.24, 0.72), steelBrightMat, [-1.26, 0.66, 0]);
  }

  // --- Shared Headlights, Taillights, Bumpers & Exhausts ---
  addMesh(body, new THREE.BoxGeometry(0.07, 0.11, 0.2), headlightMat, [frontX + 0.01, chassisBaseY + 0.22, halfW * 0.64], [0, 0, 0], 'headlight_l');
  addMesh(body, new THREE.BoxGeometry(0.07, 0.11, 0.2), headlightMat, [frontX + 0.01, chassisBaseY + 0.22, -halfW * 0.64], [0, 0, 0], 'headlight_r');
  addMesh(body, new THREE.BoxGeometry(0.07, 0.11, 0.2), taillightMat, [rearX - 0.01, chassisBaseY + 0.24, halfW * 0.64], [0, 0, 0], 'taillight_l');
  addMesh(body, new THREE.BoxGeometry(0.07, 0.11, 0.2), taillightMat, [rearX - 0.01, chassisBaseY + 0.24, -halfW * 0.64], [0, 0, 0], 'taillight_r');

  // --- Live Garage Upgrade Visuals ---
  if (engineLv >= 1) {
    // Chrome supercharger hood intake + glowing nitro exhaust tips
    const nitroMat = new THREE.MeshStandardMaterial({
      color: engineLv >= 6 ? '#7be8ff' : '#ffc461',
      emissive: engineLv >= 6 ? '#7be8ff' : '#ff9830',
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    addMesh(body, new THREE.BoxGeometry(0.32, 0.14, 0.28), steelBrightMat, [hoodX, hoodY + 0.08, 0], [0, 0, 0], 'upgrade_engine_blower');
    addMesh(body, new THREE.CylinderGeometry(0.055, 0.055, 0.2, 10), nitroMat, [rearX - 0.08, chassisBaseY + 0.05, 0.24], [0, 0, Math.PI / 2], 'upgrade_nitro_l');
    addMesh(body, new THREE.CylinderGeometry(0.055, 0.055, 0.2, 10), nitroMat, [rearX - 0.08, chassisBaseY + 0.05, -0.24], [0, 0, Math.PI / 2], 'upgrade_nitro_r');
  }

  if (ramLv >= 1) {
    // Bolted front ram bar with reinforced steel spikes
    const ramGroup = new THREE.Group();
    ramGroup.name = 'upgrade_ram_bar';
    const ramX = spec.id === 'saw_pickup' ? frontX + 0.04 : frontX + 0.12;
    addMesh(ramGroup, new THREE.BoxGeometry(0.14, 0.24, halfW * 2.15), steelDarkMat, [ramX, chassisBaseY + 0.16, 0]);
    const spikeCount = ramLv >= 5 ? 5 : 3;
    for (let i = 0; i < spikeCount; i++) {
      const t = (i / (spikeCount - 1)) * 2 - 1;
      addMesh(ramGroup, new THREE.ConeGeometry(0.05, 0.24, 8), steelBrightMat, [ramX + 0.16, chassisBaseY + 0.16, t * halfW * 0.85], [0, 0, -Math.PI / 2]);
    }
    body.add(ramGroup);
  }

  if (armorLv >= 1) {
    // Reactive steel side armor plating + windshield protection bars
    const armorGroup = new THREE.Group();
    armorGroup.name = 'upgrade_armor_plates';
    for (const side of [-1, 1]) {
      addMesh(armorGroup, new THREE.BoxGeometry(1.36, 0.22, 0.07), steelDarkMat, [0, chassisBaseY + 0.18, side * (halfW + 0.04)]);
      addMesh(armorGroup, new THREE.BoxGeometry(1.26, 0.05, 0.085), accentMat, [0, chassisBaseY + 0.26, side * (halfW + 0.04)]);
    }
    body.add(armorGroup);
  }

  // --- Live 360° Roof-Mounted Turret Module ---
  if (showTurret) {
    const turretSpec = VEHICLE_TURRET_MODULES[turretMod] ?? VEHICLE_TURRET_MODULES.minigun;
    const turretAccentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(turretSpec.accentHex),
      emissive: new THREE.Color(turretSpec.accentHex),
      emissiveIntensity: turretMod === 'minigun' ? 0.35 : 1.35,
      metalness: 0.6,
      roughness: 0.25,
    });

    const turretGroup = new THREE.Group();
    turretGroup.name = 'vehicle_turret_group';
    turretGroup.position.set(turretX, roofY + 0.02, 0);

    // Armored 360° swivel turret ring + pedestal
    addMesh(turretGroup, new THREE.CylinderGeometry(0.24, 0.28, 0.1, 18), steelDarkMat, [0, 0.05, 0]);
    addMesh(turretGroup, new THREE.CylinderGeometry(0.18, 0.2, 0.12, 16), steelBrightMat, [0, 0.15, 0]);

    if (turretMod === 'minigun') {
      // 6-barrel rotary gatling cluster + side ammo drum
      addMesh(turretGroup, new THREE.BoxGeometry(0.32, 0.2, 0.24), steelDarkMat, [-0.04, 0.28, 0]);
      addMesh(turretGroup, new THREE.CylinderGeometry(0.11, 0.11, 0.16, 14), turretAccentMat, [-0.04, 0.26, 0.19], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        addMesh(
          turretGroup,
          new THREE.CylinderGeometry(0.018, 0.018, 0.64, 8),
          steelBrightMat,
          [0.42, 0.28 + Math.cos(ang) * 0.052, Math.sin(ang) * 0.052],
          [0, 0, -Math.PI / 2]
        );
      }
      addMesh(turretGroup, new THREE.CylinderGeometry(0.075, 0.075, 0.05, 14), turretAccentMat, [0.58, 0.28, 0], [0, 0, -Math.PI / 2]);
    } else if (turretMod === 'flamer') {
      // Twin pressurized napalm tanks + heavy flamethrower barrel + glowing ember igniter
      addMesh(turretGroup, new THREE.BoxGeometry(0.34, 0.18, 0.22), steelDarkMat, [0, 0.26, 0]);
      addMesh(turretGroup, new THREE.CylinderGeometry(0.085, 0.085, 0.36, 14), turretAccentMat, [-0.06, 0.3, 0.16], [0, 0, Math.PI / 2]);
      addMesh(turretGroup, new THREE.CylinderGeometry(0.085, 0.085, 0.36, 14), turretAccentMat, [-0.06, 0.3, -0.16], [0, 0, Math.PI / 2]);
      addMesh(turretGroup, new THREE.CylinderGeometry(0.065, 0.075, 0.56, 14), steelBrightMat, [0.36, 0.27, 0], [0, 0, -Math.PI / 2]);
      addMesh(turretGroup, new THREE.SphereGeometry(0.065, 12, 12), turretAccentMat, [0.66, 0.27, 0]);
    } else {
      // Tesla Shock Coil: towering copper spire + 3 glowing cyan torus coils + radiant plasma orb
      addMesh(turretGroup, new THREE.CylinderGeometry(0.08, 0.12, 0.44, 14), steelBrightMat, [0, 0.38, 0]);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18 - i * 0.025, 0.022, 10, 22), turretAccentMat);
        ring.position.set(0, 0.28 + i * 0.12, 0);
        ring.rotation.x = Math.PI / 2;
        turretGroup.add(ring);
      }
      addMesh(turretGroup, new THREE.SphereGeometry(0.12, 16, 16), turretAccentMat, [0, 0.66, 0], [0, 0, 0], 'tesla_orb');
    }

    body.add(turretGroup);
  }

  // Center horizontally and seat wheels cleanly onto turntable y = 0.01
  const bounds = new THREE.Box3().setFromObject(body);
  const center = bounds.getCenter(new THREE.Vector3());
  body.position.x = -center.x;
  body.position.z = -center.z;
  body.position.y = 0.01 - bounds.min.y;

  return root;
}

// ============================================================================
// 2. PROCEDURAL 3D PLAYABLE IN-GAME CHARACTER (HUNTER) BUILDER (ALL 6 HUNTERS)
// ============================================================================

export function buildHunter3DModel(options: Hunter3DBuildOptions): THREE.Group {
  const dossier = HUNTER_DOSSIERS[options.hunterId] ?? HUNTER_DOSSIERS.male;
  const totalLv = Math.max(0, options.totalUpgradeLevel ?? 0);
  const lvFrac = Math.min(1, totalLv / 40);

  const root = new THREE.Group();
  root.name = `hunter_root_${dossier.id}`;
  const figure = new THREE.Group();
  figure.name = `hunter_figure_${dossier.id}`;
  root.add(figure);

  const isFemale =
    dossier.id === 'female' || dossier.id === 'female2' || dossier.id === 'female3';
  const isHeavy = dossier.id === 'male3';

  const torsoW = isHeavy ? 0.58 : isFemale ? 0.44 : 0.52;
  const shoulderX = isHeavy ? 0.39 : isFemale ? 0.3 : 0.35;
  const hipX = isHeavy ? 0.165 : isFemale ? 0.13 : 0.145;

  const paintTex = createPaintTexture(Boolean(options.isSoftwareGl));
  const accentColor = new THREE.Color(dossier.accentHex);

  const skinHex =
    dossier.id === 'female'
      ? '#dfb18f'
      : dossier.id === 'female2'
        ? '#d9a784'
        : dossier.id === 'female3'
          ? '#d6a078'
          : dossier.id === 'male3'
            ? '#c68d67'
            : '#d29c76';

  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinHex),
    metalness: 0.02,
    roughness: 0.72,
  });

  const hairHex =
    dossier.id === 'female3'
      ? '#3d2219'
      : dossier.id === 'male3'
        ? '#262321'
        : dossier.id === 'male2'
          ? '#2a241e'
          : '#1c1b1d';

  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hairHex),
    metalness: 0.06,
    roughness: 0.78,
  });

  const jacketHex =
    dossier.id === 'male'
      ? '#2d3540'
      : dossier.id === 'female'
        ? '#1f2830'
        : dossier.id === 'female2'
          ? '#2a3746'
          : dossier.id === 'male3'
            ? '#3d2c23'
            : dossier.id === 'male2'
              ? '#445238'
              : '#4a2527';

  const jacketMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(jacketHex),
    map: paintTex,
    metalness: 0.12,
    roughness: 0.76,
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(dossier.id === 'male2' ? '#3b3c31' : '#22272f'),
    metalness: 0.06,
    roughness: 0.84,
  });

  const armorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4d5866'),
    map: paintTex,
    metalness: Math.min(0.92, 0.76 + lvFrac * 0.14),
    roughness: Math.max(0.22, 0.38 - lvFrac * 0.12),
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.55,
    roughness: 0.36,
    emissive: totalLv >= 16 ? accentColor : new THREE.Color('#000000'),
    emissiveIntensity: totalLv >= 16 ? 0.22 : 0,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#342318'),
    metalness: 0.08,
    roughness: 0.7,
  });

  const gunMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#363e48'),
    metalness: 0.88,
    roughness: 0.3,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#7a4828'),
    metalness: 0.05,
    roughness: 0.72,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // --- Boots, Legs, Pelvis & Belt ---
  for (const side of [-1, 1]) {
    addMesh(figure, new THREE.BoxGeometry(0.145, 0.14, 0.27), leatherMat, [side * hipX, 0.07, 0.04], [0, side * -0.06, 0], `boot_${side}`);
    addMesh(figure, new THREE.CylinderGeometry(0.076, 0.066, 0.42, 12), pantsMat, [side * hipX, 0.34, 0]);
    addMesh(figure, new THREE.BoxGeometry(0.11, 0.11, 0.07), armorMat, [side * hipX, 0.55, 0.07]);
    addMesh(figure, new THREE.CylinderGeometry(isFemale ? 0.094 : 0.106, 0.082, 0.42, 12), pantsMat, [side * hipX, 0.78, 0]);
  }
  addMesh(figure, new THREE.BoxGeometry(torsoW * 0.86, 0.18, 0.25), pantsMat, [0, 0.99, 0]);
  addMesh(figure, new THREE.BoxGeometry(torsoW * 0.94, 0.085, 0.29), leatherMat, [0, 1.05, 0], [0, 0, 0], 'utility_belt');
  addMesh(figure, new THREE.BoxGeometry(0.11, 0.09, 0.04), accentMat, [0, 1.05, 0.155]);

  // --- Torso & Tactical Vest ---
  addMesh(figure, new THREE.BoxGeometry(torsoW, 0.56, 0.29), jacketMat, [0, 1.37, 0], [0, 0, 0], 'torso');
  addMesh(figure, new THREE.BoxGeometry(torsoW * 1.06, 0.22, 0.3), jacketMat, [0, 1.55, 0]);

  // --- Arms in Combat-Ready Stance Holding Signature Weapon ---
  // Left arm angled forward supporting weapon forend
  addMesh(figure, new THREE.CylinderGeometry(0.078, 0.068, 0.34, 12), jacketMat, [-shoulderX, 1.44, 0.06], [0.42, 0, 0.16], 'arm_l_upper');
  addMesh(figure, new THREE.CylinderGeometry(0.066, 0.056, 0.3, 12), jacketMat, [-shoulderX + 0.08, 1.24, 0.24], [1.15, 0, -0.32], 'arm_l_lower');
  addMesh(figure, new THREE.BoxGeometry(0.095, 0.095, 0.11), leatherMat, [-0.14, 1.21, 0.36]);

  // Right arm holding weapon grip
  addMesh(figure, new THREE.CylinderGeometry(0.078, 0.068, 0.34, 12), jacketMat, [shoulderX, 1.44, 0.04], [0.35, 0, -0.14], 'arm_r_upper');
  addMesh(figure, new THREE.CylinderGeometry(0.066, 0.056, 0.3, 12), jacketMat, [shoulderX - 0.06, 1.24, 0.22], [1.1, 0, 0.24], 'arm_r_lower');
  addMesh(figure, new THREE.BoxGeometry(0.095, 0.095, 0.11), leatherMat, [0.2, 1.21, 0.33]);

  // --- Neck, Head, Facial Features ---
  addMesh(figure, new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), skinMat, [0, 1.71, 0]);
  addMesh(figure, new THREE.SphereGeometry(0.145, 18, 16), skinMat, [0, 1.88, 0], [0, 0, 0], 'head');
  // Subtle tactical eyes & brow shadow
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#15191e', roughness: 0.3 });
  addMesh(figure, new THREE.SphereGeometry(0.018, 8, 8), eyeMat, [-0.048, 1.9, 0.132]);
  addMesh(figure, new THREE.SphereGeometry(0.018, 8, 8), eyeMat, [0.048, 1.9, 0.132]);

  // --- Character-Specific Iconic Silhouettes & Signature Weapons ---
  const weaponGroup = new THREE.Group();
  weaponGroup.name = `hunter_signature_weapon_${dossier.id}`;
  weaponGroup.position.set(0.02, 1.24, 0.37);
  weaponGroup.rotation.set(0.06, 0.38, 0.12);
  figure.add(weaponGroup);

  switch (dossier.id) {
    case 'male': {
      // Kaan: Emergency breacher vest with amber rescue stripes, shoulder radio, cropped hair, Tactical Shotgun
      addMesh(figure, new THREE.BoxGeometry(0.46, 0.42, 0.34), armorMat, [0, 1.4, 0], [0, 0, 0], 'kaan_vest');
      addMesh(figure, new THREE.BoxGeometry(0.48, 0.06, 0.36), accentMat, [0, 1.5, 0]);
      addMesh(figure, new THREE.BoxGeometry(0.08, 0.15, 0.07), leatherMat, [-0.22, 1.63, 0.12], [0, 0, 0], 'shoulder_radio');
      addMesh(figure, new THREE.CylinderGeometry(0.008, 0.01, 0.24, 8), armorMat, [-0.22, 1.78, 0.12]);
      // Cropped tactical hair
      addMesh(figure, new THREE.SphereGeometry(0.152, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat, [0, 1.9, -0.01]);
      // Tactical Shotgun held ready
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.032, 0.034, 0.86, 12), gunMetalMat, [0.24, 0.04, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.028, 0.028, 0.68, 10), gunMetalMat, [0.18, -0.02, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.28, 0.09, 0.09), accentMat, [0.22, -0.02, 0]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.36, 0.13, 0.09), gunMetalMat, [-0.14, 0.01, 0]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.34, 0.11, 0.08), woodMat, [-0.46, -0.04, 0], [0, 0, 0.16]);
      break;
    }

    case 'female': {
      // Elif: Rooftop recon coat with teal trim, ponytail + hood cowl, targeting monocle, Scoped Sniper Rifle
      addMesh(figure, new THREE.BoxGeometry(0.46, 0.44, 0.06), jacketMat, [0, 0.78, -0.14], [-0.08, 0, 0], 'recon_coat_tail');
      addMesh(figure, new THREE.TorusGeometry(0.14, 0.055, 10, 18), jacketMat, [0, 1.69, -0.01], [Math.PI / 2, 0, 0], 'recon_hood');
      addMesh(figure, new THREE.BoxGeometry(0.45, 0.045, 0.32), accentMat, [0, 1.38, 0]);
      // Sleek hair + high ponytail
      addMesh(figure, new THREE.SphereGeometry(0.152, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, [0, 1.9, -0.01]);
      addMesh(figure, new THREE.ConeGeometry(0.06, 0.3, 10), hairMat, [0, 1.82, -0.18], [-0.45, 0, 0], 'ponytail');
      // Glowing cyan recon targeting monocle over right eye
      addMesh(figure, new THREE.CylinderGeometry(0.036, 0.036, 0.05, 12), glowMat, [0.05, 1.9, 0.15], [Math.PI / 2, 0, 0], 'recon_monocle');
      // Long Precision Scoped Rifle
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.022, 0.028, 1.12, 12), gunMetalMat, [0.36, 0.03, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.42, 0.12, 0.08), gunMetalMat, [-0.14, 0.01, 0]);
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.036, 0.036, 0.42, 12), gunMetalMat, [-0.06, 0.13, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), glowMat, [0.16, 0.13, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.38, 0.11, 0.075), jacketMat, [-0.52, -0.02, 0]);
      break;
    }

    case 'female2': {
      // Asya: Riveted steel pauldrons & forearm guards, twin crossed combat knives on chest, Armored Carbine
      addMesh(figure, new THREE.BoxGeometry(0.46, 0.44, 0.34), armorMat, [0, 1.4, 0], [0, 0, 0], 'asya_cuirass');
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.SphereGeometry(0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), armorMat, [side * 0.34, 1.6, 0], [0, 0, -side * 0.35], `asya_pauldron_${side}`);
        addMesh(figure, new THREE.BoxGeometry(0.05, 0.14, 0.22), accentMat, [side * 0.39, 1.56, 0]);
      }
      // Twin crossed combat knives sheathed across chest!
      addMesh(figure, new THREE.BoxGeometry(0.035, 0.28, 0.03), accentMat, [-0.04, 1.46, 0.19], [0, 0, 0.65], 'combat_knife_1');
      addMesh(figure, new THREE.BoxGeometry(0.035, 0.28, 0.03), accentMat, [0.04, 1.46, 0.19], [0, 0, -0.65], 'combat_knife_2');
      // Swept hair + steel headband
      addMesh(figure, new THREE.SphereGeometry(0.155, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat, [0, 1.9, -0.02]);
      addMesh(figure, new THREE.TorusGeometry(0.148, 0.018, 8, 20), accentMat, [0, 1.94, 0], [Math.PI / 2 - 0.15, 0, 0]);
      // Armored Carbine
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.026, 0.028, 0.88, 12), gunMetalMat, [0.28, 0.04, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.46, 0.13, 0.09), armorMat, [-0.08, 0.02, 0]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.09, 0.22, 0.06), accentMat, [0.06, -0.14, 0], [0, 0, 0.16]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.34, 0.11, 0.08), gunMetalMat, [-0.46, 0, 0]);
      break;
    }

    case 'male3': {
      // Demir: Fur-lined leather trenchcoat, salvaged rubber tire pauldron on left shoulder, wrist chains, Bayonet Shotgun
      const furMat = new THREE.MeshStandardMaterial({ color: '#c4b199', roughness: 0.92, metalness: 0.02 });
      const tireArmorMat = new THREE.MeshStandardMaterial({ color: '#181a1e', roughness: 0.88, metalness: 0.12 });
      // Fur-lined collar + long coat tails
      addMesh(figure, new THREE.TorusGeometry(0.18, 0.072, 10, 18), furMat, [0, 1.67, -0.01], [Math.PI / 2, 0, 0], 'fur_collar');
      addMesh(figure, new THREE.BoxGeometry(0.6, 0.58, 0.08), jacketMat, [0, 0.72, -0.16], [-0.08, 0, 0], 'demir_coat_back');
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.56, 0.28), jacketMat, [-0.26, 0.72, 0], [0, 0, 0.08]);
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.56, 0.28), jacketMat, [0.26, 0.72, 0], [0, 0, -0.08]);
      // Salvaged tire pauldron bolted onto left shoulder!
      addMesh(figure, new THREE.TorusGeometry(0.16, 0.075, 10, 16, Math.PI * 1.25), tireArmorMat, [-0.42, 1.62, 0], [0, Math.PI / 2, -0.35], 'tire_pauldron');
      // Wrist iron chains
      addMesh(figure, new THREE.TorusGeometry(0.085, 0.018, 8, 14), armorMat, [-0.26, 1.24, 0.26], [0.6, 0.4, 0]);
      addMesh(figure, new THREE.TorusGeometry(0.085, 0.018, 8, 14), armorMat, [0.3, 1.24, 0.24], [0.6, -0.4, 0]);
      // Rugged hair & full beard
      addMesh(figure, new THREE.SphereGeometry(0.154, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hairMat, [0, 1.9, -0.01]);
      addMesh(figure, new THREE.SphereGeometry(0.125, 12, 10), hairMat, [0, 1.79, 0.05]);
      // Heavy Bayonet Shotgun (with gleaming steel blade under barrel!)
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.036, 0.038, 0.92, 12), gunMetalMat, [0.26, 0.05, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.32, 0.03, 0.018), armorMat, [0.58, -0.02, 0], [0, 0, 0], 'bayonet_blade');
      addMesh(weaponGroup, new THREE.BoxGeometry(0.42, 0.14, 0.1), gunMetalMat, [-0.14, 0.02, 0]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.38, 0.12, 0.09), woodMat, [-0.5, -0.03, 0], [0, 0, 0.14]);
      break;
    }

    case 'male2': {
      // Tarık: Border patrol ranger vest, brass-loaded ammo belt, ranger cap, Tactical Carbine
      addMesh(figure, new THREE.BoxGeometry(0.5, 0.46, 0.34), jacketMat, [0, 1.4, 0], [0, 0, 0], 'ranger_vest');
      // Brass-loaded ammo bandolier across belt & chest pouches
      for (let i = -3; i <= 3; i++) {
        addMesh(figure, new THREE.CylinderGeometry(0.018, 0.018, 0.075, 8), accentMat, [i * 0.055, 1.06, 0.16]);
      }
      addMesh(figure, new THREE.BoxGeometry(0.12, 0.14, 0.08), leatherMat, [-0.14, 1.38, 0.18]);
      addMesh(figure, new THREE.BoxGeometry(0.12, 0.14, 0.08), leatherMat, [0.14, 1.38, 0.18]);
      // Peaked tactical ranger cap
      addMesh(figure, new THREE.CylinderGeometry(0.148, 0.155, 0.1, 14), jacketMat, [0, 1.98, 0], [0, 0, 0], 'ranger_cap');
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.025, 0.14), jacketMat, [0, 1.94, 0.14], [0.1, 0, 0]);
      // Tactical Carbine
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.024, 0.026, 0.88, 12), gunMetalMat, [0.28, 0.04, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.46, 0.13, 0.085), gunMetalMat, [-0.1, 0.02, 0]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.08, 0.22, 0.055), accentMat, [0.05, -0.14, 0], [0, 0, 0.14]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.36, 0.11, 0.08), jacketMat, [-0.46, 0.01, 0]);
      break;
    }

    case 'female3': {
      // Mira: Aviator goggles, flowing crimson scarf, twin spiked steel pauldrons, Raider Carbine
      const scarfMat = new THREE.MeshStandardMaterial({ color: '#d93d3d', roughness: 0.72, metalness: 0.05 });
      addMesh(figure, new THREE.TorusGeometry(0.145, 0.055, 10, 18), scarfMat, [0, 1.68, 0], [Math.PI / 2, 0, 0], 'crimson_scarf');
      // Flowing scarf tail trailing over left back shoulder
      addMesh(figure, new THREE.BoxGeometry(0.15, 0.48, 0.04), scarfMat, [-0.18, 1.46, -0.2], [0.35, 0.12, 0.22], 'scarf_tail');
      // Spiked raider pauldrons
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.SphereGeometry(0.145, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), armorMat, [side * 0.33, 1.6, 0], [0, 0, -side * 0.38]);
        addMesh(figure, new THREE.ConeGeometry(0.028, 0.14, 8), armorMat, [side * 0.4, 1.71, 0], [0, 0, -side * 0.55]);
      }
      // Hair + Aviator goggles on brow!
      addMesh(figure, new THREE.SphereGeometry(0.154, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat, [0, 1.9, -0.02]);
      addMesh(figure, new THREE.CylinderGeometry(0.042, 0.042, 0.05, 12), glowMat, [-0.055, 1.95, 0.135], [Math.PI / 2, 0, 0], 'goggle_l');
      addMesh(figure, new THREE.CylinderGeometry(0.042, 0.042, 0.05, 12), glowMat, [0.055, 1.95, 0.135], [Math.PI / 2, 0, 0], 'goggle_r');
      // Compact Raider Carbine
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.024, 0.026, 0.74, 12), gunMetalMat, [0.22, 0.04, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.42, 0.13, 0.085), gunMetalMat, [-0.1, 0.02, 0]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.08, 0.24, 0.055), accentMat, [0.06, -0.15, 0], [0, 0, 0.22]);
      addMesh(weaponGroup, new THREE.BoxGeometry(0.28, 0.1, 0.07), armorMat, [-0.42, 0.01, 0]);
      break;
    }
  }

  // Upgrade Rank Halo Ring on high TL upgrade level (Lv. 10+)
  if (totalLv >= 10) {
    const rankRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.012, 10, 48),
      glowMat
    );
    rankRing.name = 'evolution_halo';
    rankRing.position.set(0, 0.08, 0);
    rankRing.rotation.x = Math.PI / 2;
    figure.add(rankRing);
  }

  // Ground boots firmly at y = 0.01
  const bounds = new THREE.Box3().setFromObject(figure);
  figure.position.y = 0.01 - bounds.min.y;

  return root;
}

export const ALL_VEHICLE_VARIANTS_COUNT = VEHICLES_CATALOG.length;
