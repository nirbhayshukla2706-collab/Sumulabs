import { useEffect, useMemo, useRef, useState } from 'react';

interface MathLabProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

type MathMode = 'grapher' | 'geometry' | 'algebra';

const PRESETS = [
  { label: 'Quadratic', expr: 'a*x^2 + b*x + c', a: 0.5, b: 0, c: -2 },
  { label: 'Sine Wave', expr: 'a*sin(b*x) + c', a: 2.5, b: 1, c: 0 },
  { label: 'Cubic', expr: 'a*x^3 + b*x + c', a: 0.15, b: -1.5, c: 0 },
  { label: 'Absolute', expr: 'a*abs(x - b) + c', a: 1, b: 1, c: -2 },
];

function safeEvalMath(expr: string, x: number, a: number, b: number, c: number): number | null {
  try {
    const cleaned = expr
      .toLowerCase()
      .replaceAll('^', '**')
      .replace(/\b(sin|cos|tan|abs|sqrt|log|exp)\b/g, 'Math.$1')
      .replace(/\bpi\b/g, 'Math.PI');
    if (!/^[0-9xabc+\-*/().,\sMathsincoabqrtlgexpPI]+$/.test(cleaned)) return null;
    const fn = new Function('x', 'a', 'b', 'c', `return (${cleaned});`);
    const v = fn(x, a, b, c);
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

export function MathLab({ onParamsChange }: MathLabProps) {
  const [mode, setMode] = useState<MathMode>('grapher');

  // Grapher state
  const [expr, setExpr] = useState('a*x^2 + b*x + c');
  const [a, setA] = useState(0.5);
  const [b, setB] = useState(0);
  const [c, setC] = useState(-2);
  const [zoom, setZoom] = useState(1);
  const [probe, setProbe] = useState<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Geometry state
  const [sA, setSA] = useState(5);
  const [sB, setSB] = useState(6);
  const [sC, setSC] = useState(7);
  const [radius, setRadius] = useState(5);
  const [sectorDeg, setSectorDeg] = useState(120);

  // Algebra state
  const [algA, setAlgA] = useState(1);
  const [algB, setAlgB] = useState(-2);
  const [algC, setAlgC] = useState(-3);

  const validTri = sA + sB > sC && sA + sC > sB && sB + sC > sA;
  const triStats = useMemo(() => {
    if (!validTri) return null;
    const p = sA + sB + sC;
    const s = p / 2;
    const area = Math.sqrt(Math.max(0, s * (s - sA) * (s - sB) * (s - sC)));
    const angA = (Math.acos(Math.max(-1, Math.min(1, (sB * sB + sC * sC - sA * sA) / (2 * sB * sC)))) * 180) / Math.PI;
    const angB = (Math.acos(Math.max(-1, Math.min(1, (sA * sA + sC * sC - sB * sB) / (2 * sA * sC)))) * 180) / Math.PI;
    const angC = 180 - angA - angB;
    const maxAng = Math.max(angA, angB, angC);
    const kind = Math.abs(maxAng - 90) < 0.8 ? 'Right' : maxAng > 90 ? 'Obtuse' : 'Acute';
    const sidesKind = sA === sB && sB === sC ? 'Equilateral' : sA === sB || sB === sC || sA === sC ? 'Isosceles' : 'Scalene';
    return { p, area, angA, angB, angC, label: `${kind} ${sidesKind}` };
  }, [sA, sB, sC, validTri]);

  const disc = algB * algB - 4 * algA * algC;
  const roots =
    algA === 0
      ? algB !== 0
        ? [(-algC / algB).toFixed(2)]
        : ['No unique root']
      : disc > 0
      ? [((-algB + Math.sqrt(disc)) / (2 * algA)).toFixed(2), ((-algB - Math.sqrt(disc)) / (2 * algA)).toFixed(2)]
      : disc === 0
      ? [(-algB / (2 * algA)).toFixed(2)]
      : ['Complex (no real x-intercept)'];

  useEffect(() => {
    onParamsChange?.({
      module: mode,
      expression: mode === 'grapher' ? expr : `${algA}x² + ${algB}x + ${algC} = 0`,
      a,
      b,
      c,
    });
  }, [mode, expr, a, b, c, algA, algB, algC, onParamsChange]);

  // Draw 2D Graph Plotter
  useEffect(() => {
    if (mode !== 'grapher') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;
    const isDark = document.documentElement.classList.contains('dark');
    ctx.clearRect(0, 0, w, h);

    const range = 10 / zoom;
    const sx = w / (range * 2);
    const sy = h / (range * 2);
    const unit = Math.min(sx, sy);
    const ox = w / 2;
    const oy = h / 2;

    // Grid
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.16)';
    ctx.lineWidth = 1;
    const gridStep = range > 12 ? 2 : range < 4 ? 0.5 : 1;
    for (let g = -Math.ceil(range * 2); g <= Math.ceil(range * 2); g += gridStep) {
      const gx = ox + g * unit;
      const gy = oy - g * unit;
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = isDark ? '#64748b' : '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(w, oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, h); ctx.stroke();

    // Curve
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    let penDown = false;
    for (let px = 0; px <= w; px += 2) {
      const x = (px - ox) / unit;
      const y = safeEvalMath(expr, x, a, b, c);
      if (y === null || Math.abs(y) > range * 4) {
        penDown = false;
        continue;
      }
      const py = oy - y * unit;
      if (!penDown) {
        ctx.moveTo(px, py);
        penDown = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // Probe dot
    if (probe) {
      const py = safeEvalMath(expr, probe.x, a, b, c);
      if (py !== null) {
        const px = ox + probe.x * unit;
        const ppy = oy - py * unit;
        ctx.fillStyle = '#a78bfa';
        ctx.beginPath();
        ctx.arc(px, ppy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [mode, expr, a, b, c, zoom, probe]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const range = 10 / zoom;
    const unit = Math.min(rect.width / (range * 2), rect.height / (range * 2));
    const x = (e.clientX - rect.left - rect.width / 2) / unit;
    const y = safeEvalMath(expr, x, a, b, c);
    if (y !== null) setProbe({ x, y });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 w-fit">
        {(
          [
            ['grapher', '2D Graph Plotter'],
            ['geometry', 'Geometry Explorer'],
            ['algebra', 'Algebra Visualizer'],
          ] as [MathMode, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === id
                ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'grapher' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 text-xs font-mono">
              <span className="text-cyan-600 dark:text-cyan-400">y = {expr}</span>
              <span className="text-slate-500 dark:text-slate-400">
                {probe ? `(${probe.x.toFixed(2)}, ${probe.y.toFixed(2)})` : 'Hover to probe coordinates'}
              </span>
            </div>
            <div className="flex-1 min-h-[380px] bg-slate-100/70 dark:bg-[#060A12]">
              <canvas
                ref={canvasRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setProbe(null)}
                className="w-full h-full block cursor-crosshair"
              />
            </div>
          </div>

          <div className="lg:col-span-4 glass-panel-solid rounded-xl p-5 space-y-5">
            <div>
              <label htmlFor="math-expr" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Function Expression y = f(x)
              </label>
              <input
                id="math-expr"
                type="text"
                value={expr}
                onChange={(e) => setExpr(e.target.value)}
                className="w-full px-3 py-2 font-mono text-sm rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setExpr(p.expr);
                      setA(p.a);
                      setB(p.b);
                      setC(p.c);
                    }}
                    className="px-2.5 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-cyan-500 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {[
                ['Parameter a', a, setA, -4, 4, 0.1],
                ['Parameter b', b, setB, -5, 5, 0.1],
                ['Parameter c', c, setC, -5, 5, 0.1],
                ['Zoom', zoom, setZoom, 0.5, 2.5, 0.1],
              ].map(([label, val, setter, min, max, step]) => (
                <div key={label as string}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">{label as string}</span>
                    <span className="font-mono text-cyan-600 dark:text-cyan-400">{(val as number).toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={min as number}
                    max={max as number}
                    step={step as number}
                    value={val as number}
                    onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))}
                    className="lab-slider"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {mode === 'geometry' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Triangle Explorer */}
          <div className="glass-panel-solid rounded-xl p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Triangle Explorer</h3>
              <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                {triStats ? triStats.label : 'Invalid Triangle'}
              </span>
            </div>
            <div className="space-y-3">
              {[
                ['Side a', sA, setSA],
                ['Side b', sB, setSB],
                ['Side c', sC, setSC],
              ].map(([lbl, v, setter]) => (
                <div key={lbl as string}>
                  <div className="flex justify-between text-xs mb-1">
                    <span>{lbl as string}</span>
                    <span className="font-mono">{v as number} units</span>
                  </div>
                  <input type="range" min={1} max={12} step={0.5} value={v as number} onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))} className="lab-slider" />
                </div>
              ))}
            </div>
            {triStats ? (
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                <div>Area (Heron): <strong className="font-mono text-slate-900 dark:text-white">{triStats.area.toFixed(2)}</strong></div>
                <div>Perimeter: <strong className="font-mono text-slate-900 dark:text-white">{triStats.p.toFixed(2)}</strong></div>
                <div className="col-span-2 font-mono text-slate-600 dark:text-slate-300">
                  Angles: {triStats.angA.toFixed(1)}° · {triStats.angB.toFixed(1)}° · {triStats.angC.toFixed(1)}°
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Sum of any two sides must exceed the third side (triangle inequality).
              </p>
            )}
          </div>

          {/* Circle & Sector Explorer */}
          <div className="glass-panel-solid rounded-xl p-5 space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Circle & Sector Calculator</h3>
            <div className="flex justify-center py-2">
              <svg viewBox="0 0 180 180" className="w-40 h-40">
                <circle cx="90" cy="90" r="68" fill="rgba(6,182,212,0.12)" stroke="#06b6d4" strokeWidth="2" />
                <path
                  d={`M 90 90 L 158 90 A 68 68 0 ${sectorDeg > 180 ? 1 : 0} 0 ${90 + Math.cos((-sectorDeg * Math.PI) / 180) * 68} ${90 + Math.sin((-sectorDeg * Math.PI) / 180) * 68} Z`}
                  fill="rgba(139,92,246,0.45)"
                  stroke="#a78bfa"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1"><span>Radius (r)</span><span className="font-mono">{radius} u</span></div>
                <input type="range" min={1} max={20} step={0.5} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="lab-slider" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1"><span>Sector Angle</span><span className="font-mono">{sectorDeg}°</span></div>
                <input type="range" min={10} max={350} step={5} value={sectorDeg} onChange={(e) => setSectorDeg(Number(e.target.value))} className="lab-slider" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs font-mono">
              <div>Area: {(Math.PI * radius * radius).toFixed(2)}</div>
              <div>Circumf: {(2 * Math.PI * radius).toFixed(2)}</div>
              <div>Arc Len: {((sectorDeg / 360) * 2 * Math.PI * radius).toFixed(2)}</div>
              <div>Sector Area: {((sectorDeg / 360) * Math.PI * radius * radius).toFixed(2)}</div>
            </div>
          </div>
        </div>
      )}

      {mode === 'algebra' && (
        <div className="glass-panel-solid rounded-xl p-6 space-y-5 max-w-3xl">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Quadratic Equation Visualizer</div>
            <div className="font-mono text-2xl font-semibold text-cyan-600 dark:text-cyan-400 mt-1">
              {algA}x² {algB >= 0 ? `+ ${algB}` : `− ${Math.abs(algB)}`}x {algC >= 0 ? `+ ${algC}` : `− ${Math.abs(algC)}`} = 0
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['a', algA, setAlgA, -4, 4, 0.5],
              ['b', algB, setAlgB, -8, 8, 1],
              ['c', algC, setAlgC, -8, 8, 1],
            ].map(([lbl, v, setter, mn, mx, st]) => (
              <div key={lbl as string}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-mono font-medium">Coefficient {lbl as string}</span>
                  <span className="font-mono text-violet-600 dark:text-violet-400">{v as number}</span>
                </div>
                <input type="range" min={mn as number} max={mx as number} step={st as number} value={v as number} onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))} className="lab-slider" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-sm">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500">Discriminant (Δ = b² − 4ac)</div>
              <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white">{disc.toFixed(1)}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500">Vertex (xᵥ)</div>
              <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white">
                {algA !== 0 ? (-algB / (2 * algA)).toFixed(2) : 'Linear'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500">Roots</div>
              <div className="font-mono text-sm font-semibold text-cyan-600 dark:text-cyan-400">
                {roots.join(', ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
