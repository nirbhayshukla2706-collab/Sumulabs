import { useEffect, useState } from 'react';

interface BodyExplorerSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

type SystemId = 'respiratory' | 'circulatory' | 'digestive' | 'nervous';

interface OrganInfo {
  id: string;
  name: string;
  stat: string;
  description: string;
  cx: number;
  cy: number;
}

const SYSTEMS: Record<SystemId, { label: string; color: string; summary: string; organs: OrganInfo[] }> = {
  respiratory: {
    label: 'Respiratory',
    color: '#06b6d4',
    summary: 'Brings oxygen into the bloodstream and expels carbon dioxide produced by cellular respiration.',
    organs: [
      { id: 'trachea', name: 'Trachea (Windpipe)', stat: '~11 cm length', description: 'Cartilage-ringed airway guiding inhaled air down into the left and right bronchi.', cx: 140, cy: 112 },
      { id: 'lungs', name: 'Lungs & Alveoli', stat: '~300M alveoli', description: 'Spongy paired organs where thin alveolar sacs exchange O₂ and CO₂ with capillaries.', cx: 112, cy: 162 },
      { id: 'diaphragm', name: 'Diaphragm', stat: 'Primary breathing muscle', description: 'Dome-shaped muscle beneath the lungs that flattens on inhalation to lower chest pressure.', cx: 140, cy: 204 },
    ],
  },
  circulatory: {
    label: 'Circulatory',
    color: '#f43f5e',
    summary: 'Pumps blood continuously to deliver oxygen, nutrients, and hormones while removing metabolic wastes.',
    organs: [
      { id: 'heart', name: 'Heart', stat: '~70 beats/min', description: 'Four-chambered muscular pump circulating oxygenated and deoxygenated blood through two loops.', cx: 152, cy: 158 },
      { id: 'aorta', name: 'Aorta & Arteries', stat: 'High-pressure vessels', description: 'Thick-walled vessels carrying oxygen-rich blood away from the heart to body tissues.', cx: 140, cy: 132 },
      { id: 'veins', name: 'Veins & Capillaries', stat: '~100,000 km network', description: 'Microscopic capillaries swap gases and nutrients; valved veins return blood to the heart.', cx: 118, cy: 242 },
    ],
  },
  digestive: {
    label: 'Digestive',
    color: '#f59e0b',
    summary: 'Breaks complex food mechanically and chemically into absorbable glucose, amino acids, and lipids.',
    organs: [
      { id: 'esophagus', name: 'Esophagus', stat: 'Peristalsis transport', description: 'Muscular tube pushing swallowed food smoothly down to the stomach.', cx: 140, cy: 122 },
      { id: 'stomach', name: 'Stomach', stat: 'pH 1.5–3.5', description: 'Churns food with hydrochloric acid and pepsin enzyme to begin protein digestion.', cx: 154, cy: 198 },
      { id: 'liver', name: 'Liver', stat: 'Produces bile', description: 'Processes absorbed nutrients, detoxifies blood, and releases bile to emulsify fats.', cx: 116, cy: 190 },
      { id: 'intestines', name: 'Small & Large Intestines', stat: '~7 m combined', description: 'Small intestine absorbs most nutrients via villi; large intestine reabsorbs water.', cx: 140, cy: 248 },
    ],
  },
  nervous: {
    label: 'Nervous',
    color: '#a78bfa',
    summary: 'Coordinates thoughts, reflexes, sensing, and organ control through rapid electrochemical impulses.',
    organs: [
      { id: 'brain', name: 'Brain', stat: '~86 billion neurons', description: 'Central processing hub managing memory, speech, motor planning, vision, and autonomic control.', cx: 140, cy: 52 },
      { id: 'spinal-cord', name: 'Spinal Cord', stat: 'Signal superhighway', description: 'Protected bundle of nerve fibers routing sensory data up and motor commands downward.', cx: 140, cy: 162 },
      { id: 'peripheral', name: 'Peripheral Nerves', stat: 'Up to 120 m/s', description: 'Branching axons carrying touch, temperature, and muscle control signals to limbs.', cx: 88, cy: 215 },
    ],
  },
};

