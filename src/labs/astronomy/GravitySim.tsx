import { useEffect, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';

interface GravitySimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

const WORLDS = [
  { id: 'moon', name: 'Moon', g: 1.62, color: '#94a3b8' },
  { id: 'mercury', name: 'Mercury', g: 3.70, color: '#a8a29e' },
  { id: 'mars', name: 'Mars', g: 3.71, color: '#f97316' },
  { id: 'venus', name: 'Venus', g: 8.87, color: '#eab308' },
  { id: 'earth', name: 'Earth', g: 9.81, color: '#06b6d4' },
  { id: 'saturn', name: 'Saturn', g: 10.44, color: '#d4a373' },
  { id: 'jupiter', name: 'Jupiter', g: 24.79, color: '#a78bfa' },
];

export function GravitySim({ onParamsChange }: GravitySimProps) {
  const [worldA, setWorldA] = useState(4); // Earth
  const [worldB, setWorldB] = useState(0); // Moon
  const [massKg, setMassKg] = useState(70);
  const [heightM, setHeightM] = useState(50);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  // Universal gravitation interactive calculator
  const [m1Exp, setM1Exp] = useState(24); // ~Earth mass
  const [m2Kg, setM2Kg] = useState(70);
  const [distKm, setDistKm] = useState(6371);

  const wA = WORLDS[worldA];
  const wB = WORLDS[worldB];
  const tDropA = Math.sqrt((2 * heightM) / wA.g);
  const tDropB = Math.sqrt((2 * heightM) / wB.g);
  const maxT = Math.max(tDropA, tDropB);

  const yA = Math.min(heightM, 0.5 * wA.g * elapsed * elapsed);
  const yB = Math.min(heightM, 0.5 * wB.g * elapsed * elapsed);

  const G = 6.674e-11;
  const m1 = 5.972 * Math.pow(10, m1Exp - 24) * 1e24;
  const rMeters = distKm * 1000;
  const gravForce = (G * m1 * m2Kg) / (rMeters * rMeters);

  useEffect(() => {
    onParamsChange?.({
      planetA: wA.name,
      planetB: wB.name,
      mass_kg: massKg,
      height_m: heightM,
      earthWeight_N: (massKg * 9.81).toFixed(1),
    });
  }, [wA.name, wB.name, massKg, heightM, onParamsChange]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setElapsed((prev) => {
        const next = prev + dt;
        if (next >= maxT) {
          setRunning(false);
          return maxT;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, maxT]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Drop Tower Stage */}
        <div className="lg:col-span-7 glass-panel-solid rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>Vacuum Free-Fall Drop Comparison ({heightM} m)</span>
            <span className="font-mono">t = {elapsed.toFixed(2)} s</span>
          </div>

          <div className="grid grid-cols-2 gap-6 py-2">
            {[
              { w: wA, y: yA, tFull: tDropA },
              { w: wB, y: yB, tFull: tDropB },
            ].map(({ w, y, tFull }, idx) => (
              <div key={idx} className="flex flex-col items-center gap-2">
                <div className="text-center">
                  <div className="font-display text-lg font-semibold text-slate-900 dark:text-white">{w.name}</div>
                  <div className="font-mono text-xs" style={{ color: w.color }}>g = {w.g.toFixed(2)} m/s²</div>
                </div>
                <div className="relative w-24 h-64 rounded-xl bg-slate-100 dark:bg-[#060A12] border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div
                    className="absolute left-1/2 -translate-x-1/2 w-8 h-8 rounded-full border-2 border-white shadow-lg"
                    style={{
                      backgroundColor: w.color,
                      top: `${8 + (y / heightM) * 204}px`,
                    }}
                  />
                  <div className="absolute bottom-2 inset-x-0 text-center font-mono text-[10px] text-slate-500">
                    {y >= heightM - 0.01 ? `Landed ${tFull.toFixed(2)}s` : `${y.toFixed(1)} m`}
                  </div>
                </div>
                <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                  Weight: {(massKg * w.g).toFixed(0)} N
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="lg:col-span-5 glass-panel-solid rounded-xl p-5 flex flex-col gap-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setElapsed(0);
                setRunning(true);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Drop Simultaneously
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setElapsed(0);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="grav-a" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Tower A</label>
              <select
                id="grav-a"
                value={worldA}
                onChange={(e) => { setWorldA(Number(e.target.value)); setElapsed(0); setRunning(false); }}
                className="w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {WORLDS.map((w, i) => <option key={w.id} value={i}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="grav-b" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Tower B</label>
              <select
                id="grav-b"
                value={worldB}
                onChange={(e) => { setWorldB(Number(e.target.value)); setElapsed(0); setRunning(false); }}
                className="w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {WORLDS.map((w, i) => <option key={w.id} value={i}>{w.name}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="grav-mass" className="text-slate-700 dark:text-slate-300 font-medium">Object Mass</label>
                <span className="font-mono text-cyan-600 dark:text-cyan-400">{massKg} kg</span>
              </div>
              <input id="grav-mass" type="range" min={1} max={150} value={massKg} onChange={(e) => setMassKg(Number(e.target.value))} className="lab-slider" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label htmlFor="grav-h" className="text-slate-700 dark:text-slate-300 font-medium">Drop Height</label>
                <span className="font-mono text-cyan-600 dark:text-cyan-400">{heightM} m</span>
              </div>
              <input id="grav-h" type="range" min={10} max={200} step={5} value={heightM} onChange={(e) => { setHeightM(Number(e.target.value)); setElapsed(0); setRunning(false); }} className="lab-slider" />
            </div>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-400 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            Notice that changing Mass updates Weight (<span className="font-mono">W = mg</span>) but does <strong>not</strong> change drop time in a vacuum!
          </div>
        </div>
      </div>

      {/* Inverse-Square Universal Gravitation Explorer */}
      <div className="glass-panel-solid rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Universal Gravitation Force Explorer
          </h3>
          <span className="font-mono text-sm font-semibold text-cyan-600 dark:text-cyan-400">
            F = {gravForce >= 1000 ? gravForce.toExponential(2) : gravForce.toFixed(2)} N
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span>Primary Body Mass (m₁)</span>
              <span className="font-mono">5.97 × 10^{m1Exp} kg</span>
            </div>
            <input type="range" min={22} max={27} step={1} value={m1Exp} onChange={(e) => setM1Exp(Number(e.target.value))} className="lab-slider" />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span>Test Mass (m₂)</span>
              <span className="font-mono">{m2Kg} kg</span>
            </div>
            <input type="range" min={10} max={500} step={10} value={m2Kg} onChange={(e) => setM2Kg(Number(e.target.value))} className="lab-slider" />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span>Center Distance (r)</span>
              <span className="font-mono">{distKm.toLocaleString()} km</span>
            </div>
            <input type="range" min={2000} max={40000} step={250} value={distKm} onChange={(e) => setDistKm(Number(e.target.value))} className="lab-slider" />
          </div>
        </div>
      </div>
    </div>
  );
}
