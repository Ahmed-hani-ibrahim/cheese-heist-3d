import test from 'node:test';
import assert from 'node:assert/strict';
import { canCatHearPlayer, canCatSeePlayer, stepCatAI } from './catAI';
import {
  computeSafeCameraPosition,
  furnitureToAabb,
  getOverheadClearance,
  intersectSegmentAabb,
  isPositionUnderHideable,
  resolveWorldCollisions,
} from './collision';
import { GAME_CONFIG } from './config';
import { createSimulationState, stepSimulation } from './engine';
import { getLevelById, LEVELS } from './levels';
import { calculateStars, formatTime, formatTimeDetailed } from './scoring';
import {
  createDefaultSaveData,
  loadSaveData,
  parseSaveData,
  persistSaveData,
  recordLevelCompletion,
  type StorageLike,
} from './storage';
import type { GameEvent, InputState } from './types';

const IDLE_INPUT: InputState = {
  moveX: 0,
  moveZ: 0,
  sprint: false,
  jumpPressed: false,
  jumpHeld: false,
};

// ---------------- Cat AI ----------------

test('cat sees player directly in front inside vision cone and range', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  sim.cat.x = 0;
  sim.cat.z = 4.5;
  sim.cat.facing = Math.PI * 0.5; // Facing +X
  sim.player.x = 4.0;
  sim.player.z = 4.5;
  sim.player.isHidden = false;

  assert.equal(canCatSeePlayer(sim.cat, sim.player, level), true);
});

test('cat does NOT see player outside vision angle or behind it', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  sim.cat.x = 0;
  sim.cat.z = 4.5;
  sim.cat.facing = Math.PI * 0.5; // Facing +X
  sim.player.x = -4.0; // Directly behind
  sim.player.z = 4.5;
  sim.player.isHidden = false;

  assert.equal(canCatSeePlayer(sim.cat, sim.player, level), false);
});

test('cat vision cone is blocked by solid vision-blocking furniture', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  // Central kitchen island sits at x=1.8, z=-1.4, w=4.8, d=2.8, blocksVision=true
  sim.cat.x = -2.2;
  sim.cat.z = -1.4;
  sim.cat.facing = Math.PI * 0.5; // Facing +X right through island
  sim.player.x = 5.0;
  sim.player.z = -1.4;
  sim.player.isHidden = false;

  assert.equal(canCatSeePlayer(sim.cat, sim.player, level), false);
});

test('cat cannot spot hidden player under table unless saw them hide close during chase', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  // Dining table sits at (-4.2, 3.8), hideable=true
  sim.player.x = -4.2;
  sim.player.z = 3.8;
  sim.player.y = 0;
  sim.player.isHidden = isPositionUnderHideable(-4.2, 3.8, 0, level);
  assert.equal(sim.player.isHidden, true);

  sim.cat.x = -4.2;
  sim.cat.z = 0.5;
  sim.cat.facing = 0; // Facing +Z toward table
  sim.cat.alertState = 'patrol';
  assert.equal(canCatSeePlayer(sim.cat, sim.player, level), false);

  // Even during patrol at close distance, hidden protects player
  sim.cat.z = 2.0;
  assert.equal(canCatSeePlayer(sim.cat, sim.player, level), false);

  // Only if actively chasing and saw them dive under up close
  sim.cat.alertState = 'chase';
  sim.cat.sawPlayerHide = true;
  assert.equal(canCatSeePlayer(sim.cat, sim.player, level), true);
});

test('cat hears sprinting player within hearing radius but not slow walking', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  sim.cat.x = 0;
  sim.cat.z = 0;
  sim.player.x = 3.5;
  sim.player.z = 0;
  sim.player.grounded = true;
  sim.player.vx = 6.5;
  sim.player.vz = 0;
  sim.player.isSprinting = true;

  assert.equal(canCatHearPlayer(sim.cat, sim.player, level), true);

  sim.player.isSprinting = false;
  sim.player.vx = 3.0;
  assert.equal(canCatHearPlayer(sim.cat, sim.player, level), false);
});

