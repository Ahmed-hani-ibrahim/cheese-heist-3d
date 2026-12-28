import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Zap } from 'lucide-react';
import type { InputState } from '../game/types';

interface TouchControlsProps {
  inputRef: React.MutableRefObject<InputState>;
  active: boolean;
}

export function TouchControls({ inputRef, active }: TouchControlsProps) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprintHeld, setSprintHeld] = useState(false);

  const stickRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const maxRadius = 38;

  useEffect(() => {
    const checkTouch = () => {
      const hasTouch =
        typeof window !== 'undefined' &&
        (window.matchMedia('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          window.innerWidth <= 900);
      setIsTouchDevice(hasTouch);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  if (!active || !isTouchDevice) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    inputRef.current.moveX = dx / maxRadius;
    inputRef.current.moveZ = dy / maxRadius;
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    inputRef.current.moveX = 0;
    inputRef.current.moveZ = 0;
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-4 pb-5 sm:px-6 sm:pb-6 pointer-events-none select-none"
      data-testid="touch-controls"
    >
      {/* Virtual Thumb Joystick */}
      <div
        ref={stickRef}
        className="pointer-events-auto relative w-28 h-28 rounded-full border-2 flex items-center justify-center touch-none"
        style={{
          backgroundColor: 'rgba(20, 16, 22, 0.52)',
          borderColor: 'rgba(244, 234, 213, 0.28)',
        }}
        role="application"
        aria-label="Movement joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          activePointerId.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (activePointerId.current === e.pointerId) resetStick();
        }}
        onPointerCancel={(e) => {
          if (activePointerId.current === e.pointerId) resetStick();
        }}
      >
        <div
          className="w-12 h-12 rounded-full border-2 shadow-lg"
          style={{
            backgroundColor: 'rgba(246, 196, 69, 0.85)',
            borderColor: '#2c1d0c',
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Action Buttons: Sprint (Hold) & Jump (Tap) */}
      <div className="pointer-events-auto flex items-end gap-3">
        <button
          type="button"
          className="w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold touch-none active:scale-95 transition-transform"
          style={{
            backgroundColor: sprintHeld
              ? 'rgba(246, 196, 69, 0.92)'
              : 'rgba(20, 16, 22, 0.68)',
            borderColor: sprintHeld ? '#2c1d0c' : 'rgba(244, 234, 213, 0.3)',
            color: sprintHeld ? '#241709' : '#f4ead5',
          }}
          aria-label="Sprint"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setSprintHeld(true);
            inputRef.current.sprint = true;
          }}
          onPointerUp={() => {
            setSprintHeld(false);
            inputRef.current.sprint = false;
          }}
          onPointerCancel={() => {
            setSprintHeld(false);
            inputRef.current.sprint = false;
          }}
        >
          <Zap className="w-5 h-5" aria-hidden="true" />
          <span>Sprint</span>
        </button>

        <button
          type="button"
          className="w-20 h-20 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 text-xs font-bold touch-none active:scale-95 transition-transform"
          style={{
            backgroundColor: 'rgba(246, 196, 69, 0.88)',
            borderColor: '#2c1d0c',
            color: '#241709',
            boxShadow: '0 6px 18px rgba(0,0,0,0.38)',
          }}
          aria-label="Jump"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            inputRef.current.jumpPressed = true;
            inputRef.current.jumpHeld = true;
          }}
          onPointerUp={() => {
            inputRef.current.jumpHeld = false;
          }}
          onPointerCancel={() => {
            inputRef.current.jumpHeld = false;
          }}
        >
          <ArrowUp className="w-6 h-6" aria-hidden="true" />
          <span>Jump</span>
        </button>
      </div>
    </div>
  );
}
