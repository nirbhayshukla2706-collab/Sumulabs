import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  FlaskConical,
  LayoutGrid,
  Leaf,
  Loader2,
  LogOut,
  Orbit,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PawPrint,
  Play,
  Search,
  Send,
  Sparkles,
  Square,
  Sun,
  User as UserIcon,
  Volume2,
  Wind,
} from 'lucide-react';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import {
  AnimalSpeciesId,
  DEFAULT_LESSONS,
  InteractiveLesson,
  LearningStageMode,
} from '../types/lesson';
import { VisualConceptStage3D } from './VisualConceptStage3D';
import { AnimalAnatomy3D } from './AnimalAnatomy3D';
import { InteractiveLabExperience } from './InteractiveLabExperience';
import { AuthGateModal } from './AuthGateModal';
import { useAuth } from '../contexts/AuthContext';

interface FocusedLearningAppProps {
  onOpenClassicLabs: () => void;
  onRecordLabXp: (topic: string, score: number, total: number, xpEarned: number) => void;
  totalXp: number;
}

const MODE_PILLS: { id: LearningStageMode; label: string; icon: typeof Leaf }[] = [
  { id: 'nature_tree', label: 'Nature', icon: Leaf },
  { id: 'animal_anatomy', label: 'Animals', icon: PawPrint },
  { id: 'water_cycle', label: 'Water', icon: Droplets },
  { id: 'volcano_cutaway', label: 'Volcano', icon: Flame },
  { id: 'space_cosmos', label: 'Space', icon: Orbit },
  { id: 'chemistry_bench', label: 'Chem Lab', icon: FlaskConical },
];

const QUICK_SUGGESTIONS = [
  'Explain photosynthesis',
  'How does a shark breathe?',
  'Inside a volcano',
  'Why do planets orbit?',
  'Acid-base titration chemicals',
];

