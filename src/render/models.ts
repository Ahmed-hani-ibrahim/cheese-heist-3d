import * as THREE from 'three';
import type { FurnitureDef } from '../game/types';
import {
  createChristmasTreeGroup,
  createFireplaceGroup,
  createGiftStackGroup,
  type ChristmasAssetPool,
} from './christmas';

export interface MouseRig {
  group: THREE.Group;
  body: THREE.Group;
  tail: THREE.Mesh;
  legs: THREE.Mesh[];
  ears: THREE.Group[];
  head: THREE.Group;
}

export interface CatRig {
  group: THREE.Group;
  body: THREE.Group;
  tail: THREE.Group;
  legs: THREE.Mesh[];
  head: THREE.Group;
  eyeMeshes: THREE.Mesh[];
  eyeMat: THREE.MeshStandardMaterial;
  alertQuestion: THREE.Group;
  alertExclaim: THREE.Group;
}

export interface TrapRig {
  group: THREE.Group;
  snapBar: THREE.Group;
}

export interface ExitRig {
  group: THREE.Group;
  glowMesh: THREE.Mesh;
  glowMat: THREE.MeshStandardMaterial;
  beaconMesh: THREE.Mesh;
  beaconMat: THREE.MeshBasicMaterial;
  pointLight: THREE.PointLight;
}

export interface DisposableTracker {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  trackGeo<T extends THREE.BufferGeometry>(g: T): T;
  trackMat<T extends THREE.Material>(m: T): T;
  disposeAll(): void;
}

export function createDisposableTracker(): DisposableTracker {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  return {
    geometries,
    materials,
    trackGeo<T extends THREE.BufferGeometry>(g: T): T {
      geometries.add(g);
      return g;
    },
    trackMat<T extends THREE.Material>(m: T): T {
      materials.add(m);
      return m;
    },
    disposeAll() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      geometries.clear();
      materials.clear();
    },
  };
}

/**
 * Stylized low-poly Mouse hero model facing +Z with bottom pivot at y = 0.
 */
export function createMouseModel(tracker: DisposableTracker, castShadow: boolean): MouseRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const furMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa69e94, roughness: 0.85, metalness: 0.02, flatShading: true })
  );
  const bellyMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xddd4c8, roughness: 0.9, metalness: 0.0, flatShading: true })
  );
  const pinkMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe695a3, roughness: 0.62, metalness: 0.04, flatShading: true })
  );
  const eyeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16141a, roughness: 0.14, metalness: 0.1 })
  );
  const eyeShineMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  const whiskerMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeae2d4, roughness: 0.6 })
  );
  const scarfMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.72, metalness: 0.04, flatShading: true })
  );

  // Plump torso
  const torsoGeo = tracker.trackGeo(new THREE.SphereGeometry(0.28, 10, 8));
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.scale.set(0.95, 0.82, 1.28);
  torso.position.set(0, 0.28, -0.04);
  torso.castShadow = castShadow;
  body.add(torso);

  // Cream belly accent
  const belly = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.21, 8, 6)), bellyMat);
  belly.scale.set(0.9, 0.65, 1.15);
  belly.position.set(0, 0.2, -0.02);
  body.add(belly);

  // Cute red heist bandana/collar around neck
  const scarf = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.18, 0.048, 6, 12)), scarfMat);
  scarf.rotation.x = Math.PI * 0.44;
  scarf.position.set(0, 0.3, 0.22);
  body.add(scarf);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 0.34, 0.32);
  body.add(head);

  const cranium = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.19, 10, 8)), furMat);
  cranium.scale.set(0.95, 0.85, 1.1);
  cranium.castShadow = castShadow;
  head.add(cranium);

  const snout = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.115, 0.24, 8)), furMat);
  snout.rotation.x = Math.PI * 0.52;
  snout.position.set(0, -0.03, 0.21);
  snout.castShadow = castShadow;
  head.add(snout);

  const nose = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.044, 7, 6)), pinkMat);
  nose.position.set(0, -0.02, 0.33);
  head.add(nose);

  // Ears
  const ears: THREE.Group[] = [];
  const earOuterGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 10));
  const earInnerGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.048, 10));
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.16, 0.16, -0.02);
    ear.rotation.z = side * -0.45;
    ear.rotation.x = 0.22;

    const outer = new THREE.Mesh(earOuterGeo, furMat);
    outer.rotation.x = Math.PI * 0.5;
    outer.castShadow = castShadow;
    ear.add(outer);

    const inner = new THREE.Mesh(earInnerGeo, pinkMat);
    inner.rotation.x = Math.PI * 0.5;
    inner.position.z = 0.008;
    ear.add(inner);

    head.add(ear);
    ears.push(ear);
  });

  // Eyes with tiny bright specular catchlight
  const eyeGeo = tracker.trackGeo(new THREE.SphereGeometry(0.036, 7, 6));
  const shineGeo = tracker.trackGeo(new THREE.SphereGeometry(0.013, 5, 4));
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.088, 0.048, 0.145);
    head.add(eye);
    const shine = new THREE.Mesh(shineGeo, eyeShineMat);
    shine.position.set(side * 0.08, 0.06, 0.175);
    head.add(shine);
  });

  // Whiskers
  const whiskGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.006, 0.004, 0.22, 4));
  [-1, 1].forEach((side) => {
    for (let w = 0; w < 2; w++) {
      const whisker = new THREE.Mesh(whiskGeo, whiskerMat);
      whisker.rotation.z = Math.PI * 0.5 + (w === 0 ? 0.12 : -0.14) * side;
      whisker.rotation.y = side * -0.22;
      whisker.position.set(side * 0.12, -0.02 + w * 0.025, 0.24);
      head.add(whisker);
    }
  });

  // Curved pink tail using TubeGeometry
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.18, -0.34),
    new THREE.Vector3(0.08, 0.15, -0.58),
    new THREE.Vector3(-0.06, 0.22, -0.82),
    new THREE.Vector3(0.03, 0.3, -1.0),
  ]);
  const tailGeo = tracker.trackGeo(new THREE.TubeGeometry(tailCurve, 12, 0.03, 6, false));
  const tail = new THREE.Mesh(tailGeo, pinkMat);
  tail.castShadow = castShadow;
  body.add(tail);

  // Four little paws
  const legs: THREE.Mesh[] = [];
  const legGeo = tracker.trackGeo(new THREE.SphereGeometry(0.075, 6, 5));
  const legOffsets: [number, number, number][] = [
    [-0.14, 0.06, 0.16],
    [0.14, 0.06, 0.16],
    [-0.16, 0.065, -0.22],
    [0.16, 0.065, -0.22],
  ];
  legOffsets.forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, pinkMat);
    leg.scale.set(0.85, 0.72, 1.3);
    leg.position.set(lx, ly, lz);
    leg.castShadow = castShadow;
    body.add(leg);
    legs.push(leg);
  });

  return { group, body, tail, legs, ears, head };
}

