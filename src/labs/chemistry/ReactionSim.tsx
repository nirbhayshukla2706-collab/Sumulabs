import { useEffect, useState } from 'react';
import { FlaskConical, Play, RotateCcw } from 'lucide-react';

interface ReactionSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

interface SupportedReaction {
  id: string;
  reactants: [string, string];
  equation: string;
  type: string;
  thermal: 'Exothermic' | 'Endothermic';
  effect: 'bubbles' | 'flame' | 'precipitate' | 'color-shift' | 'rust';
  liquidBefore: string;
  liquidAfter: string;
  observation: string;
  explanation: string;
}

const REACTANTS = [
  'HCl',
  'NaOH',
  'CH₄',
  'O₂',
  'H₂',
  'H₂O₂',
  'Zn',
  'AgNO₃',
  'NaCl',
  'CaCO₃',
  'Fe',
  'Na',
  'Cl₂',
  'CO₂',
  'H₂O',
];

const REACTIONS: SupportedReaction[] = [
  {
    id: 'neutralization',
    reactants: ['HCl', 'NaOH'],
    equation: 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)',
    type: 'Neutralization (Double Replacement)',
    thermal: 'Exothermic',
    effect: 'color-shift',
    liquidBefore: '#ef4444',
    liquidAfter: '#10b981',
    observation: 'Universal indicator shifts toward green neutral pH 7 as the solution warms slightly.',
    explanation: 'Hydrogen ions (H⁺) from hydrochloric acid combine with hydroxide ions (OH⁻) from sodium hydroxide to form neutral water and aqueous table salt.',
  },
  {
    id: 'methane-combustion',
    reactants: ['CH₄', 'O₂'],
    equation: 'CH₄(g) + 2O₂(g) → CO₂(g) + 2H₂O(g)',
    type: 'Complete Combustion',
    thermal: 'Exothermic',
    effect: 'flame',
    liquidBefore: '#334155',
    liquidAfter: '#0ea5e9',
    observation: 'Bright blue flame releases heat and forms invisible carbon dioxide and water vapor.',
    explanation: 'When ignited, methane rapidly oxidizes in oxygen, breaking C–H bonds and forming stronger C=O and O–H bonds that release substantial thermal energy.',
  },
  {
    id: 'water-synthesis',
    reactants: ['H₂', 'O₂'],
    equation: '2H₂(g) + O₂(g) → 2H₂O(l)',
    type: 'Synthesis (Combination)',
    thermal: 'Exothermic',
    effect: 'flame',
    liquidBefore: '#1e293b',
    liquidAfter: '#38bdf8',
    observation: 'Rapid flash of heat produces water droplets condensing on the cooler vessel wall.',
    explanation: 'Two diatomic hydrogen molecules combine with one oxygen molecule to form two polar covalent water molecules.',
  },
  {
    id: 'peroxide-decomp',
    reactants: ['H₂O₂', 'H₂O₂'],
    equation: '2H₂O₂(aq) → 2H₂O(l) + O₂(g)↑',
    type: 'Decomposition',
    thermal: 'Exothermic',
    effect: 'bubbles',
    liquidBefore: '#38bdf8',
    liquidAfter: '#bae6fd',
    observation: 'Steady effervescence as pure oxygen gas bubbles rapidly out of solution.',
    explanation: 'Hydrogen peroxide slowly breaks down into water and oxygen gas (catalyzed quickly by enzymes or manganese dioxide).',
  },
  {
    id: 'zinc-acid',
    reactants: ['Zn', 'HCl'],
    equation: 'Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g)↑',
    type: 'Single Replacement (Redox)',
    thermal: 'Exothermic',
    effect: 'bubbles',
    liquidBefore: '#64748b',
    liquidAfter: '#22d3ee',
    observation: 'Vigorous bubbles of hydrogen gas rise from the zinc granules as they dissolve.',
    explanation: 'Zinc is more reactive than hydrogen on the activity series, so it transfers electrons to H⁺ ions to liberate H₂ gas.',
  },
  {
    id: 'precipitation',
    reactants: ['AgNO₃', 'NaCl'],
    equation: 'AgNO₃(aq) + NaCl(aq) → AgCl(s)↓ + NaNO₃(aq)',
    type: 'Precipitation (Double Replacement)',
    thermal: 'Exothermic',
    effect: 'precipitate',
    liquidBefore: '#38bdf8',
    liquidAfter: '#e2e8f0',
    observation: 'Two clear solutions instantly cloud up and deposit dense white silver chloride solid.',
    explanation: 'Silver ions (Ag⁺) and chloride ions (Cl⁻) combine into an insoluble ionic lattice (AgCl) that settles at the bottom.',
  },
  {
    id: 'acid-carbonate',
    reactants: ['CaCO₃', 'HCl'],
    equation: 'CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g)↑',
    type: 'Acid–Carbonate Reaction',
    thermal: 'Exothermic',
    effect: 'bubbles',
    liquidBefore: '#cbd5e1',
    liquidAfter: '#38bdf8',
    observation: 'Rapid fizzing releases carbon dioxide gas while calcium carbonate dissolves.',
    explanation: 'Hydrochloric acid protonates carbonate ions into unstable carbonic acid, which immediately decomposes into water and CO₂ gas.',
  },
  {
    id: 'rusting',
    reactants: ['Fe', 'O₂'],
    equation: '4Fe(s) + 3O₂(g) → 2Fe₂O₃(s)',
    type: 'Synthesis / Oxidation',
    thermal: 'Exothermic',
    effect: 'rust',
    liquidBefore: '#64748b',
    liquidAfter: '#c2410c',
    observation: 'Metallic gray iron gradually develops a reddish-brown flaky oxide coating.',
    explanation: 'Iron atoms lose electrons to oxygen molecules over time (accelerated by moisture), producing iron(III) oxide.',
  },
  {
    id: 'sodium-chlorine',
    reactants: ['Na', 'Cl₂'],
    equation: '2Na(s) + Cl₂(g) → 2NaCl(s)',
    type: 'Synthesis (Ionic Bonding)',
    thermal: 'Exothermic',
    effect: 'flame',
    liquidBefore: '#a3e635',
    liquidAfter: '#f8fafc',
    observation: 'Intense golden glow forms white crystalline sodium chloride salt.',
    explanation: 'Reactive sodium transfers one valence electron to chlorine, producing oppositely charged Na⁺ and Cl⁻ ions locked in a crystal lattice.',
  },
  {
    id: 'photosynthesis-rxn',
    reactants: ['CO₂', 'H₂O'],
    equation: '6CO₂(g) + 6H₂O(l) → C₆H₁₂O₆(aq) + 6O₂(g)',
    type: 'Endothermic Biochemical Synthesis (with light)',
    thermal: 'Endothermic',
    effect: 'bubbles',
    liquidBefore: '#14b8a6',
    liquidAfter: '#10b981',
    observation: 'Requires light energy and chlorophyll; stores energy in glucose and releases O₂ gas.',
    explanation: 'Plants absorb solar energy to convert carbon dioxide and water into energy-rich glucose molecules and oxygen.',
  },
];

