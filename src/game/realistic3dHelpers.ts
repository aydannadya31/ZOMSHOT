import * as THREE from 'three';

// ============================================================================
// Procedural High-Fidelity PBR Texture Generators (Browser-guarded, Node-safe)
// ============================================================================

export interface RealisticTextureBundle {
  brushedMetalMap: THREE.CanvasTexture | null;
  brushedMetalRoughMap: THREE.CanvasTexture | null;
  brushedMetalBumpMap: THREE.CanvasTexture | null;
  walnutWoodMap: THREE.CanvasTexture | null;
  walnutWoodBumpMap: THREE.CanvasTexture | null;
  knurledGripBumpMap: THREE.CanvasTexture | null;
  fabricWeaveBumpMap: THREE.CanvasTexture | null;
  leatherBumpMap: THREE.CanvasTexture | null;
  autoPaintMap: THREE.CanvasTexture | null;
  tireTreadBumpMap: THREE.CanvasTexture | null;
  skinMicroMap: THREE.CanvasTexture | null;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repX = 1,
  repY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createRealisticTextures(isSoftwareGl: boolean): RealisticTextureBundle {
  if (typeof document === 'undefined') {
    return {
      brushedMetalMap: null,
      brushedMetalRoughMap: null,
      brushedMetalBumpMap: null,
      walnutWoodMap: null,
      walnutWoodBumpMap: null,
      knurledGripBumpMap: null,
      fabricWeaveBumpMap: null,
      leatherBumpMap: null,
      autoPaintMap: null,
      tireTreadBumpMap: null,
      skinMicroMap: null,
    };
  }

  const aniso = isSoftwareGl ? 1 : 8;

  // 1. Anisotropic Brushed Gunmetal + Micro-Scratches (Albedo, Roughness, Bump)
  let brushedMetalMap: THREE.CanvasTexture | null = null;
  let brushedMetalRoughMap: THREE.CanvasTexture | null = null;
  let brushedMetalBumpMap: THREE.CanvasTexture | null = null;

  const mPair = makeCanvas(256, 256);
  const mrPair = makeCanvas(256, 256);
  const mbPair = makeCanvas(256, 256);
  if (mPair && mrPair && mbPair) {
    const [mc, mctx] = mPair;
    const [mrc, mrctx] = mrPair;
    const [mbc, mbctx] = mbPair;

    mctx.fillStyle = '#aeb6bf';
    mctx.fillRect(0, 0, 256, 256);
    mrctx.fillStyle = '#787878';
    mrctx.fillRect(0, 0, 256, 256);
    mbctx.fillStyle = '#808080';
    mbctx.fillRect(0, 0, 256, 256);

    // Fine directional machined grain lines
    for (let y = 0; y < 256; y++) {
      const n = Math.sin(y * 0.43) * 10 + ((y * 37) % 23) - 11;
      const base = Math.max(120, Math.min(210, Math.round(168 + n)));
      mctx.fillStyle = `rgb(${base},${base + 3},${base + 7})`;
      mctx.fillRect(0, y, 256, 1);

      const rv = Math.max(84, Math.min(182, Math.round(126 - n * 1.4)));
      mrctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      mrctx.fillRect(0, y, 256, 1);

      const bv = Math.max(96, Math.min(168, Math.round(128 + n * 1.2)));
      mbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      mbctx.fillRect(0, y, 256, 1);
    }

    // Subtle battle-worn edge scratches & oil smudges
    for (let i = 0; i < 160; i++) {
      const x = (i * 59) % 256;
      const y = (i * 97) % 256;
      const len = 14 + (i % 46);
      const bright = i % 3 === 0;
      mctx.fillStyle = bright ? 'rgba(240,245,252,0.11)' : 'rgba(22,26,32,0.11)';
      mctx.fillRect(x, y, len, 1);
      mrctx.fillStyle = bright ? 'rgba(65,65,65,0.28)' : 'rgba(190,190,190,0.22)';
      mrctx.fillRect(x, y, len, 1.5);
      mbctx.fillStyle = bright ? 'rgba(195,195,195,0.25)' : 'rgba(60,60,60,0.28)';
      mbctx.fillRect(x, y, len, 1);
    }

    brushedMetalMap = finalizeTexture(mc, true, aniso);
    brushedMetalRoughMap = finalizeTexture(mrc, false, aniso);
    brushedMetalBumpMap = finalizeTexture(mbc, false, aniso);
  }

  // 2. Rich Figured Walnut Wood Grain (Albedo + Bump)
  let walnutWoodMap: THREE.CanvasTexture | null = null;
  let walnutWoodBumpMap: THREE.CanvasTexture | null = null;
  const wPair = makeCanvas(256, 256);
  const wbPair = makeCanvas(256, 256);
  if (wPair && wbPair) {
    const [wc, wctx] = wPair;
    const [wbc, wbctx] = wbPair;

    wctx.fillStyle = '#7c4826';
    wctx.fillRect(0, 0, 256, 256);
    wbctx.fillStyle = '#808080';
    wbctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x += 4) {
        const ring =
          Math.sin(y * 0.13 + Math.sin(x * 0.035) * 2.4) * 0.6 +
          Math.sin(y * 0.31 + x * 0.02) * 0.4;
        const r = Math.max(54, Math.min(168, Math.round(118 + ring * 30)));
        const g = Math.max(28, Math.min(104, Math.round(68 + ring * 20)));
        const b = Math.max(16, Math.min(62, Math.round(36 + ring * 11)));
        wctx.fillStyle = `rgb(${r},${g},${b})`;
        wctx.fillRect(x, y, 4, 1);

        const bv = Math.max(84, Math.min(176, Math.round(128 + ring * 32)));
        wbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        wbctx.fillRect(x, y, 4, 1);
      }
    }
    // Fine dark wood pores
    for (let i = 0; i < 220; i++) {
      const px = (i * 43) % 256;
      const py = (i * 71) % 256;
      wctx.fillStyle = 'rgba(28,14,7,0.22)';
      wctx.fillRect(px, py, 10 + (i % 14), 1);
      wbctx.fillStyle = 'rgba(40,40,40,0.45)';
      wbctx.fillRect(px, py, 10 + (i % 14), 1);
    }

