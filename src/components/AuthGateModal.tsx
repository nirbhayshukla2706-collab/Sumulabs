import { FlaskConical, Loader2, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface AuthGateModalProps {
  onContinueGuest: () => void;
  dismissible?: boolean;
}

export function AuthGateModal({ onContinueGuest, dismissible = true }: AuthGateModalProps) {
  const { signInWithGoogle, authBusy, authError } = useAuth();

  const handleGoogleClick = async () => {
    const ok = await signInWithGoogle();
    if (ok) onContinueGuest();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#020617]/78 flex items-center justify-center p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-[#0f172a] border border-slate-700 text-white shadow-2xl overflow-hidden">
        {dismissible && (
          <button
            type="button"
            onClick={onContinueGuest}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close sign-in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center shadow-lg">
              <FlaskConical className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-tight">Welcome to SimuLab 3D</h2>
              <p className="text-xs text-sky-300">Powered by Gemini AI & Interactive 3D Labs</p>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            Sign in or register with your Google account to save every custom 3D lab Gemini creates for you, sync your XP & quiz progress across devices, and ask anything in the world.
          </p>

          <div className="space-y-2 text-xs text-slate-300 bg-[#1e293b]/80 rounded-xl p-3.5 border border-slate-700/80">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Gemini answers any question and builds a matching 3D lab</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Private cloud library saved safely under your Google account</span>
            </div>
          </div>

          {authError && (
            <div className="text-xs text-rose-200 bg-rose-950/70 border border-rose-800 rounded-lg px-3 py-2">
              {authError}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleClick}
              className="w-full h-11 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 text-sm font-semibold flex items-center justify-center gap-2.5 shadow-md transition-colors cursor-pointer"
            >
              {authBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                  Connecting to Google...
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  Continue with Google
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onContinueGuest}
              className="w-full py-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              Explore workbench first as guest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
