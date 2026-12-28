import type { FurnitureDef, LevelDef, Vec2 } from './types';

export interface Aabb2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function furnitureToAabb(f: FurnitureDef): Aabb2D {
  const halfW = f.w * 0.5;
  const halfD = f.d * 0.5;
  return {
    minX: f.x - halfW,
    maxX: f.x + halfW,
    minZ: f.z - halfD,
    maxZ: f.z + halfD,
  };
}

/**
 * Push a circle out of an axis-aligned box in 2D XZ space.
 * Returns updated position and whether a collision occurred.
 */
export function resolveCircleVsAabb(
  x: number,
  z: number,
  radius: number,
  box: Aabb2D
): { x: number; z: number; collided: boolean } {
  const closestX = Math.max(box.minX, Math.min(x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));

  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z, collided: false };
  }

  // If center is inside the box, push out along the shallowest axis
  if (distSq < 1e-8) {
    const leftPen = x - box.minX + radius;
    const rightPen = box.maxX - x + radius;
    const topPen = z - box.minZ + radius;
    const bottomPen = box.maxZ - z + radius;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
    if (minPen === leftPen) return { x: box.minX - radius, z, collided: true };
    if (minPen === rightPen) return { x: box.maxX + radius, z, collided: true };
    if (minPen === topPen) return { x, z: box.minZ - radius, collided: true };
    return { x, z: box.maxZ + radius, collided: true };
  }

  const dist = Math.sqrt(distSq);
  const overlap = radius - dist;
  return {
    x: x + (dx / dist) * overlap,
    z: z + (dz / dist) * overlap,
    collided: true,
  };
}

/**
 * Clamp circle strictly inside the room interior walls.
 */
export function clampInsideRoom(
  x: number,
  z: number,
  radius: number,
  level: LevelDef
): Vec2 {
  const halfW = level.width * 0.5;
  const halfD = level.depth * 0.5;
  return {
    x: Math.max(-halfW + radius, Math.min(halfW - radius, x)),
    z: Math.max(-halfD + radius, Math.min(halfD - radius, z)),
  };
}

/**
 * Resolve circle collisions against walls and relevant furniture.
 * For the mouse (isCat=false), hideable furniture is passable underneath.
 * For the cat (isCat=true), hideable furniture acts as a solid barrier.
 */
export function resolveWorldCollisions(
  x: number,
  z: number,
  radius: number,
  level: LevelDef,
  isCat: boolean
): Vec2 {
  let rx = x;
  let rz = z;

  // Run 2 iterations so corner slides resolve cleanly
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < level.furniture.length; i++) {
      const f = level.furniture[i];
      if (!isCat && f.hideable) continue;
      const box = furnitureToAabb(f);
      const res = resolveCircleVsAabb(rx, rz, radius, box);
      rx = res.x;
      rz = res.z;
    }
    const clamped = clampInsideRoom(rx, rz, radius, level);
    rx = clamped.x;
    rz = clamped.z;
  }

  return { x: rx, z: rz };
}

/**
 * Returns true when the mouse's center is tucked beneath hideable furniture.
 */
