import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CustomLabBlueprint, LabEnvironmentId, LiveLabState, ReactionEffect, TargetObjectId } from '../types/lab3d';
import { createLabEnvironmentController } from '../utils/labEnvironments';
import {
  createBeakerGraduationsTexture,
  createBenchTexture,
  createBiohazardBinTexture,
  createFlaskLabelTexture,
  createMeterScreenCanvas,
  createSafetyPosterTexture,
  drawMeterScreen,
} from '../utils/labTextures';

interface Lab3DSceneProps {
  blueprint: CustomLabBlueprint;
  liveState: LiveLabState;
  environmentOverride?: LabEnvironmentId;
  activeTarget: TargetObjectId | null;
  resetCameraTrigger: number;
  onInteract: (id: TargetObjectId) => void;
  onHoverChange?: (label: string | null) => void;
}

interface FlaskRig {
  id: 'flask-0' | 'flask-1' | 'flask-2' | 'flask-3';
  group: THREE.Group;
  homePos: THREE.Vector3;
  liquidMat: THREE.MeshPhysicalMaterial;
  labelMat: THREE.MeshStandardMaterial;
  hoverLift: number;
  pourTimer: number; // > 0 while animating pour sequence
  pourDuration: number;
  firedPourCallback: boolean;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0.05, 3.05, 4.95);
const DEFAULT_TARGET = new THREE.Vector3(0.02, 0.92, -0.35);

const TARGET_BENCH_POS: Record<TargetObjectId, { x: number; z: number; r: number }> = {
  gloves: { x: 2.38, z: 1.05, r: 0.72 },
  'flask-0': { x: -0.78, z: 0.95, r: 0.34 },
  'flask-1': { x: -0.18, z: 0.95, r: 0.34 },
  'flask-2': { x: 0.42, z: 0.95, r: 0.34 },
  'flask-3': { x: 1.02, z: 0.95, r: 0.34 },
  stirrer: { x: -1.78, z: -0.25, r: 0.72 },
  pipette: { x: 0.62, z: -0.95, r: 0.56 },
  beaker: { x: 1.98, z: -0.1, r: 0.46 },
  bin: { x: 2.28, z: -1.18, r: 0.62 },
};

function makeErlenmeyerGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.265, 0.03),
    new THREE.Vector2(0.255, 0.14),
    new THREE.Vector2(0.105, 0.48),
    new THREE.Vector2(0.092, 0.62),
    new THREE.Vector2(0.118, 0.67),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

function makeErlenmeyerLiquidGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.228, 0.02),
    new THREE.Vector2(0.238, 0.12),
    new THREE.Vector2(0.165, 0.30),
    new THREE.Vector2(0.0, 0.30),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function makeBeakerGeo(radius = 0.36, height = 0.78): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(radius, 0.0),
    new THREE.Vector2(radius + 0.015, 0.03),
    new THREE.Vector2(radius + 0.015, height - 0.04),
    new THREE.Vector2(radius + 0.055, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.computeVertexNormals();
  return geo;
}

function buildStylizedHand(skinMat: THREE.MeshStandardMaterial): THREE.Group {
  const hand = new THREE.Group();

  // Wrist / Forearm
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.62, 16), skinMat);
  wrist.rotation.x = Math.PI * 0.46;
  wrist.position.set(0.08, -0.18, 0.38);
  wrist.castShadow = true;
  hand.add(wrist);

  // Palm
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.36), skinMat);
  palm.position.set(0, 0, 0.02);
  palm.rotation.z = -0.18;
  palm.castShadow = true;
  hand.add(palm);

  // 4 Fingers slightly curled forward like reaching toward the flasks
  const fingerConfigs = [
    { x: -0.11, z: -0.18, len: 0.24, rotY: 0.18 },
    { x: -0.035, z: -0.20, len: 0.28, rotY: 0.05 },
    { x: 0.045, z: -0.19, len: 0.26, rotY: -0.06 },
    { x: 0.12, z: -0.16, len: 0.21, rotY: -0.18 },
  ];
  fingerConfigs.forEach((f) => {
    const fGroup = new THREE.Group();
    fGroup.position.set(f.x, 0.01, f.z);
    fGroup.rotation.y = f.rotY;
    const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, f.len * 0.55, 6, 12), skinMat);
    seg1.rotation.x = Math.PI * 0.42;
    seg1.position.set(0, 0.03, -f.len * 0.24);
    fGroup.add(seg1);
    const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, f.len * 0.42, 6, 12), skinMat);
    seg2.rotation.x = Math.PI * 0.56;
    seg2.position.set(0, 0.01, -f.len * 0.6);
    fGroup.add(seg2);
    hand.add(fGroup);
  });

  // Thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.19, 6, 12), skinMat);
  thumb.position.set(-0.2, 0.02, -0.02);
  thumb.rotation.z = 0.68;
  thumb.rotation.x = 0.48;
  hand.add(thumb);

  return hand;
}