    walnutWoodMap = finalizeTexture(wc, true, aniso);
    walnutWoodBumpMap = finalizeTexture(wbc, false, aniso);
  }

  // 3. Diamond-Checkered Knurling Bump Map (Grips, Forends, Scope Turrets)
  let knurledGripBumpMap: THREE.CanvasTexture | null = null;
  const kPair = makeCanvas(128, 128);
  if (kPair) {
    const [kc, kctx] = kPair;
    kctx.fillStyle = '#484848';
    kctx.fillRect(0, 0, 128, 128);
    const step = 8;
    for (let y = 0; y < 128; y += step) {
      for (let x = 0; x < 128; x += step) {
        kctx.fillStyle = '#c8c8c8';
        kctx.beginPath();
        kctx.moveTo(x + step / 2, y + 1);
        kctx.lineTo(x + step - 1, y + step / 2);
        kctx.lineTo(x + step / 2, y + step - 1);
        kctx.lineTo(x + 1, y + step / 2);
        kctx.closePath();
        kctx.fill();
      }
    }
    knurledGripBumpMap = finalizeTexture(kc, false, aniso, 3, 3);
  }

  // 4. Ballistic Cordura Ripstop Fabric Bump Map
  let fabricWeaveBumpMap: THREE.CanvasTexture | null = null;
  const fPair = makeCanvas(128, 128);
  if (fPair) {
    const [fc, fctx] = fPair;
    fctx.fillStyle = '#787878';
    fctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        const bright = ((x + y) / 4) % 2 === 0;
        fctx.fillStyle = bright ? '#a6a6a6' : '#585858';
        fctx.fillRect(x, y, 3, 3);
      }
    }
    // Ripstop grid reinforcement threads
    fctx.fillStyle = '#bebebe';
    for (let i = 0; i < 128; i += 16) {
      fctx.fillRect(i, 0, 1, 128);
      fctx.fillRect(0, i, 128, 1);
    }
    fabricWeaveBumpMap = finalizeTexture(fc, false, aniso, 4, 4);
  }

  // 5. Pebbled Full-Grain Leather Bump Map
  let leatherBumpMap: THREE.CanvasTexture | null = null;
  const lPair = makeCanvas(128, 128);
  if (lPair) {
    const [lc, lctx] = lPair;
    lctx.fillStyle = '#6c6c6c';
    lctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 420; i++) {
      const x = (i * 37 + (i % 7) * 13) % 128;
      const y = (i * 53 + (i % 5) * 17) % 128;
      const r = 1.6 + (i % 3) * 0.7;
      lctx.fillStyle = i % 2 === 0 ? 'rgba(175,175,175,0.45)' : 'rgba(55,55,55,0.4)';
      lctx.beginPath();
      lctx.arc(x, y, r, 0, Math.PI * 2);
      lctx.fill();
    }
    leatherBumpMap = finalizeTexture(lc, false, aniso, 3, 3);
  }

  // 6. Automotive Metallic Flake & Subtle Road Weathering Map
  let autoPaintMap: THREE.CanvasTexture | null = null;
  const aPair = makeCanvas(256, 256);
  if (aPair) {
    const [ac, actx] = aPair;
    actx.fillStyle = '#e4e8ec';
    actx.fillRect(0, 0, 256, 256);
    // Metallic micro-flake sparkle
    for (let i = 0; i < 900; i++) {
      const x = (i * 73) % 256;
      const y = (i * 131) % 256;
      actx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(120,130,145,0.07)';
      actx.fillRect(x, y, 2, 2);
    }
    // Faint longitudinal polish & subtle lower-body road dust gradient
    const dustGrad = actx.createLinearGradient(0, 0, 0, 256);
    dustGrad.addColorStop(0, 'rgba(255,255,255,0.04)');
    dustGrad.addColorStop(0.75, 'rgba(0,0,0,0)');
    dustGrad.addColorStop(1, 'rgba(35,30,24,0.12)');
    actx.fillStyle = dustGrad;
    actx.fillRect(0, 0, 256, 256);
    autoPaintMap = finalizeTexture(ac, true, aniso);
  }

  // 7. Tire Rubber Tread Block Bump Map
  let tireTreadBumpMap: THREE.CanvasTexture | null = null;
  const tPair = makeCanvas(128, 128);
  if (tPair) {
    const [tc, tctx] = tPair;
    tctx.fillStyle = '#363636';
    tctx.fillRect(0, 0, 128, 128);
    // Chevron tread lugs
    tctx.fillStyle = '#d4d4d4';
    for (let y = 0; y < 128; y += 12) {
      tctx.fillRect(8, y + 2, 46, 7);
      tctx.fillRect(74, y + 7, 46, 7);
      tctx.fillRect(58, y + 2, 12, 8);
    }
    tireTreadBumpMap = finalizeTexture(tc, false, aniso, 6, 1);
  }

  // 8. Natural Warm Skin Micro-Tone Texture
  let skinMicroMap: THREE.CanvasTexture | null = null;
  const sPair = makeCanvas(128, 128);
  if (sPair) {
    const [sc, sctx] = sPair;
    sctx.fillStyle = '#f2e8e1';
    sctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 360; i++) {
      const x = (i * 41) % 128;
      const y = (i * 67) % 128;
      sctx.fillStyle = i % 2 === 0 ? 'rgba(220,165,145,0.09)' : 'rgba(255,244,235,0.08)';
      sctx.fillRect(x, y, 3, 3);
    }
    skinMicroMap = finalizeTexture(sc, true, aniso, 2, 2);
  }

  return {
    brushedMetalMap,
    brushedMetalRoughMap,
    brushedMetalBumpMap,
    walnutWoodMap,
    walnutWoodBumpMap,
    knurledGripBumpMap,
    fabricWeaveBumpMap,
    leatherBumpMap,
    autoPaintMap,
    tireTreadBumpMap,
    skinMicroMap,
  };
}

