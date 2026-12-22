import * as THREE from 'three';
import {
  OUTFIT_MAP,
  WEAPON_MAP,
  type OutfitId,
  type WeaponId,
} from './arsenal';
import {
  getWeaponElementSpec,
  type WeaponAttachmentId,
  type WeaponElementId,
} from './weaponMods';

export interface Weapon3DBuildOptions {
  weaponId: WeaponId;
  level: number;
  attachmentId?: WeaponAttachmentId;
  elementId?: WeaponElementId;
  evolved?: boolean;
  locked?: boolean;
  isSoftwareGl?: boolean;
}

export interface Outfit3DBuildOptions {
  outfitId: OutfitId;
  level: number;
  locked?: boolean;
  isSoftwareGl?: boolean;
}

export interface Arsenal3DModelProfile {
  kind: 'weapon' | 'outfit';
  id: string;
  silhouetteTag: string;
  defaultCameraDistance: number;
  targetY: number;
  accentHex: string;
}

export const WEAPON_3D_PROFILES: Record<WeaponId, Arsenal3DModelProfile> = {
  pipe_pistol: {
    kind: 'weapon',
    id: 'pipe_pistol',
    silhouetteTag: 'sidearm-scrap',
    defaultCameraDistance: 3.15,
    targetY: 0.72,
    accentHex: '#d99a56',
  },
  flare_sawnoff: {
    kind: 'weapon',
    id: 'flare_sawnoff',
    silhouetteTag: 'sidearm-break',
    defaultCameraDistance: 3.25,
    targetY: 0.72,
    accentHex: '#ff8a4c',
  },
  rust_revolver: {
    kind: 'weapon',
    id: 'rust_revolver',
    silhouetteTag: 'revolver-cylinder',
    defaultCameraDistance: 3.2,
    targetY: 0.72,
    accentHex: '#e3b261',
  },
  trench_shotgun: {
    kind: 'weapon',
    id: 'trench_shotgun',
    silhouetteTag: 'shotgun-pump',
    defaultCameraDistance: 4.15,
    targetY: 0.74,
    accentHex: '#d89b52',
  },
  scrap_smg: {
    kind: 'weapon',
    id: 'scrap_smg',
    silhouetteTag: 'smg-compact',
    defaultCameraDistance: 3.7,
    targetY: 0.74,
    accentHex: '#e6b85c',
  },
  lever_carbine: {
    kind: 'weapon',
    id: 'lever_carbine',
    silhouetteTag: 'rifle-lever',
    defaultCameraDistance: 4.25,
    targetY: 0.74,
    accentHex: '#d4aa58',
  },
  heavy_shotgun: {
    kind: 'weapon',
    id: 'heavy_shotgun',
    silhouetteTag: 'shotgun-tactical',
    defaultCameraDistance: 4.25,
    targetY: 0.74,
    accentHex: '#66d9c3',
  },
  scope_sniper: {
    kind: 'weapon',
    id: 'scope_sniper',
    silhouetteTag: 'rifle-sniper',
    defaultCameraDistance: 4.65,
    targetY: 0.76,
    accentHex: '#7be8ff',
  },
  wasteland_ak: {
    kind: 'weapon',
    id: 'wasteland_ak',
    silhouetteTag: 'rifle-assault',
    defaultCameraDistance: 4.2,
    targetY: 0.74,
    accentHex: '#e8a254',
  },
  rotary_launcher: {
    kind: 'weapon',
    id: 'rotary_launcher',
    silhouetteTag: 'heavy-rotary',
    defaultCameraDistance: 4.3,
    targetY: 0.78,
    accentHex: '#ff7465',
  },
};

export const OUTFIT_3D_PROFILES: Record<OutfitId, Arsenal3DModelProfile> = {
  street_leather: {
    kind: 'outfit',
    id: 'street_leather',
    silhouetteTag: 'jacket-leather',
    defaultCameraDistance: 4.15,
    targetY: 1.05,
    accentHex: OUTFIT_MAP.street_leather.trimHex,
  },
  plate_hoodie: {
    kind: 'outfit',
    id: 'plate_hoodie',
    silhouetteTag: 'hoodie-plated',
    defaultCameraDistance: 4.15,
    targetY: 1.05,
    accentHex: OUTFIT_MAP.plate_hoodie.trimHex,
  },
  camo_bandolier: {
    kind: 'outfit',
    id: 'camo_bandolier',
    silhouetteTag: 'scout-bandolier',
    defaultCameraDistance: 4.15,
    targetY: 1.05,
    accentHex: OUTFIT_MAP.camo_bandolier.trimHex,
  },
  iron_apron: {
    kind: 'outfit',
    id: 'iron_apron',
    silhouetteTag: 'smith-apron',
    defaultCameraDistance: 4.2,
    targetY: 1.05,
    accentHex: OUTFIT_MAP.iron_apron.trimHex,
  },
  merc_coat: {
    kind: 'outfit',
    id: 'merc_coat',
    silhouetteTag: 'coat-trench',
    defaultCameraDistance: 4.25,
    targetY: 1.05,
    accentHex: OUTFIT_MAP.merc_coat.trimHex,
  },
  raider_spikes: {
    kind: 'outfit',
    id: 'raider_spikes',
    silhouetteTag: 'raider-spiked',
    defaultCameraDistance: 4.25,
    targetY: 1.06,
    accentHex: OUTFIT_MAP.raider_spikes.trimHex,
  },
  pauldron_vest: {
    kind: 'outfit',
    id: 'pauldron_vest',
    silhouetteTag: 'heavy-pauldron',
    defaultCameraDistance: 4.25,
    targetY: 1.06,
    accentHex: OUTFIT_MAP.pauldron_vest.trimHex,
  },
  commando_rig: {
    kind: 'outfit',
    id: 'commando_rig',
    silhouetteTag: 'tactical-rig',
    defaultCameraDistance: 4.25,
    targetY: 1.06,
    accentHex: OUTFIT_MAP.commando_rig.trimHex,
  },
  chain_warlord: {
    kind: 'outfit',
    id: 'chain_warlord',
    silhouetteTag: 'warlord-chained',
    defaultCameraDistance: 4.35,
    targetY: 1.08,
    accentHex: OUTFIT_MAP.chain_warlord.trimHex,
  },
  juggernaut_steel: {
    kind: 'outfit',
    id: 'juggernaut_steel',
    silhouetteTag: 'exo-juggernaut',
    defaultCameraDistance: 4.45,
    targetY: 1.1,
    accentHex: OUTFIT_MAP.juggernaut_steel.trimHex,
  },
};

export function getWeapon3DProfile(weaponId: WeaponId): Arsenal3DModelProfile {
  return WEAPON_3D_PROFILES[weaponId] ?? WEAPON_3D_PROFILES.pipe_pistol;
}

export function getOutfit3DProfile(outfitId: OutfitId): Arsenal3DModelProfile {
  return OUTFIT_3D_PROFILES[outfitId] ?? OUTFIT_3D_PROFILES.street_leather;
}

// ============================================================================
// Procedural PBR Textures (Browser-guarded so Node tests remain headless-safe)
// ============================================================================

interface ProceduralTextureSet {
  metalMap: THREE.CanvasTexture | null;
  metalRoughMap: THREE.CanvasTexture | null;
  woodMap: THREE.CanvasTexture | null;
  fabricBumpMap: THREE.CanvasTexture | null;
}

