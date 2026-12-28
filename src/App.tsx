import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  BarChart3,
  CheckCircle2,
  Dna,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  Orbit,
  Search,
  Sigma,
  Star,
  Sun,
  Trophy,
  User,
  X,
  Zap,
} from 'lucide-react';
import { useLabStore } from './hooks/useLabStore';
import { useAuth } from './contexts/AuthContext';
import { ensureUserProfile, saveQuizRecord, saveUserProfilePatch } from './services/cloudLabService';
import { EXPERIMENTS, LAB_META, getExperimentById, getExperimentsByLab } from './data/experiments';
import { LabBuddyContext, LabId, NavSection } from './types';
import { ExperimentShell } from './components/ExperimentShell';
import { FocusedLearningApp } from './components/FocusedLearningApp';
import { DashboardView } from './views/DashboardView';
import { LabBuddyView } from './views/LabBuddyView';
import { ChallengesView } from './views/ChallengesView';
import { ProgressView } from './views/ProgressView';

// Physics simulations
import { PendulumSim } from './labs/physics/PendulumSim';
import { ProjectileSim } from './labs/physics/ProjectileSim';
import { CircuitSim } from './labs/physics/CircuitSim';
import { OpticsSim } from './labs/physics/OpticsSim';

// Chemistry simulations
import { PeriodicTableSim } from './labs/chemistry/PeriodicTableSim';
import { ReactionSim } from './labs/chemistry/ReactionSim';
import { StatesOfMatterSim } from './labs/chemistry/StatesOfMatterSim';
import { PhSim } from './labs/chemistry/PhSim';

// Biology simulations
import { HumanCellSim } from './labs/biology/HumanCellSim';
import { BodyExplorerSim } from './labs/biology/BodyExplorerSim';
import { PhotosynthesisSim } from './labs/biology/PhotosynthesisSim';
import { EcosystemSim } from './labs/biology/EcosystemSim';

// Astronomy simulations
import { SolarSystem3D } from './labs/astronomy/SolarSystem3D';
import { GravitySim } from './labs/astronomy/GravitySim';
import { MoonPhaseSim } from './labs/astronomy/MoonPhaseSim';

// Mathematics laboratory
import { MathLab } from './labs/math/MathLab';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'physics', label: 'Physics Lab', icon: Zap },
  { id: 'chemistry', label: 'Chemistry Lab', icon: FlaskConical },
  { id: 'biology', label: 'Biology Lab', icon: Dna },
  { id: 'astronomy', label: 'Astronomy Lab', icon: Orbit },
  { id: 'mathematics', label: 'Mathematics Lab', icon: Sigma },
  { id: 'assistant', label: 'AI Science Assistant', icon: MessageSquare },
  { id: 'challenges', label: 'Challenges', icon: Trophy },
  { id: 'progress', label: 'My Progress', icon: BarChart3 },
];

