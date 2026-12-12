/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CodexModal } from './components/CodexModal';
import { FlightHud } from './components/FlightHud';
import { HangarDock } from './components/HangarDock';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './engine/audio';
import { GalaxyEngine, HudTelemetry } from './engine/GalaxyEngine';
import {
  CodexState,
  getCodexSummaryCounts,
  loadSavedCodex,
  recordCreatureDiscovery,
  recordPlanetDiscovery,
  recordResourceDiscovery,
  saveCodex,
} from './game/codex';
import { generatePlanet, PLANET_SURFACE_RADIUS, PlanetSpec } from './game/galaxy';
import {
  loadSavedShipConfig,
  saveShipConfig,
  ShipCustomization,
} from './game/shipConfig';

type ScreenState = 'title' | 'playing' | 'hangar' | 'paused' | 'gameover';

const INITIAL_TELEMETRY: HudTelemetry = {
  speedKph: 252,
  altitudeM: 16,
  inSpace: false,
  flightPhase: 'planet',
  transitTargetName: null,
  transitTargetBiome: null,
  transitDistanceKm: 0,
  transitProgressPct: 0,
  transitBearingDeg: 0,
  isLanded: false,
  shipFuel: 10,
  maxShipFuel: 10,
  shipFuelNextDrainSec: 180,
  hullPct: 100,
  hullHp: 100,
  maxHullHp: 100,
  miniShieldHp: 25,
  maxMiniShieldHp: 25,
  miniShieldRechargeSec: 0,
  miniShieldRecharging: false,
  miniShieldAbsorbingWeather: false,
  enginePct: 100,
  engineStatus: 'nominal',
  engineStatusLabel: 'NOMINAL',
  boostPct: 100,
  playerHp: 100,
  maxPlayerHp: 100,
  playerHpPct: 100,
  hungerPct: 100,
  oxygenPct: 100,
  food: 2,
  isSwimming: false,
  isDrowning: false,
  feedTargetName: null,
  feedTargetDistM: null,
  feedTargetFeedCount: 0,
  feedTargetTamed: false,
  trustedFollowersCount: 0,
  trustedFollowerTimerSec: 0,
  tamedCompanion: null,
  timePhase: 'Day',
  timeNorm: 0.42,
  sunElevation: 0.87,
  clockText: '10:00',
  credits: 250,
  ferrite: 12,
  tritium: 8,
  quantum: 0,
  copper: 0,
  gold: 0,
  uranium: 0,
  wood: 0,
  craftedUpgrades: [],
  pickaxeTier: 1,
  pickaxeName: 'Alloy Pickaxe',
  isPickaxeSwinging: false,
  scannedCount: 0,
  totalLandmarks: 48,
  targetName: null,
  targetType: null,
  isMining: false,
  isBoosting: false,
  isCriticalDescent: false,
  jetpackStatus: 'ready',
  jetpackFuelPct: 100,
  jetpackFuelSec: 10,
  jetpackCooldownSec: 0,
  explorerAirAltM: 0,
  scanCooldownPct: 100,
  weather: 'clear',
  weatherLabel: 'Clear Skies',
  acidRainProtected: false,
  protectionDomeRemainingSec: null,
  planetStructuresCount: 0,
  planetStructures: [],
  planetTeleporters: [],
  borderDistanceM: PLANET_SURFACE_RADIUS - 22,
  insideHabPod: false,
  insideHabPodName: null,
  nearHabPod: false,
  minimap: {
    planetRadius: PLANET_SURFACE_RADIUS,
    playerX: 0,
    playerZ: 22,
    playerYaw: 0,
    shipX: 0,
    shipZ: 22,
    monoliths: [],
    crystals: [],
    creatures: [],
    structures: [],
    alienCities: [],
  },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GalaxyEngine | null>(null);

  const [currentPlanet, setCurrentPlanet] = useState<PlanetSpec>(() =>
    generatePlanet('BOB-EUCLID-1', 0, 0, 0),
  );
  const [shipConfig, setShipConfig] = useState<ShipCustomization>(() =>
    loadSavedShipConfig(),
  );
  const [codex, setCodex] = useState<CodexState>(() => loadSavedCodex());

  const [screen, setScreen] = useState<ScreenState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });
  const [codexOpen, setCodexOpen] = useState(false);
  const [buildMenuOpen, setBuildMenuOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [telemetry, setTelemetry] = useState<HudTelemetry>(INITIAL_TELEMETRY);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'info' | 'discovery' | 'warning';
  } | null>(null);
  const [gameOverStats, setGameOverStats] = useState<{
    cause: 'player_death' | 'ship_destroyed' | 'critical_crash';
    title: string;
    description: string;
    credits: number;
    scannedCount: number;
    planetsVisited: number;
  }>({
    cause: 'ship_destroyed',
    title: 'Starship Destroyed',
    description: 'All inventory, units, crafted upgrades, and companions were lost and stats reset.',
    credits: 0,
    scannedCount: 0,
    planetsVisited: 1,
  });

  const toastTimerRef = useRef<number | null>(null);
  const screenRef = useRef<ScreenState>(screen);
  const codexOpenRef = useRef<boolean>(codexOpen);
  screenRef.current = screen;
  codexOpenRef.current = codexOpen;

  const showToast = useCallback(
    (message: string, tone: 'info' | 'discovery' | 'warning' = 'info') => {
      setToast({ message, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    [],
  );

  const updateCodex = useCallback((updater: (prev: CodexState) => CodexState) => {
    setCodex((prev) => {
      const next = updater(prev);
      saveCodex(next);
      return next;
    });
  }, []);

  // Sync document.body.dataset.state with the game state machine
  useEffect(() => {
    if (screen === 'title') document.body.dataset.state = 'title';
    else if (screen === 'gameover') document.body.dataset.state = 'gameover';
    else if (screen === 'paused' || codexOpen) document.body.dataset.state = 'paused';
    else document.body.dataset.state = 'playing';
  }, [screen, codexOpen]);

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GalaxyEngine(mount, currentPlanet, shipConfig, {
      onTelemetry: (t) => setTelemetry(t),
      onEventToast: (msg, tone) => showToast(msg, tone),
      onGameOver: (stats) => {
        setGameOverStats(stats);
        setCodexOpen(false);
        setBuildMenuOpen(false);
        setScreen('gameover');
      },
      onPlanetChanged: (planet) => {
        setCurrentPlanet(planet);
      },
      onDiscoverPlanet: (planet) => {
        updateCodex((prev) => recordPlanetDiscovery(prev, planet));
      },
      onDiscoverCreature: (species, planet) => {
        updateCodex((prev) => recordCreatureDiscovery(prev, species, planet));
      },
      onDiscoverResource: (id, amount) => {
        updateCodex((prev) => recordResourceDiscovery(prev, id, amount));
      },
    });
    engineRef.current = engine;

    if (screenRef.current === 'playing') {
      engine.setMode('playing');
    } else {
      engine.setMode('title');
    }

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mount once so UI updates never tear down WebGL context
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick(620);
    setCodexOpen(false);
    setScreen('playing');
    document.body.dataset.state = 'playing';
    engineRef.current?.setMode('playing');
  }, []);

  const openHangar = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick(520);
    setCodexOpen(false);
    setBuildMenuOpen(false);
    setScreen('hangar');
    engineRef.current?.setMode('hangar');
  }, []);

  const closeHangar = useCallback(() => {
    soundEngine.playUiClick(580);
    setScreen('playing');
    engineRef.current?.setMode('playing');
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (!next) soundEngine.playUiClick(600);
      return next;
    });
  }, []);

  const handlePause = useCallback(() => {
    soundEngine.playUiClick(440);
    setCodexOpen(false);
    setBuildMenuOpen(false);
    setScreen('paused');
    engineRef.current?.setMode('paused');
  }, []);

  const handleResume = useCallback(() => {
    soundEngine.playUiClick(560);
    setCodexOpen(false);
    setScreen('playing');
    engineRef.current?.setMode('playing');
  }, []);

  const handleRestart = useCallback(() => {
    soundEngine.playUiClick(600);
    const wasDead = screenRef.current === 'gameover';
    setCodexOpen(false);
    setBuildMenuOpen(false);
    engineRef.current?.restartExpedition(wasDead);
    setScreen('playing');
    engineRef.current?.setMode('playing');
  }, []);

  const handleReturnTitle = useCallback(() => {
    soundEngine.playUiClick(420);
    const wasDead = screenRef.current === 'gameover';
    setCodexOpen(false);
    setBuildMenuOpen(false);
    engineRef.current?.restartExpedition(wasDead);
    setScreen('title');
    engineRef.current?.setMode('title');
  }, []);

  const handleShipConfigChange = useCallback((next: ShipCustomization) => {
    setShipConfig(next);
    saveShipConfig(next);
    engineRef.current?.rebuildShip(next);
    soundEngine.playUiClick(660);
  }, []);

  // Global keyboard shortcuts for Title / Playing / Modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        return;
      }

      if (screenRef.current === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (codexOpenRef.current) {
          setCodexOpen(false);
        } else if (screenRef.current === 'hangar') {
          closeHangar();
        } else if (screenRef.current === 'playing') {
          handlePause();
        } else if (screenRef.current === 'paused') {
          handleResume();
        }
        return;
      }

      if (e.code === 'KeyG' && screenRef.current === 'playing') {
        e.preventDefault();
        setBuildMenuOpen((prev) => !prev);
        return;
      }

      if (e.code === 'KeyC' && (screenRef.current === 'playing' || screenRef.current === 'hangar')) {
        e.preventDefault();
        if (screenRef.current === 'hangar') closeHangar();
        else openHangar();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeHangar, handlePause, handleResume, openHangar, startGame]);

  const codexCounts = getCodexSummaryCounts(codex);
  const codexSummary = `${codexCounts.discoveredBiomes}/${codexCounts.totalBiomes} Biomes · ${codexCounts.discoveredCreatures} Fauna`;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#070b14]">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        data-testid="galaxy-canvas-mount"
        className="absolute inset-0 w-full h-full"
      />

      {screen === 'title' && (
        <TitleScreen
          currentPlanet={currentPlanet}
          shipName={shipConfig.shipName}
          onStart={startGame}
          onOpenHangar={openHangar}
        />
      )}

      {screen === 'playing' && (
        <FlightHud
          planet={currentPlanet}
          telemetry={telemetry}
          muted={muted}
          buildMenuOpen={buildMenuOpen}
          toast={toast}
          onPulseScan={() => engineRef.current?.triggerPulseScan()}
          onOpenHangar={openHangar}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onToggleLanding={() => engineRef.current?.toggleLanding()}
          onToggleBuildMenu={() => setBuildMenuOpen((prev) => !prev)}
          onBuildStructure={(type) => {
            engineRef.current?.buildStructure(type);
          }}
          onDeleteStructure={(id) => {
            engineRef.current?.deleteStructure(id);
          }}
          onCraftItem={(id) => {
            engineRef.current?.craftItem(id);
          }}
          onRepairShip={() => {
            engineRef.current?.triggerFieldRepair();
          }}
          onEatFood={() => {
            engineRef.current?.consumeFood();
          }}
          onFeedAnimal={() => {
            engineRef.current?.feedNearestPassiveCreature();
          }}
          onToggleHabPod={() => {
            engineRef.current?.toggleHabPodEntry();
          }}
          onRefuelShip={() => {
            engineRef.current?.refuelShip();
          }}
          onToggleCompanionSit={() => {
            engineRef.current?.toggleCompanionSit();
          }}
          onTeleportToPlanet={(planetSeedCode, structureId) => {
            engineRef.current?.teleportToPlanet(planetSeedCode, structureId);
          }}
        />
      )}

      {screen === 'hangar' && (
        <HangarDock
          config={shipConfig}
          onChange={handleShipConfigChange}
          onExitHangar={closeHangar}
        />
      )}

      {(screen === 'paused' || screen === 'gameover') && !codexOpen && (
        <StatusModal
          variant={screen === 'gameover' ? 'gameover' : 'paused'}
          deathTitle={screen === 'gameover' ? gameOverStats.title : undefined}
          deathDescription={screen === 'gameover' ? gameOverStats.description : undefined}
          credits={screen === 'gameover' ? gameOverStats.credits : telemetry.credits}
          scannedCount={
            screen === 'gameover' ? gameOverStats.scannedCount : telemetry.scannedCount
          }
          planetsVisited={gameOverStats.planetsVisited}
          codexSummary={codexSummary}
          onOpenCodex={
            screen === 'paused'
              ? () => {
                  soundEngine.playUiClick(580);
                  setCodexOpen(true);
                }
              : undefined
          }
          onResume={screen === 'paused' ? handleResume : undefined}
          onRestart={handleRestart}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {codexOpen && (
        <CodexModal
          codex={codex}
          onClose={() => {
            soundEngine.playUiClick(460);
            setCodexOpen(false);
          }}
        />
      )}
    </main>
  );
}
