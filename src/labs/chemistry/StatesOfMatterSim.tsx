import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

interface StatesOfMatterSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

const SUBSTANCES = [
  { id: 'water', name: 'Water (H₂O)', meltK: 273, boilK: 373, color: '#38bdf8' },
  { id: 'neon', name: 'Neon (Ne)', meltK: 25, boilK: 27, color: '#a78bfa' },
  { id: 'oxygen', name: 'Oxygen (O₂)', meltK: 54, boilK: 90, color: '#22d3ee' },
  { id: 'co2', name: 'Carbon Dioxide (CO₂)', meltK: 195, boilK: 217, color: '#34d399' },
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseX: number;
  baseY: number;
}

export function StatesOfMatterSim({ onParamsChange }: StatesOfMatterSimProps) {
  const [subIdx, setSubIdx] = useState(0);
  const [tempK, setTempK] = useState(300);
  const [running, setRunning] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const paramsRef = useRef({ subIdx, tempK, running });
  paramsRef.current = { subIdx, tempK, running };

  const sub = SUBSTANCES[subIdx];
  const phase = tempK < sub.meltK ? 'Solid' : tempK < sub.boilK ? 'Liquid' : 'Gas';
  const tempC = tempK - 273.15;
  const relPressure = phase === 'Solid' ? 0.15 : phase === 'Liquid' ? 0.45 : Math.min(9.9, (tempK / sub.boilK) * 1.4);

  useEffect(() => {
    onParamsChange?.({
      substance: sub.name,
      temperature_K: tempK,
      temperature_C: tempC.toFixed(1),
      phase,
    });
  }, [sub.name, tempK, tempC, phase, onParamsChange]);

  const initParticles = () => {
    const arr: Particle[] = [];
    const cols = 8;
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = 0.25 + (c / (cols - 1)) * 0.5;
        const by = 0.58 + (r / (rows - 1)) * 0.34;
        arr.push({
          x: bx,
          y: by,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          baseX: bx,
          baseY: by,
        });
      }
    }
    particlesRef.current = arr;
  };

  useEffect(() => {
    initParticles();
  }, []);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
          canvas.width = Math.round(rect.width * dpr);
          canvas.height = Math.round(rect.height * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const w = rect.width;
          const h = rect.height;
          const isDark = document.documentElement.classList.contains('dark');
          ctx.clearRect(0, 0, w, h);

          const { subIdx: si, tempK: T, running: run } = paramsRef.current;
          const s = SUBSTANCES[si];
          const curPhase = T < s.meltK ? 'Solid' : T < s.boilK ? 'Liquid' : 'Gas';
          const speedScale = Math.sqrt(Math.max(T, 10) / 300);

          const particles = particlesRef.current;
          if (run) {
            particles.forEach((p) => {
              if (curPhase === 'Solid') {
                // Vibrate tightly around crystalline lattice anchor
                const jitter = 0.008 * speedScale;
                p.x = p.baseX + (Math.random() - 0.5) * jitter;
                p.y = p.baseY + (Math.random() - 0.5) * jitter;
              } else if (curPhase === 'Liquid') {
                p.vx += (Math.random() - 0.5) * 0.45 * speedScale;
                p.vy += (0.8 + (Math.random() - 0.5) * 0.35) * dt * 2.2;
                p.vx *= 0.96;
                p.vy *= 0.96;
                p.x += p.vx * dt * 0.42;
                p.y += p.vy * dt * 0.42;
                if (p.x < 0.08) { p.x = 0.08; p.vx = Math.abs(p.vx); }
                if (p.x > 0.92) { p.x = 0.92; p.vx = -Math.abs(p.vx); }
                if (p.y > 0.94) { p.y = 0.94; p.vy = -Math.abs(p.vy) * 0.6; }
                if (p.y < 0.42) { p.y = 0.42; p.vy = Math.abs(p.vy); }
              } else {
                const mag = Math.hypot(p.vx, p.vy) || 0.2;
                const target = 0.65 * speedScale;
                p.vx = (p.vx / mag) * target;
                p.vy = (p.vy / mag) * target;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.x < 0.05) { p.x = 0.05; p.vx = Math.abs(p.vx); }
                if (p.x > 0.95) { p.x = 0.95; p.vx = -Math.abs(p.vx); }
                if (p.y < 0.06) { p.y = 0.06; p.vy = Math.abs(p.vy); }
                if (p.y > 0.94) { p.y = 0.94; p.vy = -Math.abs(p.vy); }
              }
            });
          }

          // Container box
          ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.35)' : 'rgba(71,85,105,0.4)';
          ctx.lineWidth = 2;
          ctx.strokeRect(16, 16, w - 32, h - 32);

          // Draw particles
          particles.forEach((p) => {
            const px = 22 + p.x * (w - 44);
            const py = 22 + p.y * (h - 44);
            ctx.beginPath();
            ctx.arc(px, py, 9, 0, Math.PI * 2);
            ctx.fillStyle = s.color;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.45)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          });

          // Phase label watermark inside chamber corner
          ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
          ctx.font = '600 13px "JetBrains Mono", monospace';
          ctx.fillText(`Phase: ${curPhase}`, 30, 42);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <div className="lg:col-span-8 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400">
          <span>Molecular Chamber — {sub.name}</span>
          <span className="font-mono">{tempK} K ({tempC.toFixed(1)} °C)</span>
        </div>
        <div className="relative flex-1 min-h-[360px] bg-slate-100/70 dark:bg-[#060A12]">
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>
      </div>

      <div className="lg:col-span-4 glass-panel-solid rounded-xl p-5 flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => {
              initParticles();
              setTempK(sub.meltK + Math.round((sub.boilK - sub.meltK) / 2));
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">Substance</div>
          <div className="grid grid-cols-2 gap-1.5">
            {SUBSTANCES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSubIdx(idx)}
                className={`px-2.5 py-2 text-xs rounded-lg border text-left cursor-pointer transition-colors ${
                  subIdx === idx
                    ? 'bg-violet-500/15 border-violet-500/40 text-violet-700 dark:text-violet-300 font-medium'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <label htmlFor="mat-temp" className="text-slate-700 dark:text-slate-300 font-medium">Temperature</label>
            <span className="font-mono text-cyan-600 dark:text-cyan-400">{tempK} K</span>
          </div>
          <input id="mat-temp" type="range" min={10} max={600} step={1} value={tempK} onChange={(e) => setTempK(Number(e.target.value))} className="lab-slider" />
          <div className="flex gap-1.5 mt-2">
            <button type="button" onClick={() => setTempK(Math.max(10, sub.meltK - 18))} className="px-2.5 py-1 text-xs rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
              Solid
            </button>
            <button type="button" onClick={() => setTempK(Math.round((sub.meltK + sub.boilK) / 2))} className="px-2.5 py-1 text-xs rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
              Liquid
            </button>
            <button type="button" onClick={() => setTempK(Math.min(600, sub.boilK + 80))} className="px-2.5 py-1 text-xs rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
              Gas
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Melting Point</div>
            <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{sub.meltK} K</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Boiling Point</div>
            <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{sub.boilK} K</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Current State</div>
            <div className="font-display text-lg font-semibold text-cyan-600 dark:text-cyan-400">{phase}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Rel. Pressure</div>
            <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white">{relPressure.toFixed(2)} atm</div>
          </div>
        </div>
      </div>
    </div>
  );
}
