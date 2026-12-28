import { rotateTowards, stepCatAI } from './catAI';
import { getOverheadClearance, isPositionUnderHideable, resolveWorldCollisions } from './collision';
import { GAME_CONFIG } from './config';
import type { HudSnapshot, InputState, LevelDef, SimulationState } from './types';

export function createSimulationState(level: LevelDef): SimulationState {
  return {
    level,
    phase: 'playing',
    elapsed: 0,
    lives: GAME_CONFIG.maxLives,
    maxLives: GAME_CONFIG.maxLives,
    spottedCount: 0,
    wasSpottedThisChase: false,
    cheeseCollected: 0,
    cheeseTotal: level.cheese.length,
    exitOpen: level.cheese.length === 0,
    hitstopTimer: 0,
    cameraTrauma: 0,
    cameraYaw: 0,
    damageSource: null,
    player: {
      x: level.spawn.x,
      y: 0,
      z: level.spawn.z,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: level.spawnFacing,
      radius: GAME_CONFIG.player.radius,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      stamina: GAME_CONFIG.player.maxStamina,
      maxStamina: GAME_CONFIG.player.maxStamina,
      isSprinting: false,
      isExhausted: false,
      isHidden: false,
      invulnTimer: 0,
      hurtTimer: 0,
      walkDistance: 0,
      squashX: 1,
      squashY: 1,
    },
    cat: {
      x: level.cat.spawn.x,
      z: level.cat.spawn.z,
      vx: 0,
      vz: 0,
      facing: level.cat.spawnFacing,
      radius: GAME_CONFIG.cat.radius,
      alertState: 'patrol',
      suspicion: 0,
      alertTimer: 0,
      searchTimer: 0,
      waypointIndex: 0,
      lastKnownX: level.cat.spawn.x,
      lastKnownZ: level.cat.spawn.z,
      heardNoiseTimer: 0,
      walkDistance: 0,
      stuckTimer: 0,
      prevX: level.cat.spawn.x,
      prevZ: level.cat.spawn.z,
      pounceCooldown: 0,
      sawPlayerHide: false,
    },
    cheeses: level.cheese.map((c) => ({
      id: c.id,
      x: c.x,
      z: c.z,
      collected: false,
    })),
    traps: level.traps.map((t) => ({
      id: t.id,
      x: t.x,
      z: t.z,
      rotationY: t.rotationY,
      triggered: false,
      cooldown: 0,
    })),
    events: [],
  };
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function applyDamage(
  sim: SimulationState,
  source: 'cat' | 'trap',
  knockFromX: number,
  knockFromZ: number
): void {
  const p = sim.player;
  if (p.invulnTimer > 0 || sim.phase !== 'playing') return;

  sim.lives = Math.max(0, sim.lives - 1);
  sim.damageSource = source;
  p.invulnTimer = GAME_CONFIG.player.invulnAfterHit;
  p.hurtTimer = GAME_CONFIG.player.hurtAnimDuration;
  sim.hitstopTimer =
    source === 'cat' ? GAME_CONFIG.hitstopCatchSeconds : GAME_CONFIG.hitstopTrapSeconds;
  sim.cameraTrauma = Math.min(1, sim.cameraTrauma + (source === 'cat' ? 0.85 : 0.65));

  // Push away cleanly from hazard
  const dx = p.x - knockFromX;
  const dz = p.z - knockFromZ;
  const len = Math.hypot(dx, dz) || 1;
  const knockSpeed = source === 'cat' ? 7.8 : 5.4;
  p.vx = (dx / len) * knockSpeed;
  p.vz = (dz / len) * knockSpeed;
  p.vy = source === 'cat' ? 4.8 : 4.2;
  p.grounded = false;
  p.squashX = 1.28;
  p.squashY = 0.72;

  if (source === 'cat') {
    sim.events.push({ type: 'caught', x: p.x, y: p.y + 0.5, z: p.z });
  } else {
    sim.events.push({ type: 'trapSnap', x: p.x, y: 0.25, z: p.z });
  }

  if (sim.lives <= 0) {
    sim.phase = 'lost';
    sim.events.push({ type: 'gameOver', x: p.x, y: p.y + 0.5, z: p.z });
  }
}

export function stepSimulation(
  sim: SimulationState,
  input: InputState,
  rawDt: number
): void {
  sim.events.length = 0;

  if (sim.phase !== 'playing') return;

  const dt = Math.min(Math.max(rawDt, 0), GAME_CONFIG.maxDeltaSeconds);
  if (dt <= 0) return;

  // Decay camera trauma in real time even during hitstop
  sim.cameraTrauma = Math.max(0, sim.cameraTrauma - dt * 1.9);

  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return;
  }

  sim.elapsed += dt;
  const p = sim.player;
  const cfg = GAME_CONFIG.player;

  // Timers
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.hurtTimer = Math.max(0, p.hurtTimer - dt);
  p.squashX = damp(p.squashX, 1, 14, dt);
  p.squashY = damp(p.squashY, 1, 14, dt);

  // Input magnitude normalization
  let inX = input.moveX;
  let inZ = input.moveZ;
  const inMag = Math.hypot(inX, inZ);
  if (inMag > 1) {
    inX /= inMag;
    inZ /= inMag;
  }
  const hasMoveInput = inMag > 0.08;

  // Transform screen-relative input using current cameraYaw
  const sinY = Math.sin(sim.cameraYaw);
  const cosY = Math.cos(sim.cameraYaw);
  const wishX = inX * cosY + inZ * sinY;
  const wishZ = -inX * sinY + inZ * cosY;

  // Stamina & sprint state
  const wantsSprint = input.sprint && hasMoveInput && !p.isExhausted;
  if (wantsSprint && p.stamina > 0) {
    p.isSprinting = true;
    p.stamina = Math.max(0, p.stamina - cfg.staminaDrainPerSecond * dt);
    if (p.stamina <= 0.1) {
      p.isExhausted = true;
      p.isSprinting = false;
    }
  } else {
    p.isSprinting = false;
    const regen = hasMoveInput
      ? cfg.staminaRegenPerSecond
      : cfg.staminaRegenPerSecond + cfg.staminaRegenIdleBonus;
    p.stamina = Math.min(p.maxStamina, p.stamina + regen * dt);
    if (p.isExhausted && p.stamina >= cfg.exhaustRecoveryThreshold) {
      p.isExhausted = false;
    }
  }

  // Horizontal velocity with crisp acceleration / deceleration
  const maxSpeed = p.isSprinting ? cfg.sprintSpeed : cfg.walkSpeed;
  const targetVx = hasMoveInput ? wishX * maxSpeed : 0;
  const targetVz = hasMoveInput ? wishZ * maxSpeed : 0;
  const accelRate = p.grounded
    ? hasMoveInput
      ? cfg.acceleration
      : cfg.deceleration
    : cfg.airControl;

  p.vx = damp(p.vx, targetVx, accelRate * 0.55, dt);
  p.vz = damp(p.vz, targetVz, accelRate * 0.55, dt);

  if (hasMoveInput) {
    const targetFacing = Math.atan2(wishX, wishZ);
    p.facing = rotateTowards(p.facing, targetFacing, cfg.turnSpeed * dt);
  }

  // Jump buffering & coyote time
  if (input.jumpPressed) {
    p.jumpBufferTimer = cfg.jumpBufferTime;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  if (p.grounded) {
    p.coyoteTimer = cfg.coyoteTime;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
    p.vy = cfg.jumpVelocity;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.squashX = 0.82;
    p.squashY = 1.24;
    sim.events.push({ type: 'jump', x: p.x, y: p.y, z: p.z });
  }

  // Variable jump height cut when released early
  if (!input.jumpHeld && p.vy > 0) {
    p.vy *= Math.pow(cfg.jumpCutMultiplier, dt * 8);
  }

  // Integrate vertical physics (respect overhead table/chair clearance so head never clips through!)
  const wasGrounded = p.grounded;
  p.vy -= cfg.gravity * dt;
  p.y += p.vy * dt;

  const overhead = getOverheadClearance(p.x, p.z, sim.level);
  if (overhead !== null) {
    const maxHeadY = Math.max(0.1, overhead - 0.56);
    if (p.y > maxHeadY) {
      p.y = maxHeadY;
      if (p.vy > 0) p.vy = 0;
    }
  }

  if (p.y <= 0) {
    p.y = 0;
    if (!wasGrounded && p.vy < -2.0) {
      p.squashX = 1.24;
      p.squashY = 0.78;
      sim.events.push({ type: 'land', x: p.x, y: 0, z: p.z });
    }
    p.vy = 0;
    p.grounded = true;
  }

  // Integrate horizontal position & resolve wall/furniture collisions
  const nextX = p.x + p.vx * dt;
  const nextZ = p.z + p.vz * dt;
  const resolved = resolveWorldCollisions(nextX, nextZ, p.radius, sim.level, false);
  const dxMoved = resolved.x - p.x;
  const dzMoved = resolved.z - p.z;
  p.x = resolved.x;
  p.z = resolved.z;

  // Step audio cadence synced to actual distance traveled
  const stepDist = Math.hypot(dxMoved, dzMoved);
  if (p.grounded && stepDist > 0.001) {
    const prevStep = Math.floor(
      p.walkDistance / (p.isSprinting ? cfg.stepIntervalSprint : cfg.stepIntervalWalk)
    );
    p.walkDistance += stepDist;
    const nextStep = Math.floor(
      p.walkDistance / (p.isSprinting ? cfg.stepIntervalSprint : cfg.stepIntervalWalk)
    );
    if (nextStep > prevStep) {
      sim.events.push({
        type: p.isSprinting ? 'sprintStep' : 'step',
        x: p.x,
        y: 0,
        z: p.z,
      });
    }
  }

  // Hiding check under elevated furniture
  const wasHidden = p.isHidden;
  p.isHidden = isPositionUnderHideable(p.x, p.z, p.y, sim.level);
  if (p.isHidden !== wasHidden) {
    sim.events.push({
      type: p.isHidden ? 'hideEnter' : 'hideExit',
      x: p.x,
      y: p.y + 0.3,
      z: p.z,
    });
  }

  // Collect cheese wedges
  for (let i = 0; i < sim.cheeses.length; i++) {
    const c = sim.cheeses[i];
    if (c.collected) continue;
    const dist = Math.hypot(p.x - c.x, p.z - c.z);
    if (
      dist <= GAME_CONFIG.cheese.pickupRadius &&
      p.y <= GAME_CONFIG.cheese.pickupHeightTolerance
    ) {
      c.collected = true;
      sim.cheeseCollected += 1;
      p.stamina = Math.min(p.maxStamina, p.stamina + 20);
      sim.events.push({ type: 'cheese', x: c.x, y: 0.55, z: c.z });

      if (!sim.exitOpen && sim.cheeseCollected >= sim.cheeseTotal) {
        sim.exitOpen = true;
        sim.events.push({
          type: 'exitOpen',
          x: sim.level.exit.x,
          y: 0.8,
          z: sim.level.exit.z,
        });
      }
    }
  }

  // Update mousetraps (jump over them to dodge!)
  for (let i = 0; i < sim.traps.length; i++) {
    const t = sim.traps[i];
    if (t.triggered) {
      t.cooldown -= dt;
      if (t.cooldown <= 0) {
        t.triggered = false;
        t.cooldown = 0;
      }
      continue;
    }

    const dist = Math.hypot(p.x - t.x, p.z - t.z);
    if (
      dist <= GAME_CONFIG.trap.radius + p.radius * 0.45 &&
      p.y < GAME_CONFIG.trap.jumpClearHeight
    ) {
      t.triggered = true;
      t.cooldown = GAME_CONFIG.trap.rearmCooldown;
      applyDamage(sim, 'trap', t.x, t.z);
    }
  }

  // Step Cat AI
  const catRes = stepCatAI(sim.cat, p, sim.level, dt, sim.events);
  if (catRes.newlySpotted && !sim.wasSpottedThisChase) {
    sim.spottedCount += 1;
    sim.wasSpottedThisChase = true;
  }
  if (sim.cat.alertState === 'patrol') {
    sim.wasSpottedThisChase = false;
  }
  if (catRes.caughtPlayer) {
    applyDamage(sim, 'cat', sim.cat.x, sim.cat.z);
  }

  // Exit mouse hole win check
  if (sim.phase === 'playing' && sim.exitOpen && p.y <= 1.4) {
    const ex = sim.level.exit.x;
    const ez = sim.level.exit.z;
    if (Math.hypot(p.x - ex, p.z - ez) <= sim.level.exit.triggerRadius) {
      sim.phase = 'won';
      sim.events.push({ type: 'win', x: ex, y: 0.6, z: ez });
    }
  }
}

export function buildHudSnapshot(sim: SimulationState): HudSnapshot {
  const p = sim.player;
  const catDist = Math.hypot(sim.cat.x - p.x, sim.cat.z - p.z);
  const exitDist = Math.hypot(sim.level.exit.x - p.x, sim.level.exit.z - p.z);
  return {
    cheeseCollected: sim.cheeseCollected,
    cheeseTotal: sim.cheeseTotal,
    lives: sim.lives,
    maxLives: sim.maxLives,
    staminaRatio: p.stamina / p.maxStamina,
    isExhausted: p.isExhausted,
    isSprinting: p.isSprinting,
    isHidden: p.isHidden,
    elapsed: sim.elapsed,
    spottedCount: sim.spottedCount,
    exitOpen: sim.exitOpen,
    catAlertState: sim.cat.alertState,
    catSuspicion: sim.cat.suspicion,
    catDistance: catDist,
    damageFlash: p.hurtTimer > 0.25,
    exitDistance: exitDist,
  };
}
