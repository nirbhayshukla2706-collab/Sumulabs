import { useEffect, useState } from 'react';

interface PhSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

const SOLUTIONS = [
  { name: 'Battery Acid', pH: 1.0 },
  { name: 'Lemon Juice', pH: 2.2 },
  { name: 'Vinegar', pH: 2.9 },
  { name: 'Coffee', pH: 5.0 },
  { name: 'Milk', pH: 6.5 },
  { name: 'Pure Water', pH: 7.0 },
  { name: 'Baking Soda', pH: 8.3 },
  { name: 'Soap Solution', pH: 10.0 },
  { name: 'Ammonia', pH: 11.5 },
  { name: 'Bleach', pH: 12.6 },
  { name: 'Drain Cleaner', pH: 13.8 },
];

function getPhColor(pH: number): string {
  const stops = [
    [0, '#dc2626'],
    [2, '#ea580c'],
    [4, '#f59e0b'],
    [6, '#a3e635'],
    [7, '#10b981'],
    [8, '#06b6d4'],
    [10, '#2563eb'],
    [12, '#6366f1'],
    [14, '#7c3aed'],
  ] as [number, string][];
  for (let i = 0; i < stops.length - 1; i++) {
    if (pH >= stops[i][0] && pH <= stops[i + 1][0]) {
      return stops[i][1];
    }
  }
  return '#10b981';
}

export function PhSim({ onParamsChange }: PhSimProps) {
  const [basePh, setBasePh] = useState(2.2);
  const [waterDilutionPct, setWaterDilutionPct] = useState(0); // 0 to 90%

  // Physically realistic dilution moves pH toward 7 logarithmically
  const factor = 1 - waterDilutionPct / 100;
  const effectivePh =
    basePh < 7
      ? -Math.log10(Math.pow(10, -basePh) * factor + Math.pow(10, -7) * (1 - factor))
      : basePh > 7
      ? 14 + Math.log10(Math.pow(10, -(14 - basePh)) * factor + Math.pow(10, -7) * (1 - factor))
      : 7;

  const pH = Math.max(0, Math.min(14, effectivePh));
  const pOH = 14 - pH;
  const hConc = Math.pow(10, -pH);
  const ohConc = Math.pow(10, -pOH);
  const color = getPhColor(pH);
  const classification = pH < 6.8 ? 'Acidic' : pH > 7.2 ? 'Basic (Alkaline)' : 'Neutral';

  useEffect(() => {
    onParamsChange?.({
      pH: pH.toFixed(2),
      classification,
      dilution_pct: waterDilutionPct,
    });
  }, [pH, classification, waterDilutionPct, onParamsChange]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Beaker + Scale Stage */}
      <div className="lg:col-span-7 glass-panel-solid rounded-xl p-6 flex flex-col justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 py-4">
          {/* Animated pH Beaker */}
          <svg viewBox="0 0 200 220" className="w-48 h-52 shrink-0">
            <rect
              x="36"
              y={192 - (85 + waterDilutionPct * 0.45)}
              width="128"
              height={85 + waterDilutionPct * 0.45}
              rx="6"
              fill={color}
              fillOpacity="0.82"
              style={{ transition: 'all 0.35s ease' }}
            />
            {/* Beaker outline */}
            <path
              d="M 28 34 L 36 42 L 36 186 Q 36 196 46 196 L 154 196 Q 164 196 164 186 L 164 42 L 172 34"
              fill="none"
              stroke="rgba(148,163,184,0.85)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Litmus strip */}
            <rect x="92" y="18" width="16" height="118" rx="2" fill={color} stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
            <text x="100" y="170" textAnchor="middle" className="fill-white font-mono text-xl font-bold">
              {pH.toFixed(1)}
            </text>
          </svg>

          <div className="space-y-3 text-center sm:text-left">
            <div className="text-xs text-slate-500 dark:text-slate-400">Universal Indicator Result</div>
            <div className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
              {classification}
            </div>
            <div className="space-y-1 font-mono text-xs text-slate-600 dark:text-slate-300">
              <div>[H⁺] = {hConc.toExponential(2)} mol/L</div>
              <div>[OH⁻] = {ohConc.toExponential(2)} mol/L</div>
              <div>pOH = {pOH.toFixed(2)}</div>
            </div>
          </div>
        </div>

        {/* Continuous pH Gradient Bar */}
        <div className="space-y-2">
          <div className="relative h-6 rounded-lg overflow-hidden" style={{ background: 'linear-gradient(90deg, #dc2626 0%, #ea580c 14%, #f59e0b 28%, #a3e635 42%, #10b981 50%, #06b6d4 60%, #2563eb 74%, #6366f1 86%, #7c3aed 100%)' }}>
            <div
              className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_8px_rgba(0,0,0,0.6)] transition-[left] duration-150"
              style={{ left: `${(pH / 14) * 100}%` }}
            />
          </div>
          <div className="flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
            <span>0 Acidic</span>
            <span>7 Neutral</span>
            <span>14 Basic</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="lg:col-span-5 glass-panel-solid rounded-xl p-5 flex flex-col gap-5">
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="ph-slider" className="text-slate-700 dark:text-slate-300 font-medium">Base Solution pH</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{basePh.toFixed(1)}</span>
            </div>
            <input id="ph-slider" type="range" min={0} max={14} step={0.1} value={basePh} onChange={(e) => setBasePh(Number(e.target.value))} className="lab-slider" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="ph-dil" className="text-slate-700 dark:text-slate-300 font-medium">Dilute with Pure Water</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{waterDilutionPct}%</span>
            </div>
            <input id="ph-dil" type="range" min={0} max={90} step={5} value={waterDilutionPct} onChange={(e) => setWaterDilutionPct(Number(e.target.value))} className="lab-slider" />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Common Substance Presets</div>
          <div className="flex flex-wrap gap-1.5">
            {SOLUTIONS.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => {
                  setBasePh(s.pH);
                  setWaterDilutionPct(0);
                }}
                className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                  Math.abs(basePh - s.pH) < 0.05 && waterDilutionPct === 0
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-700 dark:text-cyan-300 font-medium'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40'
                }`}
              >
                {s.name} ({s.pH})
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
