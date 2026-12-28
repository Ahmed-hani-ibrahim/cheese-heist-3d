import * as THREE from 'three';
import type { FurnitureDef, LevelDef } from '../game/types';
import type { DisposableTracker, FurnitureAssetPool } from './models';

export interface ChristmasAssetPool {
  pineMat: THREE.MeshStandardMaterial;
  pineLightMat: THREE.MeshStandardMaterial;
  trunkMat: THREE.MeshStandardMaterial;
  redMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  silverMat: THREE.MeshStandardMaterial;
  creamTrimMat: THREE.MeshStandardMaterial;
  snowMat: THREE.MeshStandardMaterial;
  brickMat: THREE.MeshStandardMaterial;
  brickDarkMat: THREE.MeshStandardMaterial;
  emberMat: THREE.MeshStandardMaterial;
  flameOuterMat: THREE.MeshBasicMaterial;
  flameInnerMat: THREE.MeshBasicMaterial;
  starMat: THREE.MeshStandardMaterial;
  bulbMat: THREE.MeshBasicMaterial;
  ornamentGeo: THREE.IcosahedronGeometry;
  bulbGeo: THREE.OctahedronGeometry;
  ribbonMat: THREE.MeshStandardMaterial;
  /** Animated hearth refs populated when the fireplace is built. */
  flames: THREE.Group[];
  hearthLights: THREE.PointLight[];
  /** Twinkling fairy-light metadata updated gently when !reduceMotion. */
  fairyMesh: THREE.InstancedMesh | null;
  fairyBaseColors: number[];
  fairyPositions: { x: number; y: number; z: number; phase: number; scale: number }[];
}

const FAIRY_PALETTE = [0xffcf6b, 0xff5a4e, 0x6ce39a, 0xffe8a6, 0x7bc2ff];
const ORNAMENT_PALETTE = [0xd93838, 0xf2c14e, 0xe8edf5, 0x3b8ea5, 0xc73e6a];

const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _col = new THREE.Color();

export function createChristmasAssetPool(tracker: DisposableTracker): ChristmasAssetPool {
  return {
    pineMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e4d34, roughness: 0.88, flatShading: true })
    ),
    pineLightMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2b6944, roughness: 0.85, flatShading: true })
    ),
    trunkMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4f3220, roughness: 0.92, flatShading: true })
    ),
    redMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb8292f, roughness: 0.55, flatShading: true })
    ),
    greenMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x256341, roughness: 0.55, flatShading: true })
    ),
    goldMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf0c048, roughness: 0.28, metalness: 0.72 })
    ),
    silverMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdce6f2, roughness: 0.25, metalness: 0.65 })
    ),
    creamTrimMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf2ece1, roughness: 0.92, flatShading: true })
    ),
    snowMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeaf3ff, roughness: 0.78, flatShading: true })
    ),
    brickMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c3b2f, roughness: 0.9, flatShading: true })
    ),
    brickDarkMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b2220, roughness: 0.94, flatShading: true })
    ),
    emberMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff6e2b,
        emissive: 0xff4514,
        emissiveIntensity: 1.5,
        roughness: 0.5,
      })
    ),
    flameOuterMat: tracker.trackMat(
      new THREE.MeshBasicMaterial({ color: 0xff8b2b, transparent: true, opacity: 0.9 })
    ),
    flameInnerMat: tracker.trackMat(
      new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.95 })
    ),
    starMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe173,
        emissive: 0xffc13b,
        emissiveIntensity: 1.6,
        roughness: 0.2,
        metalness: 0.55,
      })
    ),
    bulbMat: tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff })),
    ornamentGeo: tracker.trackGeo(new THREE.IcosahedronGeometry(0.145, 0)),
    bulbGeo: tracker.trackGeo(new THREE.OctahedronGeometry(0.08, 0)),
    ribbonMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4c95d, roughness: 0.34, metalness: 0.45 })
    ),
    flames: [],
    hearthLights: [],
    fairyMesh: null,
    fairyBaseColors: [],
    fairyPositions: [],
  };
}

