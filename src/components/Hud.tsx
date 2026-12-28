import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Pause,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../game/scoring';
import type { CatAlertState, HudSnapshot } from '../game/types';
import { CheeseIcon, HeartIcon, MouseHoleIcon } from './Icons';

interface HudProps {
  hud: HudSnapshot;
  levelName: string;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

const ALERT_META: Record<
  CatAlertState,
  { label: string; bg: string; border: string; text: string; bar: string }
> = {
  patrol: {
    label: 'Patrolling',
    bg: 'rgba(22, 34, 30, 0.84)',
    border: 'rgba(116, 212, 166, 0.45)',
    text: '#a7f0cb',
    bar: '#74d4a6',
  },
  suspicious: {
    label: 'Suspicious',
    bg: 'rgba(48, 34, 16, 0.9)',
    border: 'rgba(246, 196, 69, 0.72)',
    text: '#ffe082',
    bar: '#f6c445',
  },
  search: {
    label: 'Searching',
    bg: 'rgba(48, 30, 16, 0.9)',
    border: 'rgba(255, 167, 66, 0.72)',
    text: '#ffc980',
    bar: '#ff9d3b',
  },
  chase: {
    label: 'Chasing!',
    bg: 'rgba(64, 18, 18, 0.92)',
    border: 'rgba(255, 92, 77, 0.88)',
    text: '#ffb4ac',
    bar: '#ff4d42',
  },
};

export function Hud({ hud, levelName, muted, onToggleMute, onPause }: HudProps) {
  const ghostRatioRef = useRef(hud.staminaRatio);
  const ghostBarRef = useRef<HTMLDivElement | null>(null);

  // Delayed stamina drain ghost bar updated cleanly via ref
  useEffect(() => {
    if (hud.staminaRatio >= ghostRatioRef.current) {
      ghostRatioRef.current = hud.staminaRatio;
    } else {
      ghostRatioRef.current += (hud.staminaRatio - ghostRatioRef.current) * 0.25;
    }
    if (ghostBarRef.current) {
      ghostBarRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, ghostRatioRef.current))})`;
    }
  }, [hud.staminaRatio]);

  const alert = ALERT_META[hud.catAlertState];

  return (
    <div
      className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-4"
      aria-live="polite"
    >
      {/* Subtle non-blur damage vignette flash */}
      {hud.damageFlash && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px 28px rgba(235, 64, 52, 0.58)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-4">
        {/* Top-Left: Cheese, Lives, Stamina */}
        <div
          className="flex flex-col gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border min-w-[136px] sm:min-w-[180px]"
          style={{
            backgroundColor: 'rgba(20, 16, 22, 0.82)',
            borderColor: 'rgba(244, 234, 213, 0.16)',
            boxShadow: '0 6px 20px rgba(0,0,0,0.4)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            {/* Cheese Counter */}
            <div className="flex items-center gap-1.5" data-testid="hud-cheese">
              <CheeseIcon className="w-6 h-6 shrink-0" />
              <span className="text-xl font-bold tabular-nums leading-none text-[#f8ecd1]">
                {hud.cheeseCollected}
                <span className="text-sm font-normal text-[#f4ead5]/65">/{hud.cheeseTotal}</span>
              </span>
            </div>

            {/* Lives Hearts */}
            <div
              className="flex items-center gap-0.5"
              aria-label={`Lives: ${hud.lives} of ${hud.maxLives}`}
              data-testid="hud-lives"
            >
              {Array.from({ length: hud.maxLives }).map((_, i) => (
                <HeartIcon key={i} filled={i < hud.lives} className="w-5 h-5" />
              ))}
            </div>
          </div>

          {/* Stamina Bar */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] leading-none">
              <span className="text-[#f4ead5]/75 font-medium">
                {hud.isExhausted ? 'Recovering' : hud.isSprinting ? 'Sprinting' : 'Stamina'}
              </span>
              <span className="tabular-nums text-[#f4ead5]/70">
                {Math.round(hud.staminaRatio * 100)}%
              </span>
            </div>
            <div className="relative h-2 w-full rounded-full overflow-hidden bg-black/55">
              {/* Delayed ghost bar */}
              <div
                ref={ghostBarRef}
                className="absolute inset-0 origin-left rounded-full"
                style={{
                  backgroundColor: 'rgba(255, 224, 130, 0.36)',
                  transform: `scaleX(${hud.staminaRatio})`,
                }}
              />
              <div
                className="absolute inset-0 origin-left rounded-full transition-colors duration-150"
                style={{
                  backgroundColor: hud.isExhausted
                    ? '#e86a4a'
                    : hud.isSprinting
                      ? '#ffd859'
                      : '#7ad4a8',
                  transform: `scaleX(${Math.max(0, Math.min(1, hud.staminaRatio))})`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Top-Center: Cat Alert Status (Icon + Text + Bar, never color-only) + Hidden / Exit cues */}
        <div className="hidden sm:flex flex-col items-center gap-1.5">
          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border"
            style={{
              backgroundColor: alert.bg,
              borderColor: alert.border,
              boxShadow: '0 6px 18px rgba(0,0,0,0.36)',
            }}
            data-testid="hud-cat-state"
          >
            {hud.catAlertState === 'chase' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: alert.text }} aria-hidden="true" />
            ) : hud.catAlertState === 'suspicious' || hud.catAlertState === 'search' ? (
              <Search className="w-4 h-4 shrink-0" style={{ color: alert.text }} aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4 shrink-0" style={{ color: alert.text }} aria-hidden="true" />
            )}
            <span className="text-xs font-semibold tracking-wide whitespace-nowrap" style={{ color: alert.text }}>
              Cat: {alert.label}
            </span>
            <div className="w-14 h-1.5 rounded-full bg-black/50 overflow-hidden">
              <div
                className="h-full origin-left rounded-full"
                style={{
                  backgroundColor: alert.bar,
                  transform: `scaleX(${Math.max(0.06, Math.min(1, hud.catSuspicion))})`,
                }}
              />
            </div>
          </div>

          {hud.isHidden && (
            <div
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-medium text-[#b5f5d2]"
              style={{
                backgroundColor: 'rgba(16, 40, 30, 0.88)',
                borderColor: 'rgba(118, 224, 165, 0.5)',
              }}
              data-testid="hud-hidden"
            >
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hidden under furniture</span>
            </div>
          )}

          {hud.exitOpen && (
            <div
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold text-[#ffe38a]"
              style={{
                backgroundColor: 'rgba(56, 38, 12, 0.9)',
                borderColor: 'rgba(246, 196, 69, 0.72)',
              }}
              data-testid="hud-exit-ready"
            >
              <MouseHoleIcon className="w-4 h-4" />
              <span>Return to mouse hole</span>
            </div>
          )}
        </div>

        {/* Top-Right: Timer & Utility Buttons */}
        <div className="flex items-start gap-1.5 sm:gap-2 pointer-events-auto">
          <div
            className="flex flex-col items-end justify-center px-2.5 py-2 sm:px-3 sm:py-2 rounded-xl border h-10 sm:h-auto"
            style={{
              backgroundColor: 'rgba(20, 16, 22, 0.82)',
              borderColor: 'rgba(244, 234, 213, 0.16)',
              boxShadow: '0 6px 20px rgba(0,0,0,0.4)',
            }}
          >
            <span className="hidden sm:block text-[11px] text-[#f4ead5]/65 leading-none whitespace-nowrap">
              {levelName}
            </span>
            <span
              className="text-base sm:text-lg font-bold tabular-nums leading-tight text-[#f8ecd1]"
              data-testid="hud-timer"
            >
              {formatTime(hud.elapsed)}
            </span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-10 h-10 flex items-center justify-center rounded-xl border text-[#f4ead5] hover:bg-[#f4ead5]/10 active:scale-95 transition-transform cursor-pointer"
            style={{
              backgroundColor: 'rgba(20, 16, 22, 0.84)',
              borderColor: 'rgba(244, 234, 213, 0.2)',
            }}
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause game"
            className="w-10 h-10 flex items-center justify-center rounded-xl border text-[#f4ead5] hover:bg-[#f4ead5]/10 active:scale-95 transition-transform cursor-pointer"
            style={{
              backgroundColor: 'rgba(20, 16, 22, 0.84)',
              borderColor: 'rgba(244, 234, 213, 0.2)',
            }}
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Compact mobile status strip tucked cleanly below top bar (never blocks center playfield) */}
      <div className="sm:hidden flex items-center justify-center gap-2 mt-2 mb-auto">
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold"
          style={{
            backgroundColor: alert.bg,
            borderColor: alert.border,
            color: alert.text,
          }}
        >
          {hud.catAlertState === 'chase' ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : hud.catAlertState === 'suspicious' || hud.catAlertState === 'search' ? (
            <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{alert.label}</span>
        </div>

        {hud.isHidden && (
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-medium text-[#b5f5d2]"
            style={{
              backgroundColor: 'rgba(16, 40, 30, 0.88)',
              borderColor: 'rgba(118, 224, 165, 0.5)',
            }}
          >
            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hidden</span>
          </div>
        )}

        {hud.exitOpen && (
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-semibold text-[#ffe38a]"
            style={{
              backgroundColor: 'rgba(56, 38, 12, 0.9)',
              borderColor: 'rgba(246, 196, 69, 0.72)',
            }}
          >
            <MouseHoleIcon className="w-3.5 h-3.5" />
            <span>Escape!</span>
          </div>
        )}
      </div>

      {/* Desktop flat control hint line with measured contrast backing */}
      <div className="hidden md:flex justify-center">
        <p
          className="text-xs text-[#f4ead5]/90 tracking-wide px-4 py-1.5 rounded-full"
          style={{ backgroundColor: 'rgba(14, 11, 18, 0.74)' }}
        >
          WASD / Arrows Move · Shift Sprint · Space Jump · Hide under tables · Esc Pause
        </p>
      </div>
    </div>
  );
}
