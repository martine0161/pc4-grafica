import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

// Minimal DOM/browser stubs so Three.js TextureLoader & CanvasTexture run in Node
if (typeof globalThis.document === 'undefined') {
  const noopCtx = new Proxy(
    {},
    {
      get: (_t, prop) => {
        if (prop === 'fillStyle' || prop === 'strokeStyle' || prop === 'font') return '';
        return () => {};
      },
      set: () => true,
    }
  );
  globalThis.document = {
    createElement: () => ({
      width: 256,
      height: 256,
      getContext: () => noopCtx,
    }),
    createElementNS: () => ({
      style: {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  };
}
if (typeof globalThis.window === 'undefined') {
  globalThis.window = { addEventListener: () => {} };
}

const { getGroundHeight } = await import('../src/controls/playerControls.js');
const { buildCampusWorld, WORLD_BOUNDS } = await import('../src/scene/campusWorld.js');
const { MUSEUM_ZONES } = await import('../src/scene/zones.js');
const { FLOOR_Y } = await import('../src/scene/museumInterior.js');

function buildCampusForTest() {
  const scene = new THREE.Scene();
  const colliders = [];
  const mockEnv = { registerNightLights: () => {} };
  buildCampusWorld(scene, colliders, mockEnv);
  return { scene, colliders };
}

function isPointBlocked(colliders, x, z) {
  const pt = new THREE.Vector2(x, z);
  return colliders.some((box) => box.containsPoint(pt));
}

test('getGroundHeight covers Metropolitano stations, bridge ramps, and museum floor', () => {
  // Estación Honorio Delgado & Estación UNI platforms
  assert.equal(getGroundHeight(-38, -82), 0.35);
  assert.equal(getGroundHeight(-38, -16), 0.35);

  // Ramp up from Estación UNI to Puente Peatonal
  const midStationRamp = getGroundHeight(-38, -25.75);
  assert.ok(midStationRamp > 1.0 && midStationRamp < 4.5, `Expected ramp height, got ${midStationRamp}`);

  // Puente Peatonal flat span over Av. Túpac Amaru
  assert.equal(getGroundHeight(-33, -27.5), 4.6);

  // Sidewalk ramp descending south along wall (parallel to Puerta 4)
  const midSidewalkRamp = getGroundHeight(-28.7, -22.95);
  assert.ok(midSidewalkRamp > 1.0 && midSidewalkRamp < 4.5, `Expected sidewalk ramp height, got ${midSidewalkRamp}`);

  // Puerta 4 threshold must be completely flat (y = 0) with no ramp overlap
  assert.equal(getGroundHeight(-27.2, -27.5), 0);

  // Campus plaza & Museum interior
  assert.equal(getGroundHeight(-20, 0), 0);
  assert.equal(getGroundHeight(-4, 2), FLOOR_Y);
});

test('all MUSEUM_ZONES are inside WORLD_BOUNDS and unobstructed by campus colliders', () => {
  const { colliders } = buildCampusForTest();
  for (const [key, zone] of Object.entries(MUSEUM_ZONES)) {
    const [x, y, z] = zone.position;
    assert.ok(
      x >= WORLD_BOUNDS.minX && x <= WORLD_BOUNDS.maxX && z >= WORLD_BOUNDS.minZ && z <= WORLD_BOUNDS.maxZ,
      `Zone ${key} (${x}, ${z}) is outside WORLD_BOUNDS`
    );
    assert.ok(!isPointBlocked(colliders, x, z), `Zone ${key} spawn (${x}, ${z}) is inside a collider`);
    assert.ok(y >= getGroundHeight(x, z) + 1.0, `Zone ${key} camera y=${y} is below ground`);
  }
});

test('all campus gates (Puerta 5, 4, 4A, 3) and Metropolitano bridge walkway are unobstructed', () => {
  const { colliders } = buildCampusForTest();
  const criticalWalkways = [
    ['Puerta 5 center', -27.2, -78.5],
    ['Puerta 4 center', -27.2, -27.5],
    ['Puerta 4A center', -27.2, 2.0],
    ['Puerta 3 center', -27.2, 32.5],
    ['Bridge span', -33.0, -27.5],
    ['Honorio Delgado platform', -38.0, -82.0],
    ['Estación UNI platform', -38.0, -18.0],
  ];
  for (const [label, x, z] of criticalWalkways) {
    assert.ok(!isPointBlocked(colliders, x, z), `${label} at (${x}, ${z}) is blocked by a collider`);
  }

  // Bridge railings should block falling off north/south
  assert.ok(isPointBlocked(colliders, -33.0, -29.35), 'North bridge railing must block player');
  assert.ok(isPointBlocked(colliders, -33.0, -25.65), 'South bridge railing must block player');
});

test('GLTF vehicle models have expected native forward axis', () => {
  const sedanGltf = JSON.parse(
    fs.readFileSync(path.resolve('public/assets/models/sketchfab-sedan/scene.gltf'), 'utf8')
  );
  const acc = sedanGltf.accessors[0];
  const widthX = acc.max[0] - acc.min[0];
  const lengthY = acc.max[1] - acc.min[1];
  assert.ok(lengthY > widthX, 'Sedan native length must exceed width so rotationY=0 aligns with Z');
});
