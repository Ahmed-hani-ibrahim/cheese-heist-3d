import React, { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { computeSafeCameraPosition, intersectSegmentAabb, furnitureToAabb } from '../game/collision';
import { GAME_CONFIG, GRAPHICS_PRESETS } from '../game/config';
import { buildHudSnapshot, stepSimulation } from '../game/engine';
import type {
  GameEvent,
  GraphicsQuality,
  HudSnapshot,
  InputState,
  LevelDef,
  ScreenState,
  SimulationState,
} from '../game/types';
import {
  createCatModel,
  createCheeseModel,
  createDisposableTracker,
  createFurnitureAssetPool,
  createFurnitureGroup,
  createMouseHoleModel,
  createMouseModel,
  createTrapModel,
  type CatRig,
  type DisposableTracker,
  type ExitRig,
  type MouseRig,
  type TrapRig,
} from './models';
import {
  createChristmasAssetPool,
  createFestiveRoomDecor,
  createSantaHat,
  type ChristmasAssetPool,
} from './christmas';
import { createProceduralTextures, type ProceduralTextureBundle } from './textures';

export interface GameCanvasProps {
  level: LevelDef;
  simRef: React.MutableRefObject<SimulationState>;
  inputRef: React.MutableRefObject<InputState>;
  screen: ScreenState;
  graphicsQuality: GraphicsQuality;
  reduceMotion: boolean;
  isSoftwareGl: boolean;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameEvent: (event: GameEvent) => void;
  onPhaseChange: (phase: 'won' | 'lost') => void;
  onReady: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

const VISION_RAYS = 28;
const _tmpVec = new THREE.Vector3();
const _tmpPos = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpColor = new THREE.Color();

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
  color: number;
}

interface SceneObjects {
  root: THREE.Group;
  tracker: DisposableTracker;
  textures: ProceduralTextureBundle;
  mouseRig: MouseRig;
  mouseShadow: THREE.Mesh;
  hideRing: THREE.Mesh;
  catRig: CatRig;
  catShadow: THREE.Mesh;
  exitRig: ExitRig;
  cheeses: Map<string, THREE.Group>;
  traps: Map<string, TrapRig>;
  visionMesh: THREE.Mesh;
  visionPositions: Float32Array;
  visionMat: THREE.MeshBasicMaterial;
  dustMesh: THREE.InstancedMesh;
  dustSeeds: { x: number; y: number; z: number; phase: number; speed: number }[];
  dustPlaced: boolean;
  particleMesh: THREE.InstancedMesh;
  particles: ParticleSlot[];
  particleCursor: number;
  particleColorsDirty: boolean;
  ambientLight: THREE.HemisphereLight;
  moonLight: THREE.DirectionalLight;
  pendantBulbs: THREE.Mesh[];
  christmasPool: ChristmasAssetPool | null;
}

function buildVisionConeGeometry(): { geo: THREE.BufferGeometry; positions: Float32Array } {
  const vertexCount = VISION_RAYS + 2;
  const positions = new Float32Array(vertexCount * 3);
  const indices: number[] = [];
  for (let i = 1; i <= VISION_RAYS; i++) {
    indices.push(0, i, i + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return { geo, positions };
}

function updateVisionConeGeometry(
  positions: Float32Array,
  geo: THREE.BufferGeometry,
  catX: number,
  catZ: number,
  facing: number,
  range: number,
  halfAngle: number,
  level: LevelDef
): void {
  const y = 0.045;
  positions[0] = catX;
  positions[1] = y;
  positions[2] = catZ;

  const halfW = level.width * 0.5 - 0.1;
  const halfD = level.depth * 0.5 - 0.1;

  for (let i = 0; i <= VISION_RAYS; i++) {
    const t = i / VISION_RAYS;
    const angle = facing - halfAngle + t * halfAngle * 2;
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    let bestT = 1.0;

    const endX = catX + dirX * range;
    const endZ = catZ + dirZ * range;

    // Clip against room walls
    if (dirX < -1e-6 && endX < -halfW) bestT = Math.min(bestT, (-halfW - catX) / (endX - catX));
    if (dirX > 1e-6 && endX > halfW) bestT = Math.min(bestT, (halfW - catX) / (endX - catX));
    if (dirZ < -1e-6 && endZ < -halfD) bestT = Math.min(bestT, (-halfD - catZ) / (endZ - catZ));
    if (dirZ > 1e-6 && endZ > halfD) bestT = Math.min(bestT, (halfD - catZ) / (endZ - catZ));

    // Clip against vision-blocking furniture
    for (let fIdx = 0; fIdx < level.furniture.length; fIdx++) {
      const f = level.furniture[fIdx];
      if (!f.blocksVision) continue;
      const hit = intersectSegmentAabb(catX, catZ, endX, endZ, furnitureToAabb(f));
      if (hit !== null && hit > 0 && hit < bestT) {
        bestT = hit;
      }
    }

    const idx = (i + 1) * 3;
    positions[idx] = catX + dirX * range * bestT;
    positions[idx + 1] = y;
    positions[idx + 2] = catZ + dirZ * range * bestT;
  }

  (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
}

function buildLevelScene(
  level: LevelDef,
  quality: GraphicsQuality,
  isSoftwareGl: boolean,
  maxAnisotropy: number
): SceneObjects {
  const preset = GRAPHICS_PRESETS[quality];
  const castShadows = preset.shadowsEnabled && !isSoftwareGl;
  const enableBumpMap = quality !== 'low';
  const isCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const tracker = createDisposableTracker();
  const textures = createProceduralTextures(
    level.theme,
    level.width,
    level.depth,
    maxAnisotropy,
    Boolean(level.festive)
  );
  const root = new THREE.Group();

  // Lighting rig: cool moonlight key + warm interior lamps + hemisphere fill
  const ambientLight = new THREE.HemisphereLight(
    level.theme.ambientSky,
    level.theme.ambientGround,
    level.theme.ambientIntensity
  );
  root.add(ambientLight);

  const moonLight = new THREE.DirectionalLight(level.theme.moonColor, level.theme.moonIntensity);
  moonLight.position.set(
    level.theme.moonPosition[0],
    level.theme.moonPosition[1],
    level.theme.moonPosition[2]
  );
  moonLight.castShadow = castShadows;
  if (castShadows) {
    const shadowSize = isCoarsePointer ? Math.min(preset.shadowMapSize, 1024) : preset.shadowMapSize;
    moonLight.shadow.mapSize.set(shadowSize, shadowSize);
    const bound = Math.max(level.width, level.depth) * 0.62;
    moonLight.shadow.camera.left = -bound;
    moonLight.shadow.camera.right = bound;
    moonLight.shadow.camera.top = bound;
    moonLight.shadow.camera.bottom = -bound;
    moonLight.shadow.camera.near = 2;
    moonLight.shadow.camera.far = 40;
    moonLight.shadow.bias = -0.0006;
    moonLight.shadow.normalBias = 0.03;
  }
  root.add(moonLight);

  // Warm pendant lamps & physical emissive lamp fixtures
  const pendantBulbs: THREE.Mesh[] = [];
  const cordMat = tracker.trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1a22, roughness: 0.7 }));
  const shadeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.52, metalness: 0.45, side: THREE.DoubleSide })
  );
  const bulbMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0c2,
      emissive: 0xffc660,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    })
  );

  // Limit active unshadowed point lights for steady 60 FPS on mid-range phones (reserve 1 slot for festive fireplace hearth)
  const activeLightCount = quality === 'low' ? (level.festive ? 2 : 3) : Math.min(level.lamps.length, 5);
  level.lamps.forEach((lamp, i) => {
    if (i < activeLightCount) {
      const pl = new THREE.PointLight(lamp.color, lamp.intensity, lamp.distance, 2);
      pl.position.set(lamp.x, lamp.y - 0.35, lamp.z);
      root.add(pl);
    }

    // Hanging pendant fixture overhead
    const cordLen = Math.max(0.4, level.wallHeight - lamp.y);
    const cord = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.035, 0.035, cordLen, 5)),
      cordMat
    );
    cord.position.set(lamp.x, lamp.y + cordLen * 0.5, lamp.z);
    root.add(cord);

    const shade = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(0.72, 0.42, 10, 1, true)),
      shadeMat
    );
    shade.position.set(lamp.x, lamp.y + 0.05, lamp.z);
    root.add(shade);

    const bulb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.18, 8, 6)), bulbMat);
    bulb.position.set(lamp.x, lamp.y - 0.12, lamp.z);
    root.add(bulb);
    pendantBulbs.push(bulb);
  });

  // Floor
  const floorMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.floorMap,
      bumpMap: enableBumpMap ? textures.floorBump : null,
      bumpScale: enableBumpMap ? 0.03 : 0,
      roughness: level.theme.floorStyle === 'cobble' ? 0.88 : 0.62,
      metalness: 0.04,
    })
  );
  const floor = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(level.width, level.depth)),
    floorMat
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.receiveShadow = true;
  root.add(floor);

  // Subtle woven rug beneath the main dining / tasting table for warm storytelling
  const tableFurniture = level.furniture.find((f) => f.kind === 'table');
  if (tableFurniture) {
    const rugMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color:
          level.theme.rugColor ??
          (level.id === 'pantry' ? 0x6b3a2e : level.id === 'cellar' ? 0x3b2c35 : 0x5c3734),
        roughness: 0.96,
      })
    );
    const rug = new THREE.Mesh(
      tracker.trackGeo(new THREE.PlaneGeometry(tableFurniture.w + 1.4, tableFurniture.d + 1.4)),
      rugMat
    );
    rug.rotation.x = -Math.PI * 0.5;
    rug.position.set(tableFurniture.x, 0.014, tableFurniture.z);
    rug.receiveShadow = true;
    root.add(rug);
  }

  // Room walls with wainscoting and dark baseboard
  const halfW = level.width * 0.5;
  const halfD = level.depth * 0.5;
  const wallH = level.wallHeight;
  const wallMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.wallMap, roughness: 0.88 })
  );
  const wainscotMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: level.theme.wainscotColor, roughness: 0.78 })
  );
  const baseboardMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: level.theme.baseboardColor, roughness: 0.72 })
  );

  const wallDefs: { w: number; x: number; z: number; ry: number }[] = [
    { w: level.width, x: 0, z: -halfD, ry: 0 },
    { w: level.width, x: 0, z: halfD, ry: Math.PI },
    { w: level.depth, x: -halfW, z: 0, ry: Math.PI * 0.5 },
    { w: level.depth, x: halfW, z: 0, ry: -Math.PI * 0.5 },
  ];

  wallDefs.forEach(({ w, x, z, ry }) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    wg.rotation.y = ry;

    const wall = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(w, wallH)), wallMat);
    wall.position.y = wallH * 0.5;
    wall.receiveShadow = true;
    wg.add(wall);

    const wainscot = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(w, 2.1, 0.14)), wainscotMat);
    wainscot.position.set(0, 1.05, 0.04);
    wainscot.receiveShadow = true;
    wg.add(wainscot);

    const base = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(w, 0.42, 0.22)), baseboardMat);
    base.position.set(0, 0.21, 0.08);
    wg.add(base);

    // Rail trim cap
    const rail = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(w, 0.16, 0.2)), baseboardMat);
    rail.position.set(0, 2.14, 0.08);
    wg.add(rail);

    root.add(wg);
  });

  // Instanced wall molding studs along north & south walls (shows instancing cleanly)
  const studCount = Math.floor(level.width / 2.2) * 2;
  const studGeo = tracker.trackGeo(new THREE.BoxGeometry(0.14, 1.65, 0.1));
  const studMesh = new THREE.InstancedMesh(studGeo, baseboardMat, studCount);
  let si = 0;
  for (let side = -1; side <= 1; side += 2) {
    const z = side * (halfD - 0.12);
    for (let x = -halfW + 1.1; x < halfW - 0.5 && si < studCount; x += 2.2) {
      _tmpPos.set(x, 1.15, z);
      _tmpQuat.identity();
      _tmpScale.set(1, 1, 1);
      _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
      studMesh.setMatrixAt(si++, _tmpMat);
    }
  }
  studMesh.count = si;
  studMesh.instanceMatrix.needsUpdate = true;
  studMesh.computeBoundingSphere();
  root.add(studMesh);

  // Moonlit windows with glowing sky pane & timber mullions
  const winPaneMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ map: textures.windowMap, color: 0xe6f2ff })
  );
  level.windows.forEach((win) => {
    const wg = new THREE.Group();
    wg.position.set(win.x, win.y, win.z);
    if (win.wall === 'east') wg.rotation.y = -Math.PI * 0.5;
    if (win.wall === 'west') wg.rotation.y = Math.PI * 0.5;
    if (win.wall === 'south') wg.rotation.y = Math.PI;

    const pane = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(win.w, win.h)), winPaneMat);
    wg.add(pane);

    // Outer frame bars
    const frameThick = 0.22;
    const hBar = tracker.trackGeo(new THREE.BoxGeometry(win.w + frameThick * 2, frameThick, 0.24));
    const vBar = tracker.trackGeo(new THREE.BoxGeometry(frameThick, win.h, 0.24));
    const top = new THREE.Mesh(hBar, baseboardMat);
    top.position.y = win.h * 0.5 + frameThick * 0.5;
    const bot = new THREE.Mesh(hBar, baseboardMat);
    bot.position.y = -win.h * 0.5 - frameThick * 0.5;
    const left = new THREE.Mesh(vBar, baseboardMat);
    left.position.x = -win.w * 0.5 - frameThick * 0.5;
    const right = new THREE.Mesh(vBar, baseboardMat);
    right.position.x = win.w * 0.5 + frameThick * 0.5;
    wg.add(top, bot, left, right);

    // Cross mullions
    const mV = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.11, win.h, 0.14)),
      baseboardMat
    );
    const mH = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(win.w, 0.11, 0.14)),
      baseboardMat
    );
    mV.position.z = 0.04;
    mH.position.z = 0.04;
    wg.add(mV, mH);

    // Soft moonlight shaft plane angled into the room
    const shaftMat = tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xaad0ff,
        transparent: true,
        opacity: 0.055,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const shaft = new THREE.Mesh(
      tracker.trackGeo(new THREE.PlaneGeometry(win.w * 1.15, 7.2)),
      shaftMat
    );
    shaft.rotation.x = -0.68;
    shaft.position.set(0, -1.9, 2.5);
    wg.add(shaft);

    root.add(wg);
  });

  // Furniture (shared unitBox + pooled PBR materials across level)
  const furnPool = createFurnitureAssetPool(tracker, textures.woodMap, textures.woodBump, enableBumpMap);
  const christmasPool = level.festive ? createChristmasAssetPool(tracker) : null;
  level.furniture.forEach((f) => {
    const fg = createFurnitureGroup(f, tracker, furnPool, castShadows, christmasPool ?? undefined);
    root.add(fg);
  });

  // High wall garlands, instanced fairy lights, wreaths, and snowy window sills (zero collision)
  if (christmasPool) {
    root.add(createFestiveRoomDecor(level, tracker, christmasPool));
  }

  // Mouse Hole Exit
  const exitRig = createMouseHoleModel(tracker);
  exitRig.group.position.set(level.exit.x, 0, level.exit.z);
  if (level.exit.wall === 'north') exitRig.group.rotation.y = 0;
  if (level.exit.wall === 'south') exitRig.group.rotation.y = Math.PI;
  if (level.exit.wall === 'west') exitRig.group.rotation.y = Math.PI * 0.5;
  if (level.exit.wall === 'east') exitRig.group.rotation.y = -Math.PI * 0.5;
  root.add(exitRig.group);

  // Cheese wedges
  const cheeses = new Map<string, THREE.Group>();
  level.cheese.forEach((c) => {
    const cg = createCheeseModel(tracker, castShadows);
    cg.position.set(c.x, 0, c.z);
    root.add(cg);
    cheeses.set(c.id, cg);
  });

  // Mousetraps
  const traps = new Map<string, TrapRig>();
  level.traps.forEach((t) => {
    const tr = createTrapModel(tracker, castShadows);
    tr.group.position.set(t.x, 0, t.z);
    tr.group.rotation.y = t.rotationY;
    root.add(tr.group);
    traps.set(t.id, tr);
  });

  // Soft radial contact shadow helper material
  const shadowMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );

  // Mouse hero
  const mouseRig = createMouseModel(tracker, castShadows);
  root.add(mouseRig.group);
  const mouseShadow = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(1.15, 1.15)), shadowMat);
  mouseShadow.rotation.x = -Math.PI * 0.5;
  mouseShadow.position.y = 0.022;
  root.add(mouseShadow);

  // Diegetic "HIDDEN" protective ring underneath mouse when tucked under furniture
  const hideRing = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(0.46, 0.62, 20)),
    tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x76e0a5,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    )
  );
  hideRing.rotation.x = -Math.PI * 0.5;
  hideRing.visible = false;
  root.add(hideRing);

  // Cat villain + dynamic ray-clipped vision cone
  const catRig = createCatModel(tracker, castShadows);
  if (level.festive) {
    catRig.head.add(createSantaHat(tracker));
  }
  root.add(catRig.group);
  const catShadow = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(1.85, 1.85)), shadowMat);
  catShadow.rotation.x = -Math.PI * 0.5;
  catShadow.position.y = 0.022;
  root.add(catShadow);

  const vision = buildVisionConeGeometry();
  tracker.trackGeo(vision.geo);
  const visionMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7ad6a8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const visionMesh = new THREE.Mesh(vision.geo, visionMat);
  visionMesh.frustumCulled = false;
  root.add(visionMesh);

  // Ambient dust motes via InstancedMesh
  const dustCount = preset.dustCount;
  const dustGeo = tracker.trackGeo(new THREE.OctahedronGeometry(0.055, 0));
  const dustMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffe8b5, transparent: true, opacity: 0.45 })
  );
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  const dustSeeds: SceneObjects['dustSeeds'] = [];
  for (let i = 0; i < dustCount; i++) {
    const d = {
      x: (Math.random() - 0.5) * (level.width - 2),
      y: 0.8 + Math.random() * 4.4,
      z: (Math.random() - 0.5) * (level.depth - 2),
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.45,
    };
    dustSeeds.push(d);
    _tmpPos.set(d.x, d.y, d.z);
    _tmpQuat.identity();
    _tmpScale.setScalar(0.85);
    _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
    dustMesh.setMatrixAt(i, _tmpMat);
  }
  dustMesh.instanceMatrix.needsUpdate = true;
  dustMesh.frustumCulled = false;
  root.add(dustMesh);

  // Pooled particle burst InstancedMesh (crumbs, jump puffs, trap sparks)
  const maxParticles = preset.maxParticles;
  const particleGeo = tracker.trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.11));
  const particleMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, maxParticles);
  particleMesh.frustumCulled = false;
  const particles: ParticleSlot[] = [];
  for (let i = 0; i < maxParticles; i++) {
    particles.push({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 0.4,
      scale: 0,
      color: 0xffd13b,
    });
    _tmpPos.set(0, -10, 0);
    _tmpScale.set(0, 0, 0);
    _tmpQuat.identity();
    _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
    particleMesh.setMatrixAt(i, _tmpMat);
    particleMesh.setColorAt(i, _tmpColor.setHex(0xffd13b));
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  root.add(particleMesh);

  return {
    root,
    tracker,
    textures,
    mouseRig,
    mouseShadow,
    hideRing,
    catRig,
    catShadow,
    exitRig,
    cheeses,
    traps,
    visionMesh,
    visionPositions: vision.positions,
    visionMat,
    dustMesh,
    dustSeeds,
    dustPlaced: true,
    particleMesh,
    particles,
    particleCursor: 0,
    particleColorsDirty: false,
    ambientLight,
    moonLight,
    pendantBulbs,
    christmasPool,
  };
}