function createProceduralTextures(isSoftwareGl: boolean): ProceduralTextureSet {
  if (typeof document === 'undefined') {
    return {
      metalMap: null,
      metalRoughMap: null,
      woodMap: null,
      fabricBumpMap: null,
    };
  }

  const anisotropy = isSoftwareGl ? 1 : 4;

  // 1. Brushed gunmetal albedo + roughness variation
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  const mctx = metalCanvas.getContext('2d');
  if (mctx) {
    mctx.fillStyle = '#a6adb5';
    mctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const shade = 148 + ((y * 37) % 34);
      mctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 7})`;
      mctx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 120; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      const w = 18 + (i % 40);
      mctx.fillStyle = i % 2 === 0 ? 'rgba(235,240,248,0.09)' : 'rgba(25,30,36,0.12)';
      mctx.fillRect(x, y, w, 1.5);
    }
  }
  const metalMap = new THREE.CanvasTexture(metalCanvas);
  metalMap.colorSpace = THREE.SRGBColorSpace;
  metalMap.wrapS = THREE.RepeatWrapping;
  metalMap.wrapT = THREE.RepeatWrapping;
  metalMap.anisotropy = anisotropy;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rctx = roughCanvas.getContext('2d');
  if (rctx) {
    rctx.fillStyle = '#909090';
    rctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const v = 120 + ((y * 29) % 58);
      rctx.fillStyle = `rgb(${v},${v},${v})`;
      rctx.fillRect(0, y, 256, 2);
    }
  }
  const metalRoughMap = new THREE.CanvasTexture(roughCanvas);
  metalRoughMap.wrapS = THREE.RepeatWrapping;
  metalRoughMap.wrapT = THREE.RepeatWrapping;
  metalRoughMap.anisotropy = anisotropy;

  // 2. Walnut wood grain
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wctx = woodCanvas.getContext('2d');
  if (wctx) {
    wctx.fillStyle = '#8b5732';
    wctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const wave = Math.sin(y * 0.08) * 14;
      const r = Math.max(60, Math.min(165, Math.round(126 + wave + ((y * 19) % 18))));
      const g = Math.max(34, Math.min(110, Math.round(76 + wave * 0.6)));
      const b = Math.max(20, Math.min(72, Math.round(44 + wave * 0.3)));
      wctx.fillStyle = `rgb(${r},${g},${b})`;
      wctx.fillRect(0, y, 256, 2);
    }
  }
  const woodMap = new THREE.CanvasTexture(woodCanvas);
  woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.anisotropy = anisotropy;

  // 3. Tactical weave bump map
  const weaveCanvas = document.createElement('canvas');
  weaveCanvas.width = 128;
  weaveCanvas.height = 128;
  const fctx = weaveCanvas.getContext('2d');
  if (fctx) {
    fctx.fillStyle = '#808080';
    fctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        const bright = ((x + y) / 4) % 2 === 0;
        fctx.fillStyle = bright ? '#a8a8a8' : '#5e5e5e';
        fctx.fillRect(x, y, 3, 3);
      }
    }
  }
  const fabricBumpMap = new THREE.CanvasTexture(weaveCanvas);
  fabricBumpMap.wrapS = THREE.RepeatWrapping;
  fabricBumpMap.wrapT = THREE.RepeatWrapping;
  fabricBumpMap.repeat.set(3, 3);
  fabricBumpMap.anisotropy = anisotropy;

  return { metalMap, metalRoughMap, woodMap, fabricBumpMap };
}

interface MaterialBank {
  steelDark: THREE.MeshStandardMaterial;
  steelMid: THREE.MeshStandardMaterial;
  steelBright: THREE.MeshStandardMaterial;
  rustIron: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  polymer: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  elementGlow: THREE.MeshStandardMaterial;
  evolvedGold: THREE.MeshStandardMaterial;
  accentLed: THREE.MeshStandardMaterial;
}

function createWeaponMaterials(options: Weapon3DBuildOptions, textures: ProceduralTextureSet): MaterialBank {
  const lvFrac = Math.min(1, Math.max(0, (options.level - 1) / 14));
  const polishDrop = lvFrac * 0.1;
  const lockedFade = options.locked ? 0.85 : 1.0;

  const elemSpec = getWeaponElementSpec(options.elementId ?? 'standard');
  const elemColor = new THREE.Color(elemSpec.bulletTint);
  const hasElement = options.elementId && options.elementId !== 'standard';

  const steelDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#303740').multiplyScalar(lockedFade),
    map: textures.metalMap,
    roughnessMap: textures.metalRoughMap,
    metalness: 0.84,
    roughness: Math.max(0.24, 0.42 - polishDrop),
  });

  const steelMid = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#525c68').multiplyScalar(lockedFade),
    map: textures.metalMap,
    roughnessMap: textures.metalRoughMap,
    metalness: 0.88,
    roughness: Math.max(0.22, 0.36 - polishDrop),
  });

  const steelBright = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8e9aa6').multiplyScalar(lockedFade),
    map: textures.metalMap,
    metalness: 0.92,
    roughness: Math.max(0.18, 0.28 - polishDrop * 0.5),
  });

  const rustIron = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5e4334').multiplyScalar(lockedFade),
    map: textures.metalMap,
    metalness: 0.65,
    roughness: 0.58,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: new THREE.Color(options.evolved ? '#ffd66b' : '#c89b4b').multiplyScalar(lockedFade),
    metalness: 0.9,
    roughness: options.evolved ? 0.2 : 0.3,
    emissive: options.evolved ? new THREE.Color('#7a4b09') : new THREE.Color('#000000'),
    emissiveIntensity: options.evolved ? 0.35 : 0,
  });

  const wood = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#87502c').multiplyScalar(lockedFade),
    map: textures.woodMap,
    metalness: 0.04,
    roughness: 0.76,
  });

  const polymer = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d2228'),
    bumpMap: textures.fabricBumpMap,
    bumpScale: 0.015,
    metalness: 0.08,
    roughness: 0.82,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#14171c'),
    metalness: 0.04,
    roughness: 0.92,
  });

  const elementGlow = new THREE.MeshStandardMaterial({
    color: elemColor,
    metalness: 0.35,
    roughness: 0.25,
    emissive: elemColor,
    emissiveIntensity: hasElement ? 1.45 : 0.4,
  });

  const evolvedGold = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffcf5c'),
    metalness: 0.94,
    roughness: 0.18,
    emissive: new THREE.Color('#ffb024'),
    emissiveIntensity: 0.45,
  });

  const accentLed = new THREE.MeshStandardMaterial({
    color: hasElement ? elemColor : new THREE.Color('#66d9c3'),
    emissive: hasElement ? elemColor : new THREE.Color('#66d9c3'),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.2,
  });

  return {
    steelDark,
    steelMid,
    steelBright,
    rustIron,
    brass,
    wood,
    polymer,
    rubber,
    elementGlow,
    evolvedGold,
    accentLed,
  };
}

// Helper for crisp shadow-enabled mesh creation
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

// Aligns a cylinder along the +X axis by default (since Three cylinders are Y-axis)
function addBarrelCyl(
  parent: THREE.Object3D,
  radiusTop: number,
  radiusBottom: number,
  length: number,
  radialSegments: number,
  material: THREE.Material,
  pos: [number, number, number],
  name?: string
): THREE.Mesh {
  return addMesh(
    parent,
    new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radialSegments),
    material,
    pos,
    [0, 0, -Math.PI / 2],
    name
  );
}

// ============================================================================
// 1. PROCEDURAL 3D WEAPON BUILDER (ALL 10 WEAPONS + ATTACHMENTS + ELEMENTS)
// ============================================================================

interface WeaponAnchorPoints {
  muzzleX: number;
  barrelY: number;
  barrelRadius: number;
  magX: number;
  magY: number;
  railX: number;
  railY: number;
  receiverX: number;
  receiverY: number;
  receiverZ: number;
}

export function buildWeapon3DModel(options: Weapon3DBuildOptions): THREE.Group {
  const root = new THREE.Group();
  root.name = `weapon_root_${options.weaponId}`;

  const body = new THREE.Group();
  body.name = `weapon_body_${options.weaponId}`;
  root.add(body);

  const textures = createProceduralTextures(Boolean(options.isSoftwareGl));
  const m = createWeaponMaterials(options, textures);
  const spec = WEAPON_MAP[options.weaponId] ?? WEAPON_MAP.pipe_pistol;
  const trimMat = options.evolved ? m.evolvedGold : m.brass;

  let anchors: WeaponAnchorPoints = {
    muzzleX: 0.9,
    barrelY: 0.12,
    barrelRadius: 0.05,
    magX: 0.1,
    magY: -0.18,
    railX: 0.1,
    railY: 0.24,
    receiverX: 0,
    receiverY: 0.06,
    receiverZ: 0.11,
  };

  switch (spec.id) {
    case 'pipe_pistol': {
      // Welded pipe barrel + collar rings + boxy scrap receiver + taped grip
      addBarrelCyl(body, 0.052, 0.056, 0.88, 16, m.steelMid, [0.46, 0.14, 0], 'barrel');
      addBarrelCyl(body, 0.068, 0.068, 0.07, 16, trimMat, [0.82, 0.14, 0], 'muzzle_collar');
      addBarrelCyl(body, 0.032, 0.032, 0.04, 12, m.rubber, [0.9, 0.14, 0], 'bore');
      addBarrelCyl(body, 0.072, 0.072, 0.08, 16, m.rustIron, [0.16, 0.14, 0], 'weld_collar');
      // Receiver block
      addMesh(body, new THREE.BoxGeometry(0.68, 0.2, 0.16), m.steelDark, [-0.14, 0.1, 0], [0, 0, 0], 'receiver');
      addMesh(body, new THREE.BoxGeometry(0.56, 0.06, 0.18), m.rustIron, [-0.12, 0.2, 0], [0, 0, 0], 'top_strap');
      // Brass side bolts
      addMesh(body, new THREE.CylinderGeometry(0.025, 0.025, 0.2, 10), trimMat, [-0.32, 0.11, 0], [Math.PI / 2, 0, 0]);
      addMesh(body, new THREE.CylinderGeometry(0.025, 0.025, 0.2, 10), trimMat, [0.05, 0.11, 0], [Math.PI / 2, 0, 0]);
      // Angled grip with leather/tape wraps
      addMesh(body, new THREE.BoxGeometry(0.22, 0.56, 0.14), m.wood, [-0.36, -0.22, 0], [0, 0, -0.24], 'grip');
      for (let i = 0; i < 3; i++) {
        addMesh(body, new THREE.BoxGeometry(0.235, 0.07, 0.155), m.polymer, [-0.34 - i * 0.03, -0.1 - i * 0.12, 0], [0, 0, -0.24]);
      }
      // Trigger guard + trigger
      addMesh(body, new THREE.BoxGeometry(0.22, 0.03, 0.06), m.steelDark, [-0.08, -0.13, 0]);
      addMesh(body, new THREE.BoxGeometry(0.03, 0.14, 0.06), m.steelDark, [0.03, -0.06, 0]);
      addMesh(body, new THREE.BoxGeometry(0.03, 0.1, 0.03), trimMat, [-0.09, -0.05, 0], [0, 0, 0.25]);
      // Iron sights
      addMesh(body, new THREE.BoxGeometry(0.04, 0.07, 0.03), m.steelBright, [0.82, 0.22, 0]);
      addMesh(body, new THREE.BoxGeometry(0.05, 0.06, 0.1), m.steelDark, [-0.42, 0.25, 0]);
      anchors = { muzzleX: 0.91, barrelY: 0.14, barrelRadius: 0.056, magX: 0.02, magY: -0.06, railX: 0.12, railY: 0.24, receiverX: -0.14, receiverY: 0.1, receiverZ: 0.09 };
      break;
    }

    case 'flare_sawnoff': {
      // Wide flare/sawnoff break-action barrel with flared muzzle bell
      addBarrelCyl(body, 0.092, 0.086, 0.78, 18, m.rustIron, [0.42, 0.15, 0], 'flare_barrel');
      addBarrelCyl(body, 0.118, 0.094, 0.14, 18, trimMat, [0.84, 0.15, 0], 'flare_bell');
      addBarrelCyl(body, 0.072, 0.072, 0.04, 16, m.rubber, [0.91, 0.15, 0], 'bore');
      // Break-action hinge knuckle + brass receiver
      addMesh(body, new THREE.CylinderGeometry(0.065, 0.065, 0.2, 14), m.steelMid, [0.1, 0.03, 0], [Math.PI / 2, 0, 0], 'hinge');
      addMesh(body, new THREE.BoxGeometry(0.46, 0.24, 0.19), trimMat, [-0.14, 0.1, 0], [0, 0, 0], 'receiver');
      addMesh(body, new THREE.BoxGeometry(0.28, 0.1, 0.16), m.wood, [0.34, 0.03, 0], [0, 0, 0], 'forend');
      // Exposed spur hammer
      addMesh(body, new THREE.BoxGeometry(0.11, 0.1, 0.05), m.steelBright, [-0.34, 0.26, 0], [0, 0, 0.45], 'hammer');
      // Curved sawn-off walnut grip
      addMesh(body, new THREE.BoxGeometry(0.22, 0.48, 0.15), m.wood, [-0.46, -0.14, 0], [0, 0, -0.58], 'grip');
      addMesh(body, new THREE.CylinderGeometry(0.085, 0.085, 0.155, 14), trimMat, [-0.62, -0.34, 0], [Math.PI / 2, 0, 0], 'pommel');
      // Trigger guard
      addMesh(body, new THREE.BoxGeometry(0.24, 0.03, 0.06), m.steelDark, [-0.15, -0.13, 0]);
      addMesh(body, new THREE.BoxGeometry(0.03, 0.14, 0.06), m.steelDark, [-0.03, -0.06, 0]);
      addMesh(body, new THREE.BoxGeometry(0.03, 0.09, 0.03), m.steelBright, [-0.15, -0.06, 0], [0, 0, 0.2]);
      anchors = { muzzleX: 0.92, barrelY: 0.15, barrelRadius: 0.095, magX: 0.08, magY: -0.08, railX: 0.15, railY: 0.26, receiverX: -0.14, receiverY: 0.1, receiverZ: 0.1 };
      break;
    }

    case 'rust_revolver': {
      // Octagonal barrel + ventilated top rib + blade front sight
      addBarrelCyl(body, 0.056, 0.06, 0.88, 8, m.steelDark, [0.58, 0.16, 0], 'oct_barrel');
      addMesh(body, new THREE.BoxGeometry(0.84, 0.055, 0.055), m.rustIron, [0.56, 0.23, 0], [0, 0, 0], 'top_rib');
      addBarrelCyl(body, 0.028, 0.028, 0.62, 10, m.steelMid, [0.46, 0.07, 0], 'ejector_rod');
      addMesh(body, new THREE.BoxGeometry(0.09, 0.08, 0.025), trimMat, [0.94, 0.27, 0], [0, 0, -0.25], 'front_sight');
      // Frame + top strap
      addMesh(body, new THREE.BoxGeometry(0.54, 0.07, 0.15), m.steelDark, [-0.1, 0.26, 0], [0, 0, 0], 'top_strap');
      addMesh(body, new THREE.BoxGeometry(0.56, 0.09, 0.15), m.steelDark, [-0.1, -0.03, 0], [0, 0, 0], 'lower_frame');
      addMesh(body, new THREE.BoxGeometry(0.14, 0.34, 0.16), m.steelDark, [-0.34, 0.11, 0], [0, 0, 0], 'recoil_shield');
      // 6-chamber revolving cylinder + 6 brass cartridge rims!
      addBarrelCyl(body, 0.135, 0.135, 0.32, 18, m.steelMid, [-0.08, 0.12, 0], 'cylinder');
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const cy = 0.12 + Math.cos(ang) * 0.082;
        const cz = Math.sin(ang) * 0.082;
        addBarrelCyl(body, 0.032, 0.032, 0.34, 10, trimMat, [-0.08, cy, cz]);
      }
      // Spur hammer
      addMesh(body, new THREE.BoxGeometry(0.11, 0.11, 0.045), m.steelBright, [-0.43, 0.26, 0], [0, 0, 0.5], 'hammer');
      // Revolver walnut grip + brass cap
      addMesh(body, new THREE.BoxGeometry(0.22, 0.56, 0.15), m.wood, [-0.52, -0.22, 0], [0, 0, -0.34], 'grip');
      addMesh(body, new THREE.BoxGeometry(0.24, 0.05, 0.16), trimMat, [-0.62, -0.49, 0], [0, 0, -0.34], 'buttcap');
      // Trigger guard
      addMesh(body, new THREE.TorusGeometry(0.11, 0.018, 8, 16), m.steelDark, [-0.14, -0.14, 0]);
      addMesh(body, new THREE.BoxGeometry(0.025, 0.1, 0.025), trimMat, [-0.16, -0.11, 0], [0, 0, 0.28]);
      anchors = { muzzleX: 1.03, barrelY: 0.16, barrelRadius: 0.06, magX: -0.08, magY: -0.14, railX: 0.18, railY: 0.29, receiverX: -0.08, receiverY: 0.12, receiverZ: 0.13 };
      break;
    }

    case 'trench_shotgun': {
      // Long barrel + perforated heat-shield + under-barrel mag + pump forend + walnut stock
      addBarrelCyl(body, 0.048, 0.052, 1.48, 16, m.steelDark, [0.58, 0.18, 0], 'barrel');
      addBarrelCyl(body, 0.068, 0.068, 0.86, 16, m.steelMid, [0.64, 0.18, 0], 'heat_shield');
      // Heat shield cooling rings
      for (let i = 0; i < 5; i++) {
        addBarrelCyl(body, 0.073, 0.073, 0.035, 16, m.rustIron, [0.28 + i * 0.18, 0.18, 0]);
      }
      // Under-barrel tube mag + brass cap
      addBarrelCyl(body, 0.044, 0.044, 1.18, 14, m.steelDark, [0.46, 0.075, 0], 'tube_mag');
      addBarrelCyl(body, 0.052, 0.052, 0.06, 14, trimMat, [1.06, 0.075, 0], 'mag_cap');
      // Ribbed wooden pump forend
      addBarrelCyl(body, 0.075, 0.075, 0.44, 14, m.wood, [0.46, 0.075, 0], 'pump_forend');
      for (let i = 0; i < 5; i++) {
        addBarrelCyl(body, 0.08, 0.08, 0.025, 14, m.polymer, [0.3 + i * 0.08, 0.075, 0]);
      }
      // Receiver + ejection port
      addMesh(body, new THREE.BoxGeometry(0.62, 0.22, 0.16), m.steelDark, [-0.28, 0.12, 0], [0, 0, 0], 'receiver');
      addMesh(body, new THREE.BoxGeometry(0.22, 0.07, 0.175), m.steelBright, [-0.2, 0.15, 0], [0, 0, 0], 'bolt_carrier');
      // Full walnut stock + buttpad
      addMesh(body, new THREE.BoxGeometry(0.92, 0.22, 0.14), m.wood, [-0.98, 0.0, 0], [0, 0, 0.16], 'stock');
      addMesh(body, new THREE.BoxGeometry(0.06, 0.29, 0.15), m.rubber, [-1.42, -0.08, 0], [0, 0, 0.12], 'buttpad');
      // Trigger guard
      addMesh(body, new THREE.BoxGeometry(0.22, 0.03, 0.06), m.steelDark, [-0.46, -0.08, 0]);
      addMesh(body, new THREE.BoxGeometry(0.03, 0.11, 0.03), trimMat, [-0.46, -0.02, 0], [0, 0, 0.2]);
      // Front bead sight
      addMesh(body, new THREE.SphereGeometry(0.025, 10, 10), trimMat, [1.26, 0.24, 0]);
      anchors = { muzzleX: 1.32, barrelY: 0.18, barrelRadius: 0.055, magX: -0.15, magY: -0.02, railX: -0.18, railY: 0.25, receiverX: -0.28, receiverY: 0.12, receiverZ: 0.09 };
      break;
    }

    case 'scrap_smg': {
      // Stamped box receiver + vented barrel shroud + curved stick mag + wire folding stock
      addMesh(body, new THREE.BoxGeometry(0.86, 0.22, 0.16), m.steelDark, [-0.08, 0.12, 0], [0, 0, 0], 'receiver');
      addMesh(body, new THREE.BoxGeometry(0.76, 0.05, 0.17), m.rustIron, [-0.08, 0.24, 0], [0, 0, 0], 'top_cover');
      // Perforated barrel shroud + protruding muzzle
      addBarrelCyl(body, 0.072, 0.072, 0.56, 14, m.steelMid, [0.58, 0.14, 0], 'shroud');
      addBarrelCyl(body, 0.042, 0.042, 0.34, 12, m.steelDark, [0.92, 0.14, 0], 'barrel');
      addBarrelCyl(body, 0.058, 0.052, 0.1, 12, trimMat, [1.08, 0.14, 0], 'compensator');
      // Curved stick magazine
      addMesh(body, new THREE.BoxGeometry(0.14, 0.54, 0.1), m.steelDark, [0.22, -0.24, 0], [0, 0, 0.18], 'magazine');
      addMesh(body, new THREE.BoxGeometry(0.155, 0.06, 0.115), trimMat, [0.27, -0.5, 0], [0, 0, 0.18], 'mag_plate');
      // Vertical grip
      addMesh(body, new THREE.BoxGeometry(0.16, 0.42, 0.12), m.polymer, [-0.28, -0.18, 0], [0, 0, -0.18], 'grip');
      // Wire folding stock (twin rods + buttplate)
      addBarrelCyl(body, 0.02, 0.02, 0.72, 10, m.steelBright, [-0.84, 0.17, 0.055], 'stock_rod_l');
      addBarrelCyl(body, 0.02, 0.02, 0.72, 10, m.steelBright, [-0.84, 0.17, -0.055], 'stock_rod_r');
      addMesh(body, new THREE.BoxGeometry(0.06, 0.32, 0.16), m.rubber, [-1.2, 0.09, 0], [0, 0, 0], 'wire_butt');
      // Side charging knob + sights
      addMesh(body, new THREE.CylinderGeometry(0.025, 0.025, 0.12, 10), m.steelBright, [0.12, 0.16, 0.12], [Math.PI / 2, 0, 0]);
      addMesh(body, new THREE.BoxGeometry(0.04, 0.08, 0.04), m.steelBright, [0.84, 0.24, 0]);
      addMesh(body, new THREE.BoxGeometry(0.05, 0.08, 0.08), m.steelDark, [-0.42, 0.29, 0]);
      anchors = { muzzleX: 1.14, barrelY: 0.14, barrelRadius: 0.052, magX: 0.22, magY: -0.22, railX: -0.04, railY: 0.28, receiverX: -0.08, receiverY: 0.12, receiverZ: 0.09 };
      break;
    }

    case 'lever_carbine': {
      // Long blued octagon barrel + tube mag + gleaming brass receiver + signature looped finger lever
      addBarrelCyl(body, 0.042, 0.046, 1.56, 8, m.steelDark, [0.64, 0.17, 0], 'oct_barrel');
      addBarrelCyl(body, 0.036, 0.036, 1.38, 12, m.steelMid, [0.56, 0.09, 0], 'tube_mag');
      // Brass barrel bands
      addMesh(body, new THREE.BoxGeometry(0.06, 0.17, 0.11), trimMat, [0.86, 0.13, 0]);
      addMesh(body, new THREE.BoxGeometry(0.06, 0.17, 0.11), trimMat, [0.22, 0.13, 0]);
      // Walnut forend
      addMesh(body, new THREE.BoxGeometry(0.76, 0.11, 0.11), m.wood, [0.52, 0.09, 0], [0, 0, 0], 'forend');
      // Signature aged brass receiver
      addMesh(body, new THREE.BoxGeometry(0.58, 0.22, 0.15), trimMat, [-0.26, 0.12, 0], [0, 0, 0], 'brass_receiver');
      addMesh(body, new THREE.BoxGeometry(0.12, 0.08, 0.04), m.steelBright, [-0.52, 0.24, 0], [0, 0, 0.35], 'hammer');
      // Signature looped finger lever under receiver
      addMesh(body, new THREE.TorusGeometry(0.14, 0.022, 8, 18), m.steelDark, [-0.4, -0.09, 0], [0, 0, 0], 'finger_lever');
      addMesh(body, new THREE.BoxGeometry(0.32, 0.035, 0.04), m.steelDark, [-0.34, -0.02, 0]);
      // Classic straight walnut stock + brass buttplate
      addMesh(body, new THREE.BoxGeometry(0.96, 0.22, 0.13), m.wood, [-1.0, 0.01, 0], [0, 0, 0.14], 'stock');
      addMesh(body, new THREE.BoxGeometry(0.05, 0.29, 0.14), trimMat, [-1.46, -0.06, 0], [0, 0, 0.12], 'buttplate');
      // Buckhorn rear sight + brass front bead
      addMesh(body, new THREE.BoxGeometry(0.06, 0.07, 0.09), m.steelDark, [0.16, 0.23, 0]);
      addMesh(body, new THREE.BoxGeometry(0.04, 0.07, 0.025), trimMat, [1.36, 0.23, 0]);
      anchors = { muzzleX: 1.43, barrelY: 0.17, barrelRadius: 0.046, magX: -0.18, magY: -0.04, railX: -0.22, railY: 0.25, receiverX: -0.26, receiverY: 0.12, receiverZ: 0.085 };
      break;
    }

    case 'heavy_shotgun': {
      // Twin-tube tactical heavy pump + ported compensator + full top rail + armored polymer stock
      addBarrelCyl(body, 0.058, 0.06, 1.32, 16, m.steelDark, [0.56, 0.19, 0], 'heavy_barrel');
      addBarrelCyl(body, 0.052, 0.052, 1.18, 16, m.steelMid, [0.48, 0.07, 0], 'lower_tube');
      // Heavy slotted muzzle brake compensator
      addMesh(body, new THREE.BoxGeometry(0.24, 0.15, 0.15), m.steelBright, [1.26, 0.19, 0], [0, 0, 0], 'compensator');
      // Full-length tactical Picatinny top rail
      addMesh(body, new THREE.BoxGeometry(1.26, 0.055, 0.11), m.polymer, [0.26, 0.27, 0], [0, 0, 0], 'top_rail');
      for (let i = 0; i < 9; i++) {
        addMesh(body, new THREE.BoxGeometry(0.05, 0.02, 0.12), m.steelMid, [-0.28 + i * 0.13, 0.305, 0]);
      }
      // Bulky tactical pump forend
      addMesh(body, new THREE.BoxGeometry(0.5, 0.16, 0.18), m.polymer, [0.52, 0.06, 0], [0, 0, 0], 'tactical_pump');
      for (let i = 0; i < 4; i++) {
        addMesh(body, new THREE.BoxGeometry(0.04, 0.17, 0.195), trimMat, [0.34 + i * 0.11, 0.06, 0]);
      }
      // Heavy armored receiver + side shell saddle (4 red shells!)
      addMesh(body, new THREE.BoxGeometry(0.74, 0.28, 0.2), m.steelDark, [-0.24, 0.13, 0], [0, 0, 0], 'receiver');
      const shellMat = new THREE.MeshStandardMaterial({ color: '#b83227', roughness: 0.48, metalness: 0.18 });
      for (let i = 0; i < 4; i++) {
        addMesh(body, new THREE.CylinderGeometry(0.024, 0.024, 0.14, 10), shellMat, [-0.36 + i * 0.075, 0.13, 0.115]);
      }
      // Pistol grip + tactical heavy stock
      addMesh(body, new THREE.BoxGeometry(0.17, 0.42, 0.13), m.polymer, [-0.46, -0.16, 0], [0, 0, -0.24], 'pistol_grip');
      addMesh(body, new THREE.BoxGeometry(0.78, 0.24, 0.15), m.polymer, [-1.0, 0.08, 0], [0, 0, 0.05], 'stock');
      addMesh(body, new THREE.BoxGeometry(0.07, 0.32, 0.16), m.rubber, [-1.4, 0.05, 0], [0, 0, 0], 'recoil_pad');
      anchors = { muzzleX: 1.38, barrelY: 0.19, barrelRadius: 0.062, magX: 0.02, magY: -0.04, railX: 0.12, railY: 0.32, receiverX: -0.24, receiverY: 0.13, receiverZ: 0.11 };
      break;
    }

    case 'scope_sniper': {
      // Extra-long fluted sniper barrel + heavy dual-baffle brake + high-power glass optic + bipod + cheek-rest stock
      addBarrelCyl(body, 0.042, 0.052, 1.72, 16, m.steelDark, [0.78, 0.16, 0], 'sniper_barrel');
      // Dual-baffle sniper muzzle brake
      addMesh(body, new THREE.BoxGeometry(0.24, 0.13, 0.14), m.steelMid, [1.68, 0.16, 0], [0, 0, 0], 'muzzle_brake');
      // Free-float vented handguard
      addMesh(body, new THREE.BoxGeometry(0.68, 0.16, 0.15), m.polymer, [0.32, 0.14, 0], [0, 0, 0], 'handguard');
      // Folding bipod legs
      addMesh(body, new THREE.CylinderGeometry(0.018, 0.016, 0.42, 8), m.steelBright, [0.76, -0.1, 0.14], [0.35, 0, -0.25], 'bipod_l');
      addMesh(body, new THREE.CylinderGeometry(0.018, 0.016, 0.42, 8), m.steelBright, [0.76, -0.1, -0.14], [-0.35, 0, -0.25], 'bipod_r');
      // Precision receiver + bolt handle with brass bolt knob
      addMesh(body, new THREE.BoxGeometry(0.76, 0.22, 0.17), m.steelDark, [-0.28, 0.12, 0], [0, 0, 0], 'receiver');
      addMesh(body, new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), m.steelBright, [-0.42, 0.14, 0.13], [Math.PI / 2, 0, -0.35]);
      addMesh(body, new THREE.SphereGeometry(0.042, 12, 12), trimMat, [-0.44, 0.1, 0.2], [0, 0, 0], 'bolt_knob');
      // Detachable precision box magazine
      addMesh(body, new THREE.BoxGeometry(0.22, 0.24, 0.11), m.steelMid, [-0.14, -0.1, 0], [0, 0, 0.06], 'sniper_mag');
      // High-magnification telescopic scope (twin rings + tube + objective bell + tinted glass lens)
      addMesh(body, new THREE.BoxGeometry(0.06, 0.14, 0.1), m.steelBright, [-0.42, 0.28, 0]);
      addMesh(body, new THREE.BoxGeometry(0.06, 0.14, 0.1), m.steelBright, [-0.04, 0.28, 0]);
      addBarrelCyl(body, 0.056, 0.056, 0.72, 16, m.steelDark, [-0.22, 0.37, 0], 'scope_tube');
      addBarrelCyl(body, 0.088, 0.058, 0.24, 18, m.steelDark, [0.22, 0.37, 0], 'scope_bell');
      addBarrelCyl(body, 0.074, 0.056, 0.16, 16, m.polymer, [-0.62, 0.37, 0], 'scope_eyepiece');
      addBarrelCyl(body, 0.078, 0.078, 0.02, 18, m.accentLed, [0.34, 0.37, 0], 'scope_lens');
      // Elevation turret
      addMesh(body, new THREE.CylinderGeometry(0.036, 0.036, 0.06, 12), trimMat, [-0.22, 0.44, 0]);
      // Precision sniper stock + raised cheek rest + grip
      addMesh(body, new THREE.BoxGeometry(0.16, 0.38, 0.12), m.polymer, [-0.54, -0.16, 0], [0, 0, -0.22], 'grip');
      addMesh(body, new THREE.BoxGeometry(0.86, 0.22, 0.14), m.polymer, [-1.06, 0.06, 0], [0, 0, 0], 'stock');
      addMesh(body, new THREE.BoxGeometry(0.38, 0.08, 0.13), m.rubber, [-1.04, 0.2, 0], [0, 0, 0], 'cheek_riser');
      addMesh(body, new THREE.BoxGeometry(0.07, 0.3, 0.15), m.rubber, [-1.5, 0.04, 0], [0, 0, 0], 'buttpad');
      anchors = { muzzleX: 1.8, barrelY: 0.16, barrelRadius: 0.048, magX: -0.14, magY: -0.18, railX: 0.46, railY: 0.24, receiverX: -0.28, receiverY: 0.12, receiverZ: 0.095 };
      break;
    }

    case 'wasteland_ak': {
      // Stamped AK receiver + upper gas tube + laminated wood handguard + iconic curved banana magazine + wood stock
      addBarrelCyl(body, 0.04, 0.044, 1.24, 14, m.steelDark, [0.64, 0.14, 0], 'barrel');
      addBarrelCyl(body, 0.032, 0.032, 0.72, 12, m.steelMid, [0.46, 0.23, 0], 'gas_tube');
      // Angled gas block + hooded front sight post + slant brake
      addMesh(body, new THREE.BoxGeometry(0.09, 0.14, 0.07), m.steelDark, [0.8, 0.19, 0], [0, 0, -0.25]);
      addMesh(body, new THREE.BoxGeometry(0.07, 0.15, 0.06), m.steelDark, [1.14, 0.22, 0], [0, 0, 0], 'front_sight_post');
      addBarrelCyl(body, 0.05, 0.044, 0.12, 12, trimMat, [1.29, 0.14, 0], 'slant_brake');
      // Laminated wood upper & lower handguard
      addMesh(body, new THREE.BoxGeometry(0.52, 0.15, 0.14), m.wood, [0.4, 0.16, 0], [0, 0, 0], 'handguard');
      // Stamped AK receiver + ribbed dust cover
      addMesh(body, new THREE.BoxGeometry(0.76, 0.22, 0.16), m.steelDark, [-0.22, 0.12, 0], [0, 0, 0], 'receiver');
      addMesh(body, new THREE.BoxGeometry(0.68, 0.07, 0.145), m.steelMid, [-0.24, 0.24, 0], [0, 0, 0], 'dust_cover');
      // Iconic curved banana magazine (3 joined angled segments!)
      addMesh(body, new THREE.BoxGeometry(0.18, 0.26, 0.1), m.rustIron, [0.06, -0.1, 0], [0, 0, 0.12], 'mag_top');
      addMesh(body, new THREE.BoxGeometry(0.18, 0.26, 0.1), m.rustIron, [0.11, -0.32, 0], [0, 0, 0.3], 'mag_mid');
      addMesh(body, new THREE.BoxGeometry(0.18, 0.24, 0.1), trimMat, [0.2, -0.52, 0], [0, 0, 0.48], 'mag_bot');
      // Bakelite pistol grip + angled wood stock
      addMesh(body, new THREE.BoxGeometry(0.15, 0.4, 0.12), m.wood, [-0.46, -0.16, 0], [0, 0, -0.25], 'grip');
      addMesh(body, new THREE.BoxGeometry(0.84, 0.22, 0.13), m.wood, [-0.98, 0.02, 0], [0, 0, 0.14], 'wood_stock');
      addMesh(body, new THREE.BoxGeometry(0.05, 0.28, 0.14), m.steelDark, [-1.4, -0.04, 0], [0, 0, 0.12], 'steel_butt');
      anchors = { muzzleX: 1.35, barrelY: 0.14, barrelRadius: 0.045, magX: 0.08, magY: -0.28, railX: -0.18, railY: 0.29, receiverX: -0.22, receiverY: 0.12, receiverZ: 0.09 };
      break;
    }

    case 'rotary_launcher': {
      // Heavy bore launcher barrel + massive 6-chamber revolving grenade drum + 6 red-tipped 40mm grenades + carry rail
      addBarrelCyl(body, 0.092, 0.098, 0.96, 18, m.steelDark, [0.76, 0.17, 0], 'launcher_barrel');
      addBarrelCyl(body, 0.114, 0.114, 0.1, 18, trimMat, [1.22, 0.17, 0], 'muzzle_ring');
      addBarrelCyl(body, 0.072, 0.072, 0.04, 16, m.rubber, [1.27, 0.17, 0], 'bore');
      // Upper carry bridge rail + ghost ring sight
      addMesh(body, new THREE.BoxGeometry(1.16, 0.075, 0.13), m.steelMid, [0.18, 0.37, 0], [0, 0, 0], 'bridge_rail');
      addMesh(body, new THREE.BoxGeometry(0.08, 0.18, 0.12), m.steelDark, [0.68, 0.28, 0]);
      addMesh(body, new THREE.BoxGeometry(0.08, 0.22, 0.12), m.steelDark, [-0.36, 0.28, 0]);
      // Massive 6-chamber revolving drum
      addBarrelCyl(body, 0.28, 0.28, 0.56, 20, m.steelDark, [0.02, 0.04, 0], 'rotary_drum');
      addBarrelCyl(body, 0.295, 0.295, 0.06, 20, trimMat, [0.28, 0.04, 0]);
      addBarrelCyl(body, 0.295, 0.295, 0.06, 20, trimMat, [-0.24, 0.04, 0]);
      // 6 visible 40mm grenades with olive hulls & bright crimson warhead tips!
      const hullMat = new THREE.MeshStandardMaterial({ color: '#4c5e42', roughness: 0.5, metalness: 0.45 });
      const tipMat = new THREE.MeshStandardMaterial({ color: '#e84c3d', roughness: 0.35, metalness: 0.25, emissive: '#59110a', emissiveIntensity: 0.35 });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const gy = 0.04 + Math.cos(ang) * 0.165;
        const gz = Math.sin(ang) * 0.165;
        addBarrelCyl(body, 0.064, 0.064, 0.58, 12, hullMat, [0.02, gy, gz]);
        addMesh(body, new THREE.SphereGeometry(0.06, 10, 10), tipMat, [0.31, gy, gz]);
      }
      // Forward angled foregrip + rear pistol grip + heavy padded stock
      addMesh(body, new THREE.BoxGeometry(0.13, 0.36, 0.11), m.polymer, [0.74, -0.08, 0], [0, 0, 0.15], 'foregrip');
      addMesh(body, new THREE.BoxGeometry(0.16, 0.42, 0.13), m.polymer, [-0.46, -0.18, 0], [0, 0, -0.22], 'rear_grip');
      addMesh(body, new THREE.BoxGeometry(0.32, 0.24, 0.18), m.steelMid, [-0.44, 0.12, 0], [0, 0, 0], 'rear_housing');
      addBarrelCyl(body, 0.036, 0.036, 0.64, 12, m.steelBright, [-0.88, 0.16, 0], 'stock_tube');
      addMesh(body, new THREE.BoxGeometry(0.28, 0.38, 0.16), m.polymer, [-1.18, 0.08, 0], [0, 0, 0], 'stock_body');
      addMesh(body, new THREE.BoxGeometry(0.08, 0.4, 0.17), m.rubber, [-1.34, 0.08, 0], [0, 0, 0], 'shoulder_pad');
      anchors = { muzzleX: 1.28, barrelY: 0.17, barrelRadius: 0.095, magX: 0.02, magY: -0.24, railX: 0.18, railY: 0.42, receiverX: -0.44, receiverY: 0.12, receiverZ: 0.1 };
      break;
    }
  }

  // --------------------------------------------------------------------------
  // Live Attachment Mod Visuals (WeaponAttachmentId)
  // --------------------------------------------------------------------------
  const attachment = options.attachmentId ?? 'none';
  if (attachment === 'laser_sight') {
    const laserGroup = new THREE.Group();
    laserGroup.name = 'mod_laser_sight';
    const laserX = Math.min(anchors.muzzleX - 0.18, anchors.railX + 0.38);
    const laserY = anchors.barrelY - anchors.barrelRadius - 0.055;
    addMesh(laserGroup, new THREE.BoxGeometry(0.24, 0.08, 0.09), m.polymer, [laserX, laserY, 0.05]);
    addMesh(laserGroup, new THREE.CylinderGeometry(0.026, 0.026, 0.05, 10), m.steelBright, [laserX + 0.13, laserY, 0.05], [0, 0, -Math.PI / 2]);
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0xff3b30,
      transparent: true,
      opacity: 0.78,
    });
    const beamLen = 0.95;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, beamLen, 8), laserMat);
    beam.position.set(laserX + 0.14 + beamLen * 0.5, laserY, 0.05);
    beam.rotation.z = -Math.PI / 2;
    laserGroup.add(beam);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff5a52 }));
    dot.position.set(laserX + 0.14 + beamLen, laserY, 0.05);
    laserGroup.add(dot);
    body.add(laserGroup);
  } else if (attachment === 'extended_mag') {
    const magGroup = new THREE.Group();
    magGroup.name = 'mod_extended_mag';
    // Twin side-by-side tactical drum magazine with glowing amber ammo counter strip
    addMesh(magGroup, new THREE.CylinderGeometry(0.145, 0.145, 0.15, 18), m.steelDark, [anchors.magX, anchors.magY - 0.1, 0.11], [0, 0, Math.PI / 2]);
    addMesh(magGroup, new THREE.CylinderGeometry(0.145, 0.145, 0.15, 18), m.steelDark, [anchors.magX, anchors.magY - 0.1, -0.11], [0, 0, Math.PI / 2]);
    addMesh(magGroup, new THREE.BoxGeometry(0.14, 0.18, 0.12), m.steelMid, [anchors.magX, anchors.magY + 0.02, 0]);
    addMesh(magGroup, new THREE.BoxGeometry(0.03, 0.12, 0.24), trimMat, [anchors.magX + 0.09, anchors.magY - 0.1, 0]);
    body.add(magGroup);
  } else if (attachment === 'heavy_barrel') {
    const heavyGroup = new THREE.Group();
    heavyGroup.name = 'mod_heavy_barrel';
    const extR = Math.max(0.068, anchors.barrelRadius + 0.02);
    addBarrelCyl(heavyGroup, extR, extR, 0.42, 16, m.steelBright, [anchors.muzzleX + 0.18, anchors.barrelY, 0]);
    addMesh(heavyGroup, new THREE.BoxGeometry(0.18, extR * 2.5, extR * 2.4), m.steelDark, [anchors.muzzleX + 0.42, anchors.barrelY, 0]);
    addBarrelCyl(heavyGroup, extR + 0.014, extR + 0.014, 0.04, 16, trimMat, [anchors.muzzleX + 0.04, anchors.barrelY, 0]);
    addBarrelCyl(heavyGroup, extR + 0.014, extR + 0.014, 0.04, 16, trimMat, [anchors.muzzleX + 0.28, anchors.barrelY, 0]);
    body.add(heavyGroup);
  }

  // --------------------------------------------------------------------------
  // Live Elemental Ammo Visuals (WeaponElementId)
  // --------------------------------------------------------------------------
  const element = options.elementId ?? 'standard';
  if (element !== 'standard') {
    const elemGroup = new THREE.Group();
    elemGroup.name = `mod_element_${element}`;
    const coilX = anchors.muzzleX - 0.32;
    const coilR = anchors.barrelRadius + 0.032;

    if (element === 'fire') {
      // Glowing incendiary heat rings along the barrel
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(coilR, 0.014, 10, 20), m.elementGlow);
        ring.position.set(coilX + i * 0.11, anchors.barrelY, 0);
        ring.rotation.y = Math.PI / 2;
        elemGroup.add(ring);
      }
    } else if (element === 'ice') {
      // Crystalline cryo fins + side cryo canister
      addMesh(elemGroup, new THREE.CylinderGeometry(0.036, 0.036, 0.26, 8), m.elementGlow, [anchors.receiverX + 0.08, anchors.receiverY + 0.02, anchors.receiverZ + 0.045], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 4; i++) {
        addMesh(elemGroup, new THREE.OctahedronGeometry(0.032, 0), m.elementGlow, [coilX + i * 0.09, anchors.barrelY + coilR * 0.85, 0]);
      }
    } else if (element === 'electric') {
      // Twin energized Tesla arc rails flanking the barrel
      addMesh(elemGroup, new THREE.BoxGeometry(0.46, 0.022, 0.022), m.elementGlow, [coilX + 0.12, anchors.barrelY + 0.02, coilR + 0.02]);
      addMesh(elemGroup, new THREE.BoxGeometry(0.46, 0.022, 0.022), m.elementGlow, [coilX + 0.12, anchors.barrelY + 0.02, -(coilR + 0.02)]);
      const arcRing = new THREE.Mesh(new THREE.TorusGeometry(coilR + 0.015, 0.012, 8, 18), m.elementGlow);
      arcRing.position.set(anchors.muzzleX - 0.06, anchors.barrelY, 0);
      arcRing.rotation.y = Math.PI / 2;
      elemGroup.add(arcRing);
    }
    body.add(elemGroup);
  }

  // --------------------------------------------------------------------------
  // Level Tier LEDs + Legendary Evolution Core Accent
  // --------------------------------------------------------------------------
  const litSegments = Math.max(1, Math.min(5, Math.ceil(options.level / 3)));
  for (let i = 0; i < litSegments; i++) {
    addMesh(
      body,
      new THREE.BoxGeometry(0.036, 0.02, 0.016),
      options.evolved ? m.evolvedGold : m.accentLed,
      [anchors.receiverX - 0.12 + i * 0.06, anchors.receiverY + 0.04, anchors.receiverZ + 0.008]
    );
  }

  if (options.evolved) {
    const evoHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.012, 10, 48),
      m.evolvedGold
    );
    evoHalo.name = 'evolution_halo';
    evoHalo.position.set(0, 0.12, 0);
    evoHalo.rotation.x = Math.PI / 2.2;
    evoHalo.rotation.y = 0.28;
    body.add(evoHalo);
  }

  // Center horizontally & elevate cleanly onto showcase cradle height (~0.72m)
  const box = new THREE.Box3().setFromObject(body);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  body.position.x = -center.x;
  body.position.z = -center.z;
  const targetHeight = Math.max(0.44, 0.72 - size.y * 0.5);
  body.position.y = targetHeight - box.min.y;

  // Sleek dark gunmetal exhibition cradle pins underneath so the weapon feels grounded, never randomly hovering
  const cradleY = body.position.y + box.min.y;
  const pinHeight = Math.max(0.18, cradleY - 0.02);
  addMesh(root, new THREE.CylinderGeometry(0.022, 0.03, pinHeight, 12), m.steelDark, [-0.46, pinHeight * 0.5 + 0.01, 0], [0, 0, 0], 'cradle_pin_l');
  addMesh(root, new THREE.CylinderGeometry(0.022, 0.03, pinHeight, 12), m.steelDark, [0.42, pinHeight * 0.5 + 0.01, 0], [0, 0, 0], 'cradle_pin_r');
  addMesh(root, new THREE.BoxGeometry(0.12, 0.028, 0.18), trimMat, [-0.46, pinHeight + 0.02, 0], [0, 0, 0], 'cradle_fork_l');
  addMesh(root, new THREE.BoxGeometry(0.12, 0.028, 0.18), trimMat, [0.42, pinHeight + 0.02, 0], [0, 0, 0], 'cradle_fork_r');

  return root;
}

// ============================================================================
// 2. PROCEDURAL 3D OUTFIT / ARMOR BUILDER (ALL 10 OUTFITS)
// ============================================================================

export function buildOutfit3DModel(options: Outfit3DBuildOptions): THREE.Group {
  const root = new THREE.Group();
  root.name = `outfit_root_${options.outfitId}`;

  const spec = OUTFIT_MAP[options.outfitId] ?? OUTFIT_MAP.street_leather;
  const textures = createProceduralTextures(Boolean(options.isSoftwareGl));
  const lvFrac = Math.min(1, Math.max(0, (options.level - 1) / 11));
  const lockedFade = options.locked ? 0.8 : 1.0;

  // Core materials tailored to this specific outfit's accent & trim palette
  const primaryColor = new THREE.Color(spec.accentHex).multiplyScalar(lockedFade);
  const trimColor = new THREE.Color(spec.trimHex).multiplyScalar(lockedFade);

  const isHeavyMetalOutfit =
    spec.id === 'iron_apron' ||
    spec.id === 'pauldron_vest' ||
    spec.id === 'chain_warlord' ||
    spec.id === 'juggernaut_steel';

  const clothMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    bumpMap: textures.fabricBumpMap,
    bumpScale: 0.022,
    metalness: isHeavyMetalOutfit ? 0.32 : 0.08,
    roughness: isHeavyMetalOutfit ? 0.54 : 0.78,
  });

  const undersuitMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#232830').multiplyScalar(lockedFade),
    bumpMap: textures.fabricBumpMap,
    bumpScale: 0.015,
    metalness: 0.08,
    roughness: 0.85,
  });

  const armorPlateMat = new THREE.MeshStandardMaterial({
    color: isHeavyMetalOutfit ? primaryColor.clone().offsetHSL(0, -0.05, 0.08) : new THREE.Color('#47525e').multiplyScalar(lockedFade),
    map: textures.metalMap,
    roughnessMap: textures.metalRoughMap,
    metalness: Math.min(0.92, 0.78 + lvFrac * 0.1),
    roughness: Math.max(0.24, 0.4 - lvFrac * 0.1),
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    map: textures.metalMap,
    metalness: 0.86,
    roughness: Math.max(0.22, 0.34 - lvFrac * 0.08),
    emissive: options.level >= 8 ? trimColor : new THREE.Color('#000000'),
    emissiveIntensity: options.level >= 8 ? 0.18 : 0,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3a271c').multiplyScalar(lockedFade),
    bumpMap: textures.fabricBumpMap,
    bumpScale: 0.018,
    metalness: 0.06,
    roughness: 0.72,
  });

  const mannequinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2c323b'),
    metalness: 0.18,
    roughness: 0.65,
  });

  const visorGlowMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    emissive: trimColor,
    emissiveIntensity: spec.id === 'juggernaut_steel' || spec.id === 'chain_warlord' ? 1.55 : 0.75,
    roughness: 0.18,
    metalness: 0.25,
  });

  const figure = new THREE.Group();
  figure.name = `outfit_figure_${spec.id}`;
  root.add(figure);

  // --- Base Articulated Tactical Mannequin (Boots planted at y = 0) ---
  // Boots (left/right)
  for (const side of [-1, 1]) {
    addMesh(figure, new THREE.BoxGeometry(0.15, 0.14, 0.28), leatherMat, [side * 0.145, 0.07, 0.04], [0, 0, 0], `boot_${side}`);
    addMesh(figure, new THREE.BoxGeometry(0.155, 0.05, 0.1), armorPlateMat, [side * 0.145, 0.05, 0.16]);
    // Shins & trousers
    addMesh(figure, new THREE.CylinderGeometry(0.08, 0.07, 0.42, 12), undersuitMat, [side * 0.145, 0.34, 0]);
    // Knee pads
    addMesh(figure, new THREE.BoxGeometry(0.13, 0.12, 0.08), armorPlateMat, [side * 0.145, 0.56, 0.075]);
    // Thighs
    addMesh(figure, new THREE.CylinderGeometry(0.105, 0.086, 0.42, 12), undersuitMat, [side * 0.145, 0.78, 0]);
  }

  // Pelvis / Waist + Utility Belt
  addMesh(figure, new THREE.BoxGeometry(0.44, 0.18, 0.26), undersuitMat, [0, 0.99, 0], [0, 0, 0], 'pelvis');
  addMesh(figure, new THREE.BoxGeometry(0.48, 0.085, 0.3), leatherMat, [0, 1.04, 0], [0, 0, 0], 'belt');
  addMesh(figure, new THREE.BoxGeometry(0.11, 0.095, 0.04), trimMat, [0, 1.04, 0.16], [0, 0, 0], 'belt_buckle');

  // Core Torso / Jacket Chassis
  addMesh(figure, new THREE.BoxGeometry(0.52, 0.56, 0.3), clothMat, [0, 1.36, 0], [0, 0, 0], 'torso');
  // Upper chest taper
  addMesh(figure, new THREE.BoxGeometry(0.56, 0.24, 0.31), clothMat, [0, 1.54, 0], [0, 0, 0], 'chest_upper');

  // Arms (slightly heroic stance)
  for (const side of [-1, 1]) {
    // Upper arm
    addMesh(figure, new THREE.CylinderGeometry(0.086, 0.074, 0.36, 12), clothMat, [side * 0.35, 1.44, 0], [0, 0, side * 0.14], `arm_upper_${side}`);
    // Forearm + bracer
    addMesh(figure, new THREE.CylinderGeometry(0.072, 0.06, 0.32, 12), undersuitMat, [side * 0.4, 1.12, 0.04], [0.22, 0, side * 0.08], `arm_lower_${side}`);
    addMesh(figure, new THREE.CylinderGeometry(0.078, 0.068, 0.18, 10), armorPlateMat, [side * 0.4, 1.12, 0.04], [0.22, 0, side * 0.08]);
    // Tactical glove
    addMesh(figure, new THREE.BoxGeometry(0.1, 0.12, 0.11), leatherMat, [side * 0.42, 0.92, 0.09], [0.15, 0, 0]);
  }

  // Neck + Mannequin Head
  addMesh(figure, new THREE.CylinderGeometry(0.075, 0.09, 0.14, 12), mannequinMat, [0, 1.7, 0], [0, 0, 0], 'neck');
  addMesh(figure, new THREE.SphereGeometry(0.145, 16, 16), mannequinMat, [0, 1.87, 0], [0, 0, 0], 'head');

  // --- Signature Bespoke 3D Silhouette Per Outfit ---
  switch (spec.id) {
    case 'street_leather': {
      // Folded leather collar lapels + diagonal chrome zipper + shoulder patches
      addMesh(figure, new THREE.BoxGeometry(0.16, 0.16, 0.06), clothMat, [-0.14, 1.62, 0.16], [0.18, 0.22, -0.35]);
      addMesh(figure, new THREE.BoxGeometry(0.16, 0.16, 0.06), clothMat, [0.14, 1.62, 0.16], [0.18, -0.22, 0.35]);
      addMesh(figure, new THREE.BoxGeometry(0.032, 0.48, 0.025), trimMat, [0.06, 1.34, 0.162], [0, 0, -0.14], 'zipper');
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.BoxGeometry(0.18, 0.06, 0.22), trimMat, [side * 0.31, 1.65, 0], [0, 0, -side * 0.18]);
      }
      // Subtle survivor bandana/visor glasses
      addMesh(figure, new THREE.BoxGeometry(0.24, 0.065, 0.12), visorGlowMat, [0, 1.88, 0.1], [0, 0, 0], 'shades');
      break;
    }

    case 'plate_hoodie': {
      // Sculpted raised hood cowl + bolted front steel chest plate + X-straps
      addMesh(figure, new THREE.SphereGeometry(0.185, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.72), clothMat, [0, 1.88, -0.04], [-0.25, 0, 0], 'hood_cowl');
      addMesh(figure, new THREE.BoxGeometry(0.42, 0.38, 0.08), armorPlateMat, [0, 1.4, 0.17], [0, 0, 0], 'chest_plate');
      // Corner bolts
      for (const sx of [-0.16, 0.16]) {
        for (const sy of [1.26, 1.54]) {
          addMesh(figure, new THREE.CylinderGeometry(0.02, 0.02, 0.04, 8), trimMat, [sx, sy, 0.21], [Math.PI / 2, 0, 0]);
        }
      }
      // X-harness straps
      addMesh(figure, new THREE.BoxGeometry(0.06, 0.54, 0.04), leatherMat, [0, 1.4, 0.18], [0, 0, 0.6]);
      addMesh(figure, new THREE.BoxGeometry(0.06, 0.54, 0.04), leatherMat, [0, 1.4, 0.18], [0, 0, -0.6]);
      break;
    }

    case 'camo_bandolier': {
      // Tactical scout scarf + diagonal cross-chest bandolier packed with brass shells + shoulder radio
      addMesh(figure, new THREE.TorusGeometry(0.14, 0.055, 10, 18), trimMat, [0, 1.68, 0], [Math.PI / 2, 0, 0], 'shemagh');
      addMesh(figure, new THREE.BoxGeometry(0.11, 0.68, 0.35), leatherMat, [0, 1.38, 0], [0, 0, -0.65], 'bandolier_strap');
      for (let i = -2; i <= 2; i++) {
        addMesh(figure, new THREE.CylinderGeometry(0.02, 0.02, 0.08, 8), trimMat, [i * 0.07, 1.38 + i * 0.055, 0.19], [0, 0, -0.65]);
      }
      // Scout cap + tactical belt pouches
      addMesh(figure, new THREE.CylinderGeometry(0.15, 0.155, 0.1, 14), clothMat, [0, 1.97, 0], [0, 0, 0], 'cap');
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.025, 0.14), clothMat, [0, 1.93, 0.14], [0.12, 0, 0]);
      addMesh(figure, new THREE.BoxGeometry(0.11, 0.14, 0.1), armorPlateMat, [-0.25, 1.04, 0.14]);
      addMesh(figure, new THREE.BoxGeometry(0.11, 0.14, 0.1), armorPlateMat, [0.25, 1.04, 0.14]);
      break;
    }

    case 'iron_apron': {
      // Heavy riveted blacksmith iron apron hanging from chest to knees + heavy welded shoulder cap
      addMesh(figure, new THREE.BoxGeometry(0.46, 0.96, 0.07), armorPlateMat, [0, 1.08, 0.18], [0.05, 0, 0], 'iron_apron_front');
      addMesh(figure, new THREE.BoxGeometry(0.38, 0.24, 0.08), trimMat, [0, 1.46, 0.21], [0, 0, 0], 'chest_bib');
      // Heavy iron rivets down the apron
      for (let i = 0; i < 4; i++) {
        addMesh(figure, new THREE.SphereGeometry(0.022, 8, 8), trimMat, [-0.18, 0.78 + i * 0.22, 0.22]);
        addMesh(figure, new THREE.SphereGeometry(0.022, 8, 8), trimMat, [0.18, 0.78 + i * 0.22, 0.22]);
      }
      // Asymmetric welded shoulder shield + welding mask visor
      addMesh(figure, new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), armorPlateMat, [-0.36, 1.61, 0], [0, 0, 0.45], 'shoulder_shield');
      addMesh(figure, new THREE.BoxGeometry(0.28, 0.24, 0.12), armorPlateMat, [0, 1.88, 0.12], [0, 0, 0], 'welder_mask');
      addMesh(figure, new THREE.BoxGeometry(0.18, 0.045, 0.04), visorGlowMat, [0, 1.89, 0.185]);
      break;
    }

    case 'merc_coat': {
      // Sweeping armored mercenary trench coat tails + popped collar + brow goggles + left pauldron
      addMesh(figure, new THREE.BoxGeometry(0.54, 0.56, 0.08), clothMat, [0, 0.72, -0.15], [-0.1, 0, 0], 'coat_tail_back');
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.54, 0.26), clothMat, [-0.24, 0.73, 0.0], [0, 0, 0.08], 'coat_tail_l');
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.54, 0.26), clothMat, [0.24, 0.73, 0.0], [0, 0, -0.08], 'coat_tail_r');
      // High popped coat collar
      addMesh(figure, new THREE.CylinderGeometry(0.19, 0.21, 0.16, 14, 1, true, Math.PI * 0.2, Math.PI * 1.6), clothMat, [0, 1.72, -0.02]);
      // Asymmetric mercenary pauldron + holsters
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.16, 0.26), armorPlateMat, [-0.36, 1.62, 0], [0, 0, 0.24], 'merc_pauldron');
      addMesh(figure, new THREE.BoxGeometry(0.1, 0.2, 0.12), leatherMat, [0.27, 0.84, 0.04]);
      // Tactical goggles on brow
      addMesh(figure, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 12), visorGlowMat, [-0.06, 1.94, 0.13], [Math.PI / 2, 0, 0]);
      addMesh(figure, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 12), visorGlowMat, [0.06, 1.94, 0.13], [Math.PI / 2, 0, 0]);
      break;
    }

    case 'raider_spikes': {
      // Spiked leather pauldrons (3 steel spikes each!) + spiked knee guards + wasteland respirator mask
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.SphereGeometry(0.17, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), armorPlateMat, [side * 0.36, 1.62, 0], [0, 0, -side * 0.4], `pauldron_${side}`);
        for (let s = 0; s < 3; s++) {
          const ang = -0.45 + s * 0.45;
          addMesh(
            figure,
            new THREE.ConeGeometry(0.032, 0.18, 8),
            trimMat,
            [side * (0.43 + Math.cos(ang) * 0.04), 1.72 + Math.sin(ang) * 0.02, (s - 1) * 0.08],
            [(s - 1) * 0.35, 0, -side * 0.55]
          );
        }
        // Knee spike
        addMesh(figure, new THREE.ConeGeometry(0.036, 0.14, 8), trimMat, [side * 0.145, 0.57, 0.15], [Math.PI / 2, 0, 0]);
      }
      // Crossed studded chest straps + mask
      addMesh(figure, new THREE.BoxGeometry(0.46, 0.12, 0.34), leatherMat, [0, 1.44, 0], [0, 0, 0.22]);
      addMesh(figure, new THREE.BoxGeometry(0.24, 0.14, 0.14), armorPlateMat, [0, 1.82, 0.1], [0, 0, 0], 'raider_mask');
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.055, 0.06), visorGlowMat, [0, 1.91, 0.13]);
      break;
    }

    case 'pauldron_vest': {
      // Reinforced flak vest + oversized layered iron pauldrons + gorget neck guard + thigh plates
      addMesh(figure, new THREE.BoxGeometry(0.56, 0.48, 0.36), armorPlateMat, [0, 1.4, 0], [0, 0, 0], 'flak_vest');
      addMesh(figure, new THREE.CylinderGeometry(0.18, 0.22, 0.12, 14), trimMat, [0, 1.68, 0], [0, 0, 0], 'gorget');
      for (const side of [-1, 1]) {
        // Twin-tiered layered pauldrons
        addMesh(figure, new THREE.BoxGeometry(0.26, 0.18, 0.3), armorPlateMat, [side * 0.38, 1.62, 0], [0, 0, -side * 0.28], `pauldron_top_${side}`);
        addMesh(figure, new THREE.BoxGeometry(0.24, 0.15, 0.28), trimMat, [side * 0.42, 1.48, 0], [0, 0, -side * 0.18], `pauldron_low_${side}`);
        // Thigh armor plates
        addMesh(figure, new THREE.BoxGeometry(0.14, 0.3, 0.22), armorPlateMat, [side * 0.21, 0.8, 0], [0, 0, -side * 0.08]);
      }
      // Tactical steel helmet
      addMesh(figure, new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), armorPlateMat, [0, 1.9, 0], [0, 0, 0], 'helmet');
      addMesh(figure, new THREE.BoxGeometry(0.2, 0.05, 0.05), visorGlowMat, [0, 1.88, 0.15]);
      break;
    }

    case 'commando_rig': {
      // Full military plate carrier + 3 front mag pouches + tactical ballistic helmet + rear tactical pack
      addMesh(figure, new THREE.BoxGeometry(0.54, 0.48, 0.35), armorPlateMat, [0, 1.4, 0], [0, 0, 0], 'plate_carrier');
      for (let i = -1; i <= 1; i++) {
        addMesh(figure, new THREE.BoxGeometry(0.12, 0.18, 0.09), clothMat, [i * 0.15, 1.28, 0.21]);
        addMesh(figure, new THREE.BoxGeometry(0.11, 0.04, 0.095), trimMat, [i * 0.15, 1.36, 0.21]);
      }
      // Rear tactical backpack + radio antenna
      addMesh(figure, new THREE.BoxGeometry(0.4, 0.44, 0.2), clothMat, [0, 1.4, -0.24], [0, 0, 0], 'tactical_pack');
      addMesh(figure, new THREE.CylinderGeometry(0.012, 0.014, 0.42, 8), trimMat, [-0.15, 1.8, -0.24]);
      // Ballistic helmet + NVG mount + glowing green tactical visor
      addMesh(figure, new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), clothMat, [0, 1.9, 0], [0, 0, 0], 'ballistic_helm');
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.075, 0.08), visorGlowMat, [0, 1.88, 0.14], [0, 0, 0], 'tactical_visor');
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.BoxGeometry(0.18, 0.18, 0.24), armorPlateMat, [side * 0.35, 1.56, 0], [0, 0, -side * 0.2]);
      }
      break;
    }

    case 'chain_warlord': {
      // Heavy blackened warlord cuirass + draped metallic chains + horned battle helm + glowing forge vents
      addMesh(figure, new THREE.BoxGeometry(0.58, 0.52, 0.38), armorPlateMat, [0, 1.4, 0], [0, 0, 0], 'warlord_cuirass');
      // Glowing forge chest vent
      addMesh(figure, new THREE.BoxGeometry(0.24, 0.08, 0.04), visorGlowMat, [0, 1.48, 0.195]);
      // Draped iron chain links across chest & waist
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const x = -0.26 + t * 0.52;
        const y = 1.56 - Math.sin(t * Math.PI) * 0.22;
        addMesh(figure, new THREE.TorusGeometry(0.042, 0.014, 8, 12), trimMat, [x, y, 0.21], [0, i % 2 === 0 ? 0.35 : -0.35, 0.2]);
      }
      // Massive twin spiked pauldrons
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.BoxGeometry(0.3, 0.24, 0.34), armorPlateMat, [side * 0.4, 1.62, 0], [0, 0, -side * 0.32], `warlord_pauldron_${side}`);
        addMesh(figure, new THREE.ConeGeometry(0.055, 0.24, 8), trimMat, [side * 0.48, 1.79, 0], [0, 0, -side * 0.45]);
      }
      // Ridged warlord helm + glowing orange visor slit
      addMesh(figure, new THREE.CylinderGeometry(0.16, 0.175, 0.3, 14), armorPlateMat, [0, 1.89, 0], [0, 0, 0], 'warlord_helm');
      addMesh(figure, new THREE.BoxGeometry(0.05, 0.2, 0.36), trimMat, [0, 2.04, 0]);
      addMesh(figure, new THREE.BoxGeometry(0.22, 0.045, 0.05), visorGlowMat, [0, 1.9, 0.165]);
      break;
    }

    case 'juggernaut_steel': {
      // Legendary full-body heavy exoskeleton juggernaut suit + hunched blast collar + glowing cyan reactor core + dorsal power pack
      addMesh(figure, new THREE.BoxGeometry(0.68, 0.58, 0.44), armorPlateMat, [0, 1.42, 0], [0, 0, 0], 'exo_chest');
      // Glowing cyan chest core reactor + frame
      addMesh(figure, new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), trimMat, [0, 1.46, 0.21], [Math.PI / 2, 0, 0]);
      addMesh(figure, new THREE.CylinderGeometry(0.075, 0.075, 0.07, 16), visorGlowMat, [0, 1.46, 0.22], [Math.PI / 2, 0, 0], 'reactor_core');
      // Massive hunched blast collar
      addMesh(figure, new THREE.CylinderGeometry(0.28, 0.32, 0.24, 14, 1, true, Math.PI * 0.15, Math.PI * 1.7), armorPlateMat, [0, 1.76, -0.02], [0, 0, 0], 'blast_collar');
      // Colossal layered juggernaut pauldrons + cyan trim strips
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.BoxGeometry(0.36, 0.32, 0.4), armorPlateMat, [side * 0.46, 1.62, 0], [0, 0, -side * 0.22], `jug_pauldron_${side}`);
        addMesh(figure, new THREE.BoxGeometry(0.05, 0.26, 0.42), visorGlowMat, [side * 0.56, 1.62, 0], [0, 0, -side * 0.22]);
        // Heavy armored greaves & gauntlets
        addMesh(figure, new THREE.BoxGeometry(0.21, 0.42, 0.24), armorPlateMat, [side * 0.155, 0.36, 0.02]);
        addMesh(figure, new THREE.BoxGeometry(0.18, 0.28, 0.2), armorPlateMat, [side * 0.42, 1.12, 0.05], [0.2, 0, side * 0.08]);
      }
      // Oversized domed blast helmet + glowing cyan armored visor slit
      addMesh(figure, new THREE.SphereGeometry(0.21, 18, 16), armorPlateMat, [0, 1.9, 0], [0, 0, 0], 'jug_helmet');
      addMesh(figure, new THREE.BoxGeometry(0.26, 0.065, 0.08), visorGlowMat, [0, 1.9, 0.18], [0, 0, 0], 'jug_visor');
      // Heavy dorsal exo-power pack
      addMesh(figure, new THREE.BoxGeometry(0.48, 0.54, 0.26), armorPlateMat, [0, 1.46, -0.32], [0, 0, 0], 'exo_pack');
      addMesh(figure, new THREE.BoxGeometry(0.1, 0.36, 0.06), visorGlowMat, [0, 1.46, -0.45]);
      break;
    }
  }

  // Ensure boots rest cleanly on turntable pedestal y = 0.01
  const box = new THREE.Box3().setFromObject(figure);
  figure.position.y = 0.01 - box.min.y;

  return root;
}

// ============================================================================
// 3. CLEAN GPU RESOURCE DISPOSAL HELPER
// ============================================================================

export function disposeObject3D(object: THREE.Object3D): void {
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry && !disposedGeometries.has(mesh.geometry)) {
      mesh.geometry.dispose();
      disposedGeometries.add(mesh.geometry);
    }
    const mats = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
        ? [mesh.material]
        : [];
    for (const mat of mats) {
      if (disposedMaterials.has(mat)) continue;
      disposedMaterials.add(mat);
      const std = mat as THREE.MeshStandardMaterial;
      for (const tex of [std.map, std.roughnessMap, std.metalnessMap, std.bumpMap, std.normalMap, std.emissiveMap]) {
        if (tex && !disposedTextures.has(tex)) {
          tex.dispose();
          disposedTextures.add(tex);
        }
      }
      mat.dispose();
    }
  });
}
