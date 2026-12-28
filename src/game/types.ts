export type ScreenState =
  | 'loading'
  | 'menu'
  | 'howToPlay'
  | 'levelSelect'
  | 'settings'
  | 'playing'
  | 'paused'
  | 'levelComplete'
  | 'gameOver'
  | 'webglError';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type LevelId = 'kitchen' | 'pantry' | 'cellar' | 'christmas';

export type FurnitureKind =
  | 'counter'
  | 'fridge'
  | 'stove'
  | 'island'
  | 'table'
  | 'chair'
  | 'cabinet'
  | 'shelf'
  | 'crate'
  | 'barrel'
  | 'wineRack'
  | 'sack'
  | 'tree'
  | 'fireplace'
  | 'gift';

export type CatAlertState = 'patrol' | 'suspicious' | 'chase' | 'search';

export interface Vec2 {
  x: number;
  z: number;
}

export interface FurnitureDef {
  id: string;
  kind: FurnitureKind;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  /** True if the mouse can slip underneath to hide from the cat. */
  hideable: boolean;
  /** Height underneath a hideable piece. Ignored if hideable is false. */
  clearance?: number;
  /** True if this object blocks the cat's line-of-sight rays. */
  blocksVision: boolean;
  /** True if the camera pulls in when intersecting this object. */
  blocksCamera: boolean;
  /** Optional yaw in radians (mostly 0 or PI/2 multiples; collision stays axis-aligned). */
  rotationY?: number;
  /** Optional color tint hex number for visual variety. */
  tint?: number;
}

export interface CheeseDef {
  id: string;
  x: number;
  z: number;
}

export interface TrapDef {
  id: string;
  x: number;
  z: number;
  rotationY: number;
}

export interface LampDef {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
}

export interface WindowDef {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  wall: 'north' | 'south' | 'east' | 'west';
}

export interface LevelTheme {
  floorPrimary: string;
  floorSecondary: string;
  floorGrout: string;
  floorStyle: 'checker' | 'terracotta' | 'cobble';
  wallColor: string;
  wainscotColor: string;
  baseboardColor: string;
  fogColor: string;
  ambientSky: number;
  ambientGround: number;
  ambientIntensity: number;
  moonColor: number;
  moonIntensity: number;
  moonPosition: [number, number, number];
  backgroundHex: string;
  rugColor?: number;
}

export interface LevelCatConfig {
  patrolSpeed: number;
  suspiciousSpeed: number;
  chaseSpeed: number;
  searchSpeed: number;
  visionRange: number;
  visionHalfAngleRad: number;
  hearingRadius: number;
  suspicionFillRate: number;
  suspicionDecayRate: number;
  searchDuration: number;
  turnRate: number;
  waypoints: Vec2[];
  spawn: Vec2;
  spawnFacing: number;
}

export interface StarThresholds {
  /** Maximum clear time (seconds) to earn the time star. */
  threeStarTime: number;
  twoStarTime: number;
  /** Maximum spotted events allowed for 3 stars. */
  threeStarMaxSpotted: number;
  /** Maximum spotted events allowed for 2 stars. */
  twoStarMaxSpotted: number;
}

export interface LevelDef {
  id: LevelId;
  index: number;
  name: string;
  subtitle: string;
  width: number;
  depth: number;
  wallHeight: number;
  spawn: Vec2;
  spawnFacing: number;
  exit: {
    x: number;
    z: number;
    wall: 'north' | 'south' | 'east' | 'west';
    triggerRadius: number;
  };
  theme: LevelTheme;
  furniture: FurnitureDef[];
  cheese: CheeseDef[];
  traps: TrapDef[];
  lamps: LampDef[];
  windows: WindowDef[];
  cat: LevelCatConfig;
  stars: StarThresholds;
  /** Shows a visual NEW badge on the level select card until completed once. */
  isNew?: boolean;
  /** When true, the level is unlocked from the start alongside Level 1. */
  unlockedByDefault?: boolean;
  /** Enables procedural Christmas decorations, snowy windows, and Santa hat. */
  festive?: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: number;
  radius: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  stamina: number;
  maxStamina: number;
  isSprinting: boolean;
  isExhausted: boolean;
  isHidden: boolean;
  invulnTimer: number;
  hurtTimer: number;
  walkDistance: number;
  squashX: number;
  squashY: number;
}

export interface CatState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  radius: number;
  alertState: CatAlertState;
  suspicion: number; // 0..1
  alertTimer: number;
  searchTimer: number;
  waypointIndex: number;
  lastKnownX: number;
  lastKnownZ: number;
  heardNoiseTimer: number;
  walkDistance: number;
  stuckTimer: number;
  prevX: number;
  prevZ: number;
  pounceCooldown: number;
  sawPlayerHide: boolean;
}

export interface CheeseState {
  id: string;
  x: number;
  z: number;
  collected: boolean;
}

export interface TrapState {
  id: string;
  x: number;
  z: number;
  rotationY: number;
  triggered: boolean;
  cooldown: number;
}

export type GameEventType =
  | 'cheese'
  | 'exitOpen'
  | 'jump'
  | 'land'
  | 'step'
  | 'sprintStep'
  | 'trapSnap'
  | 'caught'
  | 'catSuspicious'
  | 'catChase'
  | 'catLose'
  | 'hideEnter'
  | 'hideExit'
  | 'win'
  | 'gameOver';

export interface GameEvent {
  type: GameEventType;
  x: number;
  y: number;
  z: number;
}

export interface SimulationState {
  level: LevelDef;
  phase: 'playing' | 'won' | 'lost';
  elapsed: number;
  lives: number;
  maxLives: number;
  spottedCount: number;
  wasSpottedThisChase: boolean;
  cheeseCollected: number;
  cheeseTotal: number;
  exitOpen: boolean;
  hitstopTimer: number;
  cameraTrauma: number;
  cameraYaw: number;
  player: PlayerState;
  cat: CatState;
  cheeses: CheeseState[];
  traps: TrapState[];
  events: GameEvent[];
  damageSource: 'cat' | 'trap' | null;
}

export interface InputState {
  moveX: number; // -1..1 (right positive in screen space)
  moveZ: number; // -1..1 (down positive in screen space; up = -1)
  sprint: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  cameraTurn?: number; // optional -1..1 yaw tweak
}

export interface HudSnapshot {
  cheeseCollected: number;
  cheeseTotal: number;
  lives: number;
  maxLives: number;
  staminaRatio: number;
  isExhausted: boolean;
  isSprinting: boolean;
  isHidden: boolean;
  elapsed: number;
  spottedCount: number;
  exitOpen: boolean;
  catAlertState: CatAlertState;
  catSuspicion: number;
  catDistance: number;
  damageFlash: boolean;
  exitDistance: number;
}

export interface LevelProgress {
  unlocked: boolean;
  completed: boolean;
  bestStars: number;
  bestTime: number | null;
  bestSpotted: number | null;
  /** Tracks whether a level's NEW badge has been dismissed by completing it once. */
  newBadgeCleared?: boolean;
}

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  graphicsQuality: GraphicsQuality;
  reduceMotion: boolean;
}

export interface SaveData {
  version: number;
  settings: GameSettings;
  levels: Record<LevelId, LevelProgress>;
}

export interface RunSummary {
  levelId: LevelId;
  levelIndex: number;
  won: boolean;
  stars: number;
  time: number;
  spottedCount: number;
  cheeseCollected: number;
  cheeseTotal: number;
  livesLeft: number;
  isNewBestTime: boolean;
  isNewBestStars: boolean;
  damageSource: 'cat' | 'trap' | null;
  unlockedNextLevel: boolean;
}