// ============================================================================
// Procedural Studio Turntable Deck Texture (Machined Radial Metal + Markings)
// ============================================================================

export function createStudioDeckTexture(isSoftwareGl: boolean): THREE.CanvasTexture | null {
  const pair = makeCanvas(512, 512);
  if (!pair) return null;
  const [c, ctx] = pair;

  const grad = ctx.createRadialGradient(256, 256, 24, 256, 256, 256);
  grad.addColorStop(0, '#2b333d');
  grad.addColorStop(0.58, '#20262e');
  grad.addColorStop(0.9, '#191e25');
  grad.addColorStop(1, '#14181e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine radial brushed rings
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let r = 24; r < 252; r += 6) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle calibration degree tick marks along outer rim
  ctx.strokeStyle = 'rgba(255,196,97,0.22)';
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const r0 = isMajor ? 222 : 234;
    const r1 = 246;
    ctx.lineWidth = isMajor ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(rad) * r0, 256 + Math.sin(rad) * r0);
    ctx.lineTo(256 + Math.cos(rad) * r1, 256 + Math.sin(rad) * r1);
    ctx.stroke();
  }

  // Subtle crosshair center lines
  ctx.strokeStyle = 'rgba(244,239,230,0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(40, 256);
  ctx.lineTo(472, 256);
  ctx.moveTo(256, 40);
  ctx.lineTo(256, 472);
  ctx.stroke();

  return finalizeTexture(c, true, isSoftwareGl ? 1 : 8);
}

