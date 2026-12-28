import { ArrowRight, Award, CheckCircle2, Clock, Flame, MessageSquare } from 'lucide-react';
import { EXPERIMENTS, LAB_META } from '../data/experiments';
import { LabId, NavSection, StoredProgress, UserMode } from '../types';

interface DashboardViewProps {
  mode: UserMode;
  progress: StoredProgress;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  onNavigate: (section: NavSection) => void;
  onOpenExperiment: (id: string) => void;
}

export function DashboardView({
  mode,
  progress,
  level,
  xpIntoLevel,
  xpForNextLevel,
  onNavigate,
  onOpenExperiment,
}: DashboardViewProps) {
  // Deterministic featured experiment of the day
  const dayOfYear = Math.floor(Date.now() / 86400000);
  const featured = EXPERIMENTS[dayOfYear % EXPERIMENTS.length];
  const popular = EXPERIMENTS.filter((e) => e.popular);
  const recent = progress.recentIds
    .map((id) => EXPERIMENTS.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e))
    .slice(0, 3);

  const labOrder: LabId[] = ['physics', 'chemistry', 'biology', 'astronomy', 'mathematics'];

  return (
    <div className="space-y-8 animate-lab-enter">
      {/* Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800/90 bg-[#070B14] min-h-[260px] flex items-center">
        <img
          src="/src/assets/images/hero_simulab_cosmos_1797852912778.jpg"
          alt="SimuLab observatory orbital visualization"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070B14] via-[#070B14]/88 to-[#070B14]/25" />

        <div className="relative z-10 p-6 md:p-10 max-w-2xl space-y-4">
          <div className="text-xs font-medium text-cyan-300 tracking-wide">
            {mode === 'teacher' ? 'Teacher Demonstration Workspace' : 'Interactive Virtual Science Laboratory'}
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-white text-balance leading-[1.08]">
            Experiment without limits. Understand every law.
          </h1>
          <p className="text-sm md:text-base text-slate-300 leading-relaxed max-w-xl">
            Run mathematically accurate Physics, Chemistry, Biology, 3D Astronomy, and Mathematics simulations right in your browser—guided by LabBuddy AI.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenExperiment(featured.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              Launch Featured Lab
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-slate-600/80 bg-slate-900/60 hover:bg-slate-800/80 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              Ask LabBuddy
            </button>
          </div>
        </div>
      </section>

      {/* Progress / Daily Challenge / Featured Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* Featured Experiment of the Day */}
        <button
          type="button"
          onClick={() => onOpenExperiment(featured.id)}
          className="glass-panel-solid rounded-xl p-5 text-left hover:border-cyan-500/50 transition-all cursor-pointer flex flex-col justify-between gap-3"
        >
          <div>
            <div className="text-xs text-cyan-600 dark:text-cyan-400 font-medium mb-1">
              Experiment of the Day · {LAB_META[featured.lab].shortName}
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{featured.title}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              {featured.shortDescription}
            </p>
          </div>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/80 dark:border-slate-800">
            <span className="font-mono text-slate-500">{featured.duration} · +{featured.xp} XP</span>
            <span className="text-cyan-600 dark:text-cyan-400 font-medium">Open →</span>
          </div>
        </button>

        {/* Learning Progress Snapshot */}
        <button
          type="button"
          onClick={() => onNavigate('progress')}
          className="glass-panel-solid rounded-xl p-5 text-left hover:border-violet-500/50 transition-all cursor-pointer flex flex-col justify-between gap-3"
        >
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-violet-600 dark:text-violet-400 font-medium">Learning Progress</span>
              <span className="font-mono text-slate-500">Level {level}</span>
            </div>
            <div className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              {progress.completedIds.length} / {EXPERIMENTS.length} completed
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 mt-3 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-violet-500"
                style={{ width: `${(xpIntoLevel / xpForNextLevel) * 100}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/80 dark:border-slate-800">
            <span className="font-mono text-slate-500 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              {progress.streakDays}d streak · {progress.xp} XP
            </span>
            <span className="text-violet-600 dark:text-violet-400 font-medium">Details →</span>
          </div>
        </button>

        {/* Daily Science Challenge */}
        <button
          type="button"
          onClick={() => onNavigate('challenges')}
          className="glass-panel-solid rounded-xl p-5 text-left hover:border-emerald-500/50 transition-all cursor-pointer flex flex-col justify-between gap-3"
        >
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">Daily Science Challenge</span>
              <Award className="w-4 h-4 text-amber-400" />
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              4-Question Lab Sprint
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Test your mastery across mechanics, cells, optics, and chemistry for bonus XP.
            </p>
          </div>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/80 dark:border-slate-800">
            <span className="font-mono text-slate-500">
              {progress.dailyCompletedDate === new Date().toISOString().slice(0, 10)
                ? 'Done today'
                : 'Up to +90 XP'}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Play →</span>
          </div>
        </button>
      </section>

      {/* Quick Access Laboratories */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
          Virtual Laboratories
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {labOrder.map((labId) => {
            const info = LAB_META[labId];
            const count = EXPERIMENTS.filter((e) => e.lab === labId).length;
            return (
              <button
                key={labId}
                type="button"
                onClick={() => onNavigate(labId)}
                className="group glass-panel-solid rounded-xl overflow-hidden text-left hover:border-cyan-500/50 transition-all cursor-pointer flex flex-col"
              >
                <div className="relative h-32 w-full bg-[#090f1d] overflow-hidden">
                  {info.image ? (
                    <img
                      src={info.image}
                      alt={info.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : labId === 'astronomy' ? (
                    <svg viewBox="0 0 240 130" className="w-full h-full">
                      <rect width="240" height="130" fill="#060B16" />
                      <ellipse cx="120" cy="65" rx="92" ry="28" fill="none" stroke="rgba(59,130,246,0.35)" strokeWidth="1.2" transform="rotate(-10 120 65)" />
                      <ellipse cx="120" cy="65" rx="60" ry="18" fill="none" stroke="rgba(34,211,238,0.45)" strokeWidth="1.2" transform="rotate(-10 120 65)" />
                      <circle cx="120" cy="65" r="14" fill="#fbbf24" />
                      <circle cx="176" cy="54" r="6" fill="#38bdf8" />
                      <circle cx="52" cy="76" r="8" fill="#d6bc8c" />
                      <ellipse cx="52" cy="76" rx="15" ry="4" fill="none" stroke="#e4c988" strokeWidth="1.4" transform="rotate(-14 52 76)" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 240 130" className="w-full h-full">
                      <rect width="240" height="130" fill="#060B16" />
                      <line x1="20" y1="65" x2="220" y2="65" stroke="rgba(148,163,184,0.28)" strokeWidth="1" />
                      <line x1="120" y1="12" x2="120" y2="118" stroke="rgba(148,163,184,0.28)" strokeWidth="1" />
                      <path d="M 24 98 Q 72 18 120 65 T 216 32" fill="none" stroke="#6366f1" strokeWidth="2.5" />
                      <path d="M 40 112 Q 120 4 200 112" fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="4 4" />
                    </svg>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {info.name}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{info.tagline}</p>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 pt-1">
                    {count} {count === 1 ? 'suite' : 'simulations'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Explored */}
      {recent.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            Recently Explored
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recent.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => onOpenExperiment(exp.id)}
                className="glass-panel-solid rounded-xl p-4 text-left hover:border-cyan-500/40 transition-colors cursor-pointer"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">{LAB_META[exp.lab].shortName}</div>
                <div className="font-display text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                  {exp.title}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Popular Simulations */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
          Popular Simulations
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {popular.map((exp) => {
            const done = progress.completedIds.includes(exp.id);
            return (
              <button
                key={exp.id}
                type="button"
                onClick={() => onOpenExperiment(exp.id)}
                className="glass-panel-solid rounded-xl p-5 text-left hover:border-cyan-500/45 transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className={LAB_META[exp.lab].accentText}>{LAB_META[exp.lab].shortName}</span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Done
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {exp.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {exp.shortDescription}
                  </p>
                </div>
                <div className="text-[11px] font-mono text-slate-500 flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
                  <span>{exp.difficulty} · {exp.duration}</span>
                  <span>+{exp.xp} XP</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