export function Lab3DScene({
  blueprint,
  liveState,
  environmentOverride,
  activeTarget,
  resetCameraTrigger,
  onInteract,
  onHoverChange,
}: Lab3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const blueprintRef = useRef(blueprint);
  const liveStateRef = useRef(liveState);
  const activeTargetRef = useRef(activeTarget);
  const envOverrideRef = useRef<LabEnvironmentId>(environmentOverride || blueprint.environment || 'indoor_lab');
  const onInteractRef = useRef(onInteract);
  const onHoverRef = useRef(onHoverChange);

  blueprintRef.current = blueprint;
  liveStateRef.current = liveState;
  activeTargetRef.current = activeTarget;
  envOverrideRef.current = environmentOverride || blueprint.environment || 'indoor_lab';
  onInteractRef.current = onInteract;
  onHoverRef.current = onHoverChange;

  const sceneApiRef = useRef<{
    applyBlueprint: (bp: CustomLabBlueprint) => void;
    updateLive: (state: LiveLabState, bp: CustomLabBlueprint) => void;
    setEnvironment: (envId: LabEnvironmentId) => void;
    resetCamera: () => void;
    triggerObjectAnim: (id: TargetObjectId) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Renderer setup + software GL detection for crisp cross-hardware rendering
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.25 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Scene + bright crisp lab environment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#c3ced6');
    scene.fog = new THREE.Fog('#c3ced6', 11, 22);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Camera + OrbitControls
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 40);
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.6;
    controls.maxDistance = 7.4;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minAzimuthAngle = -Math.PI * 0.28;
    controls.maxAzimuthAngle = Math.PI * 0.28;
    controls.enablePan = false;
    controls.update();

    // Studio 3-point wet-lab lighting
    const hemiLight = new THREE.HemisphereLight('#f0f9ff', '#7c8b99', 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fffbf5', 1.85);
    keyLight.position.set(2.4, 6.2, 4.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -4.8;
      keyLight.shadow.camera.right = 4.8;
      keyLight.shadow.camera.top = 4.2;
      keyLight.shadow.camera.bottom = -4.2;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#bae6fd', 0.65);
    rimLight.position.set(-4.5, 3.8, -2.5);
    scene.add(rimLight);

    // Track disposable resources
    const dynamicTextures: THREE.Texture[] = [];
    const registerDynamicTex = (t: THREE.Texture) => {
      dynamicTextures.push(t);
      return t;
    };
    const clearDynamicTextures = () => {
      while (dynamicTextures.length > 0) {
        dynamicTextures.pop()?.dispose();
      }
    };

    // Room & Workbench Materials
    const benchMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.48,
      metalness: 0.08,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: blueprint.wallTint || '#c8d1d9',
      roughness: 0.72,
      metalness: 0.04,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.18,
      metalness: 0.92,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.45,
      metalness: 0.45,
    });
    const whitePlasticMat = new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      roughness: 0.32,
      metalness: 0.06,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#e0f2fe',
      roughness: 0.08,
      metalness: 0.0,
      transparent: true,
      opacity: 0.34,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Workbench countertop & backsplash wall
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.24, 3.9), benchMat);
    benchTop.position.set(0, -0.12, 0.15);
    benchTop.receiveShadow = true;
    scene.add(benchTop);

    const benchLip = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.09, 0.08), darkMetalMat);
    benchLip.position.set(0, -0.22, 2.1);
    scene.add(benchLip);

    const underBench = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 2.2, 3.5),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 })
    );
    underBench.position.set(0, -1.34, 0.15);
    scene.add(underBench);

    // Subtle bench surface divider seam line
    const seamLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.008, 3.9),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 })
    );
    seamLine.position.set(-1.12, 0.002, 0.15);
    scene.add(seamLine);

    // Group indoor room shell so outdoor/space/underwater/underground/lava biomes reveal full 3D worlds
    const indoorGroup = new THREE.Group();
    scene.add(indoorGroup);

    // Backsplash + upper wall + horizontal brushed steel rail
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 5.2, 0.2), wallMat);
    backWall.position.set(0, 2.2, -1.8);
    backWall.receiveShadow = true;
    indoorGroup.add(backWall);

    const railUpper = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.09, 0.08), darkMetalMat);
    railUpper.position.set(0, 1.48, -1.68);
    indoorGroup.add(railUpper);

    const railLower = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.06, 0.06), darkMetalMat);
    railLower.position.set(0, 0.04, -1.68);
    indoorGroup.add(railLower);

    // Vertical wall panel seam on right matching screenshot
    const wallSeam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 5.2, 0.04), darkMetalMat);
    wallSeam.position.set(2.45, 2.2, -1.68);
    indoorGroup.add(wallSeam);

    const envController = createLabEnvironmentController({
      scene,
      hemiLight,
      keyLight,
      rimLight,
      indoorGroup,
    });

    // Safety Poster on Back Left Wall
    const posterMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 });
    const posterMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), posterMat);
    posterMesh.position.set(-1.45, 2.02, -1.68);
    scene.add(posterMesh);

    // Domain-specific decorative science prop (top-left/right wall/bench accent)
    const domainPropGroup = new THREE.Group();
    domainPropGroup.position.set(-3.05, 1.32, -1.15);
    scene.add(domainPropGroup);
    let dnaGroup: THREE.Group | null = null;
    let planetGroup: THREE.Group | null = null;
    let miniPendulumPivot: THREE.Group | null = null;

    const rebuildDomainProp = (domain: CustomLabBlueprint['domain']) => {
      domainPropGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else if (obj.material !== whitePlasticMat && obj.material !== chromeMat && obj.material !== darkMetalMat) {
            obj.material?.dispose();
          }
        }
      });
      while (domainPropGroup.children.length > 0) {
        const child = domainPropGroup.children[0];
        domainPropGroup.remove(child);
      }
      dnaGroup = null;
      planetGroup = null;
      miniPendulumPivot = null;

      if (domain === 'biology') {
        dnaGroup = new THREE.Group();
        const matA = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 });
        const matB = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35 });
        for (let i = 0; i < 12; i++) {
          const y = (i - 5.5) * 0.11;
          const a = i * 0.58;
          const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matA);
          s1.position.set(Math.cos(a) * 0.2, y, Math.sin(a) * 0.2);
          const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matB);
          s2.position.set(-Math.cos(a) * 0.2, y, -Math.sin(a) * 0.2);
          const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8), whitePlasticMat);
          rung.position.y = y;
          rung.rotation.z = Math.PI / 2;
          rung.rotation.y = -a;
          dnaGroup.add(s1, s2, rung);
        }
        domainPropGroup.add(dnaGroup);
      } else if (domain === 'astronomy') {
        planetGroup = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 20, 20),
          new THREE.MeshStandardMaterial({ color: '#6366f1', emissive: '#312e81', emissiveIntensity: 0.4, roughness: 0.4 })
        );
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.42, 0.035, 10, 32),
          new THREE.MeshStandardMaterial({ color: '#c4b5fd', roughness: 0.3 })
        );
        ring.rotation.x = Math.PI * 0.38;
        planetGroup.add(core, ring);
        domainPropGroup.add(planetGroup);
      } else if (domain === 'physics') {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.06), chromeMat);
        frame.position.y = 0.55;
        domainPropGroup.add(frame);
        miniPendulumPivot = new THREE.Group();
        miniPendulumPivot.position.y = 0.55;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 8), chromeMat);
        rod.position.y = -0.36;
        const bob = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 16, 16),
          new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.7, roughness: 0.2 })
        );
        bob.position.y = -0.72;
        miniPendulumPivot.add(rod, bob);
        domainPropGroup.add(miniPendulumPivot);
      } else {
        // Chemistry reagent rack accent
        const rack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.22), darkMetalMat);
        rack.position.y = -1.25;
        domainPropGroup.add(rack);
        ['#ef4444', '#38bdf8', '#22c55e', '#a855f7'].forEach((c, idx) => {
          const tube = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.04, 0.45, 12),
            new THREE.MeshStandardMaterial({ color: c, roughness: 0.2 })
          );
          tube.position.set(-0.2 + idx * 0.135, -1.0, 0);
          domainPropGroup.add(tube);
        });
      }
    };

    // Clickable raycast registry
    const clickableMeshes: THREE.Object3D[] = [];
    const registerClickable = (obj: THREE.Object3D, id: TargetObjectId, label: string) => {
      obj.userData.targetId = id;
      obj.userData.label = label;
      clickableMeshes.push(obj);
    };

    // =====================================================
    // 1. MAGNETIC STIRRER + RETORT STAND + REACTION BEAKER
    // =====================================================
    const stirrerGroup = new THREE.Group();
    stirrerGroup.position.set(-1.78, 0, -0.25);
    scene.add(stirrerGroup);

    const stirrerBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.95), whitePlasticMat);
    stirrerBody.position.y = 0.12;
    stirrerBody.castShadow = true;
    stirrerBody.receiveShadow = true;
    stirrerGroup.add(stirrerBody);

    const stirrerFace = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.04), darkMetalMat);
    stirrerFace.position.set(0, 0.11, 0.47);
    stirrerGroup.add(stirrerFace);

    const hotplateDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.49, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: '#d4dbe0', roughness: 0.25, metalness: 0.65 })
    );
    hotplateDisc.position.y = 0.28;
    hotplateDisc.castShadow = true;
    stirrerGroup.add(hotplateDisc);

    const stirrerKnob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.072, 0.08, 20),
      whitePlasticMat
    );
    stirrerKnob.rotation.x = Math.PI / 2;
    stirrerKnob.position.set(-0.26, 0.11, 0.51);
    stirrerGroup.add(stirrerKnob);

    const stirrerLedMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      emissive: '#22c55e',
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    const stirrerLed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), stirrerLedMat);
    stirrerLed.position.set(0.28, 0.12, 0.495);
    stirrerGroup.add(stirrerLed);

    registerClickable(stirrerBody, 'stirrer', 'Magnetic Stirrer Hotplate');
    registerClickable(hotplateDisc, 'stirrer', 'Magnetic Stirrer Hotplate');
    registerClickable(stirrerKnob, 'stirrer', 'Magnetic Stirrer Hotplate');

    // Retort stand chrome pole + dual probe clamp arm
    const retortRod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.72, 16), chromeMat);
    retortRod.position.set(-0.18, 1.05, -0.34);
    retortRod.castShadow = true;
    stirrerGroup.add(retortRod);

    const clampBlock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.48), chromeMat);
    clampBlock.position.set(-0.08, 1.32, -0.14);
    stirrerGroup.add(clampBlock);

    const probeArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.18), whitePlasticMat);
    probeArm.position.set(0.02, 1.18, 0.02);
    stirrerGroup.add(probeArm);

    // Dual sensor probes dipping into the beaker
    [-0.06, 0.08].forEach((px) => {
      const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.88, 14), darkMetalMat);
      probe.position.set(px, 0.82, 0.04);
      stirrerGroup.add(probe);
    });

    // Reaction Beaker liquid & shell
    const beakerLiquidMat = new THREE.MeshPhysicalMaterial({
      color: blueprint.beakerLiquidColor || '#67c7f5',
      roughness: 0.15,
      metalness: 0.0,
      transparent: true,
      opacity: 0.82,
    });
    const beakerLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.338, 0.338, 1, 32), beakerLiquidMat);
    beakerLiquid.position.set(0, 0.35, 0);
    beakerLiquid.renderOrder = 2;
    stirrerGroup.add(beakerLiquid);

    // Spinning magnetic stir bar at bottom of reaction beaker
    const stirBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.22, 6, 12), whitePlasticMat);
    stirBar.rotation.z = Math.PI / 2;
    stirBar.position.set(0, 0.37, 0);
    stirBar.renderOrder = 3;
    stirrerGroup.add(stirBar);

    const reactionBeakerGeo = makeBeakerGeo(0.37, 0.78);
    const reactionBeakerMesh = new THREE.Mesh(reactionBeakerGeo, glassMat);
    reactionBeakerMesh.position.set(0, 0.32, 0);
    reactionBeakerMesh.renderOrder = 5;
    stirrerGroup.add(reactionBeakerMesh);

    // Reaction Particles (InstancedMesh inside beaker!)
    const PARTICLE_COUNT = 56;
    const particleGeo = new THREE.SphereGeometry(0.036, 10, 10);
    const particleMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.2,
      transparent: true,
      opacity: 0.82,
      emissive: '#38bdf8',
      emissiveIntensity: 0.25,
    });
    const particles = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
    particles.position.set(0, 0.35, 0);
    particles.renderOrder = 4;
    stirrerGroup.add(particles);

    const particleState = Array.from({ length: PARTICLE_COUNT }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.05 + Math.random() * 0.24,
      y: Math.random() * 0.9,
      speed: 0.4 + Math.random() * 0.9,
      size: 0.4 + Math.random() * 0.9,
    }));

    // Pour stream cylinder (visible when a flask tilts above beaker)
    const pourStreamMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.85,
      roughness: 0.1,
    });
    const pourStream = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.85, 10), pourStreamMat);
    pourStream.position.set(-1.78, 1.38, -0.25);
    pourStream.visible = false;
    scene.add(pourStream);

    // =====================================================
    // 2. DIGITAL PH / TELEMETRY METER
    // =====================================================
    const meterGroup = new THREE.Group();
    meterGroup.position.set(-0.76, 0, -0.35);
    scene.add(meterGroup);

    const meterBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.96), whitePlasticMat);
    meterBase.position.y = 0.11;
    meterBase.rotation.x = 0.24;
    meterBase.castShadow = true;
    meterGroup.add(meterBase);

    const { canvas: meterCanvas, texture: meterTexture } = createMeterScreenCanvas();
    const meterScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.5),
      new THREE.MeshBasicMaterial({ map: meterTexture })
    );
    meterScreen.position.set(0, 0.235, -0.02);
    meterScreen.rotation.x = -Math.PI / 2 + 0.24;
    meterGroup.add(meterScreen);

    const meterBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.02, 0.08),
      darkMetalMat
    );
    meterBadge.position.set(0, 0.155, 0.34);
    meterBadge.rotation.x = 0.24;
    meterGroup.add(meterBadge);

    // =====================================================
    // 3. FOUR CLICKABLE ERLENMEYER FLASKS (FRONT CENTER)
    // =====================================================
    const flaskGlassGeo = makeErlenmeyerGeo();
    const flaskLiqGeo = makeErlenmeyerLiquidGeo();
    const flaskLabelGeo = new THREE.CylinderGeometry(0.145, 0.228, 0.25, 28, 1, true, -Math.PI * 0.72, Math.PI * 1.44);

    const flasks: FlaskRig[] = [];
    const flaskPositions = [-0.78, -0.18, 0.42, 1.02];

    (['flask-0', 'flask-1', 'flask-2', 'flask-3'] as const).forEach((fid, idx) => {
      const fGroup = new THREE.Group();
      const home = new THREE.Vector3(flaskPositions[idx], 0, 0.95);
      fGroup.position.copy(home);
      scene.add(fGroup);

      const liqMat = new THREE.MeshPhysicalMaterial({
        color: blueprint.flasks[idx]?.liquidColor || '#ef4444',
        roughness: 0.12,
        transparent: true,
        opacity: 0.86,
      });
      const liqMesh = new THREE.Mesh(flaskLiqGeo, liqMat);
      liqMesh.renderOrder = 2;
      fGroup.add(liqMesh);

      const glassMesh = new THREE.Mesh(flaskGlassGeo, glassMat);
      glassMesh.renderOrder = 4;
      fGroup.add(glassMesh);

      const lblMat = new THREE.MeshStandardMaterial({
        transparent: true,
        roughness: 0.5,
        side: THREE.FrontSide,
      });
      const lblMesh = new THREE.Mesh(flaskLabelGeo, lblMat);
      lblMesh.position.y = 0.23;
      lblMesh.rotation.y = Math.PI;
      lblMesh.renderOrder = 5;
      fGroup.add(lblMesh);

      // Subtle invisible cylinder hitbox for snappy clicking
      const hitbox = new THREE.Mesh(
        new THREE.CylinderGeometry(0.27, 0.28, 0.7, 14),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 0.35;
      fGroup.add(hitbox);

      registerClickable(hitbox, fid, blueprint.flasks[idx]?.label || `Flask ${idx + 1}`);

      flasks.push({
        id: fid,
        group: fGroup,
        homePos: home,
        liquidMat: liqMat,
        labelMat: lblMat,
        hoverLift: 0,
        pourTimer: 0,
        pourDuration: 1.45,
        firedPourCallback: false,
      });
    });

    // =====================================================
    // 4. WALL-MOUNTED MICROPIPETTE + BLUE TIP RACK
    // =====================================================
    const pipetteMount = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.08), whitePlasticMat);
    pipetteMount.position.set(0.62, 1.98, -1.66);
    scene.add(pipetteMount);

    const pipetteGroup = new THREE.Group();
    const pipetteHome = new THREE.Vector3(0.62, 1.92, -1.52);
    pipetteGroup.position.copy(pipetteHome);
    scene.add(pipetteGroup);

    const pipBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.65, 16), whitePlasticMat);
    pipetteGroup.add(pipBody);
    const pipGrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), darkMetalMat);
    pipGrip.position.set(0, 0.06, 0.03);
    pipetteGroup.add(pipGrip);
    const pipPlunger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.042, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35 })
    );
    pipPlunger.position.set(0, 0.38, 0);
    pipetteGroup.add(pipPlunger);
    const pipTip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.008, 0.38, 12), darkMetalMat);
    pipTip.position.set(0, -0.49, 0);
    pipetteGroup.add(pipTip);

    const pipHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.05, 0.32),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    pipetteGroup.add(pipHitbox);
    registerClickable(pipHitbox, 'pipette', 'Micropipette');

    // Blue pipette tip rack below on the bench
    const tipRack = new THREE.Group();
    tipRack.position.set(0.62, 0, -0.82);
    scene.add(tipRack);
    const rackBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.34), darkMetalMat);
    rackBase.position.y = 0.09;
    rackBase.castShadow = true;
    tipRack.add(rackBase);
    const rackTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.08, 0.3),
      new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.35 })
    );
    rackTop.position.y = 0.21;
    tipRack.add(rackTop);

    // =====================================================
    // 5. RED BIOHAZARD WASTE BIN (BACK RIGHT)
    // =====================================================
    const binGroup = new THREE.Group();
    binGroup.position.set(2.28, 0, -1.18);
    scene.add(binGroup);

    const binTex = registerDynamicTex(createBiohazardBinTexture(maxAniso));
    const binFrontMat = new THREE.MeshStandardMaterial({ map: binTex, roughness: 0.42 });
    const binSideMat = new THREE.MeshStandardMaterial({ color: '#c81e1e', roughness: 0.42 });
    const binBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.06, 0.72), [
      binSideMat, binSideMat, binSideMat, binSideMat, binFrontMat, binSideMat,
    ]);
    binBody.position.y = 0.53;
    binBody.castShadow = true;
    binBody.receiveShadow = true;
    binGroup.add(binBody);

    const binLidPivot = new THREE.Group();
    binLidPivot.position.set(0, 1.06, -0.34);
    const binLid = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.12, 0.78), whitePlasticMat);
    binLid.position.set(0, 0.05, 0.34);
    binLid.castShadow = true;
    binLidPivot.add(binLid);
    binGroup.add(binLidPivot);

    registerClickable(binBody, 'bin', 'Biohazard Waste Bin');
    registerClickable(binLid, 'bin', 'Biohazard Waste Bin');

    // =====================================================
    // 6. SPARE GRADUATED BEAKER (RIGHT BENCH)
    // =====================================================
    const spareBeakerGroup = new THREE.Group();
    spareBeakerGroup.position.set(1.98, 0, -0.1);
    scene.add(spareBeakerGroup);

    const spareBeakerMesh = new THREE.Mesh(makeBeakerGeo(0.32, 0.68), glassMat);
    spareBeakerMesh.renderOrder = 4;
    spareBeakerGroup.add(spareBeakerMesh);

    const gradTex = createBeakerGraduationsTexture(maxAniso);
    const gradMat = new THREE.MeshBasicMaterial({ map: gradTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const gradMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.338, 0.338, 0.52, 28, 1, true), gradMat);
    gradMesh.position.y = 0.3;
    gradMesh.rotation.y = Math.PI * 0.2;
    gradMesh.renderOrder = 5;
    spareBeakerGroup.add(gradMesh);

    const spareHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 0.7, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    spareHit.position.y = 0.35;
    spareBeakerGroup.add(spareHit);
    registerClickable(spareHit, 'beaker', 'Spare Graduated Beaker');

    // =====================================================
    // 7. MINT-GREEN NITRILE GLOVE BOX + BLUE GLOVES (FRONT RIGHT)
    // =====================================================
    const gloveBoxGroup = new THREE.Group();
    gloveBoxGroup.position.set(2.38, 0, 0.92);
    gloveBoxGroup.rotation.y = -0.12;
    scene.add(gloveBoxGroup);

    const gloveBoxMat = new THREE.MeshStandardMaterial({ color: '#34d399', roughness: 0.48 });
    const gloveBox = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.28, 0.54), gloveBoxMat);
    gloveBox.position.y = 0.14;
    gloveBox.castShadow = true;
    gloveBoxGroup.add(gloveBox);

    const boxSlot = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.02, 0.22), new THREE.MeshStandardMaterial({ color: '#059669' }));
    boxSlot.position.y = 0.282;
    gloveBoxGroup.add(boxSlot);

    const blueGloveMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.4, metalness: 0.02 });
    const pulledGlove = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.32), blueGloveMat);
    pulledGlove.position.set(0.06, 0.3, 0.12);
    pulledGlove.rotation.x = 0.3;
    gloveBoxGroup.add(pulledGlove);

    // Flat spare blue glove sitting in front of the box (disappears once user equips gloves!)
    const flatGloveGroup = new THREE.Group();
    flatGloveGroup.position.set(2.32, 0.02, 1.56);
    flatGloveGroup.rotation.y = -0.18;
    const flatPalm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.24), blueGloveMat);
    flatGloveGroup.add(flatPalm);
    [-0.18, -0.06, 0.06, 0.18].forEach((fz, i) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.24 - Math.abs(i - 1.5) * 0.03, 0.022, 0.042), blueGloveMat);
      f.position.set(-0.24, 0, fz * 0.6);
      flatGloveGroup.add(f);
    });
    scene.add(flatGloveGroup);

    registerClickable(gloveBox, 'gloves', 'Nitrile Glove Box');
    registerClickable(pulledGlove, 'gloves', 'Nitrile Glove Box');
    registerClickable(flatPalm, 'gloves', 'Blue Nitrile Gloves');

    // =====================================================
    // 8. FOREGROUND ARTICULATED 3D HAND
    // =====================================================
    const handMat = new THREE.MeshStandardMaterial({ color: '#e0a287', roughness: 0.62, metalness: 0.02 });
    const handGroup = buildStylizedHand(handMat);
    const handRestPos = new THREE.Vector3(0.92, 0.32, 2.38);
    handGroup.position.copy(handRestPos);
    scene.add(handGroup);

    // =====================================================
    // 9. ACTIVE STEP TARGET HALO RING
    // =====================================================
    const targetHaloMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const targetHalo = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.0, 36), targetHaloMat);
    targetHalo.rotation.x = -Math.PI / 2;
    targetHalo.position.set(2.38, 0.015, 1.05);
    scene.add(targetHalo);

    // State variables for smooth animation
    let liquidHeightCurrent = 0.35;
    let liquidHeightTarget = 0.35;
    const liquidColorCurrent = new THREE.Color(blueprint.beakerLiquidColor || '#67c7f5');
    const liquidColorTarget = new THREE.Color(blueprint.beakerLiquidColor || '#67c7f5');
    let pointerNdcX = 0;
    let pointerNdcY = 0;
    let handReachTimer = 0;
    let pipetteAnimTimer = 0;
    let binAnimTimer = 0;
    let camResetLerp = false;
    let hoveredTarget: TargetObjectId | null = null;
    const benchTexRef: { tex: THREE.CanvasTexture | null } = { tex: null };

    // Apply blueprint function (swaps poster, flask labels/colors, bench tint, wall tint, domain prop)
    const applyBlueprint = (bp: CustomLabBlueprint) => {
      clearDynamicTextures();

      // Wall & bench tint
      wallMat.color.set(bp.wallTint || '#c8d1d9');
      scene.background = new THREE.Color(bp.wallTint || '#c3ced6');
      if (scene.fog instanceof THREE.Fog) scene.fog.color.set(bp.wallTint || '#c3ced6');

      if (benchTexRef.tex) benchTexRef.tex.dispose();
      benchTexRef.tex = createBenchTexture(bp.benchTint || '#9aaab5', maxAniso);
      benchMat.map = benchTexRef.tex;
      benchMat.needsUpdate = true;

      // Safety poster
      const posterTex = registerDynamicTex(
        createSafetyPosterTexture(bp.safetyPosterTitle, bp.safetyPosterType, bp.safetyPosterColor, maxAniso)
      );
      posterMat.map = posterTex;
      posterMat.needsUpdate = true;

      // Re-create biohazard texture
      const newBinTex = registerDynamicTex(createBiohazardBinTexture(maxAniso));
      binFrontMat.map = newBinTex;
      binFrontMat.needsUpdate = true;

      // 4 Flasks
      flasks.forEach((rig, idx) => {
        const data = bp.flasks[idx];
        if (!data) return;
        rig.liquidMat.color.set(data.liquidColor);
        const fTex = registerDynamicTex(
          createFlaskLabelTexture(data.formula, data.label, data.hazardType, maxAniso)
        );
        rig.labelMat.map = fTex;
        rig.labelMat.needsUpdate = true;
        rig.group.children.forEach((c) => {
          if (c.userData.targetId === rig.id) c.userData.label = `${data.label} (${data.formula})`;
        });
      });

      rebuildDomainProp(bp.domain);
    };

    const updateLive = (state: LiveLabState, bp: CustomLabBlueprint) => {
      // Hand glove swap!
      if (state.glovesOn) {
        handMat.color.set('#2563eb');
        handMat.roughness = 0.34;
        flatGloveGroup.visible = false;
      } else {
        handMat.color.set('#e0a287');
        handMat.roughness = 0.62;
        flatGloveGroup.visible = true;
      }

      // Stirrer LED
      stirrerLedMat.emissiveIntensity = state.stirrerOn ? 1.8 : 0;
      stirrerLedMat.color.set(state.stirrerOn ? '#4ade80' : '#64748b');

      // Liquid target height & color
      liquidHeightTarget = Math.min(0.68, Math.max(0.14, (state.liquidVolumeMl / 220) * 0.66));
      liquidColorTarget.set(state.liquidColor);

      // Update live digital meter LCD screen
      drawMeterScreen(meterCanvas, meterTexture, {
        meterLabel: bp.meterLabel,
        meterValue: state.meterValue,
        meterUnit: bp.meterUnit,
        secondaryLabel: bp.meterSecondaryLabel,
        secondaryValue: bp.meterSecondaryInitial,
        tertiaryLabel: bp.meterTertiaryLabel,
        tertiaryValue: state.addedVolumeMl,
        tertiaryUnit: bp.meterTertiaryUnit,
        stirrerOn: state.stirrerOn,
      });

      // Particle color by effect
      const effect: ReactionEffect = state.activeEffect;
      if (effect === 'spark') {
        particleMat.color.set('#fde047');
        particleMat.emissive.set('#f59e0b');
        particleMat.emissiveIntensity = 1.6;
      } else if (effect === 'glow') {
        particleMat.color.set('#67e8f9');
        particleMat.emissive.set('#22d3ee');
        particleMat.emissiveIntensity = 1.4;
      } else if (effect === 'foam') {
        particleMat.color.set('#f8fafc');
        particleMat.emissive.set('#e2e8f0');
        particleMat.emissiveIntensity = 0.3;
      } else {
        particleMat.color.set('#f1f5f9');
        particleMat.emissive.set('#bae6fd');
        particleMat.emissiveIntensity = 0.25;
      }
    };

    const triggerObjectAnim = (id: TargetObjectId) => {
      handReachTimer = 0.5;
      if (id.startsWith('flask-')) {
        const rig = flasks.find((f) => f.id === id);
        if (rig && rig.pourTimer <= 0) {
          rig.pourTimer = rig.pourDuration;
          rig.firedPourCallback = false;
        }
      } else if (id === 'pipette') {
        pipetteAnimTimer = 1.35;
      } else if (id === 'bin') {
        binAnimTimer = 1.1;
      }
    };

    envController.setEnvironment(envOverrideRef.current, blueprint.wallTint || '#c8d1d9');
    applyBlueprint(blueprint);
    updateLive(liveState, blueprint);

    sceneApiRef.current = {
      applyBlueprint,
      updateLive,
      setEnvironment: (envId: LabEnvironmentId) => {
        envController.setEnvironment(envId, blueprintRef.current.wallTint || '#c8d1d9');
      },
      resetCamera: () => {
        camResetLerp = true;
      },
      triggerObjectAnim,
    };

    // Raycasting & Pointer Events
    const raycaster = new THREE.Raycaster();
    const pointerVec = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverLabel: string | null = null;

    const getHit = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerVec.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerVec.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerVec, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      return hits.length > 0 ? hits[0].object : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const hit = getHit(e.clientX, e.clientY);
      if (hit && hit.userData.targetId) {
        hoveredTarget = hit.userData.targetId as TargetObjectId;
        renderer.domElement.style.cursor = 'pointer';
        const lbl = String(hit.userData.label || '');
        if (lbl !== lastHoverLabel) {
          lastHoverLabel = lbl;
          onHoverRef.current?.(lbl);
        }
      } else {
        hoveredTarget = null;
        renderer.domElement.style.cursor = 'grab';
        if (lastHoverLabel !== null) {
          lastHoverLabel = null;
          onHoverRef.current?.(null);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 7) return; // user was dragging OrbitControls
      const hit = getHit(e.clientX, e.clientY);
      if (!hit || !hit.userData.targetId) return;
      const tid = hit.userData.targetId as TargetObjectId;

      // For flasks, only play pour animation once gloves are equipped
      if (tid.startsWith('flask-')) {
        if (liveStateRef.current.glovesOn) {
          triggerObjectAnim(tid);
        } else {
          onInteractRef.current(tid);
        }
      } else {
        triggerObjectAnim(tid);
        onInteractRef.current(tid);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver
    const resizeObs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width || window.innerWidth;
        const h = entry.contentRect.height || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObs.observe(container);

    // Pre-allocated animation helpers
    const dummy = new THREE.Object3D();
    const pourPeakPos = new THREE.Vector3(-1.35, 1.88, -0.22);
    const pipPeakPos = new THREE.Vector3(-1.74, 1.72, -0.24);
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      // Gentle camera reset lerp
      if (camResetLerp) {
        camera.position.lerp(DEFAULT_CAM_POS, 0.12);
        controls.target.lerp(DEFAULT_TARGET, 0.12);
        if (camera.position.distanceTo(DEFAULT_CAM_POS) < 0.03) {
          camResetLerp = false;
        }
      }
      controls.update();

      // Smooth reaction beaker liquid height + color lerp
      liquidHeightCurrent += (liquidHeightTarget - liquidHeightCurrent) * Math.min(1, dt * 4.5);
      beakerLiquid.scale.y = liquidHeightCurrent;
      beakerLiquid.position.y = 0.34 + liquidHeightCurrent * 0.5;
      liquidColorCurrent.lerp(liquidColorTarget, Math.min(1, dt * 3.5));
      beakerLiquidMat.color.copy(liquidColorCurrent);

      // Update live 3D biome/environment animations
      envController.update(t, dt);

      // Magnetic stir bar spin
      if (liveStateRef.current.stirrerOn) {
        stirBar.rotation.y += dt * 16;
      }

      // Domain prop ambient animation
      if (dnaGroup) dnaGroup.rotation.y += dt * 0.8;
      if (planetGroup) {
        planetGroup.rotation.y += dt * 0.5;
        planetGroup.position.y = Math.sin(t * 1.4) * 0.05;
      }
      if (miniPendulumPivot) {
        miniPendulumPivot.rotation.z = Math.sin(t * 2.2) * 0.42;
      }

      // Active target halo pulse
      const tId = activeTargetRef.current;
      if (tId && TARGET_BENCH_POS[tId]) {
        const cfg = TARGET_BENCH_POS[tId];
        targetHalo.visible = true;
        targetHalo.position.set(cfg.x, tId === 'pipette' ? 0.04 : 0.015, cfg.z);
        const pulse = 1 + Math.sin(t * 4.2) * 0.08;
        targetHalo.scale.setScalar(cfg.r * pulse);
        targetHaloMat.opacity = 0.45 + Math.sin(t * 4.2) * 0.25;
      } else {
        targetHalo.visible = false;
      }

      // Pouring flask animations + hover lift
      let anyPouring = false;
      flasks.forEach((rig) => {
        const isHov = hoveredTarget === rig.id;
        rig.hoverLift += ((isHov ? 0.09 : 0) - rig.hoverLift) * Math.min(1, dt * 12);

        if (rig.pourTimer > 0) {
          rig.pourTimer = Math.max(0, rig.pourTimer - dt);
          const p = 1 - rig.pourTimer / rig.pourDuration; // 0 -> 1

          if (p < 0.3) {
            const k = p / 0.3;
            rig.group.position.lerpVectors(rig.homePos, pourPeakPos, k * k * (3 - 2 * k));
            rig.group.rotation.z = 0;
          } else if (p < 0.72) {
            const k = (p - 0.3) / 0.42;
            rig.group.position.copy(pourPeakPos);
            rig.group.rotation.z = Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5) * 1.9;
            anyPouring = true;
            pourStream.visible = true;
            pourStreamMat.color.copy(rig.liquidMat.color);
            pourStream.position.set(-1.76, 1.32, -0.24);
            pourStream.scale.set(1, 1 + Math.sin(t * 25) * 0.08, 1);
            if (!rig.firedPourCallback && p > 0.46) {
              rig.firedPourCallback = true;
              onInteractRef.current(rig.id);
            }
          } else {
            const k = (p - 0.72) / 0.28;
            rig.group.position.lerpVectors(pourPeakPos, rig.homePos, k * k * (3 - 2 * k));
            rig.group.rotation.z = (1 - k) * 1.9;
          }
        } else {
          rig.group.position.x = rig.homePos.x;
          rig.group.position.y = rig.homePos.y + rig.hoverLift;
          rig.group.position.z = rig.homePos.z;
          rig.group.rotation.z = 0;
        }
      });
      if (!anyPouring && pipetteAnimTimer <= 0) {
        pourStream.visible = false;
      }

      // Micropipette animation
      if (pipetteAnimTimer > 0) {
        pipetteAnimTimer = Math.max(0, pipetteAnimTimer - dt);
        const p = 1 - pipetteAnimTimer / 1.35;
        if (p < 0.35) {
          pipetteGroup.position.lerpVectors(pipetteHome, pipPeakPos, p / 0.35);
        } else if (p < 0.65) {
          pipetteGroup.position.copy(pipPeakPos);
          pourStream.visible = true;
          pourStreamMat.color.set('#38bdf8');
          pourStream.position.set(-1.74, 1.05, -0.24);
          pourStream.scale.set(0.35, 0.45, 0.35);
        } else {
          pourStream.scale.set(1, 1, 1);
          pipetteGroup.position.lerpVectors(pipPeakPos, pipetteHome, (p - 0.65) / 0.35);
        }
      } else {
        pipetteGroup.position.lerp(pipetteHome, 0.14);
      }

      // Biohazard bin lid pop animation
      if (binAnimTimer > 0) {
        binAnimTimer = Math.max(0, binAnimTimer - dt);
        const p = Math.sin((binAnimTimer / 1.1) * Math.PI);
        binLidPivot.rotation.x = -p * 1.1;
      } else {
        binLidPivot.rotation.x *= 0.85;
      }

      // Reaction particles update (InstancedMesh)
      const effect = liveStateRef.current.activeEffect;
      const showParticles = effect !== 'none' || liveStateRef.current.stirrerOn;
      particles.visible = showParticles;
      if (showParticles) {
        const effSpeed = effect === 'spark' ? 2.4 : effect === 'steam' ? 0.9 : effect === 'foam' ? 1.15 : 0.7;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const ps = particleState[i];
          ps.y += dt * ps.speed * effSpeed;
          if (liveStateRef.current.stirrerOn) ps.angle += dt * 4.5;
          const maxH = effect === 'steam' ? 1.25 : effect === 'foam' ? liquidHeightCurrent + 0.32 : liquidHeightCurrent;
          if (ps.y > maxH) {
            ps.y = effect === 'foam' ? liquidHeightCurrent * 0.6 : 0.04;
            ps.angle = Math.random() * Math.PI * 2;
          }
          const r = effect === 'steam' ? ps.radius * 0.95 : ps.radius;
          const scale =
            effect === 'foam'
              ? ps.size * 1.45
              : effect === 'spark'
              ? ps.size * 0.58
              : ps.size * (0.45 + 0.35 * (ps.y / Math.max(0.2, maxH)));
          dummy.position.set(Math.cos(ps.angle) * r, ps.y, Math.sin(ps.angle) * r);
          dummy.scale.setScalar(scale);
          dummy.updateMatrix();
          particles.setMatrixAt(i, dummy.matrix);
        }
        particles.instanceMatrix.needsUpdate = true;
      }

      // Stylized foreground hand gently tracks cursor + breathes
      if (handReachTimer > 0) handReachTimer = Math.max(0, handReachTimer - dt);
      const reachZ = handReachTimer > 0 ? -0.25 : 0;
      const targetHX = 0.85 + pointerNdcX * 0.35;
      const targetHY = 0.3 + pointerNdcY * 0.08 + Math.sin(t * 1.8) * 0.015;
      const targetHZ = 2.25 + reachZ;
      handGroup.position.x += (targetHX - handGroup.position.x) * Math.min(1, dt * 6);
      handGroup.position.y += (targetHY - handGroup.position.y) * Math.min(1, dt * 6);
      handGroup.position.z += (targetHZ - handGroup.position.z) * Math.min(1, dt * 7);
      handGroup.rotation.y = -pointerNdcX * 0.14;
      handGroup.rotation.x = pointerNdcY * 0.08;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envController.dispose();
      clearDynamicTextures();
      benchTexRef.tex?.dispose();
      meterTexture.dispose();
      gradTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, []);

  // Sync blueprint changes dynamically without tearing down WebGL context
  useEffect(() => {
    sceneApiRef.current?.applyBlueprint(blueprint);
    sceneApiRef.current?.setEnvironment(environmentOverride || blueprint.environment || 'indoor_lab');
    sceneApiRef.current?.updateLive(liveState, blueprint);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blueprint.id]);

  // Sync explicit environment override immediately
  useEffect(() => {
    if (environmentOverride) {
      sceneApiRef.current?.setEnvironment(environmentOverride);
    }
  }, [environmentOverride]);

  // Sync live state changes (pH/meter, colors, gloves, stirrer, particles)
  useEffect(() => {
    sceneApiRef.current?.updateLive(liveState, blueprint);
  }, [liveState, blueprint]);

  // Camera reset trigger
  useEffect(() => {
    if (resetCameraTrigger > 0) {
      sceneApiRef.current?.resetCamera();
    }
  }, [resetCameraTrigger]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full select-none touch-none"
      aria-label="Interactive 3D Science Laboratory Workbench"
    />
  );
}