/**
 * Stylized low-poly Cat villain model facing +Z with glowing eyes and diegetic ? / ! markers.
 */
export function createCatModel(tracker: DisposableTracker, castShadow: boolean): CatRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const furMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b4156, roughness: 0.8, metalness: 0.06, flatShading: true })
  );
  const stripeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x221d28, roughness: 0.86, metalness: 0.04, flatShading: true })
  );
  const ruffMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.9, metalness: 0.0, flatShading: true })
  );
  const earInnerMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc27a82, roughness: 0.7 })
  );
  const eyeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb7f25a,
      emissive: 0x8de036,
      emissiveIntensity: 1.4,
      roughness: 0.16,
      metalness: 0.15,
    })
  );
  const pupilMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: 0x100d14 })
  );
  const noseMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc46b75, roughness: 0.5 })
  );

  // Sleek torso
  const torso = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.68, 0.58, 1.24)), furMat);
  torso.position.set(0, 0.78, -0.05);
  torso.castShadow = castShadow;
  body.add(torso);

  // Back stripes
  const stripeGeo = tracker.trackGeo(new THREE.BoxGeometry(0.71, 0.14, 0.16));
  [-0.36, -0.02, 0.3].forEach((sz) => {
    const s = new THREE.Mesh(stripeGeo, stripeMat);
    s.position.set(0, 1.04, sz);
    body.add(s);
  });

  // Chest ruff
  const ruff = new THREE.Mesh(tracker.trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), ruffMat);
  ruff.scale.set(1.02, 0.95, 0.8);
  ruff.position.set(0, 0.78, 0.52);
  ruff.castShadow = castShadow;
  body.add(ruff);

  // Red collar with gold bell (accent detail!)
  const collarMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9f2828, roughness: 0.55 })
  );
  const bellMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.22, metalness: 0.85 })
  );
  const collar = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.28, 0.055, 6, 12)), collarMat);
  collar.rotation.x = Math.PI * 0.42;
  collar.position.set(0, 0.96, 0.52);
  body.add(collar);
  const bell = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), bellMat);
  bell.position.set(0, 0.72, 0.78);
  body.add(bell);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.18, 0.66);
  body.add(head);

  const skull = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.58, 0.48, 0.52)), furMat);
  skull.castShadow = castShadow;
  head.add(skull);

  const muzzle = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.18)), ruffMat);
  muzzle.position.set(0, -0.1, 0.28);
  head.add(muzzle);

  const nose = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.055, 0.08, 4)), noseMat);
  nose.rotation.x = Math.PI * 0.5;
  nose.rotation.y = Math.PI * 0.25;
  nose.position.set(0, -0.04, 0.37);
  head.add(nose);

  // Pointed ears
  const earGeo = tracker.trackGeo(new THREE.ConeGeometry(0.14, 0.28, 4));
  const innerEarGeo = tracker.trackGeo(new THREE.ConeGeometry(0.075, 0.17, 4));
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(side * 0.2, 0.32, 0.02);
    ear.rotation.z = side * -0.16;
    ear.rotation.y = Math.PI * 0.25;
    ear.castShadow = castShadow;
    head.add(ear);

    const inner = new THREE.Mesh(innerEarGeo, earInnerMat);
    inner.position.set(side * 0.2, 0.3, 0.085);
    inner.rotation.z = side * -0.16;
    head.add(inner);
  });

  // Glowing eyes
  const eyeMeshes: THREE.Mesh[] = [];
  const eyeGeo = tracker.trackGeo(new THREE.SphereGeometry(0.075, 8, 6));
  const pupilGeo = tracker.trackGeo(new THREE.BoxGeometry(0.028, 0.1, 0.03));
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.scale.set(1.05, 0.85, 0.55);
    eye.position.set(side * 0.155, 0.05, 0.25);
    head.add(eye);
    eyeMeshes.push(eye);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(side * 0.155, 0.05, 0.295);
    head.add(pupil);
  });

  // Four legs
  const legs: THREE.Mesh[] = [];
  const legGeo = tracker.trackGeo(new THREE.BoxGeometry(0.17, 0.58, 0.19));
  const legCoords: [number, number, number][] = [
    [-0.22, 0.29, 0.38],
    [0.22, 0.29, 0.38],
    [-0.22, 0.29, -0.45],
    [0.22, 0.29, -0.45],
  ];
  legCoords.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(x, y, z);
    leg.castShadow = castShadow;
    body.add(leg);
    legs.push(leg);
  });

  // High curved tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.96, -0.62);
  body.add(tail);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.42, -0.35),
    new THREE.Vector3(0, 0.92, -0.25),
    new THREE.Vector3(0, 1.15, -0.46),
  ]);
  const tailMesh = new THREE.Mesh(
    tracker.trackGeo(new THREE.TubeGeometry(tailCurve, 12, 0.068, 6, false)),
    stripeMat
  );
  tailMesh.castShadow = castShadow;
  tail.add(tailMesh);

  // Diegetic 3D alert markers floating over the cat's head (? for suspicious/search, ! for chase)
  const alertQuestion = new THREE.Group();
  alertQuestion.position.set(0, 2.25, 0.35);
  alertQuestion.visible = false;
  const qMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffc845, emissive: 0xffa818, emissiveIntensity: 0.9, roughness: 0.25 })
  );
  const qStem = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.16, 0.34, 0.16)), qMat);
  qStem.position.y = 0.14;
  alertQuestion.add(qStem);
  const qTop = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.16)), qMat);
  qTop.position.y = 0.38;
  alertQuestion.add(qTop);
  const qDot = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.095, 8, 6)), qMat);
  qDot.position.y = -0.14;
  alertQuestion.add(qDot);
  group.add(alertQuestion);

  const alertExclaim = new THREE.Group();
  alertExclaim.position.set(0, 2.35, 0.35);
  alertExclaim.visible = false;
  const eMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff4d42, emissive: 0xff281c, emissiveIntensity: 1.1, roughness: 0.22 })
  );
  const eBar = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.18, 0.56, 0.16)), eMat);
  eBar.position.y = 0.22;
  alertExclaim.add(eBar);
  const eDot = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), eMat);
  eDot.position.y = -0.2;
  alertExclaim.add(eDot);
  group.add(alertExclaim);

  return { group, body, tail, legs, head, eyeMeshes, eyeMat, alertQuestion, alertExclaim };
}

