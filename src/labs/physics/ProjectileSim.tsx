import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Trash2 } from 'lucide-react';

interface ProjectileSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

interface Trail {
  points: { x: number; y: number }[];
  label: string;
  color: string;
}

const TRAIL_COLORS = ['#06b6d4', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b'];

export function ProjectileSim({ onParamsChange }: ProjectileSimProps) {
  const [angleDeg, setAngleDeg] = useState(45);
  const [velocity, setVelocity] = useState(28);
  const [gravity, setGravity] = useState(9.81);
  const [startHeight, setStartHeight] = useState(0);
  const [showVectors, setShowVectors] = useState(true);
  const [running, setRunning] = useState(false);

  const [trails, setTrails] = useState<Trail[]>([]);
  const [live, setLive] = useState({ t: 0, x: 0, y: 0, vx: 0, vy: 0 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef({ t: 0, activePoints: [] as { x: number; y: number }[], finished: false });
  const paramsRef = useRef({ angleDeg, velocity, gravity, startHeight, showVectors, running, trails });
  paramsRef.current = { angleDeg, velocity, gravity, startHeight, showVectors, running, trails };

  // Exact analytical calculations
  const rad = (angleDeg * Math.PI) / 180;
  const vx0 = velocity * Math.cos(rad);
  const vy0 = velocity * Math.sin(rad);
  const flightTime = (vy0 + Math.sqrt(vy0 * vy0 + 2 * gravity * startHeight)) / gravity;
  const timeToPeak = vy0 / gravity;
  const maxHeight = startHeight + (vy0 * vy0) / (2 * gravity);
  const range = vx0 * flightTime;

  useEffect(() => {
    onParamsChange?.({
      angle_deg: angleDeg,
      velocity_ms: velocity,
      gravity_ms2: gravity.toFixed(2),
      range_m: range.toFixed(1),
      maxHeight_m: maxHeight.toFixed(1),
      flightTime_s: flightTime.toFixed(2),
    });
  }, [angleDeg, velocity, gravity, range, maxHeight, flightTime, onParamsChange]);

  const handleLaunch = () => {
    if (simRef.current.activePoints.length > 2) {
      setTrails((prev) => [
        ...prev.slice(-3),
        {
          points: [...simRef.current.activePoints],
          label: `${angleDeg}° · ${velocity} m/s`,
          color: TRAIL_COLORS[prev.length % TRAIL_COLORS.length],
        },
      ]);
    }
    simRef.current = { t: 0, activePoints: [{ x: 0, y: startHeight }], finished: false };
    setLive({ t: 0, x: 0, y: startHeight, vx: vx0, vy: vy0 });
    setRunning(true);
  };

  const handleReset = () => {
    setRunning(false);
    simRef.current = { t: 0, activePoints: [], finished: false };
    setLive({ t: 0, x: 0, y: startHeight, vx: vx0, vy: vy0 });
  };

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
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

      const p = paramsRef.current;
      const rRad = (p.angleDeg * Math.PI) / 180;
      const pVx0 = p.velocity * Math.cos(rRad);
      const pVy0 = p.velocity * Math.sin(rRad);
      const pFlight = (pVy0 + Math.sqrt(pVy0 * pVy0 + 2 * p.gravity * p.startHeight)) / p.gravity;
      const pMaxH = p.startHeight + (pVy0 * pVy0) / (2 * p.gravity);
      const pRange = pVx0 * pFlight;

      // Determine world bounds accommodating stored trails too
      let maxWorldX = Math.max(40, pRange * 1.12);
      let maxWorldY = Math.max(20, pMaxH * 1.25);
      p.trails.forEach((tr) => {
        tr.points.forEach((pt) => {
          if (pt.x * 1.08 > maxWorldX) maxWorldX = pt.x * 1.08;
          if (pt.y * 1.2 > maxWorldY) maxWorldY = pt.y * 1.2;
        });
      });

      const padL = 48;
      const padB = 42;
      const padT = 26;
      const padR = 26;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const scale = Math.min(plotW / maxWorldX, plotH / maxWorldY);

      const toSX = (wx: number) => padL + wx * scale;
      const toSY = (wy: number) => h - padB - wy * scale;

      // Grid lines
      const stepX = maxWorldX > 180 ? 50 : maxWorldX > 80 ? 20 : 10;
      const stepY = maxWorldY > 100 ? 25 : maxWorldY > 40 ? 10 : 5;
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(100,116,139,0.14)';
      ctx.lineWidth = 1;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';

      for (let gx = 0; gx <= maxWorldX; gx += stepX) {
        const sx = toSX(gx);
        ctx.beginPath();
        ctx.moveTo(sx, padT);
        ctx.lineTo(sx, h - padB);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(`${gx}m`, sx, h - padB + 16);
      }
      for (let gy = 0; gy <= maxWorldY; gy += stepY) {
        const sy = toSY(gy);
        ctx.beginPath();
        ctx.moveTo(padL, sy);
        ctx.lineTo(w - padR, sy);
        ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(`${gy}m`, padL - 8, sy + 3);
      }

      // Ground line
      ctx.strokeStyle = isDark ? '#475569' : '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, toSY(0));
      ctx.lineTo(w - padR, toSY(0));
      ctx.stroke();

      // Launch platform if height > 0
      if (p.startHeight > 0) {
        ctx.fillStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(71,85,105,0.25)';
        ctx.fillRect(padL - 10, toSY(p.startHeight), 20, toSY(0) - toSY(p.startHeight));
      }

      // Previous ghost trails
      p.trails.forEach((tr) => {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = tr.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        tr.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(toSX(pt.x), toSY(pt.y));
          else ctx.lineTo(toSX(pt.x), toSY(pt.y));
        });
        ctx.stroke();
        ctx.restore();
      });

      // Predicted trajectory preview
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(34,211,238,0.28)' : 'rgba(2,132,199,0.32)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const ti = (i / 60) * pFlight;
        const wx = pVx0 * ti;
        const wy = Math.max(0, p.startHeight + pVy0 * ti - 0.5 * p.gravity * ti * ti);
        if (i === 0) ctx.moveTo(toSX(wx), toSY(wy));
        else ctx.lineTo(toSX(wx), toSY(wy));
      }
      ctx.stroke();
      ctx.restore();

      // Active trajectory path
      const pts = simRef.current.activePoints;
      if (pts.length > 1) {
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(toSX(pt.x), toSY(pt.y));
          else ctx.lineTo(toSX(pt.x), toSY(pt.y));
        });
        ctx.stroke();
      }

      // Peak marker
      const peakX = pVx0 * (pVy0 / p.gravity);
      if (pVy0 > 0) {
        ctx.fillStyle = '#a78bfa';
        ctx.beginPath();
        ctx.arc(toSX(peakX), toSY(pMaxH), 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`Peak ${pMaxH.toFixed(1)}m`, toSX(peakX), toSY(pMaxH) - 10);
      }

      // Current projectile position
      const curT = simRef.current.t;
      const curX = pVx0 * curT;
      const curY = Math.max(0, p.startHeight + pVy0 * curT - 0.5 * p.gravity * curT * curT);
      const curVx = pVx0;
      const curVy = pVy0 - p.gravity * curT;
      const px = toSX(curX);
      const py = toSY(curY);

      // Velocity component vectors
      if (p.showVectors) {
        const vScale = 1.65;
        const drawArrow = (x1: number, y1: number, x2: number, y2: number, col: string, lbl: string) => {
          ctx.strokeStyle = col;
          ctx.fillStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          const ang = Math.atan2(y2 - y1, x2 - x1);
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - 7 * Math.cos(ang - 0.45), y2 - 7 * Math.sin(ang - 0.45));
          ctx.lineTo(x2 - 7 * Math.cos(ang + 0.45), y2 - 7 * Math.sin(ang + 0.45));
          ctx.closePath();
          ctx.fill();
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(lbl, x2 + 6, y2 + 3);
        };
        drawArrow(px, py, px + curVx * vScale, py, '#38bdf8', 'vx');
        drawArrow(px, py, px, py - curVy * vScale, '#a78bfa', 'vy');
      }

      // Projectile sphere
      ctx.save();
      if (isDark) {
        ctx.shadowColor = 'rgba(6,182,212,0.75)';
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(px, py, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const p = paramsRef.current;

      if (p.running && !simRef.current.finished) {
        const rRad = (p.angleDeg * Math.PI) / 180;
        const pVx0 = p.velocity * Math.cos(rRad);
        const pVy0 = p.velocity * Math.sin(rRad);
        const pFlight = (pVy0 + Math.sqrt(pVy0 * pVy0 + 2 * p.gravity * p.startHeight)) / p.gravity;

        simRef.current.t += dt * 1.4;
        if (simRef.current.t >= pFlight) {
          simRef.current.t = pFlight;
          simRef.current.finished = true;
          setRunning(false);
        }
        const x = pVx0 * simRef.current.t;
        const y = Math.max(0, p.startHeight + pVy0 * simRef.current.t - 0.5 * p.gravity * simRef.current.t ** 2);
        simRef.current.activePoints.push({ x, y });
        setLive({ t: simRef.current.t, x, y, vx: pVx0, vy: pVy0 - p.gravity * simRef.current.t });
      }

      draw();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <div className="lg:col-span-8 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400">
          <span>2D Parabolic Kinematics</span>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showVectors}
                onChange={(e) => setShowVectors(e.target.checked)}
                className="accent-cyan-500"
              />
              Velocity Vectors
            </label>
            {trails.length > 0 && (
              <button
                type="button"
                onClick={() => setTrails([])}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Trails
              </button>
            )}
          </div>
        </div>
        <div className="relative flex-1 min-h-[380px] bg-slate-100/70 dark:bg-[#060A12]">
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>
      </div>

      <div className="lg:col-span-4 glass-panel-solid rounded-xl p-5 flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={running ? () => setRunning(false) : handleLaunch}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Launch'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-cyan-500/40 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="proj-angle" className="text-slate-700 dark:text-slate-300 font-medium">Launch Angle</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{angleDeg}°</span>
            </div>
            <input
              id="proj-angle"
              type="range"
              min={5}
              max={85}
              step={1}
              value={angleDeg}
              onChange={(e) => {
                setAngleDeg(Number(e.target.value));
                handleReset();
              }}
              className="lab-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="proj-vel" className="text-slate-700 dark:text-slate-300 font-medium">Initial Velocity</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{velocity} m/s</span>
            </div>
            <input
              id="proj-vel"
              type="range"
              min={5}
              max={55}
              step={1}
              value={velocity}
              onChange={(e) => {
                setVelocity(Number(e.target.value));
                handleReset();
              }}
              className="lab-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="proj-g" className="text-slate-700 dark:text-slate-300 font-medium">Gravity</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{gravity.toFixed(2)} m/s²</span>
            </div>
            <input
              id="proj-g"
              type="range"
              min={1.6}
              max={25}
              step={0.1}
              value={gravity}
              onChange={(e) => {
                setGravity(Number(e.target.value));
                handleReset();
              }}
              className="lab-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="proj-h" className="text-slate-700 dark:text-slate-300 font-medium">Launch Height</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{startHeight} m</span>
            </div>
            <input
              id="proj-h"
              type="range"
              min={0}
              max={30}
              step={1}
              value={startHeight}
              onChange={(e) => {
                setStartHeight(Number(e.target.value));
                handleReset();
              }}
              className="lab-slider"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Horizontal Range</div>
            <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white">{range.toFixed(1)} m</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Max Height</div>
            <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white">{maxHeight.toFixed(1)} m</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Flight Time</div>
            <div className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">{flightTime.toFixed(2)} s</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Time to Peak</div>
            <div className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">{timeToPeak.toFixed(2)} s</div>
          </div>
        </div>

        <div className="text-xs font-mono text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800/80 flex justify-between">
          <span>x = {live.x.toFixed(1)} m</span>
          <span>y = {live.y.toFixed(1)} m</span>
          <span>t = {live.t.toFixed(2)} s</span>
        </div>
      </div>
    </div>
  );
}