// ============================================================================
// Sculptural Geometry Builders (Beveled Extrusions, Lathes, Curves)
// ============================================================================

/**
 * Extrudes a 2D closed silhouette [x, y][] centered around Z=0 with smooth
 * chamfered bevels so weapons, vehicle hulls, stocks, and armor look machined
 * and contoured rather than sharp primitives.
 */
export function createBeveledProfileGeometry(
  points: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelSize = 0.014,
  bevelThickness = 0.014,
  bevelSegments = 3
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (points.length > 0) {
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i][0], points[i][1]);
    }
    shape.closePath();
  }

  const innerDepth = Math.max(0.006, depth - bevelThickness * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevelSize > 0 && bevelThickness > 0,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 12,
  });
  geom.translate(0, 0, -innerDepth * 0.5);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a precision machined lathe geometry oriented along the +X axis
 * (ideal for tapered barrels, muzzle crowns, scope tubes, and suppressors).
 * Each tuple is [xPos, radius].
 */
export function createMachinedAxisLathe(
  profile: ReadonlyArray<readonly [number, number]>,
  radialSegments = 20
): THREE.LatheGeometry {
  const pts = profile.map(([x, r]) => new THREE.Vector2(Math.max(0.0005, r), x));
  const geom = new THREE.LatheGeometry(pts, radialSegments);
  // Rotate so Lathe Y axis aligns with +X
  geom.rotateZ(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a smooth rounded box by extruding a rounded-rectangle 2D profile.
 * Eliminates harsh 90-degree blocky corners on receivers, vests, and cabins.
 */
export function createChamferedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  bevel = 0.018
): THREE.ExtrudeGeometry {
  const b = Math.min(bevel, width * 0.22, height * 0.22, depth * 0.28);
  const hw = Math.max(0.005, width * 0.5 - b);
  const hh = Math.max(0.005, height * 0.5 - b);
  return createBeveledProfileGeometry(
    [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ],
    depth,
    b,
    b,
    2
  );
}

/**
 * Creates a smooth curved tubular component (trigger guards, rollbars, levers, hoses).
 */
export function createCurvedTubeGeometry(
  points: ReadonlyArray<readonly [number, number, number]>,
  radius: number,
  tubularSegments = 20,
  radialSegments = 10,
  closed = false
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    closed
  );
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed);
}

// ============================================================================
// Realistic Multi-Part Automotive Wheel Builder (Tread, Alloy Spokes, Brake Rotor)
// ============================================================================

export interface RealisticWheelMaterials {
  tireMat: THREE.Material;
  rimMat: THREE.Material;
  steelDarkMat: THREE.Material;
  brakeDiscMat: THREE.Material;
  caliperMat: THREE.Material;
}

