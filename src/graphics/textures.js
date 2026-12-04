import * as THREE from 'three';

const textureLoader = new THREE.TextureLoader();

function loadPublicTexture(path) {
  const tex = textureLoader.load(path);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadRepeatingTexture(path, repeatX, repeatY, isColor = false) {
  const tex = textureLoader.load(path);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

const materialCache = new Map();

/**
 * Builds (and caches) a MeshStandardMaterial backed by local 1K Poly Haven PBR maps.
 * Set `fullPbr: false` for distant/secondary buildings to keep GPU shader & VRAM usage lean.
 */
export function createPbrMaterial({
  folder,
  prefix,
  repeatX = 4,
  repeatY = 4,
  color = 0xffffff,
  roughness = 1.0,
  normalScale = 0.85,
  envMapIntensity = 0.45,
  fullPbr = true,
}) {
  const cacheKey = `${folder}:${prefix}:${repeatX}:${repeatY}:${color}:${roughness}:${fullPbr}`;
  if (materialCache.has(cacheKey)) {
    return materialCache.get(cacheKey);
  }

  const base = `/assets/textures/${folder}/${prefix}`;
  const params = {
    color,
    map: loadRepeatingTexture(`${base}_diff_1k.jpg`, repeatX, repeatY, true),
    roughness,
    envMapIntensity,
  };
  if (fullPbr) {
    params.normalMap = loadRepeatingTexture(`${base}_nor_gl_1k.jpg`, repeatX, repeatY, false);
    params.normalScale = new THREE.Vector2(normalScale, normalScale);
    params.roughnessMap = loadRepeatingTexture(`${base}_rough_1k.jpg`, repeatX, repeatY, false);
  }
  const mat = new THREE.MeshStandardMaterial(params);
  materialCache.set(cacheKey, mat);
  return mat;
}

export function createAsphaltPbrMaterial(repeatX = 3, repeatY = 18) {
  return createPbrMaterial({
    folder: 'polyhaven-asphalt_02',
    prefix: 'asphalt_02',
    repeatX,
    repeatY,
    roughness: 0.9,
    normalScale: 0.7,
  });
}

export function createCobblestonePbrMaterial(repeatX = 12, repeatY = 12) {
  return createPbrMaterial({
    folder: 'polyhaven-cobblestone_04',
    prefix: 'cobblestone_04',
    repeatX,
    repeatY,
    roughness: 0.88,
    normalScale: 0.75,
  });
}

export function createStuccoPbrMaterial(color = 0xffffff, repeatX = 3, repeatY = 2) {
  return createPbrMaterial({
    folder: 'polyhaven-white_stucco',
    prefix: 'white_stucco',
    repeatX,
    repeatY,
    color,
    roughness: 0.82,
    normalScale: 0.6,
  });
}

export function createGrassPbrMaterial(repeatX = 8, repeatY = 10) {
  return createPbrMaterial({
    folder: 'polyhaven-grass_ground',
    prefix: 'grass_ground',
    repeatX,
    repeatY,
    color: 0x9ec48f,
    roughness: 0.95,
    normalScale: 0.8,
  });
}

export function createRockPbrMaterial(repeatX = 4, repeatY = 3) {
  return createPbrMaterial({
    folder: 'polyhaven-cliff_side',
    prefix: 'cliff_side',
    repeatX,
    repeatY,
    roughness: 0.94,
    normalScale: 1.0,
  });
}

export function createWoodPbrMaterial(color = 0xffffff, repeatX = 3, repeatY = 3) {
  return createPbrMaterial({
    folder: 'polyhaven-wood_floor_deck',
    prefix: 'wood_floor_deck',
    repeatX,
    repeatY,
    color,
    roughness: 0.75,
    normalScale: 0.7,
  });
}

export function createBrickPbrMaterial(color = 0xd9b8a8, repeatX = 4, repeatY = 2) {
  return createPbrMaterial({
    folder: 'polyhaven-red_brick',
    prefix: 'red_brick',
    repeatX,
    repeatY,
    color,
    roughness: 0.95,
    normalScale: 0.85,
  });
}

export function createConcretePbrMaterial(color = 0xd8d5ce, repeatX = 4, repeatY = 2) {
  return createPbrMaterial({
    folder: 'polyhaven-white_stucco',
    prefix: 'white_stucco',
    repeatX,
    repeatY,
    color,
    roughness: 0.88,
    normalScale: 0.35,
  });
}

export function createTilePbrMaterial(color = 0xe5e0d5, repeatX = 8, repeatY = 24) {
  return createPbrMaterial({
    folder: 'polyhaven-floor_tiles_02',
    prefix: 'floor_tiles_02',
    repeatX,
    repeatY,
    color,
    roughness: 0.9,
    normalScale: 0.65,
    envMapIntensity: 0.35,
  });
}

export function createMetalPbrMaterial(color = 0xffffff, repeatX = 3, repeatY = 2) {
  return createPbrMaterial({
    folder: 'polyhaven-blue_metal_plate',
    prefix: 'blue_metal_plate',
    repeatX,
    repeatY,
    color,
    roughness: 0.65,
    normalScale: 0.55,
    envMapIntensity: 0.6,
  });
}

export function createSmoothConcretePbrMaterial(color = 0xd6d4ce, repeatX = 4, repeatY = 2) {
  return createPbrMaterial({
    folder: 'polyhaven-smooth_concrete_floor',
    prefix: 'smooth_concrete_floor',
    repeatX,
    repeatY,
    color,
    roughness: 0.88,
    normalScale: 0.45,
    envMapIntensity: 0.35,
  });
}

export function createTrackPbrMaterial(color = 0xb85234, repeatX = 10, repeatY = 8) {
  return createPbrMaterial({
    folder: 'polyhaven-asphalt_floor',
    prefix: 'asphalt_floor',
    repeatX,
    repeatY,
    color,
    roughness: 0.92,
    normalScale: 0.55,
    envMapIntensity: 0.25,
  });
}

let cachedWindowMat = null;
/**
 * Architectural framed glass window material with mullions & subtle interior reflection
 * (replaces flat black rectangles on campus buildings).
 */
export function createArchitecturalWindowMaterial() {
  if (cachedWindowMat) return cachedWindowMat;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Outer aluminum frame
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 128, 128);

  // Glass gradient with sky reflection
  const grad = ctx.createLinearGradient(0, 8, 128, 120);
  grad.addColorStop(0, '#3b5978');
  grad.addColorStop(0.45, '#1e3248');
  grad.addColorStop(0.55, '#476b8f');
  grad.addColorStop(1, '#162536');
  ctx.fillStyle = grad;
  ctx.fillRect(8, 8, 112, 112);

  // Window mullions (crossbar)
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(61, 8, 6, 112);
  ctx.fillRect(8, 61, 112, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedWindowMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.22,
    metalness: 0.55,
    envMapIntensity: 0.7,
  });
  return cachedWindowMat;
}