/**
 * Unmistakable bright golden Swiss cheese wedge with real carved holes via ExtrudeGeometry!
 */
export function createCheeseModel(tracker: DisposableTracker, castShadow: boolean): THREE.Group {
  const group = new THREE.Group();

  const cheeseShape = new THREE.Shape();
  cheeseShape.moveTo(-0.46, -0.32);
  cheeseShape.lineTo(0.48, -0.28);
  cheeseShape.quadraticCurveTo(0.42, 0.26, -0.12, 0.34);
  cheeseShape.lineTo(-0.46, -0.32);

  // Carved-through Swiss holes
  const hole1 = new THREE.Path();
  hole1.absarc(-0.08, -0.06, 0.085, 0, Math.PI * 2, true);
  cheeseShape.holes.push(hole1);

  const hole2 = new THREE.Path();
  hole2.absarc(0.16, 0.06, 0.065, 0, Math.PI * 2, true);
  cheeseShape.holes.push(hole2);

  const hole3 = new THREE.Path();
  hole3.absarc(-0.24, -0.16, 0.048, 0, Math.PI * 2, true);
  cheeseShape.holes.push(hole3);

  const geo = tracker.trackGeo(
    new THREE.ExtrudeGeometry(cheeseShape, {
      depth: 0.38,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    })
  );
  geo.center();

  const cheeseMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd642,
      emissive: 0xe69500,
      emissiveIntensity: 0.62,
      roughness: 0.38,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const rindMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe38f1c,
      emissive: 0x994a00,
      emissiveIntensity: 0.2,
      roughness: 0.65,
      flatShading: true,
    })
  );

  const wedge = new THREE.Mesh(geo, [cheeseMat, rindMat]);
  wedge.rotation.x = Math.PI * 0.5;
  wedge.position.y = 0.48;
  wedge.castShadow = castShadow;
  group.add(wedge);

  // Dimple craters on top for extra unmistakable Swiss cheese silhouette
  const craterGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.06, 0.045, 0.04, 7));
  const craterOffsets: [number, number, number][] = [
    [0.14, 0.69, 0.14],
    [-0.2, 0.69, 0.06],
    [0.02, 0.69, -0.18],
  ];
  craterOffsets.forEach(([cx, cy, cz]) => {
    const c = new THREE.Mesh(craterGeo, rindMat);
    c.position.set(cx, cy, cz);
    group.add(c);
  });

  // Soft warm golden ring underneath so cheese is effortless to spot even under dark tables
  const glowRing = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(0.42, 0.68, 18)),
    tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffd95c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    )
  );
  glowRing.rotation.x = -Math.PI * 0.5;
  glowRing.position.y = 0.025;
  group.add(glowRing);

  return group;
}