test('cat transitions patrol -> suspicious -> chase -> search -> patrol', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  const events: GameEvent[] = [];

  // Place player openly ahead of cat
  sim.cat.x = -2.0;
  sim.cat.z = 6.5;
  sim.cat.facing = Math.PI * 0.5;
  sim.player.x = 2.0;
  sim.player.z = 6.5;
  sim.player.isHidden = false;

  // Step 1: becomes suspicious
  stepCatAI(sim.cat, sim.player, level, 0.1, events);
  assert.equal(sim.cat.alertState, 'suspicious');

  // Continue seeing player until chase triggers
  let spotted = false;
  for (let i = 0; i < 20; i++) {
    const res = stepCatAI(sim.cat, sim.player, level, 0.1, events);
    if (res.newlySpotted) spotted = true;
  }
  assert.equal(sim.cat.alertState, 'chase');
  assert.equal(spotted, true);

  // Move player out of sight and under table -> enters search
  sim.player.x = -4.2;
  sim.player.z = 3.8;
  sim.player.isHidden = true;
  stepCatAI(sim.cat, sim.player, level, 0.2, events);
  assert.equal(sim.cat.alertState, 'search');

  // Wait past search duration -> returns to patrol
  for (let i = 0; i < 50; i++) {
    stepCatAI(sim.cat, sim.player, level, 0.1, events);
  }
  assert.equal(sim.cat.alertState, 'patrol');
});

// ---------------- Scoring ----------------

test('star rating awards 3, 2, or 1 star accurately', () => {
  const thresholds = {
    threeStarTime: 50,
    twoStarTime: 80,
    threeStarMaxSpotted: 0,
    twoStarMaxSpotted: 2,
  };

  assert.equal(calculateStars(42, 0, thresholds), 3);
  assert.equal(calculateStars(50, 0, thresholds), 3);
  assert.equal(calculateStars(42, 1, thresholds), 2);
  assert.equal(calculateStars(65, 2, thresholds), 2);
  assert.equal(calculateStars(90, 0, thresholds), 1);
  assert.equal(calculateStars(40, 3, thresholds), 1);
  assert.equal(calculateStars(Number.NaN, -1, thresholds), 1);
});

test('time formatting outputs clean tabular strings', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(65.9), '1:05');
  assert.equal(formatTimeDetailed(65.47), '1:05.4');
});

// ---------------- Saving & Corruption Handling ----------------

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('storage handles missing, malformed, and corrupted JSON safely', () => {
  const defaults = createDefaultSaveData();
  assert.equal(defaults.levels.kitchen.unlocked, true);
  assert.equal(defaults.levels.pantry.unlocked, false);

  assert.deepEqual(parseSaveData(null), defaults);
  assert.deepEqual(parseSaveData('{not valid json!!!'), defaults);
  assert.deepEqual(parseSaveData('[]'), defaults);

  // Out-of-range settings & invalid graphics preset get clamped/reset safely
  const sanitized = parseSaveData(
    JSON.stringify({
      version: 99,
      settings: {
        musicVolume: 5.5,
        sfxVolume: -2,
        graphicsQuality: 'ultra-mega',
        reduceMotion: true,
      },
      levels: {
        kitchen: { completed: true, bestStars: 8, bestTime: 39.2, bestSpotted: 0 },
      },
    })
  );
  assert.equal(sanitized.settings.musicVolume, 1);
  assert.equal(sanitized.settings.sfxVolume, 0);
  assert.equal(sanitized.settings.graphicsQuality, 'medium');
  assert.equal(sanitized.settings.reduceMotion, true);
  assert.equal(sanitized.levels.kitchen.bestStars, 3);
  assert.equal(sanitized.levels.kitchen.bestTime, 39.2);
  // Progression consistency: completing kitchen unlocks pantry
  assert.equal(sanitized.levels.pantry.unlocked, true);
});

test('save round-trips cleanly and records completion improvements', () => {
  const mem = createMemoryStorage();
  const initial = loadSaveData(mem);
  const res1 = recordLevelCompletion(initial, 'kitchen', 2, 62.5, 1);
  assert.equal(res1.isNewBestStars, true);
  assert.equal(res1.isNewBestTime, true);
  assert.equal(res1.unlockedNextLevel, true);
  assert.equal(persistSaveData(res1.save, mem), true);

  const loaded = loadSaveData(mem);
  assert.equal(loaded.levels.kitchen.bestStars, 2);
  assert.equal(loaded.levels.kitchen.bestTime, 62.5);
  assert.equal(loaded.levels.pantry.unlocked, true);

  const res2 = recordLevelCompletion(loaded, 'kitchen', 3, 44.0, 0);
  assert.equal(res2.isNewBestStars, true);
  assert.equal(res2.isNewBestTime, true);
  assert.equal(res2.unlockedNextLevel, false);
  assert.equal(res2.save.levels.kitchen.bestStars, 3);
  assert.equal(res2.save.levels.kitchen.bestTime, 44.0);
});

