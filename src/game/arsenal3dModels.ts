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
import {
  buildRealisticHumanBody,
  createBeveledProfileGeometry,
  createChamferedBoxGeometry,
  createCurvedTubeGeometry,
  createMachinedAxisLathe,
  createRealisticTextures,
  type RealisticTextureBundle,
} from './realistic3dHelpers';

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
// High-Fidelity PBR Material Bank (Oiled Gunmetal, Satin Walnut, Knurled Grip)
// ============================================================================

interface MaterialBank {
  steelDark: THREE.MeshPhysicalMaterial;
  steelMid: THREE.MeshStandardMaterial;
  steelBright: THREE.MeshStandardMaterial;
  rustIron: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  wood: THREE.MeshPhysicalMaterial;
  polymer: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  lensGlass: THREE.MeshPhysicalMaterial;
  elementGlow: THREE.MeshStandardMaterial;
  evolvedGold: THREE.MeshStandardMaterial;
  accentLed: THREE.MeshStandardMaterial;
}

function createWeaponMaterials(options: Weapon3DBuildOptions, textures: RealisticTextureBundle): MaterialBank {
  const lvFrac = Math.min(1, Math.max(0, (options.level - 1) / 14));
  const polishDrop = lvFrac * 0.1;
  const lockedFade = options.locked ? 0.85 : 1.0;

  const elemSpec = getWeaponElementSpec(options.elementId ?? 'standard');
  const elemColor = new THREE.Color(elemSpec.bulletTint);
  const hasElement = options.elementId && options.elementId !== 'standard';

  // Oiled blued gunmetal steel with anisotropic brushed grain + clear oil sheen
  const steelDark = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2b323b').multiplyScalar(lockedFade),
    map: textures.brushedMetalMap,
    roughnessMap: textures.brushedMetalRoughMap,
    bumpMap: textures.brushedMetalBumpMap,
    bumpScale: 0.012,
    metalness: 0.88,
    roughness: Math.max(0.22, 0.38 - polishDrop),
    clearcoat: 0.24,
    clearcoatRoughness: 0.34,
  });

  const steelMid = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#545f6c').multiplyScalar(lockedFade),
    map: textures.brushedMetalMap,
    roughnessMap: textures.brushedMetalRoughMap,
    bumpMap: textures.brushedMetalBumpMap,
    bumpScale: 0.01,
    metalness: 0.9,
    roughness: Math.max(0.2, 0.34 - polishDrop),
  });

  const steelBright = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9ea9b5').multiplyScalar(lockedFade),
    map: textures.brushedMetalMap,
    bumpMap: textures.brushedMetalBumpMap,
    bumpScale: 0.006,
    metalness: 0.94,
    roughness: Math.max(0.14, 0.24 - polishDrop * 0.5),
  });

  const rustIron = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5d4031').multiplyScalar(lockedFade),
    map: textures.brushedMetalMap,
    bumpMap: textures.brushedMetalBumpMap,
    bumpScale: 0.022,
    metalness: 0.62,
    roughness: 0.62,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: new THREE.Color(options.evolved ? '#ffd86f' : '#c99b4a').multiplyScalar(lockedFade),
    map: textures.brushedMetalMap,
    metalness: 0.92,
    roughness: options.evolved ? 0.18 : 0.28,
    emissive: options.evolved ? new THREE.Color('#7a4b09') : new THREE.Color('#000000'),
    emissiveIntensity: options.evolved ? 0.35 : 0,
  });

  // Hand-rubbed oiled walnut stock wood with physical satin lacquer sheen
  const wood = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#8e532d').multiplyScalar(lockedFade),
    map: textures.walnutWoodMap,
    bumpMap: textures.walnutWoodBumpMap,
    bumpScale: 0.018,
    metalness: 0.03,
    roughness: 0.56,
    clearcoat: 0.36,
    clearcoatRoughness: 0.34,
  });

  // Diamond-knurled matte ballistic polymer
  const polymer = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1c2127'),
    bumpMap: textures.knurledGripBumpMap,
    bumpScale: 0.02,
    metalness: 0.08,
    roughness: 0.78,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#13161b'),
    bumpMap: textures.knurledGripBumpMap,
    bumpScale: 0.01,
    metalness: 0.04,
    roughness: 0.92,
  });

  // Coated multi-layer sapphire/cyan optical scope lens
  const lensGlass = new THREE.MeshPhysicalMaterial({
    color: hasElement ? elemColor.clone().multiplyScalar(0.55) : new THREE.Color('#194659'),
    emissive: hasElement ? elemColor : new THREE.Color('#2db7d9'),
    emissiveIntensity: 0.48,
    metalness: 0.2,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const elementGlow = new THREE.MeshStandardMaterial({
    color: elemColor,
    metalness: 0.35,
    roughness: 0.22,
    emissive: elemColor,
    emissiveIntensity: hasElement ? 1.45 : 0.4,
  });

  const evolvedGold = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffcf5c'),
    map: textures.brushedMetalMap,
    metalness: 0.95,
    roughness: 0.16,
    emissive: new THREE.Color('#ffb024'),
    emissiveIntensity: 0.42,
  });

  const accentLed = new THREE.MeshStandardMaterial({
    color: hasElement ? elemColor : new THREE.Color('#66d9c3'),
    emissive: hasElement ? elemColor : new THREE.Color('#66d9c3'),
    emissiveIntensity: 1.35,
    roughness: 0.18,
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
    lensGlass,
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

// Reusable ergonomic contoured pistol grip silhouette (centered around upper-rear mount)
function createErgonomicGripGeometry(width = 0.135, scale = 1.0): THREE.ExtrudeGeometry {
  const pts: ReadonlyArray<readonly [number, number]> = [
    [-0.1, 0.04],
    [0.11, 0.04],
    [0.07, -0.08],
    [0.03, -0.2],
    [-0.02, -0.44],
    [-0.22, -0.46],
    [-0.16, -0.22],
    [-0.14, -0.06],
  ].map(([x, y]) => [x * scale, y * scale] as const);
  return createBeveledProfileGeometry(pts, width, 0.014, 0.014, 3);
}

// Reusable realistic contoured rifle stock silhouette (Monte Carlo comb + wrist + curved butt)
function createClassicRifleStockGeometry(lengthScale = 1.0, thickness = 0.135): THREE.ExtrudeGeometry {
  const pts: ReadonlyArray<readonly [number, number]> = [
    [0.06, 0.09],
    [-0.12, 0.07],
    [-0.24, 0.09],
    [-0.86 * lengthScale, 0.06],
    [-0.96 * lengthScale, 0.03],
    [-0.98 * lengthScale, -0.26],
    [-0.88 * lengthScale, -0.25],
    [-0.36, -0.1],
    [-0.18, -0.14],
    [-0.04, -0.09],
    [0.06, -0.06],
  ];
  return createBeveledProfileGeometry(pts, thickness, 0.016, 0.016, 3);
}

// Reusable curved tubular trigger guard + curved trigger blade
function addTriggerAssembly(
  parent: THREE.Object3D,
  x: number,
  y: number,
  guardMat: THREE.Material,
  triggerMat: THREE.Material,
  scale = 1.0
): void {
  const guardGeom = createCurvedTubeGeometry(
    [
      [x - 0.12 * scale, y + 0.02 * scale, 0],
      [x - 0.1 * scale, y - 0.11 * scale, 0],
      [x + 0.01 * scale, y - 0.13 * scale, 0],
      [x + 0.11 * scale, y - 0.1 * scale, 0],
      [x + 0.13 * scale, y + 0.03 * scale, 0],
    ],
    0.014 * scale,
    18,
    8
  );
  addMesh(parent, guardGeom, guardMat);
  const triggerGeom = createCurvedTubeGeometry(
    [
      [x + 0.01 * scale, y + 0.01 * scale, 0],
      [x - 0.015 * scale, y - 0.045 * scale, 0],
      [x + 0.012 * scale, y - 0.09 * scale, 0],
    ],
    0.011 * scale,
    10,
    6
  );
  addMesh(parent, triggerGeom, triggerMat);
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

  const textures = createRealisticTextures(Boolean(options.isSoftwareGl));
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
      // Stepped machined scrap pipe barrel + threaded muzzle collar + recessed dark bore
      const barrelLathe = createMachinedAxisLathe(
        [
          [0.02, 0.068],
          [0.14, 0.068],
          [0.16, 0.056],
          [0.78, 0.052],
          [0.8, 0.066],
          [0.88, 0.066],
          [0.9, 0.052],
          [0.9, 0.032],
          [0.84, 0.032],
        ],
        20
      );
      addMesh(body, barrelLathe, m.steelMid, [0, 0.14, 0], [0, 0, 0], 'barrel');
      addBarrelCyl(body, 0.072, 0.072, 0.075, 18, trimMat, [0.83, 0.14, 0], 'muzzle_collar');
      addBarrelCyl(body, 0.075, 0.075, 0.085, 18, m.rustIron, [0.14, 0.14, 0], 'weld_collar');
      addBarrelCyl(body, 0.03, 0.03, 0.04, 14, m.rubber, [0.9, 0.14, 0], 'bore');

      // Chamfered steel slide/receiver + beveled upper reinforcement strap + ejection port
      addMesh(body, createChamferedBoxGeometry(0.68, 0.2, 0.165, 0.018), m.steelDark, [-0.14, 0.1, 0], [0, 0, 0], 'receiver');
      addMesh(body, createChamferedBoxGeometry(0.56, 0.058, 0.182, 0.012), m.rustIron, [-0.12, 0.205, 0], [0, 0, 0], 'top_strap');
      addMesh(body, createChamferedBoxGeometry(0.18, 0.065, 0.174, 0.008), m.steelBright, [-0.04, 0.135, 0], [0, 0, 0], 'bolt_port');

      // Machined hex cross-bolts
      addMesh(body, new THREE.CylinderGeometry(0.026, 0.026, 0.205, 6), trimMat, [-0.32, 0.11, 0], [Math.PI / 2, 0, 0]);
      addMesh(body, new THREE.CylinderGeometry(0.026, 0.026, 0.205, 6), trimMat, [0.05, 0.11, 0], [Math.PI / 2, 0, 0]);

      // Sculpted ergonomic walnut pistol grip + knurled leather grip wraps + lanyard ring
      addMesh(body, createErgonomicGripGeometry(0.145, 1.08), m.wood, [-0.28, 0.0, 0], [0, 0, 0], 'grip');
      for (let i = 0; i < 3; i++) {
        addMesh(
          body,
          createChamferedBoxGeometry(0.22, 0.058, 0.158, 0.012),
          m.polymer,
          [-0.33 - i * 0.032, -0.12 - i * 0.115, 0],
          [0, 0, -0.22]
        );
      }
      addMesh(body, new THREE.TorusGeometry(0.032, 0.009, 8, 16), trimMat, [-0.46, -0.49, 0]);

      // Curved tubular trigger guard & trigger + ramped front/rear iron sights
      addTriggerAssembly(body, -0.09, -0.02, m.steelDark, trimMat, 1.0);
      addMesh(
        body,
        createBeveledProfileGeometry(
          [
            [-0.04, 0],
            [0.03, 0],
            [0.02, 0.07],
            [-0.01, 0.065],
          ],
          0.03,
          0.005,
          0.005,
          2
        ),
        m.steelBright,
        [0.82, 0.2, 0]
      );
      addMesh(body, createChamferedBoxGeometry(0.055, 0.065, 0.105, 0.008), m.steelDark, [-0.42, 0.25, 0]);
      anchors = { muzzleX: 0.91, barrelY: 0.14, barrelRadius: 0.056, magX: 0.02, magY: -0.06, railX: 0.12, railY: 0.24, receiverX: -0.14, receiverY: 0.1, receiverZ: 0.09 };
      break;
    }

    case 'flare_sawnoff': {
      // Sculpted break-action flared barrel via LatheGeometry with dramatic brass bell mouth
      const flareLathe = createMachinedAxisLathe(
        [
          [0.04, 0.092],
          [0.72, 0.086],
          [0.78, 0.098],
          [0.88, 0.122],
          [0.92, 0.122],
          [0.92, 0.076],
          [0.82, 0.074],
        ],
        24
      );
      addMesh(body, flareLathe, m.rustIron, [0, 0.15, 0], [0, 0, 0], 'flare_barrel');
      addBarrelCyl(body, 0.124, 0.098, 0.13, 22, trimMat, [0.85, 0.15, 0], 'flare_bell');
      addBarrelCyl(body, 0.072, 0.072, 0.04, 18, m.rubber, [0.91, 0.15, 0], 'bore');

      // Top locking lug + hinge knuckle + beveled brass break-action receiver + walnut forend
      addMesh(body, new THREE.CylinderGeometry(0.066, 0.066, 0.205, 18), m.steelMid, [0.1, 0.03, 0], [Math.PI / 2, 0, 0], 'hinge');
      addMesh(body, createChamferedBoxGeometry(0.46, 0.24, 0.19, 0.02), trimMat, [-0.14, 0.1, 0], [0, 0, 0], 'receiver');
      addMesh(body, createChamferedBoxGeometry(0.32, 0.11, 0.165, 0.022), m.wood, [0.35, 0.03, 0], [0, 0, 0], 'forend');

      // Sculpted curved spur hammer
      addMesh(
        body,
        createBeveledProfileGeometry(
          [
            [-0.04, -0.05],
            [0.05, -0.04],
            [0.06, 0.04],
            [-0.02, 0.1],
            [-0.09, 0.09],
            [-0.06, 0.04],
          ],
          0.046,
          0.008,
          0.008,
          2
        ),
        m.steelBright,
        [-0.36, 0.24, 0],
        [0, 0, 0],
        'hammer'
      );

      // Sweeping curved birdshead sawn-off walnut grip + brass pommel cap
      const sawnGrip = createBeveledProfileGeometry(
        [
          [0.08, 0.08],
          [-0.08, 0.06],
          [-0.24, -0.04],
          [-0.44, -0.26],
          [-0.38, -0.4],
          [-0.22, -0.34],
          [-0.08, -0.14],
          [0.08, -0.08],
        ],
        0.15,
        0.02,
        0.02,
        3
      );
      addMesh(body, sawnGrip, m.wood, [-0.32, 0.04, 0], [0, 0, 0], 'grip');
      addMesh(body, new THREE.CylinderGeometry(0.082, 0.082, 0.155, 16), trimMat, [-0.66, -0.28, 0], [Math.PI / 2, 0, 0], 'pommel');

      addTriggerAssembly(body, -0.15, -0.02, m.steelDark, m.steelBright, 1.0);
      anchors = { muzzleX: 0.92, barrelY: 0.15, barrelRadius: 0.095, magX: 0.08, magY: -0.08, railX: 0.15, railY: 0.26, receiverX: -0.14, receiverY: 0.1, receiverZ: 0.1 };
      break;
    }

    case 'rust_revolver': {
      // Heavy octagonal barrel + ventilated top sight rib + underlug ejector shroud
      addBarrelCyl(body, 0.056, 0.062, 0.9, 8, m.steelDark, [0.58, 0.16, 0], 'oct_barrel');
      addBarrelCyl(body, 0.032, 0.032, 0.04, 14, m.rubber, [1.03, 0.16, 0], 'bore');
      addMesh(body, createChamferedBoxGeometry(0.84, 0.058, 0.055, 0.008), m.rustIron, [0.56, 0.232, 0], [0, 0, 0], 'top_rib');
      // Ventilated rib cutouts
      for (let i = 0; i < 4; i++) {
        addMesh(body, new THREE.BoxGeometry(0.1, 0.032, 0.062), m.rubber, [0.28 + i * 0.18, 0.228, 0]);
      }
      addBarrelCyl(body, 0.03, 0.03, 0.66, 12, m.steelMid, [0.47, 0.075, 0], 'ejector_rod');
      // Ramped brass blade front sight
      addMesh(
        body,
        createBeveledProfileGeometry(
          [
            [-0.06, 0],
            [0.05, 0],
            [0.05, 0.085],
            [-0.02, 0.05],
          ],
          0.028,
          0.004,
          0.004,
          2
        ),
        trimMat,
        [0.94, 0.24, 0],
        [0, 0, 0],
        'front_sight'
      );

      // Sculpted steel revolver frame (top strap, recoil shield, crane)
      addMesh(body, createChamferedBoxGeometry(0.56, 0.068, 0.155, 0.012), m.steelDark, [-0.1, 0.265, 0], [0, 0, 0], 'top_strap');
      addMesh(body, createChamferedBoxGeometry(0.58, 0.088, 0.155, 0.014), m.steelDark, [-0.1, -0.03, 0], [0, 0, 0], 'lower_frame');
      addMesh(body, createChamferedBoxGeometry(0.15, 0.34, 0.165, 0.018), m.steelDark, [-0.34, 0.115, 0], [0, 0, 0], 'recoil_shield');

      // Fluted 6-chamber revolving cylinder + 6 recessed brass cartridge rims + center star pin
      addBarrelCyl(body, 0.138, 0.138, 0.33, 24, m.steelMid, [-0.08, 0.12, 0], 'cylinder');
      addBarrelCyl(body, 0.024, 0.024, 0.38, 12, m.steelBright, [-0.08, 0.12, 0], 'cylinder_axis');
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const cy = 0.12 + Math.cos(ang) * 0.084;
        const cz = Math.sin(ang) * 0.084;
        addBarrelCyl(body, 0.032, 0.032, 0.35, 12, trimMat, [-0.08, cy, cz]);
        // Cylinder flute grooves between chambers
        const fang = ang + Math.PI / 6;
        addBarrelCyl(
          body,
          0.022,
          0.022,
          0.22,
          8,
          m.steelDark,
          [-0.08, 0.12 + Math.cos(fang) * 0.132, Math.sin(fang) * 0.132]
        );
      }

      // Sculpted spur hammer
      addMesh(
        body,
        createBeveledProfileGeometry(
          [
            [-0.04, -0.05],
            [0.05, -0.04],
            [0.06, 0.03],
            [-0.03, 0.11],
            [-0.1, 0.1],
            [-0.06, 0.04],
          ],
          0.044,
          0.008,
          0.008,
          2
        ),
        m.steelBright,
        [-0.42, 0.24, 0],
        [0, 0, 0],
        'hammer'
      );

      // Sweeping classic revolver walnut grip + brass grip medallion + buttcap
      const revGrip = createBeveledProfileGeometry(
        [
          [0.07, 0.08],
          [-0.06, 0.06],
          [-0.16, -0.1],
          [-0.27, -0.44],
          [-0.06, -0.48],
          [0.02, -0.18],
          [0.08, -0.04],
        ],
        0.15,
        0.018,
        0.018,
        3
      );
      addMesh(body, revGrip, m.wood, [-0.4, 0.02, 0], [0, 0, 0], 'grip');
      addMesh(body, createChamferedBoxGeometry(0.22, 0.045, 0.16, 0.008), trimMat, [-0.57, -0.45, 0], [0, 0, -0.22], 'buttcap');

      addTriggerAssembly(body, -0.14, -0.05, m.steelDark, trimMat, 1.05);
      anchors = { muzzleX: 1.03, barrelY: 0.16, barrelRadius: 0.06, magX: -0.08, magY: -0.14, railX: 0.18, railY: 0.29, receiverX: -0.08, receiverY: 0.12, receiverZ: 0.13 };
      break;
    }

    case 'trench_shotgun': {
      // Tapered heavy steel barrel + perforated trench heat-shield + bayonet lug + under-barrel tube mag
      const barrelLathe = createMachinedAxisLathe(
        [
          [-0.12, 0.056],
          [0.12, 0.053],
          [1.24, 0.048],
          [1.32, 0.052],
          [1.32, 0.036],
          [1.26, 0.036],
        ],
        20
      );
      addMesh(body, barrelLathe, m.steelDark, [0, 0.18, 0], [0, 0, 0], 'barrel');
      addBarrelCyl(body, 0.068, 0.068, 0.88, 18, m.steelMid, [0.64, 0.18, 0], 'heat_shield');
      for (let i = 0; i < 6; i++) {
        addBarrelCyl(body, 0.073, 0.073, 0.03, 18, m.rustIron, [0.26 + i * 0.15, 0.18, 0]);
      }
      // Under-barrel tube mag + bayonet lug collar + knurled brass end cap
      addBarrelCyl(body, 0.044, 0.044, 1.18, 16, m.steelDark, [0.46, 0.075, 0], 'tube_mag');
      addBarrelCyl(body, 0.054, 0.054, 0.07, 16, trimMat, [1.06, 0.075, 0], 'mag_cap');
      addMesh(body, createChamferedBoxGeometry(0.09, 0.16, 0.11, 0.01), m.steelMid, [1.02, 0.13, 0]);

      // Sculpted ribbed walnut corncob pump forend
      const pumpLathe = createMachinedAxisLathe(
        [
          [0.24, 0.056],
          [0.28, 0.078],
          [0.64, 0.078],
          [0.68, 0.056],
        ],
        18
      );
      addMesh(body, pumpLathe, m.wood, [0, 0.075, 0], [0, 0, 0], 'pump_forend');
      for (let i = 0; i < 6; i++) {
        addBarrelCyl(body, 0.081, 0.081, 0.02, 16, m.polymer, [0.3 + i * 0.065, 0.075, 0]);
      }

      // Chamfered steel receiver + chrome ejection bolt + shell lifter
      addMesh(body, createChamferedBoxGeometry(0.64, 0.225, 0.165, 0.02), m.steelDark, [-0.28, 0.125, 0], [0, 0, 0], 'receiver');
      addMesh(body, createChamferedBoxGeometry(0.24, 0.072, 0.178, 0.008), m.steelBright, [-0.2, 0.155, 0], [0, 0, 0], 'bolt_carrier');

      // Sculpted classic Monte Carlo walnut stock + ventilated rubber recoil buttpad
      addMesh(body, createClassicRifleStockGeometry(1.0, 0.14), m.wood, [-0.56, 0.12, 0], [0, 0, 0], 'stock');
      addMesh(body, createChamferedBoxGeometry(0.065, 0.32, 0.148, 0.014), m.rubber, [-1.52, -0.0, 0], [0, 0, 0.04], 'buttpad');

      addTriggerAssembly(body, -0.46, 0.01, m.steelDark, trimMat, 0.95);
      addMesh(body, new THREE.SphereGeometry(0.025, 12, 12), trimMat, [1.26, 0.24, 0]);
      anchors = { muzzleX: 1.32, barrelY: 0.18, barrelRadius: 0.055, magX: -0.15, magY: -0.02, railX: -0.18, railY: 0.25, receiverX: -0.28, receiverY: 0.12, receiverZ: 0.09 };
      break;
    }

    case 'scrap_smg': {
      // Stamped chamfered submachine receiver + ribbed top dust cover + tubular barrel shroud
      addMesh(body, createChamferedBoxGeometry(0.86, 0.22, 0.165, 0.018), m.steelDark, [-0.08, 0.12, 0], [0, 0, 0], 'receiver');
      addMesh(body, createChamferedBoxGeometry(0.76, 0.056, 0.172, 0.014), m.rustIron, [-0.08, 0.235, 0], [0, 0, 0], 'top_cover');
      // Vented shroud + protruding machined barrel + ported brass compensator
      addBarrelCyl(body, 0.072, 0.072, 0.56, 18, m.steelMid, [0.58, 0.14, 0], 'shroud');
      for (let i = 0; i < 4; i++) {
        addMesh(body, new THREE.CylinderGeometry(0.02, 0.02, 0.152, 8), m.rubber, [0.42 + i * 0.11, 0.14, 0], [Math.PI / 2, 0, 0]);
      }
      addBarrelCyl(body, 0.042, 0.044, 0.34, 16, m.steelDark, [0.92, 0.14, 0], 'barrel');
      addBarrelCyl(body, 0.058, 0.052, 0.11, 16, trimMat, [1.08, 0.14, 0], 'compensator');

      // Curved contoured stick magazine + brass baseplate
      const smgMag = createBeveledProfileGeometry(
        [
          [-0.07, 0.04],
          [0.07, 0.04],
          [0.11, -0.26],
          [0.17, -0.52],
          [0.03, -0.55],
          [-0.02, -0.28],
        ],
        0.105,
        0.012,
        0.012,
        2
      );
      addMesh(body, smgMag, m.steelDark, [0.2, 0.0, 0], [0, 0, 0], 'magazine');
      addMesh(body, createChamferedBoxGeometry(0.16, 0.055, 0.118, 0.008), trimMat, [0.3, -0.53, 0], [0, 0, 0.24], 'mag_plate');

      // Ergonomic knurled polymer pistol grip + trigger guard
      addMesh(body, createErgonomicGripGeometry(0.125, 0.92), m.polymer, [-0.25, 0.01, 0], [0, 0, 0], 'grip');
      addTriggerAssembly(body, -0.05, 0.01, m.steelDark, m.steelBright, 0.9);

      // Tubular folding wire stock (continuous smooth bent steel tube + rubber buttplate!)
      for (const zOff of [-0.058, 0.058]) {
        const wireGeom = createCurvedTubeGeometry(
          [
            [-0.5, 0.17, zOff],
            [-0.86, 0.17, zOff],
            [-1.18, 0.15, zOff],
            [-1.2, 0.02, zOff],
          ],
          0.02,
          18,
          8
        );
        addMesh(body, wireGeom, m.steelBright, [0, 0, 0], [0, 0, 0], zOff > 0 ? 'stock_rod_l' : 'stock_rod_r');
      }
      addMesh(body, createChamferedBoxGeometry(0.065, 0.32, 0.165, 0.014), m.rubber, [-1.21, 0.08, 0], [0, 0, 0], 'wire_butt');

      // Side charging knob + hooded front & aperture rear sights
      addMesh(body, new THREE.CylinderGeometry(0.024, 0.024, 0.12, 12), m.steelBright, [0.12, 0.16, 0.12], [Math.PI / 2, 0, 0]);
      addMesh(body, new THREE.TorusGeometry(0.036, 0.009, 8, 16), m.steelBright, [0.84, 0.24, 0], [0, Math.PI / 2, 0]);
      addMesh(body, createChamferedBoxGeometry(0.055, 0.08, 0.085, 0.008), m.steelDark, [-0.42, 0.285, 0]);
      anchors = { muzzleX: 1.14, barrelY: 0.14, barrelRadius: 0.052, magX: 0.22, magY: -0.22, railX: -0.04, railY: 0.28, receiverX: -0.08, receiverY: 0.12, receiverZ: 0.09 };
      break;
    }

    case 'lever_carbine': {
      // Long blued octagon barrel + full-length tube mag + gleaming brass bands & sculpted receiver
      addBarrelCyl(body, 0.042, 0.048, 1.56, 8, m.steelDark, [0.64, 0.17, 0], 'oct_barrel');
      addBarrelCyl(body, 0.036, 0.036, 1.38, 16, m.steelMid, [0.56, 0.09, 0], 'tube_mag');
      addMesh(body, createChamferedBoxGeometry(0.065, 0.175, 0.112, 0.012), trimMat, [0.88, 0.13, 0]);
      addMesh(body, createChamferedBoxGeometry(0.065, 0.175, 0.112, 0.012), trimMat, [0.22, 0.13, 0]);
      // Contoured satin walnut forend
      addMesh(body, createChamferedBoxGeometry(0.76, 0.115, 0.115, 0.022), m.wood, [0.52, 0.09, 0], [0, 0, 0], 'forend');

      // Signature engraved brass receiver + loading gate + sculpted exposed hammer
      addMesh(body, createChamferedBoxGeometry(0.58, 0.225, 0.155, 0.02), trimMat, [-0.26, 0.12, 0], [0, 0, 0], 'brass_receiver');
      addMesh(body, createChamferedBoxGeometry(0.14, 0.055, 0.165, 0.008), m.steelBright, [-0.18, 0.12, 0]);
      addMesh(
        body,
        createBeveledProfileGeometry(
          [
            [-0.03, -0.04],
            [0.05, -0.03],
            [0.05, 0.04],
            [-0.03, 0.1],
            [-0.09, 0.09],
            [-0.05, 0.04],
          ],
          0.042,
          0.008,
          0.008,
          2
        ),
        m.steelBright,
        [-0.54, 0.24, 0],
        [0, 0, 0],
        'hammer'
      );

      // Authentic sculpted large-loop Winchester finger lever via TubeGeometry!
      const leverGeom = createCurvedTubeGeometry(
        [
          [-0.22, 0.01, 0],
          [-0.24, -0.14, 0],
          [-0.42, -0.16, 0],
          [-0.58, -0.11, 0],
          [-0.56, -0.01, 0],
          [-0.36, -0.01, 0],
        ],
        0.018,
        24,
        10,
        true
      );
      addMesh(body, leverGeom, m.steelDark, [0, 0, 0], [0, 0, 0], 'finger_lever');

      // Classic straight satin walnut stock + curved crescent brass buttplate
      addMesh(body, createClassicRifleStockGeometry(1.02, 0.135), m.wood, [-0.52, 0.11, 0], [0, 0, 0], 'stock');
      addMesh(body, createChamferedBoxGeometry(0.055, 0.31, 0.145, 0.012), trimMat, [-1.5, -0.01, 0], [0, 0, 0.05], 'buttplate');

      // Buckhorn rear sight + brass front bead
      addMesh(body, createChamferedBoxGeometry(0.06, 0.075, 0.09, 0.008), m.steelDark, [0.16, 0.23, 0]);
      addMesh(body, createChamferedBoxGeometry(0.04, 0.07, 0.025, 0.005), trimMat, [1.36, 0.23, 0]);
      anchors = { muzzleX: 1.43, barrelY: 0.17, barrelRadius: 0.046, magX: -0.18, magY: -0.04, railX: -0.22, railY: 0.25, receiverX: -0.26, receiverY: 0.12, receiverZ: 0.085 };
      break;
    }

    case 'heavy_shotgun': {
      // Heavy twin-tube tactical breaching shotgun + ported muzzle brake + Picatinny top rail
      addBarrelCyl(body, 0.058, 0.062, 1.32, 20, m.steelDark, [0.56, 0.19, 0], 'heavy_barrel');
      addBarrelCyl(body, 0.052, 0.052, 1.18, 18, m.steelMid, [0.48, 0.07, 0], 'lower_tube');
      // Machined slotted breaching compensator
      addMesh(body, createChamferedBoxGeometry(0.25, 0.15, 0.15, 0.018), m.steelBright, [1.26, 0.19, 0], [0, 0, 0], 'compensator');
      for (let i = 0; i < 3; i++) {
        addMesh(body, new THREE.BoxGeometry(0.036, 0.07, 0.16), m.rubber, [1.18 + i * 0.065, 0.19, 0]);
      }

      // Full-length tactical Picatinny rail + machined lug teeth
      addMesh(body, createChamferedBoxGeometry(1.26, 0.056, 0.11, 0.008), m.polymer, [0.26, 0.27, 0], [0, 0, 0], 'top_rail');
      for (let i = 0; i < 9; i++) {
        addMesh(body, createChamferedBoxGeometry(0.052, 0.024, 0.12, 0.004), m.steelMid, [-0.28 + i * 0.13, 0.305, 0]);
      }

      // Contoured tactical knurled pump forend with brass grip ribs
      addMesh(body, createChamferedBoxGeometry(0.52, 0.165, 0.185, 0.026), m.polymer, [0.52, 0.06, 0], [0, 0, 0], 'tactical_pump');
      for (let i = 0; i < 4; i++) {
        addMesh(body, createChamferedBoxGeometry(0.038, 0.174, 0.198, 0.008), trimMat, [0.34 + i * 0.11, 0.06, 0]);
      }

      // Heavy armored chamfered receiver + realistic 12-gauge red hulls with brass heads on side saddle!
      addMesh(body, createChamferedBoxGeometry(0.74, 0.28, 0.2, 0.022), m.steelDark, [-0.24, 0.13, 0], [0, 0, 0], 'receiver');
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: '#b83227',
        roughness: 0.38,
        metalness: 0.12,
        clearcoat: 0.35,
      });
      for (let i = 0; i < 4; i++) {
        const sx = -0.36 + i * 0.075;
        addMesh(body, new THREE.CylinderGeometry(0.024, 0.024, 0.12, 12), shellMat, [sx, 0.14, 0.115]);
        addMesh(body, new THREE.CylinderGeometry(0.0255, 0.0255, 0.036, 12), trimMat, [sx, 0.072, 0.115]);
      }

      // Ergonomic pistol grip + sculpted heavy tactical stock + trigger guard
      addMesh(body, createErgonomicGripGeometry(0.135, 0.96), m.polymer, [-0.44, 0.01, 0], [0, 0, 0], 'pistol_grip');
      addTriggerAssembly(body, -0.24, -0.02, m.steelDark, trimMat, 1.0);
      const tacStock = createBeveledProfileGeometry(
        [
          [0.06, 0.13],
          [-0.78, 0.14],
          [-0.84, 0.1],
          [-0.84, -0.18],
          [-0.72, -0.18],
          [-0.4, -0.06],
          [0.06, -0.05],
        ],
        0.155,
        0.02,
        0.02,
        3
      );
      addMesh(body, tacStock, m.polymer, [-0.58, 0.1, 0], [0, 0, 0], 'stock');
      addMesh(body, createChamferedBoxGeometry(0.075, 0.33, 0.162, 0.016), m.rubber, [-1.42, 0.06, 0], [0, 0, 0], 'recoil_pad');
      anchors = { muzzleX: 1.38, barrelY: 0.19, barrelRadius: 0.062, magX: 0.02, magY: -0.04, railX: 0.12, railY: 0.32, receiverX: -0.24, receiverY: 0.13, receiverZ: 0.11 };
      break;
    }

    case 'scope_sniper': {
      // Extra-long precision tapered barrel via LatheGeometry + dual-baffle sniper brake
      const sniperBarrel = createMachinedAxisLathe(
        [
          [-0.08, 0.062],
          [0.24, 0.056],
          [1.56, 0.043],
          [1.62, 0.048],
          [1.62, 0.032],
          [1.56, 0.032],
        ],
        20
      );
      addMesh(body, sniperBarrel, m.steelDark, [0, 0.16, 0], [0, 0, 0], 'sniper_barrel');
      // Dual-baffle machined muzzle brake
      addMesh(body, createChamferedBoxGeometry(0.25, 0.13, 0.145, 0.014), m.steelMid, [1.69, 0.16, 0], [0, 0, 0], 'muzzle_brake');
      addMesh(body, new THREE.BoxGeometry(0.042, 0.085, 0.155), m.rubber, [1.64, 0.16, 0]);
      addMesh(body, new THREE.BoxGeometry(0.042, 0.085, 0.155), m.rubber, [1.73, 0.16, 0]);

      // Free-float vented M-LOK handguard
      addMesh(body, createChamferedBoxGeometry(0.7, 0.165, 0.155, 0.022), m.polymer, [0.32, 0.14, 0], [0, 0, 0], 'handguard');
      for (let i = 0; i < 4; i++) {
        addMesh(body, new THREE.BoxGeometry(0.1, 0.035, 0.164), m.steelDark, [0.06 + i * 0.16, 0.14, 0]);
      }

      // Folding steel bipod legs with rubber feet
      for (const side of [-1, 1]) {
        addMesh(
          body,
          new THREE.CylinderGeometry(0.018, 0.015, 0.44, 10),
          m.steelBright,
          [0.76, -0.11, side * 0.14],
          [side * 0.34, 0, -0.25],
          side > 0 ? 'bipod_l' : 'bipod_r'
        );
        addMesh(body, new THREE.SphereGeometry(0.028, 10, 10), m.rubber, [0.81, -0.3, side * 0.21]);
      }

      // Precision chamfered receiver + fluted bolt + curved bolt handle with oversized knurled brass knob
      addMesh(body, createChamferedBoxGeometry(0.76, 0.22, 0.17, 0.02), m.steelDark, [-0.28, 0.12, 0], [0, 0, 0], 'receiver');
      addBarrelCyl(body, 0.042, 0.042, 0.28, 16, m.steelBright, [-0.26, 0.16, 0], 'bolt_body');
      addMesh(body, new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10), m.steelBright, [-0.42, 0.14, 0.13], [Math.PI / 2, 0, -0.35]);
      addMesh(body, new THREE.SphereGeometry(0.042, 14, 14), trimMat, [-0.44, 0.1, 0.2], [0, 0, 0], 'bolt_knob');

      // Detachable precision box magazine
      addMesh(body, createChamferedBoxGeometry(0.22, 0.24, 0.115, 0.012), m.steelMid, [-0.14, -0.1, 0], [0, 0, 0.06], 'sniper_mag');

      // Realistic single-piece LatheGeometry high-magnification telescopic scope + optical coated glass lenses!
      addMesh(body, createChamferedBoxGeometry(0.065, 0.15, 0.105, 0.01), m.steelBright, [-0.42, 0.28, 0]);
      addMesh(body, createChamferedBoxGeometry(0.065, 0.15, 0.105, 0.01), m.steelBright, [-0.04, 0.28, 0]);
      const scopeLathe = createMachinedAxisLathe(
        [
          [-0.72, 0.068],
          [-0.64, 0.076],
          [-0.56, 0.076],
          [-0.5, 0.052],
          [0.06, 0.052],
          [0.16, 0.088],
          [0.35, 0.092],
          [0.35, 0.08],
          [0.29, 0.08],
        ],
        24
      );
      addMesh(body, scopeLathe, m.steelDark, [0, 0.375, 0], [0, 0, 0], 'scope_tube');
      // Coated reflective objective & ocular glass lenses
      addBarrelCyl(body, 0.079, 0.079, 0.022, 20, m.lensGlass, [0.33, 0.375, 0], 'scope_lens');
      addBarrelCyl(body, 0.062, 0.062, 0.02, 18, m.lensGlass, [-0.71, 0.375, 0], 'scope_eyepiece');
      // Knurled elevation & windage turrets
      addMesh(body, new THREE.CylinderGeometry(0.036, 0.038, 0.068, 16), trimMat, [-0.22, 0.445, 0]);
      addMesh(body, new THREE.CylinderGeometry(0.032, 0.034, 0.06, 16), trimMat, [-0.22, 0.375, 0.072], [Math.PI / 2, 0, 0]);

      // Precision thumbhole/chassis sniper stock + adjustable cheek riser + grip + trigger guard
      addMesh(body, createErgonomicGripGeometry(0.125, 0.94), m.polymer, [-0.52, 0.01, 0], [0, 0, 0], 'grip');
      addTriggerAssembly(body, -0.34, -0.01, m.steelDark, m.steelBright, 0.95);
      const sniperStock = createBeveledProfileGeometry(
        [
          [0.08, 0.1],
          [-0.86, 0.11],
          [-0.92, 0.07],
          [-0.92, -0.2],
          [-0.78, -0.2],
          [-0.7, -0.05],
          [-0.14, -0.06],
          [0.08, -0.04],
        ],
        0.145,
        0.018,
        0.018,
        3
      );
      addMesh(body, sniperStock, m.polymer, [-0.6, 0.08, 0], [0, 0, 0], 'stock');
      addMesh(body, createChamferedBoxGeometry(0.38, 0.085, 0.135, 0.02), m.rubber, [-1.06, 0.21, 0], [0, 0, 0], 'cheek_riser');
      addMesh(body, createChamferedBoxGeometry(0.072, 0.31, 0.155, 0.014), m.rubber, [-1.52, 0.03, 0], [0, 0, 0], 'buttpad');
      anchors = { muzzleX: 1.8, barrelY: 0.16, barrelRadius: 0.048, magX: -0.14, magY: -0.18, railX: 0.46, railY: 0.24, receiverX: -0.28, receiverY: 0.12, receiverZ: 0.095 };
      break;
    }

    case 'wasteland_ak': {
      // Authentic AK barrel + upper gas tube + slanted gas block + hooded front sight + slant muzzle brake
      addBarrelCyl(body, 0.04, 0.046, 1.24, 18, m.steelDark, [0.64, 0.14, 0], 'barrel');
      addBarrelCyl(body, 0.032, 0.032, 0.72, 14, m.steelMid, [0.46, 0.23, 0], 'gas_tube');
      addMesh(body, createChamferedBoxGeometry(0.095, 0.145, 0.072, 0.01), m.steelDark, [0.8, 0.19, 0], [0, 0, -0.26]);
      // Hooded AK front sight tower
      addMesh(
        body,
        createBeveledProfileGeometry(
          [
            [-0.04, -0.06],
            [0.04, -0.06],
            [0.025, 0.1],
            [-0.025, 0.1],
          ],
          0.062,
          0.008,
          0.008,
          2
        ),
        m.steelDark,
        [1.14, 0.21, 0],
        [0, 0, 0],
        'front_sight_post'
      );
      addBarrelCyl(body, 0.05, 0.044, 0.12, 14, trimMat, [1.29, 0.14, 0], 'slant_brake');

      // Sculpted laminated walnut upper & lower handguards with venting seam
      addMesh(body, createChamferedBoxGeometry(0.52, 0.09, 0.145, 0.022), m.wood, [0.4, 0.135, 0], [0, 0, 0], 'handguard');
      addMesh(body, createChamferedBoxGeometry(0.46, 0.068, 0.125, 0.018), m.wood, [0.4, 0.225, 0]);

      // Stamped AK receiver + rounded ribbed dust cover + side selector lever
      addMesh(body, createChamferedBoxGeometry(0.76, 0.22, 0.16, 0.018), m.steelDark, [-0.22, 0.12, 0], [0, 0, 0], 'receiver');
      addMesh(body, createChamferedBoxGeometry(0.68, 0.075, 0.145, 0.024), m.steelMid, [-0.24, 0.24, 0], [0, 0, 0], 'dust_cover');
      addMesh(body, createChamferedBoxGeometry(0.32, 0.036, 0.022, 0.005), m.steelBright, [-0.14, 0.14, 0.088], [0, 0, -0.14]);

      // True single-piece curved banana magazine via smooth Beveled Extrusion!
      const bananaMag = createBeveledProfileGeometry(
        [
          [-0.08, 0.04],
          [0.1, 0.04],
          [0.13, -0.16],
          [0.2, -0.36],
          [0.32, -0.54],
          [0.16, -0.62],
          [0.04, -0.4],
          [-0.04, -0.18],
        ],
        0.105,
        0.014,
        0.014,
        3
      );
      addMesh(body, bananaMag, m.rustIron, [0.05, 0.0, 0], [0, 0, 0], 'mag_top');
      addMesh(body, createChamferedBoxGeometry(0.19, 0.048, 0.116, 0.008), trimMat, [0.29, -0.58, 0], [0, 0, 0.5], 'mag_bot');

      // Contoured Bakelite pistol grip + trigger guard + classic angled AK walnut stock
      addMesh(body, createErgonomicGripGeometry(0.125, 0.94), m.wood, [-0.43, 0.01, 0], [0, 0, 0], 'grip');
      addTriggerAssembly(body, -0.24, -0.01, m.steelDark, m.steelBright, 0.95);
      addMesh(body, createClassicRifleStockGeometry(0.95, 0.135), m.wood, [-0.56, 0.11, 0], [0, 0, 0], 'wood_stock');
      addMesh(body, createChamferedBoxGeometry(0.055, 0.3, 0.142, 0.01), m.steelDark, [-1.47, -0.01, 0], [0, 0, 0.04], 'steel_butt');
      anchors = { muzzleX: 1.35, barrelY: 0.14, barrelRadius: 0.045, magX: 0.08, magY: -0.28, railX: -0.18, railY: 0.29, receiverX: -0.22, receiverY: 0.12, receiverZ: 0.09 };
      break;
    }

    case 'rotary_launcher': {
      // Heavy machined 40mm launcher barrel with cooling collar + muzzle crown ring
      const launcherBarrel = createMachinedAxisLathe(
        [
          [0.28, 0.104],
          [0.36, 0.098],
          [1.16, 0.092],
          [1.19, 0.116],
          [1.27, 0.116],
          [1.27, 0.074],
          [1.18, 0.074],
        ],
        24
      );
      addMesh(body, launcherBarrel, m.steelDark, [0, 0.17, 0], [0, 0, 0], 'launcher_barrel');
      addBarrelCyl(body, 0.118, 0.118, 0.09, 22, trimMat, [1.22, 0.17, 0], 'muzzle_ring');
      addBarrelCyl(body, 0.072, 0.072, 0.04, 18, m.rubber, [1.27, 0.17, 0], 'bore');

      // Sculpted upper carry bridge rail + twin struts + ghost-ring reflex optic with coated glass!
      addMesh(body, createChamferedBoxGeometry(1.16, 0.075, 0.135, 0.014), m.steelMid, [0.18, 0.37, 0], [0, 0, 0], 'bridge_rail');
      addMesh(body, createChamferedBoxGeometry(0.085, 0.19, 0.125, 0.012), m.steelDark, [0.68, 0.28, 0]);
      addMesh(body, createChamferedBoxGeometry(0.085, 0.22, 0.125, 0.012), m.steelDark, [-0.36, 0.28, 0]);
      addMesh(body, new THREE.TorusGeometry(0.052, 0.012, 10, 18), m.steelDark, [0.18, 0.46, 0], [0, Math.PI / 2, 0]);
      addBarrelCyl(body, 0.044, 0.044, 0.014, 16, m.lensGlass, [0.18, 0.46, 0]);

      // Massive 6-chamber revolving grenade cylinder + sculpted brass end rings
      addBarrelCyl(body, 0.28, 0.28, 0.56, 24, m.steelDark, [0.02, 0.04, 0], 'rotary_drum');
      addBarrelCyl(body, 0.296, 0.296, 0.055, 24, trimMat, [0.28, 0.04, 0]);
      addBarrelCyl(body, 0.296, 0.296, 0.055, 24, trimMat, [-0.24, 0.04, 0]);

      // 6 realistic 40mm grenades with brass rim + olive body + crimson LatheGeometry ogive warheads!
      const hullMat = new THREE.MeshStandardMaterial({ color: '#4c5e42', roughness: 0.46, metalness: 0.42 });
      const tipMat = new THREE.MeshPhysicalMaterial({
        color: '#e84c3d',
        roughness: 0.28,
        metalness: 0.22,
        clearcoat: 0.45,
        emissive: '#59110a',
        emissiveIntensity: 0.35,
      });
      const ogiveGeom = createMachinedAxisLathe(
        [
          [0, 0.058],
          [0.035, 0.055],
          [0.072, 0.038],
          [0.095, 0.014],
          [0.102, 0.002],
        ],
        14
      );
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const gy = 0.04 + Math.cos(ang) * 0.165;
        const gz = Math.sin(ang) * 0.165;
        addBarrelCyl(body, 0.064, 0.064, 0.56, 14, hullMat, [0.01, gy, gz]);
        addMesh(body, ogiveGeom, tipMat, [0.29, gy, gz]);
      }

      // Forward knurled angled foregrip + ergonomic rear pistol grip + heavy buffer-tube stock
      addMesh(body, createChamferedBoxGeometry(0.135, 0.36, 0.115, 0.024), m.polymer, [0.74, -0.08, 0], [0, 0, 0.16], 'foregrip');
      addMesh(body, createErgonomicGripGeometry(0.135, 0.96), m.polymer, [-0.44, 0.0, 0], [0, 0, 0], 'rear_grip');
      addTriggerAssembly(body, -0.28, -0.02, m.steelDark, trimMat, 0.95);
      addMesh(body, createChamferedBoxGeometry(0.32, 0.24, 0.185, 0.02), m.steelMid, [-0.44, 0.12, 0], [0, 0, 0], 'rear_housing');
      addBarrelCyl(body, 0.038, 0.038, 0.64, 14, m.steelBright, [-0.88, 0.16, 0], 'stock_tube');
      addMesh(body, createChamferedBoxGeometry(0.29, 0.38, 0.165, 0.024), m.polymer, [-1.18, 0.08, 0], [0, 0, 0], 'stock_body');
      addMesh(body, createChamferedBoxGeometry(0.08, 0.41, 0.175, 0.016), m.rubber, [-1.34, 0.08, 0], [0, 0, 0], 'shoulder_pad');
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
    addMesh(laserGroup, createChamferedBoxGeometry(0.24, 0.082, 0.092, 0.012), m.polymer, [laserX, laserY, 0.05]);
    addMesh(laserGroup, new THREE.CylinderGeometry(0.026, 0.026, 0.05, 14), m.steelBright, [laserX + 0.13, laserY, 0.05], [0, 0, -Math.PI / 2]);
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
    // Twin side-by-side Beta C-Mag drum with sculpted feed tower & brass ammo strip
    addMesh(magGroup, new THREE.CylinderGeometry(0.145, 0.145, 0.15, 22), m.steelDark, [anchors.magX, anchors.magY - 0.1, 0.115], [0, 0, Math.PI / 2]);
    addMesh(magGroup, new THREE.CylinderGeometry(0.145, 0.145, 0.15, 22), m.steelDark, [anchors.magX, anchors.magY - 0.1, -0.115], [0, 0, Math.PI / 2]);
    addMesh(magGroup, createChamferedBoxGeometry(0.14, 0.18, 0.12, 0.014), m.steelMid, [anchors.magX, anchors.magY + 0.02, 0]);
    addMesh(magGroup, createChamferedBoxGeometry(0.032, 0.12, 0.25, 0.006), trimMat, [anchors.magX + 0.09, anchors.magY - 0.1, 0]);
    body.add(magGroup);
  } else if (attachment === 'heavy_barrel') {
    const heavyGroup = new THREE.Group();
    heavyGroup.name = 'mod_heavy_barrel';
    const extR = Math.max(0.068, anchors.barrelRadius + 0.02);
    addBarrelCyl(heavyGroup, extR, extR, 0.42, 20, m.steelBright, [anchors.muzzleX + 0.18, anchors.barrelY, 0]);
    addMesh(heavyGroup, createChamferedBoxGeometry(0.18, extR * 2.5, extR * 2.4, 0.016), m.steelDark, [anchors.muzzleX + 0.42, anchors.barrelY, 0]);
    addBarrelCyl(heavyGroup, extR + 0.014, extR + 0.014, 0.04, 20, trimMat, [anchors.muzzleX + 0.04, anchors.barrelY, 0]);
    addBarrelCyl(heavyGroup, extR + 0.014, extR + 0.014, 0.04, 20, trimMat, [anchors.muzzleX + 0.28, anchors.barrelY, 0]);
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
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(coilR, 0.014, 10, 22), m.elementGlow);
        ring.position.set(coilX + i * 0.11, anchors.barrelY, 0);
        ring.rotation.y = Math.PI / 2;
        elemGroup.add(ring);
      }
    } else if (element === 'ice') {
      addMesh(elemGroup, new THREE.CylinderGeometry(0.036, 0.036, 0.26, 12), m.elementGlow, [anchors.receiverX + 0.08, anchors.receiverY + 0.02, anchors.receiverZ + 0.045], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 4; i++) {
        addMesh(elemGroup, new THREE.OctahedronGeometry(0.032, 0), m.elementGlow, [coilX + i * 0.09, anchors.barrelY + coilR * 0.85, 0]);
      }
    } else if (element === 'electric') {
      addMesh(elemGroup, createChamferedBoxGeometry(0.46, 0.022, 0.022, 0.004), m.elementGlow, [coilX + 0.12, anchors.barrelY + 0.02, coilR + 0.02]);
      addMesh(elemGroup, createChamferedBoxGeometry(0.46, 0.022, 0.022, 0.004), m.elementGlow, [coilX + 0.12, anchors.barrelY + 0.02, -(coilR + 0.02)]);
      const arcRing = new THREE.Mesh(new THREE.TorusGeometry(coilR + 0.015, 0.012, 10, 20), m.elementGlow);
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
      createChamferedBoxGeometry(0.036, 0.02, 0.016, 0.003),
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

  // Sleek machined gunmetal museum exhibition stand underneath
  const cradleY = body.position.y + box.min.y;
  const pinHeight = Math.max(0.18, cradleY - 0.02);
  addMesh(root, new THREE.CylinderGeometry(0.022, 0.032, pinHeight, 14), m.steelDark, [-0.46, pinHeight * 0.5 + 0.01, 0], [0, 0, 0], 'cradle_pin_l');
  addMesh(root, new THREE.CylinderGeometry(0.022, 0.032, pinHeight, 14), m.steelDark, [0.42, pinHeight * 0.5 + 0.01, 0], [0, 0, 0], 'cradle_pin_r');
  addMesh(root, createChamferedBoxGeometry(0.12, 0.03, 0.18, 0.008), trimMat, [-0.46, pinHeight + 0.02, 0], [0, 0, 0], 'cradle_fork_l');
  addMesh(root, createChamferedBoxGeometry(0.12, 0.03, 0.18, 0.008), trimMat, [0.42, pinHeight + 0.02, 0], [0, 0, 0], 'cradle_fork_r');

  return root;
}

