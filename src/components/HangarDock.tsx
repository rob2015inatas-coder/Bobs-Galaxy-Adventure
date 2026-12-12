import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Rocket } from 'lucide-react';
import {
  ATTACHMENT_OPTIONS,
  CANOPY_OPTIONS,
  NOSE_ART_OPTIONS,
  computeShipStats,
  ENGINE_OPTIONS,
  HULL_OPTIONS,
  PAINT_OPTIONS,
  ShipCustomization,
  WING_OPTIONS,
} from '../game/shipConfig';

interface HangarDockProps {
  config: ShipCustomization;
  onChange: (next: ShipCustomization) => void;
  onExitHangar: () => void;
}

type TabKey = 'hull' | 'wings' | 'engine' | 'paint' | 'style' | 'modules';

export const HangarDock: React.FC<HangarDockProps> = ({
  config,
  onChange,
  onExitHangar,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('hull');
  const [collapsed, setCollapsed] = useState(false);
  const stats = computeShipStats(config);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5">
      {/* Top-Left Compact Ship Specs & Return Button (Center viewport stays 100% clear!) */}
      <div className="flex items-start justify-between gap-4">
        <div
          className="pointer-events-auto p-4 rounded-xl border border-white/15 w-72"
          style={{ backgroundColor: 'rgba(8, 13, 25, 0.88)' }}
        >
          <div className="text-xs text-amber-400 font-medium tracking-wide mb-1">
            STARSHIP HANGAR · DRAG TO ORBIT
          </div>
          <label className="sr-only" htmlFor="ship-name-input">
            Ship Name
          </label>
          <input
            id="ship-name-input"
            type="text"
            maxLength={28}
            value={config.shipName}
            onChange={(e) => onChange({ ...config, shipName: e.target.value })}
            className="w-full bg-slate-900/90 border border-slate-700 rounded-md px-2.5 py-1.5 text-sm font-display font-semibold text-white focus:outline-none focus:border-amber-400 mb-3"
          />

          <div className="space-y-2 text-xs">
            {[
              { label: 'Speed', val: stats.speed, bar: 'bg-amber-400' },
              { label: 'Handling', val: stats.handling, bar: 'bg-cyan-400' },
              { label: 'Armor', val: stats.armor, bar: 'bg-sky-400' },
              { label: 'Scanner', val: stats.scanner, bar: 'bg-violet-400' },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-2">
                <span className="w-16 text-slate-300">{row.label}</span>
                <div className="flex-1 h-1.5 bg-slate-800 rounded-sm overflow-hidden">
                  <div
                    className={`h-full ${row.bar} transition-all duration-150`}
                    style={{ width: `${row.val}%` }}
                  />
                </div>
                <span className="w-7 text-right font-mono-num text-slate-200">{row.val}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onExitHangar();
          }}
          className="pointer-events-auto px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm flex items-center gap-2 shadow-lg cursor-pointer"
        >
          <Rocket className="w-4 h-4" />
          <span>Return to Flight</span>
        </button>
      </div>

      {/* Collapsible Bottom Customization Dock */}
      <div className="mx-auto w-full max-w-[960px] pointer-events-auto flex flex-col items-center">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="px-4 py-1.5 rounded-t-lg border border-b-0 border-white/15 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
          style={{ backgroundColor: 'rgba(8, 13, 25, 0.9)' }}
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{collapsed ? 'Show Ship Dock' : 'Hide Controls'}</span>
        </button>

        {!collapsed && (
          <div
            className="w-full rounded-xl border border-white/15 p-4"
            style={{ backgroundColor: 'rgba(8, 13, 25, 0.92)' }}
          >
            {/* Tabs + Stabilizer Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-2.5 border-b border-white/10">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'hull', label: `Hull Class (${HULL_OPTIONS.length})` },
                    { id: 'wings', label: `Wing Geometry (${WING_OPTIONS.length})` },
                    { id: 'engine', label: `Engine Core (${ENGINE_OPTIONS.length})` },
                    { id: 'paint', label: `Hull Paint (${PAINT_OPTIONS.length})` },
                    { id: 'style', label: `Canopy & Art (${CANOPY_OPTIONS.length + NOSE_ART_OPTIONS.length})` },
                    { id: 'modules', label: `Modules (${ATTACHMENT_OPTIONS.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`hangar-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.twinFins}
                  onChange={(e) => onChange({ ...config, twinFins: e.target.checked })}
                  className="accent-amber-500 w-4 h-4 rounded"
                />
                <span>Twin Stabilizer Fins</span>
              </label>
            </div>

            {/* Tab Options */}
            {activeTab === 'hull' && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 max-h-52 overflow-y-auto pr-1">
                {HULL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...config, hull: opt.id })}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      config.hull === opt.id
                        ? 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="font-display font-semibold text-sm">{opt.label}</div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                      {opt.summary}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'wings' && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 max-h-52 overflow-y-auto pr-1">
                {WING_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...config, wings: opt.id })}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      config.wings === opt.id
                        ? 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="font-display font-semibold text-sm">{opt.label}</div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                      {opt.summary}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'engine' && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 max-h-52 overflow-y-auto pr-1">
                {ENGINE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...config, engine: opt.id })}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                      config.engine === opt.id
                        ? 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-sm shrink-0"
                      style={{ backgroundColor: opt.color }}
                    />
                    <div>
                      <div className="font-display font-semibold text-sm">{opt.label}</div>
                      <div className="text-[11px] text-slate-400">
                        +{opt.speedBonus} Spd · +{opt.scannerBonus} Scan
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'paint' && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 max-h-52 overflow-y-auto pr-1">
                {PAINT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...config, paint: opt.id })}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                      config.paint === opt.id
                        ? 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center shrink-0">
                      <span
                        className="w-4 h-6 rounded-l-sm"
                        style={{ backgroundColor: opt.primary }}
                      />
                      <span
                        className="w-3 h-6"
                        style={{ backgroundColor: opt.secondary }}
                      />
                      <span
                        className="w-2 h-6 rounded-r-sm"
                        style={{ backgroundColor: opt.accent }}
                      />
                    </div>
                    <div className="font-display font-semibold text-xs">{opt.label}</div>
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'style' && (
              <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
                <div>
                  <div className="text-xs text-slate-400 font-medium mb-1.5">Cockpit Canopy Glass</div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {CANOPY_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange({ ...config, canopyTint: opt.id })}
                        className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                          config.canopyTint === opt.id
                            ? 'border-amber-400 bg-amber-500/15 text-white'
                            : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                        <span className="font-display font-medium text-xs">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-400 font-medium mb-1.5">Nose Crest & Decal Art</div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {NOSE_ART_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange({ ...config, noseArt: opt.id })}
                        className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          config.noseArt === opt.id
                            ? 'border-amber-400 bg-amber-500/15 text-white'
                            : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="font-display font-medium text-xs">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'modules' && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 max-h-52 overflow-y-auto pr-1">
                {ATTACHMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...config, attachment: opt.id })}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      config.attachment === opt.id
                        ? 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="font-display font-semibold text-sm">{opt.label}</div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                      {opt.summary}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
