import type { GraphicsQuality } from './types';

export const SAVE_STORAGE_KEY = 'cheese-heist-save-v1';
export const SAVE_SCHEMA_VERSION = 1;

export const GAME_CONFIG = {
  maxLives: 3,
  maxDeltaSeconds: 0.05,
  hitstopCatchSeconds: 0.08,
  hitstopTrapSeconds: 0.06,

  player: {
    radius: 0.34,
    walkSpeed: 4.4,
    sprintSpeed: 7.4,
    acceleration: 24,
    deceleration: 20,
    airControl: 11,
    turnSpeed: 14,
    jumpVelocity: 8.6,
    gravity: 24,
    coyoteTime: 0.1,
    jumpBufferTime: 0.12,
    jumpCutMultiplier: 0.48,
    maxStamina: 100,
    staminaDrainPerSecond: 30,
    staminaRegenPerSecond: 20,
    staminaRegenIdleBonus: 8,
    exhaustRecoveryThreshold: 25,
    invulnAfterHit: 2.1,
    hurtAnimDuration: 0.55,
    stepIntervalWalk: 0.95,
    stepIntervalSprint: 1.15,
  },

  cheese: {
    pickupRadius: 0.95,
    pickupHeightTolerance: 1.15,
  },

  trap: {
    radius: 0.52,
    jumpClearHeight: 0.42,
    rearmCooldown: 3.5,
  },

  cat: {
    radius: 0.58,
    catchDistance: 1.02,
    waypointReachDist: 0.7,
    hearingSprintMultiplier: 1.0,
    closeRevealDistance: 2.4,
    loseSightGrace: 1.1,
    stuckCheckSeconds: 0.65,
    stuckMoveThreshold: 0.25,
    pounceCooldown: 1.6,
  },

  camera: {
    fov: 54,
    followDistance: 7.9,
    followHeight: 5.4,
    lookAtHeight: 0.75,
    minDistanceFromWall: 1.35,
    positionDamp: 7.5,
    lookDamp: 11,
    collisionPullInMargin: 0.32,
  },
} as const;

export interface GraphicsPresetConfig {
  maxPixelRatio: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  antialias: boolean;
  dustCount: number;
  maxParticles: number;
  showVisionConeDetail: boolean;
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPresetConfig> = {
  low: {
    maxPixelRatio: 1,
    shadowsEnabled: false,
    shadowMapSize: 512,
    antialias: false,
    dustCount: 24,
    maxParticles: 40,
    showVisionConeDetail: false,
  },
  medium: {
    maxPixelRatio: 1.5,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    antialias: true,
    dustCount: 48,
    maxParticles: 72,
    showVisionConeDetail: true,
  },
  high: {
    maxPixelRatio: 2,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    antialias: true,
    dustCount: 72,
    maxParticles: 110,
    showVisionConeDetail: true,
  },
};

export const DEFAULT_SETTINGS = {
  musicVolume: 0.45,
  sfxVolume: 0.7,
  graphicsQuality: 'medium' as GraphicsQuality,
  reduceMotion: false,
};
