import { useMemo, useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { CATEGORY_INFO, ELEMENTS, ElementCategory, ElementData } from '../../data/elements';

interface PeriodicTableSimProps {
  onParamsChange?: (params: Record<string, string | number>) => void;
}

export function PeriodicTableSim({ onParamsChange }: PeriodicTableSimProps) {
  const [selected, setSelected] = useState<ElementData>(ELEMENTS[5]); // Carbon default
  const [activeCategory, setActiveCategory] = useState<ElementCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    onParamsChange?.({
      element: `${selected.name} (${selected.symbol})`,
      atomicNumber: selected.z,
      atomicMass: selected.mass,
      category: CATEGORY_INFO[selected.category].label,
    });
  }, [selected, onParamsChange]);

  const lowerQ = query.trim().toLowerCase();

  const matches = (el: ElementData) => {
    const catOk = activeCategory === 'all' || el.category === activeCategory;
    if (!catOk) return false;
    if (!lowerQ) return true;
    return (
      el.name.toLowerCase().includes(lowerQ) ||
      el.symbol.toLowerCase().includes(lowerQ) ||
      String(el.z) === lowerQ
    );
  };

  const mainGrid = useMemo(() => {
    const cells: { el: ElementData; col: number; row: number }[] = [];
    ELEMENTS.forEach((el) => {
      if (el.group > 0) {
        cells.push({ el, col: el.group, row: el.period });
      }
    });
    return cells;
  }, []);

  const lanthanides = useMemo(() => ELEMENTS.filter((e) => e.z >= 57 && e.z <= 71), []);
  const actinides = useMemo(() => ELEMENTS.filter((e) => e.z >= 89 && e.z <= 103), []);

  const renderTile = (el: ElementData) => {
    const isMatch = matches(el);
    const isSelected = selected.z === el.z;
    const cat = CATEGORY_INFO[el.category];
    return (
      <button
        key={el.z}
        type="button"
        onClick={() => setSelected(el)}
        className={`flex flex-col items-start justify-between p-1.5 rounded-md border text-left transition-all cursor-pointer min-w-[44px] h-[52px] ${cat.colorClass} ${
          isSelected ? 'ring-2 ring-cyan-400 scale-105 z-10' : ''
        } ${isMatch ? 'opacity-100' : 'opacity-20'}`}
        title={`${el.name} (${el.symbol}) — ${cat.label}`}
      >
        <span className="text-[9px] font-mono opacity-80 leading-none">{el.z}</span>
        <span className="font-display text-sm font-semibold leading-none">{el.symbol}</span>
        <span className="text-[8px] truncate w-full opacity-75 leading-none">{el.name}</span>
      </button>
    );
  };

  const catInfo = CATEGORY_INFO[selected.category];
  const neutronsApprox = Math.round(selected.mass) - selected.z;

  return (
    <div className="space-y-4">
      {/* Filter & Search Bar */}
      <div className="glass-panel-solid rounded-xl p-4 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, symbol, or Z..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setQuery('');
            }}
            className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline self-start sm:self-auto cursor-pointer"
          >
            Show All 118 Elements
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(CATEGORY_INFO) as ElementCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory((prev) => (prev === cat ? 'all' : cat))}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                activeCategory === cat
                  ? CATEGORY_INFO[cat].colorClass + ' ring-1 ring-current'
                  : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {CATEGORY_INFO[cat].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Scrollable 18-Column Periodic Table */}
        <div className="xl:col-span-9 glass-panel-solid rounded-xl p-4 overflow-x-auto">
          <div className="min-w-[840px] space-y-4">
            <div
              className="grid gap-1"
              style={{ gridTemplateColumns: 'repeat(18, minmax(44px, 1fr))', gridTemplateRows: 'repeat(7, 52px)' }}
            >
              {mainGrid.map(({ el, col, row }) => (
                <div key={el.z} style={{ gridColumn: col, gridRow: row }}>
                  {renderTile(el)}
                </div>
              ))}
              {/* Markers for Lanthanide/Actinide rows */}
              <div
                style={{ gridColumn: 3, gridRow: 6 }}
                className="flex items-center justify-center rounded-md border border-dashed border-fuchsia-500/40 text-[10px] font-mono text-fuchsia-600 dark:text-fuchsia-300"
              >
                57–71
              </div>
              <div
                style={{ gridColumn: 3, gridRow: 7 }}
                className="flex items-center justify-center rounded-md border border-dashed border-purple-500/40 text-[10px] font-mono text-purple-600 dark:text-purple-300"
              >
                89–103
              </div>
            </div>

            {/* f-block rows */}
            <div className="space-y-1 pl-[calc(2*(100%/18)+8px)]">
              <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(15, minmax(44px, 1fr))' }}>
                {lanthanides.map((el) => renderTile(el))}
              </div>
              <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(15, minmax(44px, 1fr))' }}>
                {actinides.map((el) => renderTile(el))}
              </div>
            </div>
          </div>
        </div>

        {/* Element Inspector with Bohr Shell Diagram */}
        <div className="xl:col-span-3 glass-panel-solid rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Atomic No. {selected.z} · Period {selected.period}
              </div>
              <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white mt-0.5">
                {selected.name}
              </h2>
              <div className="text-xs mt-1" style={{ color: catInfo.badgeHex }}>
                {catInfo.label} · {selected.phase} at STP
              </div>
            </div>
            <div className="font-display text-3xl font-bold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white">
              {selected.symbol}
            </div>
          </div>

          {/* Bohr Electron Shell Model */}
          <div className="rounded-xl bg-slate-100/80 dark:bg-[#060A12] border border-slate-200/70 dark:border-slate-800/70 p-2 flex items-center justify-center">
            <svg viewBox="0 0 220 220" className="w-48 h-48">
              <circle cx="110" cy="110" r="16" fill={catInfo.badgeHex} fillOpacity="0.88" />
              <text x="110" y="114" textAnchor="middle" className="fill-white text-[11px] font-mono font-bold">
                {selected.z}+
              </text>
              {selected.shells.map((count, idx) => {
                const r = 28 + idx * 12;
                return (
                  <g key={idx}>
                    <circle
                      cx="110"
                      cy="110"
                      r={r}
                      fill="none"
                      stroke="rgba(148,163,184,0.35)"
                      strokeWidth="1"
                    />
                    {Array.from({ length: count }).map((_, eIdx) => {
                      const angle = (eIdx / count) * Math.PI * 2 - Math.PI / 2;
                      const ex = 110 + Math.cos(angle) * r;
                      const ey = 110 + Math.sin(angle) * r;
                      return (
                        <circle
                          key={eIdx}
                          cx={ex}
                          cy={ey}
                          r={count > 20 ? 2 : 3}
                          fill="#22d3ee"
                        />
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-800/80">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Atomic Mass</div>
              <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{selected.mass} u</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Electronegativity</div>
              <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                {selected.electronegativity !== null ? selected.electronegativity.toFixed(2) : 'N/A'}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Protons / Electrons</div>
              <div className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">{selected.z}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Neutrons (est.)</div>
              <div className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">{neutronsApprox}</div>
            </div>
            <div className="col-span-2">
              <div className="text-slate-500 dark:text-slate-400 mb-0.5">Electron Shells</div>
              <div className="font-mono text-sm text-cyan-600 dark:text-cyan-400">
                {selected.shells.join(' – ')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