export function FocusedLearningApp({
  onOpenClassicLabs,
  onRecordLabXp,
  totalXp,
}: FocusedLearningAppProps) {
  const { user, signOutUser } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // Start calmly on the sunlit animated Photosynthesis Tree — zero clutter, zero chemicals!
  const [lesson, setLesson] = useState<InteractiveLesson>(DEFAULT_LESSONS.photosynthesis);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [panelOpen, setPanelOpen] = useState(true);
  const speech = useSpeechSynthesis();

  // Beginner-friendly live sliders for the animated Photosynthesis tree
  const [sunlightPct, setSunlightPct] = useState(80);
  const [waterPct, setWaterPct] = useState(75);
  const [co2Pct, setCo2Pct] = useState(70);

  // Universal Gemini topic search
  const [searchInput, setSearchInput] = useState('');
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [chemTopic, setChemTopic] = useState<string | null>(null);

  // Inline calm Gemini follow-up Q&A inside right study panel
  const [qaInput, setQaInput] = useState('');
  const [qaBusy, setQaBusy] = useState(false);
  const [qaReply, setQaReply] = useState<string | null>(null);

  const isVisualStage =
    lesson.mode === 'nature_tree' ||
    lesson.mode === 'water_cycle' ||
    lesson.mode === 'volcano_cutaway' ||
    lesson.mode === 'space_cosmos';

  // Auto-advance the story softly while playing? Keep it user-controlled so learners stay focused
  useEffect(() => {
    setQaReply(null);
    setActiveStepIdx(0);
    speech.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  // Auto-read the current step when Auto-read is enabled and user steps through a visual lesson
  useEffect(() => {
    if (!speech.autoRead || !speech.supported || !isVisualStage) return;
    const step = lesson.steps[activeStepIdx];
    if (!step) return;
    speech.speak(`Step ${activeStepIdx + 1}: ${step.title}. ${step.explanation}`, `step-${activeStepIdx}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStepIdx, lesson.id, speech.autoRead]);

  // Close auth modal automatically once signed in
  useEffect(() => {
    if (user) setAuthModalOpen(false);
  }, [user]);

  const switchModePreset = useCallback((mode: LearningStageMode) => {
    setSearchError(null);
    if (mode === 'nature_tree') {
      setChemTopic(null);
      setLesson(DEFAULT_LESSONS.photosynthesis);
    } else if (mode === 'water_cycle') {
      setChemTopic(null);
      setLesson(DEFAULT_LESSONS.waterCycle);
    } else if (mode === 'volcano_cutaway') {
      setChemTopic(null);
      setLesson(DEFAULT_LESSONS.volcano);
    } else if (mode === 'space_cosmos') {
      setChemTopic(null);
      setLesson(DEFAULT_LESSONS.cosmos);
    } else if (mode === 'animal_anatomy') {
      setChemTopic(null);
      setLesson({
        id: 'preset-animals',
        topic: 'Animal Anatomy',
        title: 'Interactive Animal Anatomy',
        summary: 'Rotate, slice, and click sculpted organs inside a wolf, eagle, shark, or frog.',
        mode: 'animal_anatomy',
        recommendedAnimal: 'mammal',
        steps: [],
        quickTakeaway: 'Every animal’s organs evolved specifically for its habitat.',
        funFact: 'Click any organ directly on the 3D model to focus and inspect it.',
        source: 'preset',
      });
    } else if (mode === 'chemistry_bench') {
      setChemTopic(null);
      setLesson({
        id: 'preset-chem-bench',
        topic: 'Chemistry Bench',
        title: 'Interactive Wet-Lab Bench',
        summary: 'Explore hands-on chemical reactions, pH titration, and reagents.',
        mode: 'chemistry_bench',
        steps: [],
        quickTakeaway: 'Put on gloves first before pouring reagents into the beaker.',
        funFact: 'Ask for any chemical reaction in the search bar to load a custom bench.',
        source: 'preset',
      });
    }
  }, []);

  const loadTopicWithGemini = async (rawTopic: string) => {
    const trimmed = rawTopic.trim();
    if (trimmed.length < 2 || searchBusy) return;
    setSearchBusy(true);
    setSearchError(null);
    setQaReply(null);

    try {
      const res = await fetch('/api/design-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data.lesson) {
        throw new Error(data.message || data.error || 'Could not build that lesson right now.');
      }

      const nextLesson = data.lesson as InteractiveLesson;
      if (nextLesson.mode === 'chemistry_bench') {
        setChemTopic(trimmed);
      } else {
        setChemTopic(null);
      }
      setLesson(nextLesson);
      setActiveStepIdx(0);
      setIsPlaying(true);
      setPanelOpen(true);
      setSearchInput('');
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSearchBusy(false);
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void loadTopicWithGemini(searchInput);
  };

  const handleQaSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const q = qaInput.trim();
    if (!q || qaBusy) return;
    setQaInput('');
    setQaBusy(true);
    setQaReply(null);
    try {
      const currentStep = lesson.steps[activeStepIdx];
      const res = await fetch('/api/labbuddy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: q,
          history: [],
          level: 'Middle School',
          mode: 'explain',
          context: {
            experimentName: lesson.title,
            lab: lesson.mode,
            parameters: currentStep ? { Step: currentStep.title } : undefined,
          },
        }),
      });
      const data = await res.json();
      const replyText = data.reply || data.message || 'Could not reach Gemini right now.';
      setQaReply(replyText);
      if (speech.autoRead && speech.supported && data.reply) {
        speech.speak(data.reply, 'qa-reply');
      }
    } catch {
      setQaReply('Could not reach Gemini right now.');
    } finally {
      setQaBusy(false);
    }
  };

  const activeStep = lesson.steps[activeStepIdx] || lesson.steps[0];
  const isDarkStage = lesson.mode === 'space_cosmos' || lesson.mode === 'volcano_cutaway';

  // Full-screen Chemistry Bench mode only when user explicitly chooses Chem Lab or asks about chemicals
  if (lesson.mode === 'chemistry_bench') {
    return (
      <InteractiveLabExperience
        onBackHome={() => switchModePreset('nature_tree')}
        initialTopic={chemTopic}
        onOpenClassicLabs={onOpenClassicLabs}
        onOpenAnimal3D={() => switchModePreset('animal_anatomy')}
        onRecordLabXp={onRecordLabXp}
        totalXp={totalXp}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#f5f7f9] text-slate-900 font-sans">
      {/* Calm, Slim Top Header Bar */}
      <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-4 flex items-center justify-between gap-3 z-30">
        {/* Brand */}
        <button
          type="button"
          onClick={() => switchModePreset('nature_tree')}
          className="flex items-center gap-2 shrink-0 cursor-pointer"
          title="Return to Photosynthesis garden"
        >
          <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
            <Leaf className="w-4 h-4" />
          </div>
          <span className="hidden sm:inline font-display text-base font-bold tracking-tight text-slate-900">
            SimuLab
          </span>
        </button>

        {/* Universal Gemini Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 max-w-lg flex items-center relative"
        >
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Ask any topic — photosynthesis, shark breathing, volcanoes..."
            className="w-full h-9 pl-9 pr-20 rounded-full bg-slate-100 hover:bg-slate-200/70 focus:bg-white border border-transparent focus:border-emerald-600 text-xs sm:text-sm text-slate-900 placeholder:text-slate-500 outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={searchBusy || searchInput.trim().length < 2}
            className="absolute right-1 h-7 px-3 rounded-full bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-opacity"
          >
            {searchBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Explore'}
          </button>
        </form>

        {/* Compact Mode Pills */}
        <nav className="hidden xl:flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg shrink-0">
          {MODE_PILLS.map(({ id, label, icon: Icon }) => {
            const active = lesson.mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchModePreset(id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenClassicLabs}
            className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="Open classic 2D/3D mini labs & progress"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            More
          </button>
        </nav>

        {/* Right Utility: Mobile mode selector + Quiet Google Sign-In */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="xl:hidden flex items-center gap-1">
            <button
              type="button"
              onClick={() => switchModePreset(lesson.mode === 'animal_anatomy' ? 'nature_tree' : 'animal_anatomy')}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              {lesson.mode === 'animal_anatomy' ? <Leaf className="w-3.5 h-3.5" /> : <PawPrint className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{lesson.mode === 'animal_anatomy' ? 'Nature' : 'Animals'}</span>
            </button>
            <button
              type="button"
              onClick={() => switchModePreset('chemistry_bench')}
              className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              title="Chemistry Lab Bench"
            >
              <FlaskConical className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="h-8 px-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="" className="w-5 h-5 rounded-full object-cover" />
                  ) : (
                    <UserIcon className="w-3.5 h-3.5 text-slate-600" />
                  )}
                  <span className="hidden md:inline max-w-[80px] truncate">
                    {user.displayName?.split(' ')[0] || 'Account'}
                  </span>
                </button>
                {accountMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white border border-slate-200 shadow-xl p-1.5 z-50 text-xs">
                    <div className="px-2.5 py-2 border-b border-slate-100 mb-1">
                      <div className="font-semibold text-slate-900 truncate">{user.displayName || 'Learner'}</div>
                      <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenClassicLabs}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      All Mini Labs & Progress
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        void signOutUser();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="h-8 px-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {/* Error Notice Pill (only appears if search fails) */}
        {searchError && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-lg bg-rose-700 text-white text-xs font-medium shadow-lg flex items-center gap-2">
            <span>{searchError}</span>
            <button
              type="button"
              onClick={() => setSearchError(null)}
              className="underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Loading Overlay Pill when Gemini designs a fresh stage */}
        {searchBusy && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-medium shadow-lg inline-flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
            <span>Building your animated 3D lesson...</span>
          </div>
        )}

        {lesson.mode === 'animal_anatomy' ? (
          <AnimalAnatomy3D
            embedded
            initialSpecies={(lesson.recommendedAnimal as AnimalSpeciesId) || 'mammal'}
          />
        ) : (
          <div className="relative flex-1 min-w-0 h-full overflow-hidden">
            {/* Full-Viewport Animated 3D Visual Stage */}
            {isVisualStage && (
              <VisualConceptStage3D
                mode={lesson.mode as Exclude<LearningStageMode, 'animal_anatomy' | 'chemistry_bench'>}
                activeStepIdx={activeStepIdx}
                sunlightPct={sunlightPct}
                waterPct={waterPct}
                co2Pct={co2Pct}
                isPlaying={isPlaying}
              />
            )}

            {/* Quiet Top-Left Lesson Title Badge */}
            <div
              className={`pointer-events-none absolute top-3.5 left-4 z-10 max-w-[min(420px,calc(100vw-40px))] rounded-xl px-3.5 py-2.5 border shadow-sm ${
                isDarkStage
                  ? 'bg-[#0f172a] border-slate-700 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="font-display text-sm sm:text-base font-bold leading-tight">
                {lesson.title}
              </div>
              {lesson.equationOrFormula && (
                <div
                  className={`text-[11px] font-medium mt-0.5 ${
                    isDarkStage ? 'text-sky-300' : 'text-emerald-800'
                  }`}
                >
                  {lesson.equationOrFormula}
                </div>
              )}
            </div>

            {/* Clean Color-Coded Flow Legend (Only for Photosynthesis Tree so everything reads instantly!) */}
            {lesson.mode === 'nature_tree' && (
              <div className="hidden md:flex absolute top-22 left-4 z-10 flex-col gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 shadow-sm text-[11px] font-medium text-slate-700">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span>Sunlight energy ↓</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                  <span>Water rising ↑</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                  <span>CO₂ entering leaves →</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span>Fresh Oxygen released ↑</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
                  <span>Sugar feeding tree ↓</span>
                </div>
              </div>
            )}

            {/* Panel Re-Open Toggle when collapsed */}
            {!panelOpen && (
              <button
                type="button"
                onClick={() => setPanelOpen(true)}
                className="absolute top-3.5 right-3.5 z-20 h-9 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <PanelRightOpen className="w-4 h-4" />
                Lesson Notes
              </button>
            )}

            {/* Calm Bottom-Center Step Story Scrubber */}
            {lesson.steps.length > 0 && (
              <div
                className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[94%] rounded-2xl border shadow-lg px-2 py-1.5 flex items-center gap-1.5 ${
                  isDarkStage
                    ? 'bg-[#0f172a] border-slate-700 text-white'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    isDarkStage
                      ? 'bg-sky-600 hover:bg-sky-500 text-white'
                      : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                  }`}
                  title={isPlaying ? 'Pause animation' : 'Play animation'}
                  aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
                  disabled={activeStepIdx === 0}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-30 cursor-pointer ${
                    isDarkStage ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                  }`}
                  aria-label="Previous step"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1 overflow-x-auto">
                  {lesson.steps.map((step, i) => {
                    const active = i === activeStepIdx;
                    return (
                      <button
                        key={step.label + i}
                        type="button"
                        onClick={() => setActiveStepIdx(i)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? isDarkStage
                              ? 'bg-sky-500 text-white'
                              : 'bg-slate-900 text-white'
                            : isDarkStage
                            ? 'text-slate-300 hover:bg-slate-800'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {step.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveStepIdx((i) => Math.min(lesson.steps.length - 1, i + 1))}
                  disabled={activeStepIdx === lesson.steps.length - 1}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-30 cursor-pointer ${
                    isDarkStage ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                  }`}
                  aria-label="Next step"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {speech.supported && activeStep && (
                  <button
                    type="button"
                    onClick={() =>
                      speech.toggle(
                        `Step ${activeStepIdx + 1}: ${activeStep.title}. ${activeStep.explanation}`,
                        `step-${activeStepIdx}`
                      )
                    }
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      speech.speakingId === `step-${activeStepIdx}`
                        ? 'bg-amber-500 hover:bg-amber-400 text-white'
                        : isDarkStage
                        ? 'bg-slate-800 hover:bg-slate-700 text-sky-300'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                    title={speech.speakingId === `step-${activeStepIdx}` ? 'Stop reading aloud' : 'Read step aloud'}
                    aria-label={speech.speakingId === `step-${activeStepIdx}` ? 'Stop reading aloud' : 'Read step aloud'}
                  >
                    {speech.speakingId === `step-${activeStepIdx}` ? (
                      <Square className="w-3 h-3 fill-current" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Calm Collapsible Right-Side Study Panel (only on visual concept stages, AnimalAnatomy3D has its own) */}
        {lesson.mode !== 'animal_anatomy' && panelOpen && (
          <aside className="hidden md:flex w-[320px] shrink-0 h-full bg-white border-l border-slate-200 flex-col z-20">
            {/* Panel Header */}
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                  Step {activeStepIdx + 1} of {lesson.steps.length} · {activeStep?.keyTerm}
                </div>
                <h2 className="font-display text-sm font-bold text-slate-900 truncate">
                  {activeStep?.title || lesson.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                title="Hide notes panel"
                aria-label="Hide notes panel"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 text-xs">
              <p className="text-[13px] text-slate-700 leading-relaxed">
                {activeStep?.explanation || lesson.summary}
              </p>

              {/* Accessible Read-Aloud Controls */}
              {speech.supported && activeStep && (
                <div className="flex flex-wrap items-center gap-1.5 pb-1">
                  <button
                    type="button"
                    onClick={() =>
                      speech.toggle(
                        `Step ${activeStepIdx + 1}: ${activeStep.title}. ${activeStep.explanation}`,
                        `step-${activeStepIdx}`
                      )
                    }
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      speech.speakingId === `step-${activeStepIdx}`
                        ? 'bg-amber-500 hover:bg-amber-400 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {speech.speakingId === `step-${activeStepIdx}` ? (
                      <>
                        <Square className="w-2.5 h-2.5 fill-current" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        Read Aloud
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => speech.setAutoRead(!speech.autoRead)}
                    className={`h-7 px-2 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                      speech.autoRead
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                    title="Automatically read each step when you switch steps"
                  >
                    Auto-read {speech.autoRead ? 'On' : 'Off'}
                  </button>

                  <select
                    aria-label="Speech speed"
                    value={speech.rate}
                    onChange={(e) => speech.setRate(Number(e.target.value))}
                    className="h-7 px-1.5 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-700 cursor-pointer"
                  >
                    <option value={0.85}>0.85×</option>
                    <option value={1}>1×</option>
                    <option value={1.25}>1.25×</option>
                  </select>
                </div>
              )}

              {/* Interactive Beginner Sliders for Photosynthesis Tree */}
              {lesson.mode === 'nature_tree' && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="text-[11px] font-semibold text-slate-900">
                    Try changing nature’s balance
                  </div>

                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Sun className="w-3.5 h-3.5 text-amber-500" />
                        Sunlight
                      </span>
                      <span className="font-mono text-slate-900">{sunlightPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={sunlightPct}
                      onChange={(e) => setSunlightPct(Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Droplets className="w-3.5 h-3.5 text-sky-500" />
                        Water in Soil
                      </span>
                      <span className="font-mono text-slate-900">{waterPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={waterPct}
                      onChange={(e) => setWaterPct(Number(e.target.value))}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Wind className="w-3.5 h-3.5 text-slate-500" />
                        Air (CO₂)
                      </span>
                      <span className="font-mono text-slate-900">{co2Pct}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={co2Pct}
                      onChange={(e) => setCo2Pct(Number(e.target.value))}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                  </label>

                  <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Oxygen Output</span>
                    <span className="font-semibold text-emerald-700">
                      {Math.round(Math.min(sunlightPct, waterPct, co2Pct))}% pace
                    </span>
                  </div>
                </div>
              )}

              {/* Key Takeaway */}
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/70 space-y-1">
                <div className="text-[11px] font-semibold text-emerald-900">Key idea</div>
                <p className="text-emerald-800 leading-relaxed">{lesson.quickTakeaway}</p>
              </div>

              {/* Fun Fact */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-[11px] font-semibold text-slate-800">Fun fact</div>
                <p className="text-slate-600 leading-relaxed">{lesson.funFact}</p>
              </div>

              {/* Quick Topic Suggestions */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-semibold text-slate-500">Try exploring</div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void loadTopicWithGemini(s)}
                      className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Inline Gemini Answer */}
              {qaReply && (
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-slate-700 leading-relaxed">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-sky-700 uppercase tracking-wider">
                      <Sparkles className="w-3 h-3" /> Gemini Answer
                    </div>
                    {speech.supported && (
                      <button
                        type="button"
                        onClick={() => speech.toggle(qaReply, 'qa-reply')}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                        aria-label={speech.speakingId === 'qa-reply' ? 'Stop reading answer' : 'Read answer aloud'}
                      >
                        {speech.speakingId === 'qa-reply' ? (
                          <>
                            <Square className="w-2.5 h-2.5 fill-current" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            Listen
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  {qaReply}
                </div>
              )}
            </div>

            {/* Calm Inline Question Input */}
            <form
              onSubmit={handleQaSubmit}
              className="p-3 border-t border-slate-200 bg-slate-50 flex items-center gap-1.5"
            >
              <input
                type="text"
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                placeholder="Ask a follow-up question..."
                className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-600"
              />
              <button
                type="submit"
                disabled={qaBusy || !qaInput.trim()}
                className="w-9 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-white flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Ask Gemini"
              >
                {qaBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              </button>
            </form>
          </aside>
        )}
      </div>

      {/* Optional Google Sign-In Modal — ONLY opened when user clicks Sign In */}
      {authModalOpen && !user && (
        <AuthGateModal onContinueGuest={() => setAuthModalOpen(false)} />
      )}
    </div>
  );
}
