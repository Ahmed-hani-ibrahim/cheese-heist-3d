import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Hud } from './components/Hud';
import {
  GameOverOverlay,
  HowToPlayOverlay,
  LevelCompleteOverlay,
  LevelSelectOverlay,
  LoadingScreen,
  MainMenuOverlay,
  PauseOverlay,
  SettingsOverlay,
  WebGLErrorScreen,
} from './components/Overlays';
import { TouchControls } from './components/TouchControls';
import { buildHudSnapshot, createSimulationState } from './game/engine';
import { getLevelById, getNextLevelId, LEVELS } from './game/levels';
import { calculateStars } from './game/scoring';
import {
  createDefaultSaveData,
  loadSaveData,
  persistSaveData,
  recordLevelCompletion,
} from './game/storage';
import type {
  GameEvent,
  GameSettings,
  HudSnapshot,
  InputState,
  LevelId,
  RunSummary,
  SaveData,
  ScreenState,
  SimulationState,
} from './game/types';
import { SoundEngine } from './render/audio';
import { GameCanvas } from './render/GameCanvas';
import { detectWebGLAvailability } from './render/webgl';

const INITIAL_INPUT: InputState = {
  moveX: 0,
  moveZ: 0,
  sprint: false,
  jumpPressed: false,
  jumpHeld: false,
};

function getInitialAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const webglInfo = useMemo(() => detectWebGLAvailability(), []);
  const initialSave = useMemo(() => loadSaveData(), []);

  const [save, setSave] = useState<SaveData>(initialSave);
  const [levelId, setLevelId] = useState<LevelId>(() => {
    // Pick highest unlocked incomplete level or Kitchen
    const next = LEVELS.find((l) => initialSave.levels[l.id].unlocked && !initialSave.levels[l.id].completed);
    return next ? next.id : LEVELS[0].id;
  });
  const [screen, setScreen] = useState<ScreenState>(() =>
    webglInfo.available ? 'loading' : 'webglError'
  );
  const [previousScreen, setPreviousScreen] = useState<ScreenState>('menu');
  const [contextLost, setContextLost] = useState(false);
  const [muted, setMuted] = useState(false);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);

  const activeLevel = useMemo(() => getLevelById(levelId), [levelId]);
  const simRef = useRef<SimulationState>(createSimulationState(activeLevel));
  const inputRef = useRef<InputState>({ ...INITIAL_INPUT });
  const keysRef = useRef<Set<string>>(new Set());
  const soundRef = useRef<SoundEngine | null>(null);
  const autostartDoneRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(simRef.current));

  // Lazily initialize Web Audio sound engine once
  useEffect(() => {
    const engine = new SoundEngine();
    engine.setVolumes(initialSave.settings.musicVolume, initialSave.settings.sfxVolume);
    soundRef.current = engine;
    return () => {
      engine.dispose();
      soundRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply volume & mute state
  useEffect(() => {
    const engine = soundRef.current;
    if (!engine) return;
    engine.setVolumes(
      muted ? 0 : save.settings.musicVolume,
      muted ? 0 : save.settings.sfxVolume
    );
    engine.setPaused(screen === 'paused');
  }, [muted, save.settings.musicVolume, save.settings.sfxVolume, screen]);

  // Mirror screen state & reduceMotion preference to document.body for CSS & test automation
  useEffect(() => {
    const mappedState =
      screen === 'playing'
        ? 'playing'
        : screen === 'paused'
          ? 'paused'
          : screen === 'levelComplete' || screen === 'gameOver'
            ? 'gameover'
            : 'title';
    document.body.dataset.state = mappedState;
    document.body.dataset.reduceMotion = save.settings.reduceMotion ? 'true' : 'false';
  }, [screen, save.settings.reduceMotion]);

  const clearInputs = useCallback(() => {
    keysRef.current.clear();
    inputRef.current.moveX = 0;
    inputRef.current.moveZ = 0;
    inputRef.current.sprint = false;
    inputRef.current.jumpPressed = false;
    inputRef.current.jumpHeld = false;
  }, []);

  const syncKeyboardInput = useCallback(() => {
    const keys = keysRef.current;
    let mx = 0;
    let mz = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
    inputRef.current.moveX = mx;
    inputRef.current.moveZ = mz;
    inputRef.current.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }, []);

  const startLevel = useCallback(
    (targetId: LevelId) => {
      const targetLevel = getLevelById(targetId);
      setLevelId(targetId);
      simRef.current = createSimulationState(targetLevel);
      clearInputs();
      setRunSummary(null);
      setHud(buildHudSnapshot(simRef.current));
      setScreen('playing');
      soundRef.current?.unlock();
      soundRef.current?.startMusic();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [clearInputs]
  );

  const returnToMenu = useCallback(() => {
    clearInputs();
    soundRef.current?.stopMusic();
    setRunSummary(null);
    simRef.current = createSimulationState(getLevelById(levelId));
    setHud(buildHudSnapshot(simRef.current));
    setPreviousScreen('menu');
    setScreen('menu');
  }, [clearInputs, levelId]);

  // Canvas ready callback — advances out of loading screen (or straight to gameplay with ?autostart=1)
  const handleCanvasReady = useCallback(() => {
    if (!webglInfo.available) return;
    if (!autostartDoneRef.current) {
      autostartDoneRef.current = true;
      if (getInitialAutostart()) {
        startLevel(levelId);
      } else {
        setScreen((curr) => (curr === 'loading' ? 'menu' : curr));
      }
    }
  }, [webglInfo.available, startLevel, levelId]);

  const handleGameEvent = useCallback((ev: GameEvent) => {
    soundRef.current?.playGameEvent(ev.type);
  }, []);

  const handlePhaseChange = useCallback(
    (phase: 'won' | 'lost') => {
      const sim = simRef.current;
      clearInputs();
      if (phase === 'won') {
        const stars = calculateStars(sim.elapsed, sim.spottedCount, sim.level.stars);
        setSave((prev) => {
          const result = recordLevelCompletion(
            prev,
            sim.level.id,
            stars,
            sim.elapsed,
            sim.spottedCount
          );
          persistSaveData(result.save);
          setRunSummary({
            levelId: sim.level.id,
            levelIndex: sim.level.index,
            won: true,
            stars,
            time: sim.elapsed,
            spottedCount: sim.spottedCount,
            cheeseCollected: sim.cheeseCollected,
            cheeseTotal: sim.cheeseTotal,
            livesLeft: sim.lives,
            isNewBestTime: result.isNewBestTime,
            isNewBestStars: result.isNewBestStars,
            damageSource: null,
            unlockedNextLevel: result.unlockedNextLevel,
          });
          return result.save;
        });
        setScreen('levelComplete');
      } else {
        setRunSummary({
          levelId: sim.level.id,
          levelIndex: sim.level.index,
          won: false,
          stars: 0,
          time: sim.elapsed,
          spottedCount: sim.spottedCount,
          cheeseCollected: sim.cheeseCollected,
          cheeseTotal: sim.cheeseTotal,
          livesLeft: 0,
          isNewBestTime: false,
          isNewBestStars: false,
          damageSource: sim.damageSource,
          unlockedNextLevel: false,
        });
        setScreen('gameOver');
      }
    },
    [clearInputs]
  );

  const handleSettingsChange = useCallback((nextSettings: GameSettings) => {
    setSave((prev) => {
      const updated = { ...prev, settings: nextSettings };
      persistSaveData(updated);
      return updated;
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    setSave((prev) => {
      const fresh = createDefaultSaveData();
      const updated = { ...fresh, settings: prev.settings };
      persistSaveData(updated);
      return updated;
    });
    setLevelId(LEVELS[0].id);
  }, []);

  // Keyboard listener (WASD, Arrows, Shift, Space, Esc, P, M, Enter on menu)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (code === 'KeyM' && !e.repeat) {
        setMuted((m) => !m);
        return;
      }

      if (screen === 'menu' && (code === 'Enter' || code === 'Space') && !e.repeat) {
        // Don't hijack focused secondary buttons
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
        startLevel(levelId);
        return;
      }

      if (
        (screen === 'howToPlay' || screen === 'levelSelect' || screen === 'settings') &&
        code === 'Escape' &&
        !e.repeat
      ) {
        setScreen(previousScreen);
        return;
      }

      if (screen === 'paused' && (code === 'Escape' || code === 'KeyP') && !e.repeat) {
        clearInputs();
        setScreen('playing');
        return;
      }

      if (screen === 'playing') {
        if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
          clearInputs();
          setScreen('paused');
          return;
        }
        keysRef.current.add(code);
        syncKeyboardInput();
        if (code === 'Space' && !e.repeat) {
          inputRef.current.jumpPressed = true;
          inputRef.current.jumpHeld = true;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      syncKeyboardInput();
      if (e.code === 'Space') {
        inputRef.current.jumpHeld = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [screen, previousScreen, levelId, startLevel, clearInputs, syncKeyboardInput]);

  // Auto-pause when tab loses visibility (and release keys on blur so inputs never stick)
  useEffect(() => {
    const onVisibility = () => {
      clearInputs();
      if (document.hidden && screen === 'playing') {
        setScreen('paused');
      }
    };
    const onBlur = () => {
      clearInputs();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
    };
  }, [screen, clearInputs]);

  if (!webglInfo.available || screen === 'webglError') {
    return (
      <WebGLErrorScreen
        contextLost={contextLost}
        onReload={() => window.location.reload()}
      />
    );
  }

  const nextLevelId = getNextLevelId(levelId);

  return (
    <main className="relative w-full h-full overflow-hidden">
      {/* Live 3D React Three Fiber Canvas */}
      <GameCanvas
        level={activeLevel}
        simRef={simRef}
        inputRef={inputRef}
        screen={screen}
        graphicsQuality={save.settings.graphicsQuality}
        reduceMotion={save.settings.reduceMotion}
        isSoftwareGl={webglInfo.isSoftwareGl}
        onHudUpdate={setHud}
        onGameEvent={handleGameEvent}
        onPhaseChange={handlePhaseChange}
        onReady={handleCanvasReady}
        onContextLost={() => {
          setContextLost(true);
          setScreen('webglError');
        }}
        onContextRestored={() => {
          setContextLost(false);
          setScreen('menu');
        }}
      />

      {screen === 'loading' && <LoadingScreen />}

      {screen === 'menu' && (
        <MainMenuOverlay
          continueLevelName={activeLevel.name}
          onPlay={() => {
            soundRef.current?.playUiClick();
            startLevel(levelId);
          }}
          onOpenLevelSelect={() => {
            soundRef.current?.playUiClick();
            setPreviousScreen('menu');
            setScreen('levelSelect');
          }}
          onOpenHowToPlay={() => {
            soundRef.current?.playUiClick();
            setPreviousScreen('menu');
            setScreen('howToPlay');
          }}
          onOpenSettings={() => {
            soundRef.current?.playUiClick();
            setPreviousScreen('menu');
            setScreen('settings');
          }}
        />
      )}

      {screen === 'howToPlay' && (
        <HowToPlayOverlay
          onClose={() => {
            soundRef.current?.playUiClick();
            setScreen(previousScreen);
          }}
        />
      )}

      {screen === 'levelSelect' && (
        <LevelSelectOverlay
          save={save}
          onSelect={(id) => {
            soundRef.current?.playUiClick();
            startLevel(id);
          }}
          onClose={() => {
            soundRef.current?.playUiClick();
            setScreen(previousScreen);
          }}
        />
      )}

      {screen === 'settings' && (
        <SettingsOverlay
          settings={save.settings}
          onChange={handleSettingsChange}
          onResetProgress={handleResetProgress}
          onClose={() => {
            soundRef.current?.playUiClick();
            setScreen(previousScreen);
          }}
        />
      )}

      {screen === 'playing' && (
        <>
          <Hud
            hud={hud}
            levelName={activeLevel.name}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onPause={() => {
              soundRef.current?.playUiClick();
              clearInputs();
              setScreen('paused');
            }}
          />
          <TouchControls inputRef={inputRef} active={screen === 'playing'} />
        </>
      )}

      {screen === 'paused' && (
        <PauseOverlay
          levelName={activeLevel.name}
          onResume={() => {
            soundRef.current?.playUiClick();
            clearInputs();
            setScreen('playing');
          }}
          onRestart={() => {
            soundRef.current?.playUiClick();
            startLevel(levelId);
          }}
          onSettings={() => {
            soundRef.current?.playUiClick();
            setPreviousScreen('paused');
            setScreen('settings');
          }}
          onLevelSelect={() => {
            soundRef.current?.playUiClick();
            setPreviousScreen('paused');
            setScreen('levelSelect');
          }}
          onMainMenu={() => {
            soundRef.current?.playUiClick();
            returnToMenu();
          }}
        />
      )}

      {screen === 'levelComplete' && runSummary && (
        <LevelCompleteOverlay
          summary={runSummary}
          levelName={activeLevel.name}
          hasNextLevel={nextLevelId !== null}
          onNextLevel={() => {
            soundRef.current?.playUiClick();
            if (nextLevelId) startLevel(nextLevelId);
          }}
          onReplay={() => {
            soundRef.current?.playUiClick();
            startLevel(levelId);
          }}
          onLevelSelect={() => {
            soundRef.current?.playUiClick();
            setPreviousScreen('menu');
            setScreen('levelSelect');
          }}
        />
      )}

      {screen === 'gameOver' && runSummary && (
        <GameOverOverlay
          summary={runSummary}
          levelName={activeLevel.name}
          onRetry={() => {
            soundRef.current?.playUiClick();
            startLevel(levelId);
          }}
          onLevelSelect={() => {
            soundRef.current?.playUiClick();
            setPreviousScreen('menu');
            setScreen('levelSelect');
          }}
          onMainMenu={() => {
            soundRef.current?.playUiClick();
            returnToMenu();
          }}
        />
      )}
    </main>
  );
}
