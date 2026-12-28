import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

interface EcosystemSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

interface PopSample {
  grass: number;
  rabbits: number;
  foxes: number;
}

export function EcosystemSim({ onParamsChange }: EcosystemSimProps) {
  const [initGrass, setInitGrass] = useState(70);
  const [initRabbits, setInitRabbits] = useState(34);
  const [initFoxes, setInitFoxes] = useState(10);
  const [regrowth, setRegrowth] = useState(1.2);
  const [running, setRunning] = useState(true);

  const [history, setHistory] = useState<PopSample[]>([
    { grass: 70, rabbits: 34, foxes: 10 },
  ]);

  const current = history[history.length - 1];

  useEffect(() => {
    onParamsChange?.({
      grass_pct: Math.round(current.grass),
      rabbits: Math.round(current.rabbits),
      foxes: Math.round(current.foxes),
    });
  }, [current, onParamsChange]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setHistory((prev) => {
        const last = prev[prev.length - 1];
        // Coupled Lotka-Volterra with carrying capacity for grass
        const dt = 0.14;
        const g = Math.max(2, last.grass);
        const r = Math.max(0, last.rabbits);
        const f = Math.max(0, last.foxes);

        const dg = (0.38 * regrowth * g * (1 - g / 100) - 0.0085 * g * r) * dt;
        const dr = (0.011 * g * r - 0.24 * r - 0.028 * r * f) * dt;
        const df = (0.014 * r * f - 0.34 * f) * dt;

        const next: PopSample = {
          grass: Math.max(0, Math.min(100, g + dg)),
          rabbits: r < 0.4 ? 0 : Math.min(100, r + dr),
          foxes: f < 0.3 ? 0 : Math.min(60, f + df),
        };
        return [...prev.slice(-89), next];
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [running, regrowth]);

  const reset = () => {
    setHistory([{ grass: initGrass, rabbits: initRabbits, foxes: initFoxes }]);
  };

  const statusText =
    current.rabbits < 1
      ? 'Herbivores extinct — vegetation recovers toward carrying capacity.'
      : current.foxes < 1
      ? 'Predators absent — rabbit population surges and strains plant biomass.'
      : current.grass < 15
      ? 'Overgrazing warning — plants depleted, herbivores will decline next.'
      : 'Dynamic equilibrium — coupled predator-prey oscillations active.';

  const toPolyline = (key: keyof PopSample, maxVal: number) =>
    history
      .map((pt, idx) => {
        const x = 32 + (idx / Math.max(1, history.length - 1)) * 560;
        const y = 210 - (pt[key] / maxVal) * 180;
        return `${x},${y}`;
      })
      .join(' ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <div className="lg:col-span-8 glass-panel-solid rounded-xl p-5 flex flex-col gap-4">
        {/* Food Chain Flow Row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
            <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">Producers (Grass)</div>
            <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-white mt-0.5">
              {Math.round(current.grass)}%
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25">
            <div className="text-xs text-cyan-700 dark:text-cyan-300 font-medium">Herbivores (Rabbits)</div>
            <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-white mt-0.5">
              {Math.round(current.rabbits)}
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-violet-500/10 border border-violet-500/25">
            <div className="text-xs text-violet-700 dark:text-violet-300 font-medium">Carnivores (Foxes)</div>
            <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-white mt-0.5">
              {Math.round(current.foxes)}
            </div>
          </div>
        </div>

        {/* Live Population Time-Series Chart */}
        <div className="flex-1 min-h-[260px] rounded-xl bg-slate-100/70 dark:bg-[#060A12] border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-center">
          <svg viewBox="0 0 612 232" className="w-full h-56">
            {[0, 25, 50, 75, 100].map((v) => {
              const y = 210 - (v / 100) * 180;
              return (
                <g key={v}>
                  <line x1="32" y1={y} x2="592" y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
                  <text x="26" y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                    {v}
                  </text>
                </g>
              );
            })}
            <polyline points={toPolyline('grass', 100)} fill="none" stroke="#10b981" strokeWidth="2.5" />
            <polyline points={toPolyline('rabbits', 100)} fill="none" stroke="#06b6d4" strokeWidth="2.5" />
            <polyline points={toPolyline('foxes', 60)} fill="none" stroke="#a78bfa" strokeWidth="2.5" />
          </svg>
          <div className="flex flex-wrap gap-5 justify-center text-xs font-mono mt-1">
            <span className="text-emerald-600 dark:text-emerald-400">― Grass Biomass (%)</span>
            <span className="text-cyan-600 dark:text-cyan-400">― Rabbits (count)</span>
            <span className="text-violet-600 dark:text-violet-400">― Foxes (scaled ×1.67)</span>
          </div>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300 px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
          {statusText}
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
            onClick={reset}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="eco-g" className="text-slate-700 dark:text-slate-300 font-medium">Initial Grass</label>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">{initGrass}%</span>
            </div>
            <input id="eco-g" type="range" min={15} max={100} value={initGrass} onChange={(e) => setInitGrass(Number(e.target.value))} className="lab-slider" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="eco-r" className="text-slate-700 dark:text-slate-300 font-medium">Initial Rabbits</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{initRabbits}</span>
            </div>
            <input id="eco-r" type="range" min={0} max={80} value={initRabbits} onChange={(e) => setInitRabbits(Number(e.target.value))} className="lab-slider" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="eco-f" className="text-slate-700 dark:text-slate-300 font-medium">Initial Foxes</label>
              <span className="font-mono text-violet-600 dark:text-violet-400">{initFoxes}</span>
            </div>
            <input id="eco-f" type="range" min={0} max={35} value={initFoxes} onChange={(e) => setInitFoxes(Number(e.target.value))} className="lab-slider" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="eco-rate" className="text-slate-700 dark:text-slate-300 font-medium">Plant Regrowth Rate</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{regrowth.toFixed(1)}×</span>
            </div>
            <input id="eco-rate" type="range" min={0.4} max={2.4} step={0.1} value={regrowth} onChange={(e) => setRegrowth(Number(e.target.value))} className="lab-slider" />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Live Perturbations</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setHistory((prev) => [...prev, { ...prev[prev.length - 1], rabbits: Math.min(100, prev[prev.length - 1].rabbits + 18) }])}
              className="px-2.5 py-2 text-xs rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 cursor-pointer"
            >
              +18 Rabbits
            </button>
            <button
              type="button"
              onClick={() => setHistory((prev) => [...prev, { ...prev[prev.length - 1], foxes: Math.min(60, prev[prev.length - 1].foxes + 8) }])}
              className="px-2.5 py-2 text-xs rounded-lg border border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300 cursor-pointer"
            >
              +8 Foxes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
