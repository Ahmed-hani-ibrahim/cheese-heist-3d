import { GAME_CONFIG } from './config';
import { hasLineOfSight, resolveWorldCollisions } from './collision';
import type { CatState, GameEvent, LevelDef, PlayerState } from './types';

export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function rotateTowards(current: number, target: number, maxStep: number): number {
  const diff = normalizeAngle(target - current);
  if (Math.abs(diff) <= maxStep) return normalizeAngle(target);
  return normalizeAngle(current + Math.sign(diff) * maxStep);
}

/**
 * Checks whether the player lies inside the cat's vision cone and unobstructed by solid furniture.
 * Hiding under furniture blocks detection unless the cat is chasing closely or saw the mouse dive under.
 */
export function canCatSeePlayer(
  cat: CatState,
  player: PlayerState,
  level: LevelDef
): boolean {
  const dx = player.x - cat.x;
  const dz = player.z - cat.z;
  const distSq = dx * dx + dz * dz;
  const range = level.cat.visionRange;

  if (distSq > range * range) return false;

  const dist = Math.sqrt(distSq);

  // If hidden under furniture, only detect if the cat was chasing super close
  if (player.isHidden) {
    if (cat.alertState === 'chase' && cat.sawPlayerHide && dist < GAME_CONFIG.cat.closeRevealDistance) {
      return hasLineOfSight(cat.x, cat.z, player.x, player.z, level);
    }
    return false;
  }

  // Extremely close proximity (touching whiskers range) always alerts if LoS is clear
  if (dist < 1.55) {
    return hasLineOfSight(cat.x, cat.z, player.x, player.z, level);
  }

  const angleToPlayer = Math.atan2(dx, dz);
  const angleDiff = Math.abs(normalizeAngle(angleToPlayer - cat.facing));
  if (angleDiff > level.cat.visionHalfAngleRad) {
    return false;
  }

  return hasLineOfSight(cat.x, cat.z, player.x, player.z, level);
}

/**
 * Checks whether the cat can hear the player sprinting.
 */
export function canCatHearPlayer(
  cat: CatState,
  player: PlayerState,
  level: LevelDef
): boolean {
  if (!player.isSprinting || !player.grounded) return false;
  const speedSq = player.vx * player.vx + player.vz * player.vz;
  if (speedSq < 4.0) return false;

  const dx = player.x - cat.x;
  const dz = player.z - cat.z;
  const radius = level.cat.hearingRadius * GAME_CONFIG.cat.hearingSprintMultiplier;
  return dx * dx + dz * dz <= radius * radius;
}

export interface CatStepResult {
  newlySpotted: boolean;
  caughtPlayer: boolean;
}

