import { useState } from 'react';
import { Award, CheckCircle2, Flame, RotateCcw, Star } from 'lucide-react';
import { LabId, StoredProgress } from '../types';
import { BADGES, EXPERIMENTS, LAB_META } from '../data/experiments';

interface ProgressViewProps {
  progress: StoredProgress;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  onOpenExperiment: (id: string) => void;
  onResetProgress: () => void;
}

export function ProgressView({
  progress,
  level,
  xpIntoLevel,
  xpForNextLevel,
  onOpenExperiment,
  onResetProgress,
}: ProgressViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const completedSet = new Set(progress.completedIds);
  const pctTotal = Math.round((progress.completedIds.length / EXPERIMENTS.length) * 100);

  return (
    <div className="space-y-6 animate-lab-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">My Progress</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            All favorites, earned badges, and scores are stored locally in your browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-rose-500/40 hover:text-rose-500 cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Progress
        </button>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel-solid rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Researcher Level</div>
          <div className="font-display text-3xl font-semibold text-slate-900 dark:text-white mt-1">Level {level}</div>
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 mt-3 overflow-hidden">
            <div className="h-full bg-cyan-500" style={{ width: `${(xpIntoLevel / xpForNextLevel) * 100}%` }} />
          </div>
          <div className="font-mono text-[11px] text-slate-500 mt-1.5">{xpIntoLevel} / {xpForNextLevel} XP to next</div>
        </div>

        <div className="glass-panel-solid rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total XP Earned</div>
          <div className="font-mono text-3xl font-semibold text-cyan-600 dark:text-cyan-400 mt-1">{progress.xp}</div>
          <div className="text-xs text-slate-500 mt-2">From labs, quizzes & badges</div>
        </div>

        <div className="glass-panel-solid rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Experiments Completed</div>
          <div className="font-mono text-3xl font-semibold text-slate-900 dark:text-white mt-1">
            {progress.completedIds.length} / {EXPERIMENTS.length}
          </div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-2">{pctTotal}% laboratory coverage</div>
        </div>

        <div className="glass-panel-solid rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Streak</div>
          <div className="flex items-center gap-2 mt-1">
            <Flame className="w-6 h-6 text-amber-400" />
            <span className="font-mono text-3xl font-semibold text-slate-900 dark:text-white">{progress.streakDays}</span>
          </div>
          <div className="text-xs text-slate-500 mt-2">Consecutive active days</div>
        </div>
      </div>

      {/* Lab Completion Breakdown */}
      <div className="glass-panel-solid rounded-xl p-5 space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Completion by Laboratory</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {(Object.keys(LAB_META) as LabId[]).map((labId) => {
            const total = EXPERIMENTS.filter((e) => e.lab === labId).length;
            const done = EXPERIMENTS.filter((e) => e.lab === labId && completedSet.has(e.id)).length;
            const pct = total > 0 ? (done / total) * 100 : 0;
            return (
              <div key={labId} className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-xs font-medium text-slate-900 dark:text-white">{LAB_META[labId].shortName}</div>
                <div className="font-mono text-sm text-cyan-600 dark:text-cyan-400">{done} / {total}</div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-cyan-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Achievement Badges ({progress.earnedBadges.length} / {BADGES.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {BADGES.map((b) => {
            const earned = progress.earnedBadges.includes(b.id);
            return (
              <div
                key={b.id}
                className={`rounded-xl p-4 border transition-opacity ${
                  earned
                    ? 'glass-panel-solid border-cyan-500/40'
                    : 'bg-slate-100/50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/70 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Award className={`w-5 h-5 ${earned ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span className="font-mono text-[11px] text-slate-500">+{b.xpBonus} XP</span>
                </div>
                <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">{b.title}</div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{b.description}</p>
                <div className="text-[11px] mt-2 text-cyan-700 dark:text-cyan-400">
                  {earned ? 'Earned' : b.conditionLabel}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Favorites + Challenge History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel-solid rounded-xl p-5 space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-400" />
            Saved Favorites
          </h2>
          {progress.favoriteIds.length === 0 ? (
            <p className="text-xs text-slate-500">No saved experiments yet. Click Save inside any simulation.</p>
          ) : (
            <div className="space-y-2">
              {progress.favoriteIds.map((id) => {
                const exp = EXPERIMENTS.find((e) => e.id === id);
                if (!exp) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onOpenExperiment(id)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/40 text-left text-sm cursor-pointer"
                  >
                    <span className="text-slate-900 dark:text-white font-medium">{exp.title}</span>
                    <span className="text-xs text-slate-500">{LAB_META[exp.lab].shortName}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="glass-panel-solid rounded-xl p-5 space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Recent Challenge Scores
          </h2>
          {progress.challengeHistory.length === 0 ? (
            <p className="text-xs text-slate-500">Complete a Science Challenge to see your score history here.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {progress.challengeHistory.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{h.category}</div>
                    <div className="text-slate-500">{h.difficulty} · {h.date}</div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-cyan-600 dark:text-cyan-400 font-semibold">{h.score}/{h.total}</div>
                    <div className="text-slate-500">+{h.xpEarned} XP</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* In-Page Reset Confirmation Modal */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="glass-panel-solid rounded-xl p-6 max-w-sm w-full space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Reset all local progress?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              This clears completed experiments, XP, badges, favorites, and challenge score history stored in your browser.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
