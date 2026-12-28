import { useEffect, useState } from 'react';

interface OpticsSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

type OpticMode = 'lens-mirror' | 'snell';
type ElementType = 'converging-lens' | 'diverging-lens' | 'concave-mirror' | 'convex-mirror';

const MEDIA = [
  { name: 'Air', n: 1.0 },
  { name: 'Water', n: 1.33 },
  { name: 'Crown Glass', n: 1.52 },
  { name: 'Diamond', n: 2.42 },
];

export function OpticsSim({ onParamsChange }: OpticsSimProps) {
  const [mode, setMode] = useState<OpticMode>('lens-mirror');
  const [element, setElement] = useState<ElementType>('converging-lens');
  const [focalAbs, setFocalAbs] = useState(110); // px units scaled as cm (10 px = 1 cm)
  const [objDist, setObjDist] = useState(210);
  const [objHeight, setObjHeight] = useState(64);

  // Snell's Law state
  const [n1Idx, setN1Idx] = useState(0);
  const [n2Idx, setN2Idx] = useState(1);
  const [incAngle, setIncAngle] = useState(40);

  const isMirror = element.includes('mirror');
  const f = element === 'converging-lens' || element === 'concave-mirror' ? focalAbs : -focalAbs;
  const denom = 1 / f - 1 / objDist;
  const di = Math.abs(denom) < 1e-4 ? Infinity : 1 / denom;
  const mag = Number.isFinite(di) ? -di / objDist : Infinity;
  const imgHeight = Number.isFinite(mag) ? mag * objHeight : 0;

  const isReal = Number.isFinite(di) && di > 0;
  const isUpright = Number.isFinite(mag) && mag > 0;

  // Snell calculations
  const n1 = MEDIA[n1Idx].n;
  const n2 = MEDIA[n2Idx].n;
  const theta1Rad = (incAngle * Math.PI) / 180;
  const sinTheta2 = (n1 / n2) * Math.sin(theta1Rad);
  const isTIR = sinTheta2 > 1;
  const theta2Deg = isTIR ? 0 : (Math.asin(sinTheta2) * 180) / Math.PI;
  const criticalDeg = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;

  useEffect(() => {
    if (mode === 'lens-mirror') {
      onParamsChange?.({
        element,
        focalLength_cm: (f / 10).toFixed(1),
        objectDist_cm: (objDist / 10).toFixed(1),
        imageDist_cm: Number.isFinite(di) ? (di / 10).toFixed(1) : '∞',
        magnification: Number.isFinite(mag) ? mag.toFixed(2) : '∞',
      });
    } else {
      onParamsChange?.({
        n1: n1,
        n2: n2,
        incidentAngle_deg: incAngle,
        refractedAngle_deg: isTIR ? 'Total Internal Reflection' : theta2Deg.toFixed(1),
      });
    }
  }, [mode, element, f, objDist, di, mag, n1, n2, incAngle, isTIR, theta2Deg, onParamsChange]);

  // SVG coordinate helpers for lens/mirror mode
  const cx = 320;
  const cy = 180;
  const objX = cx - objDist;
  const objTopY = cy - objHeight;
  const imgX = Number.isFinite(di) ? (isMirror ? cx - di : cx + di) : cx + 400;
  const imgTopY = cy - imgHeight;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <div className="lg:col-span-8 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 text-xs">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('lens-mirror')}
              className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                mode === 'lens-mirror'
                  ? 'bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Mirrors & Lenses
            </button>
            <button
              type="button"
              onClick={() => setMode('snell')}
              className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                mode === 'snell'
                  ? 'bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Snell’s Law Refraction
            </button>
          </div>
          <span className="font-mono text-slate-500 dark:text-slate-400">
            {mode === 'lens-mirror' ? 'Principal Ray Tracing' : 'Reflection & Refraction'}
          </span>
        </div>

        <div className="flex-1 min-h-[380px] flex items-center justify-center p-3 bg-slate-100/70 dark:bg-[#060A12]">
          {mode === 'lens-mirror' ? (
            <svg viewBox="0 0 640 360" className="w-full h-full max-h-[380px]">
              {/* Principal axis */}
              <line x1="16" y1={cy} x2="624" y2={cy} stroke="#475569" strokeWidth="1.5" strokeDasharray="4 4" />

              {/* Focal points */}
              <circle cx={cx - Math.abs(f)} cy={cy} r="4" fill="#f59e0b" />
              <text x={cx - Math.abs(f)} y={cy + 18} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-[11px] font-mono">F</text>
              <circle cx={cx + Math.abs(f)} cy={cy} r="4" fill="#f59e0b" />
              <text x={cx + Math.abs(f)} y={cy + 18} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-[11px] font-mono">F′</text>

              {/* Optical element */}
              {element === 'converging-lens' && (
                <path
                  d={`M ${cx} ${cy - 135} Q ${cx + 26} ${cy} ${cx} ${cy + 135} Q ${cx - 26} ${cy} ${cx} ${cy - 135} Z`}
                  fill="rgba(56,189,248,0.18)"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                />
              )}
              {element === 'diverging-lens' && (
                <path
                  d={`M ${cx - 18} ${cy - 135} L ${cx + 18} ${cy - 135} Q ${cx + 4} ${cy} ${cx + 18} ${cy + 135} L ${cx - 18} ${cy + 135} Q ${cx - 4} ${cy} ${cx - 18} ${cy - 135} Z`}
                  fill="rgba(56,189,248,0.18)"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                />
              )}
              {element === 'concave-mirror' && (
                <path
                  d={`M ${cx - 22} ${cy - 135} Q ${cx + 26} ${cy} ${cx - 22} ${cy + 135}`}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="4"
                />
              )}
              {element === 'convex-mirror' && (
                <path
                  d={`M ${cx + 22} ${cy - 135} Q ${cx - 26} ${cy} ${cx + 22} ${cy + 135}`}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="4"
                />
              )}

              {/* Principal rays */}
              {Number.isFinite(di) && (
                <>
                  {/* Ray 1: Parallel to axis */}
                  <line x1={objX} y1={objTopY} x2={cx} y2={objTopY} stroke="#22d3ee" strokeWidth="2" />
                  <line
                    x1={cx}
                    y1={objTopY}
                    x2={imgX}
                    y2={imgTopY}
                    stroke="#22d3ee"
                    strokeWidth="2"
                    strokeDasharray={isReal ? undefined : '5 5'}
                  />
                  {/* Ray 2: Through center vertex */}
                  <line
                    x1={objX}
                    y1={objTopY}
                    x2={imgX}
                    y2={imgTopY}
                    stroke="#a78bfa"
                    strokeWidth="1.8"
                    strokeDasharray={isReal ? undefined : '5 5'}
                  />
                </>
              )}

              {/* Object Arrow */}
              <g>
                <line x1={objX} y1={cy} x2={objX} y2={objTopY} stroke="#10b981" strokeWidth="4" />
                <polygon
                  points={`${objX},${objTopY - 8} ${objX - 7},${objTopY + 5} ${objX + 7},${objTopY + 5}`}
                  fill="#10b981"
                />
                <text x={objX} y={cy + 20} textAnchor="middle" className="fill-emerald-600 dark:fill-emerald-400 text-[11px] font-mono">
                  Object
                </text>
              </g>

              {/* Image Arrow */}
              {Number.isFinite(di) && imgX > -60 && imgX < 700 && Math.abs(imgHeight) < 300 && (
                <g opacity={isReal ? 1 : 0.72}>
                  <line
                    x1={imgX}
                    y1={cy}
                    x2={imgX}
                    y2={imgTopY}
                    stroke={isReal ? '#06b6d4' : '#f472b6'}
                    strokeWidth="4"
                    strokeDasharray={isReal ? undefined : '4 3'}
                  />
                  <polygon
                    points={
                      imgHeight >= 0
                        ? `${imgX},${imgTopY - 8} ${imgX - 7},${imgTopY + 5} ${imgX + 7},${imgTopY + 5}`
                        : `${imgX},${imgTopY + 8} ${imgX - 7},${imgTopY - 5} ${imgX + 7},${imgTopY - 5}`
                    }
                    fill={isReal ? '#06b6d4' : '#f472b6'}
                  />
                  <text
                    x={imgX}
                    y={cy + (imgHeight >= 0 ? 20 : -12)}
                    textAnchor="middle"
                    className="fill-cyan-600 dark:fill-cyan-400 text-[11px] font-mono"
                  >
                    {isReal ? 'Real Image' : 'Virtual Image'}
                  </text>
                </g>
              )}
            </svg>
          ) : (
            <svg viewBox="0 0 640 360" className="w-full h-full max-h-[380px]">
              {/* Top medium */}
              <rect x="0" y="0" width="640" height="180" fill={`rgba(56,189,248,${(n1 - 1) * 0.14 + 0.04})`} />
              {/* Bottom medium */}
              <rect x="0" y="180" width="640" height="180" fill={`rgba(139,92,246,${(n2 - 1) * 0.16 + 0.08})`} />
              {/* Boundary */}
              <line x1="0" y1="180" x2="640" y2="180" stroke="#94a3b8" strokeWidth="2" />
              {/* Normal line */}
              <line x1="320" y1="16" x2="320" y2="344" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 5" />

              {/* Incident ray */}
              <line
                x1={320 - Math.sin(theta1Rad) * 165}
                y1={180 - Math.cos(theta1Rad) * 165}
                x2={320}
                y2={180}
                stroke="#22d3ee"
                strokeWidth="3.5"
              />
              {/* Weak reflected ray (strong if TIR) */}
              <line
                x1={320}
                y1={180}
                x2={320 + Math.sin(theta1Rad) * 165}
                y2={180 - Math.cos(theta1Rad) * 165}
                stroke="#f59e0b"
                strokeWidth={isTIR ? 3.5 : 1.5}
                opacity={isTIR ? 1 : 0.45}
              />
              {/* Refracted ray */}
              {!isTIR && (
                <line
                  x1={320}
                  y1={180}
                  x2={320 + Math.sin((theta2Deg * Math.PI) / 180) * 165}
                  y2={180 + Math.cos((theta2Deg * Math.PI) / 180) * 165}
                  stroke="#a78bfa"
                  strokeWidth="3.5"
                />
              )}

              <text x="20" y="28" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-mono">
                Medium 1: {MEDIA[n1Idx].name} (n₁ = {n1.toFixed(2)})
              </text>
              <text x="20" y="340" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-mono">
                Medium 2: {MEDIA[n2Idx].name} (n₂ = {n2.toFixed(2)})
              </text>
              <text x="332" y="88" className="fill-cyan-600 dark:fill-cyan-400 text-[11px] font-mono">
                θ₁ = {incAngle}°
              </text>
              <text x="332" y="275" className="fill-violet-600 dark:fill-violet-400 text-[11px] font-mono">
                {isTIR ? 'Total Internal Reflection!' : `θ₂ = ${theta2Deg.toFixed(1)}°`}
              </text>
            </svg>
          )}
        </div>
      </div>

      <div className="lg:col-span-4 glass-panel-solid rounded-xl p-5 flex flex-col gap-5">
        {mode === 'lens-mirror' ? (
          <>
            <div>
              <div className="text-xs text-slate-700 dark:text-slate-300 font-medium mb-2">Optical Element</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['converging-lens', 'Converging Lens'],
                    ['diverging-lens', 'Diverging Lens'],
                    ['concave-mirror', 'Concave Mirror'],
                    ['convex-mirror', 'Convex Mirror'],
                  ] as [ElementType, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setElement(id)}
                    className={`px-2.5 py-2 text-xs rounded-lg border text-left transition-colors cursor-pointer ${
                      element === id
                        ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-700 dark:text-cyan-300 font-medium'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="opt-d" className="text-slate-700 dark:text-slate-300 font-medium">Object Distance (dₒ)</label>
                  <span className="font-mono text-cyan-600 dark:text-cyan-400">{(objDist / 10).toFixed(1)} cm</span>
                </div>
                <input id="opt-d" type="range" min={50} max={280} step={2} value={objDist} onChange={(e) => setObjDist(Number(e.target.value))} className="lab-slider" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="opt-f" className="text-slate-700 dark:text-slate-300 font-medium">Focal Length (|f|)</label>
                  <span className="font-mono text-amber-600 dark:text-amber-400">{(focalAbs / 10).toFixed(1)} cm</span>
                </div>
                <input id="opt-f" type="range" min={50} max={180} step={5} value={focalAbs} onChange={(e) => setFocalAbs(Number(e.target.value))} className="lab-slider" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="opt-h" className="text-slate-700 dark:text-slate-300 font-medium">Object Height (hₒ)</label>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">{(objHeight / 10).toFixed(1)} cm</span>
                </div>
                <input id="opt-h" type="range" min={24} max={100} step={2} value={objHeight} onChange={(e) => setObjHeight(Number(e.target.value))} className="lab-slider" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Image Distance (dᵢ)</div>
                <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white">
                  {Number.isFinite(di) ? `${(di / 10).toFixed(1)} cm` : '∞'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Magnification (M)</div>
                <div className="font-mono text-lg font-semibold text-cyan-600 dark:text-cyan-400">
                  {Number.isFinite(mag) ? `${mag.toFixed(2)}×` : '∞'}
                </div>
              </div>
              <div className="col-span-2 text-xs text-slate-600 dark:text-slate-300">
                Image Type:{' '}
                <span className="font-medium text-slate-900 dark:text-white">
                  {!Number.isFinite(di)
                    ? 'Formed at Infinity (no sharp image)'
                    : `${isReal ? 'Real' : 'Virtual'} · ${isUpright ? 'Upright' : 'Inverted'} · ${Math.abs(mag) > 1.02 ? 'Magnified' : Math.abs(mag) < 0.98 ? 'Reduced' : 'Same Size'}`}
                </span>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-4">
              <div>
                <label htmlFor="opt-m1" className="block text-xs text-slate-700 dark:text-slate-300 font-medium mb-1.5">
                  Incident Medium (n₁)
                </label>
                <select
                  id="opt-m1"
                  value={n1Idx}
                  onChange={(e) => setN1Idx(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  {MEDIA.map((m, idx) => (
                    <option key={m.name} value={idx}>{m.name} (n = {m.n.toFixed(2)})</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="opt-m2" className="block text-xs text-slate-700 dark:text-slate-300 font-medium mb-1.5">
                  Refracting Medium (n₂)
                </label>
                <select
                  id="opt-m2"
                  value={n2Idx}
                  onChange={(e) => setN2Idx(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  {MEDIA.map((m, idx) => (
                    <option key={m.name} value={idx}>{m.name} (n = {m.n.toFixed(2)})</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <label htmlFor="opt-inc" className="text-slate-700 dark:text-slate-300 font-medium">Incident Angle (θ₁)</label>
                  <span className="font-mono text-cyan-600 dark:text-cyan-400">{incAngle}°</span>
                </div>
                <input id="opt-inc" type="range" min={0} max={85} step={1} value={incAngle} onChange={(e) => setIncAngle(Number(e.target.value))} className="lab-slider" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Refracted Angle (θ₂)</div>
                <div className="font-mono text-lg font-semibold text-violet-600 dark:text-violet-400">
                  {isTIR ? 'TIR' : `${theta2Deg.toFixed(1)}°`}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Critical Angle (θ_c)</div>
                <div className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400">
                  {criticalDeg !== null ? `${criticalDeg.toFixed(1)}°` : 'None'}
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isTIR
                ? 'Because θ₁ exceeds the critical angle inside a denser medium, 100% of light reflects internally — the principle behind fiber optics.'
                : 'Light bends toward the normal when entering a denser medium (n₂ > n₁) and away from the normal when entering a less dense medium.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
