import type { LevelDef, LevelId } from './types';

export const LEVELS: LevelDef[] = [
  {
    id: 'kitchen',
    index: 0,
    name: 'Midnight Kitchen',
    subtitle: 'Tile floor · Dining table & island',
    width: 24,
    depth: 20,
    wallHeight: 7.2,
    spawn: { x: -8.8, z: 6.4 },
    spawnFacing: Math.PI * 0.68,
    exit: { x: -9.6, z: -9.55, wall: 'north', triggerRadius: 1.45 },
    theme: {
      floorPrimary: '#242530',
      floorSecondary: '#8a7e6b',
      floorGrout: '#14131a',
      floorStyle: 'checker',
      wallColor: '#1f2636',
      wainscotColor: '#3a2b20',
      baseboardColor: '#20160f',
      fogColor: '#101420',
      ambientSky: 0x567ab0,
      ambientGround: 0x402a1a,
      ambientIntensity: 0.42,
      moonColor: 0x8bb8ff,
      moonIntensity: 0.92,
      moonPosition: [-10, 14, -8],
      backgroundHex: '#0d111d',
    },
    furniture: [
      // North wall appliances & counter — flush against north wall (z = -10) and snugly joined
      { id: 'k-fridge', kind: 'fridge', x: 10.4, z: -8.7, w: 3.2, d: 2.6, h: 6.2, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'k-counter-n1', kind: 'counter', x: 2.4, z: -8.9, w: 6.4, d: 2.2, h: 2.7, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'k-stove', kind: 'stove', x: -2.4, z: -8.8, w: 3.2, d: 2.4, h: 2.75, hideable: false, blocksVision: true, blocksCamera: true },

      // West cabinet — flush against west wall (x = -12)
      { id: 'k-cabinet-w', kind: 'cabinet', x: -10.9, z: -1.8, w: 2.2, d: 5.0, h: 4.4, hideable: false, blocksVision: true, blocksCamera: true },

      // Central kitchen island (solid core blocks vision, great stealth anchor)
      { id: 'k-island', kind: 'island', x: 1.8, z: -1.4, w: 4.8, d: 2.8, h: 2.8, hideable: false, blocksVision: true, blocksCamera: true },

      // Hideable dining table (south-west-center) — mouse can duck underneath!
      { id: 'k-table', kind: 'table', x: -4.2, z: 3.8, w: 4.4, d: 2.8, h: 2.4, hideable: true, clearance: 1.65, blocksVision: false, blocksCamera: false },
      { id: 'k-chair-1', kind: 'chair', x: -6.9, z: 3.8, w: 1.15, d: 1.15, h: 2.8, hideable: true, clearance: 1.1, blocksVision: false, blocksCamera: false },
      { id: 'k-chair-2', kind: 'chair', x: -1.5, z: 3.8, w: 1.15, d: 1.15, h: 2.8, hideable: true, clearance: 1.1, blocksVision: false, blocksCamera: false },

      // Hideable side table near east wall
      { id: 'k-side-table', kind: 'table', x: 8.6, z: 4.6, w: 3.6, d: 2.4, h: 2.2, hideable: true, clearance: 1.5, blocksVision: false, blocksCamera: false },

      // Crate cluster pushed flush together against east wall so nothing can wedge behind or between
      { id: 'k-crate-1', kind: 'crate', x: 10.95, z: -2.0, w: 2.1, d: 2.1, h: 1.9, hideable: false, blocksVision: true, blocksCamera: false },
      { id: 'k-crate-2', kind: 'crate', x: 11.2, z: -0.15, w: 1.6, d: 1.6, h: 1.45, hideable: false, blocksVision: true, blocksCamera: false },

      // South-east cabinet — flush against south wall (z = 10)
      { id: 'k-cabinet-s', kind: 'cabinet', x: 2.6, z: 9.0, w: 4.0, d: 2.0, h: 3.2, hideable: false, blocksVision: true, blocksCamera: true },
    ],
    cheese: [
      { id: 'kc-1', x: -4.2, z: 3.8 }, // Under dining table (teaches hiding!)
      { id: 'kc-2', x: -1.2, z: -4.9 }, // Near stove path
      { id: 'kc-3', x: 5.8, z: -4.5 }, // East of counter
      { id: 'kc-4', x: 8.6, z: 4.6 }, // Under east side table
      { id: 'kc-5', x: 1.8, z: 3.6 }, // Mid-south tempting wedge
    ],
    traps: [
      { id: 'kt-1', x: -7.5, z: -4.4, rotationY: 0.2 },
      { id: 'kt-2', x: 1.8, z: 1.2, rotationY: Math.PI * 0.5 },
      { id: 'kt-3', x: 6.1, z: 1.2, rotationY: -0.3 },
      { id: 'kt-4', x: 6.1, z: -6.2, rotationY: 0.4 },
    ],
    lamps: [
      { x: -4.2, y: 5.3, z: 3.8, color: 0xffc66e, intensity: 28, distance: 16 },
      { x: 1.8, y: 5.6, z: -1.4, color: 0xffb85c, intensity: 26, distance: 16 },
      { x: 8.6, y: 4.8, z: 4.6, color: 0xffaa52, intensity: 18, distance: 13 },
      { x: -8.6, y: 4.2, z: -8.0, color: 0xffe094, intensity: 14, distance: 11 },
    ],
    windows: [
      { x: -5.5, y: 4.6, z: -9.92, w: 4.6, h: 3.2, wall: 'north' },
      { x: 11.92, y: 4.6, z: -2.0, w: 4.2, h: 3.0, wall: 'east' },
    ],
    cat: {
      patrolSpeed: 2.3,
      suspiciousSpeed: 3.0,
      chaseSpeed: 4.95,
      searchSpeed: 2.6,
      visionRange: 7.8,
      visionHalfAngleRad: 0.48,
      hearingRadius: 6.0,
      suspicionFillRate: 1.1,
      suspicionDecayRate: 0.48,
      searchDuration: 3.6,
      turnRate: 4.2,
      spawn: { x: 5.6, z: -4.8 },
      spawnFacing: Math.PI,
      waypoints: [
        { x: 5.6, z: -4.8 },
        { x: -5.4, z: -4.8 },
        { x: -2.6, z: 1.5 },
        { x: 5.6, z: 1.5 },
        { x: 5.6, z: 6.2 },
        { x: -0.2, z: 6.6 },
        { x: 5.6, z: 1.5 },
      ],
    },
    stars: {
      threeStarTime: 48,
      twoStarTime: 78,
      threeStarMaxSpotted: 0,
      twoStarMaxSpotted: 2,
    },
  },

  {
    id: 'pantry',
    index: 1,
    name: 'Spice Pantry',
    subtitle: 'Terracotta floor · Tall racks & crates',
    width: 26,
    depth: 22,
    wallHeight: 7.6,
    spawn: { x: -10.0, z: 8.2 },
    spawnFacing: Math.PI * 0.72,
    exit: { x: 10.6, z: -10.55, wall: 'north', triggerRadius: 1.45 },
    theme: {
      floorPrimary: '#5e3123',
      floorSecondary: '#7a4832',
      floorGrout: '#28150e',
      floorStyle: 'terracotta',
      wallColor: '#2d211b',
      wainscotColor: '#42291a',
      baseboardColor: '#1e120b',
      fogColor: '#140f0e',
      ambientSky: 0x6c86b0,
      ambientGround: 0x4a2917,
      ambientIntensity: 0.4,
      moonColor: 0x90b6f5,
      moonIntensity: 0.85,
      moonPosition: [11, 15, -9],
      backgroundHex: '#120d0c',
    },
    furniture: [
      // Tall spice shelving rows with clean >= 4.2-unit stealth corridors
      { id: 'p-shelf-1', kind: 'shelf', x: -6.2, z: -3.2, w: 2.0, d: 6.4, h: 5.4, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'p-shelf-2', kind: 'shelf', x: 0.2, z: -3.2, w: 2.0, d: 6.4, h: 5.4, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'p-shelf-3', kind: 'shelf', x: 6.6, z: -3.2, w: 2.0, d: 6.4, h: 5.4, hideable: false, blocksVision: true, blocksCamera: true },

      // Hideable baker's worktables
      { id: 'p-table-1', kind: 'table', x: -3.0, z: 6.0, w: 4.2, d: 2.6, h: 2.35, hideable: true, clearance: 1.6, blocksVision: false, blocksCamera: false },
      { id: 'p-table-2', kind: 'table', x: 4.6, z: 6.0, w: 4.2, d: 2.6, h: 2.35, hideable: true, clearance: 1.6, blocksVision: false, blocksCamera: false },
      { id: 'p-table-3', kind: 'table', x: 3.4, z: -10.0, w: 3.2, d: 2.0, h: 2.15, hideable: true, clearance: 1.45, blocksVision: false, blocksCamera: false },

      // Flour sacks & crate stacks — flush against outer walls with no narrow traps
      { id: 'p-crate-1', kind: 'crate', x: -11.9, z: 1.2, w: 2.2, d: 2.2, h: 2.0, hideable: false, blocksVision: true, blocksCamera: false },
      { id: 'p-sack-1', kind: 'sack', x: -12.05, z: -0.85, w: 1.9, d: 1.9, h: 1.7, hideable: false, blocksVision: true, blocksCamera: false },
      { id: 'p-crate-2', kind: 'crate', x: 11.9, z: 3.2, w: 2.2, d: 2.2, h: 2.0, hideable: false, blocksVision: true, blocksCamera: false },
      { id: 'p-crate-3', kind: 'crate', x: 12.05, z: 1.15, w: 1.9, d: 1.9, h: 1.6, hideable: false, blocksVision: true, blocksCamera: false },
      { id: 'p-cabinet-s', kind: 'cabinet', x: -9.4, z: -9.9, w: 4.4, d: 2.2, h: 4.6, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'p-sack-2', kind: 'sack', x: 0.4, z: 10.05, w: 2.1, d: 1.9, h: 1.8, hideable: false, blocksVision: true, blocksCamera: false },
      { id: 'p-crate-4', kind: 'crate', x: -3.0, z: -9.9, w: 2.2, d: 2.2, h: 1.9, hideable: false, blocksVision: true, blocksCamera: false },
    ],
    cheese: [
      { id: 'pc-1', x: -3.0, z: 6.0 }, // Under baker's table 1
      { id: 'pc-2', x: -9.6, z: -4.4 }, // Behind west shelf
      { id: 'pc-3', x: -3.0, z: -3.2 }, // Between shelves 1 & 2
      { id: 'pc-4', x: 3.4, z: -10.0 }, // Under north table
      { id: 'pc-5', x: 3.4, z: 0.6 }, // Mid corridor
      { id: 'pc-6', x: 4.6, z: 6.0 }, // Under baker's table 2
      { id: 'pc-7', x: 10.4, z: 7.4 }, // Far southeast corner
    ],
    traps: [
      { id: 'pt-1', x: -8.8, z: 3.6, rotationY: 0.35 },
      { id: 'pt-2', x: -3.0, z: 1.4, rotationY: Math.PI * 0.5 },
      { id: 'pt-3', x: -3.0, z: -6.0, rotationY: -0.2 },
      { id: 'pt-4', x: 3.4, z: -3.6, rotationY: 0.1 },
      { id: 'pt-5', x: 10.0, z: -5.4, rotationY: Math.PI * 0.4 },
      { id: 'pt-6', x: 0.8, z: 5.0, rotationY: 0.8 },
      { id: 'pt-7', x: 8.8, z: 8.4, rotationY: -0.5 },
    ],
    lamps: [
      { x: -3.0, y: 5.4, z: 6.0, color: 0xffbf66, intensity: 26, distance: 15 },
      { x: 4.6, y: 5.4, z: 6.0, color: 0xffb357, intensity: 24, distance: 15 },
      { x: -3.0, y: 5.8, z: -3.2, color: 0xffad4f, intensity: 22, distance: 14 },
      { x: 3.4, y: 5.8, z: -3.2, color: 0xffc66e, intensity: 24, distance: 14 },
      { x: 10.0, y: 4.2, z: -9.0, color: 0xffe296, intensity: 14, distance: 11 },
    ],
    windows: [
      { x: 0.0, y: 5.0, z: -10.92, w: 4.4, h: 2.8, wall: 'north' },
      { x: -12.92, y: 4.8, z: 2.5, w: 3.6, h: 2.6, wall: 'west' },
    ],
    cat: {
      patrolSpeed: 2.75,
      suspiciousSpeed: 3.5,
      chaseSpeed: 5.55,
      searchSpeed: 3.0,
      visionRange: 8.8,
      visionHalfAngleRad: 0.52,
      hearingRadius: 7.4,
      suspicionFillRate: 1.35,
      suspicionDecayRate: 0.4,
      searchDuration: 4.2,
      turnRate: 4.8,
      spawn: { x: 3.4, z: -5.4 },
      spawnFacing: 0,
      // Verified obstacle-free patrol loop weaving cleanly around all shelves, crates & tables
      waypoints: [
        { x: 3.4, z: -6.8 },
        { x: 3.4, z: 2.6 },
        { x: -3.0, z: 2.6 },
        { x: -3.0, z: -7.6 },
        { x: -9.4, z: -7.6 },
        { x: -9.4, z: 2.6 },
        { x: 9.4, z: 2.6 },
        { x: 9.4, z: -7.6 },
      ],
    },
    stars: {
      threeStarTime: 58,
      twoStarTime: 92,
      threeStarMaxSpotted: 0,
      twoStarMaxSpotted: 2,
    },
  },

  {
    id: 'cellar',
    index: 2,
    name: 'Old Cellar',
    subtitle: 'Cobblestone floor · Wine barrels & vaults',
    width: 28,
    depth: 24,
    wallHeight: 8.0,
    spawn: { x: -11.0, z: 9.2 },
    spawnFacing: Math.PI * 0.72,
    exit: { x: 0.0, z: -11.55, wall: 'north', triggerRadius: 1.45 },
    theme: {
      floorPrimary: '#2c2a33',
      floorSecondary: '#3b3742',
      floorGrout: '#16131a',
      floorStyle: 'cobble',
      wallColor: '#1e1b26',
      wainscotColor: '#2e2521',
      baseboardColor: '#181310',
      fogColor: '#0c0b14',
      ambientSky: 0x5d7bb0,
      ambientGround: 0x38271e,
      ambientIntensity: 0.36,
      moonColor: 0x7ba9f5,
      moonIntensity: 0.82,
      moonPosition: [-6, 16, -12],
      backgroundHex: '#0a0912',
    },
    furniture: [
      // Massive oak wine barrels in symmetrical vault rows
      { id: 'c-barrel-1', kind: 'barrel', x: -7.6, z: -5.4, w: 2.8, d: 2.8, h: 3.5, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'c-barrel-2', kind: 'barrel', x: -7.6, z: 1.2, w: 2.8, d: 2.8, h: 3.5, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'c-barrel-3', kind: 'barrel', x: 7.6, z: -5.4, w: 2.8, d: 2.8, h: 3.5, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'c-barrel-4', kind: 'barrel', x: 7.6, z: 1.2, w: 2.8, d: 2.8, h: 3.5, hideable: false, blocksVision: true, blocksCamera: true },

      // Long central tasting trestle table (primary hiding highway!)
      { id: 'c-table-mid', kind: 'table', x: 0.0, z: -0.4, w: 4.8, d: 2.8, h: 2.4, hideable: true, clearance: 1.65, blocksVision: false, blocksCamera: false },
      { id: 'c-table-sw', kind: 'table', x: -5.2, z: 7.4, w: 3.6, d: 2.4, h: 2.2, hideable: true, clearance: 1.5, blocksVision: false, blocksCamera: false },
      { id: 'c-table-se', kind: 'table', x: 5.4, z: 7.4, w: 3.6, d: 2.4, h: 2.2, hideable: true, clearance: 1.5, blocksVision: false, blocksCamera: false },

      // Wine racks flush against west & east walls (x = -14, +14)
      { id: 'c-rack-w', kind: 'wineRack', x: -12.9, z: -2.2, w: 2.2, d: 7.4, h: 5.6, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'c-rack-e', kind: 'wineRack', x: 12.9, z: -2.2, w: 2.2, d: 7.4, h: 5.6, hideable: false, blocksVision: true, blocksCamera: true },

      // North crates guarding the cellar exit approaches
      { id: 'c-crate-nw', kind: 'crate', x: -4.2, z: -10.9, w: 2.2, d: 2.2, h: 2.1, hideable: false, blocksVision: true, blocksCamera: true },
      { id: 'c-crate-ne', kind: 'crate', x: 4.2, z: -10.9, w: 2.2, d: 2.2, h: 2.1, hideable: false, blocksVision: true, blocksCamera: true },

      // South divider crate & flour sack flush against walls
      { id: 'c-crate-s1', kind: 'crate', x: 0.0, z: 11.0, w: 2.4, d: 2.0, h: 1.9, hideable: false, blocksVision: true, blocksCamera: false },
      { id: 'c-sack-1', kind: 'sack', x: 13.0, z: 11.0, w: 2.0, d: 2.0, h: 1.7, hideable: false, blocksVision: true, blocksCamera: false },
    ],
    cheese: [
      { id: 'cc-1', x: -5.2, z: 7.4 }, // Under SW table
      { id: 'cc-2', x: -10.2, z: -8.6 }, // Far NW vault
      { id: 'cc-3', x: -3.6, z: -2.2 }, // West of tasting table
      { id: 'cc-4', x: 0.0, z: -0.4 }, // Under central tasting table
      { id: 'cc-5', x: 0.0, z: -6.8 }, // In front of exit guarded corridor
      { id: 'cc-6', x: 3.6, z: -2.2 }, // East of tasting table
      { id: 'cc-7', x: 10.2, z: -8.6 }, // Far NE vault
      { id: 'cc-8', x: 5.4, z: 7.4 }, // Under SE table
      { id: 'cc-9', x: 9.2, z: 4.8 }, // Near east barrel lane
    ],
    traps: [
      { id: 'ct-1', x: -9.4, z: 4.6, rotationY: 0.25 },
      { id: 'ct-2', x: -4.2, z: 1.6, rotationY: -0.3 },
      { id: 'ct-3', x: 4.2, z: 1.6, rotationY: 0.3 },
      { id: 'ct-4', x: -4.2, z: -5.8, rotationY: Math.PI * 0.5 },
      { id: 'ct-5', x: 4.2, z: -5.8, rotationY: Math.PI * 0.5 },
      { id: 'ct-6', x: 0.0, z: -9.2, rotationY: 0.0 },
      { id: 'ct-7', x: -9.8, z: -2.2, rotationY: 0.1 },
      { id: 'ct-8', x: 9.8, z: -2.2, rotationY: -0.1 },
      { id: 'ct-9', x: 0.0, z: 5.2, rotationY: 0.6 },
      { id: 'ct-10', x: 8.6, z: 7.8, rotationY: -0.4 },
    ],
    lamps: [
      { x: 0.0, y: 5.6, z: -0.4, color: 0xffb85c, intensity: 30, distance: 18 },
      { x: -7.6, y: 5.4, z: -2.2, color: 0xffa64a, intensity: 22, distance: 14 },
      { x: 7.6, y: 5.4, z: -2.2, color: 0xffa64a, intensity: 22, distance: 14 },
      { x: -5.2, y: 4.8, z: 7.4, color: 0xffbe68, intensity: 18, distance: 13 },
      { x: 5.4, y: 4.8, z: 7.4, color: 0xffbe68, intensity: 18, distance: 13 },
      { x: 0.0, y: 4.5, z: -10.2, color: 0xffe49e, intensity: 16, distance: 11 },
    ],
    windows: [
      { x: -7.5, y: 5.8, z: -11.92, w: 3.8, h: 2.0, wall: 'north' },
      { x: 7.5, y: 5.8, z: -11.92, w: 3.8, h: 2.0, wall: 'north' },
    ],
    cat: {
      patrolSpeed: 3.05,
      suspiciousSpeed: 3.9,
      chaseSpeed: 5.9,
      searchSpeed: 3.25,
      visionRange: 9.6,
      visionHalfAngleRad: 0.56,
      hearingRadius: 8.4,
      suspicionFillRate: 1.55,
      suspicionDecayRate: 0.34,
      searchDuration: 4.8,
      turnRate: 5.2,
      spawn: { x: 0.0, z: -8.2 },
      spawnFacing: 0,
      // Verified obstacle-free vault patrol loop around barrels, racks, and tasting table
      waypoints: [
        { x: 0.0, z: -8.2 },
        { x: -4.4, z: -8.2 },
        { x: -4.4, z: 3.8 },
        { x: 4.4, z: 3.8 },
        { x: 4.4, z: -8.2 },
        { x: 10.4, z: -8.2 },
        { x: 10.4, z: 3.8 },
        { x: 4.4, z: 3.8 },
        { x: -10.4, z: 3.8 },
        { x: -10.4, z: -8.2 },
      ],
    },
    stars: {
      threeStarTime: 68,
      twoStarTime: 108,
      threeStarMaxSpotted: 0,
      twoStarMaxSpotted: 2,
    },
  },

  {
    id: 'christmas',
    index: 3,
    name: 'Holiday Parlor',
    subtitle: 'Snowy night · Tree & fireplace',
    width: 24,
    depth: 20,
    wallHeight: 7.2,
    isNew: true,
    unlockedByDefault: true,
    festive: true,
    spawn: { x: -9.2, z: 6.4 },
    spawnFacing: Math.PI * 0.68,
    exit: { x: -9.8, z: -9.55, wall: 'north', triggerRadius: 1.45 },
    theme: {
      floorPrimary: '#24302a',
      floorSecondary: '#94866f',
      floorGrout: '#171210',
      floorStyle: 'checker',
      wallColor: '#2c1f24',
      wainscotColor: '#3c251d',
      baseboardColor: '#21140f',
      fogColor: '#12101a',
      ambientSky: 0x7ba4d9,
      ambientGround: 0x4c2818,
      ambientIntensity: 0.44,
      moonColor: 0xaad0ff,
      moonIntensity: 0.9,
      moonPosition: [-9, 14, -9],
      backgroundHex: '#0f1320',
      rugColor: 0x8f2424,
    },
    furniture: [
      // Cozy brick fireplace centerpiece flush against north wall (z = -10)
      { id: 'x-fireplace', kind: 'fireplace', x: 0.0, z: -8.9, w: 4.4, d: 2.2, h: 4.6, hideable: false, blocksVision: true, blocksCamera: true },

      // Towering decorated Christmas tree flush into north-east corner (gifts tucked inside footprint)
      { id: 'x-tree', kind: 'tree', x: 9.8, z: -7.8, w: 4.4, d: 4.4, h: 6.4, hideable: false, blocksVision: true, blocksCamera: true },

      // West holiday sideboard cabinet flush against west wall (x = -12)
      { id: 'x-cabinet-w', kind: 'cabinet', x: -10.9, z: -2.2, w: 2.2, d: 4.8, h: 4.2, hideable: false, blocksVision: true, blocksCamera: true },

      // Central cocoa island (solid stealth anchor matching Kitchen's island rhythm)
      { id: 'x-island', kind: 'island', x: 2.8, z: -1.8, w: 4.4, d: 2.6, h: 2.7, hideable: false, blocksVision: true, blocksCamera: true },

      // Hideable festive dining table over crimson rug
      { id: 'x-table', kind: 'table', x: -2.8, z: 3.4, w: 4.4, d: 2.8, h: 2.4, hideable: true, clearance: 1.65, blocksVision: false, blocksCamera: false },
      { id: 'x-chair-1', kind: 'chair', x: -5.5, z: 3.4, w: 1.15, d: 1.15, h: 2.8, hideable: true, clearance: 1.1, blocksVision: false, blocksCamera: false },
      { id: 'x-chair-2', kind: 'chair', x: -0.1, z: 3.4, w: 1.15, d: 1.15, h: 2.8, hideable: true, clearance: 1.1, blocksVision: false, blocksCamera: false },

      // Hideable gift-wrapping side table
      { id: 'x-side-table', kind: 'table', x: 7.4, z: 5.8, w: 3.6, d: 2.4, h: 2.2, hideable: true, clearance: 1.5, blocksVision: false, blocksCamera: false },

      // Wrapped holiday gift stacks flush against east wall (x = 12)
      { id: 'x-gift-1', kind: 'gift', x: 10.9, z: 1.4, w: 2.2, d: 2.2, h: 1.85, hideable: false, blocksVision: true, blocksCamera: false, tint: 0xb8292f },
      { id: 'x-gift-2', kind: 'gift', x: 11.1, z: 3.4, w: 1.8, d: 1.8, h: 1.5, hideable: false, blocksVision: true, blocksCamera: false, tint: 0x266341 },

      // South cabinet flush against south wall (z = 10)
      { id: 'x-cabinet-s', kind: 'cabinet', x: -3.4, z: 9.0, w: 3.8, d: 2.0, h: 3.0, hideable: false, blocksVision: true, blocksCamera: true },
    ],
    cheese: [
      { id: 'xc-1', x: -2.8, z: 3.4 }, // Under festive dining table
      { id: 'xc-2', x: 0.0, z: -5.4 }, // In front of glowing fireplace
      { id: 'xc-3', x: 6.4, z: -5.4 }, // Beside the Christmas tree
      { id: 'xc-4', x: 7.4, z: 5.8 }, // Under east wrapping table
      { id: 'xc-5', x: 3.0, z: 2.8 }, // Mid-south parlor floor
    ],
    traps: [
      { id: 'xt-1', x: -7.2, z: -4.2, rotationY: 0.25 },
      { id: 'xt-2', x: 2.8, z: 0.9, rotationY: Math.PI * 0.5 },
      { id: 'xt-3', x: 7.4, z: 0.6, rotationY: -0.35 },
      { id: 'xt-4', x: 4.9, z: -5.8, rotationY: 0.4 },
    ],
    lamps: [
      { x: -2.8, y: 5.3, z: 3.4, color: 0xffc66e, intensity: 28, distance: 16 },
      { x: 2.8, y: 5.5, z: -1.8, color: 0xffb85c, intensity: 24, distance: 15 },
      { x: 7.4, y: 4.9, z: 5.8, color: 0xffaa52, intensity: 18, distance: 13 },
      { x: -8.8, y: 4.2, z: -8.2, color: 0xffe094, intensity: 14, distance: 11 },
    ],
    windows: [
      { x: -6.0, y: 4.6, z: -9.92, w: 3.8, h: 2.8, wall: 'north' },
      { x: 5.0, y: 4.6, z: -9.92, w: 3.6, h: 2.8, wall: 'north' },
      { x: 11.92, y: 4.6, z: 1.6, w: 3.8, h: 2.8, wall: 'east' },
    ],
    // Exact same cat difficulty parameters as Midnight Kitchen (easiest level)
    cat: {
      patrolSpeed: 2.3,
      suspiciousSpeed: 3.0,
      chaseSpeed: 4.95,
      searchSpeed: 2.6,
      visionRange: 7.8,
      visionHalfAngleRad: 0.48,
      hearingRadius: 6.0,
      suspicionFillRate: 1.1,
      suspicionDecayRate: 0.48,
      searchDuration: 3.6,
      turnRate: 4.2,
      spawn: { x: 6.2, z: -4.2 },
      spawnFacing: Math.PI * 0.5,
      waypoints: [
        { x: 6.2, z: -4.2 },
        { x: -5.6, z: -4.2 },
        { x: -2.0, z: 0.75 },
        { x: 6.6, z: 0.75 },
        { x: 3.4, z: 2.2 },
        { x: 3.4, z: 6.4 },
        { x: 3.4, z: 2.2 },
        { x: 6.6, z: 0.75 },
      ],
    },
    // Exact same star thresholds as Midnight Kitchen
    stars: {
      threeStarTime: 48,
      twoStarTime: 78,
      threeStarMaxSpotted: 0,
      twoStarMaxSpotted: 2,
    },
  },
];

export const LEVEL_IDS: LevelId[] = LEVELS.map((l) => l.id);

export function getLevelById(id: LevelId): LevelDef {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}

export function getNextLevelId(id: LevelId): LevelId | null {
  const idx = LEVELS.findIndex((l) => l.id === id);
  if (idx < 0 || idx >= LEVELS.length - 1) return null;
  return LEVELS[idx + 1].id;
}
