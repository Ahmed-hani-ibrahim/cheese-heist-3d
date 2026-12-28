import * as THREE from 'three';
import type { LevelTheme } from '../game/types';

export interface ProceduralTextureBundle {
  floorMap: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  wallMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  windowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  anisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, anisotropy);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createFloorTextures(
  theme: LevelTheme,
  roomWidth: number,
  roomDepth: number,
  anisotropy: number
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const [cCanvas, cCtx] = makeCanvas(size, size);
  const [bCanvas, bCtx] = makeCanvas(size, size);

  cCtx.fillStyle = theme.floorGrout;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, size, size);

  const seedRand = (seed: number) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  if (theme.floorStyle === 'checker') {
    const half = size / 2;
    const pad = 5;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const isAlt = (row + col) % 2 === 1;
        cCtx.fillStyle = isAlt ? theme.floorSecondary : theme.floorPrimary;
        cCtx.fillRect(col * half + pad, row * half + pad, half - pad * 2, half - pad * 2);

        // Subtle stone speckle
        for (let s = 0; s < 55; s++) {
          const sx = col * half + pad + seedRand(row * 100 + col * 37 + s) * (half - pad * 2);
          const sy = row * half + pad + seedRand(row * 71 + col * 19 + s * 3) * (half - pad * 2);
          cCtx.fillStyle = isAlt ? 'rgba(60,45,30,0.08)' : 'rgba(255,245,220,0.06)';
          cCtx.fillRect(sx, sy, 4, 4);
        }

        bCtx.fillStyle = '#d8d8d8';
        bCtx.fillRect(col * half + pad, row * half + pad, half - pad * 2, half - pad * 2);
      }
    }
  } else if (theme.floorStyle === 'terracotta') {
    const cols = 2;
    const rows = 2;
    const tw = size / cols;
    const th = size / rows;
    const pad = 6;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * tw + pad;
        const y = r * th + pad;
        const w = tw - pad * 2;
        const h = th - pad * 2;
        cCtx.fillStyle = (r + c) % 2 === 0 ? theme.floorPrimary : theme.floorSecondary;
        cCtx.fillRect(x, y, w, h);

        // Warm clay variation
        for (let s = 0; s < 70; s++) {
          const sx = x + seedRand(r * 90 + c * 43 + s) * w;
          const sy = y + seedRand(r * 23 + c * 81 + s * 2) * h;
          cCtx.fillStyle = s % 2 === 0 ? 'rgba(255,215,175,0.09)' : 'rgba(40,18,10,0.11)';
          cCtx.fillRect(sx, sy, 6, 4);
        }

        // Subtle inner bevel highlight
        cCtx.strokeStyle = 'rgba(255,225,190,0.12)';
        cCtx.lineWidth = 2;
        cCtx.strokeRect(x + 2, y + 2, w - 4, h - 4);

        bCtx.fillStyle = '#d4d4d4';
        bCtx.fillRect(x, y, w, h);
      }
    }
  } else {
    // Cellar cobblestone
    const rows = 4;
    const cols = 4;
    const rw = size / cols;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : rw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * rw + offset + 4;
        const y = r * rh + 4;
        const w = rw - 8;
        const h = rh - 8;
        const v = seedRand(r * 31 + c * 17);
        cCtx.fillStyle = v > 0.5 ? theme.floorPrimary : theme.floorSecondary;
        cCtx.beginPath();
        cCtx.roundRect(x, y, w, h, 8);
        cCtx.fill();

        cCtx.fillStyle = 'rgba(220,210,235,0.07)';
        cCtx.beginPath();
        cCtx.roundRect(x + 3, y + 3, w - 10, h * 0.35, 5);
        cCtx.fill();

        bCtx.fillStyle = v > 0.5 ? '#c6c6c6' : '#e0e0e0';
        bCtx.beginPath();
        bCtx.roundRect(x, y, w, h, 8);
        bCtx.fill();
      }
    }
  }

  const rx = Math.max(4, Math.round(roomWidth / 3.2));
  const ry = Math.max(4, Math.round(roomDepth / 3.2));
  return {
    map: configureTexture(cCanvas, true, rx, ry, anisotropy),
    bump: configureTexture(bCanvas, false, rx, ry, anisotropy),
  };
}

function createWallTexture(theme: LevelTheme, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = theme.wallColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical wallpaper / plaster bands
  if (theme.floorStyle === 'cobble') {
    // Cellar brick/stone courses
    const rows = 8;
    const cols = 4;
    const rh = 256 / rows;
    const cw = 256 / cols;
    ctx.strokeStyle = 'rgba(12,10,18,0.45)';
    ctx.lineWidth = 3;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = (r + c) % 3 === 0 ? 'rgba(255,245,230,0.04)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        ctx.strokeRect(c * cw + off, r * rh, cw, rh);
      }
    }
  } else {
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? 'rgba(255,245,225,0.035)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(x, 0, 16, 256);
    }
  }

  return configureTexture(canvas, true, 4, 1, anisotropy);
}

function createWoodTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);

  cCtx.fillStyle = '#8b5e3c';
  cCtx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * 256;
    const h = 3 + (i % 5);
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(58,34,18,0.18)' : 'rgba(220,175,120,0.11)';
    cCtx.fillRect(0, y, 256, h);
    bCtx.fillStyle = i % 2 === 0 ? '#6e6e6e' : '#a8a8a8';
    bCtx.fillRect(0, y, 256, h);
  }

  // Plank seams
  cCtx.fillStyle = 'rgba(35,18,8,0.38)';
  bCtx.fillStyle = '#333333';
  for (let y = 0; y < 256; y += 64) {
    cCtx.fillRect(0, y, 256, 3);
    bCtx.fillRect(0, y, 256, 3);
  }

  return {
    map: configureTexture(cCanvas, true, 1, 1, anisotropy),
    bump: configureTexture(bCanvas, false, 1, 1, anisotropy),
  };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(8, 6, 12, 0.72)');
  grad.addColorStop(0.55, 'rgba(8, 6, 12, 0.34)');
  grad.addColorStop(1, 'rgba(8, 6, 12, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createWindowTexture(snowy = false): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (snowy) {
    grad.addColorStop(0, '#16284d');
    grad.addColorStop(0.58, '#385d94');
    grad.addColorStop(1, '#a9c9ed');
  } else {
    grad.addColorStop(0, '#1e355e');
    grad.addColorStop(0.55, '#476ea8');
    grad.addColorStop(1, '#82aee0');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft glowing moon disc
  const moonGrad = ctx.createRadialGradient(178, 72, 6, 178, 72, 74);
  moonGrad.addColorStop(0, 'rgba(255,252,235,0.95)');
  moonGrad.addColorStop(0.28, 'rgba(235,244,255,0.75)');
  moonGrad.addColorStop(1, 'rgba(130,174,224,0.0)');
  ctx.fillStyle = moonGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle stars
  ctx.fillStyle = 'rgba(255,255,245,0.85)';
  const stars = [
    [40, 38],
    [82, 58],
    [118, 30],
    [60, 96],
    [215, 110],
    [142, 82],
    [36, 140],
  ];
  stars.forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  if (snowy) {
    // Distant snowy rolling hills
    ctx.fillStyle = '#d7e6f7';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, 204);
    ctx.quadraticCurveTo(75, 182, 145, 208);
    ctx.quadraticCurveTo(210, 190, 256, 204);
    ctx.lineTo(256, 256);
    ctx.closePath();
    ctx.fill();

    // Dark pine tree silhouettes on winter horizon
    const pines = [
      [38, 212, 22, 46],
      [78, 208, 18, 38],
      [198, 210, 24, 52],
      [230, 214, 18, 40],
    ];
    ctx.fillStyle = '#1b3545';
    pines.forEach(([px, py, pw, ph]) => {
      ctx.beginPath();
      ctx.moveTo(px, py - ph);
      ctx.lineTo(px - pw, py);
      ctx.lineTo(px + pw, py);
      ctx.closePath();
      ctx.fill();
    });

    // Painted snowflakes drifting outside the glass
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 0; i < 36; i++) {
      const fx = ((i * 73 + 19) % 244) + 6;
      const fy = ((i * 59 + 11) % 220) + 8;
      const r = i % 3 === 0 ? 3.2 : 2.1;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft white frost drift along bottom pane
    ctx.fillStyle = 'rgba(240, 248, 255, 0.92)';
    ctx.fillRect(0, 238, 256, 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(
  theme: LevelTheme,
  roomWidth: number,
  roomDepth: number,
  anisotropy: number,
  snowyWindows = false
): ProceduralTextureBundle {
  const floor = createFloorTextures(theme, roomWidth, roomDepth, anisotropy);
  const wallMap = createWallTexture(theme, anisotropy);
  const wood = createWoodTextures(anisotropy);
  const contactShadow = createContactShadowTexture();
  const windowMap = createWindowTexture(snowyWindows);

  return {
    floorMap: floor.map,
    floorBump: floor.bump,
    wallMap,
    woodMap: wood.map,
    woodBump: wood.bump,
    contactShadow,
    windowMap,
    dispose: () => {
      floor.map.dispose();
      floor.bump.dispose();
      wallMap.dispose();
      wood.map.dispose();
      wood.bump.dispose();
      contactShadow.dispose();
      windowMap.dispose();
    },
  };
}