function addGiftMini(
  group: THREE.Group,
  unitBox: THREE.BoxGeometry,
  x: number,
  z: number,
  bw: number,
  bh: number,
  bd: number,
  boxMat: THREE.Material,
  ribbonMat: THREE.Material,
  ry = 0
): void {
  const gift = new THREE.Group();
  gift.position.set(x, 0, z);
  gift.rotation.y = ry;

  const box = new THREE.Mesh(unitBox, boxMat);
  box.scale.set(bw, bh, bd);
  box.position.y = bh * 0.5;
  gift.add(box);

  const r1 = new THREE.Mesh(unitBox, ribbonMat);
  r1.scale.set(bw + 0.04, bh + 0.03, 0.14);
  r1.position.y = bh * 0.5 + 0.01;
  gift.add(r1);

  const r2 = new THREE.Mesh(unitBox, ribbonMat);
  r2.scale.set(0.14, bh + 0.03, bd + 0.04);
  r2.position.y = bh * 0.5 + 0.01;
  gift.add(r2);

  const bow = new THREE.Mesh(unitBox, ribbonMat);
  bow.scale.set(0.32, 0.12, 0.18);
  bow.position.y = bh + 0.07;
  gift.add(bow);

  group.add(gift);
}

/**
 * Festive low-poly Christmas tree with tiered spruce cones, tinsel garlands,
 * instanced ornaments, glowing star topper, skirt, and gifts tucked inside footprint.
 */
export function createChristmasTreeGroup(
  def: FurnitureDef,
  tracker: DisposableTracker,
  basePool: FurnitureAssetPool,
  xPool: ChristmasAssetPool,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(def.x, 0, def.z);
  const maxR = Math.min(def.w, def.d) * 0.44;
  const treeH = def.h;

  // Crimson circular tree skirt
  const skirt = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(maxR * 0.88, maxR * 0.96, 0.06, 16)),
    xPool.redMat
  );
  skirt.position.y = 0.03;
  skirt.receiveShadow = true;
  group.add(skirt);

  // Gold skirt trim ring
  const trim = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(maxR * 0.92, 0.045, 5, 16)),
    xPool.goldMat
  );
  trim.rotation.x = Math.PI * 0.5;
  trim.position.y = 0.05;
  group.add(trim);

  // Trunk
  const trunk = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 1.3, 8)),
    xPool.trunkMat
  );
  trunk.position.y = 0.65;
  trunk.castShadow = castShadow;
  group.add(trunk);

  // 4 lush stacked spruce tiers + tinsel garland rings
  const tiers = [
    { y: 2.05, r: maxR * 0.98, h: 1.95, mat: xPool.pineMat, rot: 0.1 },
    { y: 3.15, r: maxR * 0.8, h: 1.8, mat: xPool.pineLightMat, rot: 0.55 },
    { y: 4.18, r: maxR * 0.6, h: 1.65, mat: xPool.pineMat, rot: 0.95 },
    { y: 5.08, r: maxR * 0.4, h: 1.45, mat: xPool.pineLightMat, rot: 1.4 },
  ];

  const ornMatrices: { mat: THREE.Matrix4; color: number }[] = [];

  tiers.forEach((tier, ti) => {
    const cone = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(tier.r, tier.h, 9)), tier.mat);
    cone.position.y = tier.y;
    cone.rotation.y = tier.rot;
    cone.castShadow = castShadow;
    cone.receiveShadow = true;
    group.add(cone);

    // Tinsel garland band angled slightly around the tier
    const tinsel = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(tier.r * 0.72, 0.052, 5, 16)),
      ti % 2 === 0 ? xPool.goldMat : xPool.silverMat
    );
    tinsel.rotation.x = Math.PI * 0.5 + (ti % 2 === 0 ? 0.14 : -0.14);
    tinsel.position.y = tier.y - tier.h * 0.22;
    group.add(tinsel);

    // Place ornaments cleanly on the outer slope of each tier
    const count = 8 - ti;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + ti * 0.6;
      const rr = tier.r * 0.8;
      const oy = tier.y - tier.h * 0.28 + (i % 2) * 0.24;
      _pos.set(Math.cos(ang) * rr, oy, Math.sin(ang) * rr);
      _quat.identity();
      _scale.setScalar(ti === 3 ? 0.82 : 1.0);
      const m = new THREE.Matrix4().compose(_pos, _quat, _scale);
      ornMatrices.push({ mat: m, color: ORNAMENT_PALETTE[(i + ti * 2) % ORNAMENT_PALETTE.length] });
    }
  });

  // All tree ornaments in a single InstancedMesh draw call (white base so instance colors stay vibrant)
  const ornMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.24, metalness: 0.42 })
  );
  const ornMesh = new THREE.InstancedMesh(xPool.ornamentGeo, ornMat, ornMatrices.length);
  ornMatrices.forEach((o, i) => {
    ornMesh.setMatrixAt(i, o.mat);
    ornMesh.setColorAt(i, _col.setHex(o.color));
  });
  ornMesh.instanceMatrix.needsUpdate = true;
  if (ornMesh.instanceColor) ornMesh.instanceColor.needsUpdate = true;
  ornMesh.computeBoundingSphere();
  group.add(ornMesh);

  // Glowing golden star topper (two overlapping low-poly star pyramids)
  const starGroup = new THREE.Group();
  starGroup.position.y = treeH - 0.5;
  const starGeo = tracker.trackGeo(new THREE.OctahedronGeometry(0.42, 0));
  const starA = new THREE.Mesh(starGeo, xPool.starMat);
  starA.scale.set(0.85, 1.15, 0.35);
  const starB = new THREE.Mesh(starGeo, xPool.starMat);
  starB.scale.set(0.85, 1.15, 0.35);
  starB.rotation.z = Math.PI * 0.25;
  starGroup.add(starA, starB);
  group.add(starGroup);

  // Small wrapped gifts tucked snugly inside the tree's collision footprint
  addGiftMini(group, basePool.unitBox, -0.95, 0.85, 0.82, 0.58, 0.72, xPool.redMat, xPool.goldMat, 0.22);
  addGiftMini(group, basePool.unitBox, 0.35, 1.12, 0.72, 0.48, 0.64, xPool.creamTrimMat, xPool.redMat, -0.18);
  addGiftMini(group, basePool.unitBox, -1.2, -0.3, 0.68, 0.64, 0.68, xPool.greenMat, xPool.goldMat, 0.4);
  addGiftMini(group, basePool.unitBox, 0.95, 0.55, 0.62, 0.44, 0.62, xPool.goldMat, xPool.redMat, 0.08);

  return group;
}

