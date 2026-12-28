import * as THREE from 'three';
import { LabEnvironmentId } from '../types/lab3d';

interface EnvLightingRefs {
  scene: THREE.Scene;
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  indoorGroup: THREE.Group;
}

export interface LabEnvironmentController {
  setEnvironment: (envId: LabEnvironmentId, wallTintFallback?: string) => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

function makeStarPoints(count: number): THREE.Points {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 10 + Math.random() * 14;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 1.5;
    pos[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 1.5;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: '#e2e8f0', size: 0.1, transparent: true, opacity: 0.9 });
  return new THREE.Points(geo, mat);
}

function makeTree(trunkH: number, foliageColor: string, isPine = false): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, trunkH, 8),
    new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.92 })
  );
  trunk.position.y = trunkH * 0.5;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.8 });
  if (isPine) {
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3 - i * 0.28, 1.8 - i * 0.2, 8), leafMat);
      cone.position.y = trunkH + 0.4 + i * 0.85;
      g.add(cone);
    }
  } else {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), leafMat);
    crown.position.y = trunkH + 0.7;
    crown.scale.set(1.15, 0.9, 1.05);
    g.add(crown);
  }
  return g;
}

function makeCloud(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.95, metalness: 0.0 });
  const blobs = [
    [0, 0, 0, 0.95],
    [-0.9, -0.15, 0.1, 0.72],
    [0.95, -0.18, -0.05, 0.78],
    [0.3, 0.35, -0.15, 0.65],
    [-0.35, 0.28, 0.12, 0.58],
  ];
  blobs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x, y, z);
    m.scale.set(1.1, 0.68, 0.85);
    g.add(m);
  });
  g.scale.setScalar(scale);
  return g;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material?.dispose();
      }
    }
  });
}

