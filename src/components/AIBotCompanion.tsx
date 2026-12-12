import React, { useEffect, useState } from 'react';
import { Bot, Sparkles, X } from 'lucide-react';
import { HudTelemetry } from '../engine/GalaxyEngine';

interface AIBotCompanionProps {
  telemetry: HudTelemetry;
}

const TIPS = [
  "Captain! Use W/Up Arrow to fly up, S/Down to dive, A/Left & D/Right to turn, and B to Boost!",
  "On foot, swing your Pickaxe with [Q] (or Click) to mine crystal deposits and hunt alien fauna for Food Rations!",
  "Feed passive animals ×3 with [T] to permanently tame one as your Companion! Its Name & HP appear in your bottom-left HUD.",
  "Open Craft & Build [G] to craft 32 items & gear upgrades (including Ship Fuel from 5 Ferrite!) or build 49 outpost structures!",
  "Press [K] anytime to ask your tamed companion to Sit/Stay or Follow, and press [E] near a Habitation Pod to step inside!",
  "Watch your Oxygen meter when swimming in deep planetary oceans — craft an Abyssal Rebreather [G] or press [E] to board ship!",
  "Watch out for cliffs, trees, asteroids, and monoliths — real crashes damage your Hull and Engines! Press [R] to repair anytime.",
  "During Acid Rain on foot, board your Ship [E], enter a Hab Pod [E], or build a Protection Dome [G] to stay safe!",
  "Follow the glowing teal squares on your Radar to discover Alien Cities bustling with habitation pods and alien citizens!",
];

export const AIBotCompanion: React.FC<AIBotCompanionProps> = ({ telemetry }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [assistantMessage, setAssistantMessage] = useState<string>(
    "B.O.B. online! W/↑ Up, S/↓ Down, A/D Turn, B Boost, E Exit/Board/Pod, K Sit Pet, R Repair.",
  );
  const [isAlert, setIsAlert] = useState(false);

  // Update contextual message silently; dialog only opens when clicked by the user
  useEffect(() => {
    if (telemetry.isCriticalDescent) {
      setAssistantMessage(
        "CRITICAL HULL (<20%): Ship losing altitude! Press [R] for Field Repair before hitting terrain!",
      );
      setIsAlert(true);
    } else if (telemetry.isLanded && telemetry.jetpackStatus === 'overheated') {
      setAssistantMessage(
        `JETPACK OVERHEATED: 20s recharge (${telemetry.jetpackCooldownSec}s left). Watch out for fall damage!`,
      );
      setIsAlert(true);
    } else if (telemetry.isDrowning) {
      setAssistantMessage(
        "DROWNING ALERT: Oxygen depleted underwater! Swim to shore or press [E] to board ship immediately!",
      );
      setIsAlert(true);
    } else if (telemetry.shipFuel <= 2) {
      setAssistantMessage(
        `FUEL LOW (${telemetry.shipFuel}/${telemetry.maxShipFuel} L): Craft Ship Fuel in [G] (5 Ferrite) or click Refuel on the HUD!`,
      );
      setIsAlert(true);
    } else if (telemetry.weather === 'acid_rain' && !telemetry.acidRainProtected && !telemetry.inSpace) {
      setAssistantMessage(
        "ACID RAIN HAZARD: Corrosive rain damages your suit on foot! Board your Ship [E], enter a Hab Pod [E], or build a Protection Dome [G]!",
      );
      setIsAlert(true);
    } else if (telemetry.playerHpPct <= 35) {
      setAssistantMessage(
        `SUIT HEALTH LOW (${telemetry.playerHpPct}%): Press [H] to eat Food Rations or hunt fauna for supplies!`,
      );
      setIsAlert(true);
    } else if (telemetry.hungerPct <= 25) {
      setAssistantMessage(
        `HUNGER LOW (${telemetry.hungerPct}%): Press [H] to eat Food Rations before starvation drains your health!`,
      );
      setIsAlert(true);
    } else if (telemetry.engineStatus === 'critical' || telemetry.engineStatus === 'damaged') {
      setAssistantMessage(
        `ENGINE WARNING (${telemetry.enginePct}%): Thrust degraded! Press [R] for Field Repairs or hover near a Solar Array.`,
      );
      setIsAlert(true);
    } else if (telemetry.hullPct <= 35) {
      setAssistantMessage("WARNING: Hull integrity critical! Evade hazards, press [R] to repair, or land near a Solar Array!");
      setIsAlert(true);
    } else if (telemetry.weather === 'dust_storm') {
      setAssistantMessage(`Weather advisory: ${telemetry.weatherLabel} active. Scan range +65%.`);
      setIsAlert(false);
    } else {
      setIsAlert(false);
    }
  }, [
    telemetry.isCriticalDescent,
    telemetry.isLanded,
    telemetry.jetpackStatus,
    telemetry.jetpackCooldownSec,
    telemetry.isDrowning,
    telemetry.shipFuel,
    telemetry.maxShipFuel,
    telemetry.acidRainProtected,
    telemetry.inSpace,
    telemetry.playerHpPct,
    telemetry.hungerPct,
    telemetry.hullPct,
    telemetry.engineStatus,
    telemetry.enginePct,
    telemetry.weather,
    telemetry.weatherLabel,
  ]);

  const nextTip = () => {
    const next = (currentTipIndex + 1) % TIPS.length;
    setCurrentTipIndex(next);
    setAssistantMessage(TIPS[next]);
    setIsAlert(false);
  };

  return (
    <div className="fixed bottom-[416px] left-4 md:left-6 z-20 pointer-events-auto flex items-end gap-3 max-w-sm">
      {/* Companion Bot Floating Avatar Button */}
      <button
        type="button"
        data-testid="bob-ai-toggle"
        aria-expanded={isOpen}
        aria-label="B.O.B. AI Companion & Flight Assistant"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`relative w-11 h-11 rounded-xl border flex items-center justify-center transition-colors shadow-xl cursor-pointer ${
          isAlert
            ? 'bg-rose-950/95 border-rose-500 text-rose-300'
            : 'bg-slate-900/95 border-cyan-400/45 text-cyan-300 hover:bg-slate-800'
        }`}
        title="B.O.B. AI Companion & Flight Assistant"
      >
        <Bot className="w-5 h-5" />
        <span
          className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-slate-950 ${
            isAlert ? 'bg-rose-400' : 'bg-cyan-400'
          }`}
        />
      </button>

      {/* Expanded Dialog / Assistant Speech Bubble */}
      {isOpen && (
        <div
          data-testid="bob-ai-dialog"
          className="p-3.5 rounded-xl border border-cyan-500/35 shadow-2xl text-xs text-slate-100 flex flex-col gap-2 relative"
          style={{ backgroundColor: 'rgba(8, 14, 28, 0.94)', minWidth: '260px' }}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-cyan-300 tracking-wide font-display">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>B.O.B. AI COMPANION</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={nextTip}
                className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/35 transition-colors cursor-pointer font-medium"
              >
                Next Tip
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                aria-label="Close assistant"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <p className="text-slate-200 leading-relaxed font-sans">{assistantMessage}</p>

          <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400 border-t border-white/10 font-mono-num">
            <span>{telemetry.timePhase} ({telemetry.clockText}) · {telemetry.weatherLabel}</span>
            <span className="text-emerald-300">AI Assist Online</span>
          </div>
        </div>
      )}
    </div>
  );
};