function spawnParticleBurst(
  objs: SceneObjects,
  x: number,
  y: number,
  z: number,
  count: number,
  color: number,
  speed: number,
  upBoost: number,
  life: number
): void {
  const pool = objs.particles;
  _tmpColor.setHex(color);
  for (let i = 0; i < count; i++) {
    const idx = objs.particleCursor;
    const slot = pool[idx];
    objs.particleCursor = (idx + 1) % pool.length;
    const ang = Math.random() * Math.PI * 2;
    const spd = speed * (0.4 + Math.random() * 0.75);
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = Math.cos(ang) * spd;
    slot.vy = upBoost * (0.6 + Math.random() * 0.75);
    slot.vz = Math.sin(ang) * spd;
    slot.age = 0;
    slot.life = life * (0.75 + Math.random() * 0.45);
    slot.scale = 0.8 + Math.random() * 0.7;
    slot.color = color;
    objs.particleMesh.setColorAt(idx, _tmpColor);
  }
  objs.particleColorsDirty = true;
}

function SceneController({
  level,
  simRef,
  inputRef,
  screen,
  graphicsQuality,
  reduceMotion,
  isSoftwareGl,
  onHudUpdate,
  onGameEvent,
  onPhaseChange,
  onReady,
}: Omit<GameCanvasProps, 'onContextLost' | 'onContextRestored'>) {
  const { gl, scene, camera, size } = useThree();

  const screenRef = useRef(screen);
  const reduceMotionRef = useRef(reduceMotion);
  const onHudUpdateRef = useRef(onHudUpdate);
  const onGameEventRef = useRef(onGameEvent);
  const onPhaseChangeRef = useRef(onPhaseChange);
  const onReadyRef = useRef(onReady);
  const sceneObjectsRef = useRef<SceneObjects | null>(null);
  const sizeRef = useRef({ width: size.width, height: size.height });

  screenRef.current = screen;
  reduceMotionRef.current = reduceMotion;
  onHudUpdateRef.current = onHudUpdate;
  onGameEventRef.current = onGameEvent;
  onPhaseChangeRef.current = onPhaseChange;
  onReadyRef.current = onReady;
  sizeRef.current.width = size.width;
  sizeRef.current.height = size.height;

  // One-time renderer configuration + studio PMREM environment
  useEffect(() => {
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.04;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;

    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.24;
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTex.dispose();
    };
  }, [gl, scene]);

  // Apply graphics quality preset to renderer pixel ratio & shadows
  useEffect(() => {
    const preset = GRAPHICS_PRESETS[graphicsQuality];
    const targetPr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, preset.maxPixelRatio);
    gl.setPixelRatio(targetPr);
    gl.shadowMap.enabled = preset.shadowsEnabled && !isSoftwareGl;
    gl.setSize(size.width, size.height, false);
  }, [gl, graphicsQuality, isSoftwareGl, size.width, size.height]);

  // Rebuild & cleanly dispose level scene graph when level or graphicsQuality changes
  useEffect(() => {
    scene.background = new THREE.Color(level.theme.backgroundHex);
    scene.fog = new THREE.FogExp2(level.theme.fogColor, 0.022);

    const maxAniso = isSoftwareGl ? 1 : gl.capabilities.getMaxAnisotropy();
    const built = buildLevelScene(level, graphicsQuality, isSoftwareGl, maxAniso);
    scene.add(built.root);
    sceneObjectsRef.current = built;

    // Position camera cleanly behind spawn facing into open room
    const sim = simRef.current;
    camera.position.set(sim.player.x, 4.4, sim.player.z + 6.4);
    camera.lookAt(sim.player.x, 0.8, sim.player.z - 2.0);

    onReadyRef.current();

    return () => {
      scene.remove(built.root);
      built.textures.dispose();
      built.tracker.disposeAll();
      if (sceneObjectsRef.current === built) {
        sceneObjectsRef.current = null;
      }
    };
  }, [level, graphicsQuality, isSoftwareGl, gl, scene, camera, simRef]);

  // Main frame loop: uses requestAnimationFrame on GPU, afterDraw() pacing on software WebGL
  useEffect(() => {
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsedVisual = 0;
    let lastHudPush = 0;
    let lastDiscreteKey = '';
    let prevPhase: SimulationState['phase'] = simRef.current.phase;
    let lastSimInstance: SimulationState | null = null;
    let lastBuiltObj: SceneObjects | null = null;
    let lastCatX = NaN;
    let lastCatZ = NaN;
    let lastCatFacing = NaN;
    let lastPausedRenderKey = '';

    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    let camInitialized = false;

    const clearParticles = (objs: SceneObjects) => {
      _tmpPos.set(0, -10, 0);
      _tmpQuat.identity();
      _tmpScale.set(0, 0, 0);
      _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
      for (let i = 0; i < objs.particles.length; i++) {
        objs.particles[i].active = false;
        objs.particleMesh.setMatrixAt(i, _tmpMat);
      }
      objs.particleMesh.instanceMatrix.needsUpdate = true;
      objs.particleColorsDirty = false;
    };

    const syncVisuals = (objs: SceneObjects, sim: SimulationState, dt: number, isPlaying: boolean) => {
      const p = sim.player;
      const c = sim.cat;

      // Mouse rig transform & procedural animation
      objs.mouseRig.group.position.set(p.x, p.y, p.z);
      objs.mouseRig.group.rotation.y = p.facing;
      const blinkHide = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0;
      objs.mouseRig.group.visible = !blinkHide;

      const hSpeed = Math.hypot(p.vx, p.vz);
      const bob = p.grounded ? Math.sin(p.walkDistance * 5.2) * Math.min(0.06, hSpeed * 0.012) : 0;
      objs.mouseRig.body.position.y = bob;
      objs.mouseRig.body.scale.set(p.squashX, p.squashY, 1 / Math.sqrt(Math.max(0.5, p.squashX * p.squashY)));
      objs.mouseRig.body.rotation.x = p.grounded ? Math.min(0.14, hSpeed * 0.02) : THREE.MathUtils.clamp(-p.vy * 0.04, -0.25, 0.25);

      // Leg stride synced to distance traveled
      const stride = p.walkDistance * 5.4;
      objs.mouseRig.legs[0].position.z = 0.16 + Math.sin(stride) * 0.09 * Math.min(1, hSpeed * 0.2);
      objs.mouseRig.legs[1].position.z = 0.16 - Math.sin(stride) * 0.09 * Math.min(1, hSpeed * 0.2);
      objs.mouseRig.legs[2].position.z = -0.22 - Math.sin(stride) * 0.09 * Math.min(1, hSpeed * 0.2);
      objs.mouseRig.legs[3].position.z = -0.22 + Math.sin(stride) * 0.09 * Math.min(1, hSpeed * 0.2);
      objs.mouseRig.tail.rotation.y = Math.sin(elapsedVisual * 4.2 + p.walkDistance * 2.5) * 0.22;

      // Mouse contact shadow scales subtly with jump height
      const shadowScale = Math.max(0.45, 1 - p.y * 0.18);
      objs.mouseShadow.position.set(p.x, 0.022, p.z);
      objs.mouseShadow.scale.setScalar(shadowScale);

      // Protective ring when hidden under furniture
      objs.hideRing.visible = p.isHidden && isPlaying;
      objs.hideRing.position.set(p.x, 0.032, p.z);

      // Cat rig transform & animation
      objs.catRig.group.position.set(c.x, 0, c.z);
      objs.catRig.group.rotation.y = c.facing;
      const catSpeed = Math.hypot(c.vx, c.vz);
      const catStride = c.walkDistance * 3.1;
      objs.catRig.legs[0].rotation.x = Math.sin(catStride) * 0.42 * Math.min(1, catSpeed * 0.35);
      objs.catRig.legs[1].rotation.x = -Math.sin(catStride) * 0.42 * Math.min(1, catSpeed * 0.35);
      objs.catRig.legs[2].rotation.x = -Math.sin(catStride) * 0.42 * Math.min(1, catSpeed * 0.35);
      objs.catRig.legs[3].rotation.x = Math.sin(catStride) * 0.42 * Math.min(1, catSpeed * 0.35);
      objs.catRig.tail.rotation.z = Math.sin(elapsedVisual * (c.alertState === 'chase' ? 9 : 3.2)) * 0.28;
      objs.catRig.body.position.y = Math.abs(Math.sin(catStride)) * 0.06 * Math.min(1, catSpeed * 0.3);
      objs.catRig.head.rotation.y =
        c.alertState === 'search' ? Math.sin(elapsedVisual * 4.5) * 0.4 : 0;

      // Cat eye glow & diegetic overhead markers (? / !)
      if (c.alertState === 'chase') {
        objs.catRig.eyeMat.color.setHex(0xff6b54);
        objs.catRig.eyeMat.emissive.setHex(0xff2c1a);
        objs.catRig.eyeMat.emissiveIntensity = 2.4;
        objs.visionMat.color.setHex(0xff4a3d);
        objs.visionMat.opacity = 0.32;
        objs.catRig.alertQuestion.visible = false;
        objs.catRig.alertExclaim.visible = true;
        objs.catRig.alertExclaim.rotation.y = elapsedVisual * 2.2;
      } else if (c.alertState === 'suspicious' || c.alertState === 'search') {
        objs.catRig.eyeMat.color.setHex(0xffd24c);
        objs.catRig.eyeMat.emissive.setHex(0xffa614);
        objs.catRig.eyeMat.emissiveIntensity = 1.9;
        objs.visionMat.color.setHex(0xffbe3b);
        objs.visionMat.opacity = 0.26;
        objs.catRig.alertQuestion.visible = true;
        objs.catRig.alertQuestion.rotation.y = elapsedVisual * 1.8;
        objs.catRig.alertExclaim.visible = false;
      } else {
        objs.catRig.eyeMat.color.setHex(0xb7f25a);
        objs.catRig.eyeMat.emissive.setHex(0x8de036);
        objs.catRig.eyeMat.emissiveIntensity = 1.4;
        objs.visionMat.color.setHex(0x74d4a6);
        objs.visionMat.opacity = 0.19;
        objs.catRig.alertQuestion.visible = false;
        objs.catRig.alertExclaim.visible = false;
      }

      objs.catShadow.position.set(c.x, 0.022, c.z);

      // Real-time ray-clipped vision cone (skip rebuilding when cat hasn't moved/turned)
      if (
        !Number.isFinite(lastCatX) ||
        Math.abs(c.x - lastCatX) >= 0.01 ||
        Math.abs(c.z - lastCatZ) >= 0.01 ||
        Math.abs(c.facing - lastCatFacing) >= 0.005
      ) {
        lastCatX = c.x;
        lastCatZ = c.z;
        lastCatFacing = c.facing;
        updateVisionConeGeometry(
          objs.visionPositions,
          objs.visionMesh.geometry,
          c.x,
          c.z,
          c.facing,
          sim.level.cat.visionRange,
          sim.level.cat.visionHalfAngleRad,
          sim.level
        );
      }

      // Cheese bob & gentle spin
      const motionScale = reduceMotionRef.current ? 0 : 1;
      sim.cheeses.forEach((ch, idx) => {
        const mesh = objs.cheeses.get(ch.id);
        if (!mesh) return;
        mesh.visible = !ch.collected;
        if (!ch.collected) {
          mesh.rotation.y = elapsedVisual * 1.15 * motionScale + idx * 1.1;
          mesh.position.y = Math.sin(elapsedVisual * 2.6 + idx * 0.9) * 0.08 * motionScale;
        }
      });

      // Mousetrap hinged snap bar animation
      sim.traps.forEach((tr) => {
        const rig = objs.traps.get(tr.id);
        if (!rig) return;
        const targetAngle = tr.triggered ? 0.0 : -2.45;
        rig.snapBar.rotation.x = THREE.MathUtils.damp(rig.snapBar.rotation.x, targetAngle, 22, dt);
      });

      // Exit mouse hole glow beacon flares golden when all cheese is collected
      if (sim.exitOpen) {
        objs.exitRig.glowMat.emissiveIntensity = 1.55 + Math.sin(elapsedVisual * 4.5) * 0.35 * motionScale;
        objs.exitRig.glowMat.opacity = 0.9;
        objs.exitRig.beaconMat.opacity = 0.22 + Math.sin(elapsedVisual * 3.0) * 0.07 * motionScale;
        objs.exitRig.pointLight.intensity = 14;
        objs.exitRig.beaconMesh.visible = true;
      } else {
        objs.exitRig.glowMat.emissiveIntensity = 0.25;
        objs.exitRig.glowMat.opacity = 0.32;
        objs.exitRig.pointLight.intensity = 3.5;
        objs.exitRig.beaconMesh.visible = false;
      }

      // Dust motes gentle float (skip matrix upload when reduceMotion is active)
      if (!reduceMotionRef.current || !objs.dustPlaced) {
        const dustLen = objs.dustSeeds.length;
        for (let i = 0; i < dustLen; i++) {
          const d = objs.dustSeeds[i];
          const driftY = Math.sin(elapsedVisual * d.speed + d.phase) * 0.25 * motionScale;
          const driftX = Math.cos(elapsedVisual * d.speed * 0.6 + d.phase) * 0.18 * motionScale;
          _tmpPos.set(d.x + driftX, d.y + driftY, d.z);
          _tmpQuat.identity();
          const s = 0.75 + Math.sin(elapsedVisual * 1.4 + d.phase) * 0.25 * motionScale;
          _tmpScale.setScalar(s);
          _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
          objs.dustMesh.setMatrixAt(i, _tmpMat);
        }
        objs.dustMesh.instanceMatrix.needsUpdate = true;
        objs.dustPlaced = true;
      }

      // Update pooled particles
      let particlesDirty = false;
      for (let i = 0; i < objs.particles.length; i++) {
        const pt = objs.particles[i];
        if (!pt.active) continue;
        particlesDirty = true;
        pt.age += dt;
        if (pt.age >= pt.life) {
          pt.active = false;
          _tmpPos.set(0, -10, 0);
          _tmpScale.set(0, 0, 0);
          _tmpQuat.identity();
          _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
          objs.particleMesh.setMatrixAt(i, _tmpMat);
          continue;
        }
        pt.vy -= 14 * dt;
        pt.x += pt.vx * dt;
        pt.y = Math.max(0.05, pt.y + pt.vy * dt);
        pt.z += pt.vz * dt;
        const lifeT = 1 - pt.age / pt.life;
        _tmpPos.set(pt.x, pt.y, pt.z);
        _tmpQuat.identity();
        _tmpScale.setScalar(pt.scale * lifeT);
        _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
        objs.particleMesh.setMatrixAt(i, _tmpMat);
      }
      if (particlesDirty) objs.particleMesh.instanceMatrix.needsUpdate = true;
      if (objs.particleColorsDirty && objs.particleMesh.instanceColor) {
        objs.particleMesh.instanceColor.needsUpdate = true;
        objs.particleColorsDirty = false;
      }

      // Gentle fireplace flicker & fairy-light twinkle for festive levels
      const xp = objs.christmasPool;
      if (xp && !reduceMotionRef.current) {
        for (let i = 0; i < xp.flames.length; i++) {
          const fl = xp.flames[i];
          const flick = 0.92 + Math.sin(elapsedVisual * 11.5 + i) * 0.1 + Math.sin(elapsedVisual * 21.3) * 0.05;
          fl.scale.set(0.95 + Math.sin(elapsedVisual * 8.2) * 0.06, flick, 1);
        }
        for (let i = 0; i < xp.hearthLights.length; i++) {
          xp.hearthLights[i].intensity = 25 + Math.sin(elapsedVisual * 9.3 + i) * 3.5;
        }
        if (xp.fairyMesh && xp.fairyMesh.instanceColor) {
          for (let i = 0; i < xp.fairyPositions.length; i++) {
            const p = xp.fairyPositions[i];
            const b = 0.68 + 0.32 * Math.sin(elapsedVisual * 2.6 + p.phase);
            _tmpColor.setHex(xp.fairyBaseColors[i]).multiplyScalar(b);
            xp.fairyMesh.setColorAt(i, _tmpColor);
          }
          xp.fairyMesh.instanceColor.needsUpdate = true;
        }
      }
    };

    const updateCamera = (sim: SimulationState, dt: number, activeScreen: ScreenState) => {
      const p = sim.player;
      const persp = camera as THREE.PerspectiveCamera;

      // Gentle diorama orbit during menus so the world feels alive before Play
      if (
        activeScreen === 'menu' ||
        activeScreen === 'howToPlay' ||
        activeScreen === 'levelSelect' ||
        activeScreen === 'settings' ||
        activeScreen === 'loading'
      ) {
        const t = reduceMotionRef.current ? -0.45 : -0.45 + elapsedVisual * 0.14;
        const radiusX = sim.level.width * 0.36;
        const radiusZ = sim.level.depth * 0.36;
        const desiredX = Math.sin(t) * radiusX;
        const desiredZ = Math.cos(t) * radiusZ;
        const desiredY = 6.2;
        const safe = computeSafeCameraPosition(0, 0.9, -1.0, desiredX, desiredY, desiredZ, sim.level, 0.55);
        camera.position.set(safe.x, safe.y, safe.z);
        camera.lookAt(0.5, 0.75, -1.2);
        camInitialized = false;
        return;
      }

      // Third-person follow camera with wall & furniture collision pull-in
      const targetX = p.x;
      const targetY = p.y + GAME_CONFIG.camera.lookAtHeight;
      const targetZ = p.z;

      const aspect = persp.aspect || 1.33;
      const portraitBoost = aspect < 1 ? Math.min(1.55, 1 / Math.max(0.58, aspect) * 0.85) : 1;
      const followDist = GAME_CONFIG.camera.followDistance * portraitBoost;
      const followH = GAME_CONFIG.camera.followHeight * (aspect < 1 ? 1.18 : 1);

      const sinY = Math.sin(sim.cameraYaw);
      const cosY = Math.cos(sim.cameraYaw);
      const desiredX = targetX + sinY * followDist;
      const desiredY = targetY + followH;
      const desiredZ = targetZ + cosY * followDist;

      const safe = computeSafeCameraPosition(
        targetX,
        targetY,
        targetZ,
        desiredX,
        desiredY,
        desiredZ,
        sim.level,
        GAME_CONFIG.camera.collisionPullInMargin
      );

      if (!camInitialized) {
        camPos.set(safe.x, safe.y, safe.z);
        camLook.set(targetX, targetY, targetZ);
        camInitialized = true;
      } else {
        const pLerp = 1 - Math.exp(-GAME_CONFIG.camera.positionDamp * dt);
        const lLerp = 1 - Math.exp(-GAME_CONFIG.camera.lookDamp * dt);
        camPos.lerp(_tmpVec.set(safe.x, safe.y, safe.z), pLerp);
        camLook.lerp(_tmpVec.set(targetX, targetY, targetZ), lLerp);
      }

      // Subtle decaying trauma shake on hits (respects reduceMotion)
      const shakeAmt = reduceMotionRef.current ? 0 : sim.cameraTrauma * sim.cameraTrauma * 0.35;
      const sx = shakeAmt > 0.001 ? Math.sin(elapsedVisual * 58) * shakeAmt : 0;
      const sy = shakeAmt > 0.001 ? Math.cos(elapsedVisual * 49) * shakeAmt * 0.7 : 0;

      camera.position.set(camPos.x + sx, camPos.y + sy, camPos.z);
      camera.lookAt(camLook);

      // Subtle sprint FOV widen
      const targetFov =
        GAME_CONFIG.camera.fov + (p.isSprinting && !reduceMotionRef.current ? 4.5 : 0);
      if (Math.abs(persp.fov - targetFov) > 0.05) {
        persp.fov = THREE.MathUtils.damp(persp.fov, targetFov, 7, dt);
        persp.updateProjectionMatrix();
      }
    };

    function afterDraw(cb: () => void) {
      const context = gl.getContext() as WebGL2RenderingContext;
      if (!context || typeof context.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
      context.flush();
      const poll = () => {
        if (disposed) {
          if (sync) context.deleteSync(sync);
          return;
        }
        const status = sync ? context.getSyncParameter(sync, context.SYNC_STATUS) : context.SIGNALED;
        if (status === context.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) context.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const activeScreen = screenRef.current;
      const objs = sceneObjectsRef.current;
      const sim = simRef.current;

      // Reset camera snap, vision cache, and active particles whenever a new simulation starts (incl. same-level restart)
      if (sim !== lastSimInstance) {
        lastSimInstance = sim;
        camInitialized = false;
        prevPhase = sim.phase;
        lastDiscreteKey = '';
        lastCatX = NaN;
        lastPausedRenderKey = '';
        if (objs) clearParticles(objs);
      }
      if (objs !== lastBuiltObj) {
        lastBuiltObj = objs;
        lastCatX = NaN;
        lastPausedRenderKey = '';
      }

      if (activeScreen === 'paused') {
        prevPhase = sim.phase;
        const pausedKey = `${sizeRef.current.width}x${sizeRef.current.height}|${Boolean(objs)}|${reduceMotionRef.current ? 1 : 0}`;
        if (pausedKey !== lastPausedRenderKey) {
          lastPausedRenderKey = pausedKey;
          if (objs) {
            syncVisuals(objs, sim, 0, false);
          }
          updateCamera(sim, 0, activeScreen);
          gl.render(scene, camera);
        }
        if (isSoftwareGl) {
          frameId = window.setTimeout(tick, 120);
        } else {
          frameId = requestAnimationFrame(tick);
        }
        return;
      }
      lastPausedRenderKey = '';

      if (activeScreen === 'playing') {
        elapsedVisual += rawDt;
        const input = inputRef.current;
        stepSimulation(sim, input, rawDt);
        // Consume one-shot jump press edge immediately
        input.jumpPressed = false;

        // Dispatch events to audio & particle system
        if (objs && sim.events.length > 0) {
          for (let i = 0; i < sim.events.length; i++) {
            const ev = sim.events[i];
            onGameEventRef.current(ev);
            if (ev.type === 'cheese') {
              spawnParticleBurst(objs, ev.x, ev.y, ev.z, 12, 0xffd13b, 3.4, 3.8, 0.55);
            } else if (ev.type === 'jump') {
              spawnParticleBurst(objs, ev.x, 0.08, ev.z, 5, 0xded4be, 1.8, 1.4, 0.35);
            } else if (ev.type === 'land') {
              spawnParticleBurst(objs, ev.x, 0.08, ev.z, 6, 0xc9bca4, 2.2, 1.1, 0.3);
            } else if (ev.type === 'trapSnap') {
              spawnParticleBurst(objs, ev.x, ev.y, ev.z, 16, 0xff6b4a, 4.2, 4.5, 0.55);
            } else if (ev.type === 'caught') {
              spawnParticleBurst(objs, ev.x, ev.y, ev.z, 18, 0xff3b30, 4.8, 4.8, 0.6);
            } else if (ev.type === 'exitOpen') {
              spawnParticleBurst(objs, ev.x, ev.y, ev.z, 16, 0xffe066, 3.6, 5.2, 0.85);
            }
          }
        }

        // Handle discrete win/loss phase transitions
        if (sim.phase !== prevPhase && (sim.phase === 'won' || sim.phase === 'lost')) {
          prevPhase = sim.phase;
          onHudUpdateRef.current(buildHudSnapshot(sim));
          onPhaseChangeRef.current(sim.phase);
        } else {
          prevPhase = sim.phase;
        }

        // Push HUD snapshot at ~10 Hz or immediately on discrete changes
        const discreteKey = `${sim.cheeseCollected}|${sim.lives}|${sim.cat.alertState}|${sim.player.isHidden}|${sim.exitOpen}|${sim.spottedCount}`;
        if (discreteKey !== lastDiscreteKey || now - lastHudPush >= 100) {
          lastDiscreteKey = discreteKey;
          lastHudPush = now;
          onHudUpdateRef.current(buildHudSnapshot(sim));
        }
      } else {
        // Gentle idle world motion behind menus
        elapsedVisual += rawDt;
        prevPhase = sim.phase;
      }

      if (objs) {
        syncVisuals(objs, sim, rawDt, activeScreen === 'playing');
      }
      updateCamera(sim, rawDt, activeScreen);
      gl.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
  }, [gl, scene, camera, isSoftwareGl, simRef, inputRef]);

  return null;
}

export function GameCanvas(props: GameCanvasProps) {
  const { isSoftwareGl, graphicsQuality, onContextLost, onContextRestored } = props;
  const preset = GRAPHICS_PRESETS[graphicsQuality];

  return (
    <div className="fixed inset-0 w-full h-full" data-testid="game-canvas-container">
      <Canvas
        frameloop="never"
        shadows={preset.shadowsEnabled && !isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, preset.maxPixelRatio]}
        camera={{ fov: GAME_CONFIG.camera.fov, near: 0.12, far: 95, position: [-8, 5, 10] }}
        gl={{
          antialias: !isSoftwareGl && preset.antialias,
          powerPreference: 'high-performance',
          alpha: false,
        }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          const handleLost = (e: Event) => {
            e.preventDefault();
            onContextLost();
          };
          const handleRestored = () => {
            onContextRestored();
          };
          canvas.addEventListener('webglcontextlost', handleLost, false);
          canvas.addEventListener('webglcontextrestored', handleRestored, false);
        }}
      >
        <SceneController
          level={props.level}
          simRef={props.simRef}
          inputRef={props.inputRef}
          screen={props.screen}
          graphicsQuality={props.graphicsQuality}
          reduceMotion={props.reduceMotion}
          isSoftwareGl={props.isSoftwareGl}
          onHudUpdate={props.onHudUpdate}
          onGameEvent={props.onGameEvent}
          onPhaseChange={props.onPhaseChange}
          onReady={props.onReady}
        />
      </Canvas>
    </div>
  );
}
