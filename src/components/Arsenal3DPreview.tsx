import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { Layers, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { OutfitId, WeaponId } from '../game/arsenal';
import type { WeaponAttachmentId, WeaponElementId } from '../game/weaponMods';
import type { HunterId } from '../game/types';
import type { VehicleTurretModuleId } from '../game/vehicleTurrets';
import {
  buildOutfit3DModel,
  buildWeapon3DModel,
  disposeObject3D,
  getOutfit3DProfile,
  getWeapon3DProfile,
} from '../game/arsenal3dModels';
import {
  buildHunter3DModel,
  buildVehicle3DModel,
  getHunter3DProfile,
  getVehicle3DProfile,
} from '../game/vehicleAndHunter3dModels';
import {
  buildPhotoSculpted3DModel,
  supportsDefaultPhotoSculpt,
} from '../game/photoSculpt3d';
import { createStudioDeckTexture } from '../game/realistic3dHelpers';
import type { GameLanguage } from '../game/settings';

export type Arsenal3DPreviewMode = 'weapon' | 'outfit' | 'vehicle' | 'hunter';
type CameraPresetId = 'hero' | 'side' | 'front';
type PreviewRenderStyle = 'auto' | 'photo' | 'model';

export interface Arsenal3DPreviewProps {
  mode: Arsenal3DPreviewMode;
  weaponId?: WeaponId;
  weaponLevel?: number;
  attachmentId?: WeaponAttachmentId;
  elementId?: WeaponElementId;
  evolved?: boolean;
  outfitId?: OutfitId;
  outfitLevel?: number;
  vehicleVariant?: number;
  vehicleTurretModule?: VehicleTurretModuleId;
  vehicleHasTurret?: boolean;
  vehicleEngineLevel?: number;
  vehicleArmorLevel?: number;
  vehicleRamLevel?: number;
  vehicleTurretLevel?: number;
  hunterId?: HunterId;
  hunterTotalUpgradeLevel?: number;
  itemName: string;
  itemMetaLine: string;
  isEquipped: boolean;
  isLocked: boolean;
  statusLabel?: string;
  fallbackImageUrl?: string | null;
  language?: GameLanguage;
  className?: string;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
    return /swiftshader|llvmpipe|softpipe|mesa.*software|microsoft basic render|warp/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface OrbitState {
  targetYaw: number;
  currentYaw: number;
  targetPitch: number;
  currentPitch: number;
  targetDistance: number;
  currentDistance: number;
  targetY: number;
  currentY: number;
  dragging: boolean;
  lastPointerX: number;
  lastPointerY: number;
  autoRotate: boolean;
  isPhotoSculpt: boolean;
  pendulumPhase: number;
  manualOverride: boolean;
}

function getPresetAngles(
  mode: Arsenal3DPreviewMode,
  preset: CameraPresetId,
  isPhotoSculpt = false
): { yaw: number; pitch: number; distScale: number } {
  if (isPhotoSculpt) {
    switch (preset) {
      case 'side':
        return { yaw: 0.72, pitch: 0.14, distScale: 0.96 };
      case 'front':
        return { yaw: 0.0, pitch: 0.08, distScale: 0.92 };
      case 'hero':
      default:
        return { yaw: 0.24, pitch: 0.14, distScale: 0.96 };
    }
  }
  if (mode === 'weapon') {
    switch (preset) {
      case 'side':
        return { yaw: 0.02, pitch: 0.12, distScale: 0.94 };
      case 'front':
        return { yaw: 1.18, pitch: 0.22, distScale: 0.88 };
      case 'hero':
      default:
        return { yaw: 0.48, pitch: 0.24, distScale: 1.0 };
    }
  }
  if (mode === 'vehicle') {
    switch (preset) {
      case 'side':
        return { yaw: 0.02, pitch: 0.16, distScale: 0.96 };
      case 'front':
        return { yaw: Math.PI * 0.48, pitch: 0.18, distScale: 0.92 };
      case 'hero':
      default:
        return { yaw: 0.68, pitch: 0.28, distScale: 1.0 };
    }
  }
  switch (preset) {
    case 'side':
      return { yaw: Math.PI * 0.44, pitch: 0.14, distScale: 1.0 };
    case 'front':
      return { yaw: 0.0, pitch: 0.12, distScale: 0.94 };
    case 'hero':
    default:
      return { yaw: mode === 'hunter' ? 0.34 : 0.38, pitch: 0.15, distScale: 1.0 };
  }
}

export const Arsenal3DPreview: React.FC<Arsenal3DPreviewProps> = ({
  mode,
  weaponId = 'pipe_pistol',
  weaponLevel = 1,
  attachmentId = 'none',
  elementId = 'standard',
  evolved = false,
  outfitId = 'street_leather',
  outfitLevel = 1,
  vehicleVariant = 0,
  vehicleTurretModule = 'minigun',
  vehicleHasTurret = false,
  vehicleEngineLevel = 0,
  vehicleArmorLevel = 0,
  vehicleRamLevel = 0,
  vehicleTurretLevel = 0,
  hunterId = 'male',
  hunterTotalUpgradeLevel = 0,
  itemName,
  itemMetaLine,
  isEquipped,
  isLocked,
  statusLabel,
  fallbackImageUrl,
  language = 'tr',
  className,
}) => {
  const isEn = language === 'en';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('hero');
  const [renderStyle, setRenderStyle] = useState<PreviewRenderStyle>('auto');

  // Reset manual style override when switching item categories or hunters so each opens in its best 1:1 mode
  useEffect(() => {
    setRenderStyle('auto');
  }, [mode, hunterId]);

  const usePhotoSculpt =
    renderStyle === 'photo' ||
    (renderStyle === 'auto' && supportsDefaultPhotoSculpt(mode, hunterId));

  const resolveActiveProfile = () => {
    if (mode === 'weapon') return getWeapon3DProfile(weaponId);
    if (mode === 'outfit') return getOutfit3DProfile(outfitId);
    if (mode === 'vehicle') return getVehicle3DProfile(vehicleVariant);
    return getHunter3DProfile(hunterId);
  };

  const initialProfile = resolveActiveProfile();
  const initialAngles = getPresetAngles(mode, 'hero', usePhotoSculpt);

  const orbitRef = useRef<OrbitState>({
    targetYaw: initialAngles.yaw,
    currentYaw: initialAngles.yaw,
    targetPitch: initialAngles.pitch,
    currentPitch: initialAngles.pitch,
    targetDistance: initialProfile.defaultCameraDistance,
    currentDistance: initialProfile.defaultCameraDistance,
    targetY: initialProfile.targetY,
    currentY: initialProfile.targetY,
    dragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
    autoRotate: true,
    isPhotoSculpt: usePhotoSculpt,
    pendulumPhase: 0.4,
    manualOverride: false,
  });

  const sceneRefs = useRef<{
    modelMount: THREE.Group | null;
    pedestalRingMat: THREE.MeshStandardMaterial | null;
    accentLight: THREE.PointLight | null;
    isSoftwareGl: boolean;
    currentModel: THREE.Group | null;
    evoHalo: THREE.Object3D | null;
    turretPivot: THREE.Object3D | null;
    sawbladeL: THREE.Object3D | null;
    sawbladeR: THREE.Object3D | null;
  }>({
    modelMount: null,
    pedestalRingMat: null,
    accentLight: null,
    isSoftwareGl: false,
    currentModel: null,
    evoHalo: null,
    turretPivot: null,
    sawbladeL: null,
    sawbladeR: null,
  });

  useEffect(() => {
    orbitRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    orbitRef.current.isPhotoSculpt = usePhotoSculpt;
    orbitRef.current.manualOverride = false;
    orbitRef.current.pendulumPhase = 0.4;
  }, [usePhotoSculpt, mode, hunterId, weaponId, outfitId, vehicleVariant]);

  // 1. Initialize WebGLRenderer, Studio Rig, RoomEnvironment & Pedestal ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
        probeCanvas.getContext('webgl');
      if (!probeGl) {
        setWebglFailed(true);
        return;
      }
      const isSoftwareGl = detectSoftwareWebGL(probeGl);
      sceneRefs.current.isSoftwareGl = isSoftwareGl;

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.shadowMap.enabled = !isSoftwareGl;
      if (!isSoftwareGl) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(160, container.clientWidth || 420);
    const height = Math.max(160, container.clientHeight || 260);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#12161b');
    scene.fog = new THREE.Fog('#12161b', 8.5, 18);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.62;
    roomEnv.dispose();
    pmrem.dispose();

    // Calibrated 3-Point Cinema Studio Lighting Rig (zero overexposed highlights or shadow acne)
    const hemi = new THREE.HemisphereLight('#c8dcff', '#26201a', 0.68);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff3e2', 1.85);
    keyLight.position.set(3.8, 5.4, 4.2);
    keyLight.castShadow = !sceneRefs.current.isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -2.8;
      keyLight.shadow.camera.right = 2.8;
      keyLight.shadow.camera.top = 2.8;
      keyLight.shadow.camera.bottom = -2.6;
      keyLight.shadow.bias = -0.0008;
      keyLight.shadow.normalBias = 0.035;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#89d4ff', 1.15);
    rimLight.position.set(-3.6, 2.9, -3.8);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight('#ffc461', 0.55, 8.0, 1.8);
    accentLight.position.set(0.4, 1.5, 2.2);
    scene.add(accentLight);
    sceneRefs.current.accentLight = accentLight;

    // Subtle Showroom RectAreaLight softboxes for clean metallic specular highlights
    if (!sceneRefs.current.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const topSoftbox = new THREE.RectAreaLight('#fff7eb', 1.35, 4.2, 2.2);
      topSoftbox.position.set(1.6, 3.8, 2.4);
      topSoftbox.lookAt(0, 0.85, 0);
      scene.add(topSoftbox);

      const coolSideSoftbox = new THREE.RectAreaLight('#a6dbff', 0.95, 3.2, 2.0);
      coolSideSoftbox.position.set(-3.2, 1.9, -1.8);
      coolSideSoftbox.lookAt(0, 0.85, 0);
      scene.add(coolSideSoftbox);
    }

    // Grounded Tactical Turntable Plinth + Studio Floor (sized cleanly for vehicles too!)
    const studioGroup = new THREE.Group();
    scene.add(studioGroup);

    const floorMat = new THREE.MeshStandardMaterial({
      color: '#171c22',
      roughness: 0.86,
      metalness: 0.16,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(8.4, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.092;
    floor.receiveShadow = true;
    studioGroup.add(floor);

    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#1e242c',
      roughness: 0.36,
      metalness: 0.82,
    });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.74, 0.09, 56), plinthMat);
    plinth.position.y = -0.045;
    plinth.receiveShadow = true;
    studioGroup.add(plinth);

    const deckTex = createStudioDeckTexture(sceneRefs.current.isSoftwareGl);
    const deckMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: deckTex,
      roughness: 0.34,
      metalness: 0.72,
    });
    const deckDisc = new THREE.Mesh(new THREE.CircleGeometry(1.6, 56), deckMat);
    deckDisc.rotation.x = -Math.PI / 2;
    deckDisc.position.y = 0.001;
    deckDisc.receiveShadow = true;
    studioGroup.add(deckDisc);

    const pedestalRingMat = new THREE.MeshStandardMaterial({
      color: '#ffc461',
      emissive: '#ffc461',
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.6,
    });
    sceneRefs.current.pedestalRingMat = pedestalRingMat;
    const pedestalRing = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.016, 10, 68), pedestalRingMat);
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.y = 0.002;
    studioGroup.add(pedestalRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.008, 8, 48),
      new THREE.MeshStandardMaterial({ color: '#394452', roughness: 0.45, metalness: 0.75 })
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.004;
    studioGroup.add(innerRing);

    const contactTex = createContactShadowTexture();
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const contactPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 2.75), contactMat);
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.008;
    studioGroup.add(contactPlane);

    const modelMount = new THREE.Group();
    scene.add(modelMount);
    sceneRefs.current.modelMount = modelMount;

    // Pointer drag-to-orbit & wheel zoom
    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      orbitRef.current.dragging = true;
      orbitRef.current.manualOverride = true;
      orbitRef.current.lastPointerX = e.clientX;
      orbitRef.current.lastPointerY = e.clientY;
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return;
      const dx = e.clientX - orbitRef.current.lastPointerX;
      const dy = e.clientY - orbitRef.current.lastPointerY;
      orbitRef.current.lastPointerX = e.clientX;
      orbitRef.current.lastPointerY = e.clientY;
      orbitRef.current.targetYaw -= dx * 0.011;
      orbitRef.current.targetPitch = THREE.MathUtils.clamp(
        orbitRef.current.targetPitch + dy * 0.008,
        -0.14,
        0.95
      );
    };
    const onPointerUp = (e: PointerEvent) => {
      orbitRef.current.dragging = false;
      try {
        if (dom.hasPointerCapture(e.pointerId)) {
          dom.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbitRef.current.targetDistance = THREE.MathUtils.clamp(
        orbitRef.current.targetDistance + e.deltaY * 0.003,
        2.1,
        7.2
      );
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      contextLost = false;
      setWebglFailed(false);
    };
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    const ro = new ResizeObserver(() => {
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    ro.observe(container);

    let disposed = false;
    let rafId = 0;
    let paceTimer: number | null = null;
    let lastTime = performance.now();
    const gl = renderer.getContext();
    const isSoft = sceneRefs.current.isSoftwareGl;

    const scheduleNext = () => {
      if (disposed) return;
      if (!isSoft) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const gl2 = gl as WebGL2RenderingContext;
      if (typeof gl2.fenceSync === 'function') {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl2.flush();
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(sync);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              rafId = requestAnimationFrame(poll);
            } else {
              gl2.deleteSync(sync);
              paceTimer = window.setTimeout(() => {
                if (!disposed) rafId = requestAnimationFrame(tick);
              }, 80);
            }
          };
          rafId = requestAnimationFrame(poll);
          return;
        }
      }
      paceTimer = window.setTimeout(() => {
        if (!disposed) rafId = requestAnimationFrame(tick);
      }, 80);
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const orb = orbitRef.current;
      if (orb.autoRotate && !orb.dragging) {
        if (orb.isPhotoSculpt && !orb.manualOverride) {
          // Cinematic showcase pendulum sweep (±36°) highlighting 3D depth & lighting without staring edge-on
          orb.pendulumPhase += dt * 0.68;
          orb.targetYaw = Math.sin(orb.pendulumPhase) * 0.62;
        } else {
          orb.targetYaw += dt * 0.42;
        }
      }

      orb.currentYaw = THREE.MathUtils.damp(orb.currentYaw, orb.targetYaw, 8, dt);
      orb.currentPitch = THREE.MathUtils.damp(orb.currentPitch, orb.targetPitch, 8, dt);
      orb.currentDistance = THREE.MathUtils.damp(orb.currentDistance, orb.targetDistance, 8, dt);
      orb.currentY = THREE.MathUtils.damp(orb.currentY, orb.targetY, 7, dt);

      const cosPitch = Math.cos(orb.currentPitch);
      camera.position.set(
        Math.sin(orb.currentYaw) * cosPitch * orb.currentDistance,
        orb.currentY + Math.sin(orb.currentPitch) * orb.currentDistance,
        Math.cos(orb.currentYaw) * cosPitch * orb.currentDistance
      );
      camera.lookAt(0, orb.currentY, 0);

      // Subtle living micro-animations on studio models
      if (sceneRefs.current.evoHalo) {
        sceneRefs.current.evoHalo.rotation.z += dt * 0.85;
      }
      if (sceneRefs.current.turretPivot) {
        sceneRefs.current.turretPivot.rotation.y = Math.sin(now * 0.0008) * 0.45;
      }
      if (sceneRefs.current.sawbladeL) {
        sceneRefs.current.sawbladeL.rotation.y += dt * 5.0;
      }
      if (sceneRefs.current.sawbladeR) {
        sceneRefs.current.sawbladeR.rotation.y -= dt * 5.0;
      }

      if (!contextLost && !document.hidden) {
        renderer.render(scene, camera);
      }
      scheduleNext();
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (paceTimer !== null) window.clearTimeout(paceTimer);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);

      if (sceneRefs.current.currentModel) {
        modelMount.remove(sceneRefs.current.currentModel);
        disposeObject3D(sceneRefs.current.currentModel);
        sceneRefs.current.currentModel = null;
      }
      disposeObject3D(studioGroup);
      if (deckTex) deckTex.dispose();
      if (contactTex) contactTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (dom.parentElement === container) {
        container.removeChild(dom);
      }
      sceneRefs.current.modelMount = null;
      sceneRefs.current.pedestalRingMat = null;
      sceneRefs.current.accentLight = null;
      sceneRefs.current.evoHalo = null;
      sceneRefs.current.turretPivot = null;
      sceneRefs.current.sawbladeL = null;
      sceneRefs.current.sawbladeR = null;
    };
  }, []);

  // 2. Rebuild ONLY the active 3D model when selection, style, or upgrade props change
  useEffect(() => {
    const mount = sceneRefs.current.modelMount;
    if (!mount) return;
    let cancelled = false;

    const swapActiveModel = (nextModel: THREE.Group, frameFromBounds = false) => {
      if (sceneRefs.current.currentModel) {
        mount.remove(sceneRefs.current.currentModel);
        disposeObject3D(sceneRefs.current.currentModel);
        sceneRefs.current.currentModel = null;
        sceneRefs.current.evoHalo = null;
        sceneRefs.current.turretPivot = null;
        sceneRefs.current.sawbladeL = null;
        sceneRefs.current.sawbladeR = null;
      }
      mount.add(nextModel);
      sceneRefs.current.currentModel = nextModel;
      sceneRefs.current.evoHalo = nextModel.getObjectByName('evolution_halo') ?? null;
      sceneRefs.current.turretPivot = nextModel.getObjectByName('vehicle_turret_group') ?? null;
      sceneRefs.current.sawbladeL = nextModel.getObjectByName('sawblade_-1') ?? null;
      sceneRefs.current.sawbladeR = nextModel.getObjectByName('sawblade_1') ?? null;

      if (frameFromBounds) {
        const box = new THREE.Box3().setFromObject(nextModel);
        if (!box.isEmpty()) {
          const center = box.getCenter(new THREE.Vector3());
          orbitRef.current.targetY = Math.max(0.42, center.y);
        }
      }
    };

    const buildProceduralFallback = (): THREE.Group => {
      if (mode === 'weapon') {
        return buildWeapon3DModel({
          weaponId,
          level: weaponLevel,
          attachmentId,
          elementId,
          evolved,
          locked: isLocked,
          isSoftwareGl: sceneRefs.current.isSoftwareGl,
        });
      }
      if (mode === 'outfit') {
        return buildOutfit3DModel({
          outfitId,
          level: outfitLevel,
          locked: isLocked,
          isSoftwareGl: sceneRefs.current.isSoftwareGl,
        });
      }
      if (mode === 'vehicle') {
        return buildVehicle3DModel({
          variant: vehicleVariant,
          turretModule: vehicleTurretModule,
          hasTurret: vehicleHasTurret,
          engineLevel: vehicleEngineLevel,
          armorLevel: vehicleArmorLevel,
          ramLevel: vehicleRamLevel,
          turretLevel: vehicleTurretLevel,
          isSoftwareGl: sceneRefs.current.isSoftwareGl,
        });
      }
      return buildHunter3DModel({
        hunterId,
        totalUpgradeLevel: hunterTotalUpgradeLevel,
        isSoftwareGl: sceneRefs.current.isSoftwareGl,
      });
    };

    const activeProfile = resolveActiveProfile();
    const accentColorHex =
      mode === 'weapon' && elementId === 'fire'
        ? '#ff7465'
        : mode === 'weapon' && elementId === 'ice'
          ? '#7be8ff'
          : mode === 'weapon' && elementId === 'electric'
            ? '#66d9c3'
            : mode === 'weapon' && evolved
              ? '#ffd66b'
              : activeProfile.accentHex;

    if (sceneRefs.current.pedestalRingMat) {
      sceneRefs.current.pedestalRingMat.color.set(accentColorHex);
      sceneRefs.current.pedestalRingMat.emissive.set(accentColorHex);
    }
    if (sceneRefs.current.accentLight) {
      sceneRefs.current.accentLight.color.set(accentColorHex);
    }

    const presetAngles = getPresetAngles(mode, activePreset, usePhotoSculpt);
    orbitRef.current.targetY = activeProfile.targetY;
    orbitRef.current.targetDistance = activeProfile.defaultCameraDistance * presetAngles.distScale;

    if (usePhotoSculpt) {
      // Sculpt directly from the 1:1 original photo (zero jarring procedural flash; seamless fallback if decode fails)
      void buildPhotoSculpted3DModel({
        kind: mode,
        weaponId,
        weaponLevel,
        attachmentId,
        elementId,
        evolved,
        outfitId,
        outfitLevel,
        vehicleVariant,
        hunterId,
        hunterTotalUpgradeLevel,
        locked: isLocked,
        isSoftwareGl: sceneRefs.current.isSoftwareGl,
      }).then((sculptedModel) => {
        if (cancelled || sceneRefs.current.modelMount !== mount) {
          if (sculptedModel) disposeObject3D(sculptedModel);
          return;
        }
        if (sculptedModel) {
          swapActiveModel(sculptedModel, true);
        } else {
          swapActiveModel(buildProceduralFallback(), false);
        }
      });
    } else {
      swapActiveModel(buildProceduralFallback(), false);
    }

    return () => {
      cancelled = true;
    };
  }, [
    mode,
    weaponId,
    weaponLevel,
    attachmentId,
    elementId,
    evolved,
    outfitId,
    outfitLevel,
    vehicleVariant,
    vehicleTurretModule,
    vehicleHasTurret,
    vehicleEngineLevel,
    vehicleArmorLevel,
    vehicleRamLevel,
    vehicleTurretLevel,
    hunterId,
    hunterTotalUpgradeLevel,
    isLocked,
    activePreset,
    usePhotoSculpt,
  ]);

  const applyPreset = (preset: CameraPresetId, forcePhotoSculpt?: boolean) => {
    setActivePreset(preset);
    const activeProfile = resolveActiveProfile();
    const p = getPresetAngles(mode, preset, forcePhotoSculpt ?? usePhotoSculpt);
    orbitRef.current.targetYaw = p.yaw;
    orbitRef.current.targetPitch = p.pitch;
    orbitRef.current.targetDistance = activeProfile.defaultCameraDistance * p.distScale;
    orbitRef.current.targetY = activeProfile.targetY;
  };

  const handleToggleRenderStyle = () => {
    const nextPhoto = !usePhotoSculpt;
    setRenderStyle(nextPhoto ? 'photo' : 'model');
    applyPreset('hero', nextPhoto);
  };

  const handleZoom = (delta: number) => {
    orbitRef.current.targetDistance = THREE.MathUtils.clamp(
      orbitRef.current.targetDistance + delta,
      2.1,
      7.2
    );
  };

  const handleReset = () => {
    orbitRef.current.manualOverride = false;
    orbitRef.current.pendulumPhase = 0.4;
    setAutoRotate(true);
    applyPreset('hero');
  };

  const statusText =
    statusLabel ??
    (isLocked
      ? isEn
        ? 'Locked Preview'
        : 'Kilitli Önizleme'
      : isEquipped
        ? isEn
          ? 'Equipped'
          : 'Kuşanılı'
        : isEn
          ? 'Inspecting'
          : 'İnceleniyor');

  const previewIdAttr =
    mode === 'weapon'
      ? weaponId
      : mode === 'outfit'
        ? outfitId
        : mode === 'vehicle'
          ? `v${vehicleVariant}`
          : hunterId;

  return (
    <div
      data-testid="arsenal-3d-preview"
      data-preview-mode={mode}
      data-preview-id={previewIdAttr}
      className={`relative w-full ${className ?? 'h-[230px] sm:h-[268px]'} rounded-[6px] overflow-hidden border border-[#2C343E] bg-[#12161B] select-none`}
    >
      {!webglFailed ? (
        <div
          ref={mountRef}
          className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
          aria-label={isEn ? 'Interactive 3D model preview' : 'Etkileşimli 3D model önizlemesi'}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#12161B] p-6">
          {fallbackImageUrl ? (
            <img
              src={fallbackImageUrl}
              alt={itemName}
              className="max-h-full max-w-full object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.85)]"
            />
          ) : (
            <span className="font-display text-lg font-bold text-[#FFC461]">{itemName}</span>
          )}
        </div>
      )}

      {/* Top-Left Static Telemetry Header (solid dark, zero backdrop-blur, zero pills) */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 max-w-[78%] rounded-[4px] bg-[#15191E]/92 border border-[#2C343E] px-2.5 py-1.5">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em] text-[#F4EFE6] truncate">
          <span className="truncate">{itemName}</span>
          <span className="text-[#5C6673]">·</span>
          <span className={isEquipped ? 'text-[#66D9C3]' : isLocked ? 'text-[#9BA4AE]' : 'text-[#FFC461]'}>
            {statusText}
          </span>
        </div>
        <div className="mt-0.5 text-[10px] font-mono-num tabular-nums text-[#9BA4AE] truncate">
          {itemMetaLine}
        </div>
      </div>

      {/* Top-Right Drag Hint */}
      {!webglFailed && (
        <div className="pointer-events-none absolute top-2.5 right-2.5 hidden sm:block rounded-[4px] bg-[#15191E]/90 border border-[#2C343E] px-2 py-1 text-[10px] font-medium text-[#9BA4AE]">
          {isEn ? 'Drag to rotate · Scroll to zoom' : 'Sürükle döndür · Tekerlek yakınlaştır'}
        </div>
      )}

      {/* Consolidated Bottom Studio Control Bar (solid dark, zero backdrop-blur) */}
      {!webglFailed && (
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-[4px] bg-[#15191E]/94 border border-[#2C343E] px-1.5 py-1">
          {(['hero', 'side', 'front'] as const).map((preset) => {
            const label =
              preset === 'hero'
                ? '3/4'
                : preset === 'side'
                  ? isEn
                    ? 'Side'
                    : 'Yan'
                  : isEn
                    ? 'Front'
                    : 'Ön';
            const active = activePreset === preset;
            return (
              <button
                key={preset}
                type="button"
                data-testid={`arsenal-3d-preset-${preset}`}
                onClick={() => applyPreset(preset)}
                className={`px-2 py-1 rounded-[3px] text-[10px] font-bold uppercase tracking-[0.05em] transition-colors ${
                  active
                    ? 'bg-[#FFC461] text-[#111315]'
                    : 'text-[#C6CDD5] hover:bg-[#20262D] hover:text-[#F4EFE6]'
                }`}
              >
                {label}
              </button>
            );
          })}

          <div className="h-3.5 w-[1px] bg-[#2C343E] mx-0.5" />

          <button
            type="button"
            data-testid="arsenal-3d-toggle-style"
            onClick={handleToggleRenderStyle}
            title={
              usePhotoSculpt
                ? isEn
                  ? 'Switch to full 360° 3D model'
                  : 'Tam 360° 3D modele geç'
                : isEn
                  ? 'Switch to 1:1 original artwork 3D'
                  : 'Birebir orijinal görsel 3D moduna geç'
            }
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-[3px] text-[10px] font-bold uppercase tracking-[0.04em] transition-colors whitespace-nowrap ${
              usePhotoSculpt
                ? 'bg-[#20262D] text-[#66D9C3] border border-[#2F524C]'
                : 'text-[#C6CDD5] hover:bg-[#20262D] hover:text-[#F4EFE6]'
            }`}
          >
            <Layers className="w-3 h-3 shrink-0" />
            <span>
              {usePhotoSculpt
                ? isEn
                  ? 'Original 3D'
                  : 'Orijinal 3D'
                : isEn
                  ? 'Full 360°'
                  : 'Tam 360°'}
            </span>
          </button>

          <div className="h-3.5 w-[1px] bg-[#2C343E] mx-0.5" />

          <button
            type="button"
            data-testid="arsenal-3d-toggle-spin"
            onClick={() => setAutoRotate((prev) => !prev)}
            title={autoRotate ? (isEn ? 'Pause rotation' : 'Döndürmeyi duraklat') : isEn ? 'Auto rotate' : 'Otomatik döndür'}
            className={`p-1 rounded-[3px] transition-colors ${
              autoRotate
                ? 'bg-[#20262D] text-[#66D9C3]'
                : 'text-[#9BA4AE] hover:bg-[#20262D] hover:text-[#F4EFE6]'
            }`}
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            data-testid="arsenal-3d-zoom-in"
            onClick={() => handleZoom(-0.55)}
            title={isEn ? 'Zoom in' : 'Yakınlaştır'}
            className="p-1 rounded-[3px] text-[#9BA4AE] hover:bg-[#20262D] hover:text-[#F4EFE6] transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            data-testid="arsenal-3d-zoom-out"
            onClick={() => handleZoom(0.55)}
            title={isEn ? 'Zoom out' : 'Uzaklaştır'}
            className="p-1 rounded-[3px] text-[#9BA4AE] hover:bg-[#20262D] hover:text-[#F4EFE6] transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            data-testid="arsenal-3d-reset"
            onClick={handleReset}
            title={isEn ? 'Reset camera' : 'Kamerayı sıfırla'}
            className="p-1 rounded-[3px] text-[#9BA4AE] hover:bg-[#20262D] hover:text-[#F4EFE6] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
