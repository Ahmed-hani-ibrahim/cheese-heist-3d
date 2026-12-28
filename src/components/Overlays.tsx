import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  EyeOff,
  Lock,
  Play,
  RotateCcw,
  Settings,
  Volume2,
} from 'lucide-react';
import { LEVELS } from '../game/levels';
import { formatTime, formatTimeDetailed } from '../game/scoring';
import type {
  GameSettings,
  GraphicsQuality,
  LevelId,
  RunSummary,
  SaveData,
} from '../game/types';
import { CheeseIcon, HeartIcon, MouseHoleIcon, StarIcon, TitleLockup } from './Icons';

const CARD_STYLE: React.CSSProperties = {
  backgroundColor: 'rgba(22, 17, 24, 0.92)',
  borderColor: 'rgba(244, 234, 213, 0.2)',
  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
};

export function LoadingScreen() {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 px-6"
      style={{ backgroundColor: '#14121d' }}
      role="status"
      aria-label="Loading Cheese Heist"
    >
      <TitleLockup />
      <p className="text-sm text-[#f4ead5]/75 tracking-wide">
        Setting traps and dimming the kitchen lamps…
      </p>
    </div>
  );
}

interface MainMenuProps {
  onPlay: () => void;
  onOpenLevelSelect: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  continueLevelName: string;
}

export function MainMenuOverlay({
  onPlay,
  onOpenLevelSelect,
  onOpenHowToPlay,
  onOpenSettings,
  continueLevelName,
}: MainMenuProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-10 pointer-events-none">
      {/* Soft warm dark scrim on left third so title lockup reads effortlessly over live 3D room */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(16, 13, 21, 0.86) 0%, rgba(16, 13, 21, 0.48) 42%, rgba(16, 13, 21, 0.08) 100%)',
        }}
        aria-hidden="true"
      />

      <div className="relative flex-1 flex items-center">
        <div className="flex flex-col items-start gap-6 max-w-md pointer-events-auto">
          <TitleLockup />

          <div className="flex flex-col w-full sm:w-auto gap-3 mt-1">
            <button
              type="button"
              data-start="true"
              onClick={onPlay}
              className="flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl font-bold text-lg text-[#241709] border-2 border-[#2b1a09] hover:brightness-105 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: '#f6c445',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.42)',
              }}
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>Play · {continueLevelName}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenLevelSelect}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#f4ead5] border hover:bg-[#f4ead5]/10 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'rgba(26, 20, 28, 0.84)',
                  borderColor: 'rgba(244, 234, 213, 0.24)',
                }}
              >
                <MouseHoleIcon className="w-4 h-4" />
                <span>Levels</span>
              </button>

              <button
                type="button"
                onClick={onOpenHowToPlay}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#f4ead5] border hover:bg-[#f4ead5]/10 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'rgba(26, 20, 28, 0.84)',
                  borderColor: 'rgba(244, 234, 213, 0.24)',
                }}
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>How to Play</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#f4ead5] border hover:bg-[#f4ead5]/10 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'rgba(26, 20, 28, 0.84)',
                  borderColor: 'rgba(244, 234, 213, 0.24)',
                }}
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Clean single-line control hint */}
      <div className="relative flex justify-center sm:justify-start">
        <p className="text-xs sm:text-sm text-[#f4ead5]/72 tracking-wide">
          WASD / Arrows Move · Shift Sprint · Space Jump · Esc Pause
        </p>
      </div>
    </div>
  );
}