export function stepCatAI(
  cat: CatState,
  player: PlayerState,
  level: LevelDef,
  dt: number,
  events: GameEvent[]
): CatStepResult {
  let newlySpotted = false;
  let caughtPlayer = false;

  cat.pounceCooldown = Math.max(0, cat.pounceCooldown - dt);
  cat.heardNoiseTimer = Math.max(0, cat.heardNoiseTimer - dt);

  const seesPlayer = player.invulnTimer <= 0 && canCatSeePlayer(cat, player, level);
  const hearsPlayer = player.invulnTimer <= 0 && canCatHearPlayer(cat, player, level);

  // Track if cat saw the player slip under hideable furniture during active chase
  if (player.isHidden) {
    const d = Math.hypot(player.x - cat.x, player.z - cat.z);
    if (cat.alertState === 'chase' && d < GAME_CONFIG.cat.closeRevealDistance && hasLineOfSight(cat.x, cat.z, player.x, player.z, level)) {
      cat.sawPlayerHide = true;
    } else if (d > GAME_CONFIG.cat.closeRevealDistance + 1.4) {
      cat.sawPlayerHide = false;
    }
  } else {
    cat.sawPlayerHide = false;
  }

  // Update suspicion & alert state transitions
  if (seesPlayer) {
    const dist = Math.hypot(player.x - cat.x, player.z - cat.z);
    const proximityBoost = 1 + Math.max(0, 1 - dist / level.cat.visionRange) * 1.4;
    cat.lastKnownX = player.x;
    cat.lastKnownZ = player.z;
    cat.alertTimer = GAME_CONFIG.cat.loseSightGrace;

    if (cat.alertState === 'patrol') {
      cat.alertState = 'suspicious';
      cat.suspicion = Math.min(1, cat.suspicion + level.cat.suspicionFillRate * proximityBoost * dt);
      events.push({ type: 'catSuspicious', x: cat.x, y: 1.4, z: cat.z });
    } else if (cat.alertState === 'suspicious' || cat.alertState === 'search') {
      cat.suspicion = Math.min(1, cat.suspicion + level.cat.suspicionFillRate * proximityBoost * dt);
      if (cat.suspicion >= 1 || dist < 3.0) {
        cat.alertState = 'chase';
        cat.suspicion = 1;
        newlySpotted = true;
        events.push({ type: 'catChase', x: cat.x, y: 1.5, z: cat.z });
      }
    } else if (cat.alertState === 'chase') {
      cat.suspicion = 1;
    }
  } else if (hearsPlayer) {
    cat.lastKnownX = player.x;
    cat.lastKnownZ = player.z;
    cat.heardNoiseTimer = 0.8;
    cat.suspicion = Math.min(0.88, cat.suspicion + 0.55 * dt + 0.14);
    if (cat.alertState === 'patrol') {
      cat.alertState = 'suspicious';
      cat.alertTimer = 2.0;
      events.push({ type: 'catSuspicious', x: cat.x, y: 1.4, z: cat.z });
    } else if (cat.alertState === 'search') {
      cat.searchTimer = Math.max(cat.searchTimer, 2.5);
    }
  } else {
    // No sight or sound
    if (cat.alertState === 'chase') {
      cat.alertTimer -= dt;
      if (cat.alertTimer <= 0 || player.isHidden) {
        cat.alertState = 'search';
        cat.searchTimer = level.cat.searchDuration;
        cat.suspicion = 0.65;
      }
    } else if (cat.alertState === 'suspicious') {
      cat.suspicion = Math.max(0, cat.suspicion - level.cat.suspicionDecayRate * dt);
      cat.alertTimer -= dt;
      if (cat.suspicion <= 0.02 && cat.alertTimer <= 0) {
        cat.alertState = 'patrol';
        cat.suspicion = 0;
        events.push({ type: 'catLose', x: cat.x, y: 1.3, z: cat.z });
      }
    } else if (cat.alertState === 'search') {
      cat.searchTimer -= dt;
      cat.suspicion = Math.max(0.15, (cat.searchTimer / level.cat.searchDuration) * 0.65);
      if (cat.searchTimer <= 0) {
        cat.alertState = 'patrol';
        cat.suspicion = 0;
        events.push({ type: 'catLose', x: cat.x, y: 1.3, z: cat.z });
      }
    } else {
      cat.suspicion = Math.max(0, cat.suspicion - level.cat.suspicionDecayRate * dt);
    }
  }

  // Determine navigation target and speed by state
  let targetX = cat.x;
  let targetZ = cat.z;
  let moveSpeed = 0;
  let lookingAround = false;

  if (cat.alertState === 'patrol') {
    const wp = level.cat.waypoints[cat.waypointIndex % level.cat.waypoints.length];
    targetX = wp.x;
    targetZ = wp.z;
    moveSpeed = level.cat.patrolSpeed;
    const distToWp = Math.hypot(targetX - cat.x, targetZ - cat.z);
    if (distToWp < GAME_CONFIG.cat.waypointReachDist) {
      cat.waypointIndex = (cat.waypointIndex + 1) % level.cat.waypoints.length;
    }
  } else if (cat.alertState === 'suspicious') {
    targetX = cat.lastKnownX;
    targetZ = cat.lastKnownZ;
    const dist = Math.hypot(targetX - cat.x, targetZ - cat.z);
    if (dist > 0.85) {
      moveSpeed = level.cat.suspiciousSpeed;
    } else {
      lookingAround = true;
    }
  } else if (cat.alertState === 'chase') {
    targetX = seesPlayer ? player.x : cat.lastKnownX;
    targetZ = seesPlayer ? player.z : cat.lastKnownZ;
    moveSpeed = level.cat.chaseSpeed;
  } else if (cat.alertState === 'search') {
    targetX = cat.lastKnownX;
    targetZ = cat.lastKnownZ;
    const dist = Math.hypot(targetX - cat.x, targetZ - cat.z);
    if (dist > 1.05) {
      moveSpeed = level.cat.searchSpeed;
    } else {
      lookingAround = true;
    }
  }

  // Move and rotate cat
  if (lookingAround) {
    cat.vx = 0;
    cat.vz = 0;
    const sweep = Math.sin(cat.searchTimer * 2.6 + cat.alertTimer * 2.0) * 1.35;
    cat.facing = rotateTowards(cat.facing, cat.facing + sweep * dt * 2.5, level.cat.turnRate * 0.7 * dt);
  } else {
    const dx = targetX - cat.x;
    const dz = targetZ - cat.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.05 && moveSpeed > 0) {
      const desiredAngle = Math.atan2(dx, dz);
      cat.facing = rotateTowards(cat.facing, desiredAngle, level.cat.turnRate * dt);

      const dirX = dx / dist;
      const dirZ = dz / dist;
      const nextX = cat.x + dirX * moveSpeed * dt;
      const nextZ = cat.z + dirZ * moveSpeed * dt;

      const resolved = resolveWorldCollisions(nextX, nextZ, cat.radius, level, true);
      const movedX = resolved.x - cat.x;
      const movedZ = resolved.z - cat.z;
      cat.x = resolved.x;
      cat.z = resolved.z;
      cat.vx = dt > 1e-5 ? movedX / dt : 0;
      cat.vz = dt > 1e-5 ? movedZ / dt : 0;
      cat.walkDistance += Math.hypot(movedX, movedZ);
    } else {
      cat.vx = 0;
      cat.vz = 0;
    }
  }

  // Stuck recovery: if trying to move but barely displaced, advance waypoint or drop to patrol
  if (!lookingAround && moveSpeed > 0) {
    cat.stuckTimer += dt;
    if (cat.stuckTimer >= GAME_CONFIG.cat.stuckCheckSeconds) {
      const disp = Math.hypot(cat.x - cat.prevX, cat.z - cat.prevZ);
      cat.prevX = cat.x;
      cat.prevZ = cat.z;
      cat.stuckTimer = 0;
      if (disp < GAME_CONFIG.cat.stuckMoveThreshold) {
        if (cat.alertState === 'patrol') {
          cat.waypointIndex = (cat.waypointIndex + 1) % level.cat.waypoints.length;
        } else if (cat.alertState === 'search' || cat.alertState === 'suspicious') {
          cat.alertState = 'patrol';
          cat.waypointIndex = (cat.waypointIndex + 1) % level.cat.waypoints.length;
        } else if (cat.alertState === 'chase' && !seesPlayer) {
          cat.alertState = 'search';
          cat.searchTimer = level.cat.searchDuration * 0.7;
        }
      }
    }
  } else {
    cat.stuckTimer = 0;
    cat.prevX = cat.x;
    cat.prevZ = cat.z;
  }

  if (cat.alertState === 'patrol') {
    cat.sawPlayerHide = false;
  }

  // Check catch condition (cannot catch mouse tucked safely beneath hideable furniture unless seen diving closely)
  const distToPlayer = Math.hypot(player.x - cat.x, player.z - cat.z);
  const canGrab = !player.isHidden || cat.sawPlayerHide;
  if (
    player.invulnTimer <= 0 &&
    cat.pounceCooldown <= 0 &&
    canGrab &&
    distToPlayer <= GAME_CONFIG.cat.catchDistance &&
    player.y < 1.35
  ) {
    caughtPlayer = true;
    cat.sawPlayerHide = false;
    cat.pounceCooldown = GAME_CONFIG.cat.pounceCooldown;
    cat.alertState = 'search';
    cat.searchTimer = 1.8;
    cat.lastKnownX = player.x;
    cat.lastKnownZ = player.z;
  }

  return { newlySpotted, caughtPlayer };
}
