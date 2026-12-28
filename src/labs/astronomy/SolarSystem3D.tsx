import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';

interface SolarSystem3DProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

interface PlanetDef {
  id: string;
  name: string;
  radius: number;
  orbitR: number;
  speed: number;
  tiltDeg: number;
  colorHex: string;
  accentHex: string;
  distanceAU: string;
  orbitalPeriod: string;
  gravity: string;
  moons: string;
  fact: string;
  hasRing?: boolean;
}

const PLANETS: PlanetDef[] = [
  { id: 'sun', name: 'Sun', radius: 3.1, orbitR: 0, speed: 0, tiltDeg: 7, colorHex: '#fbbf24', accentHex: '#f97316', distanceAU: '0 AU', orbitalPeriod: '—', gravity: '274 m/s²', moons: '8 planets', fact: 'Holds 99.86% of the Solar System mass; powered by hydrogen-to-helium fusion.' },
  { id: 'mercury', name: 'Mercury', radius: 0.42, orbitR: 6.2, speed: 1.55, tiltDeg: 0.03, colorHex: '#94a3b8', accentHex: '#64748b', distanceAU: '0.39 AU', orbitalPeriod: '88 days', gravity: '3.70 m/s²', moons: '0', fact: 'Smallest planet with the fastest orbit and extreme day-to-night temperature swings.' },
  { id: 'venus', name: 'Venus', radius: 0.72, orbitR: 8.6, speed: 1.15, tiltDeg: 177, colorHex: '#e9c46a', accentHex: '#d4a373', distanceAU: '0.72 AU', orbitalPeriod: '225 days', gravity: '8.87 m/s²', moons: '0', fact: 'Spins backward (retrograde) beneath a runaway CO₂ greenhouse atmosphere.' },
  { id: 'earth', name: 'Earth', radius: 0.78, orbitR: 11.4, speed: 0.92, tiltDeg: 23.4, colorHex: '#2563eb', accentHex: '#22c55e', distanceAU: '1.00 AU', orbitalPeriod: '365.25 days', gravity: '9.81 m/s²', moons: '1', fact: 'Our ocean world inside the habitable zone with liquid water and protective magnetosphere.' },
  { id: 'mars', name: 'Mars', radius: 0.54, orbitR: 14.3, speed: 0.74, tiltDeg: 25.2, colorHex: '#dc5d3d', accentHex: '#9a3412', distanceAU: '1.52 AU', orbitalPeriod: '687 days', gravity: '3.71 m/s²', moons: '2', fact: 'Home to Olympus Mons, the tallest known volcano in the Solar System.' },
  { id: 'jupiter', name: 'Jupiter', radius: 1.75, orbitR: 20.5, speed: 0.42, tiltDeg: 3.1, colorHex: '#d9a77c', accentHex: '#a47148', distanceAU: '5.20 AU', orbitalPeriod: '11.9 years', gravity: '24.79 m/s²', moons: '95', fact: 'More massive than all other planets combined; hosts the centuries-old Great Red Spot.' },
  { id: 'saturn', name: 'Saturn', radius: 1.48, orbitR: 27.2, speed: 0.30, tiltDeg: 26.7, colorHex: '#e4c988', accentHex: '#b89f65', distanceAU: '9.58 AU', orbitalPeriod: '29.5 years', gravity: '10.44 m/s²', moons: '146', fact: 'Ring system spans 282,000 km across yet averages only ~10–100 meters thick.', hasRing: true },
  { id: 'uranus', name: 'Uranus', radius: 1.05, orbitR: 33.4, speed: 0.21, tiltDeg: 97.8, colorHex: '#67e8f9', accentHex: '#22d3ee', distanceAU: '19.2 AU', orbitalPeriod: '84 years', gravity: '8.69 m/s²', moons: '28', fact: 'Rolls around the Sun on its side with an extreme 97.8° axial tilt.' },
  { id: 'neptune', name: 'Neptune', radius: 1.02, orbitR: 38.8, speed: 0.16, tiltDeg: 28.3, colorHex: '#3b82f6', accentHex: '#1d4ed8', distanceAU: '30.1 AU', orbitalPeriod: '165 years', gravity: '11.15 m/s²', moons: '16', fact: 'Fastest supersonic winds in the Solar System exceeding 2,000 km/h.' },
];