/**
 * Low-poly brick fireplace with glowing embers, animated flame cones,
 * mantel garland, hanging stockings, and wreath above.
 */
export function createFireplaceGroup(
  def: FurnitureDef,
  tracker: DisposableTracker,
  basePool: FurnitureAssetPool,
  xPool: ChristmasAssetPool,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(def.x, 0, def.z);
  const { w, d, h } = def;

  const addBox = (
    bw: number,
    bh: number,
    bd: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    shadow = castShadow
  ) => {
    const m = new THREE.Mesh(basePool.unitBox, mat);
    m.scale.set(bw, bh, bd);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // Hearth base slab
  addBox(w + 0.16, 0.32, d + 0.14, 0, 0.16, 0, xPool.brickDarkMat);

  // Flanking brick pillars around firebox opening
  const sideW = 1.05;
  addBox(sideW, 2.35, d * 0.92, -(w * 0.5 - sideW * 0.5), 1.48, 0, xPool.brickMat);
  addBox(sideW, 2.35, d * 0.92, w * 0.5 - sideW * 0.5, 1.48, 0, xPool.brickMat);

  // Recessed dark firebox back & inner floor
  addBox(w - sideW * 2 + 0.1, 2.15, 0.38, 0, 1.38, -d * 0.25, xPool.brickDarkMat, false);

  // Mantel lintel & wooden shelf
  addBox(w + 0.28, 0.34, d + 0.18, 0, 2.8, 0.04, basePool.darkWoodMat);
  addBox(w + 0.1, 0.2, d * 0.96, 0, 2.58, 0.02, xPool.brickMat);

  // Upper chimney breast
  addBox(w * 0.72, h - 2.95, d * 0.78, 0, 2.95 + (h - 2.95) * 0.5, -0.1, xPool.brickMat);

  // Glowing ember logs inside firebox
  const logGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 1.5, 7));
  [-0.22, 0.22].forEach((lz, i) => {
    const log = new THREE.Mesh(logGeo, xPool.trunkMat);
    log.rotation.z = Math.PI * 0.5;
    log.rotation.y = i === 0 ? 0.16 : -0.14;
    log.position.set(0, 0.48, lz + 0.08);
    group.add(log);
  });
  const embers = new THREE.Mesh(basePool.unitBox, xPool.emberMat);
  embers.scale.set(1.45, 0.16, 0.7);
  embers.position.set(0, 0.38, 0.15);
  group.add(embers);

  // Stylized warm animated flame cones
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 0.56, 0.18);
  const fGeo = tracker.trackGeo(new THREE.ConeGeometry(0.36, 1.15, 7));
  const fInnerGeo = tracker.trackGeo(new THREE.ConeGeometry(0.2, 0.78, 6));
  const fMain = new THREE.Mesh(fGeo, xPool.flameOuterMat);
  fMain.position.y = 0.5;
  const fLeft = new THREE.Mesh(fGeo, xPool.flameOuterMat);
  fLeft.scale.set(0.65, 0.72, 0.65);
  fLeft.position.set(-0.34, 0.32, -0.04);
  const fRight = new THREE.Mesh(fGeo, xPool.flameOuterMat);
  fRight.scale.set(0.6, 0.68, 0.6);
  fRight.position.set(0.32, 0.3, 0.02);
  const fCore = new THREE.Mesh(fInnerGeo, xPool.flameInnerMat);
  fCore.position.y = 0.38;
  flameGroup.add(fMain, fLeft, fRight, fCore);
  group.add(flameGroup);
  xPool.flames.push(flameGroup);

  // Warm orange hearth point light glowing across parlor floor
  const hearthLight = new THREE.PointLight(0xff8c40, 26, 14, 2);
  hearthLight.position.set(0, 1.35, 1.35);
  group.add(hearthLight);
  xPool.hearthLights.push(hearthLight);

  // Evergreen garland draped across mantel front
  const mantelGarland = new THREE.Mesh(basePool.unitBox, xPool.pineMat);
  mantelGarland.scale.set(w + 0.16, 0.24, 0.28);
  mantelGarland.position.set(0, 2.98, d * 0.5 + 0.02);
  group.add(mantelGarland);

  // 3 hanging Christmas stockings (red, green, gold) with white cuffs
  const stockingMats = [xPool.redMat, xPool.greenMat, xPool.goldMat];
  [-1.15, 0, 1.15].forEach((sx, idx) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 2.52, d * 0.5 + 0.08);
    const body = new THREE.Mesh(basePool.unitBox, stockingMats[idx]);
    body.scale.set(0.34, 0.58, 0.16);
    body.position.y = -0.26;
    const foot = new THREE.Mesh(basePool.unitBox, stockingMats[idx]);
    foot.scale.set(0.46, 0.22, 0.18);
    foot.position.set(0.08, -0.5, 0);
    const cuff = new THREE.Mesh(basePool.unitBox, xPool.creamTrimMat);
    cuff.scale.set(0.39, 0.16, 0.2);
    cuff.position.y = 0.02;
    sg.add(body, foot, cuff);
    group.add(sg);
  });

  // Wreath centered on chimney breast above mantel
  const wreath = createWreathMesh(tracker, xPool, 0.62);
  wreath.position.set(0, 3.82, d * 0.39 + 0.08);
  group.add(wreath);

  return group;
}