export function BodyExplorerSim({ onParamsChange }: BodyExplorerSimProps) {
  const [sysId, setSysId] = useState<SystemId>('respiratory');
  const [selectedOrganIdx, setSelectedOrganIdx] = useState(0);

  const system = SYSTEMS[sysId];
  const organ = system.organs[selectedOrganIdx] || system.organs[0];

  useEffect(() => {
    onParamsChange?.({ system: system.label, organ: organ.name });
  }, [system.label, organ.name, onParamsChange]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <div className="lg:col-span-6 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
        <div className="flex flex-wrap gap-1 p-2 border-b border-slate-200 dark:border-slate-800/80">
          {(Object.keys(SYSTEMS) as SystemId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSysId(id);
                setSelectedOrganIdx(0);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                sysId === id
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {SYSTEMS[id].label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-[380px] flex items-center justify-center p-4 bg-slate-100/70 dark:bg-[#060A12]">
          <svg viewBox="0 0 280 390" className="w-64 h-[360px]">
            <style>{`
              @keyframes flowPulse {
                from { stroke-dashoffset: 36; }
                to { stroke-dashoffset: 0; }
              }
              .bio-flow { animation: flowPulse 1.8s linear infinite; }
            `}</style>
            {/* Clean silhouette */}
            <circle cx="140" cy="54" r="30" fill="rgba(148,163,184,0.16)" stroke="rgba(148,163,184,0.45)" strokeWidth="2" />
            <path
              d="M 102 96 L 178 96 Q 204 98 206 130 L 214 236 L 192 238 L 184 150 L 180 238 L 172 360 L 146 360 L 140 256 L 134 360 L 108 360 L 100 238 L 96 150 L 88 238 L 66 236 L 74 130 Q 76 98 102 96 Z"
              fill="rgba(148,163,184,0.12)"
              stroke="rgba(148,163,184,0.38)"
              strokeWidth="2"
            />

            {/* System-specific stylized pathways */}
            {sysId === 'respiratory' && (
              <g>
                <line x1="140" y1="84" x2="140" y2="136" stroke="#06b6d4" strokeWidth="7" strokeLinecap="round" />
                <ellipse cx="114" cy="166" rx="22" ry="34" fill="rgba(6,182,212,0.35)" stroke="#22d3ee" strokeWidth="2" />
                <ellipse cx="166" cy="166" rx="22" ry="34" fill="rgba(6,182,212,0.35)" stroke="#22d3ee" strokeWidth="2" />
                <path d="M 96 206 Q 140 192 184 206" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
              </g>
            )}
            {sysId === 'circulatory' && (
              <g>
                <path d="M 140 60 L 140 250 M 140 130 L 88 220 M 140 130 L 192 220 M 140 250 L 122 346 M 140 250 L 158 346" fill="none" stroke="#f43f5e" strokeWidth="3.5" strokeDasharray="8 10" className="bio-flow" />
                <circle cx="152" cy="158" r="16" fill="#e11d48" stroke="#fda4af" strokeWidth="2" />
              </g>
            )}
            {sysId === 'digestive' && (
              <g>
                <path d="M 140 76 L 140 184 Q 168 188 156 214 L 124 224 Q 162 238 122 256 Q 166 268 140 282" fill="none" stroke="#f59e0b" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                <ellipse cx="116" cy="192" rx="18" ry="12" fill="rgba(217,119,6,0.65)" />
              </g>
            )}
            {sysId === 'nervous' && (
              <g>
                <ellipse cx="140" cy="50" rx="20" ry="16" fill="rgba(167,139,250,0.65)" stroke="#c4b5fd" strokeWidth="2" />
                <path d="M 140 66 L 140 250 M 140 112 L 80 220 M 140 112 L 200 220 M 140 226 L 122 346 M 140 226 L 158 346" fill="none" stroke="#a78bfa" strokeWidth="3" strokeDasharray="6 12" className="bio-flow" />
              </g>
            )}

            {/* Clickable hotspot markers */}
            {system.organs.map((o, idx) => (
              <g
                key={o.id}
                onClick={() => setSelectedOrganIdx(idx)}
                className="cursor-pointer"
              >
                <circle
                  cx={o.cx}
                  cy={o.cy}
                  r={selectedOrganIdx === idx ? 12 : 8}
                  fill={system.color}
                  fillOpacity={selectedOrganIdx === idx ? 0.95 : 0.65}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text x={o.cx} y={o.cy + 4} textAnchor="middle" className="fill-white text-[9px] font-mono font-bold">
                  {idx + 1}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      <div className="lg:col-span-6 glass-panel-solid rounded-xl p-5 flex flex-col gap-4">
        <div>
          <div className="text-xs font-medium mb-1" style={{ color: system.color }}>
            {system.label} System
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{system.summary}</p>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">{organ.name}</h2>
            <span className="font-mono text-xs text-cyan-700 dark:text-cyan-400">{organ.stat}</span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{organ.description}</p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Structures in This System</div>
          {system.organs.map((o, idx) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setSelectedOrganIdx(idx)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-left text-sm transition-colors cursor-pointer ${
                selectedOrganIdx === idx
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-slate-900 dark:text-white font-medium'
                  : 'bg-white dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500/30'
              }`}
            >
              <span>
                <span className="font-mono text-xs mr-2 opacity-60">0{idx + 1}.</span>
                {o.name}
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{o.stat}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
