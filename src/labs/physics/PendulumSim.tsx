import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

interface PendulumSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

const GRAVITY_PRESETS = [
  { label: 'Earth', g: 9.81 },
  { label: 'Moon', g: 1.62 },
  { label: 'Mars', g: 3.71 },
  { label: 'Jupiter', g: 24.79 },
];

export function PendulumSim({ onParamsChange }: PendulumSimProps) {
  const [length, setLength] = useState(1.5); // meters
  const [gravity, setGravity] = useState(9.81); // m/s^2
  const [startAngleDeg, setStartAngleDeg] = useState(35); // degrees
  const [damping, setDamping] = useState(0); // 0 to 0.35
  const [running, setRunning] = useState(true);

  const [metrics, setMetrics] = useState({
    angleDeg: 35,
    angularVel: 0,
    elapsed: 0,
    oscillations: 0,
    measuredPeriod: 0,
    kePct: 0,
    pePct: 100,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    theta: (35 * Math.PI) / 180,
    omega: 0,
    elapsed: 0,
    oscillations: 0,
    lastZeroCrossTime: null as number | null,
    measuredPeriod: 0,
    prevTheta: (35 * Math.PI) / 180,
    trail: [] as { x: number; y: number }[],
    trace: [] as number[],
  });

  const paramsRef = useRef({ length, gravity, startAngleDeg, damping, running });
  paramsRef.current = { length, gravity, startAngleDeg, damping, running };

  const theoreticalPeriod = 2 * Math.PI * Math.sqrt(length / gravity);
  // Elliptic-integral approximation for larger angles (first correction term)
  const theta0Rad = (startAngleDeg * Math.PI) / 180;
  const exactPeriodApprox = theoreticalPeriod * (1 + (1 / 16) * theta0Rad * theta0Rad);

  useEffect(() => {
    onParamsChange?.({
      length_m: length.toFixed(2),
      gravity_ms2: gravity.toFixed(2),
      startAngle_deg: startAngleDeg,
      theoreticalPeriod_s: theoreticalPeriod.toFixed(2),
    });
  }, [length, gravity, startAngleDeg, theoreticalPeriod, onParamsChange]);

  const resetSimulation = (angleDeg = startAngleDeg) => {
    const rad = (angleDeg * Math.PI) / 180;
    stateRef.current = {
      theta: rad,
      omega: 0,
      elapsed: 0,
      oscillations: 0,
      lastZeroCrossTime: null,
      measuredPeriod: 0,
      prevTheta: rad,
      trail: [],
      trace: [],
    };
    setMetrics({
      angleDeg,
      angularVel: 0,
      elapsed: 0,
      oscillations: 0,
      measuredPeriod: 0,
      kePct: 0,
      pePct: 100,
    });
  };

  useEffect(() => {
    resetSimulation(startAngleDeg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startAngleDeg]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const deriv = (th: number, om: number, L: number, g: number, b: number) => {
      return -(g / L) * Math.sin(th) - b * om;
    };

    const stepRK4 = (dt: number) => {
      const { length: L, gravity: g, damping: b } = paramsRef.current;
      const s = stateRef.current;
      const th = s.theta;
      const om = s.omega;

      const k1_th = om;
      const k1_om = deriv(th, om, L, g, b);

      const k2_th = om + 0.5 * dt * k1_om;
      const k2_om = deriv(th + 0.5 * dt * k1_th, om + 0.5 * dt * k1_om, L, g, b);

      const k3_th = om + 0.5 * dt * k2_om;
      const k3_om = deriv(th + 0.5 * dt * k2_th, om + 0.5 * dt * k2_om, L, g, b);

      const k4_th = om + dt * k3_om;
      const k4_om = deriv(th + dt * k3_th, om + dt * k3_om, L, g, b);

      s.prevTheta = s.theta;
      s.theta = th + (dt / 6) * (k1_th + 2 * k2_th + 2 * k3_th + k4_th);
      s.omega = om + (dt / 6) * (k1_om + 2 * k2_om + 2 * k3_om + k4_om);
      s.elapsed += dt;

      // Detect positive-going crossing through equilibrium for accurate full-period count
      if (s.prevTheta < 0 && s.theta >= 0) {
        if (s.lastZeroCrossTime !== null) {
          const p = s.elapsed - s.lastZeroCrossTime;
          if (p > 0.25) {
            s.measuredPeriod = p;
            s.oscillations += 1;
          }
        }
        s.lastZeroCrossTime = s.elapsed;
      }
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;
      const isDark = document.documentElement.classList.contains('dark');

      ctx.clearRect(0, 0, w, h);

      // Background subtle grid
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(100,116,139,0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const pivotX = w * 0.5;
      const pivotY = 58;
      const maxArmPx = Math.min(h - 140, w * 0.4);
      const pxPerMeter = maxArmPx / 3.0;
      const armPx = Math.max(60, paramsRef.current.length * pxPerMeter);

      const s = stateRef.current;
      const bobX = pivotX + Math.sin(s.theta) * armPx;
      const bobY = pivotY + Math.cos(s.theta) * armPx;

      // Support mount
      ctx.fillStyle = isDark ? '#334155' : '#94a3b8';
      ctx.fillRect(pivotX - 60, pivotY - 12, 120, 8);
      ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.28)' : 'rgba(14,165,233,0.4)';
      ctx.beginPath();
      ctx.moveTo(pivotX - 60, pivotY - 4);
      ctx.lineTo(pivotX + 60, pivotY - 4);
      ctx.stroke();

      // Equilibrium dashed line
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.25)' : 'rgba(71,85,105,0.25)';
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(pivotX, pivotY + armPx + 24);
      ctx.stroke();
      ctx.restore();

      // Protractor arc
      ctx.strokeStyle = isDark ? 'rgba(6,182,212,0.22)' : 'rgba(2,132,199,0.25)';
      ctx.lineWidth = 1.5;
      const arcR = 52;
      ctx.beginPath();
      const startA = Math.PI / 2 - Math.abs(s.theta);
      const endA = Math.PI / 2 + Math.abs(s.theta);
      ctx.arc(pivotX, pivotY, arcR, Math.min(startA, endA), Math.max(startA, endA));
      ctx.stroke();

      // Bob trail
      if (paramsRef.current.running) {
        s.trail.push({ x: bobX, y: bobY });
        if (s.trail.length > 36) s.trail.shift();
      }
      if (s.trail.length > 1) {
        for (let i = 1; i < s.trail.length; i++) {
          const alpha = (i / s.trail.length) * 0.45;
          ctx.strokeStyle = isDark ? `rgba(34,211,238,${alpha})` : `rgba(2,132,199,${alpha})`;
          ctx.lineWidth = 2.5 * (i / s.trail.length);
          ctx.beginPath();
          ctx.moveTo(s.trail[i - 1].x, s.trail[i - 1].y);
          ctx.lineTo(s.trail[i].x, s.trail[i].y);
          ctx.stroke();
        }
      }

      // Rod
      ctx.strokeStyle = isDark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bobX, bobY);
      ctx.stroke();

      // Pivot joint
      ctx.fillStyle = isDark ? '#06b6d4' : '#0284c7';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Bob sphere with glow
      const grad = ctx.createRadialGradient(bobX - 6, bobY - 6, 2, bobX, bobY, 20);
      grad.addColorStop(0, '#67e8f9');
      grad.addColorStop(0.55, '#0891b2');
      grad.addColorStop(1, '#1e3a8a');
      ctx.save();
      if (isDark) {
        ctx.shadowColor = 'rgba(6, 182, 212, 0.55)';
        ctx.shadowBlur = 18;
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bobX, bobY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Angle label
      ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`θ = ${((s.theta * 180) / Math.PI).toFixed(1)}°`, pivotX, pivotY + arcR + 18);

      // Mini waveform strip along bottom
      const waveTop = h - 62;
      const waveH = 44;
      const waveLeft = 24;
      const waveW = w - 48;
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.18)' : 'rgba(100,116,139,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(waveLeft, waveTop, waveW, waveH);

      // Center zero line
      ctx.beginPath();
      ctx.moveTo(waveLeft, waveTop + waveH / 2);
      ctx.lineTo(waveLeft + waveW, waveTop + waveH / 2);
      ctx.stroke();

      if (paramsRef.current.running) {
        s.trace.push(s.theta);
        if (s.trace.length > 220) s.trace.shift();
      }
      if (s.trace.length > 1) {
        ctx.strokeStyle = isDark ? '#a78bfa' : '#7c3aed';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        const maxRef = Math.max(0.25, (paramsRef.current.startAngleDeg * Math.PI) / 180);
        for (let i = 0; i < s.trace.length; i++) {
          const tx = waveLeft + (i / 220) * waveW;
          const ty = waveTop + waveH / 2 - (s.trace[i] / maxRef) * (waveH * 0.42);
          if (i === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        }
        ctx.stroke();
      }
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.textAlign = 'left';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText('θ(t) Angle Waveform', waveLeft + 8, waveTop + 12);
    };

    const loop = (now: number) => {
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (paramsRef.current.running) {
        const subSteps = 6;
        const subDt = rawDt / subSteps;
        for (let i = 0; i < subSteps; i++) stepRK4(subDt);
      }

      draw();

      hudTimer += rawDt;
      if (hudTimer >= 0.08) {
        hudTimer = 0;
        const s = stateRef.current;
        const { length: L, gravity: g, startAngleDeg: a0 } = paramsRef.current;
        const h0 = L * (1 - Math.cos((a0 * Math.PI) / 180));
        const hCur = L * (1 - Math.cos(s.theta));
        const pe = g * hCur;
        const ke = 0.5 * (L * s.omega) ** 2;
        const tot = Math.max(pe + ke, g * h0, 1e-6);
        setMetrics({
          angleDeg: (s.theta * 180) / Math.PI,
          angularVel: s.omega,
          elapsed: s.elapsed,
          oscillations: s.oscillations,
          measuredPeriod: s.measuredPeriod,
          kePct: Math.min(100, Math.max(0, (ke / tot) * 100)),
          pePct: Math.min(100, Math.max(0, (pe / tot) * 100)),
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Simulation Stage */}
      <div className="lg:col-span-8 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400">
          <span>RK4 Nonlinear Harmonic Oscillator</span>
          <span className="font-mono">T₀ = {theoreticalPeriod.toFixed(2)} s · Exact ≈ {exactPeriodApprox.toFixed(2)} s</span>
        </div>
        <div className="relative flex-1 min-h-[380px] bg-slate-100/70 dark:bg-[#060A12]">
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>
      </div>

      {/* Control & Telemetry Panel */}
      <div className="lg:col-span-4 glass-panel-solid rounded-xl p-5 flex flex-col gap-5">
        {/* Playback Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => resetSimulation()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-cyan-500/40 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>

        {/* Sliders */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="pend-len" className="text-slate-700 dark:text-slate-300 font-medium">String Length</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{length.toFixed(2)} m</span>
            </div>
            <input
              id="pend-len"
              type="range"
              min={0.3}
              max={3.0}
              step={0.05}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="lab-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="pend-g" className="text-slate-700 dark:text-slate-300 font-medium">Gravity</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{gravity.toFixed(2)} m/s²</span>
            </div>
            <input
              id="pend-g"
              type="range"
              min={1.6}
              max={25}
              step={0.05}
              value={gravity}
              onChange={(e) => setGravity(Number(e.target.value))}
              className="lab-slider"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {GRAVITY_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setGravity(p.g)}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                    Math.abs(gravity - p.g) < 0.1
                      ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-medium'
                      : 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="pend-angle" className="text-slate-700 dark:text-slate-300 font-medium">Starting Angle</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{startAngleDeg}°</span>
            </div>
            <input
              id="pend-angle"
              type="range"
              min={5}
              max={85}
              step={1}
              value={startAngleDeg}
              onChange={(e) => setStartAngleDeg(Number(e.target.value))}
              className="lab-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="pend-damp" className="text-slate-700 dark:text-slate-300 font-medium">Air Damping</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{damping.toFixed(2)}</span>
            </div>
            <input
              id="pend-damp"
              type="range"
              min={0}
              max={0.35}
              step={0.01}
              value={damping}
              onChange={(e) => setDamping(Number(e.target.value))}
              className="lab-slider"
            />
          </div>
        </div>

        {/* Live Telemetry */}
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Measured Period</div>
            <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white">
              {metrics.measuredPeriod > 0 ? `${metrics.measuredPeriod.toFixed(2)} s` : '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Oscillations</div>
            <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white">
              {metrics.oscillations}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Elapsed Time</div>
            <div className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">
              {metrics.elapsed.toFixed(1)} s
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Angular Velocity</div>
            <div className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">
              {metrics.angularVel.toFixed(2)} rad/s
            </div>
          </div>
        </div>

        {/* Energy Balance Bars */}
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800/80">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Energy Distribution</div>
          <div>
            <div className="flex justify-between text-[11px] font-mono mb-1">
              <span className="text-cyan-600 dark:text-cyan-400">Kinetic (KE)</span>
              <span>{metrics.kePct.toFixed(0)}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-cyan-500 transition-[width] duration-75" style={{ width: `${metrics.kePct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[11px] font-mono mb-1">
              <span className="text-violet-600 dark:text-violet-400">Potential (PE)</span>
              <span>{metrics.pePct.toFixed(0)}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-violet-500 transition-[width] duration-75" style={{ width: `${metrics.pePct}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
