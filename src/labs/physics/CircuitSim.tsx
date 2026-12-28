import { useEffect, useState } from 'react';
import { Power, Zap } from 'lucide-react';

interface CircuitSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

export function CircuitSim({ onParamsChange }: CircuitSimProps) {
  const [topology, setTopology] = useState<'series' | 'parallel'>('series');
  const [voltage, setVoltage] = useState(9);
  const [r1, setR1] = useState(100);
  const [r2, setR2] = useState(200);
  const [mainSwitch, setMainSwitch] = useState(true);
  const [branch1Closed, setBranch1Closed] = useState(true);
  const [branch2Closed, setBranch2Closed] = useState(true);

  let rEq = Infinity;
  let iTotal = 0;
  let i1 = 0;
  let i2 = 0;
  let v1 = 0;
  let v2 = 0;

  if (mainSwitch) {
    if (topology === 'series') {
      if (branch1Closed && branch2Closed) {
        rEq = r1 + r2;
        iTotal = voltage / rEq;
        i1 = iTotal;
        i2 = iTotal;
        v1 = iTotal * r1;
        v2 = iTotal * r2;
      }
    } else {
      const cond1 = branch1Closed ? 1 / r1 : 0;
      const cond2 = branch2Closed ? 1 / r2 : 0;
      const totalCond = cond1 + cond2;
      if (totalCond > 0) {
        rEq = 1 / totalCond;
        iTotal = voltage / rEq;
        i1 = branch1Closed ? voltage / r1 : 0;
        i2 = branch2Closed ? voltage / r2 : 0;
        v1 = branch1Closed ? voltage : 0;
        v2 = branch2Closed ? voltage : 0;
      }
    }
  }

  const power = voltage * iTotal;
  const highCurrentWarning = iTotal > 0.35;

  useEffect(() => {
    onParamsChange?.({
      topology,
      voltage_V: voltage.toFixed(1),
      R1_ohm: r1,
      R2_ohm: r2,
      current_mA: (iTotal * 1000).toFixed(1),
      R_eq_ohm: Number.isFinite(rEq) ? rEq.toFixed(1) : 'Open',
    });
  }, [topology, voltage, r1, r2, iTotal, rEq, onParamsChange]);

  const animDuration = (amps: number) => {
    if (amps <= 0.0001) return 0;
    return Math.max(0.45, Math.min(4.5, 0.25 / amps));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Interactive SVG Circuit Stage */}
      <div className="lg:col-span-8 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 text-xs">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTopology('series')}
              className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                topology === 'series'
                  ? 'bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Series
            </button>
            <button
              type="button"
              onClick={() => setTopology('parallel')}
              className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                topology === 'parallel'
                  ? 'bg-white dark:bg-slate-900 text-cyan-600 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Parallel
            </button>
          </div>
          <span className="font-mono text-slate-600 dark:text-slate-400">
            Click switches on the diagram to toggle current
          </span>
        </div>

        <div className="relative flex-1 min-h-[380px] flex items-center justify-center p-4 bg-slate-100/70 dark:bg-[#060A12]">
          <svg viewBox="0 0 640 360" className="w-full h-full max-h-[380px]">
            <style>{`
              @keyframes wireFlow {
                from { stroke-dashoffset: 28; }
                to { stroke-dashoffset: 0; }
              }
              .current-dots {
                animation: wireFlow linear infinite;
              }
            `}</style>

            {topology === 'series' ? (
              <g>
                {/* Base closed loop wires */}
                <path
                  d="M 110 110 L 110 70 L 530 70 L 530 290 L 110 290 L 110 240"
                  fill="none"
                  stroke={iTotal > 0 ? '#0284c7' : '#475569'}
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                {iTotal > 0 && (
                  <path
                    d="M 110 110 L 110 70 L 530 70 L 530 290 L 110 290 L 110 240"
                    fill="none"
                    stroke="#67e8f9"
                    strokeWidth="3"
                    strokeDasharray="6 22"
                    className="current-dots"
                    style={{ animationDuration: `${animDuration(iTotal)}s` }}
                  />
                )}

                {/* Main Switch (clickable) */}
                <g
                  onClick={() => setMainSwitch((s) => !s)}
                  className="cursor-pointer"
                  role="button"
                  aria-label="Toggle main switch"
                >
                  <rect x="200" y="45" width="76" height="46" rx="8" fill="transparent" />
                  <circle cx="212" cy="70" r="5" fill="#06b6d4" />
                  <circle cx="264" cy="70" r="5" fill="#06b6d4" />
                  <line
                    x1="212"
                    y1="70"
                    x2={mainSwitch ? 264 : 254}
                    y2={mainSwitch ? 70 : 46}
                    stroke={mainSwitch ? '#22d3ee' : '#f59e0b'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <text x="238" y="38" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono">
                    SW₁ ({mainSwitch ? 'ON' : 'OFF'})
                  </text>
                </g>

                {/* Resistor R1 */}
                <g>
                  <rect x="330" y="52" width="110" height="36" rx="6" className="fill-white dark:fill-slate-900" stroke="#8b5cf6" strokeWidth="2.5" />
                  <text x="385" y="75" textAnchor="middle" className="fill-slate-900 dark:fill-white text-[13px] font-mono font-medium">
                    R₁ = {r1} Ω
                  </text>
                  <text x="385" y="108" textAnchor="middle" className="fill-violet-600 dark:fill-violet-400 text-[11px] font-mono">
                    V₁ = {v1.toFixed(2)} V
                  </text>
                </g>

                {/* Resistor R2 */}
                <g>
                  <rect x="330" y="272" width="110" height="36" rx="6" className="fill-white dark:fill-slate-900" stroke="#3b82f6" strokeWidth="2.5" />
                  <text x="385" y="295" textAnchor="middle" className="fill-slate-900 dark:fill-white text-[13px] font-mono font-medium">
                    R₂ = {r2} Ω
                  </text>
                  <text x="385" y="330" textAnchor="middle" className="fill-blue-600 dark:fill-blue-400 text-[11px] font-mono">
                    V₂ = {v2.toFixed(2)} V
                  </text>
                </g>

                {/* Ammeter on right branch */}
                <g>
                  <circle cx="530" cy="180" r="28" className="fill-white dark:fill-slate-900" stroke="#06b6d4" strokeWidth="2.5" />
                  <text x="530" y="177" textAnchor="middle" className="fill-cyan-600 dark:fill-cyan-400 text-[11px] font-mono font-semibold">
                    A
                  </text>
                  <text x="530" y="191" textAnchor="middle" className="fill-slate-800 dark:fill-slate-200 text-[10px] font-mono">
                    {(iTotal * 1000).toFixed(0)}mA
                  </text>
                </g>

                {/* Brightness lamp indicator */}
                <g>
                  <circle
                    cx="230"
                    cy="290"
                    r="22"
                    fill={iTotal > 0 ? `rgba(250, 204, 21, ${Math.min(0.85, iTotal * 4.5)})` : 'rgba(100,116,139,0.2)'}
                    stroke="#cbd5e1"
                    strokeWidth="2"
                  />
                  <Zap className="w-4 h-4" x="222" y="282" stroke={iTotal > 0 ? '#78350f' : '#64748b'} />
                </g>
              </g>
            ) : (
              <g>
                {/* Parallel outer rails */}
                <path
                  d="M 110 110 L 110 60 L 310 60 L 310 300 L 110 300 L 110 240"
                  fill="none"
                  stroke={iTotal > 0 ? '#0284c7' : '#475569'}
                  strokeWidth="4"
                />
                <path
                  d="M 310 60 L 510 60 L 510 300 L 310 300"
                  fill="none"
                  stroke={i2 > 0 ? '#0284c7' : '#475569'}
                  strokeWidth="4"
                />
                {i1 > 0 && (
                  <path
                    d="M 310 60 L 310 300"
                    fill="none"
                    stroke="#67e8f9"
                    strokeWidth="3"
                    strokeDasharray="6 22"
                    className="current-dots"
                    style={{ animationDuration: `${animDuration(i1)}s` }}
                  />
                )}
                {i2 > 0 && (
                  <path
                    d="M 310 60 L 510 60 L 510 300 L 310 300"
                    fill="none"
                    stroke="#67e8f9"
                    strokeWidth="3"
                    strokeDasharray="6 22"
                    className="current-dots"
                    style={{ animationDuration: `${animDuration(i2)}s` }}
                  />
                )}

                {/* Main Switch */}
                <g onClick={() => setMainSwitch((s) => !s)} className="cursor-pointer">
                  <rect x="170" y="34" width="76" height="46" fill="transparent" />
                  <circle cx="182" cy="60" r="5" fill="#06b6d4" />
                  <circle cx="234" cy="60" r="5" fill="#06b6d4" />
                  <line
                    x1="182"
                    y1="60"
                    x2={mainSwitch ? 234 : 224}
                    y2={mainSwitch ? 60 : 38}
                    stroke={mainSwitch ? '#22d3ee' : '#f59e0b'}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <text x="208" y="28" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono">
                    Main ({mainSwitch ? 'ON' : 'OFF'})
                  </text>
                </g>

                {/* Branch 1 Switch + R1 */}
                <g onClick={() => setBranch1Closed((s) => !s)} className="cursor-pointer">
                  <circle cx="310" cy="100" r="4.5" fill="#8b5cf6" />
                  <circle cx="310" cy="134" r="4.5" fill="#8b5cf6" />
                  <line
                    x1="310"
                    y1="100"
                    x2={branch1Closed ? 310 : 292}
                    y2={branch1Closed ? 134 : 126}
                    stroke={branch1Closed ? '#a78bfa' : '#f59e0b'}
                    strokeWidth="3.5"
                  />
                </g>
                <rect x="260" y="158" width="100" height="42" rx="6" className="fill-white dark:fill-slate-900" stroke="#8b5cf6" strokeWidth="2.5" />
                <text x="310" y="176" textAnchor="middle" className="fill-slate-900 dark:fill-white text-[12px] font-mono font-medium">
                  R₁ = {r1} Ω
                </text>
                <text x="310" y="192" textAnchor="middle" className="fill-violet-600 dark:fill-violet-400 text-[10px] font-mono">
                  I₁ = {(i1 * 1000).toFixed(1)} mA
                </text>

                {/* Branch 2 Switch + R2 */}
                <g onClick={() => setBranch2Closed((s) => !s)} className="cursor-pointer">
                  <circle cx="510" cy="100" r="4.5" fill="#3b82f6" />
                  <circle cx="510" cy="134" r="4.5" fill="#3b82f6" />
                  <line
                    x1="510"
                    y1="100"
                    x2={branch2Closed ? 510 : 492}
                    y2={branch2Closed ? 134 : 126}
                    stroke={branch2Closed ? '#60a5fa' : '#f59e0b'}
                    strokeWidth="3.5"
                  />
                </g>
                <rect x="460" y="158" width="100" height="42" rx="6" className="fill-white dark:fill-slate-900" stroke="#3b82f6" strokeWidth="2.5" />
                <text x="510" y="176" textAnchor="middle" className="fill-slate-900 dark:fill-white text-[12px] font-mono font-medium">
                  R₂ = {r2} Ω
                </text>
                <text x="510" y="192" textAnchor="middle" className="fill-blue-600 dark:fill-blue-400 text-[10px] font-mono">
                  I₂ = {(i2 * 1000).toFixed(1)} mA
                </text>
              </g>
            )}

            {/* Battery Symbol (left vertical branch) */}
            <g>
              <line x1="110" y1="110" x2="110" y2="152" stroke={iTotal > 0 ? '#0284c7' : '#475569'} strokeWidth="4" />
              <line x1="82" y1="152" x2="138" y2="152" stroke="#22d3ee" strokeWidth="4" />
              <line x1="94" y1="168" x2="126" y2="168" stroke="#64748b" strokeWidth="5" />
              <line x1="82" y1="184" x2="138" y2="184" stroke="#22d3ee" strokeWidth="4" />
              <line x1="94" y1="200" x2="126" y2="200" stroke="#64748b" strokeWidth="5" />
              <line x1="110" y1="200" x2="110" y2="240" stroke={iTotal > 0 ? '#0284c7' : '#475569'} strokeWidth="4" />
              <text x="64" y="172" textAnchor="end" className="fill-cyan-600 dark:fill-cyan-400 text-[13px] font-mono font-semibold">
                {voltage.toFixed(1)} V
              </text>
              <text x="64" y="188" textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                DC Safe
              </text>
              <text x="128" y="146" className="fill-cyan-500 text-[12px] font-mono">+</text>
              <text x="128" y="216" className="fill-slate-500 text-[12px] font-mono">−</text>
            </g>
          </svg>
        </div>
      </div>

      {/* Controls & Readouts */}
      <div className="lg:col-span-4 glass-panel-solid rounded-xl p-5 flex flex-col gap-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMainSwitch((s) => !s)}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              mainSwitch
                ? 'bg-cyan-600 border-cyan-500 text-white'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            Main: {mainSwitch ? 'Closed' : 'Open'}
          </button>
          {topology === 'parallel' && (
            <>
              <button
                type="button"
                onClick={() => setBranch1Closed((s) => !s)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                  branch1Closed
                    ? 'bg-violet-500/15 border-violet-500/40 text-violet-700 dark:text-violet-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500'
                }`}
              >
                B1: {branch1Closed ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setBranch2Closed((s) => !s)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                  branch2Closed
                    ? 'bg-blue-500/15 border-blue-500/40 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500'
                }`}
              >
                B2: {branch2Closed ? 'ON' : 'OFF'}
              </button>
            </>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="cir-v" className="text-slate-700 dark:text-slate-300 font-medium">Battery Voltage (Low-Voltage Safe)</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{voltage.toFixed(1)} V</span>
            </div>
            <input id="cir-v" type="range" min={1.5} max={12} step={0.5} value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="lab-slider" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="cir-r1" className="text-slate-700 dark:text-slate-300 font-medium">Resistor R₁</label>
              <span className="font-mono text-violet-600 dark:text-violet-400">{r1} Ω</span>
            </div>
            <input id="cir-r1" type="range" min={10} max={500} step={10} value={r1} onChange={(e) => setR1(Number(e.target.value))} className="lab-slider" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="cir-r2" className="text-slate-700 dark:text-slate-300 font-medium">Resistor R₂</label>
              <span className="font-mono text-blue-600 dark:text-blue-400">{r2} Ω</span>
            </div>
            <input id="cir-r2" type="range" min={10} max={500} step={10} value={r2} onChange={(e) => setR2(Number(e.target.value))} className="lab-slider" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Equivalent R_eq</div>
            <div className="font-mono text-lg font-semibold text-slate-900 dark:text-white">
              {Number.isFinite(rEq) ? `${rEq.toFixed(1)} Ω` : '∞ (Open)'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Current (I)</div>
            <div className="font-mono text-lg font-semibold text-cyan-600 dark:text-cyan-400">
              {(iTotal * 1000).toFixed(1)} mA
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Power (P = VI)</div>
            <div className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">{power.toFixed(2)} W</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Ohm’s Law Check</div>
            <div className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">
              {Number.isFinite(rEq) ? `${(iTotal * rEq).toFixed(1)} V` : '0.0 V'}
            </div>
          </div>
        </div>

        <div className={`text-xs rounded-lg p-3 border ${highCurrentWarning ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300' : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'}`}>
          {highCurrentWarning
            ? 'Elevated current (>350 mA): in a real breadboard lab, higher resistance prevents resistor heating.'
            : 'Current within safe low-voltage classroom demonstration bounds.'}
        </div>
      </div>
    </div>
  );
}
