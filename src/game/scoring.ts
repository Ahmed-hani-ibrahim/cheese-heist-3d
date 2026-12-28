import type { StarThresholds } from './types';

/**
 * Calculates 1-3 stars earned upon completing a level:
 * - 1 star: Completed the level (always awarded on win)
 * - 2 stars: Beat twoStarTime OR kept spottedCount <= twoStarMaxSpotted
 * - 3 stars: Beat threeStarTime AND kept spottedCount <= threeStarMaxSpotted
 */
export function calculateStars(
  clearTimeSeconds: number,
  spottedCount: number,
  thresholds: StarThresholds
): number {
  const time = Math.max(0, Number.isFinite(clearTimeSeconds) ? clearTimeSeconds : Infinity);
  const spotted = Math.max(0, Math.floor(Number.isFinite(spottedCount) ? spottedCount : 99));

  if (time <= thresholds.threeStarTime && spotted <= thresholds.threeStarMaxSpotted) {
    return 3;
  }

  if (time <= thresholds.twoStarTime && spotted <= thresholds.twoStarMaxSpotted) {
    return 2;
  }

  return 1;
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTimeDetailed(seconds: number): string {
  const clamped = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped - Math.floor(clamped)) * 10);
  return `${mins}:${secs.toString().padStart(2, '0')}.${tenths}`;
}