// ---------------- Level Integrity, Camera, Cheese, Traps & Win/Loss ----------------

test('all four levels have open spawns, unique IDs, and valid camera bounds', () => {
  assert.equal(LEVELS.length, 4);
  const ids = new Set(LEVELS.map((l) => l.id));
  assert.equal(ids.size, LEVELS.length);
  for (const lvl of LEVELS) {
    assert.ok(lvl.cheese.length >= 5, `${lvl.id} should have enough cheese`);
    assert.ok(lvl.traps.length >= 4, `${lvl.id} should have traps`);
    assert.ok(lvl.cat.waypoints.length >= 3, `${lvl.id} should have patrol loop`);

    const cam = computeSafeCameraPosition(
      lvl.spawn.x,
      0.8,
      lvl.spawn.z,
      lvl.spawn.x - 40,
      20,
      lvl.spawn.z + 40,
      lvl
    );
    assert.ok(Math.abs(cam.x) < lvl.width * 0.5);
    assert.ok(Math.abs(cam.z) < lvl.depth * 0.5);
    assert.ok(cam.y < lvl.wallHeight);
  }
});

test('collecting all cheese opens exit and reaching mouse hole wins', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  // Park cat far away
  sim.cat.x = 10;
  sim.cat.z = 8;

  for (const c of sim.cheeses) {
    sim.player.x = c.x;
    sim.player.z = c.z;
    sim.player.y = 0;
    stepSimulation(sim, IDLE_INPUT, 0.016);
  }

  assert.equal(sim.cheeseCollected, sim.cheeseTotal);
  assert.equal(sim.exitOpen, true);
  assert.equal(sim.phase, 'playing');

  // Jumping high above the mouse hole should not trigger win
  sim.player.x = level.exit.x;
  sim.player.z = level.exit.z;
  sim.player.y = 2.0;
  stepSimulation(sim, IDLE_INPUT, 0.016);
  assert.equal(sim.phase, 'playing');

  // Walk into mouse hole exit at floor height
  sim.player.y = 0;
  stepSimulation(sim, IDLE_INPUT, 0.016);
  assert.equal(sim.phase, 'won');
});

test('jumping clears mousetrap while ground contact snaps trap and costs a life', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  sim.cat.x = 10;
  sim.cat.z = 8;

  const trap = sim.traps[0];
  // Above trap jump clearance
  sim.player.x = trap.x;
  sim.player.z = trap.z;
  sim.player.y = 0.85;
  stepSimulation(sim, IDLE_INPUT, 0.016);
  assert.equal(sim.lives, 3);
  assert.equal(trap.triggered, false);

  // Drop straight onto armed trap
  sim.player.y = 0;
  sim.player.invulnTimer = 0;
  stepSimulation(sim, IDLE_INPUT, 0.016);
  assert.equal(sim.lives, 2);
  assert.equal(trap.triggered, true);
});

