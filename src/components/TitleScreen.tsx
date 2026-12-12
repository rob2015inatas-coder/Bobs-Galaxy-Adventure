import React from 'react';
import { PlanetSpec } from '../game/galaxy';

interface TitleScreenProps {
  currentPlanet: PlanetSpec;
  shipName: string;
  onStart: () => void;
  onOpenHangar: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  currentPlanet,
  shipName,
  onStart,
  onOpenHangar,
}) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 md:p-12">
      {/* Subtle left-side scrim for crisp typography contrast against bright alien skies */}
      <div
        className="fixed inset-y-0 left-0 w-full md:w-[54%] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(6, 10, 20, 0.86) 0%, rgba(6, 10, 20, 0.56) 62%, rgba(6, 10, 20, 0) 100%)',
        }}
      />

      {/* Top metadata line (unboxed typography, zero pills) */}
      <div className="relative z-10 flex items-center gap-3 text-xs tracking-wider text-slate-300 font-mono-num">
        <span>{currentPlanet.systemName}</span>
        <span aria-hidden="true">·</span>
        <span>{currentPlanet.name}</span>
        <span aria-hidden="true">·</span>
        <span>{currentPlanet.biome.label}</span>
      </div>

      {/* Left-third Hero Lockup & Primary Start CTA */}
      <div className="relative z-10 max-w-xl my-auto">
        <div className="mb-5">
          <svg
            viewBox="0 0 420 128"
            className="w-full max-w-[400px] h-auto"
            role="img"
            aria-label="Bob's Galaxy Adventure"
          >
            {/* Atlas-inspired orbital diamond crest */}
            <g transform="translate(46, 62)">
              <ellipse
                cx="0"
                cy="0"
                rx="38"
                ry="14"
                transform="rotate(-24)"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
                strokeOpacity="0.85"
              />
              <polygon
                points="0,-36 22,0 0,36 -22,0"
                fill="#0f172a"
                stroke="#f59e0b"
                strokeWidth="2.4"
              />
              <polygon points="0,-24 13,0 0,24 -13,0" fill="#ef4444" fillOpacity="0.9" />
              <circle cx="0" cy="-2" r="5" fill="#fef3c7" />
            </g>

            {/* Display Title Lockup */}
            <text
              x="104"
              y="52"
              fill="#f8fafc"
              fontFamily="Oxanium, sans-serif"
              fontWeight="700"
              fontSize="36"
              letterSpacing="-0.5"
            >
              BOB&apos;S GALAXY
            </text>
            <text
              x="106"
              y="88"
              fill="#fbbf24"
              fontFamily="Oxanium, sans-serif"
              fontWeight="600"
              fontSize="26"
              letterSpacing="4.5"
            >
              ADVENTURE
            </text>
            <line
              x1="106"
              y1="101"
              x2="380"
              y2="101"
              stroke="#38bdf8"
              strokeWidth="1.5"
              strokeOpacity="0.55"
            />
          </svg>
        </div>

        <p className="text-slate-200 text-base md:text-lg leading-relaxed max-w-md mb-8">
          Explore over 215 procedural planets across one vast star system, scan
          ancient monoliths, harvest quantum crystals, and customize {shipName}.
        </p>

        <div className="flex flex-wrap items-center gap-4 pointer-events-auto">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="px-7 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:translate-y-px text-slate-950 font-display font-bold text-base tracking-wide transition-colors cursor-pointer shadow-lg shadow-amber-950/40"
          >
            Launch Expedition
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenHangar();
            }}
            className="px-5 py-3.5 rounded-lg bg-[#0c1324]/90 hover:bg-[#15203b] border border-slate-600/70 text-slate-100 font-medium text-sm transition-colors cursor-pointer"
          >
            Customize Ship
          </button>
        </div>
      </div>

      {/* Subtle bottom scrim + Single flat borderless control hint line */}
      <div
        className="fixed inset-x-0 bottom-0 h-20 pointer-events-none"
        style={{
          background:
            'linear-gradient(0deg, rgba(6, 10, 20, 0.82) 0%, rgba(6, 10, 20, 0) 100%)',
        }}
      />
      <div className="relative z-10 text-xs text-slate-200 tracking-wide hud-text-shadow">
        W/↑ Up · S/↓ Down · A/← Left · D/→ Right · B Boost · Shift Jetpack (On Foot) · E Exit/Board · Q Pickaxe · T Feed/Tame · G Craft/Build · Space Scan · Esc Pause
      </div>
    </div>
  );
};
