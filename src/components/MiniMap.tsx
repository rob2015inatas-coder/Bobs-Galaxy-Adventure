import React from 'react';
import { MinimapSnapshot } from '../engine/GalaxyEngine';

interface MiniMapProps {
  minimap: MinimapSnapshot;
  isLanded: boolean;
  timePhase: string;
}

const SIZE = 144;
const CENTER = SIZE / 2;
const MAP_R = 62;

function toRadarCoords(dx: number, dz: number, viewRangeM: number): { x: number; y: number } {
  // Clamp blips near radar edge so distant ships/monoliths stay trackable on rim
  const dist = Math.hypot(dx, dz);
  const clamped = Math.min(dist, viewRangeM * 0.96);
  const scale = dist > 0.001 ? (clamped / dist) * (MAP_R / viewRangeM) : 0;
  return {
    x: CENTER + dx * scale,
    y: CENTER + dz * scale,
  };
}

export const MiniMap: React.FC<MiniMapProps> = ({ minimap, isLanded, timePhase }) => {
  const {
    playerX,
    playerZ,
    playerYaw,
    shipX,
    shipZ,
    planetRadius,
    monoliths,
    crystals,
    creatures,
    structures,
    alienCities = [],
  } = minimap;
  const viewRangeM = isLanded ? 190 : 380;

  const borderOrigin = {
    x: CENTER + (0 - playerX) * (MAP_R / viewRangeM),
    y: CENTER + (0 - playerZ) * (MAP_R / viewRangeM),
    r: planetRadius * (MAP_R / viewRangeM),
  };

  const shipPt = toRadarCoords(shipX - playerX, shipZ - playerZ, viewRangeM);
  // Three.js yaw=0 faces -Z (top of radar, -Y in SVG). Positive yaw rotates CCW.
  const headingDeg = (-playerYaw * 180) / Math.PI;

  return (
    <div
      data-testid="hud-minimap"
      aria-label="Planetary Mini-Map Radar"
      className="fixed top-20 right-4 md:right-6 z-10 pointer-events-none flex flex-col items-center p-2 rounded-xl border border-cyan-400/25 shadow-2xl"
      style={{ backgroundColor: 'rgba(8, 13, 25, 0.86)' }}
    >
      <div className="w-full flex items-center justify-between px-1 mb-1 text-[10px] font-mono-num">
        <span className="text-cyan-300 font-semibold tracking-wider">RADAR</span>
        <span className="text-slate-400">{timePhase.toUpperCase()}</span>
      </div>

      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block">
        <defs>
          <clipPath id="minimap-clip">
            <circle cx={CENTER} cy={CENTER} r={MAP_R} />
          </clipPath>
        </defs>

        {/* Radar dial background */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={MAP_R}
          fill="#060d1c"
          stroke="rgba(56, 189, 248, 0.35)"
          strokeWidth="1.5"
        />

        {/* Range rings & crosshairs */}
        <circle cx={CENTER} cy={CENTER} r={MAP_R * 0.66} fill="none" stroke="rgba(148, 163, 184, 0.14)" strokeWidth="1" />
        <circle cx={CENTER} cy={CENTER} r={MAP_R * 0.33} fill="none" stroke="rgba(148, 163, 184, 0.14)" strokeWidth="1" />
        <line x1={CENTER - MAP_R} y1={CENTER} x2={CENTER + MAP_R} y2={CENTER} stroke="rgba(148, 163, 184, 0.12)" strokeWidth="1" />
        <line x1={CENTER} y1={CENTER - MAP_R} x2={CENTER} y2={CENTER + MAP_R} stroke="rgba(148, 163, 184, 0.12)" strokeWidth="1" />

        <g clipPath="url(#minimap-clip)">
          {/* Planet Outer Border Boundary */}
          <circle
            cx={borderOrigin.x}
            cy={borderOrigin.y}
            r={borderOrigin.r}
            fill="none"
            stroke="rgba(251, 191, 36, 0.35)"
            strokeDasharray="4 3"
            strokeWidth="1.2"
          />

          {/* Crystal Deposits (cyan dots) */}
          {crystals.map((c, idx) => {
            const dx = c.x - playerX;
            const dz = c.z - playerZ;
            if (Math.hypot(dx, dz) > viewRangeM) return null;
            const pt = toRadarCoords(dx, dz, viewRangeM);
            return <circle key={`cr-${idx}`} cx={pt.x} cy={pt.y} r="1.8" fill="#22d3ee" opacity="0.85" />;
          })}

          {/* Outpost Structures (amber squares) */}
          {structures.map((s, idx) => {
            const pt = toRadarCoords(s.x - playerX, s.z - playerZ, viewRangeM);
            return <rect key={`st-${idx}`} x={pt.x - 2.2} y={pt.y - 2.2} width="4.4" height="4.4" fill="#f59e0b" />;
          })}

          {/* Alien Cities (bright teal-emerald dome beacons clamped to rim so always discoverable) */}
          {alienCities.map((city, idx) => {
            const pt = toRadarCoords(city.x - playerX, city.z - playerZ, viewRangeM);
            return (
              <g key={`city-${idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4.8"
                  fill="none"
                  stroke="#2dd4bf"
                  strokeWidth="1"
                  opacity="0.75"
                />
                <rect
                  x={pt.x - 2.6}
                  y={pt.y - 2.6}
                  width="5.2"
                  height="5.2"
                  rx="1.2"
                  fill={city.discovered ? '#34d399' : '#2dd4bf'}
                  stroke="#050812"
                  strokeWidth="0.7"
                />
              </g>
            );
          })}

          {/* Monoliths (violet diamonds) */}
          {monoliths.map((m, idx) => {
            const pt = toRadarCoords(m.x - playerX, m.z - playerZ, viewRangeM);
            return (
              <polygon
                key={`mo-${idx}`}
                points={`${pt.x},${pt.y - 3.6} ${pt.x + 3.6},${pt.y} ${pt.x},${pt.y + 3.6} ${pt.x - 3.6},${pt.y}`}
                fill={m.scanned ? '#a78bfa' : '#e879f9'}
                stroke="#090f1d"
                strokeWidth="0.7"
              />
            );
          })}

          {/* Living Creatures (color-coded by temperament, ringed when trusting companion) */}
          {creatures.map((f, idx) => {
            const dx = f.x - playerX;
            const dz = f.z - playerZ;
            if (Math.hypot(dx, dz) > viewRangeM) return null;
            const pt = toRadarCoords(dx, dz, viewRangeM);
            const color =
              f.temperament === 'aggressive'
                ? '#fb7185'
                : f.temperament === 'neutral'
                  ? '#fbbf24'
                  : f.temperament === 'aquatic'
                    ? '#38bdf8'
                    : '#34d399';
            return (
              <g key={`fa-${idx}`}>
                {f.trusted && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4.2"
                    fill="none"
                    stroke="#6ee7b7"
                    strokeWidth="1.1"
                  />
                )}
                <circle cx={pt.x} cy={pt.y} r={f.trusted ? '2.5' : '2.2'} fill={color} />
              </g>
            );
          })}

          {/* Parked Ship Beacon (when exploring on foot) */}
          {isLanded && (
            <polygon
              points={`${shipPt.x},${shipPt.y - 4.2} ${shipPt.x + 3.8},${shipPt.y + 3} ${shipPt.x - 3.8},${shipPt.y + 3}`}
              fill="#38bdf8"
              stroke="#050812"
              strokeWidth="0.8"
            />
          )}

          {/* Player Heading Arrow at center */}
          <g transform={`translate(${CENTER}, ${CENTER}) rotate(${headingDeg})`}>
            <polygon points="0,-5.5 4,4.5 0,2.2 -4,4.5" fill="#f8fafc" stroke="#050812" strokeWidth="0.9" />
          </g>
        </g>

        {/* Cardinal Labels */}
        <text x={CENTER} y="8.5" textAnchor="middle" fontSize="7" fill="#94a3b8" className="font-mono-num">
          N
        </text>
      </svg>

      {/* Compact color key */}
      <div className="flex items-center gap-2 mt-1 text-[9px] text-slate-400 font-mono-num">
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 inline-block" />
          Ore
        </span>
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-sm bg-teal-400 inline-block" />
          City
        </span>
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
          Fauna
        </span>
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 inline-block" />
          Hostile
        </span>
      </div>
    </div>
  );
};