test('all levels have zero stuck gaps, obstacle-free cat patrols, and reachable cheese & exit', () => {
  const pR = GAME_CONFIG.player.radius;
  const cR = GAME_CONFIG.cat.radius;
  const minPGap = pR * 2 + 0.08;

  const boxOverlap = (a: { minX: number; maxX: number; minZ: number; maxZ: number }, b: { minX: number; maxX: number; minZ: number; maxZ: number }) =>
    a.minX < b.maxX - 0.001 && a.maxX > b.minX + 0.001 && a.minZ < b.maxZ - 0.001 && a.maxZ > b.minZ + 0.001;

  const gapBetween = (a: { minX: number; maxX: number; minZ: number; maxZ: number }, b: { minX: number; maxX: number; minZ: number; maxZ: number }) => {
    const dx = Math.max(0, Math.max(a.minX - b.maxX, b.minX - a.maxX));
    const dz = Math.max(0, Math.max(a.minZ - b.maxZ, b.minZ - a.maxZ));
    if (dx === 0 && dz === 0) return -1;
    return dx === 0 ? dz : dz === 0 ? dx : Math.hypot(dx, dz);
  };

  for (const lvl of LEVELS) {
    const halfW = lvl.width * 0.5;
    const halfD = lvl.depth * 0.5;
    const walls = [
      { id: 'WALL_W', minX: -halfW - 1, maxX: -halfW, minZ: -halfD, maxZ: halfD },
      { id: 'WALL_E', minX: halfW, maxX: halfW + 1, minZ: -halfD, maxZ: halfD },
      { id: 'WALL_N', minX: -halfW, maxX: halfW, minZ: -halfD - 1, maxZ: -halfD },
      { id: 'WALL_S', minX: -halfW, maxX: halfW, minZ: halfD, maxZ: halfD + 1 },
    ];

    // No solid furniture overlaps or narrow player-stuck gaps
    for (let i = 0; i < lvl.furniture.length; i++) {
      const fi = lvl.furniture[i];
      const a = furnitureToAabb(fi);
      assert.ok(
        a.minX >= -halfW - 0.01 && a.maxX <= halfW + 0.01 && a.minZ >= -halfD - 0.01 && a.maxZ <= halfD + 0.01,
        `${lvl.id}: ${fi.id} must stay inside room bounds`
      );
      for (let j = i + 1; j < lvl.furniture.length; j++) {
        const fj = lvl.furniture[j];
        const b = furnitureToAabb(fj);
        if (boxOverlap(a, b)) {
          assert.ok(fi.hideable && fj.hideable, `${lvl.id}: non-hideable overlap ${fi.id} / ${fj.id}`);
        } else if (!fi.hideable && !fj.hideable) {
          const g = gapBetween(a, b);
          assert.ok(
            g <= 0.02 || g >= minPGap,
            `${lvl.id}: narrow stuck gap (${g.toFixed(2)}) between ${fi.id} and ${fj.id}`
          );
        }
      }
      if (!fi.hideable) {
        for (const w of walls) {
          const g = gapBetween(a, w);
          assert.ok(
            g <= 0.02 || g >= minPGap,
            `${lvl.id}: narrow wall gap (${g.toFixed(2)}) between ${fi.id} and ${w.id}`
          );
        }
      }
    }

    // Spawn, cheese, traps clear of colliders
    const checkClear = (label: string, x: number, z: number, r: number, isCat: boolean) => {
      const res = resolveWorldCollisions(x, z, r, lvl, isCat);
      assert.ok(Math.hypot(res.x - x, res.z - z) <= 0.02, `${lvl.id}: ${label} overlaps obstacle`);
    };
    checkClear('spawn', lvl.spawn.x, lvl.spawn.z, pR, false);
    checkClear('catSpawn', lvl.cat.spawn.x, lvl.cat.spawn.z, cR, true);
    for (const ch of lvl.cheese) checkClear(`cheese:${ch.id}`, ch.x, ch.z, pR, false);
    for (const tr of lvl.traps) {
      checkClear(`trap:${tr.id}`, tr.x, tr.z, 0.35, false);
      assert.ok(Math.hypot(tr.x - lvl.spawn.x, tr.z - lvl.spawn.z) >= 2.2, `${lvl.id}: trap ${tr.id} too close to spawn`);
    }

    // Cat patrol waypoints and segments clear of all furniture
    const wps = lvl.cat.waypoints;
    for (let i = 0; i < wps.length; i++) {
      const wp = wps[i];
      const next = wps[(i + 1) % wps.length];
      assert.equal(isPositionUnderHideable(wp.x, wp.z, 0, lvl), false, `${lvl.id}: wp${i} under hideable`);
      for (const f of lvl.furniture) {
        const a = furnitureToAabb(f);
        const exp = { minX: a.minX - cR + 0.05, maxX: a.maxX + cR - 0.05, minZ: a.minZ - cR + 0.05, maxZ: a.maxZ + cR - 0.05 };
        const inside = wp.x > exp.minX && wp.x < exp.maxX && wp.z > exp.minZ && wp.z < exp.maxZ;
        assert.equal(inside, false, `${lvl.id}: wp${i} inside ${f.id}`);
        const hit = intersectSegmentAabb(wp.x, wp.z, next.x, next.z, exp);
        assert.equal(hit, null, `${lvl.id}: segment wp${i}->wp${(i + 1) % wps.length} blocked by ${f.id}`);
      }
    }

    // BFS reachability on 0.25m grid
    const step = 0.25;
    const cols = Math.floor(lvl.width / step);
    const rows = Math.floor(lvl.depth / step);
    const toKey = (ix: number, iz: number) => ix + iz * cols;
    const walkable = (ix: number, iz: number) => {
      const x = -halfW + (ix + 0.5) * step;
      const z = -halfD + (iz + 0.5) * step;
      const res = resolveWorldCollisions(x, z, pR, lvl, false);
      return Math.hypot(res.x - x, res.z - z) < 0.03;
    };
    const sIx = Math.floor((lvl.spawn.x + halfW) / step);
    const sIz = Math.floor((lvl.spawn.z + halfD) / step);
    const visited = new Uint8Array(cols * rows);
    const q: number[] = [toKey(sIx, sIz)];
    visited[toKey(sIx, sIz)] = 1;
    while (q.length) {
      const k = q.pop()!;
      const ix = k % cols;
      const iz = Math.floor(k / cols);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = ix + dx;
        const nz = iz + dz;
        if (nx < 0 || nz < 0 || nx >= cols || nz >= rows) continue;
        const nk = toKey(nx, nz);
        if (visited[nk] || !walkable(nx, nz)) continue;
        visited[nk] = 1;
        q.push(nk);
      }
    }
    const canReach = (tx: number, tz: number, radius: number) => {
      for (let iz = 0; iz < rows; iz++) {
        for (let ix = 0; ix < cols; ix++) {
          if (!visited[toKey(ix, iz)]) continue;
          const x = -halfW + (ix + 0.5) * step;
          const z = -halfD + (iz + 0.5) * step;
          if (Math.hypot(x - tx, z - tz) <= radius) return true;
        }
      }
      return false;
    };
    for (const ch of lvl.cheese) {
      assert.equal(canReach(ch.x, ch.z, GAME_CONFIG.cheese.pickupRadius), true, `${lvl.id}: cheese ${ch.id} unreachable`);
    }
    assert.equal(canReach(lvl.exit.x, lvl.exit.z, lvl.exit.triggerRadius), true, `${lvl.id}: exit unreachable`);
  }
});

