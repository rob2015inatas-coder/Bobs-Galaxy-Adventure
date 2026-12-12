import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Crosshair,
  Droplets,
  FastForward,
  Flame,
  Fuel,
  Hammer,
  Heart,
  Moon,
  Navigation,
  Pause,
  Pickaxe,
  Radar,
  Rocket,
  Search,
  Shield,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Utensils,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Home,
  Zap,
} from 'lucide-react';
import { HudTelemetry } from '../engine/GalaxyEngine';
import {
  BUILDING_LIST,
  canAffordStructure,
  formatBuildCost,
  HAB_POD_TYPES,
  isHabPodType,
  StructureType,
} from '../game/building';
import {
  canCraftItem,
  CRAFT_RECIPE_LIST,
  CraftItemId,
} from '../game/crafting';
import { FEEDS_TO_TAME } from '../game/fauna';
import { PlanetSpec } from '../game/galaxy';
import { AIBotCompanion } from './AIBotCompanion';
import { DayCycleBar } from './DayCycleBar';
import { MiniMap } from './MiniMap';

interface FlightHudProps {
  planet: PlanetSpec;
  telemetry: HudTelemetry;
  muted: boolean;
  buildMenuOpen: boolean;
  toast: { message: string; tone: 'info' | 'discovery' | 'warning' } | null;
  onPulseScan: () => void;
  onOpenHangar: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onToggleLanding: () => void;
  onToggleBuildMenu: () => void;
  onBuildStructure: (type: StructureType) => void;
  onDeleteStructure: (id: string) => void;
  onCraftItem: (id: CraftItemId) => void;
  onRepairShip: () => void;
  onEatFood: () => void;
  onFeedAnimal: () => void;
  onToggleHabPod?: () => void;
  onRefuelShip?: () => void;
  onToggleCompanionSit?: () => void;
  onTeleportToPlanet?: (planetSeedCode: string, structureId?: string) => void;
  onSimulateKey?: (code: string, down: boolean) => void;
}