export default function App() {
  const {
    progress,
    level,
    xpIntoLevel,
    xpForNextLevel,
    toggleTheme,
    setMode,
    toggleFavorite,
    markVisited,
    toggleCompleted,
    recordChallenge,
    addCustomChallenge,
    removeCustomChallenge,
    resetProgress,
  } = useLabStore();

  const { user, authReady } = useAuth();
  const profileReadyRef = useRef(false);

  const [viewMode, setViewMode] = useState<'focused' | 'classic-labs'>('focused');
  const [section, setSection] = useState<NavSection>('dashboard');
  const [activeExperimentId, setActiveExperimentId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [liveParams, setLiveParams] = useState<Record<string, string | number>>({});
  const [buddyContext, setBuddyContext] = useState<LabBuddyContext | null>(null);

  // Ensure Firestore user profile doc exists upon Google Sign-In (Master Gate for subcollections)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      profileReadyRef.current = false;
      return;
    }
    let cancelled = false;
    ensureUserProfile(user, {
      mode: progress.mode,
      theme: progress.theme,
      xp: progress.xp,
      streakDays: progress.streakDays,
      lastActiveDate: progress.lastActiveDate || new Date().toISOString().slice(0, 10),
      completedIds: progress.completedIds,
      favoriteIds: progress.favoriteIds,
    })
      .then(() => {
        if (!cancelled) profileReadyRef.current = true;
      })
      .catch(() => {
        // Error logged with structured context
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  // Debounced sync of XP/mode/theme/completedIds/favoriteIds back to Firestore
  useEffect(() => {
    if (!user || !user.emailVerified || !profileReadyRef.current) return;
    const timer = window.setTimeout(() => {
      void saveUserProfilePatch(user.uid, {
        mode: progress.mode,
        theme: progress.theme,
        xp: progress.xp,
        streakDays: progress.streakDays,
        lastActiveDate: progress.lastActiveDate || undefined,
        completedIds: progress.completedIds,
        favoriteIds: progress.favoriteIds,
      }).catch(() => {});
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [user, progress.mode, progress.theme, progress.xp, progress.streakDays, progress.lastActiveDate, progress.completedIds, progress.favoriteIds]);

  const handleNavigate = useCallback((next: NavSection) => {
    setSection(next);
    setActiveExperimentId(null);
    setMobileNavOpen(false);
    setSearchQuery('');
    setSearchFocused(false);
  }, []);

  const handleOpenExperiment = useCallback(
    (id: string) => {
      const exp = getExperimentById(id);
      if (!exp) return;
      setSection(exp.lab);
      setActiveExperimentId(id);
      setLiveParams({});
      markVisited(id);
      setMobileNavOpen(false);
      setSearchQuery('');
      setSearchFocused(false);
    },
    [markVisited]
  );

  const handleAskLabBuddy = useCallback((ctx: LabBuddyContext) => {
    setBuddyContext(ctx);
    setSection('assistant');
    setActiveExperimentId(null);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return EXPERIMENTS.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.shortDescription.toLowerCase().includes(q) ||
        e.lab.toLowerCase().includes(q) ||
        e.tags.some((t) => t.toLowerCase().includes(q))
    ).slice(0, 6);
  }, [searchQuery]);

  const activeExperiment = activeExperimentId ? getExperimentById(activeExperimentId) : undefined;

  const renderSimulation = (id: string) => {
    switch (id) {
      case 'pendulum':
        return <PendulumSim onParamsChange={setLiveParams} />;
      case 'projectile':
        return <ProjectileSim onParamsChange={setLiveParams} />;
      case 'circuit':
        return <CircuitSim onParamsChange={setLiveParams} />;
      case 'optics':
        return <OpticsSim onParamsChange={setLiveParams} />;
      case 'periodic-table':
        return <PeriodicTableSim onParamsChange={setLiveParams} />;
      case 'reactions':
        return <ReactionSim onParamsChange={setLiveParams} />;
      case 'states-of-matter':
        return <StatesOfMatterSim onParamsChange={setLiveParams} />;
      case 'ph-simulator':
        return <PhSim onParamsChange={setLiveParams} />;
      case 'human-cell':
        return <HumanCellSim onParamsChange={setLiveParams} />;
      case 'body-explorer':
        return <BodyExplorerSim onParamsChange={setLiveParams} />;
      case 'photosynthesis':
        return <PhotosynthesisSim onParamsChange={setLiveParams} />;
      case 'ecosystem':
        return <EcosystemSim onParamsChange={setLiveParams} />;
      case 'solar-system':
        return <SolarSystem3D onParamsChange={setLiveParams} />;
      case 'gravity-lab':
        return <GravitySim onParamsChange={setLiveParams} />;
      case 'moon-phases':
        return <MoonPhaseSim onParamsChange={setLiveParams} />;
      case 'math-lab':
        return <MathLab onParamsChange={setLiveParams} />;
      default:
        return null;
    }
  };

  const renderLabDirectory = (labId: LabId) => {
    const info = LAB_META[labId];
    const items = getExperimentsByLab(labId);

    return (
      <div className="space-y-6 animate-lab-enter">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className={`text-xs font-medium ${info.accentText} mb-1`}>Virtual Laboratory</div>
            <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">{info.name}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{info.tagline}</p>
          </div>
          <div className="text-xs font-mono text-slate-500">
            {items.filter((i) => progress.completedIds.includes(i.id)).length} / {items.length} completed
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((exp) => {
            const done = progress.completedIds.includes(exp.id);
            const fav = progress.favoriteIds.includes(exp.id);
            return (
              <div
                key={exp.id}
                className="glass-panel-solid rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-cyan-500/45 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {exp.difficulty} · {exp.duration} · +{exp.xp} XP
                    </span>
                    <div className="flex items-center gap-2">
                      {done && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Done
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleFavorite(exp.id)}
                        className={`cursor-pointer ${fav ? 'text-amber-400' : 'text-slate-400 hover:text-amber-400'}`}
                        aria-label="Toggle favorite"
                      >
                        <Star className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                    {exp.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {exp.shortDescription}
                  </p>
                  {progress.mode === 'teacher' && (
                    <div className="text-xs text-violet-700 dark:text-violet-300 bg-violet-500/10 rounded-lg p-2.5 mt-2">
                      <strong>Demo Tip:</strong> {exp.teacherGuide.presetSuggestion}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenExperiment(exp.id)}
                  className="self-start px-4 py-2 text-xs font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer"
                >
                  Open Simulation
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const todayISO = new Date().toISOString().slice(0, 10);

  if (viewMode === 'focused') {
    return (
      <FocusedLearningApp
        onOpenClassicLabs={() => setViewMode('classic-labs')}
        onRecordLabXp={(topic, score, total, xpEarned) => {
          recordChallenge(
            {
              category: topic,
              difficulty: 'Beginner',
              score,
              total,
              xpEarned,
            },
            false
          );
          if (user && user.emailVerified && profileReadyRef.current) {
            void saveQuizRecord(user.uid, {
              category: topic,
              difficulty: 'Beginner',
              score,
              total,
              xpEarned,
            }).catch(() => {});
          }
        }}
        totalXp={progress.xp}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100 lab-grid-bg flex">

      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Persistent Sidebar Navigation (All 9 Sections) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 glass-panel-solid border-r border-slate-200 dark:border-slate-800/80 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200 dark:border-slate-800/80 shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center text-white shrink-0">
              <Atom className="w-5 h-5" />
            </div>
            <span className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              SimuLab
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 9 Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Mode Switcher */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMode('student')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                progress.mode === 'student'
                  ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Student
            </button>
            <button
              type="button"
              onClick={() => setMode('teacher')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                progress.mode === 'teacher'
                  ? 'bg-white dark:bg-slate-800 text-violet-600 dark:text-violet-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Teacher
            </button>
          </div>
          <div className="px-2 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span>Level {level}</span>
            <span>{progress.xp} XP</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Utility Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 md:px-6 glass-panel-solid border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-md relative">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search experiments, topics, or laws..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border bg-slate-50 dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl glass-panel-solid shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden z-30">
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-500">No experiments match "{searchQuery}".</div>
                  ) : (
                    searchResults.map((exp) => (
                      <button
                        key={exp.id}
                        type="button"
                        onMouseDown={() => handleOpenExperiment(exp.id)}
                        className="w-full flex items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <div>
                          <div className="font-medium text-slate-900 dark:text-white">{exp.title}</div>
                          <div className="text-[11px] text-slate-500">{LAB_META[exp.lab].name}</div>
                        </div>
                        <span className="font-mono text-cyan-600 dark:text-cyan-400">{exp.difficulty}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('focused')}
              className="h-9 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Study Studio</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40 transition-colors cursor-pointer"
              aria-label="Toggle dark or light theme"
              title={`Switch to ${progress.theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {progress.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 md:px-6 py-6 md:py-8">
          {activeExperiment ? (
            <ExperimentShell
              experiment={activeExperiment}
              mode={progress.mode}
              isFavorite={progress.favoriteIds.includes(activeExperiment.id)}
              isCompleted={progress.completedIds.includes(activeExperiment.id)}
              onBack={() => setActiveExperimentId(null)}
              onToggleFavorite={() => toggleFavorite(activeExperiment.id)}
              onToggleCompleted={() => toggleCompleted(activeExperiment.id, activeExperiment.xp)}
              onAskLabBuddy={handleAskLabBuddy}
              liveParameters={liveParams}
            >
              {renderSimulation(activeExperiment.id)}
            </ExperimentShell>
          ) : section === 'dashboard' ? (
            <DashboardView
              mode={progress.mode}
              progress={progress}
              level={level}
              xpIntoLevel={xpIntoLevel}
              xpForNextLevel={xpForNextLevel}
              onNavigate={handleNavigate}
              onOpenExperiment={handleOpenExperiment}
            />
          ) : section === 'physics' ||
            section === 'chemistry' ||
            section === 'biology' ||
            section === 'astronomy' ||
            section === 'mathematics' ? (
            renderLabDirectory(section)
          ) : section === 'assistant' ? (
            <LabBuddyView
              mode={progress.mode}
              initialContext={buddyContext}
              onClearContext={() => setBuddyContext(null)}
            />
          ) : section === 'challenges' ? (
            <ChallengesView
              mode={progress.mode}
              dailyCompleted={progress.dailyCompletedDate === todayISO}
              customChallenges={progress.customChallenges}
              onRecordChallenge={recordChallenge}
              onAddCustom={addCustomChallenge}
              onRemoveCustom={removeCustomChallenge}
            />
          ) : (
            <ProgressView
              progress={progress}
              level={level}
              xpIntoLevel={xpIntoLevel}
              xpForNextLevel={xpForNextLevel}
              onOpenExperiment={handleOpenExperiment}
              onResetProgress={resetProgress}
            />
          )}
        </main>
      </div>
    </div>
  );
}