/**
 * Classic wooden spring mousetrap with brass bait pan & hinged snap bar.
 */
export function createTrapModel(tracker: DisposableTracker, castShadow: boolean): TrapRig {
  const group = new THREE.Group();

  const woodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb9824e, roughness: 0.8, flatShading: true })
  );
  const dangerStripeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc23c34, roughness: 0.55 })
  );
  const metalMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa2b0, roughness: 0.25, metalness: 0.88 })
  );
  const copperMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc97b42, roughness: 0.35, metalness: 0.72 })
  );
  const baitMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf6c445, roughness: 0.5, emissive: 0x8a5200, emissiveIntensity: 0.25 })
  );

  // Base board
  const base = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.66, 0.1, 1.06)), woodMat);
  base.position.y = 0.05;
  base.castShadow = castShadow;
  base.receiveShadow = true;
  group.add(base);

  // Subtle crimson warning edge trim (readable silhouette even for color-blind players alongside bar shape)
  const trim = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.7, 0.035, 1.1)), dangerStripeMat);
  trim.position.y = 0.02;
  group.add(trim);

  // Copper bait pedal
  const pedal = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.32, 0.035, 0.28)), copperMat);
  pedal.position.set(0, 0.115, 0.28);
  group.add(pedal);

  // Tiny cheese crumb bait
  const crumb = new THREE.Mesh(tracker.trackGeo(new THREE.DodecahedronGeometry(0.085, 0)), baitMat);
  crumb.position.set(0, 0.18, 0.28);
  group.add(crumb);

  // Spring coil
  const spring = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.54, 8)), metalMat);
  spring.rotation.z = Math.PI * 0.5;
  spring.position.set(0, 0.135, -0.02);
  group.add(spring);

  // Hinged steel snap bar (rotates from cocked back to snapped flat forward)
  const snapBar = new THREE.Group();
  snapBar.position.set(0, 0.13, -0.02);

  const leftArm = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 6)), metalMat);
  leftArm.rotation.x = Math.PI * 0.5;
  leftArm.position.set(-0.27, 0, 0.22);
  snapBar.add(leftArm);

  const rightArm = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 6)), metalMat);
  rightArm.rotation.x = Math.PI * 0.5;
  rightArm.position.set(0.27, 0, 0.22);
  snapBar.add(rightArm);

  const crossBar = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 6)), metalMat);
  crossBar.rotation.z = Math.PI * 0.5;
  crossBar.position.set(0, 0, 0.45);
  snapBar.add(crossBar);

  // Armed position tilted backward
  snapBar.rotation.x = -2.45;
  group.add(snapBar);

  return { group, snapBar };
}

/**
 * Arched baseboard Mouse Hole exit that glows warm gold once all cheese is collected.
 */