test('jumping under hideable table clamps height below tabletop clearance', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  sim.cat.x = 10;
  sim.cat.z = 8;

  // Center under dining table (-4.2, 3.8, clearance=1.65)
  sim.player.x = -4.2;
  sim.player.z = 3.8;
  sim.player.y = 0;
  sim.player.grounded = true;
  const overhead = getOverheadClearance(sim.player.x, sim.player.z, level);
  assert.equal(overhead, 1.65);

  const jumpInput: InputState = { ...IDLE_INPUT, jumpPressed: true, jumpHeld: true };
  for (let i = 0; i < 30; i++) {
    stepSimulation(sim, i === 0 ? jumpInput : { ...IDLE_INPUT, jumpHeld: true }, 0.02);
    assert.ok(sim.player.y <= 1.65 - 0.56 + 0.001, `player clipped into tabletop at y=${sim.player.y}`);
  }
});

test('fresh simulation state resets mid-level progress and cat memory cleanly', () => {
  const level = getLevelById('pantry');
  const sim = createSimulationState(level);
  sim.elapsed = 42.5;
  sim.lives = 1;
  sim.spottedCount = 3;
  sim.damageSource = 'trap';
  sim.cat.alertState = 'chase';
  sim.cat.sawPlayerHide = true;
  sim.cheeses[0].collected = true;
  sim.cheeseCollected = 1;
  sim.traps[0].triggered = true;
  sim.phase = 'lost';

  const fresh = createSimulationState(level);
  assert.equal(fresh.elapsed, 0);
  assert.equal(fresh.lives, GAME_CONFIG.maxLives);
  assert.equal(fresh.spottedCount, 0);
  assert.equal(fresh.damageSource, null);
  assert.equal(fresh.cheeseCollected, 0);
  assert.equal(fresh.cheeses.every((c) => !c.collected), true);
  assert.equal(fresh.traps.every((t) => !t.triggered), true);
  assert.equal(fresh.cat.alertState, 'patrol');
  assert.equal(fresh.cat.sawPlayerHide, false);
  assert.equal(fresh.phase, 'playing');
  assert.equal(fresh.exitOpen, false);
});

