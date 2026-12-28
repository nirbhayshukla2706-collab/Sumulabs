import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';

interface MoonPhaseSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

const SYNODIC = 29.53058867;
// Reference New Moon: Jan 6, 2000 18:14 UTC
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

function getPhaseName(day: number): { name: string; desc: string } {
  if (day < 1.85 || day >= 27.68) return { name: 'New Moon', desc: 'Moon lies between Earth and Sun; its sunlit face points away from us.' };
  if (day < 5.53) return { name: 'Waxing Crescent', desc: 'A growing silver sliver appears on the right side after sunset.' };
  if (day < 9.22) return { name: 'First Quarter', desc: 'Half of the lunar disk is illuminated as the Moon sits 90° from the Sun.' };
  if (day < 12.91) return { name: 'Waxing Gibbous', desc: 'More than half illuminated and steadily brightening toward Full Moon.' };
  if (day < 16.61) return { name: 'Full Moon', desc: 'Earth sits between Sun and Moon; the entire near side is sunlit.' };
  if (day < 20.30) return { name: 'Waning Gibbous', desc: 'Still mostly bright, beginning to shrink each night after Full Moon.' };
  if (day < 23.99) return { name: 'Third Quarter', desc: 'Left half appears lit as the Moon heads back toward New Moon.' };
  return { name: 'Waning Crescent', desc: 'A slim fading crescent visible low in the eastern pre-dawn sky.' };
}

export function MoonPhaseSim({ onParamsChange }: MoonPhaseSimProps) {
  const [lunarDay, setLunarDay] = useState(10.5);
  const [playing, setPlaying] = useState(false);

  const phaseAngle = (lunarDay / SYNODIC) * Math.PI * 2; // 0 = New, PI = Full
  const illumination = ((1 - Math.cos(phaseAngle)) / 2) * 100;
  const info = getPhaseName(lunarDay);

  useEffect(() => {
    onParamsChange?.({
      lunarDay: lunarDay.toFixed(1),
      phase: info.name,
      illumination_pct: illumination.toFixed(0),
    });
  }, [lunarDay, info.name, illumination, onParamsChange]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setLunarDay((d) => (d + 0.18) % SYNODIC);
    }, 60);
    return () => window.clearInterval(id);
  }, [playing]);

  const handleDateChange = (iso: string) => {
    const ms = Date.parse(iso + 'T12:00:00Z');
    if (Number.isNaN(ms)) return;
    const daysSince = (ms - REF_NEW_MOON_MS) / 86400000;
    const cycleDay = ((daysSince % SYNODIC) + SYNODIC) % SYNODIC;
    setLunarDay(cycleDay);
  };

  // Compute SVG terminator path for Earth-view lunar disc
  const R = 74;
  const cx = 100;
  const cy = 100;
  const waxing = lunarDay <= SYNODIC / 2;
  const termX = Math.cos(phaseAngle) * R;
  // Right half lit when waxing, left half lit when waning
  const litPath = waxing
    ? `M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} A ${Math.abs(termX)} ${R} 0 0 ${termX >= 0 ? 0 : 1} ${cx} ${cy - R} Z`
    : `M ${cx} ${cy - R} A ${R} ${R} 0 0 0 ${cx} ${cy + R} A ${Math.abs(termX)} ${R} 0 0 ${termX >= 0 ? 1 : 0} ${cx} ${cy - R} Z`;

  // Overhead orbit position (Sun on the RIGHT)
  const orbitR = 92;
  const moonX = 160 + Math.cos(phaseAngle) * orbitR;
  const moonY = 140 - Math.sin(phaseAngle) * orbitR;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Overhead Orbit Diagram */}
      <div className="lg:col-span-6 glass-panel-solid rounded-xl p-5 flex flex-col gap-3">
        <div className="text-xs text-slate-600 dark:text-slate-400">Top-Down Orbital Geometry (Sun from Right)</div>
        <div className="flex-1 min-h-[280px] flex items-center justify-center rounded-xl bg-slate-100/70 dark:bg-[#060A12]">
          <svg viewBox="0 0 340 280" className="w-full max-w-[340px] h-64">
            {/* Sunlight rays from right */}
            {[55, 110, 165, 220].map((ry) => (
              <line key={ry} x1="336" y1={ry} x2="296" y2={ry} stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.55" />
            ))}
            <text x="328" y="28" textAnchor="end" className="fill-amber-500 text-[10px] font-mono">Sunlight →</text>

            {/* Orbit circle */}
            <circle cx="160" cy="140" r={orbitR} fill="none" stroke="rgba(148,163,184,0.3)" strokeDasharray="4 4" />

            {/* Earth */}
            <circle cx="160" cy="140" r="22" fill="#2563eb" />
            <path d="M 160 118 A 22 22 0 0 1 160 162 Z" fill="#60a5fa" opacity="0.65" />
            <text x="160" y="178" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono">Earth</text>

            {/* Moon */}
            <g transform={`translate(${moonX} ${moonY})`}>
              <circle r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.2" />
              <path d="M 0 -14 A 14 14 0 0 1 0 14 Z" fill="#f1f5f9" />
            </g>
          </svg>
        </div>
      </div>

      {/* View from Earth + Controls */}
      <div className="lg:col-span-6 glass-panel-solid rounded-xl p-5 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="shrink-0 rounded-xl bg-[#040711] p-3 border border-slate-800">
            <svg viewBox="0 0 200 200" className="w-40 h-40">
              <circle cx={cx} cy={cy} r={R} fill="#182235" />
              <path d={litPath} fill="#e2e8f0" />
            </svg>
          </div>
          <div className="space-y-2 text-center sm:text-left">
            <div className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
              Day {lunarDay.toFixed(1)} of {SYNODIC.toFixed(1)}
            </div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              {info.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{info.desc}</p>
            <div className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200 pt-1">
              Illumination: {illumination.toFixed(0)}%
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <label htmlFor="moon-day" className="text-slate-700 dark:text-slate-300 font-medium">Lunar Cycle Day</label>
              <span className="font-mono text-cyan-600 dark:text-cyan-400">{lunarDay.toFixed(1)} d</span>
            </div>
            <input id="moon-day" type="range" min={0} max={29.5} step={0.1} value={lunarDay} onChange={(e) => setLunarDay(Number(e.target.value))} className="lab-slider" />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {playing ? 'Pause Cycle' : 'Play Cycle'}
            </button>

            <div className="flex-1">
              <label htmlFor="moon-date" className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Pick Observation Date
              </label>
              <input
                id="moon-date"
                type="date"
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full px-3 py-1.5 text-sm rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
