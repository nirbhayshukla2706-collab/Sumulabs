import { useEffect, useRef, useState } from 'react';
import { Atom, RotateCcw, Send, AlertCircle, Volume2, Square } from 'lucide-react';
import { LabBuddyContext, UserMode } from '../types';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';

interface LabBuddyViewProps {
  mode: UserMode;
  initialContext: LabBuddyContext | null;
  onClearContext: () => void;
}

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

const LEVELS = ['Middle School', 'High School', 'University', 'Teacher Demo'];
const MODES = [
  { id: 'explain', label: 'Explain Concept' },
  { id: 'experiment', label: 'Step-by-Step Lab' },
  { id: 'quiz', label: 'Practice Quiz' },
  { id: 'teacher', label: 'Classroom Demo' },
];

const SUGGESTED_PROMPTS = [
  'Why does the pendulum swing?',
  "Explain Newton's laws.",
  'How does photosynthesis work?',
  'Why does the Moon change its appearance?',
  'Compare series and parallel circuits simply.',
  'How do exothermic and endothermic reactions differ?',
];

export function LabBuddyView({ mode, initialContext, onClearContext }: LabBuddyViewProps) {
  const [level, setLevel] = useState(mode === 'teacher' ? 'Teacher Demo' : 'High School');
  const [assistantMode, setAssistantMode] = useState(mode === 'teacher' ? 'teacher' : 'explain');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        'Welcome to LabBuddy. Ask me about any scientific concept, experiment outcome, balanced equation, or classroom demonstration strategy across Physics, Chemistry, Biology, Astronomy, and Mathematics.',
    },
  ]);

  const endRef = useRef<HTMLDivElement | null>(null);
  const sentInitialRef = useRef(false);
  const speech = useSpeechSynthesis();

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const priorHistory = messages.filter((m) => !m.isError).slice(-8);
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/labbuddy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory.map(({ role, content }) => ({ role, content })),
          level,
          mode: assistantMode,
          context: initialContext
            ? {
                experimentName: initialContext.experimentName,
                lab: initialContext.lab,
                parameters: initialContext.parameters,
              }
            : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            isError: true,
            content:
              data.message ||
              'LabBuddy could not reach the Gemini service right now. You can continue using all SimuLab simulations offline.',
          },
        ]);
      } else {
        setMessages((prev) => {
          const nextIdx = prev.length;
          if (speech.autoRead && speech.supported && data.reply) {
            speech.speak(data.reply, `msg-${nextIdx}`);
          }
          return [...prev, { role: 'assistant', content: data.reply }];
        });
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          isError: true,
          content:
            'Network connection interrupted while reaching LabBuddy. All interactive laboratory simulations continue working locally.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Auto-send prompt if launched from inside an experiment
  useEffect(() => {
    if (initialContext?.initialPrompt && !sentInitialRef.current) {
      sentInitialRef.current = true;
      void sendMessage(initialContext.initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialContext]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  return (
    <div className="space-y-4 animate-lab-enter max-w-5xl mx-auto">
      {/* Header & Controls */}
      <div className="glass-panel-solid rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="relative w-11 h-11 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center shrink-0">
            <Atom className={`w-6 h-6 text-cyan-500 ${loading ? 'animate-orbit-slow' : ''}`} />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">LabBuddy</h1>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              AI Science Assistant · Powered by Gemini for step-by-step explanations & classroom prep
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Learning level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>

          <select
            aria-label="Response mode"
            value={assistantMode}
            onChange={(e) => setAssistantMode(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>

          {speech.supported && (
            <>
              <button
                type="button"
                onClick={() => speech.setAutoRead(!speech.autoRead)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                  speech.autoRead
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-700 dark:text-cyan-300 font-medium'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40'
                }`}
                title="Automatically read new LabBuddy replies aloud"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Auto-read {speech.autoRead ? 'On' : 'Off'}
              </button>

              <select
                aria-label="Speech speed"
                value={speech.rate}
                onChange={(e) => speech.setRate(Number(e.target.value))}
                className="px-2 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value={0.85}>0.85×</option>
                <option value={1}>1×</option>
                <option value={1.25}>1.25×</option>
              </select>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              speech.stop();
              setMessages([
                {
                  role: 'assistant',
                  content: 'Conversation cleared. What science topic or simulation would you like to explore next?',
                },
              ]);
              onClearContext();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Chat
          </button>
        </div>
      </div>

      {initialContext?.experimentName && (
        <div className="flex items-center justify-between px-4 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-xs text-cyan-800 dark:text-cyan-200">
          <span>
            Active context: <strong>{initialContext.experimentName}</strong>
            {initialContext.parameters &&
              ` (${Object.entries(initialContext.parameters)
                .map(([k, v]) => `${k}: ${v}`)
                .join(' · ')})`}
          </span>
          <button type="button" onClick={onClearContext} className="underline ml-3 cursor-pointer">
            Clear
          </button>
        </div>
      )}

      {/* Conversation Container */}
      <div className="glass-panel-solid rounded-xl flex flex-col h-[520px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-cyan-600 text-white'
                    : msg.isError
                    ? 'bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200'
                    : 'bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                }`}
              >
                {msg.isError && (
                  <div className="flex items-center gap-1.5 font-medium text-xs mb-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Service Unavailable
                  </div>
                )}
                {msg.content}
                {msg.role === 'assistant' && !msg.isError && speech.supported && (
                  <div className="mt-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => speech.toggle(msg.content, `msg-${idx}`)}
                      className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                        speech.speakingId === `msg-${idx}`
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400'
                      }`}
                      aria-label={speech.speakingId === `msg-${idx}` ? 'Stop reading message' : 'Read message aloud'}
                    >
                      {speech.speakingId === `msg-${idx}` ? (
                        <>
                          <Square className="w-2.5 h-2.5 fill-current" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3" />
                          Read Aloud
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl px-4 py-3 text-xs bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                LabBuddy is thinking…
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Suggested Prompt Chips */}
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800/80 flex items-center gap-2 overflow-x-auto">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void sendMessage(p)}
              disabled={loading}
              className="px-3 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-cyan-500/15 hover:text-cyan-700 dark:hover:text-cyan-300 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Input Row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a science question, request a quiz, or explain a simulation..."
            className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-45 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