export function isPositionUnderHideable(
  x: number,
  z: number,
  playerY: number,
  level: LevelDef
): boolean {
  for (let i = 0; i < level.furniture.length; i++) {
    const f = level.furniture[i];
    if (!f.hideable) continue;
    const clearance = f.clearance ?? 1.2;
    if (playerY > clearance) continue;
    const margin = 0.08;
    if (
      x >= f.x - f.w * 0.5 + margin &&
      x <= f.x + f.w * 0.5 - margin &&
      z >= f.z - f.d * 0.5 + margin &&
      z <= f.z + f.d * 0.5 - margin
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Returns the lowest ceiling clearance directly above the player when under
 * hideable furniture, or null if open air.
 */
export function getOverheadClearance(
  x: number,
  z: number,
  level: LevelDef
): number | null {
  let lowest: number | null = null;
  for (let i = 0; i < level.furniture.length; i++) {
    const f = level.furniture[i];
    if (!f.hideable) continue;
    if (
      x >= f.x - f.w * 0.5 &&
      x <= f.x + f.w * 0.5 &&
      z >= f.z - f.d * 0.5 &&
      z <= f.z + f.d * 0.5
    ) {
      const c = f.clearance ?? 1.2;
      if (lowest === null || c < lowest) lowest = c;
    }
  }
  return lowest;
}

/**
 * Segment vs 2D AABB intersection (slab method).
 * Returns hit fraction t in [0, 1] or null if no hit.
 */
export function intersectSegmentAabb(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  box: Aabb2D
): number | null {
  const dx = bx - ax;
  const dz = bz - az;

  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (ax < box.minX || ax > box.maxX) return null;
  } else {
    const invD = 1 / dx;
    let t1 = (box.minX - ax) * invD;
    let t2 = (box.maxX - ax) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-8) {
    if (az < box.minZ || az > box.maxZ) return null;
  } else {
    const invD = 1 / dz;
    let t1 = (box.minZ - az) * invD;
    let t2 = (box.maxZ - az) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (tMin < 0 || tMin > 1) return null;
  return tMin;
}

/**
 * Checks whether a clear line of sight exists between A and B against
 * furniture flagged with blocksVision.
 */
export function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  level: LevelDef
): boolean {
  for (let i = 0; i < level.furniture.length; i++) {
    const f = level.furniture[i];
    if (!f.blocksVision) continue;
    const hit = intersectSegmentAabb(ax, az, bx, bz, furnitureToAabb(f));
    if (hit !== null && hit > 0.01 && hit < 0.99) {
      return false;
    }
  }
  return true;
}

/**
 * 3D segment vs axis-aligned box intersection used for the camera pull-in check
 * so the third-person camera never clips through walls or tall furniture.
 */
export function intersectSegmentAabb3D(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number
): number | null {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;

  let tMin = 0;
  let tMax = 1;

  const axes: [number, number, number, number][] = [
    [ax, dx, minX, maxX],
    [ay, dy, minY, maxY],
    [az, dz, minZ, maxZ],
  ];

  for (let i = 0; i < 3; i++) {
    const [o, d, minB, maxB] = axes[i];
    if (Math.abs(d) < 1e-8) {
      if (o < minB || o > maxB) return null;
    } else {
      const invD = 1 / d;
      let t1 = (minB - o) * invD;
      let t2 = (maxB - o) * invD;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }

  return tMin >= 0 && tMin <= 1 ? tMin : null;
}

/**
 * Computes the closest safe camera position along the ray from target to desired
 * so the camera never enters walls, ceiling, or solid blocking furniture.
 */
export function computeSafeCameraPosition(
  targetX: number,
  targetY: number,
  targetZ: number,
  desiredX: number,
  desiredY: number,
  desiredZ: number,
  level: LevelDef,
  margin = 0.35
): { x: number; y: number; z: number } {
  const halfW = level.width * 0.5 - margin;
  const halfD = level.depth * 0.5 - margin;
  const maxY = level.wallHeight - margin;
  const minY = 0.7;

  let bestT = 1.0;

  // Clip against room walls & ceiling
  const dx = desiredX - targetX;
  const dy = desiredY - targetY;
  const dz = desiredZ - targetZ;

  if (dx < -1e-6 && desiredX < -halfW) bestT = Math.min(bestT, (-halfW - targetX) / dx);
  if (dx > 1e-6 && desiredX > halfW) bestT = Math.min(bestT, (halfW - targetX) / dx);
  if (dz < -1e-6 && desiredZ < -halfD) bestT = Math.min(bestT, (-halfD - targetZ) / dz);
  if (dz > 1e-6 && desiredZ > halfD) bestT = Math.min(bestT, (halfD - targetZ) / dz);
  if (dy > 1e-6 && desiredY > maxY) bestT = Math.min(bestT, (maxY - targetY) / dy);
  if (dy < -1e-6 && desiredY < minY) bestT = Math.min(bestT, (minY - targetY) / dy);

  // Clip against tall furniture marked blocksCamera
  for (let i = 0; i < level.furniture.length; i++) {
    const f = level.furniture[i];
    if (!f.blocksCamera) continue;
    const hit = intersectSegmentAabb3D(
      targetX,
      targetY,
      targetZ,
      desiredX,
      desiredY,
      desiredZ,
      f.x - f.w * 0.5 - margin * 0.5,
      0,
      f.z - f.d * 0.5 - margin * 0.5,
      f.x + f.w * 0.5 + margin * 0.5,
      f.h + margin * 0.35,
      f.z + f.d * 0.5 + margin * 0.5
    );
    if (hit !== null && hit > 0.04) {
      bestT = Math.min(bestT, hit * 0.94);
    }
  }

  bestT = Math.max(0.22, Math.min(1.0, bestT));

  return {
    x: Math.max(-halfW, Math.min(halfW, targetX + dx * bestT)),
    y: Math.max(minY, Math.min(maxY, targetY + dy * bestT)),
    z: Math.max(-halfD, Math.min(halfD, targetZ + dz * bestT)),
  };
}
