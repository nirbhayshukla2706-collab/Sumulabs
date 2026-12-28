import { useEffect, useState } from 'react';
import { Atom } from 'lucide-react';

interface LoadingSplashProps {
  onDone: () => void;
}

export function LoadingSplash({ onDone }: LoadingSplashProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t1 = window.setTimeout(() => setFading(true), prefersReduced ? 120 : 650);
    const t2 = window.setTimeout(() => onDone(), prefersReduced ? 220 : 950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070B14] transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Loading SimuLab"
    >
      <div className="relative flex items-center justify-center w-20 h-20 mb-5">
        <div className="absolute inset-0 rounded-full border border-cyan-500/30 animate-orbit-slow" />
        <div
          className="absolute inset-2 rounded-full border border-violet-500/35 animate-orbit-slow"
          style={{ animationDirection: 'reverse', animationDuration: '9s' }}
        />
        <Atom className="w-9 h-9 text-cyan-400" strokeWidth={1.75} />
      </div>
      <div className="font-display text-2xl font-semibold tracking-tight text-white">SimuLab</div>
      <div className="mt-1.5 text-xs text-slate-400 tracking-wide">Interactive Virtual Science Laboratory</div>
    </div>
  );
}
