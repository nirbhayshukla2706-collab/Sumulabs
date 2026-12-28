import { ReactNode, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Maximize2,
  Minimize2,
  MessageSquare,
  Star,
  BookOpen,
  Calculator,
  ClipboardList,
  GraduationCap,
} from 'lucide-react';
import { ExperimentMeta, LabBuddyContext, UserMode } from '../types';
import { LAB_META } from '../data/experiments';

interface ExperimentShellProps {
  experiment: ExperimentMeta;
  mode: UserMode;
  isFavorite: boolean;
  isCompleted: boolean;
  onBack: () => void;
  onToggleFavorite: () => void;
  onToggleCompleted: () => void;
  onAskLabBuddy: (context: LabBuddyContext) => void;
  liveParameters?: Record<string, string | number>;
  children: ReactNode;
}

type DeckTab = 'equations' | 'explanation' | 'instructions' | 'teacher';

export function ExperimentShell({
  experiment,
  mode,
  isFavorite,
  isCompleted,
  onBack,
  onToggleFavorite,
  onToggleCompleted,
  onAskLabBuddy,
  liveParameters,
  children,
}: ExperimentShellProps) {
  const [fullscreen, setFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState<DeckTab>(mode === 'teacher' ? 'teacher' : 'equations');
  const labInfo = LAB_META[experiment.lab];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fullscreen) setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const tabs: { id: DeckTab; label: string; icon: typeof Calculator }[] = [
    { id: 'equations', label: 'Equations', icon: Calculator },
    { id: 'explanation', label: 'How It Works', icon: BookOpen },
    { id: 'instructions', label: 'Instructions & Objectives', icon: ClipboardList },
    { id: 'teacher', label: 'Teacher Demo Guide', icon: GraduationCap },
  ];

  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-40 overflow-y-auto bg-slate-50 dark:bg-[#070B14] p-4 md:p-6'
          : 'space-y-5 animate-lab-enter'
      }
    >
      {/* Experiment Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between pb-4 border-b border-slate-200 dark:border-slate-800/80">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            {!fullscreen && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {labInfo.name}
              </button>
            )}
            {!fullscreen && <span aria-hidden="true">·</span>}
            <span className={labInfo.accentText}>{experiment.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{experiment.duration}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">+{experiment.xp} XP</span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
            {experiment.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleFavorite}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFavorite
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300'
                : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
            title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          >
            <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            {isFavorite ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={onToggleCompleted}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCompleted
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
            }`}
          >
            {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
            {isCompleted ? 'Completed' : 'Mark Complete'}
          </button>

          <button
            type="button"
            onClick={() =>
              onAskLabBuddy({
                experimentId: experiment.id,
                experimentName: experiment.title,
                lab: labInfo.name,
                parameters: liveParameters,
                initialPrompt: `Explain what happens right now in the ${experiment.title} and why the simulation behaves this way.`,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Ask LabBuddy
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={fullscreen ? 'Exit fullscreen (Esc)' : 'Presentation fullscreen mode'}
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {fullscreen ? 'Exit' : 'Fullscreen'}
          </button>
        </div>
      </div>

      {/* Main Interactive Simulation Stage */}
      <div>{children}</div>

      {/* Bottom Educational Deck */}
      <div className="glass-panel-solid rounded-xl overflow-hidden">
        <div className="flex items-center gap-1 overflow-x-auto px-2 pt-2 border-b border-slate-200 dark:border-slate-800/80">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-cyan-500 text-cyan-600 dark:text-cyan-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {activeTab === 'equations' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {experiment.equations.map((eq) => (
                <div
                  key={eq.label}
                  className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">{eq.label}</div>
                  <div className="font-mono text-base font-medium text-cyan-700 dark:text-cyan-300 mb-2">
                    {eq.formula}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{eq.meaning}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'explanation' && (
            <div className="max-w-3xl space-y-3">
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {experiment.explanation}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onAskLabBuddy({
                      experimentId: experiment.id,
                      experimentName: experiment.title,
                      lab: labInfo.name,
                      parameters: liveParameters,
                      initialPrompt: `Give me a simple analogy to understand ${experiment.title}.`,
                    })
                  }
                  className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  Need a simpler explanation? Ask LabBuddy →
                </button>
              </div>
            </div>
          )}

          {activeTab === 'instructions' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
                  Learning Objectives
                </h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {experiment.objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400 mt-0.5">0{idx + 1}.</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
                  How to Conduct This Experiment
                </h3>
                <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {experiment.instructions.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-violet-600 dark:text-violet-400 mt-0.5">{idx + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'teacher' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="text-xs font-medium text-cyan-700 dark:text-cyan-400">Demonstration Objective</div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{experiment.teacherGuide.objective}</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="text-xs font-medium text-blue-700 dark:text-blue-400">Suggested Preset</div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{experiment.teacherGuide.presetSuggestion}</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="text-xs font-medium text-violet-700 dark:text-violet-400">Class Discussion Prompt</div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{experiment.teacherGuide.demoPrompt}</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="text-xs font-medium text-amber-700 dark:text-amber-400">Common Misconception</div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{experiment.teacherGuide.misconception}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