export const FlightHud: React.FC<FlightHudProps> = ({
  planet,
  telemetry,
  muted,
  buildMenuOpen,
  toast,
  onPulseScan,
  onOpenHangar,
  onToggleMute,
  onPause,
  onToggleLanding,
  onToggleBuildMenu,
  onBuildStructure,
  onDeleteStructure,
  onCraftItem,
  onRepairShip,
  onEatFood,
  onFeedAnimal,
  onToggleHabPod,
  onRefuelShip,
  onToggleCompanionSit,
  onTeleportToPlanet,
}) => {
  const [workshopTab, setWorkshopTab] = React.useState<'craft' | 'build'>('craft');
  const [craftFilter, setCraftFilter] = React.useState<'all' | 'supply' | 'gear'>('all');
  const [buildFilter, setBuildFilter] = React.useState<'all' | 'hab_pods' | 'outposts'>('all');
  const [workshopSearch, setWorkshopSearch] = React.useState('');
  const [teleporterMenuOpen, setTeleporterMenuOpen] = React.useState(false);

  const normalizedQuery = workshopSearch.trim().toLowerCase();
  const supplyCount = React.useMemo(
    () => CRAFT_RECIPE_LIST.filter((r) => r.category === 'supply').length,
    [],
  );
  const gearCount = CRAFT_RECIPE_LIST.length - supplyCount;
  const habPodCount = HAB_POD_TYPES.length;
  const outpostCount = BUILDING_LIST.length - habPodCount;

  const filteredRecipes = React.useMemo(
    () =>
      CRAFT_RECIPE_LIST.filter((recipe) => {
        if (craftFilter !== 'all' && recipe.category !== craftFilter) return false;
        if (
          normalizedQuery &&
          !recipe.name.toLowerCase().includes(normalizedQuery) &&
          !recipe.shortDesc.toLowerCase().includes(normalizedQuery)
        ) {
          return false;
        }
        return true;
      }),
    [craftFilter, normalizedQuery],
  );

  const filteredBuildings = React.useMemo(
    () =>
      BUILDING_LIST.filter((bp) => {
        const isPod = isHabPodType(bp.type);
        if (buildFilter === 'hab_pods' && !isPod) return false;
        if (buildFilter === 'outposts' && isPod) return false;
        if (
          normalizedQuery &&
          !bp.name.toLowerCase().includes(normalizedQuery) &&
          !bp.shortDesc.toLowerCase().includes(normalizedQuery)
        ) {
          return false;
        }
        return true;
      }),
    [buildFilter, normalizedQuery],
  );

  const lowHull = telemetry.hullPct <= 35 || telemetry.engineStatus === 'critical' || telemetry.playerHpPct <= 35 || telemetry.isDrowning;
  const needsRepair = telemetry.hullPct < 100 || telemetry.enginePct < 100;
  const showOxygenBar = telemetry.isSwimming || telemetry.oxygenPct < 100;
  const canEat = telemetry.food > 0 && (telemetry.hungerPct < 99 || telemetry.playerHp < telemetry.maxPlayerHp);
  const isSpaceTransit = telemetry.flightPhase === 'space';
  const stock = {
    ferrite: telemetry.ferrite,
    tritium: telemetry.tritium,
    quantum: telemetry.quantum,
    copper: telemetry.copper,
    gold: telemetry.gold,
    uranium: telemetry.uranium,
    wood: telemetry.wood,
  };

  const simulateKeyDown = (code: string) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code }));
  };
  const simulateKeyUp = (code: string) => {
    window.dispatchEvent(new KeyboardEvent('keyup', { code }));
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* Peripheral critical hull/suit warning vignette */}
      {lowHull && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(239, 68, 68, 0.52)',
          }}
        />
      )}

      {/* AI Robot Companion */}
      <AIBotCompanion telemetry={telemetry} />

      {/* Planetary Top-Right Mini-Map Radar (auto-hidden when Build Drawer or Deep Space Transit is open) */}
      {!buildMenuOpen && !isSpaceTransit && (
        <MiniMap
          minimap={telemetry.minimap}
          isLanded={telemetry.isLanded}
          timePhase={telemetry.timePhase}
        />
      )}

      {/* TOP BAR: Planet/System Telemetry (Left) + Utility Icon Controls (Right) */}
      <div className="flex items-start justify-between gap-4">
        <div
          className="px-4 py-3 rounded-lg border border-white/15 min-w-[290px]"
          style={{ backgroundColor: 'rgba(8, 13, 25, 0.84)' }}
        >
          <div className="flex items-center gap-2 text-xs font-mono-num">
            <span className={isSpaceTransit ? 'text-cyan-300 font-semibold' : 'text-amber-300'}>
              {isSpaceTransit
                ? 'DEEP SPACE TRANSIT'
                : telemetry.flightPhase === 'entry'
                  ? 'ATMOSPHERIC ENTRY'
                  : telemetry.inSpace
                    ? 'ORBITAL SPACE'
                    : planet.biome.label.toUpperCase()}
            </span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-slate-300">
              {isSpaceTransit && telemetry.transitTargetBiome
                ? telemetry.transitTargetBiome
                : planet.systemName}
            </span>
            {!telemetry.inSpace && !isSpaceTransit && (
              <>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span
                  data-testid="hud-weather"
                  className={
                    telemetry.weather === 'acid_rain' ||
                    telemetry.weather === 'toxic_miasma' ||
                    telemetry.weather === 'spore_bloom'
                      ? 'text-lime-300'
                      : telemetry.weather === 'volcano_eruption' || telemetry.weather === 'heat_wave'
                        ? 'text-orange-400'
                        : telemetry.weather === 'dust_storm' ||
                            telemetry.weather === 'sandstorm' ||
                            telemetry.weather === 'earthquake' ||
                            telemetry.weather === 'solar_flare'
                          ? 'text-amber-300'
                          : telemetry.weather === 'tornado' ||
                              telemetry.weather === 'ion_storm' ||
                              telemetry.weather === 'plasma_squall' ||
                              telemetry.weather === 'magnetic_anomaly'
                            ? 'text-fuchsia-300'
                            : telemetry.weather === 'dense_fog' || telemetry.weather === 'ash_fallout'
                              ? 'text-slate-200'
                              : 'text-sky-300'
                  }
                >
                  {telemetry.weatherLabel}
                </span>
                {telemetry.protectionDomeRemainingSec !== null && (
                  <span
                    data-testid="protection-dome-timer"
                    className="ml-1 px-1.5 py-0.5 rounded bg-cyan-950/90 border border-cyan-400/45 text-cyan-200 text-[10px]"
                  >
                    DOME {telemetry.protectionDomeRemainingSec}s
                  </span>
                )}
                {telemetry.weather === 'acid_rain' && !telemetry.acidRainProtected && (
                  <span
                    data-testid="acid-hazard-badge"
                    className="ml-1 px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-400/50 text-rose-200 text-[10px]"
                  >
                    ACID HAZARD · DOME [G]
                  </span>
                )}
              </>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 mt-1">
            <div
              data-testid="current-planet-name"
              className="font-display font-bold text-lg md:text-xl text-white tracking-tight"
            >
              {isSpaceTransit && telemetry.transitTargetName
                ? `Heading to: ${telemetry.transitTargetName}`
                : `Current planet: ${planet.name}`}
            </div>
            {!isSpaceTransit && (
              <div
                data-testid="hud-time-of-day"
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono-num border ${
                  telemetry.timePhase === 'Dawn'
                    ? 'border-amber-400/35 text-amber-200 bg-amber-950/60'
                    : telemetry.timePhase === 'Sunset'
                      ? 'border-orange-400/35 text-orange-200 bg-orange-950/60'
                      : telemetry.timePhase === 'Night'
                        ? 'border-indigo-400/35 text-indigo-200 bg-indigo-950/60'
                        : 'border-sky-400/35 text-sky-200 bg-sky-950/50'
                }`}
              >
                {telemetry.timePhase === 'Dawn' ? (
                  <Sunrise className="w-3 h-3" />
                ) : telemetry.timePhase === 'Sunset' ? (
                  <Sunset className="w-3 h-3" />
                ) : telemetry.timePhase === 'Night' ? (
                  <Moon className="w-3 h-3" />
                ) : (
                  <Sun className="w-3 h-3" />
                )}
                <span>{telemetry.timePhase}</span>
                <span className="opacity-80">{telemetry.clockText}</span>
              </div>
            )}
          </div>

          {isSpaceTransit ? (
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between gap-4 text-xs font-mono-num text-slate-200">
                <span>
                  DIST <strong className="text-cyan-300">{telemetry.transitDistanceKm}</strong> km
                </span>
                <span>
                  PROGRESS <strong className="text-amber-300">{telemetry.transitProgressPct}%</strong>
                </span>
                <span className="text-sky-300">
                  {Math.abs(telemetry.transitBearingDeg) <= 12
                    ? 'ON COURSE'
                    : telemetry.transitBearingDeg > 0
                      ? 'STEER LEFT [A]'
                      : 'STEER RIGHT [D]'}
                </span>
              </div>
              <div className="h-1.5 rounded-sm bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all duration-150"
                  style={{ width: `${telemetry.transitProgressPct}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-400 font-mono-num">
                Hold B for Hyper-Boost · Dodge or mine space asteroids [F/Click]
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-300 font-mono-num">
              <span>
                SPD <strong className="text-cyan-300 text-sm">{telemetry.speedKph}</strong> u/s
              </span>
              <span>
                ALT <strong className="text-slate-100 text-sm">{telemetry.altitudeM}</strong> m
              </span>
              <span>
                SCAN <strong className="text-amber-300 text-sm">{telemetry.scannedCount}</strong>
              </span>
              <span>
                BORDER <strong className="text-emerald-300 text-sm">{telemetry.borderDistanceM}</strong> m
              </span>
            </div>
          )}

          {!isSpaceTransit && (
            <DayCycleBar
              timeNorm={telemetry.timeNorm}
              timePhase={telemetry.timePhase}
              clockText={telemetry.clockText}
            />
          )}
        </div>

        {/* Top-Right Compact Action & Utility Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            disabled={isSpaceTransit || telemetry.insideHabPod}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleLanding();
            }}
            aria-label={telemetry.isLanded ? 'Board Ship (E)' : 'Exit Ship (E)'}
            title={
              isSpaceTransit
                ? 'Arrive at destination planet before landing'
                : telemetry.insideHabPod
                  ? 'Exit Habitation Pod [E] before boarding ship'
                  : telemetry.isLanded
                    ? 'Board Ship (E)'
                    : 'Land & Exit Ship (E)'
            }
            className={`h-10 px-3 rounded-lg border flex items-center gap-2 text-xs font-medium transition-colors ${
              isSpaceTransit || telemetry.insideHabPod
                ? 'border-white/10 text-slate-500 bg-slate-900/70 cursor-not-allowed'
                : telemetry.isLanded
                  ? 'border-emerald-400/40 text-emerald-200 bg-emerald-950/85 hover:bg-emerald-900 cursor-pointer'
                  : 'border-amber-400/40 text-amber-200 bg-amber-950/85 hover:bg-amber-900 cursor-pointer'
            }`}
          >
            <Navigation className="w-4 h-4" />
            <span className="hidden sm:inline whitespace-nowrap">
              {telemetry.isLanded ? 'Board [E]' : 'Exit Ship [E]'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleBuildMenu();
            }}
            aria-label="Craft and Build Workshop (G)"
            title="Craft Gear & Build Outposts (G)"
            className={`h-10 px-3 rounded-lg border flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer ${
              buildMenuOpen
                ? 'border-amber-400 text-slate-950 bg-amber-400'
                : 'border-amber-400/35 text-amber-200 bg-slate-900/90 hover:bg-slate-800'
            }`}
          >
            <Hammer className="w-4 h-4" />
            <span className="hidden sm:inline whitespace-nowrap">
              Craft & Build [G]{telemetry.planetStructuresCount > 0 ? ` (${telemetry.planetStructuresCount})` : ''}
            </span>
          </button>

          {telemetry.planetTeleporters.length > 0 && (
            <div className="relative">
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-teleporter-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (telemetry.planetTeleporters.length === 1) {
                    const tp = telemetry.planetTeleporters[0];
                    setTeleporterMenuOpen(false);
                    onTeleportToPlanet?.(tp.planetSeedCode, tp.id);
                  } else {
                    setTeleporterMenuOpen((prev) => !prev);
                  }
                }}
                aria-label="Planet Teleporter"
                title={
                  telemetry.planetTeleporters.length === 1
                    ? `Teleport to ${telemetry.planetTeleporters[0].planetName}`
                    : 'Choose Planet Teleporter Destination'
                }
                className="h-10 px-3 rounded-lg border border-fuchsia-400/55 text-fuchsia-200 bg-fuchsia-950/85 hover:bg-fuchsia-900 flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4 text-fuchsia-300" />
                <span className="hidden sm:inline whitespace-nowrap">
                  Teleporter{telemetry.planetTeleporters.length > 1 ? ` (${telemetry.planetTeleporters.length})` : ''}
                </span>
              </button>

              {teleporterMenuOpen && telemetry.planetTeleporters.length > 1 && (
                <div
                  data-testid="teleporter-menu"
                  className="absolute right-0 mt-2 w-72 rounded-xl border border-fuchsia-400/45 p-2.5 shadow-2xl z-30 space-y-1.5"
                  style={{ backgroundColor: 'rgba(12, 10, 28, 0.96)' }}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-num text-fuchsia-300 px-1 pb-1 border-b border-white/10">
                    <span>PLANET TELEPORTERS</span>
                    <button
                      type="button"
                      onClick={() => setTeleporterMenuOpen(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {telemetry.planetTeleporters.map((tp) => {
                    const isHere = !isSpaceTransit && tp.planetSeedCode === planet.seedCode;
                    return (
                      <button
                        key={tp.id}
                        type="button"
                        onClick={() => {
                          setTeleporterMenuOpen(false);
                          onTeleportToPlanet?.(tp.planetSeedCode, tp.id);
                        }}
                        className="w-full px-2.5 py-2 rounded-lg border border-white/10 bg-slate-900/90 hover:bg-fuchsia-950/75 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {tp.planetName}
                          </div>
                          <div className="text-[10px] font-mono-num text-slate-400 truncate">
                            {tp.biomeLabel}{isHere ? ' · Current' : ''}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-fuchsia-500/25 border border-fuchsia-400/45 text-fuchsia-200 text-[10px] font-semibold shrink-0">
                          Warp
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPulseScan();
            }}
            aria-label="Pulse Scan (Space)"
            title="Pulse Scan (Space)"
            className="h-10 px-3 rounded-lg border border-cyan-400/35 text-cyan-200 hover:bg-cyan-950/80 flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(8, 15, 30, 0.85)' }}
          >
            <Radar className="w-4 h-4" />
            <span className="hidden sm:inline whitespace-nowrap">Scan [Space]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenHangar();
            }}
            aria-label="Customize Ship (C)"
            title="Ship Hangar (C)"
            className="h-10 px-3 rounded-lg border border-white/15 text-slate-100 hover:bg-slate-800/90 flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(8, 13, 25, 0.85)' }}
          >
            <Wrench className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline whitespace-nowrap">Hangar [C]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="w-10 h-10 rounded-lg border border-white/15 text-slate-200 hover:bg-slate-800/90 flex items-center justify-center transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(8, 13, 25, 0.85)' }}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause Game (Esc)"
            title="Pause (Esc)"
            className="w-10 h-10 rounded-lg border border-white/15 text-slate-200 hover:bg-slate-800/90 flex items-center justify-center transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(8, 13, 25, 0.85)' }}
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CENTER DIEGETIC FLIGHT RETICLE + DISCOVERY TOAST */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center">
        {telemetry.targetName && (
          <div
            className={`mb-2 px-2.5 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${
              telemetry.targetType === 'creature' || telemetry.targetType === 'tree'
                ? 'text-amber-200 border-amber-400/45'
                : telemetry.targetType === 'city' || telemetry.targetType === 'citizen'
                  ? 'text-emerald-200 border-emerald-400/45'
                  : 'text-cyan-200 border-cyan-400/35'
            }`}
            style={{ backgroundColor: 'rgba(7, 12, 24, 0.86)' }}
          >
            {telemetry.targetType === 'monolith' ||
            telemetry.targetType === 'city' ||
            telemetry.targetType === 'citizen'
              ? telemetry.targetName
              : telemetry.targetType === 'creature'
                ? `${telemetry.targetName} · ${telemetry.isLanded ? 'Hold Q / Click to Strike' : 'Hold F / Click to Hunt'}`
                : `${telemetry.targetName} · ${telemetry.isLanded ? 'Hold Q / Click to Mine' : 'Hold F / Click to Mine'}`}
          </div>
        )}
        <Crosshair
          className={`w-7 h-7 transition-transform duration-100 ${
            telemetry.isMining
              ? 'text-amber-400 scale-110'
              : telemetry.targetName
                ? 'text-cyan-300 scale-105'
                : 'text-white/40'
          }`}
          strokeWidth={1.5}
        />
      </div>

      {toast && (
        <div
          className={`fixed top-24 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg border text-xs font-medium tracking-wide pointer-events-none ${
            toast.tone === 'warning'
              ? 'border-rose-400/60 text-rose-200'
              : toast.tone === 'discovery'
                ? 'border-amber-400/60 text-amber-200'
                : 'border-sky-400/40 text-slate-200'
          }`}
          style={{ backgroundColor: 'rgba(7, 12, 24, 0.88)' }}
        >
          {toast.message}
        </div>
      )}

      {/* CRAFTING & OUTPOST BUILDING DRAWER */}
      {buildMenuOpen && (
        <div
          role="dialog"
          aria-label="Craft and Build Workshop"
          className="fixed top-20 right-4 md:right-6 z-20 w-96 max-w-[calc(100vw-2rem)] rounded-xl border border-amber-400/35 p-4 text-slate-100 shadow-2xl pointer-events-auto"
          style={{ backgroundColor: 'rgba(8, 14, 28, 0.96)' }}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-amber-300">
              <Hammer className="w-4 h-4" />
              <span>WORKSHOP & OUTPOSTS</span>
            </div>
            <button
              type="button"
              onClick={onToggleBuildMenu}
              aria-label="Close Workshop Menu"
              className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mb-2.5">
            <button
              type="button"
              data-testid="workshop-tab-craft"
              onClick={() => setWorkshopTab('craft')}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                workshopTab === 'craft'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-900/90 text-slate-300 border-white/10 hover:bg-slate-800'
              }`}
            >
              Craft Items ({CRAFT_RECIPE_LIST.length})
            </button>
            <button
              type="button"
              data-testid="workshop-tab-build"
              onClick={() => setWorkshopTab('build')}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                workshopTab === 'build'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-900/90 text-slate-300 border-white/10 hover:bg-slate-800'
              }`}
            >
              Build Outposts ({BUILDING_LIST.length})
            </button>
          </div>

          <div className="relative mb-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-testid="workshop-search-input"
              value={workshopSearch}
              onChange={(e) => setWorkshopSearch(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              aria-label={workshopTab === 'craft' ? 'Search craft items' : 'Search hab pods and outposts'}
              placeholder={workshopTab === 'craft' ? 'Search items...' : 'Search hab pods & outposts...'}
              className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-white/15 bg-slate-950/90 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/70"
            />
            {workshopSearch && (
              <button
                type="button"
                onClick={() => setWorkshopSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {workshopTab === 'craft' ? (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <button
                  type="button"
                  data-testid="craft-filter-all"
                  onClick={() => setCraftFilter('all')}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                    craftFilter === 'all'
                      ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400/60'
                      : 'bg-slate-900/80 text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  All ({CRAFT_RECIPE_LIST.length})
                </button>
                <button
                  type="button"
                  data-testid="craft-filter-supply"
                  onClick={() => setCraftFilter('supply')}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                    craftFilter === 'supply'
                      ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400/60'
                      : 'bg-slate-900/80 text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  Supplies ({supplyCount})
                </button>
                <button
                  type="button"
                  data-testid="craft-filter-gear"
                  onClick={() => setCraftFilter('gear')}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                    craftFilter === 'gear'
                      ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400/60'
                      : 'bg-slate-900/80 text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  Gear ({gearCount})
                </button>
              </div>

              <div className="flex items-center justify-between px-2.5 py-1.5 mb-2.5 rounded-lg bg-slate-900/90 border border-cyan-400/25 text-[11px]">
                <span className="flex items-center gap-1.5 text-cyan-200 font-medium">
                  <Pickaxe className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Tool: {telemetry.pickaxeName}</span>
                </span>
                <span className="font-mono-num text-amber-300">Mk {telemetry.pickaxeTier}</span>
              </div>

              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {filteredRecipes.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 border border-white/10 rounded-lg bg-slate-900/60">
                    No matching craft items found.
                  </div>
                ) : (
                  filteredRecipes.map((recipe) => {
                    const owned = telemetry.craftedUpgrades.includes(recipe.id);
                    const affordable = canCraftItem(stock, recipe.id, telemetry.craftedUpgrades);
                    return (
                      <div
                        key={recipe.id}
                        className="p-2.5 rounded-lg border border-white/10 bg-slate-900/90 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-display font-semibold text-xs text-white">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: recipe.accentColor }}
                            />
                            <span className="truncate">{recipe.name}</span>
                            <span className="text-[9px] font-mono-num uppercase px-1 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                              {recipe.category === 'gear' ? 'Gear' : 'Supply'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                            {recipe.shortDesc}
                          </p>
                          <div className="text-[10px] font-mono-num text-cyan-300 mt-1">
                            {formatBuildCost(recipe.cost)}
                          </div>
                        </div>
                        {recipe.oneTimeUpgrade && owned ? (
                          <span className="px-2 py-1.5 rounded bg-emerald-950/90 border border-emerald-400/40 text-emerald-300 text-[11px] font-semibold flex items-center gap-1 shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            <span>Owned</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!affordable}
                            data-testid={`craft-btn-${recipe.id}`}
                            onClick={() => onCraftItem(recipe.id)}
                            className={`px-2.5 py-1.5 rounded text-xs font-semibold shrink-0 transition-colors ${
                              affordable
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            Craft
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <button
                  type="button"
                  data-testid="build-filter-all"
                  onClick={() => setBuildFilter('all')}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                    buildFilter === 'all'
                      ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400/60'
                      : 'bg-slate-900/80 text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  All ({BUILDING_LIST.length})
                </button>
                <button
                  type="button"
                  data-testid="build-filter-hab_pods"
                  onClick={() => setBuildFilter('hab_pods')}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                    buildFilter === 'hab_pods'
                      ? 'bg-emerald-400/20 text-emerald-200 border-emerald-400/60'
                      : 'bg-slate-900/80 text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  Hab Pods ({habPodCount})
                </button>
                <button
                  type="button"
                  data-testid="build-filter-outposts"
                  onClick={() => setBuildFilter('outposts')}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                    buildFilter === 'outposts'
                      ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400/60'
                      : 'bg-slate-900/80 text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  Outposts ({outpostCount})
                </button>
              </div>

              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {filteredBuildings.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 border border-white/10 rounded-lg bg-slate-900/60">
                    No matching structures found.
                  </div>
                ) : (
                  filteredBuildings.map((bp) => {
                    const affordable = canAffordStructure(stock, bp.type);
                    const isPod = isHabPodType(bp.type);
                    return (
                      <div
                        key={bp.type}
                        className="p-2.5 rounded-lg border border-white/10 bg-slate-900/90 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-display font-semibold text-xs text-white">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: bp.accentColor }}
                            />
                            <span className="truncate">{bp.name}</span>
                            {isPod && (
                              <span className="text-[9px] font-mono-num uppercase px-1 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/35 text-emerald-300 shrink-0">
                                Hab Pod
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{bp.shortDesc}</p>
                          <div className="text-[10px] font-mono-num text-cyan-300 mt-1">
                            {formatBuildCost(bp.cost)}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!affordable}
                          data-testid={`build-btn-${bp.type}`}
                          onClick={() => onBuildStructure(bp.type)}
                          className={`px-2.5 py-1.5 rounded text-xs font-semibold shrink-0 transition-colors ${
                            affordable
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Build
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {telemetry.planetStructures.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-300 mb-2">
                    <span>BUILT ON PLANET ({telemetry.planetStructures.length})</span>
                    <span className="text-slate-500">100% Refund · [X]</span>
                  </div>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pr-0.5">
                    {telemetry.planetStructures.map((st) => (
                      <div
                        key={st.id}
                        className="px-2.5 py-1.5 rounded border border-white/10 bg-slate-950/80 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-100 truncate">{st.name}</div>
                          <div className="text-[10px] font-mono-num text-slate-400">
                            {st.distanceM} m away
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteStructure(st.id)}
                          aria-label={`Delete ${st.name}`}
                          className="px-2 py-1 rounded bg-rose-950/90 hover:bg-rose-800 text-rose-200 border border-rose-500/35 text-[11px] font-medium flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* BOTTOM ROW: Hull/Fuel/Engine/Boost Meters (Left) + Virtual Flight Pad (Center) + Resource Cargo (Right) */}
      <div className="flex items-end justify-between gap-3">
        <div
          className="px-4 py-3 rounded-lg border border-white/15 w-72 shrink-0 pointer-events-auto"
          style={{ backgroundColor: 'rgba(8, 13, 25, 0.84)' }}
        >
          {/* Ship Mini Shield (25 HP, 30s Recharge after full depletion, Protects from Creature/Projectile/Weather) */}
          <div className="flex items-center justify-between text-xs mb-1 gap-2">
            <span
              className={`flex items-center gap-1.5 font-semibold tracking-wide whitespace-nowrap ${
                telemetry.miniShieldAbsorbingWeather
                  ? 'text-lime-300'
                  : telemetry.miniShieldHp <= 0
                    ? 'text-rose-400'
                    : telemetry.miniShieldRecharging || telemetry.miniShieldHp < telemetry.maxMiniShieldHp
                      ? 'text-amber-300'
                      : 'text-sky-300'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>
                {telemetry.miniShieldAbsorbingWeather
                  ? 'MINI SHIELD · BLOCKING'
                  : telemetry.miniShieldRecharging || telemetry.miniShieldHp <= 0
                    ? `MINI SHIELD · ${telemetry.miniShieldRechargeSec}s`
                    : telemetry.miniShieldHp < telemetry.maxMiniShieldHp
                      ? 'MINI SHIELD · DEPLETE TO REFILL'
                      : 'MINI SHIELD'}
              </span>
            </span>
            <span
              data-testid="mini-shield-value"
              className="font-mono-num text-slate-100 whitespace-nowrap"
            >
              {telemetry.miniShieldHp}/{telemetry.maxMiniShieldHp}
            </span>
          </div>
          <div
            data-testid="mini-shield-bar"
            role="progressbar"
            aria-label="Ship Mini Shield"
            aria-valuenow={telemetry.miniShieldHp}
            aria-valuemin={0}
            aria-valuemax={telemetry.maxMiniShieldHp}
            className="h-2 rounded-sm bg-slate-800 overflow-hidden mb-2"
          >
            <div
              className={`h-full transition-all duration-150 ${
                telemetry.miniShieldHp <= 0
                  ? 'bg-rose-500'
                  : telemetry.miniShieldHp <= 10
                    ? 'bg-amber-400'
                    : 'bg-sky-400'
              }`}
              style={{
                width: `${Math.min(100, Math.round((telemetry.miniShieldHp / Math.max(1, telemetry.maxMiniShieldHp)) * 100))}%`,
              }}
            />
          </div>

          {/* Ship Health Bar with delayed trailing ghost bar */}
          <div className="flex items-center justify-between text-xs mb-1 gap-2">
            <span
              className={`flex items-center gap-1.5 font-semibold tracking-wide whitespace-nowrap ${
                telemetry.hullPct <= 35 ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                <path
                  d="M12 21s-7-4.6-9.2-9.2C1.2 8.4 3.4 4.5 7 4.5c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.6 0 5.8 3.9 4.2 7.3C19 16.4 12 21 12 21z"
                  fill="currentColor"
                  stroke="#050812"
                  strokeWidth="1.5"
                />
              </svg>
              <span>{telemetry.isCriticalDescent ? 'HULL · GOING DOWN!' : 'SHIP HEALTH'}</span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {needsRepair && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRepairShip();
                  }}
                  title="Field Repair Hull & Engines (R) — Costs 4 Ferrite + 2 Tritium"
                  className="px-1.5 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200 text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  Repair [R]
                </button>
              )}
              <span
                data-testid="ship-health-value"
                className="font-mono-num text-slate-100 whitespace-nowrap"
              >
                {telemetry.hullHp}/{telemetry.maxHullHp}
              </span>
            </div>
          </div>
          <div
            data-testid="ship-health-bar"
            role="progressbar"
            aria-label="Ship Health"
            aria-valuenow={telemetry.hullHp}
            aria-valuemin={0}
            aria-valuemax={telemetry.maxHullHp}
            className="relative h-2.5 rounded-sm bg-slate-800 overflow-hidden mb-2"
          >
            <div
              className="absolute inset-y-0 left-0 bg-rose-400/55 transition-all duration-700 ease-out"
              style={{ width: `${telemetry.hullPct}%` }}
            />
            <div
              className={`relative h-full transition-all duration-150 ${
                telemetry.hullPct <= 35 ? 'bg-rose-500' : 'bg-emerald-400'
              }`}
              style={{ width: `${telemetry.hullPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs mb-1 gap-2">
            <span
              className={`flex items-center gap-1 font-medium ${
                telemetry.shipFuel <= 0
                  ? 'text-rose-400'
                  : telemetry.shipFuel <= 2
                    ? 'text-amber-300'
                    : 'text-sky-300'
              }`}
            >
              <Fuel className="w-3 h-3" />
              <span>
                FUEL · {Math.floor(telemetry.shipFuelNextDrainSec / 60)}:
                {String(telemetry.shipFuelNextDrainSec % 60).padStart(2, '0')}
              </span>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {telemetry.shipFuel < telemetry.maxShipFuel && (
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={telemetry.ferrite < 5}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRefuelShip?.();
                  }}
                  title="Craft Ship Fuel (+2L from 5 Ferrite)"
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    telemetry.ferrite >= 5
                      ? 'bg-sky-500/20 hover:bg-sky-500/35 border-sky-400/45 text-sky-200 cursor-pointer'
                      : 'bg-slate-800/70 border-white/10 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Refuel 5F
                </button>
              )}
              <span data-testid="ship-fuel-value" className="font-mono-num text-slate-100">
                {telemetry.shipFuel}/{telemetry.maxShipFuel} L
              </span>
            </div>
          </div>
          <div className="h-2 rounded-sm bg-slate-800 overflow-hidden mb-2">
            <div
              className={`h-full transition-all duration-150 ${
                telemetry.shipFuel <= 0
                  ? 'bg-rose-500'
                  : telemetry.shipFuel <= 2
                    ? 'bg-amber-400'
                    : 'bg-sky-400'
              }`}
              style={{
                width: `${Math.min(100, Math.round((telemetry.shipFuel / Math.max(1, telemetry.maxShipFuel)) * 100))}%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between text-xs mb-1">
            <span
              className={`flex items-center gap-1 font-medium ${
                telemetry.engineStatus === 'critical'
                  ? 'text-rose-400'
                  : telemetry.engineStatus === 'damaged'
                    ? 'text-orange-300'
                    : telemetry.engineStatus === 'sputtering'
                      ? 'text-amber-300'
                      : 'text-teal-300'
              }`}
            >
              <Flame className="w-3 h-3" />
              <span>ENGINES · {telemetry.engineStatusLabel}</span>
            </span>
            <span data-testid="engine-health-value" className="font-mono-num text-slate-100">
              {telemetry.enginePct}%
            </span>
          </div>
          <div className="h-2 rounded-sm bg-slate-800 overflow-hidden mb-2">
            <div
              className={`h-full transition-all duration-150 ${
                telemetry.engineStatus === 'critical'
                  ? 'bg-rose-500'
                  : telemetry.engineStatus === 'damaged'
                    ? 'bg-orange-400'
                    : telemetry.engineStatus === 'sputtering'
                      ? 'bg-amber-400'
                      : 'bg-teal-400'
              }`}
              style={{ width: `${telemetry.enginePct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-amber-300 font-medium">BOOST</span>
            <span className="font-mono-num text-slate-100">{telemetry.boostPct}%</span>
          </div>
          <div className="h-1.5 rounded-sm bg-slate-800 overflow-hidden mb-2.5">
            <div
              className="h-full bg-amber-400 transition-all duration-100"
              style={{ width: `${telemetry.boostPct}%` }}
            />
          </div>

          {/* Explorer Personal Survival: Suit Health, Hunger, Eat [H], and Swimming Oxygen */}
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
              <span className="font-semibold text-slate-200 whitespace-nowrap">
                SUIT HP{' '}
                <strong
                  data-testid="player-health-value"
                  className={`font-mono-num ${telemetry.playerHpPct <= 35 ? 'text-rose-400' : 'text-emerald-300'}`}
                >
                  {telemetry.playerHp}
                </strong>
              </span>
              <span className="font-semibold text-slate-200 whitespace-nowrap">
                HUNGER{' '}
                <strong
                  data-testid="player-hunger-value"
                  className={`font-mono-num ${telemetry.hungerPct <= 25 ? 'text-rose-400' : 'text-amber-300'}`}
                >
                  {telemetry.hungerPct}%
                </strong>
              </span>
              <button
                type="button"
                tabIndex={-1}
                disabled={!canEat}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onEatFood();
                }}
                title="Eat Food Ration (H) — Restores +20 Health & +38% Hunger"
                className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                  canEat
                    ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/45 text-emerald-200 cursor-pointer'
                    : 'bg-slate-800/70 border-white/10 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Utensils className="w-2.5 h-2.5" />
                <span>Eat [H]</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="h-1.5 rounded-sm bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    telemetry.playerHpPct <= 35 ? 'bg-rose-500' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${telemetry.playerHpPct}%` }}
                />
              </div>
              <div className="h-1.5 rounded-sm bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    telemetry.hungerPct <= 25 ? 'bg-rose-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${telemetry.hungerPct}%` }}
                />
              </div>
            </div>

            {showOxygenBar && (
              <div className="mt-2" data-testid="oxygen-meter">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span
                    className={`flex items-center gap-1 font-semibold ${
                      telemetry.isDrowning ? 'text-rose-400' : 'text-sky-300'
                    }`}
                  >
                    <Droplets className="w-3 h-3" />
                    <span>
                      {telemetry.isDrowning
                        ? 'NO OXYGEN · DROWNING!'
                        : telemetry.isSwimming
                          ? 'SWIMMING · OXYGEN'
                          : 'SUIT OXYGEN'}
                    </span>
                  </span>
                  <span className="font-mono-num text-slate-100">{telemetry.oxygenPct}%</span>
                </div>
                <div className="h-1.5 rounded-sm bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      telemetry.isDrowning ? 'bg-rose-500' : 'bg-sky-400'
                    }`}
                    style={{ width: `${telemetry.oxygenPct}%` }}
                  />
                </div>
              </div>
            )}

            {telemetry.isLanded && (
              <div className="mt-2" data-testid="jetpack-meter">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span
                    className={`flex items-center gap-1 font-semibold ${
                      telemetry.jetpackStatus === 'overheated'
                        ? 'text-rose-400'
                        : telemetry.jetpackStatus === 'flying' || telemetry.jetpackStatus === 'booting'
                          ? 'text-amber-300'
                          : 'text-sky-300'
                    }`}
                  >
                    <Rocket className="w-3 h-3" />
                    <span>
                      {telemetry.jetpackStatus === 'overheated'
                        ? 'JETPACK OVERHEATED'
                        : telemetry.jetpackStatus === 'flying' || telemetry.jetpackStatus === 'booting'
                          ? 'JETPACK FLYING'
                          : 'JETPACK [SHIFT]'}
                    </span>
                  </span>
                  <span data-testid="jetpack-status-value" className="font-mono-num text-slate-100">
                    {telemetry.jetpackStatus === 'overheated'
                      ? `${telemetry.jetpackCooldownSec}s CD`
                      : `${telemetry.jetpackFuelSec.toFixed(1)}s`}
                  </span>
                </div>
                <div className="h-1.5 rounded-sm bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      telemetry.jetpackStatus === 'overheated'
                        ? 'bg-rose-500'
                        : telemetry.jetpackFuelSec <= 2.5
                          ? 'bg-amber-400'
                          : 'bg-sky-400'
                    }`}
                    style={{
                      width: `${
                        telemetry.jetpackStatus === 'overheated'
                          ? Math.max(4, Math.round(((20 - telemetry.jetpackCooldownSec) / 20) * 100))
                          : telemetry.jetpackFuelPct
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Permanent Companion Slot (Name & Health) */}
            <div className="mt-2.5 pt-2 border-t border-white/10" data-testid="companion-slot">
              <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                <span className="flex items-center gap-1 font-semibold text-rose-300 shrink-0">
                  <Heart
                    className={`w-3 h-3 ${
                      telemetry.tamedCompanion
                        ? 'text-rose-400 fill-rose-400/50'
                        : 'text-slate-500'
                    }`}
                  />
                  <span>COMPANION</span>
                </span>
                {telemetry.tamedCompanion ? (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono-num text-emerald-300 truncate text-right">
                      <strong data-testid="companion-name">{telemetry.tamedCompanion.name}</strong>{' '}
                      <span data-testid="companion-hp-value" className="text-slate-200">
                        {telemetry.tamedCompanion.hp}/{telemetry.tamedCompanion.maxHp}
                      </span>
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="companion-sit-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onToggleCompanionSit?.();
                      }}
                      title="Tell companion to Sit/Stay or Follow (K)"
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        telemetry.tamedCompanion.sitting
                          ? 'bg-amber-500/25 border-amber-400/50 text-amber-200 hover:bg-amber-500/35'
                          : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-200'
                      }`}
                    >
                      {telemetry.tamedCompanion.sitting ? 'Follow [K]' : 'Sit [K]'}
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-400 font-mono-num truncate">
                    None · Feed ×{FEEDS_TO_TAME} [T]
                  </span>
                )}
              </div>
              <div className="h-1.5 rounded-sm bg-slate-800 overflow-hidden">
                {telemetry.tamedCompanion && (
                  <div
                    className={`h-full transition-all duration-150 ${
                      telemetry.tamedCompanion.hp / telemetry.tamedCompanion.maxHp <= 0.35
                        ? 'bg-rose-500'
                        : 'bg-emerald-400'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (telemetry.tamedCompanion.hp / telemetry.tamedCompanion.maxHp) * 100,
                        ),
                      )}%`,
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* CONTEXTUAL PASSIVE ANIMAL FEED PROMPT & TEMPORARY TRUST STATUS (Centered above Walk Pad) */}
        {((telemetry.trustedFollowersCount > 0 && !telemetry.tamedCompanion) ||
          (telemetry.isLanded && telemetry.feedTargetName)) && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex items-center gap-2">
            {telemetry.trustedFollowersCount > 0 && !telemetry.tamedCompanion && (
              <div
                data-testid="companion-status-badge"
                className="px-3 py-1.5 rounded-lg border border-emerald-400/45 text-emerald-200 text-xs font-medium flex items-center gap-1.5 shadow-xl whitespace-nowrap"
                style={{ backgroundColor: 'rgba(6, 20, 22, 0.9)' }}
              >
                <Heart className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/35" />
                <span>Trusted Following</span>
                <span className="font-mono-num text-emerald-300">
                  {telemetry.trustedFollowerTimerSec}s
                </span>
              </div>
            )}

            {telemetry.isLanded && telemetry.feedTargetName && (
              <button
                type="button"
                tabIndex={-1}
                disabled={telemetry.food <= 0}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onFeedAnimal();
                }}
                aria-label={`Feed ${telemetry.feedTargetName} (T)`}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 shadow-xl whitespace-nowrap transition-colors ${
                  telemetry.food > 0
                    ? 'border-rose-400/50 text-rose-100 hover:bg-rose-950/90 cursor-pointer'
                    : 'border-white/15 text-slate-400 cursor-not-allowed'
                }`}
                style={{
                  backgroundColor:
                    telemetry.food > 0 ? 'rgba(28, 12, 24, 0.9)' : 'rgba(15, 23, 42, 0.88)',
                }}
              >
                <Heart className="w-3.5 h-3.5 text-rose-400" />
                <span>
                  {telemetry.feedTargetTamed
                    ? `Heal ${telemetry.feedTargetName} [T]`
                    : `Feed ${telemetry.feedTargetName} [T]`}
                </span>
                <span className="text-[10px] font-mono-num opacity-85">
                  {telemetry.food <= 0
                    ? 'No Food'
                    : telemetry.feedTargetTamed
                      ? '+25 HP · 1 Food'
                      : `${telemetry.feedTargetFeedCount}/${FEEDS_TO_TAME} Tame · ${telemetry.feedTargetDistM ?? 0}m`}
                </span>
              </button>
            )}
          </div>
        )}

        {/* HABITATION POD ENTRY / EXIT PROMPT */}
        {telemetry.isLanded && (telemetry.nearHabPod || telemetry.insideHabPod) && (
          <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hab-pod-toggle-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleHabPod?.();
              }}
              aria-label={telemetry.insideHabPod ? 'Exit Habitation Pod (E)' : 'Enter Habitation Pod (E)'}
              className="px-4 py-2 rounded-xl border border-sky-400/60 text-sky-100 text-xs font-bold flex items-center gap-2 shadow-2xl cursor-pointer hover:bg-sky-950/80 transition-colors"
              style={{ backgroundColor: 'rgba(8, 47, 73, 0.94)' }}
            >
              <Home className="w-4 h-4 text-sky-400" />
              <span>
                {telemetry.insideHabPod
                  ? 'Inside Habitation Pod (Movement Locked) — Press [E] to Exit'
                  : 'Enter Habitation Pod [E] (Shelter & Oxygen)'}
              </span>
            </button>
          </div>
        )}

        {/* BEGINNER-FRIENDLY VIRTUAL CONTROL PAD (Non-overlapping Center Slot) */}
        {telemetry.insideHabPod ? (
          <div
            data-testid="pod-movement-lock-banner"
            className="pointer-events-auto hidden lg:flex items-center gap-2 px-3.5 py-2 rounded-xl border border-sky-400/40 text-xs text-sky-200 shadow-2xl shrink-0 mx-auto"
            style={{ backgroundColor: 'rgba(8, 22, 42, 0.92)' }}
          >
            <Home className="w-3.5 h-3.5 text-sky-400" />
            <span>Movement Locked Inside Habitation Pod — Press [E] to Exit</span>
          </div>
        ) : (
        <div
          className="pointer-events-auto hidden lg:flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-white/20 shadow-2xl shrink-0 mx-auto"
          style={{ backgroundColor: 'rgba(8, 13, 25, 0.9)' }}
        >
          <span className="text-[10px] text-cyan-300 font-mono-num uppercase tracking-wider px-1">
            {telemetry.isLanded ? 'Walk:' : 'Fly:'}
          </span>
          <button
            type="button"
            onMouseDown={() => simulateKeyDown('KeyA')}
            onMouseUp={() => simulateKeyUp('KeyA')}
            onTouchStart={() => simulateKeyDown('KeyA')}
            onTouchEnd={() => simulateKeyUp('KeyA')}
            className="px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-white/10 flex items-center gap-1 cursor-pointer select-none"
            title="Left (A / Left Arrow)"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-sky-400" />
            <span>A/←</span>
          </button>

          <button
            type="button"
            onMouseDown={() => simulateKeyDown('KeyW')}
            onMouseUp={() => simulateKeyUp('KeyW')}
            onTouchStart={() => simulateKeyDown('KeyW')}
            onTouchEnd={() => simulateKeyUp('KeyW')}
            className="px-2 py-1.5 rounded bg-cyan-950/80 hover:bg-cyan-900 text-cyan-200 text-xs font-medium border border-cyan-400/35 flex items-center gap-1 cursor-pointer select-none"
            title={telemetry.isLanded ? 'Forward (W / Up Arrow)' : 'Up (W / Up Arrow)'}
          >
            <ArrowUp className="w-3.5 h-3.5 text-cyan-300" />
            <span>{telemetry.isLanded ? 'Fwd' : 'Up'}</span>
          </button>

          <button
            type="button"
            onMouseDown={() => simulateKeyDown('KeyS')}
            onMouseUp={() => simulateKeyUp('KeyS')}
            onTouchStart={() => simulateKeyDown('KeyS')}
            onTouchEnd={() => simulateKeyUp('KeyS')}
            className="px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-white/10 flex items-center gap-1 cursor-pointer select-none"
            title={telemetry.isLanded ? 'Back (S / Down Arrow)' : 'Down (S / Down Arrow)'}
          >
            <ArrowDown className="w-3.5 h-3.5 text-sky-400" />
            <span>{telemetry.isLanded ? 'Back' : 'Down'}</span>
          </button>

          <button
            type="button"
            onMouseDown={() => simulateKeyDown('KeyD')}
            onMouseUp={() => simulateKeyUp('KeyD')}
            onTouchStart={() => simulateKeyDown('KeyD')}
            onTouchEnd={() => simulateKeyUp('KeyD')}
            className="px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-white/10 flex items-center gap-1 cursor-pointer select-none"
            title="Right (D / Right Arrow)"
          >
            <span>D/→</span>
            <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
          </button>

          <button
            type="button"
            onMouseDown={() => simulateKeyDown('KeyB')}
            onMouseUp={() => simulateKeyUp('KeyB')}
            onTouchStart={() => simulateKeyDown('KeyB')}
            onTouchEnd={() => simulateKeyUp('KeyB')}
            className="px-2 py-1.5 rounded bg-amber-950/80 hover:bg-amber-900 text-amber-200 text-xs font-medium border border-amber-400/35 flex items-center gap-1 cursor-pointer select-none"
            title="Boost (B)"
          >
            <FastForward className="w-3.5 h-3.5 text-amber-400" />
            <span>Boost [B]</span>
          </button>

          {telemetry.isLanded && (
            <>
              <button
                type="button"
                data-testid="jetpack-fly-btn"
                disabled={telemetry.jetpackStatus === 'overheated'}
                onMouseDown={() => simulateKeyDown('ShiftLeft')}
                onMouseUp={() => simulateKeyUp('ShiftLeft')}
                onMouseLeave={() => simulateKeyUp('ShiftLeft')}
                onTouchStart={() => simulateKeyDown('ShiftLeft')}
                onTouchEnd={() => simulateKeyUp('ShiftLeft')}
                onTouchCancel={() => simulateKeyUp('ShiftLeft')}
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center gap-1 select-none transition-colors ${
                  telemetry.jetpackStatus === 'overheated'
                    ? 'bg-rose-950/70 text-rose-300 border-rose-500/40 cursor-not-allowed'
                    : telemetry.jetpackStatus === 'flying' || telemetry.jetpackStatus === 'booting'
                      ? 'bg-sky-500 text-slate-950 border-sky-300 cursor-pointer'
                      : 'bg-sky-950/85 hover:bg-sky-900 text-sky-200 border-sky-400/40 cursor-pointer'
                }`}
                title="Boot Jetpack & Fly (Hold Shift · 10s burn, 20s overheat recharge)"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>
                  {telemetry.jetpackStatus === 'overheated'
                    ? `Overheat ${telemetry.jetpackCooldownSec}s`
                    : 'Jetpack [Shift]'}
                </span>
              </button>

              <button
                type="button"
                data-testid="pickaxe-mine-btn"
                onMouseDown={() => simulateKeyDown('KeyQ')}
                onMouseUp={() => simulateKeyUp('KeyQ')}
                onMouseLeave={() => simulateKeyUp('KeyQ')}
                onTouchStart={() => simulateKeyDown('KeyQ')}
                onTouchEnd={() => simulateKeyUp('KeyQ')}
                onTouchCancel={() => simulateKeyUp('KeyQ')}
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center gap-1 cursor-pointer select-none transition-colors ${
                  telemetry.isPickaxeSwinging
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-cyan-950/85 hover:bg-cyan-900 text-cyan-200 border-cyan-400/40'
                }`}
                title={`Swing ${telemetry.pickaxeName} to Mine Crystals or Strike Fauna (Q)`}
              >
                <Pickaxe className="w-3.5 h-3.5" />
                <span>Mine [Q]</span>
              </button>
            </>
          )}
        </div>
        )}

        {/* Bottom-Right Resource Inventory */}
        <div
          className="px-4 py-3 rounded-lg border border-white/15 grid grid-cols-3 sm:grid-cols-5 gap-x-4 gap-y-1.5 shrink-0"
          style={{ backgroundColor: 'rgba(8, 13, 25, 0.84)' }}
        >
          <div>
            <div className="text-[10px] text-slate-400">UNITS</div>
            <div className="font-mono-num font-semibold text-sm text-amber-300">
              {telemetry.credits.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">FERRITE</div>
            <div data-testid="ferrite-count-value" className="font-mono-num font-semibold text-sm text-slate-100">
              {telemetry.ferrite}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">TRITIUM</div>
            <div className="font-mono-num font-semibold text-sm text-cyan-300">
              {telemetry.tritium}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">QUANTUM</div>
            <div className="font-mono-num font-semibold text-sm text-violet-300">
              {telemetry.quantum}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">COPPER</div>
            <div data-testid="copper-count-value" className="font-mono-num font-semibold text-sm text-orange-300">
              {telemetry.copper}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">GOLD</div>
            <div data-testid="gold-count-value" className="font-mono-num font-semibold text-sm text-yellow-300">
              {telemetry.gold}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">URANIUM</div>
            <div data-testid="uranium-count-value" className="font-mono-num font-semibold text-sm text-lime-300">
              {telemetry.uranium}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">WOOD</div>
            <div data-testid="wood-count-value" className="font-mono-num font-semibold text-sm text-amber-400">
              {telemetry.wood}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">FOOD</div>
            <div data-testid="food-count-value" className="font-mono-num font-semibold text-sm text-emerald-300">
              {telemetry.food}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
