import { DEFAULT_SETTINGS, SAVE_SCHEMA_VERSION, SAVE_STORAGE_KEY } from './config';
import { LEVEL_IDS, LEVELS, getNextLevelId } from './levels';
import type { GameSettings, GraphicsQuality, LevelId, LevelProgress, SaveData } from './types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export function createDefaultSaveData(): SaveData {
  const levels = {} as Record<LevelId, LevelProgress>;
  LEVELS.forEach((lvl, idx) => {
    levels[lvl.id] = {
      unlocked: idx === 0 || Boolean(lvl.unlockedByDefault),
      completed: false,
      bestStars: 0,
      bestTime: null,
      bestSpotted: null,
      newBadgeCleared: false,
    };
  });

  return {
    version: SAVE_SCHEMA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    levels,
  };
}

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function sanitizeGraphicsQuality(value: unknown): GraphicsQuality {
  if (value === 'low' || value === 'medium' || value === 'high') return value;
  return DEFAULT_SETTINGS.graphicsQuality;
}

function sanitizeSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const obj = raw as Record<string, unknown>;
  return {
    musicVolume: clampUnit(obj.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampUnit(obj.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    graphicsQuality: sanitizeGraphicsQuality(obj.graphicsQuality),
    reduceMotion: typeof obj.reduceMotion === 'boolean' ? obj.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
  };
}

function sanitizeLevelProgress(raw: unknown, defaultUnlocked: boolean): LevelProgress {
  if (!raw || typeof raw !== 'object') {
    return {
      unlocked: defaultUnlocked,
      completed: false,
      bestStars: 0,
      bestTime: null,
      bestSpotted: null,
      newBadgeCleared: false,
    };
  }
  const obj = raw as Record<string, unknown>;
  const bestStars =
    typeof obj.bestStars === 'number' && Number.isFinite(obj.bestStars)
      ? Math.max(0, Math.min(3, Math.floor(obj.bestStars)))
      : 0;
  const bestTime =
    typeof obj.bestTime === 'number' && Number.isFinite(obj.bestTime) && obj.bestTime >= 0
      ? obj.bestTime
      : null;
  const bestSpotted =
    typeof obj.bestSpotted === 'number' && Number.isFinite(obj.bestSpotted) && obj.bestSpotted >= 0
      ? Math.floor(obj.bestSpotted)
      : null;
  const completed = obj.completed === true || bestStars > 0;
  const unlocked = defaultUnlocked || obj.unlocked === true || completed;
  const newBadgeCleared = obj.newBadgeCleared === true || completed;

  return {
    unlocked,
    completed,
    bestStars,
    bestTime,
    bestSpotted,
    newBadgeCleared,
  };
}

/**
 * Parses and validates serialized save JSON, falling back gracefully on missing,
 * partial, malformed, or corrupted data.
 */
export function parseSaveData(raw: string | null | undefined): SaveData {
  const defaults = createDefaultSaveData();
  if (!raw || typeof raw !== 'string') return defaults;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return defaults;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return defaults;
  }

  const obj = parsed as Record<string, unknown>;
  const settings = sanitizeSettings(obj.settings);
  const rawLevels =
    obj.levels && typeof obj.levels === 'object' && !Array.isArray(obj.levels)
      ? (obj.levels as Record<string, unknown>)
      : {};

  const levels = {} as Record<LevelId, LevelProgress>;
  LEVELS.forEach((lvl, idx) => {
    levels[lvl.id] = sanitizeLevelProgress(rawLevels[lvl.id], idx === 0 || Boolean(lvl.unlockedByDefault));
  });

  // Ensure progression consistency: completing a level always unlocks the next
  LEVEL_IDS.forEach((id) => {
    if (levels[id].completed) {
      const next = getNextLevelId(id);
      if (next) levels[next].unlocked = true;
    }
  });

  return {
    version: SAVE_SCHEMA_VERSION,
    settings,
    levels,
  };
}

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadSaveData(storage: StorageLike | null = getBrowserStorage()): SaveData {
  if (!storage) return createDefaultSaveData();
  try {
    return parseSaveData(storage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return createDefaultSaveData();
  }
}

export function persistSaveData(
  data: SaveData,
  storage: StorageLike | null = getBrowserStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export interface RecordResult {
  save: SaveData;
  isNewBestTime: boolean;
  isNewBestStars: boolean;
  unlockedNextLevel: boolean;
}

export function recordLevelCompletion(
  current: SaveData,
  levelId: LevelId,
  stars: number,
  time: number,
  spottedCount: number
): RecordResult {
  const prev = current.levels[levelId];
  const clampedStars = Math.max(1, Math.min(3, Math.floor(stars)));
  const cleanTime = Math.max(0, Number.isFinite(time) ? time : 0);
  const cleanSpotted = Math.max(0, Math.floor(spottedCount));

  const isNewBestStars = clampedStars > prev.bestStars;
  const isNewBestTime = prev.bestTime === null || cleanTime < prev.bestTime;

  const updatedLevels: Record<LevelId, LevelProgress> = { ...current.levels };
  updatedLevels[levelId] = {
    unlocked: true,
    completed: true,
    bestStars: Math.max(prev.bestStars, clampedStars),
    bestTime: prev.bestTime === null ? cleanTime : Math.min(prev.bestTime, cleanTime),
    bestSpotted:
      prev.bestSpotted === null ? cleanSpotted : Math.min(prev.bestSpotted, cleanSpotted),
    newBadgeCleared: true,
  };

  let unlockedNextLevel = false;
  const nextId = getNextLevelId(levelId);
  if (nextId && !updatedLevels[nextId].unlocked) {
    updatedLevels[nextId] = { ...updatedLevels[nextId], unlocked: true };
    unlockedNextLevel = true;
  }

  return {
    save: {
      ...current,
      version: SAVE_SCHEMA_VERSION,
      levels: updatedLevels,
    },
    isNewBestTime,
    isNewBestStars,
    unlockedNextLevel,
  };
}
