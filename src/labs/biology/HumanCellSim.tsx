import { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, Pause, Play } from 'lucide-react';

interface HumanCellSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

interface Organelle {
  id: string;
  name: string;
  role: string;
  color: string;
  description: string;
  analogy: string;
}

const ORGANELLES: Organelle[] = [
  { id: 'nucleus', name: 'Nucleus', role: 'Genetic Command Center', color: '#3b82f6', description: 'Houses chromosomal DNA and coordinates gene expression, growth, and cell division.', analogy: 'Blueprint vault & control room' },
  { id: 'nucleolus', name: 'Nucleolus', role: 'Ribosome Factory', color: '#60a5fa', description: 'Dense inner region of the nucleus that assembles ribosomal subunits from rRNA and proteins.', analogy: 'Machinery assembly desk' },
  { id: 'mitochondria', name: 'Mitochondria', role: 'ATP Energy Generator', color: '#06b6d4', description: 'Performs cellular respiration to transform glucose and oxygen into usable ATP energy.', analogy: 'Power plant' },
  { id: 'er-rough', name: 'Rough ER', role: 'Protein Synthesis & Folding', color: '#22d3ee', description: 'Folded membrane sheets studded with ribosomes that synthesize and fold secreted or membrane proteins.', analogy: 'Assembly line' },
  { id: 'er-smooth', name: 'Smooth ER', role: 'Lipid Synthesis & Detox', color: '#14b8a6', description: 'Builds phospholipids and steroids, stores calcium ions, and detoxifies harmful molecules.', analogy: 'Chemical refinery' },
  { id: 'golgi', name: 'Golgi Apparatus', role: 'Packaging & Shipping', color: '#a78bfa', description: 'Modifies, sorts, and packages proteins into vesicles for delivery inside or outside the cell.', analogy: 'Sorting & postal hub' },
  { id: 'lysosome', name: 'Lysosome', role: 'Recycling & Digestion', color: '#f472b6', description: 'Contains acidic enzymes that break down worn-out organelles, debris, and invading microbes.', analogy: 'Recycling center' },
  { id: 'ribosome', name: 'Ribosomes', role: 'Protein Builders', color: '#fbbf24', description: 'Reads mRNA instructions to link amino acids into precise polypeptide protein chains.', analogy: '3D printer' },
  { id: 'membrane', name: 'Plasma Membrane', role: 'Selective Barrier', color: '#38bdf8', description: 'Flexible phospholipid bilayer controlling which nutrients enter and wastes exit the cell.', analogy: 'Smart security gate' },
  { id: 'cytoplasm', name: 'Cytoplasm', role: 'Suspension Medium', color: '#64748b', description: 'Gel-like cytosol and cytoskeleton fibers filling the cell and supporting internal transport.', analogy: 'Fluid factory floor' },
];

