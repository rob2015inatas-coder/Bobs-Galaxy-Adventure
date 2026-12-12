import React from 'react';
import { BookOpen } from 'lucide-react';

interface StatusModalProps {
  variant: 'paused' | 'gameover';
  deathTitle?: string;
  deathDescription?: string;
  credits: number;
  scannedCount: number;
  planetsVisited: number;
  codexSummary?: string;
  onOpenCodex?: () => void;
  onResume?: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  variant,
  deathTitle,
  deathDescription,
  credits,
  scannedCount,
  planetsVisited,
  codexSummary,
  onOpenCodex,
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  const isGameOver = variant === 'gameover';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 8, 16, 0.82)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isGameOver ? (deathTitle ?? 'Expedition Lost') : 'Expedition Paused'}
        className="w-full max-w-md rounded-2xl border border-white/15 p-6 text-slate-100 shadow-2xl"
        style={{ backgroundColor: 'rgba(10, 16, 30, 0.96)' }}
      >
        <div className={`text-xs font-mono-num tracking-wider mb-1 ${isGameOver ? 'text-rose-400' : 'text-amber-400'}`}>
          {isGameOver ? 'FATAL SIGNAL · STATS & CARGO RESET' : 'FLIGHT SYSTEMS STANDBY'}
        </div>
        <h2 className="font-display font-bold text-2xl text-white mb-2">
          {isGameOver ? (deathTitle ?? 'Expedition Lost') : 'Expedition Paused'}
        </h2>
        <p className="text-sm text-slate-300 mb-4">
          {isGameOver
            ? (deathDescription ??
              'You perished on the frontier. All cargo, credits, upgrades, and companions were lost and your stats reset.')
            : 'Take a breather, check your Discovery Codex, or reconfigure your expedition.'}
        </p>

        {isGameOver && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 font-medium">
            Cargo, Units, Rations, Upgrades, Buildings &amp; Companion lost — fresh expedition stats ready on respawn.
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="p-3 rounded-lg bg-slate-900/90 border border-white/10">
            <div className="text-[11px] text-slate-400">{isGameOver ? 'LOST UNITS' : 'UNITS'}</div>
            <div className="font-mono-num font-bold text-lg text-amber-300">
              {credits.toLocaleString()}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-900/90 border border-white/10">
            <div className="text-[11px] text-slate-400">SCANNED</div>
            <div className="font-mono-num font-bold text-lg text-cyan-300">
              {scannedCount}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-900/90 border border-white/10">
            <div className="text-[11px] text-slate-400">PLANETS</div>
            <div className="font-mono-num font-bold text-lg text-white">
              {planetsVisited}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {!isGameOver && onResume && (
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Resume Flight
            </button>
          )}

          {!isGameOver && onOpenCodex && (
            <button
              type="button"
              onClick={onOpenCodex}
              className="w-full py-3 px-4 rounded-lg bg-cyan-950/90 hover:bg-cyan-900 text-cyan-200 border border-cyan-400/35 font-display font-bold text-sm flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-cyan-300" />
                <span>Discovery Codex</span>
              </span>
              {codexSummary && (
                <span className="text-[11px] font-mono-num text-cyan-300/90">{codexSummary}</span>
              )}
            </button>
          )}

          <button
            type="button"
            data-start={isGameOver ? 'true' : undefined}
            onClick={onRestart}
            className={`w-full py-3 rounded-lg font-display font-bold text-sm cursor-pointer ${
              isGameOver
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-white border border-white/15'
            }`}
          >
            {isGameOver ? 'Respawn (Reset Stats)' : 'Restart Position'}
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 rounded-lg bg-transparent hover:bg-slate-800/70 text-slate-300 text-xs font-medium cursor-pointer"
          >
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