export function ReactionSim({ onParamsChange }: ReactionSimProps) {
  const [reactantA, setReactantA] = useState('HCl');
  const [reactantB, setReactantB] = useState('NaOH');
  const [reacted, setReacted] = useState(false);

  const match = REACTIONS.find(
    (r) =>
      (r.reactants[0] === reactantA && r.reactants[1] === reactantB) ||
      (r.reactants[0] === reactantB && r.reactants[1] === reactantA)
  );

  useEffect(() => {
    onParamsChange?.({
      reactants: `${reactantA} + ${reactantB}`,
      supported: match ? 'Yes' : 'No',
      equation: match ? match.equation : 'None',
    });
  }, [reactantA, reactantB, match, onParamsChange]);

  const handleRun = () => setReacted(true);
  const handleSelectPreset = (r: SupportedReaction) => {
    setReactantA(r.reactants[0]);
    setReactantB(r.reactants[1]);
    setReacted(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Reaction Vessel Stage */}
      <div className="lg:col-span-7 glass-panel-solid rounded-xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400">
          <span>Virtual Reaction Vessel</span>
          <span className="font-mono">
            {reacted && match ? match.thermal : 'Ready'}
          </span>
        </div>

        <div className="flex-1 min-h-[360px] flex flex-col items-center justify-center p-6 bg-slate-100/70 dark:bg-[#060A12] relative overflow-hidden">
          <svg viewBox="0 0 360 280" className="w-72 h-60">
            <style>{`
              @keyframes riseBubble {
                0% { transform: translateY(0px); opacity: 0.9; }
                100% { transform: translateY(-95px); opacity: 0; }
              }
              @keyframes flicker {
                0%, 100% { transform: scaleY(1); }
                50% { transform: scaleY(1.12); }
              }
              .rxn-bubble { animation: riseBubble 1.8s ease-in infinite; }
              .rxn-flame { transform-origin: 180px 190px; animation: flicker 0.35s ease-in-out infinite; }
            `}</style>

            {/* Glow behind vessel during exothermic reaction */}
            {reacted && match && match.effect === 'flame' && (
              <circle cx="180" cy="175" r="88" fill="rgba(56,189,248,0.18)" />
            )}

            {/* Conical Flask Liquid */}
            <path
              d="M 118 175 L 92 225 Q 88 238 104 238 L 256 238 Q 272 238 268 225 L 242 175 Z"
              fill={reacted && match ? match.liquidAfter : match ? match.liquidBefore : '#334155'}
              fillOpacity={reacted && match ? 0.85 : 0.45}
              style={{ transition: 'fill 0.7s ease, fill-opacity 0.5s ease' }}
            />

            {/* Animated bubbles */}
            {reacted && match && match.effect === 'bubbles' && (
              <g>
                {[135, 160, 180, 200, 225, 150, 195].map((bx, i) => (
                  <circle
                    key={i}
                    cx={bx}
                    cy={220 - (i % 3) * 14}
                    r={3 + (i % 3) * 1.5}
                    fill="#e0f2fe"
                    className="rxn-bubble"
                    style={{ animationDelay: `${i * 0.24}s` }}
                  />
                ))}
              </g>
            )}

            {/* Animated Flame */}
            {reacted && match && match.effect === 'flame' && (
              <g className="rxn-flame">
                <path
                  d="M 180 112 Q 214 162 180 198 Q 146 162 180 112 Z"
                  fill="rgba(56,189,248,0.85)"
                />
                <path
                  d="M 180 138 Q 198 168 180 192 Q 162 168 180 138 Z"
                  fill="rgba(254,240,138,0.9)"
                />
              </g>
            )}

            {/* Precipitate settling */}
            {reacted && match && match.effect === 'precipitate' && (
              <g>
                {Array.from({ length: 24 }).map((_, i) => (
                  <circle
                    key={i}
                    cx={108 + ((i * 19) % 144)}
                    cy={224 + (i % 3) * 4}
                    r={3}
                    fill="#f8fafc"
                  />
                ))}
              </g>
            )}

            {/* Rust flakes */}
            {reacted && match && match.effect === 'rust' && (
              <rect x="130" y="218" width="100" height="16" rx="4" fill="#9a3412" />
            )}

            {/* Flask Glass Outline */}
            <path
              d="M 155 48 L 155 112 L 88 225 Q 82 242 102 242 L 258 242 Q 278 242 272 225 L 205 112 L 205 48"
              fill="none"
              stroke="rgba(148,163,184,0.85)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="145" y1="48" x2="215" y2="48" stroke="rgba(148,163,184,0.95)" strokeWidth="5" strokeLinecap="round" />
          </svg>

          {/* Balanced Equation Display */}
          <div className="mt-2 text-center max-w-md space-y-1.5">
            {match ? (
              <>
                <div className="font-mono text-base md:text-lg font-semibold text-cyan-700 dark:text-cyan-300">
                  {reacted ? match.equation : `${reactantA} + ${reactantB} → ?`}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {reacted
                    ? `${match.type}. ${match.observation}`
                    : 'Press Run Reaction to simulate this verified reaction.'}
                </p>
              </>
            ) : (
              <>
                <div className="text-sm font-medium text-amber-600 dark:text-amber-400">
                  No supported reaction for {reactantA} + {reactantB}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  SimuLab never invents unverified chemistry. Pick one of the verified reactions in the list.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Selector & Presets */}
      <div className="lg:col-span-5 glass-panel-solid rounded-xl p-5 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="rxn-a" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Reactant A
            </label>
            <select
              id="rxn-a"
              value={reactantA}
              onChange={(e) => {
                setReactantA(e.target.value);
                setReacted(false);
              }}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {REACTANTS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rxn-b" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Reactant B
            </label>
            <select
              id="rxn-b"
              value={reactantB}
              onChange={(e) => {
                setReactantB(e.target.value);
                setReacted(false);
              }}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {REACTANTS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRun}
            disabled={!match}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Run Reaction
          </button>
          <button
            type="button"
            onClick={() => setReacted(false)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-500/40 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>

        {reacted && match && (
          <div className="p-3.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            <strong className="font-semibold text-cyan-700 dark:text-cyan-300">Why it reacts: </strong>
            {match.explanation}
          </div>
        )}

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5" />
            Verified Reactions Library ({REACTIONS.length})
          </div>
          <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
            {REACTIONS.map((r) => {
              const active = match?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectPreset(r)}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-violet-500/15 border-violet-500/40 text-violet-800 dark:text-violet-200'
                      : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="font-mono font-medium">{r.reactants[0]} + {r.reactants[1]}</div>
                  <div className="text-[11px] opacity-75">{r.type}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