/**
 * Large wrapped holiday gift box filling the exact furniture collision footprint.
 */
export function createGiftStackGroup(
  def: FurnitureDef,
  tracker: DisposableTracker,
  basePool: FurnitureAssetPool,
  xPool: ChristmasAssetPool,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(def.x, 0, def.z);
  const { w, d, h } = def;
  const wrapMat = def.tint
    ? tracker.trackMat(new THREE.MeshStandardMaterial({ color: def.tint, roughness: 0.48, flatShading: true }))
    : xPool.redMat;

  // Main box body
  const body = new THREE.Mesh(basePool.unitBox, wrapMat);
  body.scale.set(w - 0.1, h - 0.18, d - 0.1);
  body.position.y = (h - 0.18) * 0.5;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  group.add(body);

  // Overlapping lid
  const lid = new THREE.Mesh(basePool.unitBox, wrapMat);
  lid.scale.set(w, 0.24, d);
  lid.position.y = h - 0.12;
  lid.castShadow = castShadow;
  group.add(lid);

  // Crossed gold ribbons
  const ribX = new THREE.Mesh(basePool.unitBox, xPool.ribbonMat);
  ribX.scale.set(w + 0.04, h + 0.02, 0.28);
  ribX.position.y = h * 0.5 + 0.01;
  const ribZ = new THREE.Mesh(basePool.unitBox, xPool.ribbonMat);
  ribZ.scale.set(0.28, h + 0.02, d + 0.04);
  ribZ.position.y = h * 0.5 + 0.01;
  group.add(ribX, ribZ);

  // Double-loop bow on top
  const loopGeo = tracker.trackGeo(new THREE.TorusGeometry(0.26, 0.075, 5, 10));
  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(loopGeo, xPool.ribbonMat);
    loop.position.set(side * 0.24, h + 0.16, 0);
    loop.rotation.z = side * 0.45;
    group.add(loop);
  });

  return group;
}

