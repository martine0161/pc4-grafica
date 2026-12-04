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
        if (prop === 'createLinearGradient') return () => ({ addColorStop: () => {} });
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

  // Ramp up from Estación UNI to Puente Peatonal (z: -19.0 -> -26.0)
  const midStationRamp = getGroundHeight(-38, -22.5);
  assert.ok(midStationRamp > 1.8 && midStationRamp < 3.2, `Expected ramp height, got ${midStationRamp}`);

  // Puente Peatonal flat span over Av. Túpac Amaru
  assert.equal(getGroundHeight(-33, -27.5), 4.6);

  // Sidewalk ramp descending south along wall (z: -25.8 -> -17.8)
  const midSidewalkRamp = getGroundHeight(-29.3, -21.8);
  assert.ok(midSidewalkRamp > 1.8 && midSidewalkRamp < 3.2, `Expected sidewalk ramp height, got ${midSidewalkRamp}`);

  // Puerta 4 threshold (x = -26.0) must be completely flat (y = 0) with no ramp overlap
  assert.equal(getGroundHeight(-26.0, -27.5), 0);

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
    ['Puerta 5 center', -26.0, -78.5],
    ['Puerta 4 center', -26.0, -27.5],
    ['Puerta 4A center', -26.0, 2.0],
    ['Puerta 3 center', -26.0, 32.5],
    ['Bridge span', -33.0, -27.5],
    ['Honorio Delgado platform', -38.0, -82.0],
    ['Estación UNI platform', -38.0, -18.0],
    ['Biblioteca Central entrance', 10.0, -39.0],
    ['Biblioteca Central interior', 16.0, -39.0],
  ];
  for (const [label, x, z] of criticalWalkways) {
    assert.ok(!isPointBlocked(colliders, x, z), `${label} at (${x}, ${z}) is blocked by a collider`);
  }

  // Bridge railings should block falling off north/south
  assert.ok(isPointBlocked(colliders, -33.0, -29.35), 'North bridge railing must block player');
  assert.ok(isPointBlocked(colliders, -33.0, -25.65), 'South bridge railing must block player');
});

test('full walking path from Estación UNI -> bridge -> sidewalk ramp -> Puerta 4 is unobstructed', () => {
  const { colliders } = buildCampusForTest();
  const waypoints = [
    [-37.6, -22.0, 0.35], // Disembark Estación UNI
    [-38.0, -23.0, 0.35], // Start of station ramp
    [-38.0, -27.5, 4.6],  // Top of station ramp / bridge landing
    [-33.0, -27.5, 4.6],  // Middle of pedestrian bridge
    [-29.3, -27.5, 4.6],  // East end of bridge before turning south
    [-29.3, -25.9, 4.6],  // Start of sidewalk ramp
    [-29.3, -22.0, 2.3],  // Mid sidewalk ramp
    [-29.3, -17.5, 0.0],  // Bottom of sidewalk ramp
    [-27.2, -17.5, 0.0],  // Step onto wide 2.4m flat UNI sidewalk
    [-27.2, -27.5, 0.0],  // Walk north along flat sidewalk to Puerta 4
    [-26.0, -27.5, 0.0],  // Through Puerta 4
    [-18.0, -27.5, 0.0],  // Inside Puerta 4 Arrival Plaza
    [10.0, -39.0, 0.0],   // Enter Biblioteca Central UNI
    [16.0, -39.0, 0.0],   // Inside Biblioteca Central reading hall
  ];

  for (let i = 0; i < waypoints.length - 1; i++) {
    const [x1, z1] = waypoints[i];
    const [x2, z2] = waypoints[i + 1];
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = x1 + (x2 - x1) * t;
      const z = z1 + (z2 - z1) * t;
      assert.ok(!isPointBlocked(colliders, x, z), `Path blocked at (${x.toFixed(2)}, ${z.toFixed(2)})`);
    }
  }
});

test('3D ramp meshes slope in the exact direction of getGroundHeight with zero vertical teleports', () => {
  const { scene } = buildCampusForTest();
  scene.updateMatrixWorld(true);

  const checkRampSlope = (name, expectedSouthY, expectedNorthY) => {
    const mesh = scene.getObjectByName(name);
    assert.ok(mesh, `Ramp mesh "${name}" must exist in scene`);
    const halfLen = mesh.geometry.parameters.depth / 2;
    const southPt = new THREE.Vector3(0, 0.12, halfLen).applyMatrix4(mesh.matrixWorld);
    const northPt = new THREE.Vector3(0, 0.12, -halfLen).applyMatrix4(mesh.matrixWorld);
    assert.ok(
      Math.abs(southPt.y - expectedSouthY) < 0.25,
      `${name} south end Y=${southPt.y.toFixed(2)} must be near ${expectedSouthY}`
    );
    assert.ok(
      Math.abs(northPt.y - expectedNorthY) < 0.25,
      `${name} north end Y=${northPt.y.toFixed(2)} must be near ${expectedNorthY}`
    );
  };

  checkRampSlope('stationRamp', 0.35, 4.6);
  checkRampSlope('eastRamp', 0.0, 4.6);

  // Verify continuous elevation along the full bridge crossing (no sudden drops/teleports)
  const path = [
    [-38.0, -15.5],
    [-38.0, -27.5],
    [-29.3, -27.5],
    [-29.3, -17.5],
  ];
  let prevY = getGroundHeight(path[0][0], path[0][1]);
  for (let i = 0; i < path.length - 1; i++) {
    const [x1, z1] = path[i];
    const [x2, z2] = path[i + 1];
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.ceil(dist / 0.25);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const x = x1 + (x2 - x1) * t;
      const z = z1 + (z2 - z1) * t;
      const y = getGroundHeight(x, z);
      assert.ok(
        Math.abs(y - prevY) < 0.35,
        `Vertical teleport detected at (${x.toFixed(2)}, ${z.toFixed(2)}): ${prevY.toFixed(2)} -> ${y.toFixed(2)}`
      );
      prevY = y;
    }
  }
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