export function createMouseHoleModel(tracker: DisposableTracker): ExitRig {
  const group = new THREE.Group();

  const trimMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.72, flatShading: true })
  );
  const darkRecessMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: 0x0c0806 })
  );
  const glowMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd270,
      emissive: 0xffb229,
      emissiveIntensity: 0.4,
      roughness: 0.35,
      transparent: true,
      opacity: 0.55,
    })
  );

  // Outer arch shape
  const archShape = new THREE.Shape();
  archShape.moveTo(-1.05, 0);
  archShape.lineTo(-1.05, 0.95);
  archShape.absarc(0, 0.95, 1.05, Math.PI, 0, true);
  archShape.lineTo(1.05, 0);
  archShape.lineTo(0.75, 0);
  archShape.lineTo(0.75, 0.9);
  archShape.absarc(0, 0.9, 0.75, 0, Math.PI, false);
  archShape.lineTo(-0.75, 0);
  archShape.closePath();

  const archGeo = tracker.trackGeo(
    new THREE.ExtrudeGeometry(archShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 2,
    })
  );
  const arch = new THREE.Mesh(archGeo, trimMat);
  arch.position.z = -0.14;
  group.add(arch);

  // Dark inner recess
  const holeShape = new THREE.Shape();
  holeShape.moveTo(-0.76, 0);
  holeShape.lineTo(-0.76, 0.9);
  holeShape.absarc(0, 0.9, 0.76, Math.PI, 0, true);
  holeShape.lineTo(0.76, 0);
  holeShape.closePath();
  const recess = new THREE.Mesh(tracker.trackGeo(new THREE.ShapeGeometry(holeShape)), darkRecessMat);
  recess.position.z = 0.01;
  group.add(recess);

  // Glowing threshold mat inside the doorway
  const glowMesh = new THREE.Mesh(tracker.trackGeo(new THREE.ShapeGeometry(holeShape)), glowMat);
  glowMesh.scale.set(0.86, 0.86, 1);
  glowMesh.position.z = 0.04;
  group.add(glowMesh);

  // Vertical soft light beacon cylinder on floor in front of hole (visible when open)
  const beaconMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd56a,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const beaconMesh = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.85, 1.2, 4.4, 16, 1, true)),
    beaconMat
  );
  beaconMesh.position.set(0, 2.2, 0.95);
  group.add(beaconMesh);

  // Tiny warm doorstep point light
  const pointLight = new THREE.PointLight(0xffcb66, 4, 8, 2);
  pointLight.position.set(0, 1.1, 0.95);
  group.add(pointLight);

  return { group, glowMesh, glowMat, beaconMesh, beaconMat, pointLight };
}

export interface FurnitureAssetPool {
  unitBox: THREE.BoxGeometry;
  woodMat: THREE.MeshStandardMaterial;
  darkWoodMat: THREE.MeshStandardMaterial;
  creamPaintMat: THREE.MeshStandardMaterial;
  slateTopMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  darkMetalMat: THREE.MeshStandardMaterial;
  clothMat: THREE.MeshStandardMaterial;
  bowlMat: THREE.MeshStandardMaterial;
  knobMat: THREE.MeshStandardMaterial;
  enamelMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  bottleMat: THREE.MeshStandardMaterial;
  corkMat: THREE.MeshStandardMaterial;
  burlapMat: THREE.MeshStandardMaterial;
  ropeMat: THREE.MeshStandardMaterial;
  jarMats: THREE.MeshStandardMaterial[];
  jarGeo: THREE.CylinderGeometry;
  burnerGeo: THREE.CylinderGeometry;
  knobGeo: THREE.CylinderGeometry;
  bottleGeo: THREE.CylinderGeometry;
  bottleCorkGeo: THREE.CylinderGeometry;
}

export function createFurnitureAssetPool(
  tracker: DisposableTracker,
  woodMap: THREE.CanvasTexture,
  woodBump: THREE.CanvasTexture,
  enableBumpMap: boolean
): FurnitureAssetPool {
  const jarPalette = [0xc8553d, 0x588b8b, 0xf28f3b, 0x73956f, 0xe8d5b5];
  return {
    unitBox: tracker.trackGeo(new THREE.BoxGeometry(1, 1, 1)),
    woodMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: woodMap,
        bumpMap: enableBumpMap ? woodBump : null,
        bumpScale: enableBumpMap ? 0.04 : 0,
        roughness: 0.72,
        metalness: 0.02,
      })
    ),
    darkWoodMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4b3120, roughness: 0.78, flatShading: true })
    ),
    creamPaintMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcfc2ab, roughness: 0.68, flatShading: true })
    ),
    slateTopMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x464a54, roughness: 0.42, metalness: 0.12 })
    ),
    steelMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xbac3cf, roughness: 0.25, metalness: 0.8 })
    ),
    darkMetalMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2a2d36, roughness: 0.35, metalness: 0.72 })
    ),
    clothMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x8f3a34, roughness: 0.92 })
    ),
    bowlMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.35 })
    ),
    knobMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.25, metalness: 0.88 })
    ),
    enamelMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdce5ea, roughness: 0.28, metalness: 0.18 })
    ),
    glassMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x16141a, roughness: 0.1, metalness: 0.6, emissive: 0x3b1f0d, emissiveIntensity: 0.35 })
    ),
    bottleMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x264430, roughness: 0.22, metalness: 0.15 })
    ),
    corkMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb99464, roughness: 0.85 })
    ),
    burlapMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xbfa37d, roughness: 0.94, flatShading: true })
    ),
    ropeMat: tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7a5733, roughness: 0.9 })
    ),
    jarMats: jarPalette.map((color) =>
      tracker.trackMat(
        new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.1 })
      )
    ),
    jarGeo: tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 8)),
    burnerGeo: tracker.trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12)),
    knobGeo: tracker.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 8)),
    bottleGeo: tracker.trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 8)),
    bottleCorkGeo: tracker.trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 6)),
  };
}