// Reusable module-scope math helpers (zero GC in loop)
const _tmpTarget = new THREE.Vector3();
const _tmpCamGoal = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function makePlanetTexture(p: PlanetDef, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = p.colorHex;
  ctx.fillRect(0, 0, 256, 128);

  if (p.id === 'sun') {
    const g = ctx.createRadialGradient(128, 64, 10, 128, 64, 128);
    g.addColorStop(0, '#fff7cc');
    g.addColorStop(0.5, '#fbbf24');
    g.addColorStop(1, '#ea580c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
  } else if (p.id === 'earth') {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#22c55e';
    const lands = [
      [40, 48, 34, 24],
      [112, 34, 48, 28],
      [130, 68, 32, 26],
      [198, 72, 26, 18],
    ];
    lands.forEach(([x, y, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 9; i++) {
      ctx.fillRect((i * 31) % 240, 18 + ((i * 19) % 86), 28, 5);
    }
  } else if (p.id === 'jupiter' || p.id === 'saturn') {
    for (let y = 0; y < 128; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? p.colorHex : p.accentHex;
      ctx.fillRect(0, y, 256, 8);
    }
    if (p.id === 'jupiter') {
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.ellipse(140, 74, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? p.accentHex : 'rgba(255,255,255,0.12)';
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc((i * 37) % 256, (i * 23) % 128, 8 + (i % 5) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function SolarSystem3D({ onParamsChange }: SolarSystem3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>('earth');
  const [speed, setSpeed] = useState(1.0);
  const [paused, setPaused] = useState(false);
  const [showOrbits, setShowOrbits] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);

  const selectedPlanet = PLANETS.find((p) => p.id === selectedId) || PLANETS[3];

  const simStateRef = useRef({
    speed: 1.0,
    paused: false,
    showOrbits: true,
    focusId: null as string | null,
    resetRequested: false,
  });

  useEffect(() => {
    simStateRef.current.speed = speed;
    simStateRef.current.paused = paused;
    simStateRef.current.showOrbits = showOrbits;
  }, [speed, paused, showOrbits]);

  useEffect(() => {
    onParamsChange?.({
      focusedBody: selectedPlanet.name,
      distanceAU: selectedPlanet.distanceAU,
      orbitalPeriod: selectedPlanet.orbitalPeriod,
      gravity: selectedPlanet.gravity,
    });
  }, [selectedPlanet, onParamsChange]);

  const focusOn = (id: string) => {
    setSelectedId(id);
    simStateRef.current.focusId = id;
  };

  const resetCamera = () => {
    simStateRef.current.focusId = null;
    simStateRef.current.resetRequested = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040711');

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 500),
      0.1,
      400
    );
    camera.position.set(0, 26, 52);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5;
    controls.maxDistance = 120;
    controls.addEventListener('start', () => {
      simStateRef.current.focusId = null;
      simStateRef.current.resetRequested = false;
    });

    // Lighting rig: warm solar point light + cool subtle hemisphere fill
    const sunLight = new THREE.PointLight('#fff4d6', 280, 240, 1.4);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const hemi = new THREE.HemisphereLight('#93c5fd', '#0f172a', 0.45);
    scene.add(hemi);

    // Instanced starfield
    const starCount = 650;
    const starGeo = new THREE.SphereGeometry(0.14, 4, 4);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    for (let i = 0; i < starCount; i++) {
      const r = 95 + Math.random() * 90;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      _dummy.position.set(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
      const sc = 0.4 + Math.random() * 1.1;
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      stars.setMatrixAt(i, _dummy.matrix);
    }
    stars.computeBoundingSphere();
    scene.add(stars);

    // Instanced asteroid belt between Mars & Jupiter
    const astCount = 260;
    const astGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const astMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9, metalness: 0.1 });
    const asteroids = new THREE.InstancedMesh(astGeo, astMat, astCount);
    const astMeta: { r: number; a: number; y: number; s: number }[] = [];
    for (let i = 0; i < astCount; i++) {
      const r = 16.4 + Math.random() * 2.1;
      const a = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 0.65;
      const s = 0.5 + Math.random() * 1.1;
      astMeta.push({ r, a, y, s });
      _dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      asteroids.setMatrixAt(i, _dummy.matrix);
    }
    asteroids.computeBoundingSphere();
    scene.add(asteroids);

    // Planets & orbits
    const planetMeshes: Map<string, { group: THREE.Group; mesh: THREE.Mesh; def: PlanetDef; angle: number }> = new Map();
    const orbitLines: THREE.LineLoop[] = [];
    const pickables: THREE.Object3D[] = [];
    const texturesToDispose: THREE.Texture[] = [];

    PLANETS.forEach((def, idx) => {
      const group = new THREE.Group();
      const tex = makePlanetTexture(def, maxAniso);
      texturesToDispose.push(tex);

      const geo = new THREE.SphereGeometry(def.radius, 32, 24);
      const mat =
        def.id === 'sun'
          ? new THREE.MeshBasicMaterial({ map: tex })
          : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.05 });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.z = THREE.MathUtils.degToRad(def.tiltDeg);
      mesh.userData.planetId = def.id;
      mesh.layers.enable(1);
      group.add(mesh);
      pickables.push(mesh);

      if (def.id === 'sun') {
        const glowGeo = new THREE.SphereGeometry(def.radius * 1.16, 24, 18);
        const glowMat = new THREE.MeshBasicMaterial({
          color: '#fb923c',
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        });
        group.add(new THREE.Mesh(glowGeo, glowMat));
      }

      if (def.hasRing) {
        const ringGeo = new THREE.RingGeometry(def.radius * 1.35, def.radius * 2.25, 48);
        const ringMat = new THREE.MeshStandardMaterial({
          color: '#d6bc8c',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
          roughness: 0.75,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2 - THREE.MathUtils.degToRad(def.tiltDeg);
        group.add(ring);
      }

      const angle = idx * 0.9;
      group.position.set(Math.cos(angle) * def.orbitR, 0, Math.sin(angle) * def.orbitR);
      scene.add(group);
      planetMeshes.set(def.id, { group, mesh, def, angle });

      if (def.orbitR > 0) {
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k < 96; k++) {
          const a = (k / 96) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * def.orbitR, 0, Math.sin(a) * def.orbitR));
        }
        const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const orbitMat = new THREE.LineBasicMaterial({ color: '#334155', transparent: true, opacity: 0.55 });
        const line = new THREE.LineLoop(orbitGeo, orbitMat);
        scene.add(line);
        orbitLines.push(line);
      }
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycast click to select planet
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.planetId as string;
        if (pid) focusOn(pid);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize observer
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 800;
      const h = Math.max(1, container.clientHeight || 500);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Animation loop with software WebGL pacing
    let frameId = 0;
    let disposed = false;
    let last = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const s = simStateRef.current;
      orbitLines.forEach((l) => {
        l.visible = s.showOrbits;
      });

      if (!s.paused) {
        planetMeshes.forEach((entry) => {
          entry.angle += dt * entry.def.speed * 0.25 * s.speed;
          entry.group.position.set(
            Math.cos(entry.angle) * entry.def.orbitR,
            0,
            Math.sin(entry.angle) * entry.def.orbitR
          );
          entry.mesh.rotation.y += dt * 0.45 * s.speed;
        });
        asteroids.rotation.y += dt * 0.025 * s.speed;
      }

      if (s.focusId) {
        const entry = planetMeshes.get(s.focusId);
        if (entry) {
          _tmpTarget.copy(entry.group.position);
          const dist = Math.max(4.5, entry.def.radius * 5.2);
          _tmpCamGoal.set(_tmpTarget.x + dist * 0.7, _tmpTarget.y + dist * 0.55, _tmpTarget.z + dist * 0.9);
          controls.target.lerp(_tmpTarget, 1 - Math.exp(-5 * dt));
          camera.position.lerp(_tmpCamGoal, 1 - Math.exp(-4 * dt));
        }
      } else if (s.resetRequested) {
        _tmpTarget.set(0, 0, 0);
        _tmpCamGoal.set(0, 26, 52);
        controls.target.lerp(_tmpTarget, 1 - Math.exp(-5 * dt));
        camera.position.lerp(_tmpCamGoal, 1 - Math.exp(-4 * dt));
        if (camera.position.distanceTo(_tmpCamGoal) < 0.35) {
          s.resetRequested = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      texturesToDispose.forEach((t) => t.dispose());
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (mat) {
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#040711] h-[520px] md:h-[580px]">
        {/* Isolated WebGL mount (no sibling blur overlays covering the center!) */}
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Minimal Top-Left Label (solid rgba, no backdrop-filter over WebGL) */}
        <div
          className="absolute top-3 left-3 px-3 py-1.5 rounded-lg text-xs text-slate-200 border border-slate-700/70"
          style={{ backgroundColor: 'rgba(7, 11, 20, 0.88)' }}
        >
          Drag to orbit · Scroll to zoom · Click any planet
        </div>

        {/* Collapsible Unified Bottom Control Dock */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(900px,94%)] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-t-lg text-[11px] font-medium text-slate-300 border border-b-0 border-slate-700/80 cursor-pointer"
            style={{ backgroundColor: 'rgba(10, 15, 28, 0.92)' }}
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            {dockOpen ? 'Hide Controls' : 'Show Controls'}
          </button>

          {dockOpen && (
            <div
              className="w-full rounded-xl p-3 border border-slate-700/80 flex flex-col gap-2.5"
              style={{ backgroundColor: 'rgba(10, 15, 28, 0.94)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
                  >
                    {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {paused ? 'Play' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={resetCamera}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-200 hover:border-cyan-500/50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Overview
                  </button>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 ml-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showOrbits}
                      onChange={(e) => setShowOrbits(e.target.checked)}
                      className="accent-cyan-500"
                    />
                    Orbits
                  </label>
                </div>

                <div className="flex items-center gap-2 min-w-[190px]">
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">Speed</span>
                  <input
                    type="range"
                    min={0.2}
                    max={4.0}
                    step={0.1}
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="lab-slider"
                  />
                  <span className="font-mono text-xs text-cyan-400 w-9 text-right">{speed.toFixed(1)}×</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {PLANETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => focusOn(p.id)}
                    className={`px-2.5 py-1 text-xs rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedId === p.id
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 font-medium'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Selected Celestial Body Telemetry Bar below viewport */}
      <div className="glass-panel-solid rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 flex items-start gap-3">
          <span
            className="w-4 h-4 rounded-full mt-1.5 shrink-0"
            style={{ backgroundColor: selectedPlanet.colorHex }}
          />
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              {selectedPlanet.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mt-1">
              {selectedPlanet.fact}
            </p>
          </div>
        </div>
        <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Mean Distance</div>
            <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{selectedPlanet.distanceAU}</div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Orbital Period</div>
            <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{selectedPlanet.orbitalPeriod}</div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Surface Gravity</div>
            <div className="font-mono text-sm font-semibold text-cyan-600 dark:text-cyan-400">{selectedPlanet.gravity}</div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Known Moons</div>
            <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{selectedPlanet.moons}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