function createWreathMesh(
  tracker: DisposableTracker,
  xPool: ChristmasAssetPool,
  radius: number
): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(radius, radius * 0.26, 6, 14)),
    xPool.pineMat
  );
  g.add(ring);

  // Tiny festive berries / ornaments around wreath
  const berryGeo = tracker.trackGeo(new THREE.SphereGeometry(radius * 0.11, 6, 5));
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.35;
    const berry = new THREE.Mesh(berryGeo, i % 2 === 0 ? xPool.redMat : xPool.goldMat);
    berry.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, radius * 0.22);
    g.add(berry);
  }

  // Red bow at bottom of wreath
  const bow = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(radius * 0.55, radius * 0.32, radius * 0.22)),
    xPool.redMat
  );
  bow.position.set(0, -radius * 0.92, radius * 0.24);
  g.add(bow);
  return g;
}

/**
 * Jaunty low-poly Santa hat attached to the cat's head in the Christmas level.
 * Purely visual — leaves cat collision size and AI completely untouched.
 */
export function createSantaHat(tracker: DisposableTracker): THREE.Group {
  const hat = new THREE.Group();
  hat.position.set(0, 0.26, 0.02);
  hat.rotation.z = -0.14;
  hat.rotation.x = -0.08;

  const redMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.65, flatShading: true })
  );
  const fluffMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.92, flatShading: true })
  );

  // Fluffy white brim
  const brim = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.24, 0.075, 6, 12)), fluffMat);
  brim.rotation.x = Math.PI * 0.5;
  hat.add(brim);

  // Tapered crimson cap
  const cap = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.25, 0.56, 8)), redMat);
  cap.position.set(-0.04, 0.26, -0.04);
  cap.rotation.z = 0.22;
  hat.add(cap);

  // White pom-pom tip
  const pom = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.085, 7, 6)), fluffMat);
  pom.position.set(-0.14, 0.52, -0.06);
  hat.add(pom);

  return hat;
}

/**
 * High wall-mounted evergreen garlands, single-InstancedMesh twinkling fairy lights,
 * wreaths, and snowy window sills. Strictly above floor/camera paths.
 */
