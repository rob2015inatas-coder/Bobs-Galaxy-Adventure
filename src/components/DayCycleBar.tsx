import React from 'react';
import { Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { computeDayCycleHudMeta, TimePhase } from '../game/timeOfDay';

interface DayCycleBarProps {
  timeNorm: number;
  timePhase: TimePhase;
  clockText: string;
}

const PHASE_ACCENT: Record<
  TimePhase,
  {
    orbBg: string;
    orbBorder: string;
    orbShadow: string;
    text: string;
  }
> = {
  Dawn: {
    orbBg: '#fbbf24',
    orbBorder: '#fde68a',
    orbShadow: '0 0 10px rgba(251, 191, 36, 0.85)',
    text: 'text-amber-300',
  },
  Day: {
    orbBg: '#38bdf8',
    orbBorder: '#fef08a',
    orbShadow: '0 0 10px rgba(56, 189, 248, 0.85)',
    text: 'text-sky-300',
  },
  Sunset: {
    orbBg: '#fb7185',
    orbBorder: '#fed7aa',
    orbShadow: '0 0 10px rgba(251, 113, 133, 0.85)',
    text: 'text-orange-300',
  },
  Night: {
    orbBg: '#818cf8',
    orbBorder: '#e0e7ff',
    orbShadow: '0 0 10px rgba(129, 140, 248, 0.8)',
    text: 'text-indigo-300',
  },
};

export const DayCycleBar: React.FC<DayCycleBarProps> = ({
  timeNorm,
  timePhase,
  clockText,
}) => {
  const meta = computeDayCycleHudMeta(timeNorm);
  const accent = PHASE_ACCENT[timePhase];
  const clampedPct = Math.max(2, Math.min(98, meta.cyclePct));

  return (
    <div
      data-testid="day-cycle-bar"
      className="mt-2 pt-2 border-t border-white/10"
    >
      {/* Horizon sky gradient bar with sunrise/noon/sunset phase zones & sliding celestial marker */}
      <div
        role="progressbar"
        aria-label="Time of Day Cycle"
        aria-valuenow={Math.round(meta.cyclePct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${timePhase} ${clockText}`}
        className="relative h-3 rounded-full overflow-visible border border-white/15"
        style={{
          background:
            'linear-gradient(90deg, #0b1228 0%, #162044 18%, #f59e0b 25%, #fbbf24 33%, #0ea5e9 44%, #38bdf8 50%, #0ea5e9 58%, #f97316 70%, #f43f5e 76%, #312e81 84%, #0b1228 100%)',
        }}
      >
        {/* Sunrise (25%), Noon (50%), and Sunset (75%) landmark ticks */}
        <span
          aria-hidden="true"
          className="absolute top-0 bottom-0 left-[25%] w-px bg-amber-200/55"
        />
        <span
          aria-hidden="true"
          className="absolute top-0 bottom-0 left-[50%] w-px bg-white/55"
        />
        <span
          aria-hidden="true"
          className="absolute top-0 bottom-0 left-[75%] w-px bg-rose-200/55"
        />

        {/* Sliding Sun / Moon orb aligned with current planetary time */}
        <div
          data-testid="day-cycle-marker"
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center border transition-all duration-150"
          style={{
            left: `${clampedPct}%`,
            backgroundColor: accent.orbBg,
            borderColor: accent.orbBorder,
            boxShadow: accent.orbShadow,
          }}
        >
          {timePhase === 'Dawn' ? (
            <Sunrise className="w-3 h-3 text-slate-950" strokeWidth={2.4} />
          ) : timePhase === 'Sunset' ? (
            <Sunset className="w-3 h-3 text-slate-950" strokeWidth={2.4} />
          ) : timePhase === 'Night' ? (
            <Moon className="w-3 h-3 text-slate-950" strokeWidth={2.4} />
          ) : (
            <Sun className="w-3 h-3 text-slate-950" strokeWidth={2.4} />
          )}
        </div>
      </div>

      {/* Synchronized phase status & next transition countdown */}
      <div className="flex items-center justify-between gap-2 mt-1.5 text-[10px] font-mono-num">
        <span className={`font-semibold ${accent.text}`}>
          {timePhase.toUpperCase()} · {meta.phaseProgressPct}%
        </span>
        <div className="flex items-center gap-2 text-slate-400">
          <span>Dawn 06:00</span>
          <span aria-hidden="true">·</span>
          <span>Dusk 18:00</span>
        </div>
        <span data-testid="day-cycle-next" className="text-slate-300">
          {meta.nextTransitionLabel} {meta.secondsToNextPhase}s
        </span>
      </div>
    </div>
  );
};