export function createLabEnvironmentController(refs: EnvLightingRefs): LabEnvironmentController {
  const { scene, hemiLight, keyLight, rimLight, indoorGroup } = refs;
  const envRoot = new THREE.Group();
  scene.add(envRoot);

  // Slim translucent rear gantry rail visible when outside indoor_lab so poster & micropipette stay grounded
  const outdoorGantry = new THREE.Group();
  const gantryMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.75 });
  const gantryGlass = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.08, 0.08),
    gantryMat
  );
  gantryGlass.position.set(-0.4, 1.48, -1.7);
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 10), gantryMat);
  legL.position.set(-2.35, 1.25, -1.7);
  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 10), gantryMat);
  legR.position.set(1.42, 1.25, -1.7);
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.06, 0.06), gantryMat);
  barTop.position.set(-0.46, 2.5, -1.7);
  outdoorGantry.add(gantryGlass, legL, legR, barTop);
  outdoorGantry.visible = false;
  scene.add(outdoorGantry);

  // Dynamic environment animation handles
  let currentEnv: LabEnvironmentId = 'indoor_lab';
  let spacePlanet: THREE.Group | null = null;
  let lavaLight: THREE.PointLight | null = null;
  let clouds: { group: THREE.Group; speed: number; baseX: number }[] = [];
  let fish: { group: THREE.Group; angle: number; radius: number; y: number; speed: number }[] = [];
  let kelps: THREE.Mesh[] = [];
  let floatMotes: { mesh: THREE.InstancedMesh; data: { x: number; y: number; z: number; speed: number; phase: number }[] } | null = null;
  const dummy = new THREE.Object3D();

  const clearEnv = () => {
    disposeGroup(envRoot);
    while (envRoot.children.length > 0) {
      envRoot.remove(envRoot.children[0]);
    }
    if (lavaLight) {
      scene.remove(lavaLight);
      lavaLight = null;
    }
    spacePlanet = null;
    clouds = [];
    fish = [];
    kelps = [];
    floatMotes = null;
  };

  const addFloatMotes = (color: string, count: number, yMin: number, yMax: number, size: number, emissive?: string) => {
    const geo = new THREE.SphereGeometry(size, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: emissive || color,
      transparent: true,
      opacity: 0.78,
    });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const data = Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * 14,
      y: yMin + Math.random() * (yMax - yMin),
      z: -1.8 - Math.random() * 6.5,
      speed: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
    }));
    envRoot.add(inst);
    floatMotes = { mesh: inst, data };
  };

  const setEnvironment = (envId: LabEnvironmentId, wallTintFallback = '#c8d1d9') => {
    currentEnv = envId;
    clearEnv();

    const isIndoor = envId === 'indoor_lab';
    indoorGroup.visible = isIndoor;
    outdoorGantry.visible = !isIndoor;

    if (envId === 'indoor_lab') {
      scene.background = new THREE.Color(wallTintFallback);
      scene.fog = new THREE.Fog(wallTintFallback, 11, 24);
      hemiLight.color.set('#f0f9ff');
      hemiLight.groundColor.set('#7c8b99');
      hemiLight.intensity = 1.15;
      keyLight.color.set('#fffbf5');
      keyLight.intensity = 1.85;
      rimLight.color.set('#bae6fd');
      rimLight.intensity = 0.65;
      return;
    }

    if (envId === 'garden') {
      scene.background = new THREE.Color('#8ad0ff');
      scene.fog = new THREE.Fog('#c8eaff', 10, 26);
      hemiLight.color.set('#e0f2fe');
      hemiLight.groundColor.set('#4d7c0f');
      hemiLight.intensity = 1.35;
      keyLight.color.set('#fff8dc');
      keyLight.intensity = 2.0;
      rimLight.color.set('#a7f3d0');
      rimLight.intensity = 0.55;

      const grass = new THREE.Mesh(
        new THREE.CircleGeometry(22, 36),
        new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.92 })
      );
      grass.rotation.x = -Math.PI / 2;
      grass.position.y = -2.0;
      envRoot.add(grass);

      // Garden hills & trees
      const hillMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.9 });
      [[-5.5, -2.2, -7.5, 4.5], [5.8, -2.4, -8.5, 5.2], [0, -2.5, -11, 7.5]].forEach(([x, y, z, r]) => {
        const h = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), hillMat);
        h.position.set(x, y, z);
        h.scale.set(1.4, 0.55, 0.8);
        envRoot.add(h);
      });

      [[-5.2, -2, -4.5], [5.4, -2, -4.8], [-2.5, -2, -7.2], [3.2, -2, -6.8]].forEach(([x, y, z], i) => {
        const tree = makeTree(1.8 + (i % 2) * 0.6, i % 2 === 0 ? '#16a34a' : '#22c55e', false);
        tree.position.set(x, y, z);
        envRoot.add(tree);
      });

      // Flower beds behind bench
      const flowerColors = ['#f43f5e', '#facc15', '#c084fc', '#fb923c', '#38bdf8'];
      for (let i = 0; i < 36; i++) {
        const x = (Math.random() - 0.5) * 11;
        const z = -2.6 - Math.random() * 4.2;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.45, 5),
          new THREE.MeshStandardMaterial({ color: '#15803d' })
        );
        stem.position.set(x, -1.75, z);
        const bloom = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.14, 0),
          new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.5 })
        );
        bloom.position.set(x, -1.48, z);
        envRoot.add(stem, bloom);
      }

      // Floating fluffy clouds
      [[-4, 4.5, -9, 1.1], [4.5, 4.8, -10, 1.25], [0.5, 5.2, -12, 1.3]].forEach(([x, y, z, s]) => {
        const c = makeCloud(s);
        c.position.set(x, y, z);
        envRoot.add(c);
        clouds.push({ group: c, speed: 0.12 + Math.random() * 0.08, baseX: x });
      });

      addFloatMotes('#fef08a', 26, -0.5, 3.5, 0.045, '#fde047');
    } else if (envId === 'forest') {
      scene.background = new THREE.Color('#2c4d3e');
      scene.fog = new THREE.Fog('#244133', 7, 20);
      hemiLight.color.set('#bef264');
      hemiLight.groundColor.set('#14261c');
      hemiLight.intensity = 1.05;
      keyLight.color.set('#fef08a');
      keyLight.intensity = 1.65;
      rimLight.color.set('#4ade80');
      rimLight.intensity = 0.7;

      const mossFloor = new THREE.Mesh(
        new THREE.CircleGeometry(24, 32),
        new THREE.MeshStandardMaterial({ color: '#1f3a26', roughness: 0.96 })
      );
      mossFloor.rotation.x = -Math.PI / 2;
      mossFloor.position.y = -2.0;
      envRoot.add(mossFloor);

      // Dense ring of pines and oaks framing the clearing
      for (let i = 0; i < 16; i++) {
        const a = Math.PI * 0.1 + (i / 15) * Math.PI * 0.8;
        const r = 6.2 + (i % 3) * 2.2;
        const tree = makeTree(2.8 + (i % 3) * 0.8, i % 2 === 0 ? '#14532d' : '#166534', i % 3 !== 1);
        tree.position.set(Math.cos(a) * r * 1.2, -2.0, -Math.sin(a) * r - 1.2);
        envRoot.add(tree);
      }

      addFloatMotes('#a3e635', 34, -0.8, 3.6, 0.05, '#d9f99d');
    } else if (envId === 'treehouse') {
      scene.background = new THREE.Color('#6dbbe8');
      scene.fog = new THREE.Fog('#9bd4f5', 9, 24);
      hemiLight.color.set('#fef9c3');
      hemiLight.groundColor.set('#3f6212');
      hemiLight.intensity = 1.3;
      keyLight.color.set('#fff3c4');
      keyLight.intensity = 1.9;
      rimLight.color.set('#84cc16');
      rimLight.intensity = 0.65;

      // Giant timber deck under the lab bench
      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(6.5, 6.2, 0.45, 16),
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.88 })
      );
      deck.position.set(0, -1.9, -0.6);
      envRoot.add(deck);

      // Massive oak trunks rising behind & flanking the treehouse
      const barkMat = new THREE.MeshStandardMaterial({ color: '#5c3415', roughness: 0.94 });
      [[-4.8, 0.5, -3.2, 0.85], [4.9, 0.8, -3.6, 0.9], [0.2, 1.5, -6.2, 1.35]].forEach(([x, y, z, r]) => {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, 10, 12), barkMat);
        trunk.position.set(x, y, z);
        envRoot.add(trunk);
      });

      // Canopy leaf clusters overhead & wrapping the horizon
      const canopyColors = ['#4d7c0f', '#65a30d', '#16a34a', '#22c55e'];
      [
        [-4.5, 4.2, -3.5, 2.3],
        [4.5, 4.5, -3.8, 2.5],
        [-1.8, 4.9, -5.8, 2.8],
        [2.2, 4.7, -5.6, 2.7],
        [-6.5, 0.6, -6.8, 3.0],
        [6.5, 0.2, -7.2, 3.2],
      ].forEach(([x, y, z, r], i) => {
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(r, 0),
          new THREE.MeshStandardMaterial({ color: canopyColors[i % canopyColors.length], roughness: 0.82 })
        );
        bush.position.set(x, y, z);
        bush.scale.set(1.25, 0.72, 1.0);
        envRoot.add(bush);
      });

      addFloatMotes('#bef264', 28, -0.5, 4.0, 0.05, '#fef08a');
    } else if (envId === 'sky') {
      scene.background = new THREE.Color('#3898ec');
      scene.fog = new THREE.Fog('#93d5ff', 10, 28);
      hemiLight.color.set('#e0f2fe');
      hemiLight.groundColor.set('#60a5fa');
      hemiLight.intensity = 1.45;
      keyLight.color.set('#fffdf0');
      keyLight.intensity = 2.05;
      rimLight.color.set('#7dd3fc');
      rimLight.intensity = 0.85;

      // Bright floating sky clouds drifting below & behind the lab bench
      const cloudDefs = [
        [-4.5, -2.1, -5.5, 1.6],
        [4.8, -1.8, -6.0, 1.8],
        [0, -2.5, -7.8, 2.3],
        [-6.2, 2.2, -9.2, 1.4],
        [5.8, 3.0, -10.5, 1.65],
        [-1.8, 4.4, -12.0, 1.5],
        [2.6, 0.8, -9.5, 1.3],
      ];
      cloudDefs.forEach(([x, y, z, s], i) => {
        const c = makeCloud(s);
        c.position.set(x, y, z);
        envRoot.add(c);
        clouds.push({ group: c, speed: 0.16 + (i % 3) * 0.09, baseX: x });
      });

      // Subtle glowing halo sun orb in upper sky
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 20, 20),
        new THREE.MeshBasicMaterial({ color: '#fef9c3' })
      );
      sun.position.set(4.8, 4.6, -13.5);
      envRoot.add(sun);

      addFloatMotes('#e0f2fe', 30, -0.5, 4.2, 0.04, '#ffffff');
    } else if (envId === 'space') {
      scene.background = new THREE.Color('#040714');
      scene.fog = new THREE.Fog('#05091a', 14, 32);
      hemiLight.color.set('#818cf8');
      hemiLight.groundColor.set('#0f172a');
      hemiLight.intensity = 0.9;
      keyLight.color.set('#e0e7ff');
      keyLight.intensity = 1.9;
      rimLight.color.set('#c084fc');
      rimLight.intensity = 1.1;

      envRoot.add(makeStarPoints(480));

      // Luminous ringed gas giant rising behind workbench
      spacePlanet = new THREE.Group();
      spacePlanet.position.set(2.4, 2.35, -8.5);
      const planetCore = new THREE.Mesh(
        new THREE.SphereGeometry(2.15, 32, 32),
        new THREE.MeshStandardMaterial({
          color: '#6366f1',
          emissive: '#312e81',
          emissiveIntensity: 0.45,
          roughness: 0.6,
        })
      );
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.75, 4.05, 48),
        new THREE.MeshBasicMaterial({
          color: '#a5b4fc',
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = Math.PI * 0.41;
      ring.rotation.y = 0.25;
      spacePlanet.add(planetCore, ring);
      envRoot.add(spacePlanet);

      // Small cratered moon on left
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 22, 22),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.9 })
      );
      moon.position.set(-4.6, 2.7, -7.2);
      envRoot.add(moon);

      // Floating asteroids
      const rockMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.95 });
      [[-5.2, 0.2, -5.2, 0.35], [5.8, -0.4, -6.1, 0.4], [-2.5, 3.8, -9.2, 0.28]].forEach(([x, y, z, r]) => {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
        rock.position.set(x, y, z);
        envRoot.add(rock);
      });

      addFloatMotes('#a5b4fc', 34, -0.5, 4.5, 0.035, '#e0e7ff');
    } else if (envId === 'underwater') {
      scene.background = new THREE.Color('#043f54');
      scene.fog = new THREE.Fog('#075a75', 6, 18);
      hemiLight.color.set('#38bdf8');
      hemiLight.groundColor.set('#022c3a');
      hemiLight.intensity = 1.25;
      keyLight.color.set('#7dd3fc');
      keyLight.intensity = 1.7;
      rimLight.color.set('#2dd4bf');
      rimLight.intensity = 1.0;

      // Sandy seabed
      const sand = new THREE.Mesh(
        new THREE.CircleGeometry(22, 32),
        new THREE.MeshStandardMaterial({ color: '#c2a878', roughness: 0.96 })
      );
      sand.rotation.x = -Math.PI / 2;
      sand.position.y = -2.0;
      envRoot.add(sand);

      // Swaying kelp fronds
      const kelpMat = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.65 });
      [-4.8, -3.9, 3.8, 4.6, -2.1, 2.5].forEach((kx, i) => {
        const h = 3.2 + (i % 3) * 0.9;
        const kelp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, h, 8), kelpMat);
        kelp.position.set(kx, -2 + h * 0.5, -3.2 - (i % 3) * 1.1);
        envRoot.add(kelp);
        kelps.push(kelp);
      });

      // Colorful coral clusters
      const coralColors = ['#f43f5e', '#fb923c', '#e879f9', '#fbbf24'];
      [[-3.6, -1.5, -2.9], [3.2, -1.5, -3.2], [-1.2, -1.6, -4.6], [1.6, -1.5, -4.4]].forEach(([x, y, z], i) => {
        const coral = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.55 + (i % 2) * 0.25, 0),
          new THREE.MeshStandardMaterial({ color: coralColors[i % coralColors.length], roughness: 0.72 })
        );
        coral.position.set(x, y, z);
        coral.scale.set(1.2, 0.85, 1.0);
        envRoot.add(coral);
      });

      // Swimming stylized little fish
      const fishColors = ['#fb923c', '#facc15', '#38bdf8', '#f472b6'];
      for (let i = 0; i < 6; i++) {
        const fg = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 8),
          new THREE.MeshStandardMaterial({ color: fishColors[i % fishColors.length], roughness: 0.35 })
        );
        body.scale.set(1.4, 0.8, 0.55);
        const tail = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.22, 6),
          new THREE.MeshStandardMaterial({ color: fishColors[i % fishColors.length], roughness: 0.35 })
        );
        tail.rotation.z = -Math.PI / 2;
        tail.position.x = -0.28;
        fg.add(body, tail);
        envRoot.add(fg);
        fish.push({
          group: fg,
          angle: (i / 6) * Math.PI * 2,
          radius: 3.2 + (i % 3) * 1.1,
          y: 0.6 + (i % 3) * 0.9,
          speed: 0.32 + (i % 2) * 0.16,
        });
      }

      // Rising ocean bubbles
      addFloatMotes('#bae6fd', 44, -1.5, 4.6, 0.06, '#e0f2fe');
    } else if (envId === 'underground') {
      scene.background = new THREE.Color('#13111c');
      scene.fog = new THREE.Fog('#191529', 6, 18);
      hemiLight.color.set('#a78bfa');
      hemiLight.groundColor.set('#0f0d15');
      hemiLight.intensity = 0.85;
      keyLight.color.set('#ddd6fe');
      keyLight.intensity = 1.45;
      rimLight.color.set('#2dd4bf');
      rimLight.intensity = 0.95;

      const rockMat = new THREE.MeshStandardMaterial({ color: '#272436', roughness: 0.96 });
      const floor = new THREE.Mesh(new THREE.CircleGeometry(20, 24), rockMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.0;
      envRoot.add(floor);

      // Cavern arch / stalactites overhead & stalagmites around sides
      for (let i = 0; i < 12; i++) {
        const x = (i - 5.5) * 1.3;
        const stal = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8 + (i % 3) * 0.7, 6), rockMat);
        stal.rotation.x = Math.PI;
        stal.position.set(x, 4.6, -4.2 - (i % 2) * 1.4);
        envRoot.add(stal);
      }
      [[-5.2, -0.5, -3.5], [5.1, -0.3, -3.8], [-3.8, -0.8, -6.2], [3.6, -0.6, -6.0]].forEach(([x, y, z]) => {
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.2, 7), rockMat);
        m.position.set(x, y, z);
        envRoot.add(m);
      });

      // Glowing subterranean crystal clusters (amethyst & teal)
      const crystalCols = ['#a855f7', '#2dd4bf', '#38bdf8', '#c084fc'];
      [[-4.2, -1.2, -2.8], [4.1, -1.1, -3.0], [-2.1, -1.2, -5.0], [2.2, -1.2, -5.2]].forEach(([x, y, z], i) => {
        const col = crystalCols[i % crystalCols.length];
        for (let k = 0; k < 3; k++) {
          const shard = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.42 - k * 0.08, 0),
            new THREE.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.9,
              roughness: 0.2,
            })
          );
          shard.position.set(x + (k - 1) * 0.25, y + 0.4 + k * 0.2, z);
          shard.scale.set(0.55, 1.8, 0.55);
          shard.rotation.z = (k - 1) * 0.3;
          envRoot.add(shard);
        }
      });

      addFloatMotes('#c4b5fd', 32, -1.0, 4.0, 0.04, '#ddd6fe');
    } else if (envId === 'lava') {
      scene.background = new THREE.Color('#240905');
      scene.fog = new THREE.Fog('#3b0e08', 6, 18);
      hemiLight.color.set('#fb923c');
      hemiLight.groundColor.set('#7f1d1d');
      hemiLight.intensity = 1.05;
      keyLight.color.set('#fed7aa');
      keyLight.intensity = 1.5;
      rimLight.color.set('#ef4444');
      rimLight.intensity = 1.15;

      // Glowing molten lava floor beneath the obsidian platform
      const magmaFloor = new THREE.Mesh(
        new THREE.CircleGeometry(22, 32),
        new THREE.MeshBasicMaterial({ color: '#ea580c' })
      );
      magmaFloor.rotation.x = -Math.PI / 2;
      magmaFloor.position.y = -2.0;
      envRoot.add(magmaFloor);

      // Obsidian basalt rock spires flanking the lava pit
      const basaltMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.92 });
      [[-4.8, -0.4, -3.5, 1.1], [4.9, -0.1, -3.6, 1.2], [-2.5, -0.8, -6.4, 1.5], [2.8, -0.6, -6.2, 1.4]].forEach(([x, y, z, r]) => {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(r, 3.6, 6), basaltMat);
        spire.position.set(x, y, z);
        envRoot.add(spire);
      });

      // Glowing lava waterfall / core strip behind bench
      const magmaStrip = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 6.2, 0.2),
        new THREE.MeshBasicMaterial({ color: '#f97316' })
      );
      magmaStrip.position.set(-0.2, 1.2, -7.8);
      envRoot.add(magmaStrip);

      // Flickering warm magma uplight
      lavaLight = new THREE.PointLight('#fb923c', 8, 16);
      lavaLight.position.set(0, -1.2, -3.2);
      scene.add(lavaLight);

      // Rising glowing volcanic embers
      addFloatMotes('#fdba74', 42, -1.5, 4.5, 0.048, '#fde047');
    }
  };

  const update = (elapsed: number, dt: number) => {
    if (spacePlanet) {
      spacePlanet.rotation.y += dt * 0.16;
    }
    if (lavaLight) {
      lavaLight.intensity = 7 + Math.sin(elapsed * 5.2) * 1.6 + Math.sin(elapsed * 11) * 0.6;
    }
    clouds.forEach((c) => {
      c.group.position.x = c.baseX + Math.sin(elapsed * c.speed) * 1.3;
    });
    kelps.forEach((k, i) => {
      k.rotation.z = Math.sin(elapsed * 1.4 + i) * 0.08;
    });
    fish.forEach((f) => {
      f.angle += dt * f.speed;
      f.group.position.set(
        Math.cos(f.angle) * f.radius,
        f.y + Math.sin(elapsed * 2 + f.angle) * 0.15,
        -Math.abs(Math.sin(f.angle) * 2.5) - 2.6
      );
      f.group.rotation.y = f.angle;
    });
    if (floatMotes) {
      const { mesh, data } = floatMotes;
      const rising = currentEnv === 'underwater' || currentEnv === 'lava';
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        if (rising) {
          d.y += dt * d.speed * 1.25;
          if (d.y > 4.6) d.y = -1.5;
        }
        dummy.position.set(
          d.x + Math.sin(elapsed * d.speed + d.phase) * 0.35,
          rising ? d.y : d.y + Math.cos(elapsed * d.speed * 0.8 + d.phase) * 0.25,
          d.z
        );
        dummy.scale.setScalar(0.75 + Math.sin(elapsed * 2 + d.phase) * 0.3);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };

  const dispose = () => {
    clearEnv();
    disposeGroup(outdoorGantry);
    scene.remove(envRoot);
    scene.remove(outdoorGantry);
  };

  return { setEnvironment, update, dispose };
}