/**
 * Multi-part procedural furniture factory grounded with pivot at y = 0.
 * Uses shared FurnitureAssetPool geometries & materials for mobile performance.
 */
export function createFurnitureGroup(
  def: FurnitureDef,
  tracker: DisposableTracker,
  pool: FurnitureAssetPool,
  castShadow: boolean,
  christmasPool?: ChristmasAssetPool
): THREE.Group {
  if (christmasPool) {
    if (def.kind === 'tree') return createChristmasTreeGroup(def, tracker, pool, christmasPool, castShadow);
    if (def.kind === 'fireplace') return createFireplaceGroup(def, tracker, pool, christmasPool, castShadow);
    if (def.kind === 'gift') return createGiftStackGroup(def, tracker, pool, christmasPool, castShadow);
  }
  const group = new THREE.Group();
  group.position.set(def.x, 0, def.z);
  if (def.rotationY) group.rotation.y = def.rotationY;

  const { woodMat, darkWoodMat, creamPaintMat, slateTopMat, steelMat, darkMetalMat } = pool;

  const addBox = (
    bw: number,
    bh: number,
    bd: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    shadow = castShadow,
    receive = shadow
  ) => {
    const m = new THREE.Mesh(pool.unitBox, mat);
    m.scale.set(bw, bh, bd);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = receive;
    group.add(m);
    return m;
  };

  const { w, h, d } = def;

  switch (def.kind) {
    case 'table': {
      const clearance = def.clearance ?? 1.55;
      const topThick = Math.max(0.22, h - clearance - 0.18);
      addBox(w, topThick, d, 0, h - topThick * 0.5, 0, woodMat, castShadow, true);
      addBox(w - 0.42, 0.2, 0.14, 0, h - topThick - 0.1, d * 0.5 - 0.26, darkWoodMat, false, false);
      addBox(w - 0.42, 0.2, 0.14, 0, h - topThick - 0.1, -d * 0.5 + 0.26, darkWoodMat, false, false);
      addBox(0.14, 0.2, d - 0.42, -w * 0.5 + 0.26, h - topThick - 0.1, 0, darkWoodMat, false, false);
      addBox(0.14, 0.2, d - 0.42, w * 0.5 - 0.26, h - topThick - 0.1, 0, darkWoodMat, false, false);
      const legH = h - topThick;
      const lx = w * 0.5 - 0.24;
      const lz = d * 0.5 - 0.24;
      [
        [-lx, -lz],
        [lx, -lz],
        [-lx, lz],
        [lx, lz],
      ].forEach(([px, pz]) => {
        addBox(0.22, legH, 0.22, px, legH * 0.5, pz, darkWoodMat, castShadow, false);
      });
      addBox(w * 0.42, 0.03, d + 0.04, 0, h + 0.015, 0, pool.clothMat, false, true);
      const bowl = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.42, 0.26, 0.28, 10)),
        pool.bowlMat
      );
      bowl.position.set(w * 0.12, h + 0.14, 0);
      bowl.castShadow = false;
      group.add(bowl);
      break;
    }

    case 'chair': {
      const seatY = def.clearance ?? 1.1;
      addBox(w, 0.14, d, 0, seatY, 0, woodMat, castShadow, false);
      const lx = w * 0.5 - 0.11;
      const lz = d * 0.5 - 0.11;
      [
        [-lx, -lz],
        [lx, -lz],
        [-lx, lz],
        [lx, lz],
      ].forEach(([px, pz]) => {
        addBox(0.11, seatY, 0.11, px, seatY * 0.5, pz, darkWoodMat, false, false);
      });
      const backSign = def.x < -4.2 ? -1 : 1;
      addBox(0.12, h - seatY, d - 0.08, backSign * (w * 0.5 - 0.08), seatY + (h - seatY) * 0.5, 0, darkWoodMat, castShadow, false);
      break;
    }

    case 'island': {
      addBox(w - 0.28, h - 0.3, d - 0.28, 0, (h - 0.3) * 0.5, 0, creamPaintMat, castShadow, true);
      addBox(w, 0.3, d, 0, h - 0.15, 0, woodMat, castShadow, true);
      addBox(w - 0.45, 0.22, d - 0.45, 0, 0.11, 0, darkWoodMat, false, false);
      [-1, 1].forEach((side) => {
        [-1.3, 0, 1.3].forEach((ox) => {
          addBox(0.45, 0.07, 0.09, ox, h * 0.62, side * (d * 0.5 - 0.11), pool.knobMat, false, false);
        });
      });
      break;
    }

    case 'counter': {
      addBox(w, h - 0.24, d - 0.12, 0, (h - 0.24) * 0.5, 0, creamPaintMat, castShadow, true);
      addBox(w + 0.08, 0.24, d + 0.06, 0, h - 0.12, 0, slateTopMat, false, true);
      const doors = Math.max(2, Math.round(w / 1.5));
      const dw = (w - 0.3) / doors;
      for (let i = 0; i < doors; i++) {
        const dx = -w * 0.5 + 0.15 + dw * (i + 0.5);
        addBox(dw - 0.16, h * 0.68, 0.08, dx, h * 0.44, d * 0.5 - 0.05, woodMat, false, false);
      }
      break;
    }

    case 'fridge': {
      addBox(w, h, d, 0, h * 0.5, 0, pool.enamelMat, castShadow, true);
      addBox(w + 0.04, 0.08, d + 0.04, 0, h * 0.66, 0, darkMetalMat, false, false);
      addBox(0.11, 1.1, 0.14, -w * 0.32, h * 0.8, d * 0.5 + 0.08, steelMat, false, false);
      addBox(0.11, 1.55, 0.14, -w * 0.32, h * 0.42, d * 0.5 + 0.08, steelMat, false, false);
      break;
    }

    case 'stove': {
      addBox(w, h - 0.18, d, 0, (h - 0.18) * 0.5, 0, darkMetalMat, castShadow, true);
      addBox(w + 0.06, 0.18, d + 0.06, 0, h - 0.09, 0, slateTopMat, false, true);
      addBox(w * 0.68, h * 0.42, 0.08, 0, h * 0.42, d * 0.5 + 0.02, pool.glassMat, false, false);
      addBox(w * 0.72, 0.09, 0.14, 0, h * 0.68, d * 0.5 + 0.08, steelMat, false, false);
      [
        [-0.75, -0.5],
        [0.75, -0.5],
        [-0.75, 0.5],
        [0.75, 0.5],
      ].forEach(([bx, bz]) => {
        const b = new THREE.Mesh(pool.burnerGeo, darkMetalMat);
        b.position.set(bx, h + 0.04, bz);
        group.add(b);
      });
      for (let i = 0; i < 4; i++) {
        const k = new THREE.Mesh(pool.knobGeo, steelMat);
        k.rotation.x = Math.PI * 0.5;
        k.position.set(-0.95 + i * 0.63, h - 0.28, d * 0.5 + 0.06);
        group.add(k);
      }
      break;
    }

    case 'cabinet': {
      addBox(w, h, d, 0, h * 0.5, 0, darkWoodMat, castShadow, true);
      addBox(w + 0.16, 0.22, d + 0.16, 0, h - 0.11, 0, woodMat, false, false);
      addBox(w + 0.1, 0.18, d + 0.1, 0, 0.09, 0, woodMat, false, false);
      break;
    }

    case 'shelf': {
      const post = 0.22;
      [
        [-w * 0.5 + post * 0.5, -d * 0.5 + post * 0.5],
        [w * 0.5 - post * 0.5, -d * 0.5 + post * 0.5],
        [-w * 0.5 + post * 0.5, d * 0.5 - post * 0.5],
        [w * 0.5 - post * 0.5, d * 0.5 - post * 0.5],
      ].forEach(([px, pz]) => {
        addBox(post, h, post, px, h * 0.5, pz, darkWoodMat, castShadow, false);
      });
      addBox(w - 0.08, 1.5, d - 0.08, 0, 0.75, 0, woodMat, castShadow, true);
      const levels = 4;
      for (let i = 1; i <= levels; i++) {
        const sy = 1.4 + ((h - 1.55) / levels) * i;
        addBox(w, 0.16, d, 0, sy, 0, woodMat, false, false);
        const jarCount = Math.max(2, Math.floor(d / 1.35));
        for (let j = 0; j < jarCount; j++) {
          const jz = -d * 0.5 + 0.75 + j * ((d - 1.5) / Math.max(1, jarCount - 1));
          const jar = new THREE.Mesh(
            pool.jarGeo,
            pool.jarMats[(i * 3 + j) % pool.jarMats.length]
          );
          jar.position.set(0, sy + 0.39, jz);
          group.add(jar);
        }
      }
      break;
    }

    case 'crate': {
      addBox(w - 0.14, h - 0.14, d - 0.14, 0, h * 0.5, 0, woodMat, castShadow, true);
      const b = 0.16;
      addBox(w, b, d, 0, h - b * 0.5, 0, darkWoodMat, false, false);
      addBox(w, b, d, 0, b * 0.5, 0, darkWoodMat, false, false);
      [
        [-w * 0.5 + 0.08, -d * 0.5 + 0.08],
        [w * 0.5 - 0.08, -d * 0.5 + 0.08],
        [-w * 0.5 + 0.08, d * 0.5 - 0.08],
        [w * 0.5 - 0.08, d * 0.5 - 0.08],
      ].forEach(([px, pz]) => {
        addBox(0.18, h, 0.18, px, h * 0.5, pz, darkWoodMat, false, false);
      });
      break;
    }

    case 'barrel': {
      const pts: THREE.Vector2[] = [];
      const rMid = Math.min(w, d) * 0.5;
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const y = t * h;
        const bulge = Math.sin(t * Math.PI) * 0.18 + 0.84;
        pts.push(new THREE.Vector2(rMid * bulge, y));
      }
      const barrelGeo = tracker.trackGeo(new THREE.LatheGeometry(pts, 12));
      const barrel = new THREE.Mesh(barrelGeo, woodMat);
      barrel.castShadow = castShadow;
      barrel.receiveShadow = true;
      group.add(barrel);

      const capGeo = tracker.trackGeo(new THREE.CylinderGeometry(rMid * 0.83, rMid * 0.83, 0.12, 12));
      const topCap = new THREE.Mesh(capGeo, darkWoodMat);
      topCap.position.y = h - 0.06;
      group.add(topCap);

      const hoopGeo = tracker.trackGeo(new THREE.TorusGeometry(rMid * 0.96, 0.065, 5, 14));
      [0.2, 0.5, 0.8].forEach((t) => {
        const hoop = new THREE.Mesh(hoopGeo, darkMetalMat);
        hoop.rotation.x = Math.PI * 0.5;
        hoop.position.y = h * t;
        const s = t === 0.5 ? 1.06 : 0.98;
        hoop.scale.set(s, s, 1);
        group.add(hoop);
      });
      break;
    }

    case 'wineRack': {
      addBox(w, h, d, 0, h * 0.5, 0, darkWoodMat, castShadow, true);
      const rows = 5;
      const cols = 6;
      const faceSign = def.x < 0 ? 1 : -1;
      // Use InstancedMesh for the 30 bottles & 30 corks (2 draw calls instead of 60!)
      const bottleMesh = new THREE.InstancedMesh(pool.bottleGeo, pool.bottleMat, rows * cols);
      const corkMesh = new THREE.InstancedMesh(pool.bottleCorkGeo, pool.corkMat, rows * cols);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI * 0.5));
      const s = new THREE.Vector3(1, 1, 1);
      const pos = new THREE.Vector3();
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        const by = 0.7 + r * ((h - 1.1) / rows);
        for (let c = 0; c < cols; c++) {
          const bz = -d * 0.5 + 0.65 + c * ((d - 1.3) / (cols - 1));
          pos.set(faceSign * (w * 0.5 + 0.04), by, bz);
          m.compose(pos, q, s);
          bottleMesh.setMatrixAt(idx, m);
          pos.set(faceSign * (w * 0.5 + 0.14), by, bz);
          m.compose(pos, q, s);
          corkMesh.setMatrixAt(idx, m);
          idx++;
        }
      }
      bottleMesh.instanceMatrix.needsUpdate = true;
      corkMesh.instanceMatrix.needsUpdate = true;
      bottleMesh.computeBoundingSphere();
      corkMesh.computeBoundingSphere();
      group.add(bottleMesh, corkMesh);
      break;
    }

    case 'sack': {
      const body = new THREE.Mesh(
        tracker.trackGeo(new THREE.DodecahedronGeometry(Math.min(w, d) * 0.46, 0)),
        pool.burlapMat
      );
      body.scale.set(1.0, (h * 0.62) / (Math.min(w, d) * 0.46), 1.0);
      body.position.y = h * 0.36;
      body.castShadow = castShadow;
      body.receiveShadow = true;
      group.add(body);

      const tie = new THREE.Mesh(
        tracker.trackGeo(new THREE.TorusGeometry(0.24, 0.06, 5, 10)),
        pool.ropeMat
      );
      tie.rotation.x = Math.PI * 0.5;
      tie.position.y = h * 0.72;
      group.add(tie);

      const tuft = new THREE.Mesh(
        tracker.trackGeo(new THREE.ConeGeometry(0.32, 0.42, 7)),
        pool.burlapMat
      );
      tuft.rotation.x = Math.PI;
      tuft.position.y = h * 0.88;
      group.add(tuft);
      break;
    }
  }

  return group;
}
