import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  LayoutGrid,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Compass,
  Trophy,
  ChevronRight,
  LogOut,
  Trash2,
  User as UserIcon,
  Globe,
  PawPrint,
  ArrowLeft,
  Square,
} from 'lucide-react';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { Lab3DScene } from './Lab3DScene';
import { AuthGateModal } from './AuthGateModal';
import { PRESET_LABS } from '../data/presetLabs';
import {
  CustomLabBlueprint,
  LAB_ENVIRONMENTS,
  LabEnvironmentId,
  LiveLabState,
  TargetObjectId,
} from '../types/lab3d';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteSavedCustomLab,
  loadSavedCustomLabs,
  saveCustomLab,
} from '../services/cloudLabService';
import {
  playDropBeep,
  playGlassClink,
  playGloveSnap,
  playPourBubbles,
  playStepComplete,
  playStirrerClick,
  setLabMuted,
} from '../utils/labSounds';

interface ChatMessage {
  id: string;
  role: 'ai' | 'user';
  text: string;
}

interface InteractiveLabExperienceProps {
  onOpenClassicLabs: () => void;
  onOpenAnimal3D: () => void;
  onBackHome?: () => void;
  initialTopic?: string | null;
  onRecordLabXp: (topic: string, score: number, total: number, xpEarned: number) => void;
  totalXp: number;
}

function createInitialLiveState(bp: CustomLabBlueprint): LiveLabState {
  return {
    glovesOn: false,
    stirrerOn: false,
    meterValue: bp.meterInitial,
    liquidVolumeMl: bp.beakerStartVolumeMl,
    addedVolumeMl: 0,
    liquidColor: bp.beakerLiquidColor,
    activeEffect: 'none',
    lastAction: 'Entered the 3D lab workbench',
    currentStepIdx: 0,
    completedSteps: [],
  };
}