test('cat clears sawPlayerHide memory when returning to patrol after search', () => {
  const level = getLevelById('kitchen');
  const sim = createSimulationState(level);
  const events: GameEvent[] = [];
  sim.cat.x = 5.6;
  sim.cat.z = -4.8;
  sim.cat.alertState = 'search';
  sim.cat.searchTimer = 0.05;
  sim.cat.sawPlayerHide = true;
  sim.player.x = -4.2;
  sim.player.z = 3.8;
  sim.player.isHidden = true;

  stepCatAI(sim.cat, sim.player, level, 0.2, events);
  assert.equal(sim.cat.alertState, 'patrol');
  assert.equal(sim.cat.sawPlayerHide, false);
});

test('old 3-level save loads intact with stars preserved and christmas marked new and unlocked', () => {
  const legacyJson = JSON.stringify({
    version: 1,
    settings: { musicVolume: 0.5, sfxVolume: 0.8, graphicsQuality: 'high', reduceMotion: false },
    levels: {
      kitchen: { unlocked: true, completed: true, bestStars: 3, bestTime: 41.2, bestSpotted: 0 },
      pantry: { unlocked: true, completed: true, bestStars: 2, bestTime: 65.0, bestSpotted: 1 },
      cellar: { unlocked: true, completed: false, bestStars: 0, bestTime: null, bestSpotted: null },
    },
  });
  const loaded = parseSaveData(legacyJson);
  assert.equal(loaded.levels.kitchen.bestStars, 3);
  assert.equal(loaded.levels.kitchen.bestTime, 41.2);
  assert.equal(loaded.levels.pantry.bestStars, 2);
  assert.equal(loaded.levels.cellar.unlocked, true);
  assert.equal(loaded.levels.cellar.completed, false);
  assert.equal(loaded.levels.christmas.unlocked, true);
  assert.equal(loaded.levels.christmas.completed, false);
  assert.equal(loaded.levels.christmas.newBadgeCleared, false);

  const mem = createMemoryStorage();
  const afterWin = recordLevelCompletion(loaded, 'christmas', 3, 44.0, 0);
  assert.equal(afterWin.save.levels.christmas.completed, true);
  assert.equal(afterWin.save.levels.christmas.newBadgeCleared, true);
  assert.equal(afterWin.save.levels.kitchen.bestStars, 3);
  assert.equal(persistSaveData(afterWin.save, mem), true);

  const reloaded = loadSaveData(mem);
  assert.equal(reloaded.levels.christmas.newBadgeCleared, true);
  assert.equal(reloaded.levels.christmas.bestStars, 3);
  assert.equal(reloaded.levels.pantry.bestStars, 2);
});

test('christmas level matches kitchen difficulty, cheese count, trap count, and star thresholds', () => {
  const kitchen = getLevelById('kitchen');
  const xmas = getLevelById('christmas');
  assert.equal(xmas.isNew, true);
  assert.equal(xmas.festive, true);
  assert.equal(xmas.cheese.length, kitchen.cheese.length);
  assert.equal(xmas.traps.length, kitchen.traps.length);
  assert.deepEqual(xmas.stars, kitchen.stars);
  assert.equal(xmas.cat.patrolSpeed, kitchen.cat.patrolSpeed);
  assert.equal(xmas.cat.suspiciousSpeed, kitchen.cat.suspiciousSpeed);
  assert.equal(xmas.cat.chaseSpeed, kitchen.cat.chaseSpeed);
  assert.equal(xmas.cat.searchSpeed, kitchen.cat.searchSpeed);
  assert.equal(xmas.cat.visionRange, kitchen.cat.visionRange);
  assert.equal(xmas.cat.visionHalfAngleRad, kitchen.cat.visionHalfAngleRad);
  assert.equal(xmas.cat.hearingRadius, kitchen.cat.hearingRadius);
  assert.equal(xmas.cat.suspicionFillRate, kitchen.cat.suspicionFillRate);
  assert.equal(xmas.cat.suspicionDecayRate, kitchen.cat.suspicionDecayRate);
  assert.equal(xmas.cat.searchDuration, kitchen.cat.searchDuration);
  assert.equal(xmas.cat.turnRate, kitchen.cat.turnRate);
});