export function createPolishedConcreteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#6f6c66';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1800; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    const r = 4 + (i % 14);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(20,18,15,0.045)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(30, 28, 25, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCarpetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#163b63';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    const x = (i * 53) % 256;
    const y = (i * 109) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f3f2ee';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.02)';
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createPlaqueTexture(title, subtitle = '', bgColor = '#1b1f2a', borderColor = '#c9a24d') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 26px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 64 : 80, 464);

  if (subtitle) {
    ctx.fillStyle = borderColor;
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.fillText(subtitle, 256, 108, 464);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createMalinowskiMuralTexture() {
  return loadPublicTexture('/textures/mural-malinowski.jpg');
}

export function createVintagePhotoTexture() {
  return loadPublicTexture('/textures/vintage-photo-uni.jpg');
}

export function createPreColumbianFriezeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f3f2ee';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#332e29';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 16, 496, 96);

  ctx.fillStyle = '#332e29';
  for (let x = 24; x < 472; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 20, 36);
    ctx.lineTo(x + 40, 64);
    ctx.lineTo(x + 20, 92);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f3f2ee';
    ctx.fillRect(x + 15, 59, 10, 10);
    ctx.fillStyle = '#332e29';
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createChancayJarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4a382e';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#e5dcc5';
  ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128, 140);
    ctx.lineTo(128 + Math.cos(angle) * 140, 140 + Math.sin(angle) * 140);
    ctx.stroke();
  }

  ctx.fillStyle = '#dfd5bc';
  ctx.beginPath();
  ctx.arc(128, 140, 16, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createArtworkTexture(styleKey) {
  const fileBacked = ['sabogal', 'trabajador', 'procesion', 'szyszlo', 'codesido', 'bacaflor'];
  if (fileBacked.includes(styleKey)) {
    return loadPublicTexture(`/textures/art-${styleKey}.jpg`);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#25312a';
  ctx.fillRect(0, 0, 512, 384);
  const shades = ['#d8d6d0', '#9da19b', '#4d524e', '#e8e6e0', '#6d736e'];
  for (let i = 0; i < 28; i++) {
    ctx.save();
    ctx.translate(256 + ((i * 29) % 140) - 70, 192 + ((i * 37) % 140) - 70);
    ctx.rotate((i * 0.42) % Math.PI);
    ctx.fillStyle = shades[i % shades.length];
    ctx.fillRect(-48, -20, 96, 40);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createPlazaTileTexture(repeatX = 6, repeatY = 24) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c0bbb0';
  ctx.fillRect(0, 0, 256, 256);

  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#c4bfb4' : '#b7b2a6';
      ctx.fillRect(gx * 64 + 2, gy * 64 + 2, 60, 60);
    }
  }

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect((i * 71) % 256, (i * 113) % 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2b2f36';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect((i * 89) % 512, (i * 149) % 512, 2, 2);
  }

  ctx.fillStyle = '#e2e8f0';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(124, y, 8, 34);
    ctx.fillRect(380, y, 8, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStuccoTexture(baseHex, repeatX = 3, repeatY = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect((i * 67) % 256, (i * 131) % 256, 3, 2);
  }

  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1;
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#36653a';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#427846' : i % 3 === 1 ? '#2b532f' : '#4d824b';
    ctx.fillRect((i * 59) % 256, (i * 101) % 256, 3, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRockTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#6c5d4c';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 14) {
    ctx.fillStyle = y % 28 === 0 ? 'rgba(40,32,24,0.22)' : 'rgba(210,190,165,0.12)';
    ctx.fillRect(0, y, 256, 7);
  }
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect((i * 47) % 256, (i * 97) % 256, 4, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createInfoPanelTexture(header, lines, bg = '#8b5e47', fg = '#f7f4ee') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 640);

  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 484, 612);

  ctx.fillStyle = fg;
  ctx.font = 'bold 28px "Segoe UI", sans-serif';
  ctx.fillText(header, 38, 72, 436);

  ctx.fillStyle = '#c9a24d';
  ctx.fillRect(38, 92, 160, 4);

  ctx.fillStyle = fg;
  ctx.font = '20px "Segoe UI", sans-serif';
  lines.forEach((line, idx) => {
    ctx.fillText(line, 38, 145 + idx * 44, 436);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
