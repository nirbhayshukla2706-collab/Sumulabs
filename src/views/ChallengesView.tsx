import { useState } from 'react';
import { Award, CheckCircle2, Plus, Sparkles, Trash2, XCircle } from 'lucide-react';
import { ChallengeRecord, CustomChallenge, LabId, UserMode } from '../types';
import { ELEMENTS } from '../data/elements';

interface ChallengesViewProps {
  mode: UserMode;
  dailyCompleted: boolean;
  customChallenges: CustomChallenge[];
  onRecordChallenge: (record: Omit<ChallengeRecord, 'id' | 'date'>, isDaily?: boolean) => void;
  onAddCustom: (c: Omit<CustomChallenge, 'id' | 'createdAt'>) => void;
  onRemoveCustom: (id: string) => void;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

type CategoryId = 'daily' | 'elements' | 'physics' | 'space' | 'identify' | 'outcome';

const QUESTION_BANK: Record<Exclude<CategoryId, 'elements'>, QuizQuestion[]> = {
  daily: [
    { question: 'If you quadruple the length of a simple pendulum, what happens to its small-angle period?', options: ['It halves', 'It stays the same', 'It doubles', 'It quadruples'], correctIndex: 2, explanation: 'Because T = 2π√(L/g), multiplying L by 4 multiplies √L by 2.' },
    { question: 'Which gas is released during photosynthesis by green plants?', options: ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Methane'], correctIndex: 1, explanation: 'Light-driven splitting of water releases O₂ gas.' },
    { question: 'On a level surface with no air drag, which launch angle maximizes projectile range?', options: ['30°', '45°', '60°', '75°'], correctIndex: 1, explanation: 'sin(2θ) reaches its maximum value of 1 when θ = 45°.' },
    { question: 'Which organelle converts glucose into usable ATP energy?', options: ['Golgi apparatus', 'Lysosome', 'Mitochondria', 'Nucleolus'], correctIndex: 2, explanation: 'Mitochondria perform aerobic cellular respiration to generate ATP.' },
  ],
  physics: [
    { question: 'A 9 V battery drives a 180 Ω resistor. What current flows according to Ohm’s law?', options: ['0.02 A (20 mA)', '0.05 A (50 mA)', '0.50 A (500 mA)', '2.0 A'], correctIndex: 1, explanation: 'I = V / R = 9 / 180 = 0.05 A = 50 mA.' },
    { question: 'At the peak of a projectile trajectory, which quantity equals zero?', options: ['Horizontal velocity', 'Vertical acceleration', 'Vertical velocity', 'Total speed'], correctIndex: 2, explanation: 'Vertical velocity momentarily pauses at the apex while gravity and vₓ continue.' },
    { question: 'Adding a second resistor in parallel causes the equivalent resistance to:', options: ['Increase', 'Decrease', 'Stay identical', 'Become infinite'], correctIndex: 1, explanation: 'Parallel branches open additional conductive pathways, lowering total resistance.' },
    { question: 'When light enters crown glass (n=1.52) from air (n=1.00), it bends:', options: ['Away from the normal', 'Toward the normal', 'Straight without bending', 'Back into air completely'], correctIndex: 1, explanation: 'Entering a higher refractive index slows light and bends it toward the normal.' },
  ],
  space: [
    { question: 'What causes the monthly phases of the Moon?', options: ['Earth’s shadow on the Moon', 'Changing sunlit viewing geometry', 'Cloud cover on the Moon', 'Solar flares'], correctIndex: 1, explanation: 'Sunlight always lights half the Moon; we see varying fractions as it orbits Earth.' },
    { question: 'Approximately how long is one full lunar synodic cycle (New Moon to New Moon)?', options: ['14.0 days', '24.0 days', '29.5 days', '36.2 days'], correctIndex: 2, explanation: 'The synodic month averages 29.53 days.' },
    { question: 'Which planet has the highest surface gravity among the eight planets?', options: ['Earth', 'Saturn', 'Jupiter', 'Neptune'], correctIndex: 2, explanation: 'Jupiter’s enormous mass produces a cloud-top gravity near 24.79 m/s².' },
    { question: 'If the distance between two masses doubles, gravitational attraction becomes:', options: ['Twice as strong', 'Half as strong', 'One quarter as strong', 'Unchanged'], correctIndex: 2, explanation: 'Newton’s law follows an inverse-square relationship (1/2² = 1/4).' },
  ],
  identify: [
    { question: 'Identify the cell organelle that modifies, sorts, and packages proteins for shipping.', options: ['Golgi apparatus', 'Rough ER', 'Ribosome', 'Plasma membrane'], correctIndex: 0, explanation: 'The Golgi acts as the cell’s sorting and vesicle-packaging hub.' },
    { question: 'Identify the pH range characteristic of an acidic aqueous solution at 25 °C.', options: ['pH > 7', 'pH < 7', 'pH = 7 strictly', 'pH > 12'], correctIndex: 1, explanation: 'Excess H⁺ ions produce pH values below neutral 7.' },
    { question: 'Identify the human body organ where alveoli swap O₂ and CO₂ with blood.', options: ['Liver', 'Lungs', 'Esophagus', 'Spinal cord'], correctIndex: 1, explanation: 'Thin-walled alveolar sacs inside the lungs enable gas diffusion.' },
    { question: 'Identify the conic shape formed by the graph of y = ax² + bx + c (a ≠ 0).', options: ['Hyperbola', 'Circle', 'Parabola', 'Ellipse'], correctIndex: 2, explanation: 'Quadratic polynomials always trace a symmetric parabola.' },
  ],
  outcome: [
    { question: 'What happens when aqueous AgNO₃ is mixed with aqueous NaCl?', options: ['No reaction occurs', 'White AgCl precipitate settles', 'Blue flames erupt', 'Hydrogen gas bubbles rapidly'], correctIndex: 1, explanation: 'Silver chloride is insoluble in water and precipitates out as a white solid.' },
    { question: 'If a green light filter illuminates an aquatic plant during photosynthesis, oxygen output will:', options: ['Triple immediately', 'Stay identical to white light', 'Drop sharply', 'Turn into methane'], correctIndex: 2, explanation: 'Chlorophyll reflects green wavelengths instead of strongly absorbing them.' },
    { question: 'In a vacuum, dropping a 10 kg steel sphere and a 1 kg ball from the same height results in:', options: ['Heavy ball landing first', 'Light ball landing first', 'Both landing simultaneously', 'Neither moving'], correctIndex: 2, explanation: 'Free-fall acceleration g is independent of mass without air drag.' },
    { question: 'Diluting lemon juice (pH 2.2) with large amounts of pure water shifts its pH toward:', options: ['pH 0', 'pH 7', 'pH 10', 'pH 14'], correctIndex: 1, explanation: 'Dilution lowers H⁺ concentration toward neutral pure water (pH 7).' },
  ],
};

function generateElementQuestions(): QuizQuestion[] {
  const pool = ELEMENTS.slice(0, 36);
  const picked = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
  return picked.map((el) => {
    const distractors = pool
      .filter((d) => d.z !== el.z)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const all = [el, ...distractors].sort(() => Math.random() - 0.5);
    return {
      question: `Which chemical symbol corresponds to ${el.name} (atomic number ${el.z})?`,
      options: all.map((o) => o.symbol),
      correctIndex: all.findIndex((o) => o.z === el.z),
      explanation: `${el.name} has atomic number ${el.z} and chemical symbol ${el.symbol}.`,
    };
  });
}

const CATEGORIES: { id: CategoryId; title: string; subtitle: string; xp: number }[] = [
  { id: 'daily', title: 'Daily Science Quiz', subtitle: 'Mixed concepts across all labs', xp: 75 },
  { id: 'elements', title: 'Match Elements & Symbols', subtitle: 'Periodic table speed match', xp: 60 },
  { id: 'physics', title: 'Physics Predictions', subtitle: 'Oscillations, kinematics & Ohm’s law', xp: 65 },
  { id: 'space', title: 'Space Knowledge', subtitle: 'Orbits, lunar phases & gravity', xp: 60 },
  { id: 'identify', title: 'Identify the Object', subtitle: 'Organelles, organs, pH & curves', xp: 55 },
  { id: 'outcome', title: 'Guess the Outcome', subtitle: 'Predict real experiment results', xp: 70 },
];

export function ChallengesView({
  mode,
  dailyCompleted,
  customChallenges,
  onRecordChallenge,
  onAddCustom,
  onRemoveCustom,
}: ChallengesViewProps) {
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [activeTitle, setActiveTitle] = useState<string | null>(null);
  const [activeCategoryId, setActiveCategoryId] = useState<CategoryId>('daily');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  // Teacher AI quiz generator & creator state
  const [aiTopic, setAiTopic] = useState('Pendulum motion and gravity');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newLab, setNewLab] = useState<LabId>('physics');
  const [newQ, setNewQ] = useState('');
  const [newOpts, setNewOpts] = useState(['', '', '', '']);
  const [newCorrect, setNewCorrect] = useState(0);
  const [newExpl, setNewExpl] = useState('');

  const startQuiz = (catId: CategoryId, title: string, customQs?: QuizQuestion[]) => {
    const qs = customQs || (catId === 'elements' ? generateElementQuestions() : QUESTION_BANK[catId]);
    setActiveCategoryId(catId);
    setActiveTitle(title);
    setQuestions(qs);
    setQIdx(0);
    setSelectedOpt(null);
    setScore(0);
    setFinished(false);
  };

  const handleAnswer = (optIdx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    if (optIdx === questions[qIdx].correctIndex) setScore((s) => s + 1);
  };

  const handleNext = () => {
    if (qIdx + 1 >= questions.length) {
      setFinished(true);
      const xpEarned = Math.round((score / Math.max(1, questions.length)) * 75) + 15;
      onRecordChallenge(
        {
          category: activeTitle || activeCategoryId,
          difficulty,
          score,
          total: questions.length,
          xpEarned,
        },
        activeCategoryId === 'daily'
      );
    } else {
      setQIdx((i) => i + 1);
      setSelectedOpt(null);
    }
  };

  const handleGenerateAiQuiz = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiTopic, difficulty, count: 4 }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.questions) || data.questions.length === 0) {
        setAiError(data.message || 'AI quiz generator is currently unavailable. Try the built-in challenge decks!');
      } else {
        startQuiz('daily', `AI Quiz: ${aiTopic}`, data.questions);
      }
    } catch {
      setAiError('Could not connect to AI quiz generator. Built-in challenges work offline.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ.trim() || newOpts.some((o) => !o.trim())) return;
    onAddCustom({
      title: newTitle.trim() || 'Classroom Question',
      lab: newLab,
      question: newQ.trim(),
      options: newOpts.map((o) => o.trim()),
      correctIndex: newCorrect,
      explanation: newExpl.trim() || 'Review the corresponding simulation to verify this outcome.',
    });
    setNewTitle('');
    setNewQ('');
    setNewOpts(['', '', '', '']);
    setNewExpl('');
  };

  if (activeTitle && questions.length > 0) {
    const q = questions[qIdx];
    return (
      <div className="max-w-3xl mx-auto space-y-5 animate-lab-enter">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-cyan-600 dark:text-cyan-400 font-medium">{activeTitle} · {difficulty}</div>
            <div className="font-mono text-xs text-slate-500 mt-0.5">
              Question {Math.min(qIdx + 1, questions.length)} of {questions.length} · Score: {score}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTitle(null)}
            className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            Exit Challenge
          </button>
        </div>

        {finished ? (
          <div className="glass-panel-solid rounded-xl p-8 text-center space-y-4">
            <Award className="w-12 h-12 text-amber-400 mx-auto" />
            <h2 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
              {score} / {questions.length} Correct
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {score / questions.length >= 0.8
                ? 'Outstanding mastery! Your score and XP have been saved.'
                : 'Solid attempt. Revisit the related lab simulation to strengthen your intuition.'}
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTitle(null)}
                className="px-5 py-2.5 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
              >
                Back to Challenges
              </button>
            </div>
          </div>
        ) : (
          <div className="glass-panel-solid rounded-xl p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white leading-snug">
              {q.question}
            </h2>
            <div className="space-y-2.5">
              {q.options.map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const isRight = idx === q.correctIndex;
                let style =
                  'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-cyan-500/45';
                if (selectedOpt !== null) {
                  if (isRight) style = 'bg-emerald-500/15 border-emerald-500/50 text-emerald-800 dark:text-emerald-200';
                  else if (isSelected) style = 'bg-rose-500/15 border-rose-500/50 text-rose-800 dark:text-rose-200';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAnswer(idx)}
                    disabled={selectedOpt !== null}
                    className={`w-full flex items-center justify-between px-4 py-3 text-left text-sm rounded-lg border transition-colors cursor-pointer ${style}`}
                  >
                    <span>{opt}</span>
                    {selectedOpt !== null && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                    {selectedOpt !== null && isSelected && !isRight && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-xs text-slate-700 dark:text-slate-200 space-y-3">
                <p>{q.explanation}</p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
                >
                  {qIdx + 1 >= questions.length ? 'Finish & Save Score' : 'Next Question'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-lab-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
            Science Challenges
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Test your scientific intuition, earn XP, and unlock achievement badges.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 w-fit">
          {(['Beginner', 'Intermediate', 'Advanced'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDifficulty(d)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                difficulty === d
                  ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Built-in Challenges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => startQuiz(c.id, c.title)}
            className="glass-panel-solid rounded-xl p-5 text-left hover:border-cyan-500/50 transition-all cursor-pointer flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
                <span className="font-mono">+{c.xp} XP max</span>
                {c.id === 'daily' && dailyCompleted && (
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Completed today</span>
                )}
              </div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{c.title}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{c.subtitle}</p>
            </div>
            <span className="text-xs font-medium text-cyan-600 dark:text-cyan-400">Start Challenge →</span>
          </button>
        ))}
      </div>

      {/* Custom Classroom Challenges */}
      {customChallenges.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Saved Classroom Challenges
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customChallenges.map((c) => (
              <div key={c.id} className="glass-panel-solid rounded-xl p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-violet-600 dark:text-violet-400 capitalize">{c.lab}</div>
                  <div className="font-medium text-sm text-slate-900 dark:text-white truncate">{c.title}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      startQuiz('daily', c.title, [
                        {
                          question: c.question,
                          options: c.options,
                          correctIndex: c.correctIndex,
                          explanation: c.explanation,
                        },
                      ])
                    }
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-cyan-600 text-white cursor-pointer"
                  >
                    Play
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCustom(c.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                    aria-label="Delete custom challenge"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Teacher Mode Tools: AI Quiz Generator + Custom Creator */}
      {mode === 'teacher' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
          <div className="glass-panel-solid rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400">
              <Sparkles className="w-4 h-4" />
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                AI Classroom Quiz Generator
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Generate fresh multiple-choice questions on any topic using Gemini.
            </p>
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="e.g., Snell's law and total internal reflection"
              className="w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            {aiError && <div className="text-xs text-amber-600 dark:text-amber-400">{aiError}</div>}
            <button
              type="button"
              onClick={() => void handleGenerateAiQuiz()}
              disabled={aiLoading || !aiTopic.trim()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-45 text-white cursor-pointer"
            >
              {aiLoading ? 'Generating Quiz…' : 'Generate 4-Question Quiz'}
            </button>
          </div>

          <form onSubmit={handleCreateCustom} className="glass-panel-solid rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400">
              <Plus className="w-4 h-4" />
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Create Custom Classroom Challenge
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Challenge title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <select
                value={newLab}
                onChange={(e) => setNewLab(e.target.value as LabId)}
                className="px-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="physics">Physics</option>
                <option value="chemistry">Chemistry</option>
                <option value="biology">Biology</option>
                <option value="astronomy">Astronomy</option>
                <option value="mathematics">Mathematics</option>
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Enter question..."
              value={newQ}
              onChange={(e) => setNewQ(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              {newOpts.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={newCorrect === idx}
                    onChange={() => setNewCorrect(idx)}
                    className="accent-cyan-500"
                    title="Mark as correct answer"
                  />
                  <input
                    type="text"
                    required
                    placeholder={`Option ${idx + 1}`}
                    value={opt}
                    onChange={(e) => {
                      const next = [...newOpts];
                      next[idx] = e.target.value;
                      setNewOpts(next);
                    }}
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              ))}
            </div>
            <input
              type="text"
              placeholder="Short explanation shown after answering"
              value={newExpl}
              onChange={(e) => setNewExpl(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <button type="submit" className="px-4 py-2 text-xs font-medium rounded-lg bg-violet-600 hover:bg-violet-500 text-white cursor-pointer">
              Save Challenge
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