export function buildRealisticWheelGroup(
  radius: number,
  width: number,
  mats: RealisticWheelMaterials,
  isRightSide: boolean,
  name?: string
): THREE.Group {
  const wg = new THREE.Group();
  if (name) wg.name = name;

  const sideSign = isRightSide ? 1 : -1;

  // Sculpted tire carcass with rounded shoulder sidewalls (LatheGeometry around Y -> rotated to Z)
  const hw = width * 0.5;
  const rimR = radius * 0.62;
  const shoulderR = radius * 0.94;
  const tireProfile: THREE.Vector2[] = [
    new THREE.Vector2(rimR * 0.96, -hw * 0.84),
    new THREE.Vector2(shoulderR, -hw * 0.98),
    new THREE.Vector2(radius, -hw * 0.72),
    new THREE.Vector2(radius, hw * 0.72),
    new THREE.Vector2(shoulderR, hw * 0.98),
    new THREE.Vector2(rimR * 0.96, hw * 0.84),
    new THREE.Vector2(rimR * 0.92, -hw * 0.84),
  ];
  const tireGeom = new THREE.LatheGeometry(tireProfile, 26);
  tireGeom.rotateX(Math.PI / 2);
  tireGeom.computeVertexNormals();
  const tireMesh = new THREE.Mesh(tireGeom, mats.tireMat);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  wg.add(tireMesh);

  // Recessed outer alloy rim barrel + lip ring
  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(rimR * 0.95, width * 0.09, 10, 24),
    mats.rimMat
  );
  rimRing.position.z = sideSign * (hw * 0.78);
  rimRing.castShadow = true;
  wg.add(rimRing);

  // Inner dark wheel well backing
  const innerDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR * 0.9, rimR * 0.9, width * 0.62, 18),
    mats.steelDarkMat
  );
  innerDrum.rotation.x = Math.PI / 2;
  wg.add(innerDrum);

  // Perforated steel brake rotor + colored brake caliper visible behind spokes!
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR * 0.72, rimR * 0.72, width * 0.14, 18),
    mats.brakeDiscMat
  );
  rotor.rotation.x = Math.PI / 2;
  rotor.position.z = sideSign * (hw * 0.24);
  wg.add(rotor);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(rimR * 0.34, rimR * 0.44, width * 0.24),
    mats.caliperMat
  );
  caliper.position.set(rimR * 0.46, rimR * 0.16, sideSign * (hw * 0.34));
  wg.add(caliper);

  // 5-Spoke sculpted alloy wheel face + center hubcap + 5 lug bolts
  const spokeCount = 5;
  for (let i = 0; i < spokeCount; i++) {
    const ang = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(rimR * 0.19, rimR * 0.86, width * 0.14),
      mats.rimMat
    );
    spoke.position.set(
      Math.cos(ang) * rimR * 0.46,
      Math.sin(ang) * rimR * 0.46,
      sideSign * (hw * 0.64)
    );
    spoke.rotation.z = ang - Math.PI / 2;
    spoke.castShadow = true;
    wg.add(spoke);
  }

  const hubCap = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR * 0.26, rimR * 0.3, width * 0.26, 14),
    mats.steelDarkMat
  );
  hubCap.rotation.x = Math.PI / 2;
  hubCap.position.z = sideSign * (hw * 0.66);
  wg.add(hubCap);

  return wg;
}

// ============================================================================
// Realistic Anatomical Human / Tactical Mannequin Base Sculptor
// ============================================================================

export interface HumanBodyConfig {
  isFemale: boolean;
  isHeavy: boolean;
  isMannequin: boolean;
  pose: 'heroic_idle' | 'combat_aim';
  skinMat: THREE.Material;
  pantsMat: THREE.Material;
  torsoMat: THREE.Material;
  leatherMat: THREE.Material;
  armorMat: THREE.Material;
  accentMat: THREE.Material;
  eyeScleraMat?: THREE.Material;
  eyeIrisMat?: THREE.Material;
  browMat?: THREE.Material;
}

export interface HumanBodyMetrics {
  torsoW: number;
  shoulderX: number;
  hipX: number;
}

function placeMesh(
  parent: THREE.Object3D,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1],
  name?: string
): THREE.Mesh {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  if (name) m.name = name;
  parent.add(m);
  return m;
}

/**
 * Builds a realistically proportioned, contoured human/mannequin body with
 * tapered calves/thighs, laced combat boots, sculpted chest/waist/pelvis,
 * articulated shoulders/elbows/gloved hands, and an anatomically sculpted head
 * (cranium, jawline, nose, ears, brows, and lifelike eyes).
 */
