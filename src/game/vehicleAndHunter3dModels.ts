import * as THREE from 'three';
import { getVehicleModelSpec, VEHICLES_CATALOG } from './arsenal';
import type { Arsenal3DModelProfile } from './arsenal3dModels';
import { HUNTER_DOSSIERS } from './hunters';
import type { HunterId } from './types';
import {
  VEHICLE_TURRET_MODULES,
  type VehicleTurretModuleId,
} from './vehicleTurrets';
import {
  buildRealisticHumanBody,
  buildRealisticWheelGroup,
  createBeveledProfileGeometry,
  createChamferedBoxGeometry,
  createCurvedTubeGeometry,
  createMachinedAxisLathe,
  createRealisticTextures,
  type RealisticWheelMaterials,
} from './realistic3dHelpers';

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
  rustIntensity: number;
  cameraDist: number;
}

// Exact weathered palettes sampled directly from original v0.png - v14.png vehicle artwork
const VEHICLE_VISUAL_CONFIGS: Record<string, VehicleVisualConfig> = {
  wreck_sedan: { chassisType: 'sedan', bodyHex: '#808280', secondaryHex: '#4b4036', accentHex: '#b36b3e', rustIntensity: 0.92, cameraDist: 4.15 },
  yellow_taxi: { chassisType: 'sedan', bodyHex: '#cfa036', secondaryHex: '#252629', accentHex: '#e6b847', rustIntensity: 0.62, cameraDist: 4.15 },
  police_cruiser: { chassisType: 'sedan', bodyHex: '#25272b', secondaryHex: '#d9ddd9', accentHex: '#4da3ff', rustIntensity: 0.56, cameraDist: 4.15 },
  city_bus: { chassisType: 'bus', bodyHex: '#c2c0b6', secondaryHex: '#59554d', accentHex: '#e07a52', rustIntensity: 0.72, cameraDist: 4.9 },
  white_van: { chassisType: 'van', bodyHex: '#cccac4', secondaryHex: '#5d4332', accentHex: '#b8835a', rustIntensity: 0.85, cameraDist: 4.35 },
  orange_camper: { chassisType: 'van', bodyHex: '#b85d30', secondaryHex: '#d9cfc0', accentHex: '#e2884b', rustIntensity: 0.74, cameraDist: 4.4 },
  beige_sedan: { chassisType: 'sedan', bodyHex: '#b5a382', secondaryHex: '#5c4936', accentHex: '#cfb88e', rustIntensity: 0.75, cameraDist: 4.15 },
  polis_tr: { chassisType: 'sedan', bodyHex: '#d8dce0', secondaryHex: '#243b57', accentHex: '#4da3ff', rustIntensity: 0.52, cameraDist: 4.15 },
  turret_van: { chassisType: 'van', bodyHex: '#63686d', secondaryHex: '#353a40', accentHex: '#8fa3b0', rustIntensity: 0.65, cameraDist: 4.45 },
  dark_cargo: { chassisType: 'van', bodyHex: '#414952', secondaryHex: '#262b31', accentHex: '#8c99a6', rustIntensity: 0.72, cameraDist: 4.4 },
  fire_truck: { chassisType: 'fire_truck', bodyHex: '#9e342d', secondaryHex: '#c8cdd2', accentHex: '#ff5d4f', rustIntensity: 0.68, cameraDist: 4.95 },
  war_suv: { chassisType: 'suv', bodyHex: '#6c7074', secondaryHex: '#3c4045', accentHex: '#c2834f', rustIntensity: 0.66, cameraDist: 4.5 },
  saw_pickup: { chassisType: 'pickup', bodyHex: '#6b7075', secondaryHex: '#3b3f44', accentHex: '#d98a4a', rustIntensity: 0.68, cameraDist: 4.65 },
  war_bus: { chassisType: 'bus', bodyHex: '#8f8569', secondaryHex: '#494f55', accentHex: '#d9a452', rustIntensity: 0.78, cameraDist: 5.05 },
  war_apc: { chassisType: 'apc', bodyHex: '#5e646b', secondaryHex: '#363b42', accentHex: '#c78a4e', rustIntensity: 0.74, cameraDist: 5.05 },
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
    targetY: cfg.chassisType === 'bus' || cfg.chassisType === 'fire_truck' || cfg.chassisType === 'apc' ? 0.62 : 0.54,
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
// Node-Safe Procedural Weathered Livery, Wire-Mesh & Decal Canvas Textures
// ============================================================================

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createWeatheredPaintTexture(
  vehicleId: string,
  baseHex: string,
  rustIntensity: number,
  isArmored: boolean,
  isSoftwareGl: boolean
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = isSoftwareGl ? 128 : 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let seed = 1337;
  for (let i = 0; i < vehicleId.length; i++) {
    seed = (seed * 31 + vehicleId.charCodeAt(i)) >>> 0;
  }
  const rand = seededRandom(seed);

  // Base weathered paint
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle metallic grime & vertical rain/oil streaks
  for (let i = 0; i < (isSoftwareGl ? 70 : 180); i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3;
    const h = 8 + rand() * 26;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(20, 18, 16, 0.08)' : 'rgba(225, 220, 210, 0.05)';
    ctx.fillRect(x, y, w, h);
  }

  // Rust blotches & corrosion patches
  const rustCount = Math.round((isSoftwareGl ? 14 : 36) * rustIntensity);
  for (let i = 0; i < rustCount; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 5 + rand() * (size * 0.14);
    const ry = 4 + rand() * (size * 0.1);
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, Math.max(rx, ry));
    g.addColorStop(0, `rgba(104, 46, 22, ${0.38 * rustIntensity})`);
    g.addColorStop(0.55, `rgba(132, 66, 30, ${0.24 * rustIntensity})`);
    g.addColorStop(1, 'rgba(104, 46, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Armored panel seams & bolt rivets on tactical/war vehicles
  if (isArmored) {
    ctx.strokeStyle = 'rgba(18, 22, 26, 0.34)';
    ctx.lineWidth = 1.5;
    const step = size / 4;
    for (let p = step; p < size; p += step) {
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(215, 222, 230, 0.35)';
    for (let y = 10; y < size; y += step) {
      for (let x = 10; x < size; x += 22) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Bullet-hole pockmarks on v0 wreck_sedan
  if (vehicleId === 'wreck_sedan') {
    for (let i = 0; i < 18; i++) {
      const bx = rand() * size;
      const by = rand() * size;
      ctx.fillStyle = 'rgba(180, 185, 190, 0.55)';
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(24, 20, 18, 0.92)';
      ctx.beginPath();
      ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createWireMeshTexture(isSoftwareGl: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = isSoftwareGl ? 128 : 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Dark tinted bulletproof glass backing
  ctx.fillStyle = '#151b22';
  ctx.fillRect(0, 0, size, size);

  // Subtle dusty glass streaks
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, 'rgba(130, 148, 164, 0.14)');
  g.addColorStop(0.5, 'rgba(24, 30, 38, 0.04)');
  g.addColorStop(1, 'rgba(120, 130, 140, 0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Welded steel wire-mesh cage grid
  const step = Math.max(8, Math.round(size / 14));
  ctx.strokeStyle = '#6c747d';
  ctx.lineWidth = Math.max(1.5, size / 96);
  for (let p = 0; p <= size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Outer heavy welded steel frame border
  ctx.strokeStyle = '#40464e';
  ctx.lineWidth = Math.max(4, size / 24);
  ctx.strokeRect(2, 2, size - 4, size - 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type VehicleDecalKind =
  | 'police_door'
  | 'police_roof'
  | 'polis_door'
  | 'polis_hood'
  | 'taxi_door'
  | 'taxi_ad'
  | 'bus_graffiti'
  | 'pump_gauges';

function createDecalTexture(kind: VehicleDecalKind, isSoftwareGl: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = isSoftwareGl ? 192 : 384;
  const h = isSoftwareGl ? 96 : 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (kind === 'police_door') {
    ctx.fillStyle = '#d8dcd8';
    ctx.fillRect(0, 0, w, h);
    // Rust along bottom
    const rg = ctx.createLinearGradient(0, h * 0.65, 0, h);
    rg.addColorStop(0, 'rgba(116, 58, 28, 0)');
    rg.addColorStop(1, 'rgba(104, 48, 22, 0.55)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, h * 0.65, w, h * 0.35);
    // Dark tactical stripe
    ctx.fillStyle = '#1f252e';
    ctx.fillRect(0, h * 0.72, w, h * 0.08);
    // Badge emblem
    ctx.fillStyle = '#b99344';
    ctx.beginPath();
    ctx.arc(w * 0.2, h * 0.42, h * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // Bold POLICE stencil
    ctx.fillStyle = '#1b222c';
    ctx.font = `900 ${Math.round(h * 0.34)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLICE', w * 0.58, h * 0.44);
  } else if (kind === 'police_roof') {
    ctx.fillStyle = '#d5d9d5';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#20262e';
    ctx.font = `900 ${Math.round(h * 0.52)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('911', w * 0.5, h * 0.52);
  } else if (kind === 'polis_door') {
    ctx.fillStyle = '#d9dde2';
    ctx.fillRect(0, 0, w, h);
    // Navy blue Turkish police stripe
    ctx.fillStyle = '#203b60';
    ctx.fillRect(0, h * 0.68, w, h * 0.16);
    ctx.fillStyle = '#1e3c68';
    ctx.font = `900 ${Math.round(h * 0.36)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLİS', w * 0.52, h * 0.38);
  } else if (kind === 'polis_hood') {
    ctx.fillStyle = '#d9dde2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e3c68';
    ctx.font = `900 ${Math.round(h * 0.44)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLİS', w * 0.5, h * 0.52);
  } else if (kind === 'taxi_door') {
    ctx.fillStyle = '#cfa036';
    ctx.fillRect(0, 0, w, h);
    // Classic black/yellow taxi checker bar
    const sq = Math.round(h * 0.11);
    for (let x = 0; x < w; x += sq) {
      ctx.fillStyle = ((x / sq) | 0) % 2 === 0 ? '#1b1d20' : '#dfba54';
      ctx.fillRect(x, h * 0.66, sq, sq);
      ctx.fillStyle = ((x / sq) | 0) % 2 === 0 ? '#dfba54' : '#1b1d20';
      ctx.fillRect(x, h * 0.66 + sq, sq, sq);
    }
    // Taxi medallion emblem
    ctx.fillStyle = '#1e2024';
    ctx.font = `900 ${Math.round(h * 0.3)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAXI', w * 0.5, h * 0.36);
  } else if (kind === 'taxi_ad') {
    ctx.fillStyle = '#d5c79e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#383024';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#201e1b';
    ctx.font = `900 ${Math.round(h * 0.44)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAXI', w * 0.5, h * 0.52);
  } else if (kind === 'bus_graffiti') {
    // Original v3.png weathered white transit bus flank with colorful "WARZONE SURVIVE" graffiti!
    ctx.fillStyle = '#c2c0b6';
    ctx.fillRect(0, 0, w, h);
    // Rust along bottom rocker panel
    const rg = ctx.createLinearGradient(0, h * 0.65, 0, h);
    rg.addColorStop(0, 'rgba(110, 52, 24, 0)');
    rg.addColorStop(1, 'rgba(98, 44, 20, 0.72)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, h * 0.65, w, h * 0.35);
    // Paint splashes behind graffiti
    ctx.fillStyle = 'rgba(214, 72, 46, 0.72)';
    ctx.beginPath();
    ctx.ellipse(w * 0.3, h * 0.48, w * 0.22, h * 0.28, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(54, 156, 134, 0.68)';
    ctx.beginPath();
    ctx.ellipse(w * 0.72, h * 0.52, w * 0.22, h * 0.26, 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Stylized street tag lettering
    ctx.save();
    ctx.translate(w * 0.5, h * 0.44);
    ctx.rotate(-0.04);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#181a1d';
    ctx.font = `900 italic ${Math.round(h * 0.32)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('WARZONE', 0, -h * 0.08);
    ctx.fillStyle = '#f2c14e';
    ctx.fillText('WARZONE', 0, -h * 0.08);
    ctx.font = `900 ${Math.round(h * 0.22)}px sans-serif`;
    ctx.strokeText('SURVIVE', w * 0.08, h * 0.2);
    ctx.fillStyle = '#7de2cf';
    ctx.fillText('SURVIVE', w * 0.08, h * 0.2);
    ctx.restore();
  } else {
    // Fire engine chrome pump gauge panel (v10.png)
    ctx.fillStyle = '#7f878f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#30363c';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    // Horizontal chrome shutter ribs
    for (let y = 12; y < h; y += 14) {
      ctx.fillStyle = 'rgba(30, 34, 38, 0.24)';
      ctx.fillRect(8, y, w - 16, 4);
    }
    // Pressure dial gauges
    for (let i = 0; i < 4; i++) {
      const gx = w * (0.2 + i * 0.2);
      const gy = h * 0.32;
      ctx.fillStyle = '#e8ecef';
      ctx.beginPath();
      ctx.arc(gx, gy, h * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#202428';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#c8342a';
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + h * 0.08, gy - h * 0.06);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// Shared Mesh & Automotive Detail Helpers (Node-Safe & Browser-Safe)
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

function addWheelArchEyebrows(
  parent: THREE.Object3D,
  wheelXs: number[],
  wheelY: number,
  radius: number,
  halfW: number,
  mat: THREE.Material
): void {
  for (const wx of wheelXs) {
    for (const side of [-1, 1]) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(radius + 0.045, 0.032, 8, 18, Math.PI),
        mat
      );
      arch.position.set(wx, wheelY + 0.01, side * (halfW + 0.015));
      arch.castShadow = true;
      arch.receiveShadow = true;
      parent.add(arch);
    }
  }
}

function addSideMirrors(
  parent: THREE.Object3D,
  x: number,
  y: number,
  halfW: number,
  bodyMat: THREE.Material,
  darkMat: THREE.Material
): void {
  for (const side of [-1, 1]) {
    addMesh(parent, new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8), darkMat, [x, y, side * (halfW + 0.03)], [Math.PI / 2, 0, 0]);
    addMesh(parent, createChamferedBoxGeometry(0.085, 0.075, 0.095, 0.016), bodyMat, [x - 0.015, y + 0.015, side * (halfW + 0.095)]);
  }
}

function addFrontGrilleAndBumpers(
  parent: THREE.Object3D,
  frontX: number,
  rearX: number,
  baseY: number,
  halfW: number,
  darkMat: THREE.Material,
  chromeMat: THREE.Material,
  slatCount = 4
): void {
  // Contoured front & rear bumpers
  addMesh(parent, createChamferedBoxGeometry(0.11, 0.13, halfW * 2.08, 0.024), darkMat, [frontX + 0.02, baseY + 0.04, 0], [0, 0, 0], 'front_bumper');
  addMesh(parent, createChamferedBoxGeometry(0.11, 0.13, halfW * 2.08, 0.024), darkMat, [rearX - 0.02, baseY + 0.04, 0], [0, 0, 0], 'rear_bumper');

  // Recessed radiator grille housing + horizontal slats
  addMesh(parent, createChamferedBoxGeometry(0.05, 0.15, halfW * 0.96, 0.008), darkMat, [frontX + 0.005, baseY + 0.21, 0], [0, 0, 0], 'front_grille');
  for (let i = 0; i < slatCount; i++) {
    addMesh(
      parent,
      new THREE.BoxGeometry(0.06, 0.014, halfW * 0.88),
      chromeMat,
      [frontX + 0.016, baseY + 0.155 + i * (0.11 / Math.max(1, slatCount - 1)), 0]
    );
  }

  // Twin exhaust tailpipes under rear bumper
  for (const zOff of [-halfW * 0.45, halfW * 0.45]) {
    addMesh(parent, new THREE.CylinderGeometry(0.028, 0.028, 0.16, 12), chromeMat, [rearX - 0.06, baseY - 0.02, zOff], [0, 0, Math.PI / 2]);
  }
}

// ============================================================================
// 1. PROCEDURAL 3D VEHICLE BUILDER (ALL 15 VEHICLES MATCHED 1:1 TO v0..v14.png)
// ============================================================================

export function buildVehicle3DModel(options: Vehicle3DBuildOptions): THREE.Group {
  const spec = getVehicleModelSpec(options.variant);
  const cfg = VEHICLE_VISUAL_CONFIGS[spec.id] ?? VEHICLE_VISUAL_CONFIGS.wreck_sedan;
  const isSoft = Boolean(options.isSoftwareGl);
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

  const textures = createRealisticTextures(isSoft);
  const weatheredBodyTex = createWeatheredPaintTexture(
    spec.id,
    cfg.bodyHex,
    cfg.rustIntensity,
    spec.isArmored,
    isSoft
  );
  const wireMeshTex = createWireMeshTexture(isSoft);

  // Authentic weathered satin-rust automotive/military finish matching original v0..v14 renders
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(weatheredBodyTex ? '#ffffff' : cfg.bodyHex),
    map: weatheredBodyTex ?? textures.autoPaintMap,
    bumpMap: textures.brushedMetalBumpMap,
    bumpScale: 0.01,
    metalness: spec.isArmored ? 0.54 : 0.34,
    roughness: spec.isArmored ? 0.56 : 0.44,
    clearcoat: spec.isArmored ? 0.14 : 0.36,
    clearcoatRoughness: spec.isArmored ? 0.48 : 0.34,
  });

  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(cfg.secondaryHex),
    map: textures.autoPaintMap,
    metalness: 0.32,
    roughness: 0.48,
    clearcoat: 0.24,
    clearcoatRoughness: 0.36,
  });

  const rustSteelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#6a4531'),
    map: textures.brushedMetalMap,
    bumpMap: textures.brushedMetalBumpMap,
    bumpScale: 0.018,
    metalness: 0.68,
    roughness: 0.68,
  });

  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#282d34'),
    map: textures.brushedMetalMap,
    roughnessMap: textures.brushedMetalRoughMap,
    bumpMap: textures.brushedMetalBumpMap,
    bumpScale: 0.014,
    metalness: 0.82,
    roughness: 0.46,
  });

  const steelBrightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9ea8b2'),
    map: textures.brushedMetalMap,
    metalness: 0.9,
    roughness: 0.28,
  });

  // Dusty dark automotive windshield glass
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#141b22'),
    metalness: 0.18,
    roughness: 0.14,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
  });

  // Armored wire-mesh window cage material (v8, v11, v12, v13, v14)
  const wireMeshMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(wireMeshTex ? '#ffffff' : '#323840'),
    map: wireMeshTex,
    metalness: 0.72,
    roughness: 0.42,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1b1d20'),
    bumpMap: textures.tireTreadBumpMap,
    bumpScale: 0.028,
    metalness: 0.04,
    roughness: 0.9,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.id === 'wreck_sedan' || spec.id === 'beige_sedan' ? '#68645e' : '#8d969e'),
    map: textures.brushedMetalMap,
    metalness: 0.84,
    roughness: 0.36,
  });

  const brakeDiscMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#747e88'),
    map: textures.brushedMetalMap,
    metalness: 0.88,
    roughness: 0.38,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.accentHex),
    metalness: 0.45,
    roughness: 0.35,
  });

  const wheelMats: RealisticWheelMaterials = {
    tireMat,
    rimMat,
    steelDarkMat,
    brakeDiscMat,
    caliperMat,
  };

  const headlightMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fff2cf'),
    emissive: new THREE.Color('#ffd373'),
    emissiveIntensity: 1.25,
    roughness: 0.12,
    clearcoat: 0.9,
  });

  const taillightMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e6453c'),
    emissive: new THREE.Color('#ff3b30'),
    emissiveIntensity: 1.25,
    roughness: 0.14,
    clearcoat: 0.9,
  });

  const blueSirenMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3b9eff'),
    emissive: new THREE.Color('#2288ff'),
    emissiveIntensity: 1.75,
    roughness: 0.1,
    clearcoat: 1.0,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.accentHex),
    map: textures.brushedMetalMap,
    metalness: 0.62,
    roughness: 0.36,
  });

  const addWheel = (x: number, y: number, z: number, r: number, w: number, name?: string) => {
    const wg = buildRealisticWheelGroup(r, w, wheelMats, z >= 0, name);
    wg.position.set(x, y, z);
    body.add(wg);
  };

  const makeDecalMat = (kind: VehicleDecalKind, fallbackHex: string) => {
    const tex = createDecalTexture(kind, isSoft);
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(tex ? '#ffffff' : fallbackHex),
      map: tex,
      roughness: 0.54,
      metalness: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  };

  let frontX = 1.05;
  let rearX = -1.05;
  let halfW = 0.46;
  let roofY = 0.86;
  let turretX = 0.0;
  let hoodX = 0.68;
  let hoodY = 0.56;
  let chassisBaseY = 0.24;
  let skipStandardLights = false;

  // --- Sculpted Chassis Construction Matched 1:1 to Original v0..v14.png ---
  if (cfg.chassisType === 'sedan') {
    frontX = 1.12;
    rearX = -1.1;
    halfW = 0.46;
    roofY = 0.86;
    turretX = -0.05;
    hoodX = 0.68;
    hoodY = 0.55;
    chassisBaseY = 0.24;

    for (const wx of [0.68, -0.66]) {
      for (const side of [-1, 1]) {
        addWheel(wx, 0.2, side * (halfW + 0.015), 0.2, 0.145);
      }
    }
    addWheelArchEyebrows(body, [0.68, -0.66], 0.2, 0.2, halfW, steelDarkMat);

    // Classic Crown Victoria sedan lower body profile
    const sedanLowerGeom = createBeveledProfileGeometry(
      [
        [-1.06, 0.22],
        [1.06, 0.21],
        [1.09, 0.36],
        [1.02, 0.48],
        [0.44, 0.56],
        [-0.64, 0.57],
        [-1.04, 0.52],
        [-1.08, 0.34],
      ],
      halfW * 2,
      0.032,
      0.032,
      3
    );
    addMesh(body, sedanLowerGeom, bodyMat, [0, 0, 0], [0, 0, 0], 'lower_body');
    addMesh(body, createChamferedBoxGeometry(2.1, 0.08, halfW * 1.94, 0.014), steelDarkMat, [0, 0.2, 0], [0, 0, 0], 'underbody');

    const cabinMat = spec.id === 'police_cruiser' ? secondaryMat : bodyMat;
    const sedanCabinGeom = createBeveledProfileGeometry(
      [
        [-0.68, 0.54],
        [0.48, 0.54],
        [0.24, 0.85],
        [-0.4, 0.85],
      ],
      halfW * 1.72,
      0.026,
      0.026,
      3
    );
    addMesh(body, sedanCabinGeom, cabinMat, [0, 0, 0], [0, 0, 0], 'cabin');

    // Windshield, rear glass, side windows (v0 wreck_sedan has smashed open front door window & dark interior seats)
    addMesh(body, createChamferedBoxGeometry(0.055, 0.33, halfW * 1.58, 0.01), glassMat, [0.37, 0.7, 0], [0, 0, 0.62], 'windshield');
    addMesh(body, createChamferedBoxGeometry(0.055, 0.34, halfW * 1.58, 0.01), glassMat, [-0.54, 0.7, 0], [0, 0, -0.68], 'rear_glass');
    const sideGlassGeom = createBeveledProfileGeometry(
      [
        [-0.56, 0.57],
        [0.36, 0.57],
        [0.19, 0.81],
        [-0.36, 0.81],
      ],
      halfW * 1.76,
      0.01,
      0.01,
      2
    );
    addMesh(body, sideGlassGeom, glassMat, [0, 0, 0], [0, 0, 0], 'side_windows');
    addMesh(body, new THREE.BoxGeometry(0.07, 0.28, halfW * 1.79), steelDarkMat, [-0.08, 0.69, 0]);
    for (const dx of [0.14, -0.32]) {
      for (const side of [-1, 1]) {
        addMesh(body, createChamferedBoxGeometry(0.11, 0.024, 0.024, 0.005), steelDarkMat, [dx, 0.49, side * (halfW + 0.012)]);
      }
    }

    addSideMirrors(body, 0.34, 0.58, halfW, bodyMat, steelDarkMat);
    addFrontGrilleAndBumpers(body, frontX, rearX, chassisBaseY, halfW, steelDarkMat, steelBrightMat);

    // 1:1 Sedan Trim & Decals
    if (spec.id === 'yellow_taxi') {
      // v1.png: Vintage triangular weathered roof ad sign + twin front bumper push guards + TAXI checker doors
      const taxiAdMat = makeDecalMat('taxi_ad', '#d5c79e');
      const taxiDoorMat = makeDecalMat('taxi_door', '#cfa036');
      addMesh(body, createChamferedBoxGeometry(0.36, 0.16, 0.24, 0.014), taxiAdMat, [-0.06, 0.94, 0], [0, 0, 0], 'taxi_sign');
      for (const side of [-1, 1]) {
        addMesh(body, new THREE.BoxGeometry(0.92, 0.24, 0.016), taxiDoorMat, [-0.06, 0.4, side * (halfW + 0.012)], [0, 0, 0], `taxi_door_${side}`);
        // Twin vertical chrome/steel front bumper push guards
        addMesh(body, createChamferedBoxGeometry(0.08, 0.22, 0.06, 0.01), steelDarkMat, [1.14, 0.34, side * 0.2], [0, 0, 0]);
      }
    } else if (spec.id === 'police_cruiser') {
      // v2.png: Black hood & trunk, white doors with "POLICE" stencil + badge, "911" roof, A-pillar spotlights, push bar, red/blue lightbar
      const policeDoorMat = makeDecalMat('police_door', '#d8dcd8');
      const policeRoofMat = makeDecalMat('police_roof', '#d8dcd8');
      for (const side of [-1, 1]) {
        addMesh(body, new THREE.BoxGeometry(0.96, 0.27, 0.018), policeDoorMat, [-0.05, 0.4, side * (halfW + 0.012)], [0, 0, 0], `police_door_${side}`);
        // A-pillar police spotlights
        addMesh(body, new THREE.CylinderGeometry(0.042, 0.036, 0.08, 12), steelDarkMat, [0.42, 0.65, side * (halfW + 0.03)], [0, 0, Math.PI / 2]);
        addMesh(body, new THREE.CylinderGeometry(0.036, 0.036, 0.018, 12), headlightMat, [0.46, 0.65, side * (halfW + 0.03)], [0, 0, Math.PI / 2]);
      }
      addMesh(body, new THREE.BoxGeometry(0.46, 0.014, 0.56), policeRoofMat, [-0.26, 0.884, 0], [0, 0, 0], 'police_roof_911');
      addMesh(body, createChamferedBoxGeometry(0.14, 0.055, 0.62, 0.014), steelDarkMat, [0.02, 0.892, 0]);
      addMesh(body, createChamferedBoxGeometry(0.12, 0.075, 0.25, 0.016), taillightMat, [0.02, 0.916, -0.18], [0, 0, 0], 'siren_red');
      addMesh(body, createChamferedBoxGeometry(0.12, 0.075, 0.25, 0.016), blueSirenMat, [0.02, 0.916, 0.18], [0, 0, 0], 'siren_blue');
      // Heavy Twin-Post Front Push Bar
      for (const side of [-1, 1]) {
        addMesh(body, createChamferedBoxGeometry(0.12, 0.32, 0.055, 0.01), steelDarkMat, [1.18, 0.39, side * 0.24], [0, 0, 0]);
      }
      addMesh(body, createChamferedBoxGeometry(0.06, 0.05, 0.56, 0.01), steelDarkMat, [1.21, 0.48, 0], [0, 0, 0], 'push_bar');
      addMesh(body, createChamferedBoxGeometry(0.06, 0.05, 0.56, 0.01), steelDarkMat, [1.21, 0.34, 0]);
    } else if (spec.id === 'polis_tr') {
      // v7.png: White hood/doors/roof/trunk with bold blue "POLİS" lettering + dark navy-blue front & rear fender flanks + push bar + R/W/B lightbar
      const polisDoorMat = makeDecalMat('polis_door', '#d9dde2');
      const polisHoodMat = makeDecalMat('polis_hood', '#d9dde2');
      for (const side of [-1, 1]) {
        // Dark navy front & rear fenders
        addMesh(body, createChamferedBoxGeometry(0.62, 0.26, 0.024), secondaryMat, [0.74, 0.37, side * (halfW + 0.008)]);
        addMesh(body, createChamferedBoxGeometry(0.56, 0.26, 0.024), secondaryMat, [-0.76, 0.39, side * (halfW + 0.008)]);
        // White door panels with blue POLİS text & stripe
        addMesh(body, new THREE.BoxGeometry(0.92, 0.27, 0.02), polisDoorMat, [-0.04, 0.4, side * (halfW + 0.014)], [0, 0, 0], `polis_door_${side}`);
      }
      addMesh(body, new THREE.BoxGeometry(0.46, 0.014, 0.58), polisHoodMat, [0.76, 0.568, 0], [0, 0, -0.14], 'polis_hood_text');
      // Red / White / Blue roof lightbar
      addMesh(body, createChamferedBoxGeometry(0.14, 0.055, 0.64, 0.014), steelDarkMat, [-0.02, 0.892, 0]);
      addMesh(body, createChamferedBoxGeometry(0.12, 0.075, 0.2, 0.014), taillightMat, [-0.02, 0.916, -0.22], [0, 0, 0], 'siren_red');
      addMesh(body, createChamferedBoxGeometry(0.12, 0.075, 0.18, 0.014), headlightMat, [-0.02, 0.916, 0]);
      addMesh(body, createChamferedBoxGeometry(0.12, 0.075, 0.2, 0.014), blueSirenMat, [-0.02, 0.916, 0.22], [0, 0, 0], 'siren_blue');
      // Front push bar
      for (const side of [-1, 1]) {
        addMesh(body, createChamferedBoxGeometry(0.11, 0.28, 0.05, 0.01), steelDarkMat, [1.18, 0.37, side * 0.22]);
      }
      addMesh(body, createChamferedBoxGeometry(0.055, 0.048, 0.52, 0.01), steelDarkMat, [1.2, 0.44, 0], [0, 0, 0], 'push_bar');
    } else if (spec.id === 'wreck_sedan') {
      // v0.png: Raw rusted bullet-riddled wreck with exposed rust patches along hood/fenders
      addMesh(body, createChamferedBoxGeometry(0.46, 0.014, 0.52, 0.005), rustSteelMat, [0.72, 0.568, 0.06], [0, 0, -0.13]);
      addMesh(body, createChamferedBoxGeometry(0.42, 0.014, 0.48, 0.005), rustSteelMat, [-0.84, 0.582, -0.05], [0, 0, 0.09]);
    } else if (spec.id === 'beige_sedan') {
      // v6.png: Weathered desert-beige sedan with rust edge trim
      addMesh(body, createChamferedBoxGeometry(0.38, 0.014, 0.44, 0.005), rustSteelMat, [0.78, 0.564, -0.08], [0, 0, -0.13]);
    }
  } else if (cfg.chassisType === 'van') {
    frontX = 1.17;
    rearX = -1.16;
    halfW = 0.5;
    roofY = spec.id === 'orange_camper' ? 1.14 : 1.04;
    turretX = spec.id === 'turret_van' ? -0.12 : -0.1;
    hoodX = 0.82;
    hoodY = 0.62;
    chassisBaseY = 0.26;

    for (const wx of [0.7, -0.7]) {
      for (const side of [-1, 1]) {
        addWheel(wx, 0.22, side * (halfW + 0.015), 0.22, 0.16);
      }
    }
    addWheelArchEyebrows(body, [0.7, -0.7], 0.22, 0.22, halfW, steelDarkMat);

    if (spec.id === 'turret_van') {
      // v8.png: Battleship-grey Armored SWAT Bank Truck with steeply sloped armored split windshield, wire-mesh driver door, 3 louvered gun-port windows, corner beacons, running boards
      const swatHull = createBeveledProfileGeometry(
        [
          [-1.14, 0.24],
          [1.12, 0.24],
          [1.16, 0.52],
          [1.04, 0.68],
          [0.72, 1.05],
          [-1.12, 1.06],
          [-1.16, 0.88],
        ],
        halfW * 2.04,
        0.028,
        0.028,
        2
      );
      addMesh(body, swatHull, bodyMat, [0, 0, 0], [0, 0, 0], 'van_body');
      addMesh(body, createChamferedBoxGeometry(2.28, 0.1, halfW * 2.0, 0.016), steelDarkMat, [0, 0.23, 0]);
      // Split armored windshield + steel center divider + wire mesh
      addMesh(body, createChamferedBoxGeometry(0.06, 0.36, halfW * 0.78, 0.01), wireMeshMat, [0.9, 0.84, 0.24], [0, 0, 0.6], 'windshield_l');
      addMesh(body, createChamferedBoxGeometry(0.06, 0.36, halfW * 0.78, 0.01), wireMeshMat, [0.9, 0.84, -0.24], [0, 0, 0.6], 'windshield_r');
      addMesh(body, createChamferedBoxGeometry(0.08, 0.38, 0.06, 0.01), bodyMat, [0.91, 0.84, 0], [0, 0, 0.6]);
      // Wire-mesh cab door windows + 3 small louvered side troop windows with circular firing ports underneath
      addMesh(body, createChamferedBoxGeometry(0.46, 0.26, halfW * 2.08, 0.01), wireMeshMat, [0.54, 0.82, 0]);
      for (let i = 0; i < 3; i++) {
        const wx = 0.04 - i * 0.44;
        for (const side of [-1, 1]) {
          addMesh(body, createChamferedBoxGeometry(0.28, 0.15, 0.04, 0.008), wireMeshMat, [wx, 0.84, side * (halfW + 0.02)]);
          // Circular gun-port flap underneath each louvered window
          addMesh(body, new THREE.CylinderGeometry(0.042, 0.042, 0.04, 12), steelDarkMat, [wx, 0.66, side * (halfW + 0.025)], [Math.PI / 2, 0, 0]);
        }
      }
      // Heavy side running boards
      for (const side of [-1, 1]) {
        addMesh(body, createChamferedBoxGeometry(1.1, 0.055, 0.12, 0.01), steelDarkMat, [0.0, 0.25, side * (halfW + 0.06)]);
        // Twin front corner roof beacons
        addMesh(body, new THREE.CylinderGeometry(0.045, 0.052, 0.075, 12), side > 0 ? blueSirenMat : headlightMat, [0.66, 1.09, side * 0.36]);
      }
      addFrontGrilleAndBumpers(body, frontX, rearX, chassisBaseY, halfW, steelDarkMat, steelDarkMat, 5);
      addSideMirrors(body, 0.78, 0.76, halfW, steelDarkMat, steelDarkMat);
    } else if (spec.id === 'dark_cargo') {
      // v9.png: Dark charcoal-blue Mercedes Sprinter-style commercial van with sloped aerodynamic nose & 3-slat grille + round center emblem
      const sprinterHull = createBeveledProfileGeometry(
        [
          [-1.14, 0.24],
          [1.14, 0.24],
          [1.18, 0.44],
          [1.04, 0.64],
          [0.64, 1.04],
          [-1.1, 1.05],
          [-1.16, 0.86],
        ],
        halfW * 2,
        0.036,
        0.036,
        3
      );
      addMesh(body, sprinterHull, bodyMat, [0, 0, 0], [0, 0, 0], 'van_body');
      addMesh(body, createChamferedBoxGeometry(2.26, 0.09, halfW * 1.98, 0.016), steelDarkMat, [0, 0.22, 0]);
      addMesh(body, createChamferedBoxGeometry(0.06, 0.42, halfW * 1.76, 0.012), glassMat, [0.85, 0.83, 0], [0, 0, 0.68], 'windshield');
      addMesh(body, createChamferedBoxGeometry(0.56, 0.27, halfW * 2.04, 0.012), glassMat, [0.54, 0.8, 0]);
      // Ribbed roof ridges
      for (let r = -2; r <= 2; r++) {
        addMesh(body, createChamferedBoxGeometry(1.52, 0.025, 0.06, 0.006), bodyMat, [-0.26, 1.06, r * 0.16]);
      }
      addFrontGrilleAndBumpers(body, frontX + 0.02, rearX, chassisBaseY, halfW, steelDarkMat, steelBrightMat, 3);
      // Iconic round emblem centered on 3-slat grille
      addMesh(body, new THREE.TorusGeometry(0.052, 0.01, 8, 16), steelBrightMat, [frontX + 0.055, chassisBaseY + 0.21, 0], [0, Math.PI / 2, 0]);
      addSideMirrors(body, 0.78, 0.72, halfW, steelDarkMat, steelDarkMat);
    } else {
      // v4.png (white_van) & v5.png (orange_camper): Classic Ford Econoline box-nose van
      const vanHullGeom = createBeveledProfileGeometry(
        [
          [-1.12, 0.24],
          [1.1, 0.24],
          [1.14, 0.48],
          [1.06, 0.64],
          [0.82, 1.0],
          [-1.08, 1.01],
          [-1.13, 0.86],
        ],
        halfW * 2,
        0.036,
        0.036,
        3
      );
      addMesh(body, vanHullGeom, bodyMat, [0, 0, 0], [0, 0, 0], 'van_body');
      addMesh(body, createChamferedBoxGeometry(2.24, 0.09, halfW * 1.98, 0.016), steelDarkMat, [0, 0.22, 0]);
      addMesh(body, createChamferedBoxGeometry(0.06, 0.38, halfW * 1.76, 0.012), glassMat, [0.94, 0.82, 0], [0, 0, 0.48], 'windshield');
      addMesh(body, createChamferedBoxGeometry(0.54, 0.27, halfW * 2.04, 0.012), glassMat, [0.58, 0.79, 0]);
      addSideMirrors(body, 0.84, 0.72, halfW, steelDarkMat, steelDarkMat);
      addFrontGrilleAndBumpers(body, frontX, rearX, chassisBaseY, halfW, steelDarkMat, steelDarkMat, 4);

      if (spec.id === 'orange_camper') {
        // v5.png: Stepped high-top fiberglass roof with small upper side camper windows + rear tubular luggage rack
        const highTop = createBeveledProfileGeometry(
          [
            [-1.06, 0.99],
            [0.64, 0.99],
            [0.44, 1.18],
            [-1.02, 1.18],
          ],
          halfW * 1.84,
          0.028,
          0.028,
          2
        );
        addMesh(body, highTop, bodyMat, [0, 0, 0], [0, 0, 0], 'camper_top');
        // Small upper fiberglass side windows
        addMesh(body, createChamferedBoxGeometry(0.42, 0.1, halfW * 1.88, 0.008), glassMat, [-0.14, 1.09, 0]);
        addMesh(body, createChamferedBoxGeometry(0.36, 0.1, halfW * 1.88, 0.008), glassMat, [-0.66, 1.09, 0]);
        // Rear roof metal luggage rack
        for (const zOff of [-0.36, 0.36]) {
          addMesh(body, new THREE.CylinderGeometry(0.016, 0.016, 0.72, 8), steelBrightMat, [-0.56, 1.24, zOff], [0, 0, Math.PI / 2], 'roof_rack');
        }
        for (const xOff of [-0.9, -0.22]) {
          addMesh(body, new THREE.CylinderGeometry(0.016, 0.016, 0.74, 8), steelBrightMat, [xOff, 1.24, 0], [Math.PI / 2, 0, 0]);
        }
      } else {
        // v4.png: Windowless rusted white cargo van with side body crease & roof rust blotches
        addMesh(body, createChamferedBoxGeometry(1.48, 0.04, halfW * 2.04, 0.008), rustSteelMat, [-0.34, 0.44, 0]);
      }
    }
  } else if (cfg.chassisType === 'bus' || cfg.chassisType === 'fire_truck') {
    frontX = 1.36;
    rearX = -1.36;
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
    addWheelArchEyebrows(body, [0.84, -0.82], 0.25, 0.25, halfW, steelDarkMat);

    if (cfg.chassisType === 'fire_truck') {
      // v10.png: Weathered crimson & rust cab-over fire engine + top red hose reel + twin side chrome suction pipes + pump gauge panel
      addFrontGrilleAndBumpers(body, frontX, rearX, chassisBaseY, halfW, steelDarkMat, steelBrightMat, 5);
      addMesh(body, createChamferedBoxGeometry(0.84, 0.82, halfW * 2, 0.034), bodyMat, [0.88, 0.66, 0], [0, 0, 0], 'fire_cab');
      addMesh(body, createChamferedBoxGeometry(1.74, 0.74, halfW * 1.98, 0.026), bodyMat, [-0.42, 0.63, 0], [0, 0, 0], 'fire_body');
      addMesh(body, createChamferedBoxGeometry(2.64, 0.12, halfW * 2.06, 0.018), steelBrightMat, [0, 0.25, 0]);
      // Side pump panel with real pressure gauge dials
      const pumpMat = makeDecalMat('pump_gauges', '#7f878f');
      for (const side of [-1, 1]) {
        addMesh(body, createChamferedBoxGeometry(0.56, 0.42, 0.04, 0.01), pumpMat, [-0.08, 0.62, side * (halfW + 0.01)], [0, 0, 0], `pump_panel_${side}`);
        addMesh(body, createChamferedBoxGeometry(0.46, 0.42, 0.04, 0.01), steelBrightMat, [-0.84, 0.62, side * (halfW + 0.01)]);
        addMesh(body, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 14), accentMat, [-0.08, 0.49, side * (halfW + 0.045)], [Math.PI / 2, 0, 0]);
        // Twin heavy chrome hard-suction pipes strapped along upper side rails (iconic in v10.png!)
        addMesh(body, new THREE.CylinderGeometry(0.042, 0.042, 1.56, 12), steelBrightMat, [-0.44, 0.94, side * (halfW + 0.04)], [0, 0, Math.PI / 2], `suction_pipe_top_${side}`);
        addMesh(body, new THREE.CylinderGeometry(0.042, 0.042, 1.56, 12), steelBrightMat, [-0.44, 0.83, side * (halfW + 0.04)], [0, 0, Math.PI / 2], `suction_pipe_bot_${side}`);
      }
      // Broken/weathered split twin windshields + roof red/silver lightbar
      addMesh(body, createChamferedBoxGeometry(0.06, 0.36, halfW * 0.82, 0.01), glassMat, [1.29, 0.84, 0.25]);
      addMesh(body, createChamferedBoxGeometry(0.06, 0.36, halfW * 0.82, 0.01), glassMat, [1.29, 0.84, -0.25]);
      addMesh(body, createChamferedBoxGeometry(0.14, 0.09, 0.84, 0.018), taillightMat, [1.02, 1.11, 0], [0, 0, 0], 'fire_beacon');
      addMesh(body, createChamferedBoxGeometry(0.14, 0.095, 0.24, 0.018), steelBrightMat, [1.02, 1.11, 0]);
      addSideMirrors(body, 1.24, 0.8, halfW, steelBrightMat, steelDarkMat);
      // Top-mounted red fire hose reel (distinctive feature in v10.png!)
      addMesh(body, new THREE.CylinderGeometry(0.18, 0.18, 0.44, 20), bodyMat, [-0.14, 1.15, 0], [Math.PI / 2, 0, 0], 'top_hose_reel');
      addMesh(body, new THREE.CylinderGeometry(0.21, 0.21, 0.03, 20), steelBrightMat, [-0.14, 1.15, 0.23], [Math.PI / 2, 0, 0]);
      addMesh(body, new THREE.CylinderGeometry(0.21, 0.21, 0.03, 20), steelBrightMat, [-0.14, 1.15, -0.23], [Math.PI / 2, 0, 0]);
      // Compact rear roof ladder rails
      addMesh(body, createChamferedBoxGeometry(0.86, 0.045, 0.045, 0.008), steelBrightMat, [-0.82, 1.05, 0.2], [0, 0, 0], 'ladder_rail_l');
      addMesh(body, createChamferedBoxGeometry(0.86, 0.045, 0.045, 0.008), steelBrightMat, [-0.82, 1.05, -0.2], [0, 0, 0], 'ladder_rail_r');
    } else if (spec.id === 'city_bus') {
      // v3.png: Weathered dirty-white city transit bus with colorful "WARZONE SURVIVE" side graffiti + wipers + twin roof hatches
      addFrontGrilleAndBumpers(body, frontX, rearX, chassisBaseY, halfW, steelDarkMat, steelDarkMat, 3);
      const busHull = createBeveledProfileGeometry(
        [
          [-1.32, 0.26],
          [1.3, 0.26],
          [1.33, 0.56],
          [1.26, 1.1],
          [-1.28, 1.12],
          [-1.33, 0.96],
        ],
        halfW * 2,
        0.04,
        0.04,
        3
      );
      addMesh(body, busHull, bodyMat, [0, 0, 0], [0, 0, 0], 'bus_hull');
      addMesh(body, createChamferedBoxGeometry(2.66, 0.11, halfW * 2.04, 0.016), steelDarkMat, [0, 0.25, 0]);
      addMesh(body, createChamferedBoxGeometry(0.06, 0.44, halfW * 1.82, 0.012), glassMat, [1.29, 0.84, 0], [0, 0, 0.1], 'windshield');
      // Twin front windshield wipers
      for (const zOff of [-0.24, 0.24]) {
        addMesh(body, new THREE.BoxGeometry(0.025, 0.24, 0.016), steelDarkMat, [1.33, 0.72, zOff], [0.22, 0, 0.1]);
      }
      for (let i = 0; i < 5; i++) {
        addMesh(body, createChamferedBoxGeometry(0.38, 0.34, halfW * 2.04, 0.012), glassMat, [-0.94 + i * 0.47, 0.86, 0]);
      }
      // Colorful "WARZONE SURVIVE" side graffiti panels on lower flanks!
      const graffitiMat = makeDecalMat('bus_graffiti', '#c2c0b6');
      for (const side of [-1, 1]) {
        addMesh(body, new THREE.BoxGeometry(2.04, 0.36, 0.018), graffitiMat, [-0.04, 0.48, side * (halfW + 0.012)], [0, 0, 0], `bus_graffiti_${side}`);
      }
      addSideMirrors(body, 1.28, 0.82, halfW, steelDarkMat, steelDarkMat);
      // Twin roof escape hatches
      addMesh(body, createChamferedBoxGeometry(0.46, 0.075, 0.56, 0.016), secondaryMat, [0.46, 1.15, 0]);
      addMesh(body, createChamferedBoxGeometry(0.46, 0.075, 0.56, 0.016), secondaryMat, [-0.52, 1.15, 0]);
    } else {
      // v13.png: Conventional-Nose Armored American School Bus (dirty ochre-grey) with protruding engine hood, slatted grille, wire-mesh split windshield, bolted steel side window armor plates, curved front bulldozer plow blade!
      frontX = 1.42;
      hoodX = 1.16;
      hoodY = 0.7;
      const schoolBusBody = createBeveledProfileGeometry(
        [
          [-1.32, 0.26],
          [0.92, 0.26],
          [0.92, 1.12],
          [-1.28, 1.12],
          [-1.33, 0.96],
        ],
        halfW * 2,
        0.036,
        0.036,
        3
      );
      addMesh(body, schoolBusBody, bodyMat, [0, 0, 0], [0, 0, 0], 'bus_hull');
      // Iconic protruding American school bus front engine hood
      const busNose = createBeveledProfileGeometry(
        [
          [0.86, 0.28],
          [1.42, 0.3],
          [1.44, 0.64],
          [1.34, 0.72],
          [0.86, 0.76],
        ],
        halfW * 1.56,
        0.028,
        0.028,
        2
      );
      addMesh(body, busNose, bodyMat, [0, 0, 0], [0, 0, 0], 'school_bus_hood');
      // Slatted nose radiator grille
      addMesh(body, createChamferedBoxGeometry(0.05, 0.26, halfW * 1.05, 0.008), steelDarkMat, [1.43, 0.52, 0]);
      for (let i = 0; i < 6; i++) {
        addMesh(body, new THREE.BoxGeometry(0.06, 0.018, halfW * 0.96), steelBrightMat, [1.44, 0.42 + i * 0.04, 0]);
      }
      // Wire-mesh split windshield
      addMesh(body, createChamferedBoxGeometry(0.06, 0.34, halfW * 0.82, 0.01), wireMeshMat, [0.92, 0.92, 0.24], [0, 0, 0.12], 'windshield_l');
      addMesh(body, createChamferedBoxGeometry(0.06, 0.34, halfW * 0.82, 0.01), wireMeshMat, [0.92, 0.92, -0.24], [0, 0, 0.12], 'windshield_r');
      // Bolted dark steel window armor plates with armored viewing slits along both sides
      for (let i = 0; i < 5; i++) {
        const wx = -1.04 + i * 0.44;
        for (const side of [-1, 1]) {
          addMesh(body, createChamferedBoxGeometry(0.38, 0.34, 0.045, 0.01), secondaryMat, [wx, 0.86, side * (halfW + 0.018)], [0, 0, 0], `armor_window_${i}_${side}`);
          addMesh(body, new THREE.BoxGeometry(0.28, 0.055, 0.055), glassMat, [wx, 0.9, side * (halfW + 0.022)]);
        }
      }
      addMesh(body, createChamferedBoxGeometry(0.46, 0.08, 0.56, 0.016), secondaryMat, [0.24, 1.15, 0]);
      addMesh(body, createChamferedBoxGeometry(0.46, 0.08, 0.56, 0.016), secondaryMat, [-0.62, 1.15, 0]);
      addSideMirrors(body, 0.96, 0.86, halfW, steelDarkMat, steelDarkMat);
      // Massive curved steel front bulldozer plow blade (iconic in v13.png!)
      const plowBlade = createBeveledProfileGeometry(
        [
          [1.56, 0.14],
          [1.76, 0.14],
          [1.64, 0.34],
          [1.62, 0.54],
          [1.72, 0.66],
          [1.56, 0.68],
          [1.48, 0.42],
        ],
        halfW * 2.38,
        0.016,
        0.016,
        2
      );
      addMesh(body, plowBlade, secondaryMat, [0, 0, 0], [0, 0, 0], 'war_bus_dozer_plow');
      for (const side of [-1, 1]) {
        addMesh(body, createChamferedBoxGeometry(0.36, 0.08, 0.08, 0.01), steelDarkMat, [1.44, 0.32, side * 0.34]);
        addMesh(body, createChamferedBoxGeometry(0.06, 0.54, 0.05, 0.008), rustSteelMat, [1.62, 0.4, side * 0.46]);
      }
      // Rear bumper
      addMesh(body, createChamferedBoxGeometry(0.11, 0.14, halfW * 2.08, 0.02), steelDarkMat, [rearX - 0.02, chassisBaseY + 0.04, 0]);
    }
  } else if (cfg.chassisType === 'suv' || cfg.chassisType === 'pickup') {
    frontX = 1.22;
    rearX = -1.18;
    halfW = 0.52;
    roofY = 1.02;
    turretX = cfg.chassisType === 'pickup' ? -0.52 : -0.16;
    hoodX = 0.78;
    hoodY = 0.66;
    chassisBaseY = 0.32;

    for (const wx of [0.74, -0.72]) {
      for (const side of [-1, 1]) {
        addWheel(wx, 0.26, side * (halfW + 0.04), 0.26, 0.2);
      }
    }

    if (cfg.chassisType === 'suv') {
      // v11.png: Weathered battleship-grey 2-door JEEP WRANGLER with iconic 7-slot vertical front grille, round headlights, flared flat wheel fenders, 4 massive triangular rusty steel front bumper ram blades, wire-mesh windows, roof turret!
      skipStandardLights = true;
      const jeepLower = createBeveledProfileGeometry(
        [
          [-1.08, 0.34],
          [1.12, 0.34],
          [1.14, 0.68],
          [0.4, 0.72],
          [-1.06, 0.7],
          [-1.1, 0.48],
        ],
        halfW * 1.92,
        0.028,
        0.028,
        2
      );
      addMesh(body, jeepLower, bodyMat, [0, 0, 0], [0, 0, 0], 'lower_hull');
      addMesh(body, createChamferedBoxGeometry(2.2, 0.1, halfW * 1.86, 0.016), steelDarkMat, [0, 0.3, 0]);

      // Flat flared Jeep Wrangler off-road fender flares over wheels
      for (const wx of [0.74, -0.72]) {
        for (const side of [-1, 1]) {
          addMesh(body, createChamferedBoxGeometry(0.62, 0.06, 0.14, 0.012), steelDarkMat, [wx, 0.56, side * (halfW + 0.04)]);
        }
      }

      // Iconic Jeep 7-Slot Vertical Front Grille + Twin Round Headlights!
      addMesh(body, createChamferedBoxGeometry(0.06, 0.32, halfW * 1.84, 0.01), bodyMat, [1.13, 0.52, 0], [0, 0, 0], 'jeep_face');
      for (let i = -3; i <= 3; i++) {
        addMesh(body, createChamferedBoxGeometry(0.04, 0.22, 0.044, 0.006), steelDarkMat, [1.16, 0.52, i * 0.072], [0, 0, 0], `jeep_slot_${i}`);
      }
      for (const side of [-1, 1]) {
        addMesh(body, new THREE.CylinderGeometry(0.078, 0.078, 0.05, 16), steelDarkMat, [1.15, 0.54, side * 0.35], [0, 0, Math.PI / 2]);
        addMesh(body, new THREE.CylinderGeometry(0.064, 0.064, 0.055, 16), headlightMat, [1.16, 0.54, side * 0.35], [0, 0, Math.PI / 2], side > 0 ? 'headlight_l' : 'headlight_r');
        // Square rear Jeep taillights
        addMesh(body, createChamferedBoxGeometry(0.06, 0.12, 0.1, 0.01), taillightMat, [-1.1, 0.54, side * 0.4]);
      }

      // Boxy Jeep Hardtop Cabin + Wire-Mesh Windshield & Side Windows
      const jeepCab = createBeveledProfileGeometry(
        [
          [-1.02, 0.68],
          [0.44, 0.68],
          [0.32, 1.04],
          [-0.96, 1.04],
        ],
        halfW * 1.8,
        0.026,
        0.026,
        2
      );
      addMesh(body, jeepCab, bodyMat, [0, 0, 0], [0, 0, 0], 'suv_cabin');
      addMesh(body, createChamferedBoxGeometry(0.06, 0.34, halfW * 1.62, 0.01), wireMeshMat, [0.39, 0.86, 0], [0, 0, 0.32], 'windshield');
      addMesh(body, createChamferedBoxGeometry(1.06, 0.26, halfW * 1.84, 0.01), wireMeshMat, [-0.34, 0.86, 0]);
      addSideMirrors(body, 0.36, 0.74, halfW, steelDarkMat, steelDarkMat);

      // Heavy front bumper + 4 massive triangular rusty steel ram blades (signature of v11.png!)
      addMesh(body, createChamferedBoxGeometry(0.16, 0.18, halfW * 2.12, 0.018), steelDarkMat, [1.22, 0.38, 0], [0, 0, 0], 'front_bumper');
      for (const zBlade of [-0.42, -0.15, 0.15, 0.42]) {
        const bladeGeom = createBeveledProfileGeometry(
          [
            [1.24, 0.26],
            [1.56, 0.32],
            [1.24, 0.58],
          ],
          0.055,
          0.008,
          0.008,
          2
        );
        addMesh(body, bladeGeom, rustSteelMat, [0, 0, zBlade], [0, 0, 0], `jeep_ram_blade_${zBlade}`);
      }
      // Rear bumper + spare tire
      addMesh(body, createChamferedBoxGeometry(0.12, 0.14, halfW * 2.02, 0.016), steelDarkMat, [-1.14, 0.36, 0]);
      const rearSpare = buildRealisticWheelGroup(0.24, 0.17, wheelMats, false, 'rear_spare');
      rearSpare.position.set(-1.22, 0.64, 0);
      rearSpare.rotation.y = Math.PI / 2;
      body.add(rearSpare);
    } else {
      // v12.png: Weathered battleship-grey Armored Single-Cab Pickup — wire-mesh window cages, 5 cab roof spikes, vertical bullbar, side step tubes, OPEN truck bed (NO rollbar!), twin low spinning sawblades!
      addWheelArchEyebrows(body, [0.74, -0.72], 0.26, 0.265, halfW + 0.02, steelDarkMat);
      const pickupLower = createBeveledProfileGeometry(
        [
          [-1.14, 0.32],
          [1.16, 0.32],
          [1.19, 0.56],
          [1.1, 0.68],
          [0.42, 0.72],
          [-1.12, 0.7],
          [-1.16, 0.48],
        ],
        halfW * 2,
        0.032,
        0.032,
        3
      );
      addMesh(body, pickupLower, bodyMat, [0, 0, 0], [0, 0, 0], 'lower_hull');
      addMesh(body, createChamferedBoxGeometry(2.28, 0.1, halfW * 1.92, 0.016), steelDarkMat, [0, 0.3, 0]);
      addFrontGrilleAndBumpers(body, frontX, rearX, chassisBaseY, halfW, steelDarkMat, steelDarkMat, 4);

      const pickupCab = createBeveledProfileGeometry(
        [
          [-0.26, 0.68],
          [0.52, 0.68],
          [0.34, 1.02],
          [-0.24, 1.02],
        ],
        halfW * 1.86,
        0.028,
        0.028,
        3
      );
      addMesh(body, pickupCab, bodyMat, [0, 0, 0], [0, 0, 0], 'pickup_cab');
      // Wire-mesh armored cages over windshield & side windows
      addMesh(body, createChamferedBoxGeometry(0.06, 0.36, halfW * 1.68, 0.01), wireMeshMat, [0.43, 0.84, 0], [0, 0, 0.44], 'windshield');
      addMesh(body, createChamferedBoxGeometry(0.52, 0.27, halfW * 1.9, 0.01), wireMeshMat, [0.06, 0.84, 0]);
      addSideMirrors(body, 0.4, 0.74, halfW, steelDarkMat, steelDarkMat);

      // 5 Steel Spikes Welded Across the Cab Roof (iconic in v12.png!)
      for (let s = -2; s <= 2; s++) {
        addMesh(body, new THREE.ConeGeometry(0.028, 0.14, 8), rustSteelMat, [0.24, 1.09, s * 0.17], [0, 0, -0.22], `roof_spike_${s}`);
      }

      // Heavy Vertical Steel Bullbar on Front + Tubular Side Step Bars
      for (const side of [-1, 1]) {
        addMesh(body, createChamferedBoxGeometry(0.08, 0.34, 0.06, 0.01), steelDarkMat, [1.24, 0.5, side * 0.26]);
        addMesh(body, new THREE.CylinderGeometry(0.032, 0.032, 0.88, 10), steelDarkMat, [0.02, 0.26, side * (halfW + 0.06)], [0, 0, Math.PI / 2]);
      }
      addMesh(body, createChamferedBoxGeometry(0.06, 0.055, 0.68, 0.01), steelDarkMat, [1.26, 0.64, 0]);
      addMesh(body, createChamferedBoxGeometry(0.06, 0.055, 0.68, 0.01), steelDarkMat, [1.26, 0.48, 0]);

      // Recessed Open Pickup Bed (Clean open bed with side walls & floor — NO rollbar!)
      addMesh(body, createChamferedBoxGeometry(0.84, 0.06, halfW * 1.72, 0.01), steelDarkMat, [-0.7, 0.68, 0]);
      addMesh(body, createChamferedBoxGeometry(0.84, 0.14, 0.09, 0.012), bodyMat, [-0.7, 0.73, halfW - 0.05]);
      addMesh(body, createChamferedBoxGeometry(0.84, 0.14, 0.09, 0.012), bodyMat, [-0.7, 0.73, -(halfW - 0.05)]);
      addMesh(body, createChamferedBoxGeometry(0.09, 0.14, halfW * 1.92, 0.012), bodyMat, [-1.08, 0.73, 0]);

      // Twin Low-Mounted Hydraulic Spinning Circular Sawblades (preserve sawblade_-1 and sawblade_1 names!)
      for (const side of [-1, 1]) {
        addMesh(body, createChamferedBoxGeometry(0.46, 0.075, 0.08, 0.012), steelDarkMat, [1.3, 0.24, side * 0.34]);
        const sawGroup = new THREE.Group();
        sawGroup.name = `sawblade_${side}`;
        sawGroup.position.set(1.56, 0.24, side * 0.34);
        addMesh(sawGroup, new THREE.CylinderGeometry(0.3, 0.3, 0.028, 24), steelBrightMat, [0, 0, 0]);
        addMesh(sawGroup, new THREE.CylinderGeometry(0.095, 0.095, 0.05, 14), rustSteelMat, [0, 0, 0]);
        for (let t = 0; t < 12; t++) {
          const ang = (t / 12) * Math.PI * 2;
          addMesh(
            sawGroup,
            new THREE.ConeGeometry(0.036, 0.095, 4),
            steelBrightMat,
            [Math.cos(ang) * 0.31, 0, Math.sin(ang) * 0.31],
            [0, -ang, -Math.PI / 2]
          );
        }
        body.add(sawGroup);
      }
    }
  } else {
    // v14.png: Massive 6x6 Battleship-Grey MRAP Armored War Truck — long protruding slatted engine hood, spiked rusty steel front bulldozer plow, wire-mesh split windshield & cab doors, 3 small louvered side troop windows, 6 giant off-road wheels with muddy fenders, shielded roof autocannon turret!
    frontX = 1.48;
    rearX = -1.36;
    halfW = 0.56;
    roofY = 1.12;
    turretX = -0.18;
    hoodX = 1.12;
    hoodY = 0.76;
    chassisBaseY = 0.32;

    for (const wx of [0.92, -0.02, -0.88]) {
      for (const side of [-1, 1]) {
        addWheel(wx, 0.28, side * (halfW + 0.055), 0.28, 0.23, `apc_wheel_${wx}_${side}`);
      }
    }
    addWheelArchEyebrows(body, [0.92, -0.02, -0.88], 0.28, 0.29, halfW + 0.03, steelDarkMat);

    // High Armored Rear Troop Box + Cab
    const mrapBody = createBeveledProfileGeometry(
      [
        [-1.32, 0.36],
        [0.72, 0.36],
        [0.72, 0.78],
        [0.58, 1.12],
        [-1.26, 1.12],
        [-1.34, 0.92],
      ],
      halfW * 2.02,
      0.032,
      0.032,
      2
    );
    addMesh(body, mrapBody, bodyMat, [0, 0, 0], [0, 0, 0], 'apc_main_hull');

    // Long Protruding Slatted MRAP Engine Hood (signature silhouette of v14.png!)
    const mrapHood = createBeveledProfileGeometry(
      [
        [0.64, 0.36],
        [1.42, 0.36],
        [1.46, 0.68],
        [1.36, 0.78],
        [0.64, 0.82],
      ],
      halfW * 1.56,
      0.026,
      0.026,
      2
    );
    addMesh(body, mrapHood, bodyMat, [0, 0, 0], [0, 0, 0], 'mrap_engine_hood');
    // Slatted Armored Radiator Grille
    addMesh(body, createChamferedBoxGeometry(0.05, 0.3, halfW * 1.06, 0.008), steelDarkMat, [1.45, 0.56, 0]);
    for (let i = 0; i < 6; i++) {
      addMesh(body, new THREE.BoxGeometry(0.06, 0.02, halfW * 0.96), steelBrightMat, [1.46, 0.44 + i * 0.044, 0]);
    }

    // Wire-mesh Split Armored Windshield & Cab Door Windows
    addMesh(body, createChamferedBoxGeometry(0.06, 0.32, halfW * 0.78, 0.01), wireMeshMat, [0.65, 0.95, 0.24], [0, 0, 0.34], 'windshield_l');
    addMesh(body, createChamferedBoxGeometry(0.06, 0.32, halfW * 0.78, 0.01), wireMeshMat, [0.65, 0.95, -0.24], [0, 0, 0.34], 'windshield_r');
    addMesh(body, createChamferedBoxGeometry(0.42, 0.24, halfW * 2.06, 0.01), wireMeshMat, [0.34, 0.92, 0]);

    // 3 Small Louvered Armored Troop Windows along High Rear Flanks + Side Armor Plates
    for (let i = 0; i < 3; i++) {
      const wx = -0.14 - i * 0.42;
      for (const side of [-1, 1]) {
        addMesh(body, createChamferedBoxGeometry(0.26, 0.16, 0.045, 0.008), wireMeshMat, [wx, 0.94, side * (halfW + 0.022)]);
        addMesh(body, createChamferedBoxGeometry(0.36, 0.24, 0.05, 0.01), secondaryMat, [wx, 0.62, side * (halfW + 0.028)]);
      }
    }
    addSideMirrors(body, 0.62, 0.86, halfW, steelDarkMat, steelDarkMat);

    // Massive Spiked Rusty Steel Front Bulldozer Plow (iconic in v14.png!)
    const mrapPlow = createBeveledProfileGeometry(
      [
        [1.58, 0.14],
        [1.82, 0.14],
        [1.68, 0.36],
        [1.66, 0.58],
        [1.76, 0.72],
        [1.58, 0.72],
        [1.5, 0.44],
      ],
      halfW * 2.42,
      0.018,
      0.018,
      2
    );
    addMesh(body, mrapPlow, rustSteelMat, [0, 0, 0], [0, 0, 0], 'mrap_spiked_plow');
    for (let s = -2; s <= 2; s++) {
      addMesh(body, new THREE.ConeGeometry(0.045, 0.24, 8), steelBrightMat, [1.82, 0.34, s * 0.27], [0, 0, -Math.PI / 2], `mrap_plow_spike_${s}`);
    }
    for (const side of [-1, 1]) {
      addMesh(body, createChamferedBoxGeometry(0.34, 0.09, 0.09, 0.01), steelDarkMat, [1.46, 0.34, side * 0.36]);
    }
    addMesh(body, createChamferedBoxGeometry(0.14, 0.24, 0.74, 0.014), steelDarkMat, [-1.32, 0.68, 0]);
  }

  // --- Multi-Element Headlights & Taillights ---
  if (!skipStandardLights) {
    for (const side of [-1, 1]) {
      addMesh(body, createChamferedBoxGeometry(0.06, 0.125, 0.22, 0.012), steelBrightMat, [frontX + 0.005, chassisBaseY + 0.22, side * halfW * 0.66]);
      addMesh(body, createChamferedBoxGeometry(0.065, 0.095, 0.18, 0.012), headlightMat, [frontX + 0.016, chassisBaseY + 0.22, side * halfW * 0.66], [0, 0, 0], side > 0 ? 'headlight_l' : 'headlight_r');
      addMesh(body, createChamferedBoxGeometry(0.06, 0.12, 0.22, 0.012), steelDarkMat, [rearX - 0.005, chassisBaseY + 0.24, side * halfW * 0.66]);
      addMesh(body, createChamferedBoxGeometry(0.065, 0.095, 0.18, 0.012), taillightMat, [rearX - 0.016, chassisBaseY + 0.24, side * halfW * 0.66], [0, 0, 0], side > 0 ? 'taillight_l' : 'taillight_r');
    }
  }

  // --- Live Garage Upgrade Visuals ---
  if (engineLv >= 1) {
    const nitroMat = new THREE.MeshStandardMaterial({
      color: engineLv >= 6 ? '#7be8ff' : '#ffc461',
      emissive: engineLv >= 6 ? '#7be8ff' : '#ff9830',
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    addMesh(body, createChamferedBoxGeometry(0.32, 0.14, 0.28, 0.022), steelBrightMat, [hoodX, hoodY + 0.08, 0], [0, 0, 0], 'upgrade_engine_blower');
    addMesh(body, new THREE.CylinderGeometry(0.042, 0.042, 0.05, 14), taillightMat, [hoodX + 0.16, hoodY + 0.09, 0.065], [0, 0, Math.PI / 2]);
    addMesh(body, new THREE.CylinderGeometry(0.042, 0.042, 0.05, 14), taillightMat, [hoodX + 0.16, hoodY + 0.09, -0.065], [0, 0, Math.PI / 2]);
    addMesh(body, new THREE.CylinderGeometry(0.055, 0.055, 0.2, 14), nitroMat, [rearX - 0.08, chassisBaseY + 0.05, 0.24], [0, 0, Math.PI / 2], 'upgrade_nitro_l');
    addMesh(body, new THREE.CylinderGeometry(0.055, 0.055, 0.2, 14), nitroMat, [rearX - 0.08, chassisBaseY + 0.05, -0.24], [0, 0, Math.PI / 2], 'upgrade_nitro_r');
  }

  if (ramLv >= 1) {
    const ramGroup = new THREE.Group();
    ramGroup.name = 'upgrade_ram_bar';
    const ramX = spec.id === 'saw_pickup' ? frontX + 0.04 : frontX + 0.12;
    addMesh(ramGroup, createChamferedBoxGeometry(0.14, 0.24, halfW * 2.15, 0.02), steelDarkMat, [ramX, chassisBaseY + 0.16, 0]);
    const spikeCount = ramLv >= 5 ? 5 : 3;
    for (let i = 0; i < spikeCount; i++) {
      const t = (i / (spikeCount - 1)) * 2 - 1;
      addMesh(ramGroup, new THREE.ConeGeometry(0.05, 0.24, 10), steelBrightMat, [ramX + 0.16, chassisBaseY + 0.16, t * halfW * 0.85], [0, 0, -Math.PI / 2]);
    }
    body.add(ramGroup);
  }

  if (armorLv >= 1) {
    const armorGroup = new THREE.Group();
    armorGroup.name = 'upgrade_armor_plates';
    for (const side of [-1, 1]) {
      addMesh(armorGroup, createChamferedBoxGeometry(1.36, 0.22, 0.075, 0.016), steelDarkMat, [0, chassisBaseY + 0.18, side * (halfW + 0.045)]);
      addMesh(armorGroup, createChamferedBoxGeometry(1.26, 0.05, 0.088, 0.01), accentMat, [0, chassisBaseY + 0.26, side * (halfW + 0.045)]);
    }
    body.add(armorGroup);
  }

  // --- Live 360° Roof-Mounted Turret Module ---
  if (showTurret) {
    const turretSpec = VEHICLE_TURRET_MODULES[turretMod] ?? VEHICLE_TURRET_MODULES.minigun;
    const turretAccentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(turretSpec.accentHex),
      emissive: new THREE.Color(turretSpec.accentHex),
      emissiveIntensity: turretMod === 'minigun' ? 0.28 : 1.3,
      metalness: 0.62,
      roughness: 0.28,
    });

    const turretGroup = new THREE.Group();
    turretGroup.name = 'vehicle_turret_group';
    turretGroup.position.set(turretX, roofY + 0.02, 0);

    addMesh(turretGroup, new THREE.CylinderGeometry(0.24, 0.28, 0.1, 22), steelDarkMat, [0, 0.05, 0]);
    addMesh(turretGroup, new THREE.CylinderGeometry(0.18, 0.2, 0.12, 20), steelBrightMat, [0, 0.15, 0]);
    // Armored gunner shield on War APC / War SUV / Turret Van
    if (spec.id === 'war_apc' || spec.id === 'war_suv' || spec.id === 'turret_van') {
      addMesh(turretGroup, createChamferedBoxGeometry(0.05, 0.26, 0.42, 0.01), secondaryMat, [0.22, 0.29, 0], [0, 0, -0.18], 'turret_gun_shield');
    }

    if (turretMod === 'minigun') {
      addMesh(turretGroup, createChamferedBoxGeometry(0.32, 0.2, 0.24, 0.022), steelDarkMat, [-0.04, 0.28, 0]);
      addMesh(turretGroup, new THREE.CylinderGeometry(0.11, 0.11, 0.16, 18), turretAccentMat, [-0.04, 0.26, 0.19], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        addMesh(
          turretGroup,
          new THREE.CylinderGeometry(0.018, 0.018, 0.64, 10),
          steelBrightMat,
          [0.42, 0.28 + Math.cos(ang) * 0.052, Math.sin(ang) * 0.052],
          [0, 0, -Math.PI / 2]
        );
      }
      addMesh(turretGroup, new THREE.CylinderGeometry(0.075, 0.075, 0.05, 18), turretAccentMat, [0.58, 0.28, 0], [0, 0, -Math.PI / 2]);
    } else if (turretMod === 'flamer') {
      addMesh(turretGroup, createChamferedBoxGeometry(0.34, 0.18, 0.22, 0.022), steelDarkMat, [0, 0.26, 0]);
      addMesh(turretGroup, new THREE.CylinderGeometry(0.085, 0.085, 0.36, 16), turretAccentMat, [-0.06, 0.3, 0.16], [0, 0, Math.PI / 2]);
      addMesh(turretGroup, new THREE.CylinderGeometry(0.085, 0.085, 0.36, 16), turretAccentMat, [-0.06, 0.3, -0.16], [0, 0, Math.PI / 2]);
      addMesh(turretGroup, new THREE.CylinderGeometry(0.065, 0.075, 0.56, 16), steelBrightMat, [0.36, 0.27, 0], [0, 0, -Math.PI / 2]);
      addMesh(turretGroup, new THREE.SphereGeometry(0.065, 14, 14), turretAccentMat, [0.66, 0.27, 0]);
    } else {
      addMesh(turretGroup, new THREE.CylinderGeometry(0.08, 0.12, 0.44, 16), steelBrightMat, [0, 0.38, 0]);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18 - i * 0.025, 0.022, 12, 24), turretAccentMat);
        ring.position.set(0, 0.28 + i * 0.12, 0);
        ring.rotation.x = Math.PI / 2;
        turretGroup.add(ring);
      }
      addMesh(turretGroup, new THREE.SphereGeometry(0.12, 18, 18), turretAccentMat, [0, 0.66, 0], [0, 0, 0], 'tesla_orb');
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
// 2. PROCEDURAL 3D PLAYABLE HUNTER BUILDER (ALL 6 HUNTERS MATCHED 1:1 TO SHOWCASE ART)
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

  const textures = createRealisticTextures(Boolean(options.isSoftwareGl));
  const accentColor = new THREE.Color(dossier.accentHex);

  const skinHex =
    dossier.id === 'female'
      ? '#dfb494'
      : dossier.id === 'female2'
        ? '#d9a988'
        : dossier.id === 'female3'
          ? '#d6a482'
          : dossier.id === 'male3'
            ? '#c99674'
            : '#d29e7a';

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(skinHex),
    map: textures.skinMicroMap,
    metalness: 0.02,
    roughness: 0.62,
    sheen: 0.25,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#ffddd0'),
  });

  // Exact hair shades matched to hunter_*_showcase_*.jpg
  const hairHex =
    dossier.id === 'female3'
      ? '#9c351e' // Mira: fiery copper-red hair
      : dossier.id === 'male3'
        ? '#78726c' // Demir: weathered grey-brown hair
        : dossier.id === 'male2'
          ? '#4b4642' // Tarık: salt-and-pepper beard/hair
          : dossier.id === 'male'
            ? '#3b2b20' // Kaan: swept dark brown hair & beard
            : '#2c2019'; // Elif & Asya: dark brown hair

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hairHex),
    metalness: 0.08,
    roughness: 0.56,
    sheen: 0.45,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(dossier.id === 'female3' ? '#d9693d' : '#6b5a52'),
  });

  // Exact jacket/parka/coat shades matched to hunter_*_showcase_*.jpg
  const jacketHex =
    dossier.id === 'male'
      ? '#3b4737' // Kaan: olive-drab tactical jacket
      : dossier.id === 'female'
        ? '#4d573e' // Elif: olive-green utility parka
        : dossier.id === 'female2'
          ? '#49533f' // Asya: olive hooded jacket
          : dossier.id === 'male3'
            ? '#473022' // Demir: weathered brown leather trench coat
            : dossier.id === 'male2'
              ? '#4b553d' // Tarık: olive hooded tactical jacket
              : '#4a523c'; // Mira: sleeveless olive utility vest

  const jacketMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(jacketHex),
    bumpMap: dossier.id === 'male3' ? textures.leatherBumpMap : textures.fabricWeaveBumpMap,
    bumpScale: 0.02,
    metalness: 0.06,
    roughness: dossier.id === 'male3' ? 0.56 : 0.78,
    clearcoat: dossier.id === 'male3' ? 0.2 : 0.0,
    sheen: 0.36,
    sheenRoughness: 0.78,
  });

  const pantsHex =
    dossier.id === 'male'
      ? '#3f4638' // Kaan: weathered olive cargo pants
      : dossier.id === 'female'
        ? '#262b30' // Elif: dark charcoal cargo pants
        : dossier.id === 'male2'
          ? '#3d4234' // Tarık: dark olive cargo pants
          : '#25292e'; // Asya, Demir, Mira: charcoal tactical cargo pants

  const pantsMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(pantsHex),
    bumpMap: textures.fabricWeaveBumpMap,
    bumpScale: 0.016,
    metalness: 0.05,
    roughness: 0.85,
    sheen: 0.24,
    sheenRoughness: 0.82,
  });

  const armorMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#8c96a0'),
    map: textures.brushedMetalMap,
    roughnessMap: textures.brushedMetalRoughMap,
    bumpMap: textures.brushedMetalBumpMap,
    bumpScale: 0.012,
    metalness: Math.min(0.92, 0.8 + lvFrac * 0.12),
    roughness: Math.max(0.24, 0.36 - lvFrac * 0.1),
    clearcoat: 0.18,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    map: textures.brushedMetalMap,
    metalness: 0.58,
    roughness: 0.34,
    emissive: totalLv >= 16 ? accentColor : new THREE.Color('#000000'),
    emissiveIntensity: totalLv >= 16 ? 0.18 : 0,
  });

  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#4a2f1d'),
    bumpMap: textures.leatherBumpMap,
    bumpScale: 0.022,
    metalness: 0.06,
    roughness: 0.62,
    clearcoat: 0.16,
  });

  const clothWrapMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8d2c5'),
    bumpMap: textures.fabricWeaveBumpMap,
    bumpScale: 0.02,
    roughness: 0.88,
    metalness: 0.02,
  });

  const shellRedMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b8322a'),
    roughness: 0.38,
    metalness: 0.22,
  });

  const shellBrassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#caa252'),
    metalness: 0.86,
    roughness: 0.28,
  });

  const gunMetalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#323a44'),
    map: textures.brushedMetalMap,
    roughnessMap: textures.brushedMetalRoughMap,
    metalness: 0.88,
    roughness: 0.3,
    clearcoat: 0.2,
  });

  const woodMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#844d2a'),
    map: textures.walnutWoodMap,
    bumpMap: textures.walnutWoodBumpMap,
    bumpScale: 0.016,
    metalness: 0.04,
    roughness: 0.56,
    clearcoat: 0.32,
  });

  const glowMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.25,
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 0.9,
  });

  buildRealisticHumanBody(figure, {
    isFemale,
    isHeavy,
    isMannequin: false,
    pose: 'combat_aim',
    skinMat,
    pantsMat,
    torsoMat: jacketMat,
    leatherMat,
    armorMat,
    accentMat,
    browMat: hairMat,
  });

  // Helper: diagonal shotgun shell bandolier across chest (Asya, Demir, Tarık)
  const addDiagonalBandolier = (shellMatB: THREE.Material = shellRedMat) => {
    addMesh(figure, createChamferedBoxGeometry(0.072, 0.58, 0.032, 0.008), leatherMat, [0.0, 1.4, 0.155], [0, 0, -0.62], 'chest_bandolier');
    for (let i = -2; i <= 2; i++) {
      const t = i * 0.068;
      const sx = t * Math.cos(-0.62);
      const sy = 1.4 + t * Math.sin(-0.62) + 0.01;
      addMesh(figure, new THREE.CylinderGeometry(0.014, 0.014, 0.056, 10), i % 2 === 0 ? shellRedMat : shellMatB, [sx, sy, 0.175], [0, 0, -0.62]);
      addMesh(figure, new THREE.CylinderGeometry(0.015, 0.015, 0.016, 10), shellBrassMat, [sx - 0.015, sy - 0.02, 0.175], [0, 0, -0.62]);
    }
  };

  // Helper: brushed steel knee pads (Asya, Tarık, Mira)
  const addSteelKneePads = () => {
    for (const side of [-1, 1]) {
      addMesh(figure, createChamferedBoxGeometry(0.135, 0.15, 0.065, 0.024), armorMat, [side * 0.13, 0.57, 0.088], [0, 0, 0], `knee_pad_${side}`);
    }
  };

  // Helper: thigh-sheathed combat knife
  const addThighKnife = (side: -1 | 1) => {
    addMesh(figure, createChamferedBoxGeometry(0.048, 0.24, 0.042, 0.008), leatherMat, [side * 0.22, 0.8, 0.02], [0, 0, side * 0.08], `thigh_knife_${side}`);
    addMesh(figure, createChamferedBoxGeometry(0.034, 0.09, 0.034, 0.006), gunMetalMat, [side * 0.225, 0.94, 0.02], [0, 0, side * 0.08]);
  };

  // --- Character-Specific Iconic Silhouettes & Contoured Signature Weapons ---
  const weaponGroup = new THREE.Group();
  weaponGroup.name = `hunter_signature_weapon_${dossier.id}`;
  weaponGroup.position.set(0.02, 1.24, 0.37);
  weaponGroup.rotation.set(0.06, 0.38, 0.12);
  figure.add(weaponGroup);

  const buildMiniRifleStock = (mat: THREE.Material, pos: [number, number, number]) => {
    const geom = createBeveledProfileGeometry(
      [
        [0.04, 0.05],
        [-0.34, 0.02],
        [-0.38, -0.11],
        [-0.24, -0.09],
        [-0.08, -0.04],
        [0.04, -0.04],
      ],
      0.075,
      0.01,
      0.01,
      2
    );
    addMesh(weaponGroup, geom, mat, pos);
  };

  switch (dossier.id) {
    case 'male': {
      // Kaan (1:1 to hunter_kaan_showcase.jpg): Olive collared jacket, large olive military backpack, brown leather chest rig with 4 shotgun shells + blue carabiner, swept brown hair + trimmed full beard, cloth-wrapped pump shotgun!
      const backpackMat = new THREE.MeshPhysicalMaterial({
        color: '#4a523c',
        bumpMap: textures.fabricWeaveBumpMap,
        bumpScale: 0.022,
        roughness: 0.84,
      });
      const carabinerMat = new THREE.MeshStandardMaterial({
        color: '#3488d8',
        metalness: 0.82,
        roughness: 0.24,
      });
      // Collared tactical jacket + brown chest rig + 4 shotgun shells + blue aluminum carabiner
      addMesh(figure, new THREE.TorusGeometry(0.125, 0.038, 10, 18), jacketMat, [0, 1.66, 0.0], [Math.PI / 2, 0, 0], 'kaan_collar');
      addMesh(figure, createChamferedBoxGeometry(0.38, 0.28, 0.06, 0.014), leatherMat, [0, 1.4, 0.145], [0, 0, 0], 'kaan_chest_rig');
      for (let i = 0; i < 4; i++) {
        addMesh(figure, new THREE.CylinderGeometry(0.014, 0.014, 0.062, 10), shellRedMat, [-0.09 + i * 0.036, 1.44, 0.182]);
        addMesh(figure, new THREE.CylinderGeometry(0.015, 0.015, 0.018, 10), shellBrassMat, [-0.09 + i * 0.036, 1.41, 0.182]);
      }
      addMesh(figure, new THREE.TorusGeometry(0.028, 0.008, 8, 14), carabinerMat, [0.12, 1.46, 0.182], [0, 0, 0.2], 'kaan_blue_carabiner');
      // Large Olive Military Backpack + shoulder straps
      addMesh(figure, createChamferedBoxGeometry(0.36, 0.48, 0.22, 0.038), backpackMat, [0, 1.42, -0.24], [0, 0, 0], 'kaan_backpack');
      addMesh(figure, createChamferedBoxGeometry(0.28, 0.18, 0.08, 0.02), backpackMat, [0, 1.28, -0.35]);
      for (const side of [-1, 1]) {
        addMesh(figure, createChamferedBoxGeometry(0.062, 0.44, 0.03, 0.008), leatherMat, [side * 0.14, 1.48, 0.14]);
      }
      // Swept brown hair + trimmed full beard
      addMesh(figure, new THREE.SphereGeometry(0.14, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat, [0, 1.92, -0.005]);
      addMesh(figure, new THREE.SphereGeometry(0.095, 16, 12), hairMat, [0, 1.805, 0.045], [0, 0, 0], 'kaan_beard');
      // Dark Steel/Walnut Pump Shotgun with White Cloth Grip Wraps!
      const sgBarrel = createMachinedAxisLathe(
        [
          [-0.18, 0.034],
          [0.64, 0.03],
          [0.68, 0.035],
        ],
        16
      );
      addMesh(weaponGroup, sgBarrel, gunMetalMat, [0, 0.04, 0]);
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.025, 0.025, 0.64, 12), gunMetalMat, [0.18, -0.02, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.28, 0.082, 0.084, 0.018), woodMat, [0.22, -0.02, 0]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.14, 0.088, 0.09, 0.014), clothWrapMat, [0.23, -0.02, 0], [0, 0, 0], 'shotgun_forend_wrap');
      addMesh(weaponGroup, createChamferedBoxGeometry(0.36, 0.12, 0.088, 0.016), gunMetalMat, [-0.14, 0.01, 0]);
      buildMiniRifleStock(woodMat, [-0.32, -0.01, 0]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.12, 0.09, 0.085, 0.014), clothWrapMat, [-0.42, -0.03, 0]);
      break;
    }

    case 'female': {
      // Elif (1:1 to hunter_elif_showcase.jpg): Olive utility parka over dark charcoal hoodie, large camo backpack + rolled sleeping mat underneath, messy dark brown hair bun (NO glowing cyan monocle!), camo-stock sniper rifle with tan scope + folded black bipod!
      const hoodieMat = new THREE.MeshPhysicalMaterial({
        color: '#25292e',
        bumpMap: textures.fabricWeaveBumpMap,
        bumpScale: 0.018,
        roughness: 0.84,
      });
      const camoPackMat = new THREE.MeshPhysicalMaterial({
        color: '#5a5f46',
        bumpMap: textures.fabricWeaveBumpMap,
        bumpScale: 0.024,
        roughness: 0.86,
      });
      const tanScopeMat = new THREE.MeshStandardMaterial({
        color: '#9c8c6c',
        metalness: 0.45,
        roughness: 0.42,
      });
      // Olive parka hem + dark charcoal hoodie collar
      addMesh(figure, createChamferedBoxGeometry(0.45, 0.28, 0.3, 0.024), jacketMat, [0, 1.06, -0.02], [0, 0, 0], 'elif_parka_hem');
      addMesh(figure, new THREE.TorusGeometry(0.132, 0.048, 12, 20), hoodieMat, [0, 1.68, -0.005], [Math.PI / 2, 0, 0], 'elif_hoodie_collar');
      // Large Camo Tactical Backpack + Rolled Sleeping Mat underneath
      addMesh(figure, createChamferedBoxGeometry(0.35, 0.46, 0.22, 0.036), camoPackMat, [0, 1.42, -0.24], [0, 0, 0], 'elif_camo_backpack');
      addMesh(figure, new THREE.CylinderGeometry(0.085, 0.085, 0.42, 16), jacketMat, [0, 1.14, -0.25], [0, 0, Math.PI / 2], 'elif_sleeping_mat');
      for (const side of [-1, 1]) {
        addMesh(figure, createChamferedBoxGeometry(0.055, 0.44, 0.028, 0.008), hoodieMat, [side * 0.13, 1.46, 0.135]);
      }
      // Messy Dark Brown Hair Bun (authentic to showcase art — NO sci-fi monocle!)
      addMesh(figure, new THREE.SphereGeometry(0.138, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat, [0, 1.91, -0.008]);
      addMesh(figure, new THREE.SphereGeometry(0.072, 14, 12), hairMat, [0, 1.95, -0.145], [0, 0, 0], 'elif_hair_bun');
      // Camo-Stock Bolt-Action Sniper Rifle with Cloth-Wrapped Forend, Tan Scope & Folded Black Bipod!
      const sniperBarrel = createMachinedAxisLathe(
        [
          [-0.18, 0.028],
          [0.88, 0.02],
          [0.94, 0.03],
        ],
        16
      );
      addMesh(weaponGroup, sniperBarrel, gunMetalMat, [0, 0.035, 0]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.46, 0.11, 0.082, 0.016), camoPackMat, [-0.08, 0.01, 0]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.24, 0.086, 0.088, 0.014), clothWrapMat, [0.24, 0.01, 0]);
      const tanScope = createMachinedAxisLathe(
        [
          [-0.28, 0.035],
          [-0.18, 0.027],
          [0.08, 0.027],
          [0.18, 0.044],
        ],
        16
      );
      addMesh(weaponGroup, tanScope, tanScopeMat, [0, 0.125, 0], [0, 0, 0], 'elif_tan_scope');
      // Folded black front bipod legs
      for (const side of [-1, 1]) {
        addMesh(weaponGroup, new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8), gunMetalMat, [0.54, -0.035, side * 0.04], [0, 0, 1.38]);
      }
      buildMiniRifleStock(camoPackMat, [-0.34, -0.01, 0]);
      break;
    }

    case 'female2': {
      // Asya (1:1 to hunter_asya_showcase.jpg): Olive hooded jacket, brown leather chest vest + diagonal red/brass shell bandolier, brushed silver steel shoulder pauldrons & knee pads, dual thigh knives, braided bun, scoped AK with taped mag!
      addMesh(figure, new THREE.TorusGeometry(0.132, 0.048, 12, 20), jacketMat, [0, 1.67, -0.005], [Math.PI / 2, 0, 0], 'asya_hood');
      addMesh(figure, createChamferedBoxGeometry(0.42, 0.42, 0.3, 0.024), leatherMat, [0, 1.4, 0], [0, 0, 0], 'asya_vest');
      addDiagonalBandolier(shellRedMat);
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), armorMat, [side * 0.31, 1.59, 0], [0, 0, -side * 0.35], `asya_pauldron_${side}`);
      }
      addSteelKneePads();
      addThighKnife(-1);
      addThighKnife(1);
      // Braided dark brown bun
      addMesh(figure, new THREE.SphereGeometry(0.14, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat, [0, 1.91, -0.012]);
      addMesh(figure, new THREE.SphereGeometry(0.07, 14, 12), hairMat, [0, 1.94, -0.14], [0, 0, 0], 'asya_braided_bun');
      // Scoped AK Rifle with Taped Curved Magazine
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.022, 0.026, 0.88, 16), gunMetalMat, [0.28, 0.04, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.46, 0.12, 0.085, 0.014), gunMetalMat, [-0.08, 0.02, 0]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.24, 0.075, 0.078, 0.012), woodMat, [0.22, 0.02, 0]);
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.026, 0.032, 0.24, 12), gunMetalMat, [-0.06, 0.12, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.082, 0.22, 0.056, 0.01), gunMetalMat, [0.06, -0.14, 0], [0, 0, 0.22]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.088, 0.045, 0.064, 0.006), clothWrapMat, [0.07, -0.14, 0], [0, 0, 0.22]);
      buildMiniRifleStock(woodMat, [-0.3, 0, 0]);
      break;
    }

    case 'male3': {
      // Demir (1:1 to hunter_demir_showcase.jpg): Grey hair topknot + cloth headband, facial scar, full grey-brown beard, fur-lined brown leather trench coat, steel right pauldron + tire left pauldron, diagonal red/green shell bandolier, wrist & waist steel chains, bayonet shotgun!
      const furMat = new THREE.MeshPhysicalMaterial({
        color: '#bfb09c',
        bumpMap: textures.fabricWeaveBumpMap,
        bumpScale: 0.026,
        roughness: 0.92,
        sheen: 0.55,
        sheenRoughness: 0.85,
      });
      const tireArmorMat = new THREE.MeshStandardMaterial({
        color: '#191b1f',
        bumpMap: textures.tireTreadBumpMap,
        bumpScale: 0.032,
        roughness: 0.88,
        metalness: 0.1,
      });
      const shellGreenMat = new THREE.MeshStandardMaterial({
        color: '#34663c',
        roughness: 0.42,
        metalness: 0.2,
      });
      addMesh(figure, new THREE.TorusGeometry(0.175, 0.068, 12, 22), furMat, [0, 1.67, -0.005], [Math.PI / 2, 0, 0], 'fur_collar');
      addMesh(figure, createChamferedBoxGeometry(0.56, 0.6, 0.072, 0.018), jacketMat, [0, 0.7, -0.16], [-0.08, 0, 0], 'demir_coat_back');
      addMesh(figure, createChamferedBoxGeometry(0.21, 0.58, 0.26, 0.018), jacketMat, [-0.25, 0.7, 0], [0, 0, 0.08]);
      addMesh(figure, createChamferedBoxGeometry(0.21, 0.58, 0.26, 0.018), jacketMat, [0.25, 0.7, 0], [0, 0, -0.08]);
      // Left treaded rubber tire pauldron + Right brushed steel pauldron
      addMesh(figure, new THREE.TorusGeometry(0.16, 0.074, 12, 20, Math.PI * 1.25), tireArmorMat, [-0.4, 1.61, 0], [0, Math.PI / 2, -0.35], 'tire_pauldron');
      addMesh(figure, new THREE.SphereGeometry(0.16, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), armorMat, [0.38, 1.6, 0], [0, 0, -0.36], 'demir_steel_pauldron');
      // Diagonal red/green shotgun shell bandolier + forearm & waist steel chains
      addDiagonalBandolier(shellGreenMat);
      addMesh(figure, new THREE.TorusGeometry(0.084, 0.018, 10, 16), armorMat, [-0.26, 1.24, 0.26], [0.6, 0.4, 0]);
      addMesh(figure, new THREE.TorusGeometry(0.084, 0.018, 10, 16), armorMat, [0.3, 1.24, 0.24], [0.6, -0.4, 0]);
      addMesh(figure, new THREE.TorusGeometry(0.24, 0.018, 8, 22), armorMat, [0, 1.04, 0.02], [Math.PI / 2, 0, 0]);
      // Grey hair in topknot + cloth headband + full grey-brown beard
      addMesh(figure, new THREE.SphereGeometry(0.142, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat, [0, 1.91, -0.005]);
      addMesh(figure, new THREE.SphereGeometry(0.062, 12, 10), hairMat, [0, 2.04, -0.05], [0, 0, 0], 'demir_topknot');
      addMesh(figure, new THREE.TorusGeometry(0.138, 0.018, 8, 22), clothWrapMat, [0, 1.95, 0.005], [Math.PI / 2 - 0.12, 0, 0], 'demir_headband');
      addMesh(figure, new THREE.SphereGeometry(0.114, 16, 12), hairMat, [0, 1.8, 0.045]);
      // Heavy Pump Shotgun with Gleaming Steel Bayonet
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.034, 0.038, 0.92, 16), gunMetalMat, [0.26, 0.05, 0], [0, 0, -Math.PI / 2]);
      addMesh(
        weaponGroup,
        createBeveledProfileGeometry(
          [
            [-0.16, -0.018],
            [0.14, -0.018],
            [0.2, 0.012],
            [-0.16, 0.018],
          ],
          0.016,
          0.004,
          0.004,
          2
        ),
        armorMat,
        [0.58, -0.02, 0],
        [0, 0, 0],
        'bayonet_blade'
      );
      addMesh(weaponGroup, createChamferedBoxGeometry(0.42, 0.135, 0.095, 0.016), gunMetalMat, [-0.14, 0.02, 0]);
      buildMiniRifleStock(woodMat, [-0.34, -0.01, 0]);
      break;
    }

    case 'male2': {
      // Tarık (1:1 to hunter_tarik_showcase.jpg): Olive-drab baseball cap, salt-and-pepper full beard, olive hooded jacket, twin steel shoulder pauldrons & forearm bracer, brown leather vest + diagonal shell bandolier & belt pouches, steel knee pads, dual thigh knives, wood-stock AK-47!
      addMesh(figure, new THREE.TorusGeometry(0.135, 0.048, 12, 20), jacketMat, [0, 1.67, -0.005], [Math.PI / 2, 0, 0], 'tarik_hood');
      addMesh(figure, createChamferedBoxGeometry(0.46, 0.44, 0.31, 0.024), leatherMat, [0, 1.4, 0], [0, 0, 0], 'ranger_vest');
      addDiagonalBandolier(shellRedMat);
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.SphereGeometry(0.148, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), armorMat, [side * 0.34, 1.6, 0], [0, 0, -side * 0.35], `tarik_pauldron_${side}`);
        addMesh(figure, createChamferedBoxGeometry(0.11, 0.13, 0.072, 0.012), leatherMat, [side * 0.14, 1.12, 0.175]);
      }
      addMesh(figure, new THREE.CylinderGeometry(0.068, 0.062, 0.18, 12), armorMat, [-0.26, 1.24, 0.22], [0.55, 0.3, 0], 'tarik_bracer');
      addSteelKneePads();
      addThighKnife(-1);
      addThighKnife(1);
      // Olive Baseball Cap + Salt-and-Pepper Full Beard
      addMesh(figure, new THREE.SphereGeometry(0.144, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), jacketMat, [0, 1.94, 0.0], [0, 0, 0], 'ranger_cap');
      addMesh(figure, createChamferedBoxGeometry(0.2, 0.022, 0.145, 0.008), jacketMat, [0, 1.94, 0.145], [0.1, 0, 0]);
      addMesh(figure, new THREE.SphereGeometry(0.104, 16, 12), hairMat, [0, 1.805, 0.045], [0, 0, 0], 'tarik_beard');
      // Wood-Stock AK-47
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.023, 0.026, 0.9, 16), gunMetalMat, [0.28, 0.04, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.46, 0.12, 0.084, 0.016), gunMetalMat, [-0.1, 0.02, 0]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.24, 0.08, 0.08, 0.014), woodMat, [0.22, 0.02, 0]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.082, 0.22, 0.056, 0.01), gunMetalMat, [0.06, -0.14, 0], [0, 0, 0.24]);
      buildMiniRifleStock(woodMat, [-0.32, 0, 0]);
      break;
    }

    case 'female3': {
      // Mira (1:1 to hunter_mira_showcase.jpg): Tousled fiery copper-red hair, brass aviator goggles on forehead, draped dark crimson-burgundy neck scarf, sleeveless olive utility vest, twin spiked steel shoulder pauldrons, leather waist pouches, thigh knife, steel knee pads, cloth-wrapped compact wood/steel carbine!
      const scarfMat = new THREE.MeshPhysicalMaterial({
        color: '#6e2124',
        bumpMap: textures.fabricWeaveBumpMap,
        bumpScale: 0.02,
        roughness: 0.78,
        sheen: 0.45,
        sheenRoughness: 0.72,
      });
      const brassGoggleMat = new THREE.MeshStandardMaterial({
        color: '#b88e46',
        metalness: 0.86,
        roughness: 0.28,
      });
      const goggleGlassMat = new THREE.MeshPhysicalMaterial({
        color: '#32404a',
        metalness: 0.35,
        roughness: 0.08,
        clearcoat: 1.0,
      });
      // Draped dark crimson-burgundy neck scarf
      addMesh(figure, new THREE.TorusGeometry(0.142, 0.054, 12, 22), scarfMat, [0, 1.67, 0.005], [Math.PI / 2, 0, 0], 'crimson_scarf');
      addMesh(figure, createChamferedBoxGeometry(0.16, 0.42, 0.036, 0.01), scarfMat, [-0.14, 1.46, 0.165], [-0.12, 0.1, 0.16], 'scarf_tail');
      // Twin Spiked Brushed Steel Shoulder Pauldrons
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.SphereGeometry(0.14, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), armorMat, [side * 0.31, 1.59, 0], [0, 0, -side * 0.38]);
        addMesh(figure, new THREE.ConeGeometry(0.026, 0.13, 10), armorMat, [side * 0.38, 1.7, 0], [0, 0, -side * 0.55]);
        addMesh(figure, createChamferedBoxGeometry(0.1, 0.11, 0.065, 0.012), leatherMat, [side * 0.13, 1.08, 0.165]);
      }
      addSteelKneePads();
      addThighKnife(1);
      // Tousled Fiery Copper-Red Hair
      addMesh(figure, new THREE.SphereGeometry(0.146, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat, [0, 1.91, -0.015]);
      addMesh(figure, new THREE.SphereGeometry(0.085, 14, 12), hairMat, [-0.09, 1.85, -0.08]);
      addMesh(figure, new THREE.SphereGeometry(0.085, 14, 12), hairMat, [0.09, 1.85, -0.08]);
      // Brass Aviator Goggles Perched on Forehead
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.TorusGeometry(0.04, 0.01, 10, 18), brassGoggleMat, [side * 0.052, 1.955, 0.138]);
        addMesh(
          figure,
          new THREE.CylinderGeometry(0.034, 0.034, 0.026, 16),
          goggleGlassMat,
          [side * 0.052, 1.955, 0.136],
          [Math.PI / 2, 0, 0],
          side < 0 ? 'goggle_l' : 'goggle_r'
        );
      }
      // Compact Wood/Steel Raider Carbine with Cloth-Wrapped Forend
      addMesh(weaponGroup, new THREE.CylinderGeometry(0.023, 0.026, 0.74, 16), gunMetalMat, [0.22, 0.04, 0], [0, 0, -Math.PI / 2]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.42, 0.12, 0.084, 0.016), gunMetalMat, [-0.1, 0.02, 0]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.2, 0.082, 0.086, 0.012), clothWrapMat, [0.18, 0.02, 0]);
      addMesh(weaponGroup, createChamferedBoxGeometry(0.078, 0.22, 0.054, 0.01), gunMetalMat, [0.06, -0.14, 0], [0, 0, 0.22]);
      buildMiniRifleStock(woodMat, [-0.3, 0, 0]);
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