interface ModalShellProps {
  title: string;
  onClose?: () => void;
  backLabel?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

function ModalShell({
  title,
  onClose,
  backLabel = 'Back',
  children,
  maxWidthClass = 'max-w-lg',
}: ModalShellProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 8, 14, 0.68)' }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-2xl border p-5 sm:p-7 flex flex-col gap-5`}
        style={CARD_STYLE}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#f4ead5]/12 pb-3">
          <h2 className="font-display text-2xl font-bold text-[#f8ecd1]">{title}</h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-[#f4ead5]/85 hover:text-[#f4ead5] hover:bg-[#f4ead5]/10 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{backLabel}</span>
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

export function HowToPlayOverlay({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell title="How to Play" onClose={onClose} maxWidthClass="max-w-xl">
      <p className="text-sm text-[#f4ead5]/85 leading-relaxed">
        Collect every glowing wedge of cheese, then sneak back through the arched mouse hole before
        the cat catches you. You have three lives per level.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="p-3.5 rounded-xl bg-black/30 border border-[#f4ead5]/10">
          <h3 className="font-semibold text-[#f6c445] mb-2">Desktop Controls</h3>
          <ul className="space-y-1.5 text-[#f4ead5]/85">
            <li>WASD or Arrow keys — Move</li>
            <li>Shift — Sprint (uses stamina)</li>
            <li>Space — Jump over mousetraps</li>
            <li>Esc — Pause game</li>
            <li>M — Mute audio</li>
          </ul>
        </div>

        <div className="p-3.5 rounded-xl bg-black/30 border border-[#f4ead5]/10">
          <h3 className="font-semibold text-[#f6c445] mb-2">Mobile Controls</h3>
          <ul className="space-y-1.5 text-[#f4ead5]/85">
            <li>Left thumb stick — Move</li>
            <li>Hold Sprint — Run faster</li>
            <li>Tap Jump — Leap traps</li>
            <li>Works in portrait & landscape</li>
          </ul>
        </div>
      </div>

      <div className="space-y-2.5 text-sm text-[#f4ead5]/85">
        <div className="flex items-start gap-2.5">
          <EyeOff className="w-4 h-4 text-[#7ad4a8] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="text-[#f8ecd1]">Hide under tables:</strong> Slip beneath elevated
            tables and benches to break the cat’s line of sight.
          </span>
        </div>
        <div className="flex items-start gap-2.5">
          <Volume2 className="w-4 h-4 text-[#f6c445] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="text-[#f8ecd1]">Watch your footsteps:</strong> Sprinting is loud
            and draws the cat’s attention even around corners.
          </span>
        </div>
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#ff8675] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="text-[#f8ecd1]">Mousetraps & stars:</strong> Jump over snapped
            wood traps. Beat the par time without being spotted to earn 3 stars.
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full py-3 rounded-xl font-bold text-[#241709] border-2 border-[#2b1a09] cursor-pointer hover:brightness-105"
        style={{ backgroundColor: '#f6c445' }}
      >
        Got It
      </button>
    </ModalShell>
  );
}

interface LevelSelectProps {
  save: SaveData;
  onSelect: (id: LevelId) => void;
  onClose: () => void;
}

export function LevelSelectOverlay({ save, onSelect, onClose }: LevelSelectProps) {
  return (
    <ModalShell title="Select Level" onClose={onClose} maxWidthClass="max-w-3xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {LEVELS.map((lvl) => {
          const prog = save.levels[lvl.id];
          const locked = !prog.unlocked;
          const showNew = Boolean(lvl.isNew && !prog.newBadgeCleared && !prog.completed);
          return (
            <button
              key={lvl.id}
              type="button"
              disabled={locked}
              onClick={() => onSelect(lvl.id)}
              className={`text-left flex flex-col justify-between gap-4 p-4 rounded-xl border transition-transform ${
                locked
                  ? 'opacity-55 cursor-not-allowed bg-black/25 border-[#f4ead5]/10'
                  : 'cursor-pointer bg-black/35 border-[#f4ead5]/20 hover:border-[#f6c445] hover:-translate-y-0.5'
              }`}
              data-testid={`level-card-${lvl.id}`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#f4ead5]/65">
                    Level {lvl.index + 1}
                  </span>
                  {locked ? (
                    <span className="flex items-center gap-1 text-xs text-[#f4ead5]/70">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      Locked
                    </span>
                  ) : showNew ? (
                    <span
                      data-testid={`level-new-badge-${lvl.id}`}
                      className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider text-[#241709] border border-[#2b1a09]"
                      style={{ backgroundColor: '#f6c445' }}
                    >
                      New
                    </span>
                  ) : null}
                </div>
                <h3 className="font-display text-lg font-bold text-[#f8ecd1] leading-snug">
                  {lvl.name}
                </h3>
                <p className="text-xs text-[#f4ead5]/70 leading-relaxed">{lvl.subtitle}</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-0.5" aria-label={`Best stars: ${prog.bestStars} of 3`}>
                  {[0, 1, 2].map((s) => (
                    <StarIcon key={s} filled={s < prog.bestStars} className="w-5 h-5" />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#f4ead5]/70 tabular-nums">
                  <span>{lvl.cheese.length} cheese</span>
                  <span>
                    {prog.bestTime !== null ? `Best ${formatTime(prog.bestTime)}` : 'Not cleared'}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
}

interface SettingsProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsOverlay({
  settings,
  onChange,
  onResetProgress,
  onClose,
}: SettingsProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const qualities: { value: GraphicsQuality; label: string }[] = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
  ];

  return (
    <ModalShell title="Settings" onClose={onClose}>
      <div className="space-y-5">
        {/* Music Volume */}
        <label className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-[#f8ecd1]">Music Volume</span>
            <span className="tabular-nums text-[#f4ead5]/75">
              {Math.round(settings.musicVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.musicVolume * 100)}
            onChange={(e) =>
              onChange({ ...settings, musicVolume: Number(e.target.value) / 100 })
            }
            className="heist-slider w-full"
          />
        </label>

        {/* SFX Volume */}
        <label className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-[#f8ecd1]">Sound Effects Volume</span>
            <span className="tabular-nums text-[#f4ead5]/75">
              {Math.round(settings.sfxVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.sfxVolume * 100)}
            onChange={(e) =>
              onChange({ ...settings, sfxVolume: Number(e.target.value) / 100 })
            }
            className="heist-slider w-full"
          />
        </label>

        {/* Graphics Quality */}
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-[#f8ecd1]">Graphics Quality</span>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/40 border border-[#f4ead5]/12">
            {qualities.map((q) => {
              const active = settings.graphicsQuality === q.value;
              return (
                <button
                  key={q.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ ...settings, graphicsQuality: q.value })}
                  className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#f6c445] text-[#241709]'
                      : 'text-[#f4ead5]/80 hover:text-[#f4ead5] hover:bg-[#f4ead5]/8'
                  }`}
                >
                  {q.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Reduce Motion Toggle */}
        <div className="flex items-center justify-between gap-4 py-1">
          <div>
            <p className="text-sm font-medium text-[#f8ecd1]">Reduce Motion</p>
            <p className="text-xs text-[#f4ead5]/65">
              Turns off camera shake, sprint zoom, and bobbing
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.reduceMotion}
            onClick={() => onChange({ ...settings, reduceMotion: !settings.reduceMotion })}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold border cursor-pointer whitespace-nowrap ${
              settings.reduceMotion
                ? 'bg-[#f6c445] text-[#241709] border-[#2b1a09]'
                : 'bg-black/40 text-[#f4ead5]/80 border-[#f4ead5]/25'
            }`}
          >
            {settings.reduceMotion ? 'On' : 'Off'}
          </button>
        </div>

        {/* Reset Progress */}
        <div className="pt-3 border-t border-[#f4ead5]/12 flex items-center justify-between gap-3">
          <span className="text-xs text-[#f4ead5]/65">
            Reset all saved stars and unlocked levels
          </span>
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#d9483b] text-white cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#f4ead5]/80 hover:bg-[#f4ead5]/10 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#e86a4a]/50 text-[#ffb09c] hover:bg-[#e86a4a]/15 cursor-pointer whitespace-nowrap"
            >
              Reset Progress
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

interface PauseProps {
  levelName: string;
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onLevelSelect: () => void;
  onMainMenu: () => void;
}

export function PauseOverlay({
  levelName,
  onResume,
  onRestart,
  onSettings,
  onLevelSelect,
  onMainMenu,
}: PauseProps) {
  return (
    <ModalShell title="Paused" maxWidthClass="max-w-sm">
      <p className="text-sm text-[#f4ead5]/70 -mt-2">{levelName}</p>
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-3 rounded-xl font-bold text-[#241709] border-2 border-[#2b1a09] cursor-pointer hover:brightness-105"
          style={{ backgroundColor: '#f6c445' }}
        >
          Resume
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#f4ead5] bg-black/35 border border-[#f4ead5]/20 hover:bg-[#f4ead5]/10 cursor-pointer"
        >
          Restart Level
        </button>
        <button
          type="button"
          onClick={onSettings}
          className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#f4ead5] bg-black/35 border border-[#f4ead5]/20 hover:bg-[#f4ead5]/10 cursor-pointer"
        >
          Settings
        </button>
        <button
          type="button"
          onClick={onLevelSelect}
          className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#f4ead5] bg-black/35 border border-[#f4ead5]/20 hover:bg-[#f4ead5]/10 cursor-pointer"
        >
          Level Select
        </button>
        <button
          type="button"
          onClick={onMainMenu}
          className="w-full py-2.5 rounded-xl text-sm font-medium text-[#f4ead5]/80 hover:text-[#f4ead5] hover:bg-[#f4ead5]/8 cursor-pointer"
        >
          Main Menu
        </button>
      </div>
    </ModalShell>
  );
}

interface LevelCompleteProps {
  summary: RunSummary;
  levelName: string;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onLevelSelect: () => void;
}

export function LevelCompleteOverlay({
  summary,
  levelName,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onLevelSelect,
}: LevelCompleteProps) {
  return (
    <ModalShell title="Heist Complete!" maxWidthClass="max-w-md">
      <div className="flex flex-col items-center gap-4">
        <p className="text-sm text-[#f4ead5]/75 -mt-2">{levelName}</p>

        <div
          className="flex items-center justify-center gap-2 py-2"
          aria-label={`Earned ${summary.stars} out of 3 stars`}
        >
          {[0, 1, 2].map((i) => (
            <StarIcon key={i} filled={i < summary.stars} className="w-11 h-11" />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5 w-full text-center">
          <div className="p-3 rounded-xl bg-black/35 border border-[#f4ead5]/12">
            <p className="text-[11px] text-[#f4ead5]/65">Time</p>
            <p className="text-lg font-bold tabular-nums text-[#f8ecd1]">
              {formatTimeDetailed(summary.time)}
            </p>
            {summary.isNewBestTime && (
              <p className="text-[10px] font-semibold text-[#f6c445]">New best</p>
            )}
          </div>
          <div className="p-3 rounded-xl bg-black/35 border border-[#f4ead5]/12">
            <p className="text-[11px] text-[#f4ead5]/65">Spotted</p>
            <p className="text-lg font-bold tabular-nums text-[#f8ecd1]">
              {summary.spottedCount}×
            </p>
          </div>
          <div className="p-3 rounded-xl bg-black/35 border border-[#f4ead5]/12">
            <p className="text-[11px] text-[#f4ead5]/65">Lives Left</p>
            <div className="flex items-center justify-center gap-0.5 mt-1">
              {[0, 1, 2].map((i) => (
                <HeartIcon key={i} filled={i < summary.livesLeft} className="w-4 h-4" />
              ))}
            </div>
          </div>
        </div>

        {summary.unlockedNextLevel && (
          <p className="text-xs font-semibold text-[#a7f0cb]">
            Next level unlocked!
          </p>
        )}

        <div className="flex flex-col w-full gap-2.5 pt-1">
          {hasNextLevel && (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="w-full py-3 rounded-xl font-bold text-[#241709] border-2 border-[#2b1a09] cursor-pointer hover:brightness-105"
              style={{ backgroundColor: '#f6c445' }}
            >
              Next Level
            </button>
          )}
          <button
            type="button"
            data-start={!hasNextLevel ? 'true' : undefined}
            onClick={onReplay}
            className={`w-full py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
              hasNextLevel
                ? 'text-[#f4ead5] bg-black/35 border border-[#f4ead5]/20 hover:bg-[#f4ead5]/10'
                : 'text-[#241709] font-bold border-2 border-[#2b1a09] hover:brightness-105'
            }`}
            style={hasNextLevel ? undefined : { backgroundColor: '#f6c445' }}
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onLevelSelect}
            className="w-full py-2 rounded-xl text-sm font-medium text-[#f4ead5]/80 hover:text-[#f4ead5] hover:bg-[#f4ead5]/8 cursor-pointer"
          >
            Level Select
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

interface GameOverProps {
  summary: RunSummary;
  levelName: string;
  onRetry: () => void;
  onLevelSelect: () => void;
  onMainMenu: () => void;
}

export function GameOverOverlay({
  summary,
  levelName,
  onRetry,
  onLevelSelect,
  onMainMenu,
}: GameOverProps) {
  return (
    <ModalShell title="Caught!" maxWidthClass="max-w-md">
      <div className="flex flex-col items-center gap-4">
        <p className="text-sm text-[#ffb4ac] -mt-2 text-center">
          {summary.damageSource === 'trap'
            ? `Snapped by a mousetrap in ${levelName}.`
            : `The cat nabbed you in ${levelName}.`}
        </p>

        <div className="grid grid-cols-3 gap-2.5 w-full text-center">
          <div className="p-3 rounded-xl bg-black/35 border border-[#f4ead5]/12">
            <p className="text-[11px] text-[#f4ead5]/65">Cheese</p>
            <div className="flex items-center justify-center gap-1 mt-0.5">
              <CheeseIcon className="w-4 h-4" />
              <span className="text-base font-bold tabular-nums text-[#f8ecd1]">
                {summary.cheeseCollected}/{summary.cheeseTotal}
              </span>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-black/35 border border-[#f4ead5]/12">
            <p className="text-[11px] text-[#f4ead5]/65">Survived</p>
            <p className="text-base font-bold tabular-nums text-[#f8ecd1]">
              {formatTime(summary.time)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-black/35 border border-[#f4ead5]/12">
            <p className="text-[11px] text-[#f4ead5]/65">Spotted</p>
            <p className="text-base font-bold tabular-nums text-[#f8ecd1]">
              {summary.spottedCount}×
            </p>
          </div>
        </div>

        <div className="flex flex-col w-full gap-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="w-full py-3 rounded-xl font-bold text-[#241709] border-2 border-[#2b1a09] cursor-pointer hover:brightness-105 flex items-center justify-center gap-2"
            style={{ backgroundColor: '#f6c445' }}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
          <button
            type="button"
            onClick={onLevelSelect}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-[#f4ead5] bg-black/35 border border-[#f4ead5]/20 hover:bg-[#f4ead5]/10 cursor-pointer"
          >
            Level Select
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full py-2 rounded-xl text-sm font-medium text-[#f4ead5]/80 hover:text-[#f4ead5] hover:bg-[#f4ead5]/8 cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function WebGLErrorScreen({
  contextLost,
  onReload,
}: {
  contextLost: boolean;
  onReload: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ backgroundColor: '#14121d' }}
      role="alert"
    >
      <div
        className="max-w-md w-full rounded-2xl border p-7 flex flex-col items-center text-center gap-4"
        style={CARD_STYLE}
      >
        <CheeseIcon className="w-14 h-14" />
        <h1 className="font-display text-2xl font-bold text-[#f8ecd1]">
          {contextLost ? '3D Display Interrupted' : '3D Graphics Unavailable'}
        </h1>
        <p className="text-sm text-[#f4ead5]/80 leading-relaxed">
          {contextLost
            ? 'Your device paused or reset the 3D graphics context. Reload the page to jump back into the kitchen.'
            : 'Cheese Heist needs WebGL to render the 3D kitchen. Please enable hardware acceleration or try a modern browser.'}
        </p>
        <button
          type="button"
          onClick={onReload}
          className="px-6 py-2.5 rounded-xl font-bold text-[#241709] border-2 border-[#2b1a09] cursor-pointer"
          style={{ backgroundColor: '#f6c445' }}
        >
          Reload Game
        </button>
      </div>
    </div>
  );
}