// ============================================================================
// 2. PROCEDURAL 3D OUTFIT / ARMOR BUILDER (ALL 10 OUTFITS ON REALISTIC MANNEQUIN)
// ============================================================================

export function buildOutfit3DModel(options: Outfit3DBuildOptions): THREE.Group {
  const root = new THREE.Group();
  root.name = `outfit_root_${options.outfitId}`;

  const spec = OUTFIT_MAP[options.outfitId] ?? OUTFIT_MAP.street_leather;
  const textures = createRealisticTextures(Boolean(options.isSoftwareGl));
  const lvFrac = Math.min(1, Math.max(0, (options.level - 1) / 11));
  const lockedFade = options.locked ? 0.8 : 1.0;

  const primaryColor = new THREE.Color(spec.accentHex).multiplyScalar(lockedFade);
  const trimColor = new THREE.Color(spec.trimHex).multiplyScalar(lockedFade);

  const isHeavyMetalOutfit =
    spec.id === 'iron_apron' ||
    spec.id === 'pauldron_vest' ||
    spec.id === 'chain_warlord' ||
    spec.id === 'juggernaut_steel';

  const isLeatherPrimary = spec.id === 'street_leather' || spec.id === 'raider_spikes';

  // Physical ballistic Cordura cloth or full-grain pebbled leather with realistic micro-sheen
  const clothMat = new THREE.MeshPhysicalMaterial({
    color: primaryColor,
    bumpMap: isLeatherPrimary ? textures.leatherBumpMap : textures.fabricWeaveBumpMap,
    bumpScale: isLeatherPrimary ? 0.024 : 0.02,
    metalness: isHeavyMetalOutfit ? 0.34 : 0.06,
    roughness: isHeavyMetalOutfit ? 0.5 : isLeatherPrimary ? 0.54 : 0.78,
    clearcoat: isLeatherPrimary ? 0.22 : 0.0,
    clearcoatRoughness: 0.42,
    sheen: isHeavyMetalOutfit ? 0.0 : 0.42,
    sheenRoughness: 0.74,
    sheenColor: primaryColor.clone().lerp(new THREE.Color('#ffffff'), 0.35),
  });

  const undersuitMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#232830').multiplyScalar(lockedFade),
    bumpMap: textures.fabricWeaveBumpMap,
    bumpScale: 0.016,
    metalness: 0.06,
    roughness: 0.84,
    sheen: 0.28,
    sheenRoughness: 0.8,
  });

  const armorPlateMat = new THREE.MeshPhysicalMaterial({
    color: isHeavyMetalOutfit
      ? primaryColor.clone().offsetHSL(0, -0.05, 0.08)
      : new THREE.Color('#47525e').multiplyScalar(lockedFade),
    map: textures.brushedMetalMap,
    roughnessMap: textures.brushedMetalRoughMap,
    bumpMap: textures.brushedMetalBumpMap,
    bumpScale: 0.014,
    metalness: Math.min(0.92, 0.8 + lvFrac * 0.1),
    roughness: Math.max(0.22, 0.38 - lvFrac * 0.1),
    clearcoat: 0.22,
    clearcoatRoughness: 0.32,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    map: textures.brushedMetalMap,
    metalness: 0.88,
    roughness: Math.max(0.2, 0.32 - lvFrac * 0.08),
    emissive: options.level >= 8 ? trimColor : new THREE.Color('#000000'),
    emissiveIntensity: options.level >= 8 ? 0.18 : 0,
  });

  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3a271c').multiplyScalar(lockedFade),
    bumpMap: textures.leatherBumpMap,
    bumpScale: 0.022,
    metalness: 0.06,
    roughness: 0.62,
    clearcoat: 0.18,
    clearcoatRoughness: 0.45,
  });

  const mannequinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2c323b'),
    metalness: 0.22,
    roughness: 0.56,
  });

  // Reflective clearcoat tactical visor glass with subtle inner luminescence
  const visorGlowMat = new THREE.MeshPhysicalMaterial({
    color: trimColor,
    emissive: trimColor,
    emissiveIntensity: spec.id === 'juggernaut_steel' || spec.id === 'chain_warlord' ? 1.45 : 0.68,
    roughness: 0.08,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const figure = new THREE.Group();
  figure.name = `outfit_figure_${spec.id}`;
  root.add(figure);

  // Realistic anatomical mannequin body (tapered calves/thighs, laced boots, contoured chest/waist, articulated arms, sculpted head)
  buildRealisticHumanBody(figure, {
    isFemale: false,
    isHeavy: isHeavyMetalOutfit,
    isMannequin: true,
    pose: 'heroic_idle',
    skinMat: mannequinMat,
    pantsMat: undersuitMat,
    torsoMat: clothMat,
    leatherMat,
    armorMat: armorPlateMat,
    accentMat: trimMat,
  });

  // --- Signature Contoured & Beveled 3D Armor Silhouette Per Outfit ---
  switch (spec.id) {
    case 'street_leather': {
      // Sculpted folded leather biker lapels + asymmetric chrome zipper + shoulder epaulettes + tinted shades
      addMesh(figure, createChamferedBoxGeometry(0.15, 0.17, 0.052, 0.012), clothMat, [-0.135, 1.6, 0.145], [0.16, 0.24, -0.34]);
      addMesh(figure, createChamferedBoxGeometry(0.15, 0.17, 0.052, 0.012), clothMat, [0.135, 1.6, 0.145], [0.16, -0.24, 0.34]);
      addMesh(figure, createChamferedBoxGeometry(0.028, 0.44, 0.024, 0.005), trimMat, [0.055, 1.34, 0.152], [0, 0, -0.14], 'zipper');
      for (const side of [-1, 1]) {
        addMesh(figure, createChamferedBoxGeometry(0.17, 0.05, 0.2, 0.012), trimMat, [side * 0.29, 1.63, 0], [0, 0, -side * 0.18]);
      }
      addMesh(figure, createChamferedBoxGeometry(0.22, 0.056, 0.09, 0.014), visorGlowMat, [0, 1.89, 0.105], [0, 0, 0], 'shades');
      break;
    }

    case 'plate_hoodie': {
      // Sculpted raised hood cowl + beveled bolted chest plate + leather X-straps
      addMesh(figure, new THREE.SphereGeometry(0.182, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.72), clothMat, [0, 1.89, -0.025], [-0.24, 0, 0], 'hood_cowl');
      addMesh(figure, createChamferedBoxGeometry(0.4, 0.36, 0.075, 0.018), armorPlateMat, [0, 1.4, 0.162], [0, 0, 0], 'chest_plate');
      for (const sx of [-0.15, 0.15]) {
        for (const sy of [1.27, 1.53]) {
          addMesh(figure, new THREE.CylinderGeometry(0.02, 0.02, 0.036, 8), trimMat, [sx, sy, 0.198], [Math.PI / 2, 0, 0]);
        }
      }
      addMesh(figure, createChamferedBoxGeometry(0.055, 0.52, 0.036, 0.008), leatherMat, [0, 1.4, 0.172], [0, 0, 0.58]);
      addMesh(figure, createChamferedBoxGeometry(0.055, 0.52, 0.036, 0.008), leatherMat, [0, 1.4, 0.172], [0, 0, -0.58]);
      break;
    }

    case 'camo_bandolier': {
      // Draped tactical shemagh scarf + cross-chest leather bandolier loaded with brass cartridges + scout cap
      addMesh(figure, new THREE.TorusGeometry(0.138, 0.052, 12, 22), trimMat, [0, 1.67, 0.01], [Math.PI / 2, 0, 0], 'shemagh');
      addMesh(figure, createChamferedBoxGeometry(0.105, 0.66, 0.34, 0.014), leatherMat, [0, 1.38, 0], [0, 0, -0.64], 'bandolier_strap');
      for (let i = -2; i <= 2; i++) {
        addMesh(figure, new THREE.CylinderGeometry(0.019, 0.019, 0.082, 10), trimMat, [i * 0.068, 1.38 + i * 0.054, 0.185], [0, 0, -0.64]);
      }
      addMesh(figure, new THREE.CylinderGeometry(0.145, 0.15, 0.095, 18), clothMat, [0, 1.98, 0.005], [0, 0, 0], 'cap');
      addMesh(figure, createChamferedBoxGeometry(0.21, 0.022, 0.135, 0.008), clothMat, [0, 1.94, 0.14], [0.12, 0, 0]);
      addMesh(figure, createChamferedBoxGeometry(0.105, 0.135, 0.095, 0.014), armorPlateMat, [-0.24, 1.04, 0.14]);
      addMesh(figure, createChamferedBoxGeometry(0.105, 0.135, 0.095, 0.014), armorPlateMat, [0.24, 1.04, 0.14]);
      break;
    }

    case 'iron_apron': {
      // Heavy chamfered blacksmith iron apron + riveted chest bib + curved welded shoulder shield + welding mask
      addMesh(figure, createChamferedBoxGeometry(0.45, 0.94, 0.065, 0.016), armorPlateMat, [0, 1.08, 0.178], [0.05, 0, 0], 'iron_apron_front');
      addMesh(figure, createChamferedBoxGeometry(0.38, 0.24, 0.075, 0.016), trimMat, [0, 1.46, 0.205], [0, 0, 0], 'chest_bib');
      for (let i = 0; i < 4; i++) {
        addMesh(figure, new THREE.SphereGeometry(0.022, 10, 10), trimMat, [-0.175, 0.78 + i * 0.22, 0.216]);
        addMesh(figure, new THREE.SphereGeometry(0.022, 10, 10), trimMat, [0.175, 0.78 + i * 0.22, 0.216]);
      }
      addMesh(figure, new THREE.SphereGeometry(0.185, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), armorPlateMat, [-0.36, 1.61, 0], [0, 0, 0.44], 'shoulder_shield');
      addMesh(figure, createChamferedBoxGeometry(0.27, 0.24, 0.115, 0.022), armorPlateMat, [0, 1.88, 0.12], [0, 0, 0], 'welder_mask');
      addMesh(figure, createChamferedBoxGeometry(0.18, 0.045, 0.036, 0.006), visorGlowMat, [0, 1.89, 0.182]);
      break;
    }

    case 'merc_coat': {
      // Sweeping beveled mercenary duster coat tails + popped collar + asymmetric pauldron + optical brow goggles
      addMesh(figure, createChamferedBoxGeometry(0.52, 0.56, 0.068, 0.016), clothMat, [0, 0.72, -0.155], [-0.11, 0, 0], 'coat_tail_back');
      addMesh(figure, createChamferedBoxGeometry(0.21, 0.54, 0.25, 0.016), clothMat, [-0.23, 0.73, 0.0], [0, 0, 0.09], 'coat_tail_l');
      addMesh(figure, createChamferedBoxGeometry(0.21, 0.54, 0.25, 0.016), clothMat, [0.23, 0.73, 0.0], [0, 0, -0.09], 'coat_tail_r');
      addMesh(figure, new THREE.CylinderGeometry(0.185, 0.205, 0.155, 18, 1, true, Math.PI * 0.2, Math.PI * 1.6), clothMat, [0, 1.71, -0.01]);
      addMesh(figure, createChamferedBoxGeometry(0.22, 0.155, 0.25, 0.024), armorPlateMat, [-0.35, 1.61, 0], [0, 0, 0.24], 'merc_pauldron');
      addMesh(figure, createChamferedBoxGeometry(0.1, 0.2, 0.12, 0.016), leatherMat, [0.26, 0.84, 0.04]);
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.TorusGeometry(0.044, 0.01, 10, 18), trimMat, [side * 0.056, 1.94, 0.132]);
        addMesh(figure, new THREE.CylinderGeometry(0.038, 0.038, 0.03, 14), visorGlowMat, [side * 0.056, 1.94, 0.13], [Math.PI / 2, 0, 0]);
      }
      break;
    }

    case 'raider_spikes': {
      // Domed steel pauldrons studded with machined spikes + spiked knee guards + respirator mask
      for (const side of [-1, 1]) {
        addMesh(figure, new THREE.SphereGeometry(0.172, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), armorPlateMat, [side * 0.35, 1.61, 0], [0, 0, -side * 0.4], `pauldron_${side}`);
        for (let s = 0; s < 3; s++) {
          const ang = -0.45 + s * 0.45;
          addMesh(
            figure,
            new THREE.ConeGeometry(0.032, 0.175, 10),
            trimMat,
            [side * (0.42 + Math.cos(ang) * 0.04), 1.71 + Math.sin(ang) * 0.02, (s - 1) * 0.08],
            [(s - 1) * 0.35, 0, -side * 0.55]
          );
        }
        addMesh(figure, new THREE.ConeGeometry(0.034, 0.135, 10), trimMat, [side * 0.145, 0.58, 0.145], [Math.PI / 2, 0, 0]);
      }
      addMesh(figure, createChamferedBoxGeometry(0.46, 0.115, 0.33, 0.016), leatherMat, [0, 1.44, 0], [0, 0, 0.22]);
      addMesh(figure, createChamferedBoxGeometry(0.22, 0.135, 0.13, 0.022), armorPlateMat, [0, 1.82, 0.105], [0, 0, 0], 'raider_mask');
      addMesh(figure, createChamferedBoxGeometry(0.21, 0.052, 0.055, 0.012), visorGlowMat, [0, 1.91, 0.132]);
      break;
    }

    case 'pauldron_vest': {
      // Sculpted armored flak vest + gorget + twin-tiered beveled pauldrons + thigh cuisses + steel helmet
      addMesh(figure, createChamferedBoxGeometry(0.55, 0.48, 0.35, 0.03), armorPlateMat, [0, 1.4, 0], [0, 0, 0], 'flak_vest');
      addMesh(figure, new THREE.CylinderGeometry(0.18, 0.22, 0.12, 18), trimMat, [0, 1.67, 0], [0, 0, 0], 'gorget');
      for (const side of [-1, 1]) {
        addMesh(figure, createChamferedBoxGeometry(0.26, 0.175, 0.29, 0.028), armorPlateMat, [side * 0.38, 1.62, 0], [0, 0, -side * 0.28], `pauldron_top_${side}`);
        addMesh(figure, createChamferedBoxGeometry(0.24, 0.145, 0.27, 0.022), trimMat, [side * 0.42, 1.48, 0], [0, 0, -side * 0.18], `pauldron_low_${side}`);
        addMesh(figure, createChamferedBoxGeometry(0.135, 0.29, 0.21, 0.02), armorPlateMat, [side * 0.215, 0.8, 0], [0, 0, -side * 0.08]);
      }
      addMesh(figure, new THREE.SphereGeometry(0.178, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), armorPlateMat, [0, 1.91, 0.005], [0, 0, 0], 'helmet');
      addMesh(figure, createChamferedBoxGeometry(0.19, 0.048, 0.048, 0.01), visorGlowMat, [0, 1.89, 0.148]);
      break;
    }

    case 'commando_rig': {
      // Contoured tactical plate carrier + 3 mag pouches + dorsal radio pack + ballistic FAST helmet + NVG visor
      addMesh(figure, createChamferedBoxGeometry(0.52, 0.47, 0.34, 0.028), armorPlateMat, [0, 1.4, 0], [0, 0, 0], 'plate_carrier');
      for (let i = -1; i <= 1; i++) {
        addMesh(figure, createChamferedBoxGeometry(0.118, 0.175, 0.088, 0.014), clothMat, [i * 0.145, 1.28, 0.205]);
        addMesh(figure, createChamferedBoxGeometry(0.11, 0.04, 0.094, 0.008), trimMat, [i * 0.145, 1.36, 0.208]);
      }
      addMesh(figure, createChamferedBoxGeometry(0.39, 0.43, 0.195, 0.024), clothMat, [0, 1.4, -0.235], [0, 0, 0], 'tactical_pack');
      addMesh(figure, new THREE.CylinderGeometry(0.011, 0.014, 0.42, 10), trimMat, [-0.15, 1.79, -0.235]);
      addMesh(figure, new THREE.SphereGeometry(0.18, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), clothMat, [0, 1.91, 0.005], [0, 0, 0], 'ballistic_helm');
      addMesh(figure, createChamferedBoxGeometry(0.21, 0.072, 0.075, 0.014), visorGlowMat, [0, 1.89, 0.14], [0, 0, 0], 'tactical_visor');
      for (const side of [-1, 1]) {
        addMesh(figure, createChamferedBoxGeometry(0.175, 0.175, 0.235, 0.024), armorPlateMat, [side * 0.35, 1.56, 0], [0, 0, -side * 0.2]);
      }
      break;
    }

    case 'chain_warlord': {
      // Sculpted blackened warlord cuirass + glowing forge vent + draped forged iron chains + crested battle helm
      addMesh(figure, createChamferedBoxGeometry(0.57, 0.51, 0.37, 0.032), armorPlateMat, [0, 1.4, 0], [0, 0, 0], 'warlord_cuirass');
      addMesh(figure, createChamferedBoxGeometry(0.23, 0.076, 0.04, 0.008), visorGlowMat, [0, 1.48, 0.192]);
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const x = -0.26 + t * 0.52;
        const y = 1.56 - Math.sin(t * Math.PI) * 0.22;
        addMesh(figure, new THREE.TorusGeometry(0.042, 0.014, 10, 16), trimMat, [x, y, 0.208], [0, i % 2 === 0 ? 0.35 : -0.35, 0.2]);
      }
      for (const side of [-1, 1]) {
        addMesh(figure, createChamferedBoxGeometry(0.29, 0.235, 0.33, 0.03), armorPlateMat, [side * 0.4, 1.62, 0], [0, 0, -side * 0.32], `warlord_pauldron_${side}`);
        addMesh(figure, new THREE.ConeGeometry(0.052, 0.23, 10), trimMat, [side * 0.48, 1.78, 0], [0, 0, -side * 0.45]);
      }
      addMesh(figure, new THREE.CylinderGeometry(0.158, 0.172, 0.29, 18), armorPlateMat, [0, 1.9, 0.005], [0, 0, 0], 'warlord_helm');
      addMesh(figure, createChamferedBoxGeometry(0.048, 0.18, 0.34, 0.01), trimMat, [0, 2.04, 0.005]);
      addMesh(figure, createChamferedBoxGeometry(0.21, 0.044, 0.048, 0.008), visorGlowMat, [0, 1.9, 0.165]);
      break;
    }

    case 'juggernaut_steel': {
      // Legendary full-body heavy exoskeleton juggernaut armor + reactor core + blast collar + sculpted pauldrons & greaves
      addMesh(figure, createChamferedBoxGeometry(0.66, 0.56, 0.42, 0.038), armorPlateMat, [0, 1.42, 0], [0, 0, 0], 'exo_chest');
      addMesh(figure, new THREE.CylinderGeometry(0.11, 0.11, 0.055, 20), trimMat, [0, 1.46, 0.208], [Math.PI / 2, 0, 0]);
      addMesh(figure, new THREE.CylinderGeometry(0.074, 0.074, 0.068, 20), visorGlowMat, [0, 1.46, 0.218], [Math.PI / 2, 0, 0], 'reactor_core');
      addMesh(figure, new THREE.CylinderGeometry(0.275, 0.315, 0.23, 18, 1, true, Math.PI * 0.15, Math.PI * 1.7), armorPlateMat, [0, 1.75, -0.015], [0, 0, 0], 'blast_collar');
      for (const side of [-1, 1]) {
        addMesh(figure, createChamferedBoxGeometry(0.35, 0.31, 0.38, 0.038), armorPlateMat, [side * 0.45, 1.62, 0], [0, 0, -side * 0.22], `jug_pauldron_${side}`);
        addMesh(figure, createChamferedBoxGeometry(0.046, 0.25, 0.4, 0.01), visorGlowMat, [side * 0.55, 1.62, 0], [0, 0, -side * 0.22]);
        addMesh(figure, createChamferedBoxGeometry(0.2, 0.4, 0.23, 0.026), armorPlateMat, [side * 0.155, 0.36, 0.02]);
        addMesh(figure, createChamferedBoxGeometry(0.175, 0.26, 0.195, 0.024), armorPlateMat, [side * 0.42, 1.12, 0.05], [0.2, 0, side * 0.08]);
      }
      addMesh(figure, new THREE.SphereGeometry(0.205, 22, 18), armorPlateMat, [0, 1.9, 0.005], [0, 0, 0], 'jug_helmet');
      addMesh(figure, createChamferedBoxGeometry(0.25, 0.062, 0.078, 0.012), visorGlowMat, [0, 1.9, 0.178], [0, 0, 0], 'jug_visor');
      addMesh(figure, createChamferedBoxGeometry(0.46, 0.52, 0.25, 0.032), armorPlateMat, [0, 1.46, -0.31], [0, 0, 0], 'exo_pack');
      addMesh(figure, createChamferedBoxGeometry(0.095, 0.34, 0.056, 0.01), visorGlowMat, [0, 1.46, -0.44]);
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
      const phys = mat as THREE.MeshPhysicalMaterial;
      for (const tex of [
        phys.map,
        phys.roughnessMap,
        phys.metalnessMap,
        phys.bumpMap,
        phys.normalMap,
        phys.emissiveMap,
        phys.clearcoatMap,
        phys.clearcoatRoughnessMap,
        phys.sheenColorMap,
        phys.sheenRoughnessMap,
        phys.specularColorMap,
        phys.specularIntensityMap,
      ]) {
        if (tex && !disposedTextures.has(tex)) {
          tex.dispose();
          disposedTextures.add(tex);
        }
      }
      mat.dispose();
    }
  });
}
