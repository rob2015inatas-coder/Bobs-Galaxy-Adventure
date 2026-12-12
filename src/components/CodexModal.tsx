import React, { useState } from 'react';
import { BookOpen, Bug, Gem, Globe, X } from 'lucide-react';
import {
  CodexState,
  getCodexSummaryCounts,
} from '../game/codex';
import { ANIMAL_SPECIES_CATALOG } from '../game/fauna';

interface CodexModalProps {
  codex: CodexState;
  onClose: () => void;
}

type CodexTab = 'planets' | 'creatures' | 'resources';

export const CodexModal: React.FC<CodexModalProps> = ({ codex, onClose }) => {
  const [tab, setTab] = useState<CodexTab>('planets');
  const counts = getCodexSummaryCounts(codex);
  const biomeEntries = Object.values(codex.biomes);
  const creatureEntries = Object.values(codex.creatures);
  const resourceEntries = Object.values(codex.resources);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 8, 16, 0.88)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Discovery Codex"
        className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl border border-cyan-400/30 text-slate-100 shadow-2xl overflow-hidden"
        style={{ backgroundColor: 'rgba(9, 15, 29, 0.98)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-white">Discovery Codex</h2>
              <p className="text-xs text-slate-400 font-mono-num">
                {counts.discoveredBiomes}/{counts.totalBiomes} Planet Types · {counts.discoveredCreatures}/{ANIMAL_SPECIES_CATALOG.length} Alien Species · {counts.discoveredResources}/{counts.totalResources} Resources
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Codex"
            className="w-9 h-9 rounded-lg border border-white/15 bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-white/10 bg-slate-950/60">
          <button
            type="button"
            onClick={() => setTab('planets')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              tab === 'planets'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-white/10'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Planet Types ({counts.discoveredBiomes}/{counts.totalBiomes})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('creatures')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              tab === 'creatures'
                ? 'bg-cyan-400 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-white/10'
            }`}
          >
            <Bug className="w-3.5 h-3.5" />
            <span>Alien Species ({counts.discoveredCreatures}/{ANIMAL_SPECIES_CATALOG.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('resources')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              tab === 'resources'
                ? 'bg-violet-400 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-white/10'
            }`}
          >
            <Gem className="w-3.5 h-3.5" />
            <span>Resources ({counts.discoveredResources}/{counts.totalResources})</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'planets' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {biomeEntries.map((b) => (
                <div
                  key={b.biomeId}
                  className={`p-4 rounded-xl border ${
                    b.discovered
                      ? 'bg-slate-900/90 border-white/15'
                      : 'bg-slate-950/60 border-white/5 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-white/25 shrink-0"
                        style={{ backgroundColor: b.swatchColor }}
                      />
                      <span className="font-display font-bold text-sm text-white">
                        {b.label}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-mono-num px-2 py-0.5 rounded ${
                        b.discovered
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {b.discovered ? `VISITED ×${b.visitCount}` : 'UNCHARTED'}
                    </span>
                  </div>

                  {b.discovered ? (
                    <div className="space-y-1 text-xs text-slate-300">
                      <div>
                        <span className="text-slate-400">First Charted:</span>{' '}
                        <span className="text-amber-300 font-medium">{b.examplePlanet}</span> ({b.temperatureRange})
                      </div>
                      <div>
                        <span className="text-slate-400">Primary Mineral:</span> {b.resourceName}
                      </div>
                      <div>
                        <span className="text-slate-400">Atmospheric Note:</span> {b.hazardNote}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      Fly across planetary borders to travel to the next planet in the star system and discover this biome.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'creatures' && (
            <div className="space-y-4">
              {creatureEntries.length === 0 ? (
                <div className="p-5 rounded-xl border border-white/10 bg-slate-900/60 text-center">
                  <Bug className="w-7 h-7 text-cyan-400 mx-auto mb-1.5 opacity-80" />
                  <h3 className="font-display font-semibold text-sm text-white mb-1">
                    No Alien Creatures Scanned Yet (0 / {ANIMAL_SPECIES_CATALOG.length} Species)
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Fly low or walk on foot [E] and press Spacebar to Pulse Scan native wildlife across the galaxy!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {creatureEntries.map((c) => (
                    <div
                      key={c.key}
                      className="p-4 rounded-xl border border-cyan-400/30 bg-slate-900/90"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-sm shrink-0"
                            style={{ backgroundColor: c.accentColor }}
                          />
                          <span className="font-display font-bold text-sm text-white">
                            {c.name}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-mono-num uppercase px-2 py-0.5 rounded ${
                            c.temperament === 'aggressive'
                              ? 'bg-rose-500/20 text-rose-300'
                              : c.temperament === 'neutral'
                                ? 'bg-amber-500/20 text-amber-300'
                                : c.temperament === 'aquatic'
                                  ? 'bg-sky-500/20 text-sky-300'
                                  : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {c.temperament} · {c.bodyPlan}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed mb-1.5">{c.notes}</p>
                      <div className="text-[11px] text-cyan-300 font-mono-num">
                        SCANNED · {c.planetName} ({c.biomeLabel})
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <div className="text-[11px] font-mono-num uppercase tracking-wider text-slate-400 mb-2">
                  Galactic Fauna Registry ({ANIMAL_SPECIES_CATALOG.length} Known Species)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {ANIMAL_SPECIES_CATALOG.map((sp) => {
                    const scanned = creatureEntries.some((c) => c.name === sp.name);
                    return (
                      <div
                        key={sp.id}
                        className={`p-3 rounded-xl border ${
                          scanned
                            ? 'border-emerald-400/30 bg-slate-900/90'
                            : 'border-white/10 bg-slate-950/70 opacity-85'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: sp.accentColor }}
                            />
                            <span className="font-display font-bold text-xs text-white">
                              {sp.name}
                            </span>
                          </div>
                          <span
                            className={`text-[10px] font-mono-num uppercase px-1.5 py-0.5 rounded ${
                              sp.temperament === 'aggressive'
                                ? 'bg-rose-500/20 text-rose-300'
                                : sp.temperament === 'neutral'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : sp.temperament === 'aquatic'
                                    ? 'bg-sky-500/20 text-sky-300'
                                    : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {sp.temperament} · {sp.bodyPlan}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug">{sp.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'resources' && (
            <div className="grid grid-cols-1 gap-3.5">
              {resourceEntries.map((r) => (
                <div
                  key={r.id}
                  className={`p-4 rounded-xl border ${
                    r.discovered
                      ? 'bg-slate-900/90 border-white/15'
                      : 'bg-slate-950/60 border-white/5 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-white/25"
                        style={{ backgroundColor: r.color }}
                      />
                      <span className="font-display font-bold text-sm text-white">{r.name}</span>
                    </div>
                    <span className="text-xs font-mono-num text-amber-300">
                      {r.discovered ? `Total Harvested: ${r.totalCollected}` : 'UNDISCOVERED'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 space-y-1">
                    <div>
                      <span className="text-slate-400">Source:</span> {r.source}
                    </div>
                    <div>
                      <span className="text-slate-400">Uses:</span> {r.uses}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