function blendHexColors(a: string, b: string, ratio = 0.52): string {
  const parse = (hex: string) => {
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return [103, 199, 245];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  const r = Math.round(ar + (br - ar) * ratio);
  const g = Math.round(ag + (bg - ag) * ratio);
  const bl = Math.round(ab + (bb - ab) * ratio);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function InteractiveLabExperience({
  onOpenClassicLabs,
  onOpenAnimal3D,
  onBackHome,
  initialTopic,
  onRecordLabXp,
  totalXp,
}: InteractiveLabExperienceProps) {
  const { user, authReady, signOutUser } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const builtInitialTopicRef = useRef<string | null>(null);
  const [worldMenuOpen, setWorldMenuOpen] = useState(false);
  const [savedLabs, setSavedLabs] = useState<CustomLabBlueprint[]>([]);
  const [savingNotice, setSavingNotice] = useState<string | null>(null);

  const [blueprint, setBlueprint] = useState<CustomLabBlueprint>(PRESET_LABS[0]);
  const [environment, setEnvironment] = useState<LabEnvironmentId>(PRESET_LABS[0].environment || 'indoor_lab');
  const [liveState, setLiveState] = useState<LiveLabState>(() => createInitialLiveState(PRESET_LABS[0]));
  const liveStateRef = useRef<LiveLabState>(liveState);
  liveStateRef.current = liveState;
  const [muted, setMuted] = useState(false);
  const speech = useSpeechSynthesis();
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [resetCamCount, setResetCamCount] = useState(0);

  // Tablet HUD state
  const [tabletTab, setTabletTab] = useState<'mission' | 'steps' | 'quiz'>('mission');
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // AI Guide drawer state
  const [guideOpen, setGuideOpen] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: 'intro-0', role: 'ai', text: PRESET_LABS[0].funIntro },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Custom AI Lab Designer modal
  const [designerOpen, setDesignerOpen] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [designBusy, setDesignBusy] = useState(false);
  const [designError, setDesignError] = useState<string | null>(null);

  // Auto-clear transient reaction particle effects timer
  const effectTimerRef = useRef<number | null>(null);

  // Close sign-in modal cleanly once user authenticates (never auto-pop blocking modal on load)
  useEffect(() => {
    if (user) {
      setAuthModalOpen(false);
    }
  }, [user]);

  // Load user's saved custom AI 3D labs from Firestore
  useEffect(() => {
    if (!authReady || !user) {
      setSavedLabs([]);
      return;
    }
    let active = true;
    loadSavedCustomLabs(user.uid)
      .then((labs) => {
        if (active) setSavedLabs(labs);
      })
      .catch(() => {
        // Error already logged with structured context
      });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, guideOpen]);

  useEffect(() => {
    return () => {
      if (effectTimerRef.current) window.clearTimeout(effectTimerRef.current);
    };
  }, []);

  const pushAiLine = useCallback((text: string) => {
    setMessages((prev) => [
      ...prev.slice(-24),
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, role: 'ai', text },
    ]);
  }, []);

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      setLabMuted(next);
      if (next) speech.stop();
      return next;
    });
  };

  const loadBlueprint = useCallback((nextBp: CustomLabBlueprint) => {
    if (effectTimerRef.current) window.clearTimeout(effectTimerRef.current);
    setBlueprint(nextBp);
    setEnvironment(nextBp.environment || 'indoor_lab');
    setLiveState(createInitialLiveState(nextBp));
    setTabletTab('mission');
    setQuizChoice(null);
    setQuizSubmitted(false);
    setMessages([{ id: `intro-${nextBp.id}`, role: 'ai', text: nextBp.funIntro }]);
    setGuideOpen(true);
    setDesignerOpen(false);
    setDesignError(null);
    playStepComplete();
  }, []);

  const handleResetBench = () => {
    if (effectTimerRef.current) window.clearTimeout(effectTimerRef.current);
    setLiveState(createInitialLiveState(blueprint));
    setQuizChoice(null);
    setQuizSubmitted(false);
    setTabletTab('mission');
    pushAiLine('Bench rinsed and reset! Ready for round two?');
    playGlassClink();
  };

  const scheduleEffectClear = () => {
    if (effectTimerRef.current) window.clearTimeout(effectTimerRef.current);
    effectTimerRef.current = window.setTimeout(() => {
      setLiveState((prev) => ({ ...prev, activeEffect: 'none' }));
    }, 3600);
  };

  const handleInteract = useCallback(
    (id: TargetObjectId) => {
      const prev = liveStateRef.current;

      // Gentle safety rule nudge if user tries pouring flasks without gloves
      if (id.startsWith('flask-') && !prev.glovesOn) {
        setLiveState((s) => ({ ...s, lastAction: 'Tried handling flask without gloves' }));
        pushAiLine('Hold on, superhero! Click the mint-green glove box first to shield your hands!');
        setGuideOpen(true);
        return;
      }

      const next: LiveLabState = { ...prev };
      let aiFeedback = '';
      let shouldClearEffect = false;
      let justCompletedAll = false;

      if (id === 'gloves') {
        if (!prev.glovesOn) {
          playGloveSnap();
          next.glovesOn = true;
          next.lastAction = 'Equipped blue nitrile safety gloves';
          aiFeedback = 'Blue nitrile gloves snapped on! Looking sharp — now grab a flask or tool.';
        } else {
          aiFeedback = 'Already gloved up and safety-ready!';
        }
      } else if (id === 'stirrer') {
        playStirrerClick();
        next.stirrerOn = !prev.stirrerOn;
        next.lastAction = next.stirrerOn ? 'Turned magnetic stirrer ON' : 'Turned magnetic stirrer OFF';
        aiFeedback = next.stirrerOn
          ? 'Vortex engaged! That little magnetic bar is spinning like a DJ turntable.'
          : 'Stirrer paused — the solution is settling down.';
      } else if (id === 'pipette') {
        playDropBeep();
        next.addedVolumeMl = prev.addedVolumeMl + 5;
        next.liquidVolumeMl = Math.min(220, prev.liquidVolumeMl + 5);
        next.activeEffect = 'bubbles';
        next.lastAction = 'Added a precision micropipette drop';
        aiFeedback = 'Plip! Precision microliter drop landed right on target.';
        shouldClearEffect = true;
      } else if (id === 'bin') {
        playGlassClink();
        next.lastAction = 'Opened biohazard waste bin';
        aiFeedback = 'Nice lab etiquette! Tossing used tips keeps the bench spotless.';
      } else if (id === 'beaker') {
        playGlassClink();
        next.lastAction = 'Inspected spare graduated beaker';
        aiFeedback = 'Crystal-clean spare borosilicate beaker standing by for measurements!';
      } else if (id.startsWith('flask-')) {
        const flask = blueprint.flasks.find((f) => f.id === id);
        if (flask) {
          playPourBubbles();
          const rawVal = prev.meterValue + flask.meterDelta;
          next.meterValue = Number(
            Math.min(blueprint.meterMax, Math.max(blueprint.meterMin, rawVal)).toFixed(1)
          );
          next.addedVolumeMl = prev.addedVolumeMl + flask.volumeAddedMl;
          next.liquidVolumeMl = Math.min(220, prev.liquidVolumeMl + flask.volumeAddedMl);
          next.liquidColor = blendHexColors(prev.liquidColor, flask.resultColor, 0.62);
          next.activeEffect = flask.reactionEffect;
          next.lastAction = `Poured ${flask.label} (${flask.formula}) into reaction beaker`;
          aiFeedback = `Splash! Added ${flask.label} (${flask.formula}). ${flask.funFact}`;
          if (flask.reactionEffect !== 'none') shouldClearEffect = true;
        }
      }

      // Advance active step if user interacted with the target object
      const activeStep = blueprint.steps[prev.currentStepIdx];
      if (activeStep && activeStep.targetObject === id && !prev.completedSteps.includes(prev.currentStepIdx)) {
        next.completedSteps = [...prev.completedSteps, prev.currentStepIdx];
        const nextIdx = blueprint.steps.findIndex((_, i) => !next.completedSteps.includes(i));
        next.currentStepIdx = nextIdx === -1 ? blueprint.steps.length - 1 : nextIdx;
        aiFeedback = activeStep.completionLine;
        playStepComplete();
        if (nextIdx === -1) justCompletedAll = true;
      }

      setLiveState(next);
      if (shouldClearEffect) scheduleEffectClear();
      if (aiFeedback) pushAiLine(aiFeedback);
      if (justCompletedAll) {
        setTabletTab('quiz');
        onRecordLabXp(`${blueprint.title} (3D Lab)`, blueprint.steps.length, blueprint.steps.length, 60);
      }
    },
    [blueprint, pushAiLine, onRecordLabXp]
  );

  const buildLabForTopic = async (rawTopic: string) => {
    const trimmed = rawTopic.trim();
    if (!trimmed) return;
    setDesignBusy(true);
    setDesignError(null);
    setSavingNotice(null);
    try {
      const res = await fetch('/api/design-lab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data.blueprint) {
        throw new Error(data.message || data.error || 'Could not design this lab right now.');
      }
      const nextBp = data.blueprint as CustomLabBlueprint;
      loadBlueprint(nextBp);
      setTopicInput('');

      // Auto-save custom Gemini lab to Firestore when signed in with a verified Google account
      if (user && user.emailVerified) {
        try {
          const savedId = await saveCustomLab(user.uid, nextBp);
          setSavedLabs((prev) => [{ ...nextBp, id: savedId }, ...prev.filter((l) => l.id !== savedId)]);
          setSavingNotice('Saved to your Google account library!');
          window.setTimeout(() => setSavingNotice(null), 3000);
        } catch {
          // Structured error logged in service
        }
      }
    } catch (err) {
      setDesignError(err instanceof Error ? err.message : 'Lab generation failed. Try again.');
      setDesignerOpen(true);
    } finally {
      setDesignBusy(false);
    }
  };

  const handleDesignSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await buildLabForTopic(topicInput);
  };

  // Auto-build custom chemistry bench if user searched a chemistry topic in the main studio
  useEffect(() => {
    if (initialTopic && initialTopic.trim().length > 2 && builtInitialTopicRef.current !== initialTopic) {
      builtInitialTopicRef.current = initialTopic;
      void buildLabForTopic(initialTopic);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTopic]);

  const handleDeleteSavedLab = async (labId: string) => {
    if (!user) return;
    try {
      await deleteSavedCustomLab(user.uid, labId);
      setSavedLabs((prev) => prev.filter((l) => l.id !== labId));
    } catch {
      // Structured error logged in service
    }
  };

  const handleChatSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatBusy) return;
    setChatInput('');
    const nextHistory: ChatMessage[] = [
      ...messages,
      { id: `u-${Date.now()}`, role: 'user', text },
    ];
    setMessages(nextHistory);
    setChatBusy(true);
    try {
      const res = await fetch('/api/labbuddy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-8).map((m) => ({
            role: m.role === 'ai' ? 'assistant' : 'user',
            content: m.text,
          })),
          level: 'High School',
          mode: 'explain',
          context: {
            experimentName: blueprint.title,
            lab: blueprint.domain,
            parameters: {
              [blueprint.meterLabel]: `${liveState.meterValue}${blueprint.meterUnit}`,
              VolumeMl: liveState.liquidVolumeMl,
              Gloves: liveState.glovesOn ? 'ON' : 'OFF',
              Stirrer: liveState.stirrerOn ? 'ON' : 'OFF',
              LastAction: liveState.lastAction,
            },
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.reply) {
        throw new Error(data.message || data.error || 'Gemini is momentarily unavailable.');
      }
      pushAiLine(data.reply);
    } catch (err) {
      pushAiLine(err instanceof Error ? err.message : 'Could not reach Gemini right now.');
    } finally {
      setChatBusy(false);
    }
  };

  const handleQuizSubmit = () => {
    if (quizChoice === null || quizSubmitted) return;
    setQuizSubmitted(true);
    const correct = quizChoice === blueprint.quiz.correctIndex;
    if (correct) {
      playStepComplete();
      onRecordLabXp(`${blueprint.title} Quiz`, 1, 1, 50);
      pushAiLine(`Nailed it! +50 XP earned. ${blueprint.quiz.explanation}`);
    } else {
      pushAiLine(`Good try! ${blueprint.quiz.explanation}`);
    }
  };

  const progressPct = Math.round(
    (liveState.completedSteps.length / Math.max(1, blueprint.steps.length)) * 100
  );
  const allDone = liveState.completedSteps.length >= blueprint.steps.length;
  const activeStep = blueprint.steps[liveState.currentStepIdx];
  const activeTarget: TargetObjectId | null = allDone ? null : activeStep?.targetObject ?? null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#b9c6d0] select-none font-sans">
      {/* 100% Full-Viewport Interactive Three.js 3D Workbench */}
      <Lab3DScene
        blueprint={blueprint}
        liveState={liveState}
        environmentOverride={environment}
        activeTarget={activeTarget}
        resetCameraTrigger={resetCamCount}
        onInteract={handleInteract}
        onHoverChange={setHoveredLabel}
      />

      {/* Top-Left Utility Controls */}
      <div className="absolute top-3.5 left-3.5 z-20 flex items-center gap-2">
        {onBackHome && (
          <button
            type="button"
            onClick={onBackHome}
            className="h-9 px-3 rounded-lg bg-white hover:bg-slate-100 text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
            title="Return to Study Studio"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Study</span>
          </button>
        )}
        <button
          type="button"
          onClick={toggleMute}
          className="w-9 h-9 rounded-full bg-[#1e293b]/90 hover:bg-[#0f172a] text-white flex items-center justify-center shadow-md transition-colors cursor-pointer"
          aria-label={muted ? 'Unmute lab sounds' : 'Mute lab sounds'}
          title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setResetCamCount((c) => c + 1)}
          className="h-9 px-3 rounded-lg bg-[#1e293b]/90 hover:bg-[#0f172a] text-white text-xs font-medium inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
          title="Center workbench view"
        >
          <Compass className="w-3.5 h-3.5 text-sky-300" />
          <span className="hidden lg:inline">Center View</span>
        </button>

        {/* World / Biome Environment Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setWorldMenuOpen((o) => !o)}
            className="h-9 px-3 rounded-lg bg-[#1e293b]/90 hover:bg-[#0f172a] text-white text-xs font-medium inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
            title="Move lab to any world environment"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-300" />
            <span>{LAB_ENVIRONMENTS.find((e) => e.id === environment)?.label || 'World'}</span>
          </button>
          {worldMenuOpen && (
            <div className="absolute left-0 mt-1.5 w-60 rounded-xl bg-[#0f172a] border border-slate-700 text-white shadow-2xl p-2 z-40 grid grid-cols-1 gap-1">
              <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Move 3D Lab Anywhere
              </div>
              {LAB_ENVIRONMENTS.map((env) => {
                const active = env.id === environment;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => {
                      setEnvironment(env.id);
                      setWorldMenuOpen(false);
                      pushAiLine(`Teleported your 3D workbench to: ${env.label}! (${env.tagline})`);
                    }}
                    className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                      active ? 'bg-[#0284c7] text-white font-semibold' : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: env.accent }} />
                    <div className="min-w-0">
                      <div className="leading-tight truncate">{env.label}</div>
                      <div className={`text-[10px] truncate ${active ? 'text-sky-100' : 'text-slate-400'}`}>
                        {env.tagline}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAnimal3D}
          className="h-9 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
          title="Explore interactive 3D animal body structures"
        >
          <PawPrint className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Animal 3D</span>
        </button>

        <button
          type="button"
          onClick={onOpenClassicLabs}
          className="h-9 px-3 rounded-lg bg-[#1e293b]/90 hover:bg-[#0f172a] text-white text-xs font-medium inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-cyan-300" />
          <span className="hidden lg:inline">Mini Labs</span>
        </button>
      </div>

      {/* Top-Center Active Lab Label (Subtle solid pill, keeps center 3D scene open) */}
      <div className="hidden md:flex absolute top-3.5 left-1/2 -translate-x-1/2 z-20 items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-[#0f172a]/85 text-white shadow-md">
        <FlaskConical className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span className="text-xs font-semibold tracking-tight">{blueprint.title}</span>
        <span className="text-[11px] font-mono text-sky-300 pl-2 border-l border-slate-600">
          {blueprint.equation}
        </span>
      </div>

      {/* Top-Right Action Controls (Matches Screenshot BACK button vibe) */}
      <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setDesignError(null);
            setDesignerOpen(true);
          }}
          className="h-9 px-3.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>New Topic</span>
        </button>

        <button
          type="button"
          onClick={() => setGuideOpen((o) => !o)}
          className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer ${
            guideOpen ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-[#1e293b]/90 hover:bg-[#0f172a] text-white'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">AI Guide</span>
        </button>

        <button
          type="button"
          onClick={handleResetBench}
          className="h-9 px-3 rounded-lg bg-[#1e293b]/90 hover:bg-[#0f172a] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
          title="Reset workbench"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        {/* Google Account Sign-In / Profile Menu */}
        <div className="relative">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="h-9 px-2.5 rounded-lg bg-[#1e293b]/90 hover:bg-[#0f172a] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-md transition-colors cursor-pointer"
                title={user.email || 'Account'}
              >
                {user.photoURL ? (
                  <img src={user.photoURL} alt="" className="w-5 h-5 rounded-full object-cover" />
                ) : (
                  <UserIcon className="w-3.5 h-3.5 text-sky-300" />
                )}
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {user.displayName?.split(' ')[0] || 'Account'}
                </span>
              </button>
              {accountMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-56 rounded-xl bg-[#0f172a] border border-slate-700 text-white shadow-2xl p-2 z-40">
                  <div className="px-2.5 py-2 border-b border-slate-700/80 mb-1">
                    <div className="text-xs font-semibold truncate">{user.displayName || 'Scientist'}</div>
                    <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      void signOutUser();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-rose-300 hover:bg-slate-800 cursor-pointer"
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
              className="h-9 px-3 rounded-lg bg-white hover:bg-slate-100 text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5 text-sky-600" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Cloud save confirmation toast */}
      {savingNotice && (
        <div className="pointer-events-none absolute top-16 right-3.5 z-30 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold shadow-lg">
          {savingNotice}
        </div>
      )}

      {/* Live 3D Hover Object Label */}
      {hoveredLabel && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-md bg-[#0f172a]/92 text-sky-200 text-xs font-semibold shadow-lg">
          Click: {hoveredLabel}
        </div>
      )}

      {/* Bottom-Left LabPad Tablet HUD (Styled directly after reference screenshot — solid crisp slate, no backdrop-blur!) */}
      <div className="absolute bottom-3 left-3 z-20 w-[332px] max-w-[calc(100vw-24px)] rounded-xl bg-[#334155]/95 p-2 shadow-2xl border-2 border-[#64748b]">
        <div className="rounded-lg overflow-hidden bg-[#1e3a5f]">
          {/* Blue Status Header Bar */}
          <div className="bg-[#0284c7] px-3 py-1.5 flex items-center justify-between text-[11px] font-bold tracking-wider text-white">
            <span>DAY 1 &nbsp; 08:00 AM</span>
            <span>PROGRESS: {progressPct}%</span>
          </div>

          {/* Progress Fill Strip */}
          <div className="h-1 bg-[#0c4a6e] w-full">
            <div
              className="h-full bg-[#38bdf8] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Tablet Inner Tabs */}
          <div className="flex border-b border-sky-300/20 bg-[#0c4a6e]/60 text-[11px] font-semibold">
            {(
              [
                { id: 'mission', label: 'Mission' },
                { id: 'steps', label: `Steps (${liveState.completedSteps.length}/${blueprint.steps.length})` },
                { id: 'quiz', label: 'Quiz' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTabletTab(tab.id)}
                className={`flex-1 py-1.5 text-center transition-colors cursor-pointer ${
                  tabletTab === tab.id
                    ? 'bg-[#38bdf8]/25 text-white border-b-2 border-[#38bdf8]'
                    : 'text-sky-200/80 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tablet Body */}
          <div className="p-3 text-white min-h-[112px] max-h-[185px] overflow-y-auto">
            {tabletTab === 'mission' && (
              <div className="space-y-2">
                {allDone ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-emerald-300 font-semibold text-xs">
                      <Trophy className="w-4 h-4" />
                      Lab Complete! +60 XP Awarded
                    </div>
                    <p className="text-xs text-sky-100 leading-snug">
                      Awesome work! Test your brain with the pop-quiz or hit <strong>New Topic</strong> to conjure another custom 3D lab!
                    </p>
                    <button
                      type="button"
                      onClick={() => setTabletTab('quiz')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Take Pop-Quiz <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                        Step {liveState.currentStepIdx + 1}: {activeStep?.title}
                      </div>
                      {speech.supported && activeStep && (
                        <button
                          type="button"
                          onClick={() =>
                            speech.toggle(
                              `Step ${liveState.currentStepIdx + 1}: ${activeStep.title}. ${activeStep.instruction}. Tip: ${activeStep.aiTip}`,
                              `lab-step-${liveState.currentStepIdx}`
                            )
                          }
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer shrink-0 ${
                            speech.speakingId === `lab-step-${liveState.currentStepIdx}`
                              ? 'bg-amber-500 text-white'
                              : 'bg-sky-500/25 hover:bg-sky-500/40 text-sky-200'
                          }`}
                          aria-label={speech.speakingId === `lab-step-${liveState.currentStepIdx}` ? 'Stop reading step' : 'Read step aloud'}
                        >
                          {speech.speakingId === `lab-step-${liveState.currentStepIdx}` ? (
                            <Square className="w-2.5 h-2.5 fill-current" />
                          ) : (
                            <Volume2 className="w-3 h-3" />
                          )}
                          <span>{speech.speakingId === `lab-step-${liveState.currentStepIdx}` ? 'Stop' : 'Listen'}</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[13px] font-medium leading-snug text-white">
                      {activeStep?.instruction}
                    </p>
                    <p className="text-[11px] text-sky-200 leading-snug pt-1 border-t border-sky-300/15">
                      Tip: {activeStep?.aiTip}
                    </p>
                  </>
                )}
              </div>
            )}

            {tabletTab === 'steps' && (
              <div className="space-y-1.5">
                {blueprint.steps.map((step, i) => {
                  const done = liveState.completedSteps.includes(i);
                  const current = i === liveState.currentStepIdx && !allDone;
                  return (
                    <div
                      key={step.title + i}
                      className={`flex items-start gap-2 text-xs p-1.5 rounded ${
                        current ? 'bg-[#38bdf8]/20 text-white' : done ? 'text-emerald-200/90' : 'text-sky-200/75'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                          done ? 'text-emerald-400' : current ? 'text-sky-300' : 'text-slate-500'
                        }`}
                      />
                      <span>
                        <strong>{step.title}:</strong> {step.instruction}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {tabletTab === 'quiz' && (
              <div className="space-y-2 text-xs">
                <p className="font-semibold text-white leading-snug">{blueprint.quiz.question}</p>
                <div className="space-y-1">
                  {blueprint.quiz.options.map((opt, i) => {
                    const selected = quizChoice === i;
                    const isCorrect = i === blueprint.quiz.correctIndex;
                    let cls = 'bg-[#0f2944] text-sky-100 hover:bg-[#163a5f]';
                    if (quizSubmitted) {
                      if (isCorrect) cls = 'bg-emerald-600/80 text-white';
                      else if (selected) cls = 'bg-rose-600/80 text-white';
                    } else if (selected) {
                      cls = 'bg-[#0284c7] text-white';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => setQuizChoice(i)}
                        className={`w-full text-left px-2.5 py-1.5 rounded transition-colors cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {!quizSubmitted ? (
                  <button
                    type="button"
                    disabled={quizChoice === null}
                    onClick={handleQuizSubmit}
                    className="w-full py-1.5 rounded bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-white font-semibold cursor-pointer"
                  >
                    Check Answer (+50 XP)
                  </button>
                ) : (
                  <p className="text-[11px] text-emerald-200 leading-snug pt-1">
                    {blueprint.quiz.explanation}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Mini Footer showing XP */}
          <div className="px-3 py-1 bg-[#0f2944] flex items-center justify-between text-[10px] font-mono text-sky-300">
            <span>{blueprint.source === 'ai' ? 'CUSTOM AI LAB' : 'PRESET BENCH'}</span>
            <span>{totalXp} XP</span>
          </div>
        </div>
      </div>

      {/* Right-Side Fun AI Companion Drawer (Solid dark slate, doesn't block center workbench) */}
      {guideOpen && (
        <aside className="absolute bottom-3 right-3 z-20 w-[300px] max-w-[calc(100vw-24px)] max-h-[62vh] flex flex-col rounded-xl bg-[#0f172a]/94 border border-slate-700 text-white shadow-2xl overflow-hidden">
          <div className="px-3 py-2 bg-[#1e293b] flex items-center justify-between border-b border-slate-700">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <div>
                <div className="text-xs font-bold leading-none">LabBuddy AI</div>
                <div className="text-[10px] text-sky-300 leading-tight">Your wacky lab partner</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close AI Guide"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-2.5 rounded-lg leading-relaxed ${
                  m.role === 'ai'
                    ? 'bg-[#1e293b] text-slate-100 mr-3'
                    : 'bg-[#0284c7] text-white ml-6'
                }`}
              >
                <div>{m.text}</div>
                {m.role === 'ai' && speech.supported && (
                  <div className="mt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => speech.toggle(m.text, `chat-${m.id}`)}
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer ${
                        speech.speakingId === `chat-${m.id}` ? 'text-amber-400' : 'text-sky-300 hover:text-white'
                      }`}
                      aria-label={speech.speakingId === `chat-${m.id}` ? 'Stop reading message' : 'Read message aloud'}
                    >
                      {speech.speakingId === `chat-${m.id}` ? (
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
                  </div>
                )}
              </div>
            ))}
            {chatBusy && (
              <div className="p-2 rounded-lg bg-[#1e293b] text-sky-300 inline-flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Thinking up a fun explanation...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleChatSubmit} className="p-2 bg-[#1e293b] border-t border-slate-700 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask Gemini ANY question in the world..."
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md bg-[#0f172a] border border-slate-600 text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={chatBusy || !chatInput.trim()}
                className="p-1.5 rounded-md bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-40 text-white cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            {chatInput.trim().length > 2 && (
              <button
                type="button"
                disabled={designBusy}
                onClick={() => void buildLabForTopic(chatInput)}
                className="w-full py-1 rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-[11px] font-semibold text-white inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                {designBusy ? 'Building 3D lab...' : `Build 3D Lab for "${chatInput.trim().slice(0, 22)}"`}
              </button>
            )}
          </form>
        </aside>
      )}

      {/* AI Custom Lab Designer Modal */}
      {designerOpen && (
        <div className="fixed inset-0 z-40 bg-[#020617]/75 flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#0f172a] border border-slate-700 text-white shadow-2xl">
            <div className="px-5 py-4 bg-[#1e293b] flex items-center justify-between border-b border-slate-700">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-violet-500 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2 className="text-base font-bold leading-tight">Build Your Custom 3D Lab</h2>
                  <p className="text-xs text-slate-300">
                    Type ANY topic in the world — Gemini builds the matching 3D environment!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDesignerOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <form onSubmit={handleDesignSubmit} className="space-y-3">
                <label className="block text-xs font-semibold text-sky-300 uppercase tracking-wider">
                  What do you want to explore today?
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={topicInput}
                    onChange={(e) => setTopicInput(e.target.value)}
                    placeholder="e.g., Black holes, Roman concrete, Why bread rises, CRISPR, Rocket fuel..."
                    className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-[#1e293b] border border-slate-600 text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={designBusy || !topicInput.trim()}
                    className="px-4 py-2.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-50 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    {designBusy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Building...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Build My 3D Lab
                      </>
                    )}
                  </button>
                </div>
                {designError && (
                  <p className="text-xs text-rose-300 bg-rose-950/60 border border-rose-800 rounded-lg px-3 py-2">
                    {designError}
                  </p>
                )}
              </form>

              {user && savedLabs.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">
                    Your Saved AI 3D Labs ({savedLabs.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedLabs.map((lab) => (
                      <div
                        key={lab.id}
                        className="p-3 rounded-xl border bg-[#1e293b] border-slate-700 hover:border-emerald-400/60 transition-colors flex flex-col justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => loadBlueprint(lab)}
                          className="text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="text-xs font-bold text-white truncate">{lab.title}</span>
                            <span className="text-[10px] font-mono uppercase text-emerald-300 shrink-0">
                              {lab.domain}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                            {lab.subtitle}
                          </p>
                        </button>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => void handleDeleteSavedLab(lab.id)}
                            className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-rose-400 cursor-pointer"
                            title="Delete saved lab"
                          >
                            <Trash2 className="w-3 h-3" />
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Or Jump Into a Ready-Made 3D Bench
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PRESET_LABS.map((preset) => {
                    const active = preset.id === blueprint.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => loadBlueprint(preset)}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0284c7]/20 border-[#38bdf8] text-white'
                            : 'bg-[#1e293b] border-slate-700 hover:border-sky-500/60 text-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="text-xs font-bold">{preset.title}</span>
                          <span className="text-[10px] font-mono uppercase text-sky-300">
                            {preset.domain}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                          {preset.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Google Sign-In / Sign-Up Gate Modal (Only opened on demand) */}
      {authModalOpen && !user && (
        <AuthGateModal
          onContinueGuest={() => {
            setAuthModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