export function buildRealisticHumanBody(
  figure: THREE.Group,
  cfg: HumanBodyConfig
): HumanBodyMetrics {
  const torsoW = cfg.isHeavy ? 0.54 : cfg.isFemale ? 0.42 : 0.49;
  const shoulderX = cfg.isHeavy ? 0.365 : cfg.isFemale ? 0.285 : 0.335;
  const hipX = cfg.isHeavy ? 0.155 : cfg.isFemale ? 0.128 : 0.142;

  // --- 1. Realistic Tactical Combat Boots & Sculpted Legs ---
  const bootProfile: ReadonlyArray<readonly [number, number]> = [
    [-0.1, -0.06],
    [0.14, -0.06],
    [0.17, -0.02],
    [0.14, 0.04],
    [0.04, 0.07],
    [0.02, 0.16],
    [-0.08, 0.16],
    [-0.1, 0.05],
  ];

  for (const side of [-1, 1]) {
    const legX = side * hipX;
    const bootGroup = new THREE.Group();
    bootGroup.name = `boot_${side}`;
    bootGroup.position.set(legX, 0.06, 0.02);
    bootGroup.rotation.y = side * -0.09;
    figure.add(bootGroup);

    // Sculpted leather boot upper (rotated so profile X faces +Z forward)
    const bootUpperGeom = createBeveledProfileGeometry(bootProfile, 0.125, 0.014, 0.014, 2);
    bootUpperGeom.rotateY(-Math.PI / 2);
    placeMesh(bootGroup, bootUpperGeom, cfg.leatherMat, [0, 0, 0]);

    // Thick lugged rubber outsole + heel tread
    placeMesh(
      bootGroup,
      createChamferedBoxGeometry(0.135, 0.036, 0.28, 0.008),
      cfg.armorMat,
      [0, -0.044, 0.03]
    );
    // Reinforced toe cap + ankle strap
    placeMesh(
      bootGroup,
      new THREE.SphereGeometry(0.068, 12, 10),
      cfg.armorMat,
      [0, -0.015, 0.13],
      [0, 0, 0],
      [0.95, 0.65, 1.05]
    );

    // Sculpted calf muscle (tapered lathe)
    const calfPts = [
      new THREE.Vector2(0.054, 0),
      new THREE.Vector2(0.062, 0.12),
      new THREE.Vector2(0.082, 0.28),
      new THREE.Vector2(0.072, 0.42),
    ];
    placeMesh(figure, new THREE.LatheGeometry(calfPts, 16), cfg.pantsMat, [legX, 0.16, -0.008]);

    // Contoured articulated knee cap + tactical knee guard strap
    placeMesh(
      figure,
      new THREE.SphereGeometry(0.072, 14, 12),
      cfg.pantsMat,
      [legX, 0.58, 0.005]
    );
    placeMesh(
      figure,
      createChamferedBoxGeometry(0.11, 0.115, 0.055, 0.016),
      cfg.armorMat,
      [legX, 0.58, 0.065],
      [0.08, 0, 0]
    );

    // Sculpted thigh (broader at top, tapering to knee)
    const thighScale = cfg.isHeavy ? 1.12 : cfg.isFemale ? 0.96 : 1.02;
    const thighPts = [
      new THREE.Vector2(0.072 * thighScale, 0),
      new THREE.Vector2(0.092 * thighScale, 0.18),
      new THREE.Vector2(0.108 * thighScale, 0.36),
      new THREE.Vector2(0.098 * thighScale, 0.44),
    ];
    placeMesh(figure, new THREE.LatheGeometry(thighPts, 16), cfg.pantsMat, [legX, 0.58, 0]);
  }

  // --- 2. Sculpted Pelvis, Waist, Utility Belt & Anatomical Torso ---
  placeMesh(
    figure,
    new THREE.SphereGeometry(torsoW * 0.46, 18, 14),
    cfg.pantsMat,
    [0, 0.99, 0],
    [0, 0, 0],
    [1.0, 0.52, 0.62],
    'pelvis'
  );

  // Tapered athletic torso using elliptical LatheGeometry (broad chest -> trim waist -> natural ribcage!)
  const waistR = cfg.isFemale ? 0.38 : cfg.isHeavy ? 0.48 : 0.43;
  const chestR = cfg.isFemale ? 0.48 : cfg.isHeavy ? 0.57 : 0.53;
  const torsoProfile = [
    new THREE.Vector2(waistR * 0.44, 0.0),
    new THREE.Vector2(waistR * 0.42, 0.14),
    new THREE.Vector2(chestR * 0.47, 0.34),
    new THREE.Vector2(chestR * 0.52, 0.5),
    new THREE.Vector2(chestR * 0.44, 0.6),
    new THREE.Vector2(0.1, 0.66),
  ];
  const torsoGeom = new THREE.LatheGeometry(torsoProfile, 22);
  torsoGeom.scale(1.06, 1.0, 0.62);
  torsoGeom.computeVertexNormals();
  placeMesh(figure, torsoGeom, cfg.torsoMat, [0, 1.02, 0], [0, 0, 0], [1, 1, 1], 'torso');

  // Sculpted pectoral / upper chest definition & trapezius shoulder slope
  placeMesh(
    figure,
    createChamferedBoxGeometry(torsoW * 0.9, 0.24, 0.25, 0.045),
    cfg.torsoMat,
    [0, 1.48, 0.02],
    [0, 0, 0],
    [1, 1, 1],
    'chest_upper'
  );

  // Tactile Leather Utility Belt + Metallic Buckle + Hip Pouches
  const beltRadius = torsoW * 0.48;
  const beltGeom = new THREE.CylinderGeometry(beltRadius, beltRadius * 1.02, 0.075, 22);
  beltGeom.scale(1.04, 1, 0.66);
  placeMesh(figure, beltGeom, cfg.leatherMat, [0, 1.05, 0], [0, 0, 0], [1, 1, 1], 'utility_belt');
  placeMesh(
    figure,
    createChamferedBoxGeometry(0.095, 0.082, 0.036, 0.008),
    cfg.accentMat,
    [0, 1.05, beltRadius * 0.66 + 0.008],
    [0, 0, 0],
    [1, 1, 1],
    'belt_buckle'
  );
  for (const side of [-1, 1]) {
    placeMesh(
      figure,
      createChamferedBoxGeometry(0.075, 0.11, 0.06, 0.01),
      cfg.leatherMat,
      [side * (beltRadius * 0.98), 1.03, 0.04]
    );
  }

  // --- 3. Smooth Articulated Shoulders, Arms, Elbows & Gloved Hands ---
  const armR = cfg.isHeavy ? 0.08 : cfg.isFemale ? 0.064 : 0.072;
  if (cfg.pose === 'combat_aim') {
    // Deltoid shoulder caps
    placeMesh(figure, new THREE.SphereGeometry(armR * 1.24, 14, 12), cfg.torsoMat, [-shoulderX + 0.02, 1.56, 0.01]);
    placeMesh(figure, new THREE.SphereGeometry(armR * 1.24, 14, 12), cfg.torsoMat, [shoulderX - 0.02, 1.56, 0.01]);

    // Left arm angled forward supporting weapon forend
    placeMesh(
      figure,
      new THREE.CapsuleGeometry(armR * 0.92, 0.22, 8, 14),
      cfg.torsoMat,
      [-shoulderX, 1.42, 0.07],
      [0.42, 0, 0.16],
      [1, 1, 1],
      'arm_l_upper'
    );
    placeMesh(figure, new THREE.SphereGeometry(armR * 0.86, 12, 10), cfg.torsoMat, [-shoulderX + 0.02, 1.29, 0.14]);
    placeMesh(
      figure,
      new THREE.CapsuleGeometry(armR * 0.78, 0.2, 8, 14),
      cfg.torsoMat,
      [-shoulderX + 0.11, 1.24, 0.25],
      [1.15, 0, -0.34],
      [1, 1, 1],
      'arm_l_lower'
    );
    // Left gloved hand + thumb
    placeMesh(figure, createChamferedBoxGeometry(0.082, 0.082, 0.1, 0.016), cfg.leatherMat, [-0.14, 1.21, 0.36]);

    // Right arm gripping weapon
    placeMesh(
      figure,
      new THREE.CapsuleGeometry(armR * 0.92, 0.22, 8, 14),
      cfg.torsoMat,
      [shoulderX, 1.42, 0.05],
      [0.35, 0, -0.14],
      [1, 1, 1],
      'arm_r_upper'
    );
    placeMesh(figure, new THREE.SphereGeometry(armR * 0.86, 12, 10), cfg.torsoMat, [shoulderX - 0.01, 1.29, 0.12]);
    placeMesh(
      figure,
      new THREE.CapsuleGeometry(armR * 0.78, 0.2, 8, 14),
      cfg.torsoMat,
      [shoulderX - 0.08, 1.24, 0.23],
      [1.1, 0, 0.26],
      [1, 1, 1],
      'arm_r_lower'
    );
    placeMesh(figure, createChamferedBoxGeometry(0.082, 0.082, 0.1, 0.016), cfg.leatherMat, [0.2, 1.21, 0.33]);
  } else {
    // Heroic standing stance for Armor / Outfit Mannequin Showcase
    for (const side of [-1, 1]) {
      placeMesh(figure, new THREE.SphereGeometry(armR * 1.26, 14, 12), cfg.torsoMat, [side * (shoulderX - 0.01), 1.56, 0]);
      placeMesh(
        figure,
        new THREE.CapsuleGeometry(armR * 0.94, 0.22, 8, 14),
        cfg.torsoMat,
        [side * (shoulderX + 0.02), 1.4, 0.01],
        [0, 0, side * 0.14],
        [1, 1, 1],
        `arm_upper_${side}`
      );
      placeMesh(figure, new THREE.SphereGeometry(armR * 0.86, 12, 10), cfg.torsoMat, [side * (shoulderX + 0.055), 1.24, 0.02]);
      placeMesh(
        figure,
        new THREE.CapsuleGeometry(armR * 0.8, 0.2, 8, 14),
        cfg.pantsMat,
        [side * (shoulderX + 0.07), 1.1, 0.055],
        [0.24, 0, side * 0.06],
        [1, 1, 1],
        `arm_lower_${side}`
      );
      // Forearm armored bracer
      placeMesh(
        figure,
        new THREE.CylinderGeometry(armR * 0.94, armR * 0.82, 0.17, 14),
        cfg.armorMat,
        [side * (shoulderX + 0.072), 1.09, 0.058],
        [0.24, 0, side * 0.06]
      );
      // Sculpted tactical glove
      placeMesh(
        figure,
        createChamferedBoxGeometry(0.085, 0.11, 0.095, 0.018),
        cfg.leatherMat,
        [side * (shoulderX + 0.085), 0.93, 0.095],
        [0.16, 0, 0]
      );
    }
  }

  // --- 4. Sculpted Neck & Anatomically Realistic Head ---
  const neckPts = [
    new THREE.Vector2(0.088, 0),
    new THREE.Vector2(0.068, 0.07),
    new THREE.Vector2(0.062, 0.15),
  ];
  placeMesh(figure, new THREE.LatheGeometry(neckPts, 16), cfg.skinMat, [0, 1.62, -0.005], [0, 0, 0], [1, 1, 1], 'neck');

  const headGroup = new THREE.Group();
  headGroup.name = 'head';
  headGroup.position.set(0, 1.88, 0.01);
  figure.add(headGroup);

  // Cranium (slightly elongated oval)
  placeMesh(
    headGroup,
    new THREE.SphereGeometry(0.132, 22, 18),
    cfg.skinMat,
    [0, 0.025, -0.01],
    [0, 0, 0],
    [0.94, 1.06, 1.04]
  );
  // Sculpted tapered jawline & chin (eliminates cartoon ball head!)
  const jawW = cfg.isFemale ? 0.78 : cfg.isHeavy ? 0.96 : 0.88;
  placeMesh(
    headGroup,
    new THREE.SphereGeometry(0.105, 18, 14),
    cfg.skinMat,
    [0, -0.062, 0.028],
    [0.14, 0, 0],
    [jawW, 0.84, 0.94]
  );

  // Sculpted Ears
  for (const side of [-1, 1]) {
    placeMesh(
      headGroup,
      new THREE.SphereGeometry(0.032, 10, 10),
      cfg.skinMat,
      [side * 0.124, -0.005, -0.008],
      [0, 0, side * -0.14],
      [0.42, 1.05, 0.72]
    );
  }

  // Sculpted Nose Bridge + Tip + Brow Ridge
  placeMesh(
    headGroup,
    new THREE.ConeGeometry(0.024, 0.068, 8),
    cfg.skinMat,
    [0, -0.012, 0.132],
    [0.26, 0, 0],
    [0.85, 1.0, 0.9]
  );

  if (!cfg.isMannequin) {
    // Realistic Lifelike Eyes (recessed sclera + dark iris + subtle eyebrows)
    const scleraMat =
      cfg.eyeScleraMat ??
      new THREE.MeshStandardMaterial({ color: '#ece7e1', roughness: 0.25, metalness: 0.02 });
    const irisMat =
      cfg.eyeIrisMat ??
      new THREE.MeshPhysicalMaterial({
        color: '#20262e',
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
      });
    const browMat =
      cfg.browMat ??
      new THREE.MeshStandardMaterial({ color: '#241c18', roughness: 0.85, metalness: 0.02 });

    for (const side of [-1, 1]) {
      placeMesh(
        headGroup,
        new THREE.SphereGeometry(0.02, 12, 10),
        scleraMat,
        [side * 0.044, 0.018, 0.114],
        [0, 0, 0],
        [1.1, 0.75, 0.65]
      );
      placeMesh(
        headGroup,
        new THREE.SphereGeometry(0.012, 10, 10),
        irisMat,
        [side * 0.044, 0.018, 0.126]
      );
      // Expressive sculpted brow
      placeMesh(
        headGroup,
        createChamferedBoxGeometry(0.042, 0.012, 0.016, 0.003),
        browMat,
        [side * 0.045, 0.044, 0.122],
        [0, side * -0.18, side * -0.09]
      );
    }
    // Subtle lip contour line
    placeMesh(
      headGroup,
      createChamferedBoxGeometry(0.048, 0.01, 0.012, 0.003),
      new THREE.MeshStandardMaterial({ color: '#9c6658', roughness: 0.68 }),
      [0, -0.068, 0.118]
    );
  } else {
    // Sleek matte charcoal ballistic mannequin visor bridge
    placeMesh(
      headGroup,
      createChamferedBoxGeometry(0.14, 0.02, 0.024, 0.005),
      cfg.armorMat,
      [0, 0.036, 0.118]
    );
  }

  return { torsoW, shoulderX, hipX };
}
