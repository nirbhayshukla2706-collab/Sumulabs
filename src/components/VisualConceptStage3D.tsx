import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LearningStageMode } from '../types/lesson';
import { createBarkTexture, createSoilCutawayTexture } from '../utils/organTextures';

interface VisualConceptStage3DProps {
  mode: Exclude<LearningStageMode, 'animal_anatomy' | 'chemistry_bench'>;
  activeStepIdx: number;
  sunlightPct: number;
  waterPct: number;
  co2Pct: number;
  isPlaying: boolean;
}

interface FlowParticle {
  curve: THREE.CatmullRomCurve3;
  t: number;
  speed: number;
  scale: number;
}

export function VisualConceptStage3D({
  mode,
  activeStepIdx,
  sunlightPct,
  waterPct,
  co2Pct,
  isPlaying,
}: VisualConceptStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ activeStepIdx, sunlightPct, waterPct, co2Pct, isPlaying });
  stateRef.current = { activeStepIdx, sunlightPct, waterPct, co2Pct, isPlaying };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(
      debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : ''
    );

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.25 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 4.2;
    controls.maxDistance = 15.5;

    const hemi = new THREE.HemisphereLight('#f0f9ff', '#5d7c4f', 1.35);
    scene.add(hemi);
    const sunLight = new THREE.DirectionalLight('#fff7df', 2.0);
    sunLight.position.set(5, 8, 5);
    scene.add(sunLight);
    const fillLight = new THREE.DirectionalLight('#bae6fd', 0.6);
    fillLight.position.set(-5, 3, -4);
    scene.add(fillLight);

    const disposables: { dispose: () => void }[] = [];
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposables.push(t);
      return t;
    };

    // Shared animation handles
    let canopyGroup: THREE.Group | null = null;
    let sunBeamGroup: THREE.Group | null = null;
    let cloudGroup: THREE.Group | null = null;
    let earthOrbitGroup: THREE.Group | null = null;
    let saturnOrbitGroup: THREE.Group | null = null;
    let moonOrbitGroup: THREE.Group | null = null;
    let innerOrbitGroup: THREE.Group | null = null;
    let focusGlowMesh: THREE.Mesh | null = null;

    const waterFlow: { mesh: THREE.InstancedMesh; items: FlowParticle[] }[] = [];
    const photonFlow: { mesh: THREE.InstancedMesh; items: FlowParticle[] }[] = [];
    const co2Flow: { mesh: THREE.InstancedMesh; items: FlowParticle[] }[] = [];
    const o2Flow: { mesh: THREE.InstancedMesh; items: FlowParticle[] }[] = [];
    const sugarFlow: { mesh: THREE.InstancedMesh; items: FlowParticle[] }[] = [];

    const makeInstancedFlow = (
      curves: THREE.CatmullRomCurve3[],
      countPerCurve: number,
      color: string,
      radius: number,
      speedMin: number,
      speedMax: number,
      emissive = false
    ) => {
      const geo = new THREE.SphereGeometry(radius, 10, 10);
      const mat = emissive
        ? new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 })
        : new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.35,
            roughness: 0.25,
            transparent: true,
            opacity: 0.9,
          });
      const total = curves.length * countPerCurve;
      const mesh = new THREE.InstancedMesh(geo, mat, total);
      mesh.renderOrder = 6;
      scene.add(mesh);

      const items: FlowParticle[] = [];
      curves.forEach((curve) => {
        for (let i = 0; i < countPerCurve; i++) {
          items.push({
            curve,
            t: i / countPerCurve + Math.random() * 0.08,
            speed: speedMin + Math.random() * (speedMax - speedMin),
            scale: 0.78 + Math.random() * 0.45,
          });
        }
      });
      return { mesh, items };
    };

    const dummy = new THREE.Object3D();
    const posBuf = new THREE.Vector3();

    const focusPositions: THREE.Vector3[] = [];

    if (mode === 'nature_tree') {
      scene.background = new THREE.Color('#cfe9fb');
      scene.fog = new THREE.Fog('#dbeffd', 14, 34);
      camera.position.set(0.5, 2.35, 10.6);
      controls.target.set(0, 1.35, 0);
      controls.maxPolarAngle = Math.PI * 0.56;
      controls.minPolarAngle = Math.PI * 0.2;

      const bark = createBarkTexture();
      trackTex(bark.map);
      trackTex(bark.bumpMap);
      const soilTex = trackTex(createSoilCutawayTexture());

      const barkMat = new THREE.MeshStandardMaterial({
        map: bark.map,
        bumpMap: bark.bumpMap,
        bumpScale: 0.06,
        roughness: 0.92,
      });

      // Rolling background meadow hills
      const hillMat = new THREE.MeshStandardMaterial({ color: '#78b861', roughness: 0.95 });
      [[-8.5, -1.5, -9, 7], [9, -1.8, -10, 7.5], [0, -2.4, -12, 10]].forEach(([x, y, z, r]) => {
        const h = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), hillMat);
        h.position.set(x, y, z);
        h.scale.set(1.5, 0.45, 0.9);
        scene.add(h);
      });

      // Clean cutaway earth pedestal exposing living roots underground!
      const soilBlock = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 2.15, 2.4),
        [
          new THREE.MeshStandardMaterial({ color: '#4d301d', roughness: 0.95 }),
          new THREE.MeshStandardMaterial({ color: '#4d301d', roughness: 0.95 }),
          new THREE.MeshStandardMaterial({ color: '#4ea33c', roughness: 0.88 }),
          new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.95 }),
          new THREE.MeshStandardMaterial({ map: soilTex, roughness: 0.95 }),
          new THREE.MeshStandardMaterial({ color: '#4d301d', roughness: 0.95 }),
        ]
      );
      soilBlock.position.set(0, -1.07, 0);
      scene.add(soilBlock);

      // Gentle tuft grass blades & small garden flowers along soil rim
      const flowerColors = ['#fb7185', '#facc15', '#c084fc', '#fb923c'];
      for (let i = 0; i < 14; i++) {
        const fx = -2.4 + (i / 13) * 4.8;
        if (Math.abs(fx) < 0.7) continue;
        const fz = (i % 2 === 0 ? 0.55 : -0.45) + (Math.random() - 0.5) * 0.4;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.34, 6),
          new THREE.MeshStandardMaterial({ color: '#2e7d32' })
        );
        stem.position.set(fx, 0.17, fz);
        const petal = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 8, 8),
          new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.6 })
        );
        petal.position.set(fx, 0.36, fz);
        scene.add(stem, petal);
      }

      // Sculpted organic curved trunk
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.1, 0),
        new THREE.Vector3(-0.08, 1.0, 0.04),
        new THREE.Vector3(0.05, 2.0, -0.02),
        new THREE.Vector3(0.02, 2.85, 0),
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 24, 0.34, 14, false), barkMat);
      scene.add(trunk);

      // Flared root collar
      const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 0.65, 14), barkMat);
      flare.position.set(0, 0.25, 0);
      scene.add(flare);

      // Exposed organic root network drawn cleanly across the front cutaway plane!
      const rootCurves: THREE.CatmullRomCurve3[] = [
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.1, -1.7, 1.24),
          new THREE.Vector3(-1.35, -1.25, 1.24),
          new THREE.Vector3(-0.65, -0.7, 1.24),
          new THREE.Vector3(-0.12, -0.05, 1.0),
          new THREE.Vector3(-0.06, 1.1, 0.36),
          new THREE.Vector3(0.0, 2.4, 0.28),
          new THREE.Vector3(-1.05, 3.3, 0.15),
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(2.05, -1.65, 1.24),
          new THREE.Vector3(1.25, -1.18, 1.24),
          new THREE.Vector3(0.58, -0.62, 1.24),
          new THREE.Vector3(0.14, -0.05, 1.0),
          new THREE.Vector3(0.08, 1.1, 0.36),
          new THREE.Vector3(0.05, 2.45, 0.28),
          new THREE.Vector3(1.15, 3.35, 0.12),
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.35, -1.9, 1.24),
          new THREE.Vector3(-0.15, -1.2, 1.24),
          new THREE.Vector3(-0.02, -0.35, 1.16),
          new THREE.Vector3(0.0, 1.25, 0.38),
          new THREE.Vector3(0.0, 2.65, 0.26),
          new THREE.Vector3(0.1, 3.85, 0.18),
        ]),
      ];
      rootCurves.forEach((rc, i) => {
        const soilPart = rc.getPoints(30).slice(0, 16);
        const subCurve = new THREE.CatmullRomCurve3(soilPart);
        const rootTube = new THREE.Mesh(
          new THREE.TubeGeometry(subCurve, 20, i === 2 ? 0.085 : 0.095, 8, false),
          new THREE.MeshStandardMaterial({ color: '#8f6342', roughness: 0.9 })
        );
        scene.add(rootTube);
      });

      // Sculpted spreading branches
      const branchDefs = [
        [new THREE.Vector3(0, 2.25, 0), new THREE.Vector3(-0.9, 2.95, 0.2), new THREE.Vector3(-1.55, 3.45, 0.1)],
        [new THREE.Vector3(0, 2.35, 0), new THREE.Vector3(0.95, 3.0, -0.1), new THREE.Vector3(1.65, 3.45, 0.05)],
        [new THREE.Vector3(0.02, 2.65, 0), new THREE.Vector3(-0.35, 3.5, -0.35), new THREE.Vector3(-0.65, 4.15, -0.2)],
        [new THREE.Vector3(0.02, 2.65, 0), new THREE.Vector3(0.45, 3.45, 0.3), new THREE.Vector3(0.7, 4.15, 0.18)],
      ];
      branchDefs.forEach((pts) => {
        const c = new THREE.CatmullRomCurve3(pts);
        const b = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.14, 10, false), barkMat);
        scene.add(b);
      });

      // Lush animated layered leaf canopy
      canopyGroup = new THREE.Group();
      scene.add(canopyGroup);
      const leafPalette = ['#2e7d32', '#3f9d3b', '#52b746', '#6bc452', '#26682a'];
      const leafClusters: [number, number, number, number][] = [
        [0, 3.9, 0, 1.35],
        [-1.35, 3.35, 0.18, 1.05],
        [1.4, 3.35, 0.1, 1.08],
        [-0.85, 4.15, -0.28, 0.98],
        [0.9, 4.1, 0.28, 0.95],
        [-0.1, 4.55, 0.1, 0.92],
        [0.45, 3.15, 0.85, 0.78],
        [-0.65, 3.2, 0.82, 0.75],
      ];
      leafClusters.forEach(([x, y, z, r], i) => {
        const m = new THREE.Mesh(
          new THREE.IcosahedronGeometry(r, 1),
          new THREE.MeshStandardMaterial({ color: leafPalette[i % leafPalette.length], roughness: 0.78 })
        );
        m.position.set(x, y, z);
        m.scale.set(1.18, 0.85, 1.02);
        canopyGroup!.add(m);
      });

      // Warm Golden Sun + Soft Translucent Sunbeam Rays
      const sunPos = new THREE.Vector3(4.2, 5.1, -1.6);
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 24, 24),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      sun.position.copy(sunPos);
      scene.add(sun);

      sunBeamGroup = new THREE.Group();
      scene.add(sunBeamGroup);
      const beamMat = new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beamTargets = [
        new THREE.Vector3(-0.9, 3.5, 0.2),
        new THREE.Vector3(0.1, 3.8, 0.3),
        new THREE.Vector3(1.1, 3.4, 0.1),
      ];
      beamTargets.forEach((bt) => {
        const dist = sunPos.distanceTo(bt);
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.72, dist, 12, 1, true), beamMat);
        cone.position.lerpVectors(sunPos, bt, 0.5);
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), bt.clone().sub(sunPos).normalize());
        sunBeamGroup!.add(cone);
      });

      // Soft drifting background clouds
      cloudGroup = new THREE.Group();
      scene.add(cloudGroup);
      const cMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
      [[-5.5, 4.9, -6.5], [0.8, 5.5, -8.5]].forEach(([x, y, z]) => {
        const cg = new THREE.Group();
        [[0, 0, 0, 0.7], [-0.65, -0.1, 0, 0.5], [0.68, -0.12, 0, 0.54]].forEach(([bx, by, bz, br]) => {
          const s = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), cMat);
          s.position.set(bx, by, bz);
          s.scale.set(1.2, 0.7, 0.9);
          cg.add(s);
        });
        cg.position.set(x, y, z);
        cloudGroup!.add(cg);
      });

      // Animated Biological Particle Flows
      // 1. Water (H2O) UP through roots & trunk
      waterFlow.push(makeInstancedFlow(rootCurves, 8, '#38bdf8', 0.085, 0.14, 0.22, true));

      // 2. Sunlight photons DOWN from sun into leaves
      const photonCurves = [
        new THREE.CatmullRomCurve3([sunPos.clone(), new THREE.Vector3(2.2, 4.6, -0.6), new THREE.Vector3(0.95, 3.85, 0.2)]),
        new THREE.CatmullRomCurve3([sunPos.clone(), new THREE.Vector3(1.6, 4.2, -0.4), new THREE.Vector3(-0.35, 3.55, 0.4)]),
      ];
      photonFlow.push(makeInstancedFlow(photonCurves, 7, '#fde047', 0.095, 0.22, 0.34, true));

      // 3. CO2 entering from air (left breeze) into leaf canopy
      const co2Curves = [
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-4.2, 3.25, 0.35),
          new THREE.Vector3(-2.6, 3.45, 0.55),
          new THREE.Vector3(-1.1, 3.5, 0.45),
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-4.0, 2.55, 0.55),
          new THREE.Vector3(-2.3, 2.95, 0.68),
          new THREE.Vector3(-0.85, 3.2, 0.65),
        ]),
      ];
      co2Flow.push(makeInstancedFlow(co2Curves, 6, '#fb923c', 0.085, 0.18, 0.26, true));

      // 4. Fresh Oxygen (O2) rising UP out of leaves into the sky
      const o2Curves = [
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.9, 4.1, 0.4),
          new THREE.Vector3(-1.25, 5.1, 0.3),
          new THREE.Vector3(-0.95, 6.2, 0.1),
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.75, 4.15, 0.4),
          new THREE.Vector3(0.95, 5.2, 0.2),
          new THREE.Vector3(0.55, 6.3, 0.0),
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.0, 4.55, 0.3),
          new THREE.Vector3(-0.15, 5.45, 0.1),
          new THREE.Vector3(0.2, 6.5, -0.1),
        ]),
      ];
      o2Flow.push(makeInstancedFlow(o2Curves, 6, '#67e8f9', 0.095, 0.18, 0.28, true));

      // 5. Glucose (Sugar) flowing gently DOWN from leaves to feed the tree
      const sugarCurves = [
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.18, 3.1, 0.42),
          new THREE.Vector3(-0.18, 1.5, 0.4),
          new THREE.Vector3(-0.45, -0.35, 1.26),
        ]),
      ];
      sugarFlow.push(makeInstancedFlow(sugarCurves, 6, '#a3e635', 0.08, 0.12, 0.18, true));

      focusPositions.push(
        new THREE.Vector3(0, -1.0, 0.8), // Step 1: Roots
        new THREE.Vector3(2.8, 4.4, -0.6), // Step 2: Sunlight
        new THREE.Vector3(-2.5, 3.1, 0.5), // Step 3: Air CO2
        new THREE.Vector3(0.0, 4.3, 0.35) // Step 4: Oxygen & Glucose
      );
    } else if (mode === 'water_cycle') {
      scene.background = new THREE.Color('#c5e3f6');
      scene.fog = new THREE.Fog('#d8eefb', 14, 34);
      camera.position.set(0.4, 2.8, 10.6);
      controls.target.set(0, 1.1, 0);

      // Mountain slope on left descending into sparkling blue lake on right
      const mountain = new THREE.Mesh(
        new THREE.ConeGeometry(3.4, 4.4, 18),
        new THREE.MeshStandardMaterial({ color: '#4d7c3f', roughness: 0.9 })
      );
      mountain.position.set(-2.9, 1.1, -0.4);
      scene.add(mountain);
      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(1.18, 1.45, 16),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 })
      );
      snowCap.position.set(-2.9, 2.6, -0.4);
      scene.add(snowCap);

      // Ground slab + shimmering lake
      const land = new THREE.Mesh(
        new THREE.BoxGeometry(10.5, 1.3, 4.4),
        new THREE.MeshStandardMaterial({ color: '#5c8d45', roughness: 0.92 })
      );
      land.position.set(0, -1.25, 0);
      scene.add(land);

      const lake = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.25, 3.6),
        new THREE.MeshPhysicalMaterial({ color: '#0ea5e9', roughness: 0.14, transparent: true, opacity: 0.88 })
      );
      lake.position.set(2.35, -0.58, 0.1);
      scene.add(lake);

      // Warm sun & fluffy cloud bank
      const sun = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 20), new THREE.MeshBasicMaterial({ color: '#fde047' }));
      sun.position.set(3.8, 4.8, -1.8);
      scene.add(sun);

      cloudGroup = new THREE.Group();
      const cMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.95 });
      [[-2.2, 4.3, 0, 1.05], [-0.4, 4.4, 0.2, 0.95], [1.4, 4.2, -0.1, 0.85]].forEach(([x, y, z, s]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 12), cMat);
        puff.position.set(x, y, z);
        puff.scale.set(1.3, 0.72, 0.9);
        cloudGroup!.add(puff);
      });
      scene.add(cloudGroup);

      // Rising evaporation vapor
      waterFlow.push(
        makeInstancedFlow(
          [
            new THREE.CatmullRomCurve3([new THREE.Vector3(2.2, -0.4, 0.3), new THREE.Vector3(2.0, 2.0, 0.1), new THREE.Vector3(1.1, 3.9, 0.0)]),
            new THREE.CatmullRomCurve3([new THREE.Vector3(3.1, -0.4, 0.1), new THREE.Vector3(2.8, 2.1, -0.1), new THREE.Vector3(1.5, 4.0, -0.1)]),
          ],
          8,
          '#e0f2fe',
          0.08,
          0.18,
          0.26,
          true
        )
      );
      // Falling rain droplets
      o2Flow.push(
        makeInstancedFlow(
          [
            new THREE.CatmullRomCurve3([new THREE.Vector3(-2.6, 3.9, 0.4), new THREE.Vector3(-2.6, 1.5, 0.4)]),
            new THREE.CatmullRomCurve3([new THREE.Vector3(-1.4, 4.0, 0.3), new THREE.Vector3(-1.4, 0.2, 0.3)]),
            new THREE.CatmullRomCurve3([new THREE.Vector3(-0.3, 4.0, 0.4), new THREE.Vector3(-0.3, -0.5, 0.4)]),
          ],
          8,
          '#38bdf8',
          0.075,
          0.32,
          0.45,
          true
        )
      );
      // Runoff stream returning down hill to lake
      sugarFlow.push(
        makeInstancedFlow(
          [
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(-1.8, 0.4, 0.9),
              new THREE.Vector3(-0.4, -0.4, 0.8),
              new THREE.Vector3(1.2, -0.48, 0.5),
            ]),
          ],
          7,
          '#0284c7',
          0.085,
          0.2,
          0.28,
          true
        )
      );

      focusPositions.push(
        new THREE.Vector3(2.4, 0.2, 0.4),
        new THREE.Vector3(0.0, 4.3, 0.2),
        new THREE.Vector3(-1.7, 2.0, 0.4),
        new THREE.Vector3(0.2, -0.5, 0.6)
      );
    } else if (mode === 'volcano_cutaway') {
      scene.background = new THREE.Color('#23181a');
      scene.fog = new THREE.Fog('#2d1c1d', 12, 30);
      camera.position.set(0.3, 2.2, 10.2);
      controls.target.set(0, 1.2, 0);

      const earthMat = new THREE.MeshStandardMaterial({ color: '#47362e', roughness: 0.95 });
      const crust = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.6, 3.2), earthMat);
      crust.position.set(0, -1.0, -0.6);
      scene.add(crust);

      // Cutaway half-cone volcano silhouette
      const volcano = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 3.6, 4.1, 24, 1, false, Math.PI, Math.PI),
        new THREE.MeshStandardMaterial({ color: '#5c4b42', roughness: 0.92, side: THREE.DoubleSide })
      );
      volcano.position.set(0, 1.8, -0.2);
      scene.add(volcano);

      // Glowing Magma Chamber pocket
      const chamber = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 22, 16),
        new THREE.MeshBasicMaterial({ color: '#ea580c' })
      );
      chamber.scale.set(1.5, 0.65, 0.7);
      chamber.position.set(0, -0.95, 0.6);
      scene.add(chamber);

      // Rising Central Vent conduit
      const vent = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.42, 4.5, 16),
        new THREE.MeshBasicMaterial({ color: '#f97316' })
      );
      vent.position.set(0, 1.55, 0.15);
      scene.add(vent);

      const lavaLight = new THREE.PointLight('#fb923c', 8, 15);
      lavaLight.position.set(0, 3.8, 1.0);
      scene.add(lavaLight);

      // Rising magma bubbles + ash/lava fountain
      photonFlow.push(
        makeInstancedFlow(
          [
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(0, -0.8, 0.35),
              new THREE.Vector3(0.05, 1.5, 0.3),
              new THREE.Vector3(0, 3.9, 0.2),
              new THREE.Vector3(1.1, 4.8, 0.3),
              new THREE.Vector3(2.4, 2.0, 0.5),
            ]),
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(0, -0.8, 0.35),
              new THREE.Vector3(-0.08, 1.7, 0.3),
              new THREE.Vector3(0, 3.9, 0.2),
              new THREE.Vector3(-1.2, 4.6, 0.3),
              new THREE.Vector3(-2.5, 1.6, 0.4),
            ]),
          ],
          10,
          '#fde047',
          0.11,
          0.22,
          0.35,
          true
        )
      );

      focusPositions.push(
        new THREE.Vector3(0, -0.9, 0.8),
        new THREE.Vector3(0, 1.5, 0.5),
        new THREE.Vector3(0, 4.0, 0.3),
        new THREE.Vector3(2.0, 1.6, 0.5)
      );
    } else {
      // space_cosmos
      scene.background = new THREE.Color('#060b1c');
      scene.fog = new THREE.Fog('#080f26', 18, 42);
      camera.position.set(0, 5.2, 11.4);
      controls.target.set(0, 0, 0);

      // Starfield
      const starGeo = new THREE.BufferGeometry();
      const sPos = new Float32Array(500 * 3);
      for (let i = 0; i < 500; i++) {
        const r = 14 + Math.random() * 16;
        const a = Math.random() * Math.PI * 2;
        const p = Math.acos(2 * Math.random() - 1);
        sPos[i * 3] = r * Math.sin(p) * Math.cos(a);
        sPos[i * 3 + 1] = r * Math.cos(p);
        sPos[i * 3 + 2] = r * Math.sin(p) * Math.sin(a);
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
      scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#e2e8f0', size: 0.1 })));

      // Radiant Sun
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 28, 28),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      scene.add(sun);
      const sGlow = new THREE.PointLight('#fef08a', 14, 28);
      scene.add(sGlow);

      const addOrbitRing = (r: number) => {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(r - 0.025, r + 0.025, 64),
          new THREE.MeshBasicMaterial({ color: '#475569', side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
        );
        ring.rotation.x = -Math.PI / 2;
        scene.add(ring);
      };

      // Inner rocky planet
      addOrbitRing(2.15);
      innerOrbitGroup = new THREE.Group();
      const mars = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 18, 18),
        new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.7 })
      );
      mars.position.x = 2.15;
      innerOrbitGroup.add(mars);
      scene.add(innerOrbitGroup);

      // Earth + Moon
      addOrbitRing(3.65);
      earthOrbitGroup = new THREE.Group();
      const earth = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 24, 24),
        new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 })
      );
      earth.position.x = 3.65;
      earthOrbitGroup.add(earth);
      moonOrbitGroup = new THREE.Group();
      moonOrbitGroup.position.x = 3.65;
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 14, 14),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.9 })
      );
      moon.position.x = 0.85;
      moonOrbitGroup.add(moon);
      earthOrbitGroup.add(moonOrbitGroup);
      scene.add(earthOrbitGroup);

      // Saturn with icy rings
      addOrbitRing(5.45);
      saturnOrbitGroup = new THREE.Group();
      const saturn = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 24, 24),
        new THREE.MeshStandardMaterial({ color: '#e5c07b', roughness: 0.55 })
      );
      saturn.position.x = -5.45;
      const sRing = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.48, 40),
        new THREE.MeshBasicMaterial({ color: '#f3d9a4', side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      sRing.position.x = -5.45;
      sRing.rotation.x = Math.PI * 0.36;
      saturnOrbitGroup.add(saturn, sRing);
      scene.add(saturnOrbitGroup);

      focusPositions.push(
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(3.65, 0, 0),
        new THREE.Vector3(3.65, 0.2, 0),
        new THREE.Vector3(-5.45, 0, 0)
      );
    }

    // Subtle soft glowing focus halo ring to guide beginner attention step-by-step
    if (focusPositions.length > 0) {
      focusGlowMesh = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.82, 36),
        new THREE.MeshBasicMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      scene.add(focusGlowMesh);
    }

    controls.update();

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

    const clock = new THREE.Clock();
    let raf = 0;

    const updateFlow = (
      arr: { mesh: THREE.InstancedMesh; items: FlowParticle[] }[],
      dt: number,
      rateScale: number
    ) => {
      arr.forEach(({ mesh, items }) => {
        mesh.visible = rateScale > 0.05;
        if (!mesh.visible) return;
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          item.t = (item.t + dt * item.speed * rateScale) % 1;
          item.curve.getPointAt(item.t, posBuf);
          dummy.position.copy(posBuf);
          dummy.scale.setScalar(item.scale * (0.65 + rateScale * 0.4));
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      });
    };

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const st = stateRef.current;
      const playMult = st.isPlaying ? 1 : 0;

      controls.update();

      const sunRate = st.sunlightPct / 100;
      const waterRate = st.waterPct / 100;
      const co2Rate = st.co2Pct / 100;
      const outputRate = Math.min(sunRate, waterRate, co2Rate);

      // Gentle breeze sway on tree canopy
      if (canopyGroup) {
        canopyGroup.rotation.z = Math.sin(t * 0.9) * 0.025;
        canopyGroup.rotation.x = Math.cos(t * 0.7) * 0.015;
      }
      if (sunBeamGroup) {
        sunBeamGroup.visible = sunRate > 0.08;
        sunBeamGroup.children.forEach((child) => {
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.opacity = 0.05 + sunRate * 0.16;
        });
      }
      if (mode === 'nature_tree') {
        sunLight.intensity = 0.65 + sunRate * 1.55;
      }
      if (cloudGroup) {
        cloudGroup.position.x = Math.sin(t * 0.18) * 0.65;
      }

      // Cosmic orbital motion
      if (innerOrbitGroup) innerOrbitGroup.rotation.y += dt * 0.65 * playMult * (0.5 + sunRate * 0.8);
      if (earthOrbitGroup) earthOrbitGroup.rotation.y += dt * 0.36 * playMult * (0.5 + sunRate * 0.8);
      if (moonOrbitGroup) moonOrbitGroup.rotation.y += dt * 1.5 * playMult;
      if (saturnOrbitGroup) saturnOrbitGroup.rotation.y += dt * 0.18 * playMult * (0.5 + sunRate * 0.8);

      // Update biological/physical particle streams
      updateFlow(waterFlow, dt * playMult, waterRate);
      updateFlow(photonFlow, dt * playMult, sunRate);
      updateFlow(co2Flow, dt * playMult, co2Rate);
      updateFlow(o2Flow, dt * playMult, mode === 'nature_tree' ? outputRate : waterRate);
      updateFlow(sugarFlow, dt * playMult, mode === 'nature_tree' ? outputRate : waterRate);

      // Step focus indicator ring
      if (focusGlowMesh && focusPositions.length > 0) {
        const idx = Math.min(focusPositions.length - 1, Math.max(0, st.activeStepIdx));
        focusGlowMesh.position.lerp(focusPositions[idx], 0.1);
        focusGlowMesh.lookAt(camera.position);
        const pulse = 1 + Math.sin(t * 3.0) * 0.08;
        focusGlowMesh.scale.setScalar(pulse);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      resizeObs.disconnect();
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mode]);

  return <div ref={mountRef} className="w-full h-full touch-none select-none" />;
}