export function createFestiveRoomDecor(
  level: LevelDef,
  tracker: DisposableTracker,
  xPool: ChristmasAssetPool
): THREE.Group {
  const root = new THREE.Group();
  const halfW = level.width * 0.5;
  const halfD = level.depth * 0.5;
  const garlandY = level.wallHeight - 0.95;

  const fairyPoints: { x: number; y: number; z: number; phase: number; scale: number }[] = [];
  const garlandGeo = tracker.trackGeo(new THREE.BoxGeometry(1, 0.26, 0.24));

  // Garland strips + scalloped fairy lights high along all 4 walls
  const addWallGarland = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    normX: number,
    normZ: number,
    bulbs: number
  ) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const segs = Math.max(4, Math.floor(len / 3.4));
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const tm = (t0 + t1) * 0.5;
      const gx = x1 + (x2 - x1) * tm + normX * 0.16;
      const gz = z1 + (z2 - z1) * tm + normZ * 0.16;
      const g = new THREE.Mesh(garlandGeo, xPool.pineMat);
      g.scale.x = len / segs + 0.08;
      g.position.set(gx, garlandY, gz);
      g.rotation.y = Math.atan2(-(z2 - z1), x2 - x1);
      root.add(g);
    }

    for (let i = 0; i < bulbs; i++) {
      const t = (i + 0.5) / bulbs;
      const sag = Math.abs(Math.sin(t * Math.PI * 3)) * 0.42;
      fairyPoints.push({
        x: x1 + (x2 - x1) * t + normX * 0.28,
        y: garlandY - 0.14 - sag,
        z: z1 + (z2 - z1) * t + normZ * 0.28,
        phase: i * 0.85,
        scale: 1.0,
      });
    }
  };

  addWallGarland(-halfW + 0.5, -halfD, halfW - 0.5, -halfD, 0, 1, 16);
  addWallGarland(-halfW + 0.5, halfD, halfW - 0.5, halfD, 0, -1, 16);
  addWallGarland(-halfW, -halfD + 0.5, -halfW, halfD - 0.5, 1, 0, 12);
  addWallGarland(halfW, -halfD + 0.5, halfW, halfD - 0.5, -1, 0, 12);

  // Spiral fairy lights around the Christmas tree too (same InstancedMesh!)
  const treeDef = level.furniture.find((f) => f.kind === 'tree');
  if (treeDef) {
    const treeR = Math.min(treeDef.w, treeDef.d) * 0.42;
    const count = 20;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const ang = t * Math.PI * 5.2;
      const rr = treeR * (0.94 - t * 0.68);
      fairyPoints.push({
        x: treeDef.x + Math.cos(ang) * rr,
        y: 1.55 + t * 4.0,
        z: treeDef.z + Math.sin(ang) * rr,
        phase: i * 0.65 + 1.2,
        scale: 0.92,
      });
    }
  }

  // Single InstancedMesh for ALL fairy lights across walls + tree (1 draw call!)
  const fairyMesh = new THREE.InstancedMesh(xPool.bulbGeo, xPool.bulbMat, fairyPoints.length);
  const baseColors: number[] = [];
  fairyPoints.forEach((fp, i) => {
    _pos.set(fp.x, fp.y, fp.z);
    _quat.identity();
    _scale.setScalar(fp.scale);
    _mat.compose(_pos, _quat, _scale);
    fairyMesh.setMatrixAt(i, _mat);
    const hex = FAIRY_PALETTE[i % FAIRY_PALETTE.length];
    baseColors.push(hex);
    fairyMesh.setColorAt(i, _col.setHex(hex));
  });
  fairyMesh.instanceMatrix.needsUpdate = true;
  if (fairyMesh.instanceColor) fairyMesh.instanceColor.needsUpdate = true;
  fairyMesh.computeBoundingSphere();
  root.add(fairyMesh);

  xPool.fairyMesh = fairyMesh;
  xPool.fairyBaseColors = baseColors;
  xPool.fairyPositions = fairyPoints;

  // Festive wreaths on west and south walls high above movement
  const westWreath = createWreathMesh(tracker, xPool, 0.72);
  westWreath.position.set(-halfW + 0.16, 4.7, -2.2);
  westWreath.rotation.y = Math.PI * 0.5;
  root.add(westWreath);

  const southWreath = createWreathMesh(tracker, xPool, 0.72);
  southWreath.position.set(-3.4, 4.7, halfD - 0.16);
  southWreath.rotation.y = Math.PI;
  root.add(southWreath);

  // Frosted snow mounds perched cleanly on every window sill
  level.windows.forEach((win) => {
    const sill = new THREE.Group();
    sill.position.set(win.x, win.y - win.h * 0.5 + 0.06, win.z);
    if (win.wall === 'east') sill.rotation.y = -Math.PI * 0.5;
    if (win.wall === 'west') sill.rotation.y = Math.PI * 0.5;
    if (win.wall === 'south') sill.rotation.y = Math.PI;

    const snowBar = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(win.w + 0.18, 0.16, 0.28)),
      xPool.snowMat
    );
    snowBar.position.z = 0.08;
    sill.add(snowBar);
    root.add(sill);
  });

  return root;
}