export function HumanCellSim({ onParamsChange }: HumanCellSimProps) {
  const [selectedId, setSelectedId] = useState('nucleus');
  const [animated, setAnimated] = useState(true);
  const [quizTarget, setQuizTarget] = useState<string | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  const selected = ORGANELLES.find((o) => o.id === selectedId) || ORGANELLES[0];

  useEffect(() => {
    onParamsChange?.({ selectedOrganelle: selected.name, role: selected.role });
  }, [selected, onParamsChange]);

  const handleSelect = (id: string) => {
    if (quizTarget) {
      if (id === quizTarget) {
        const org = ORGANELLES.find((o) => o.id === id);
        setQuizFeedback(`Correct! You found the ${org?.name}.`);
        setSelectedId(id);
        setQuizTarget(null);
      } else {
        setQuizFeedback('Not quite — try clicking another structure in the cell.');
      }
      return;
    }
    setSelectedId(id);
  };

  const startFindQuiz = () => {
    const pick = ORGANELLES[Math.floor(Math.random() * (ORGANELLES.length - 1))];
    setQuizTarget(pick.id);
    setQuizFeedback(`Find and click the ${pick.name} inside the cell diagram.`);
  };

  const activeRing = (id: string) =>
    selectedId === id && !quizTarget ? { stroke: '#ffffff', strokeWidth: 3 } : {};

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Interactive SVG Animal Cell */}
      <div className="lg:col-span-7 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 text-xs">
          <span className="text-slate-600 dark:text-slate-400">Eukaryotic Animal Cell — Click any organelle</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startFindQuiz}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-violet-500/15 text-violet-700 dark:text-violet-300 font-medium cursor-pointer hover:bg-violet-500/25"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Find Quiz
            </button>
            <button
              type="button"
              onClick={() => setAnimated((a) => !a)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {animated ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {animated ? 'Pause' : 'Play'}
            </button>
          </div>
        </div>

        {quizFeedback && (
          <div className="px-4 py-2 text-xs bg-violet-500/10 border-b border-violet-500/20 text-violet-700 dark:text-violet-200 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{quizFeedback}</span>
          </div>
        )}

        <div className="flex-1 min-h-[380px] flex items-center justify-center p-4 bg-slate-100/70 dark:bg-[#060A12]">
          <svg viewBox="0 0 560 400" className="w-full h-full max-h-[390px]">
            <style>{`
              @keyframes floatSoft {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(-4px); }
              }
              .cell-float { animation: floatSoft 4.2s ease-in-out infinite; }
              .cell-paused { animation: none; }
            `}</style>

            {/* Outer Plasma Membrane */}
            <ellipse
              cx="280"
              cy="200"
              rx="238"
              ry="172"
              fill="rgba(14,165,233,0.10)"
              stroke="#38bdf8"
              strokeWidth="8"
              className="cursor-pointer transition-opacity hover:opacity-90"
              onClick={() => handleSelect('membrane')}
              {...activeRing('membrane')}
            />

            {/* Cytoplasm clickable backdrop */}
            <ellipse
              cx="280"
              cy="200"
              rx="226"
              ry="160"
              fill="rgba(15,23,42,0.45)"
              className="cursor-pointer"
              onClick={() => handleSelect('cytoplasm')}
            />

            {/* Cytoskeleton subtle fibers */}
            <g stroke="rgba(148,163,184,0.15)" strokeWidth="1.5">
              <line x1="90" y1="150" x2="450" y2="260" />
              <line x1="120" y1="280" x2="440" y2="120" />
            </g>

            {/* Rough ER wrapping left side of nucleus */}
            <path
              d="M 185 145 Q 152 175 162 215 Q 170 250 205 268 Q 160 278 142 232 Q 124 180 165 130 Z"
              fill="rgba(34,211,238,0.35)"
              stroke="#22d3ee"
              strokeWidth="2.5"
              className="cursor-pointer"
              onClick={() => handleSelect('er-rough')}
              {...activeRing('er-rough')}
            />

            {/* Smooth ER */}
            <path
              d="M 140 255 Q 112 260 116 286 Q 122 308 158 302 Q 186 296 178 275 Z"
              fill="rgba(20,184,166,0.45)"
              stroke="#14b8a6"
              strokeWidth="2"
              className="cursor-pointer"
              onClick={() => handleSelect('er-smooth')}
              {...activeRing('er-smooth')}
            />

            {/* Nucleus */}
            <circle
              cx="268"
              cy="196"
              r="62"
              fill="rgba(59,130,246,0.52)"
              stroke="#60a5fa"
              strokeWidth="4"
              className="cursor-pointer"
              onClick={() => handleSelect('nucleus')}
              {...activeRing('nucleus')}
            />

            {/* Nucleolus */}
            <circle
              cx="274"
              cy="192"
              r="22"
              fill="#1d4ed8"
              stroke="#93c5fd"
              strokeWidth="2"
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                handleSelect('nucleolus');
              }}
              {...activeRing('nucleolus')}
            />

            {/* Golgi Apparatus */}
            <g
              className={`cursor-pointer ${animated ? 'cell-float' : 'cell-paused'}`}
              onClick={() => handleSelect('golgi')}
            >
              <path
                d="M 360 228 Q 405 240 432 212"
                fill="none"
                stroke="#a78bfa"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d="M 368 248 Q 412 260 440 232"
                fill="none"
                stroke="#c4b5fd"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d="M 378 266 Q 415 276 436 254"
                fill="none"
                stroke="#8b5cf6"
                strokeWidth="8"
                strokeLinecap="round"
              />
            </g>

            {/* Mitochondria (3 clickable) */}
            {[
              { x: 385, y: 120, rot: -22 },
              { x: 245, y: 318, rot: 14 },
              { x: 138, y: 108, rot: 28 },
            ].map((m, i) => (
              <g
                key={i}
                transform={`translate(${m.x} ${m.y}) rotate(${m.rot})`}
                className={`cursor-pointer ${animated ? 'cell-float' : 'cell-paused'}`}
                style={{ animationDelay: `${i * 0.6}s` }}
                onClick={() => handleSelect('mitochondria')}
              >
                <ellipse
                  cx="0"
                  cy="0"
                  rx="36"
                  ry="16"
                  fill="rgba(6,182,212,0.42)"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                  {...activeRing('mitochondria')}
                />
                <path
                  d="M -24 0 Q -16 -9 -10 0 T 2 0 T 14 0 T 24 0"
                  fill="none"
                  stroke="#a5f3fc"
                  strokeWidth="2"
                />
              </g>
            ))}

            {/* Lysosomes */}
            {[
              { x: 356, y: 304 },
              { x: 196, y: 84 },
            ].map((l, i) => (
              <circle
                key={i}
                cx={l.x}
                cy={l.y}
                r="14"
                fill="rgba(244,114,182,0.55)"
                stroke="#f472b6"
                strokeWidth="2"
                className="cursor-pointer"
                onClick={() => handleSelect('lysosome')}
                {...activeRing('lysosome')}
              />
            ))}

            {/* Ribosomes */}
            {[
              [154, 178],
              [150, 200],
              [158, 224],
              [318, 120],
              [332, 134],
              [440, 175],
              [306, 294],
              [110, 204],
            ].map(([rx, ry], i) => (
              <circle
                key={i}
                cx={rx}
                cy={ry}
                r="4.5"
                fill="#fbbf24"
                className="cursor-pointer"
                onClick={() => handleSelect('ribosome')}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Inspector & Directory */}
      <div className="lg:col-span-5 glass-panel-solid rounded-xl p-5 flex flex-col gap-4">
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              {selected.name}
            </h2>
            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: selected.color }} />
          </div>
          <div className="text-xs font-medium text-cyan-700 dark:text-cyan-400">{selected.role}</div>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{selected.description}</p>
          <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            Analogy: <span className="text-slate-700 dark:text-slate-200">{selected.analogy}</span>
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Organelle Directory</div>
          <div className="grid grid-cols-2 gap-1.5">
            {ORGANELLES.map((org) => (
              <button
                key={org.id}
                type="button"
                onClick={() => handleSelect(org.id)}
                className={`flex items-center gap-2 px-3 py-2 text-xs rounded-lg border text-left transition-colors cursor-pointer ${
                  selectedId === org.id
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-800 dark:text-cyan-200 font-medium'
                    : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500/35'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: org.color }} />
                <span className="truncate">{org.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
