import { useEffect, useState } from 'react';

interface PhotosynthesisSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

const LIGHT_COLORS = [
  { id: 'white', label: 'White (Full)', eff: 1.0, hex: '#fef08a' },
  { id: 'blue', label: 'Blue (450 nm)', eff: 0.92, hex: '#38bdf8' },
  { id: 'red', label: 'Red (660 nm)', eff: 0.88, hex: '#f87171' },
  { id: 'green', label: 'Green (540 nm)', eff: 0.16, hex: '#4ade80' },
];

function computeRate(light: number, co2: number, tempC: number, eff: number): number {
  const lightFactor = light / (light + 22);
  const co2Factor = co2 / (co2 + 18);
  const limiting = Math.min(lightFactor, co2Factor);
  // Gaussian-like enzyme optimum peaking around 28°C
  const tempFactor =
    tempC > 43 ? 0 : Math.exp(-Math.pow((tempC - 28) / 14, 2));
  return Math.max(0, Math.min(100, limiting * tempFactor * eff * 125));
}

export function PhotosynthesisSim({ onParamsChange }: PhotosynthesisSimProps) {
  const [light, setLight] = useState(70);
  const [co2, setCo2] = useState(55);
  const [tempC, setTempC] = useState(26);
  const [colorId, setColorId] = useState('white');

  const lc = LIGHT_COLORS.find((c) => c.id === colorId) || LIGHT_COLORS[0];
  const rate = computeRate(light, co2, tempC, lc.eff);
  const bubblesPerMin = Math.round(rate * 0.65);

  const limitingLabel =
    tempC > 40 || tempC < 8
      ? 'Temperature (Enzyme activity)'
      : lc.id === 'green'
      ? 'Wavelength (Chlorophyll reflects green)'
      : light < co2
      ? 'Light Intensity'
      : 'CO₂ Availability';

  useEffect(() => {
    onParamsChange?.({
      lightIntensity_pct: light,
      co2_pct: co2,
      temperature_C: tempC,
      lightColor: lc.label,
      o2BubblesPerMin: bubblesPerMin,
    });
  }, [light, co2, tempC, lc.label, bubblesPerMin, onParamsChange]);

  // Build curve points across light 0..100 for current CO2/Temp/Color
  const curvePts = Array.from({ length: 21 }).map((_, i) => {
    const lx = i * 5;
    const ry = computeRate(lx, co2, tempC, lc.eff);
    return `${28 + (lx / 100) * 260},${112 - (ry / 100) * 92}`;
  });

  const bubbleCount = Math.min(16, Math.max(0, Math.round(rate / 6.5)));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Aquatic Plant Beaker + Curve */}
      <div className="lg:col-span-7 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400">
          <span>Elodea Aquatic Plant Chamber</span>
          <span className="font-mono text-emerald-600 dark:text-emerald-400">
            {bubblesPerMin} O₂ bubbles/min
          </span>
        </div>

        <div className="flex-1 min-h-[380px] p-5 bg-slate-100/70 dark:bg-[#060A12] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-center gap-6 flex-wrap">
            {/* Lamp + Plant SVG */}
            <svg viewBox="0 0 360 220" className="w-full max-w-[360px] h-52">
              <style>{`
                @keyframes o2Rise {
                  0% { transform: translateY(0px); opacity: 0.9; }
                  100% { transform: translateY(-110px); opacity: 0; }
                }
                .o2-bub { animation: o2Rise linear infinite; }
              `}</style>
              {/* Light beam */}
              <polygon
                points="74,64 176,120 176,196 74,104"
                fill={lc.hex}
                opacity={(light / 100) * 0.28}
              />
              {/* Lamp housing */}
              <rect x="28" y="66" width="44" height="36" rx="6" fill="#334155" stroke={lc.hex} strokeWidth="2" />
              <circle cx="72" cy="84" r="10" fill={lc.hex} opacity={0.25 + (light / 100) * 0.75} />

              {/* Water inside beaker */}
              <rect x="166" y="48" width="144" height="154" rx="6" fill="rgba(14,165,233,0.18)" />

              {/* Plant leaves */}
              <g fill="#10b981" stroke="#059669" strokeWidth="1.5">
                <line x1="238" y1="196" x2="238" y2="92" stroke="#059669" strokeWidth="4" />
                {[178, 158, 138, 118, 102].map((ly) => (
                  <g key={ly}>
                    <ellipse cx="222" cy={ly} rx="16" ry="6" transform={`rotate(-18 222 ${ly})`} />
                    <ellipse cx="254" cy={ly} rx="16" ry="6" transform={`rotate(18 254 ${ly})`} />
                  </g>
                ))}
              </g>

              {/* Rising Oxygen Bubbles */}
              {Array.from({ length: bubbleCount }).map((_, i) => (
                <circle
                  key={i}
                  cx={224 + ((i * 11) % 30)}
                  cy={168}
                  r={2.5 + (i % 2) * 1.2}
                  fill="#a5f3fc"
                  className="o2-bub"
                  style={{
                    animationDuration: `${Math.max(0.8, 3.0 - rate / 45)}s`,
                    animationDelay: `${i * 0.25}s`,
                  }}
                />
              ))}

              {/* Beaker rim */}
              <path d="M 160 40 L 166 46 L 166 196 Q 166 204 174 204 L 302 204 Q 310 204 310 196 L 310 46 L 316 40" fill="none" stroke="rgba(148,163,184,0.85)" strokeWidth="3.5" />
            </svg>
          </div>

          {/* Live Light Response Curve */}
          <div className="rounded-lg bg-white/80 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 p-3">
            <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
              <span>Rate vs. Light Intensity</span>
              <span>Current Rate: {rate.toFixed(0)}%</span>
            </div>
            <svg viewBox="0 0 300 126" className="w-full h-28">
              <line x1="28" y1="112" x2="290" y2="112" stroke="#64748b" strokeWidth="1" />
              <line x1="28" y1="18" x2="28" y2="112" stroke="#64748b" strokeWidth="1" />
              <polyline points={curvePts.join(' ')} fill="none" stroke="#10b981" strokeWidth="2.5" />
              <circle
                cx={28 + (light / 100) * 260}
                cy={112 - (rate / 100) * 92}
                r="5"
                fill="#06b6d4"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text x="158" y="124" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
                Light Intensity (0–100%)
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="lg:col-span-5 glass-panel-solid rounded-xl p-5 flex flex-col gap-5">
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="ph-light" className="text-slate-700 dark:text-slate-300 font-medium">Light Intensity</label>
              <span className="font-mono text-amber-600 dark:text-amber-400">{light}%</span>
            </div>
            <input id="ph-light" type="range" min={0} max={100} step={1} value={light} onChange={(e) => setLight(Number(e.target.value))} className="lab-slider" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="ph-co2" className="text-slate-700 dark:text-slate-300 font-medium">CO₂ Availability</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{co2}%</span>
            </div>
            <input id="ph-co2" type="range" min={0} max={100} step={1} value={co2} onChange={(e) => setCo2(Number(e.target.value))} className="lab-slider" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="ph-temp" className="text-slate-700 dark:text-slate-300 font-medium">Temperature</label>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">{tempC} °C</span>
            </div>
            <input id="ph-temp" type="range" min={5} max={45} step={1} value={tempC} onChange={(e) => setTempC(Number(e.target.value))} className="lab-slider" />
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">Light Color / Wavelength</div>
            <div className="grid grid-cols-2 gap-1.5">
              {LIGHT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColorId(c.id)}
                  className={`flex items-center gap-2 px-3 py-2 text-xs rounded-lg border cursor-pointer ${
                    colorId === c.id
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-slate-900 dark:text-white font-medium'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: c.hex }} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
          <div className="font-mono text-emerald-700 dark:text-emerald-400 font-medium">
            6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂
          </div>
          <div className="text-slate-600 dark:text-slate-300">
            Current limiting factor: <strong className="text-slate-900 dark:text-white">{limitingLabel}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
