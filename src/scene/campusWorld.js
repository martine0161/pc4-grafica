import * as THREE from 'three';
import {
  createArchitecturalWindowMaterial,
  createAsphaltPbrMaterial,
  createBrickPbrMaterial,
  createCobblestonePbrMaterial,
  createConcretePbrMaterial,
  createGrassPbrMaterial,
  createMalinowskiMuralTexture,
  createMetalPbrMaterial,
  createPlaqueTexture,
  createRockPbrMaterial,
  createSmoothConcretePbrMaterial,
  createStuccoPbrMaterial,
  createTilePbrMaterial,
  createTrackPbrMaterial,
  createWoodPbrMaterial,
} from '../graphics/textures.js';
import { placeNormalizedGltf } from '../graphics/modelLoader.js';
import { CAMPUS_GATES, PEDESTRIAN_BRIDGE, PERIMETER_WALL_X } from './campusBlueprint.js';

export const WORLD_BOUNDS = {
  minX: -43.0,
  maxX: 84.0,
  minZ: -96.0,
  maxZ: 54.0,
};

function createCarMesh(colorHex) {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.7 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.65, 4.1), bodyMat);
  chassis.position.y = 0.55;
  chassis.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 2.2), glassMat);
  cabin.position.set(0, 1.1, -0.15);
  car.add(chassis, cabin);

  for (const wx of [-0.9, 0.9]) {
    for (const wz of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.32, wz);
      car.add(wheel);
    }
  }
  return car;
}

function createPedestrian(shirtColor, pantsColor) {
  const person = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9a986, roughness: 0.7 });
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
  const pants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.8 });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), skin);
  head.position.y = 1.56;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.22), shirt);
  torso.position.y = 1.14;
  torso.castShadow = true;

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.58, 0.14), pants);
  leftLeg.position.set(-0.1, 0.58, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.58, 0.14), pants);
  rightLeg.position.set(0.1, 0.58, 0);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.11), shirt);
  leftArm.position.set(-0.25, 1.12, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.11), shirt);
  rightArm.position.set(0.25, 1.12, 0);

  person.add(head, torso, leftLeg, rightLeg, leftArm, rightArm);
  person.userData = { leftLeg, rightLeg, leftArm, rightArm };
  return person;
}

export function buildCampusWorld(scene, colliders, envController) {
  const world = new THREE.Group();
  const nightLights = [];
  const lampBulbs = [];

  const addCollider = (x, z, hw, hd) => {
    colliders.push(
      new THREE.Box2(new THREE.Vector2(x - hw, z - hd), new THREE.Vector2(x + hw, z + hd))
    );
  };

  // --- TEXTURED GROUND LAYERS (1K PBR) ---
  const campusBase = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    createCobblestonePbrMaterial(28, 28)
  );
  campusBase.rotation.x = -Math.PI / 2;
  campusBase.position.set(20, -0.04, -20);
  campusBase.receiveShadow = true;
  world.add(campusBase);

  // Av. Túpac Amaru + Metropolitano BRT corridor (West: x = -48..-28)
  const avenue = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 190),
    createAsphaltPbrMaterial(3, 30)
  );
  avenue.rotation.x = -Math.PI / 2;
  avenue.position.set(-38, -0.02, -20);
  avenue.receiveShadow = true;
  world.add(avenue);

  // Avenue lane markings (BRT & outer traffic lanes)
  const laneLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let lz = -105; lz <= 65; lz += 6) {
    for (const lx of [-36.0, -40.0, -31.5]) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.8), laneLineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(lx, 0.0, lz);
      world.add(dash);
    }
  }

  // --- ESTACIÓN UNI DEL METROPOLITANO (x = -38, z = -33..-11) ---
  const stationTileMat = createTilePbrMaterial(0xd6d9de, 2, 10);
  const stationMetalMat = createMetalPbrMaterial(0x1e3a8a, 2, 8);
  const bridgeConcreteMat = createSmoothConcretePbrMaterial(0xcbd0d6, 4, 1);
  const glassBarrierMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.35,
    roughness: 0.15,
    metalness: 0.2,
  });

  const stationDeck = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.35, 22.0), stationTileMat);
  stationDeck.position.set(-38.0, 0.175, -22.0);
  stationDeck.receiveShadow = true;
  world.add(stationDeck);

  const safetyStripMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (const sx of [-40.3, -35.7]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 21.8), safetyStripMat);
    strip.position.set(sx, 0.36, -22.0);
    world.add(strip);
  }

  // Canopy covers the south boarding zone (z: -18.5..-10.8) so the north ramp rises cleanly in open air
  const stationRoof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 8.2), stationMetalMat);
  stationRoof.position.set(-38.0, 3.85, -14.8);
  stationRoof.castShadow = true;
  world.add(stationRoof);

  for (const sz of [-18.2, -14.8, -11.4]) {
    for (const sx of [-40.1, -35.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), stationMetalMat);
      post.position.set(sx, 2.0, sz);
      world.add(post);
    }
  }

  // Station signage & arrival board
  const stationSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.0),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('ESTACIÓN UNI — METROPOLITANO', 'Av. Túpac Amaru · Conexión Puerta 4', '#1e3a8a', '#facc15'),
    })
  );
  stationSign.position.set(-35.25, 3.85, -14.8);
  stationSign.rotation.y = Math.PI / 2;
  const stationSignInner = stationSign.clone();
  stationSignInner.position.set(-38.0, 3.55, -18.4);
  stationSignInner.rotation.y = 0;
  world.add(stationSign, stationSignInner);

  // Turnstiles (molinetes) on station platform at z = -17.6 (with wide open center walkway)
  const turnstileMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 });
  for (const tx of [-39.7, -39.0, -37.0, -36.3]) {
    const gateBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.7), turnstileMat);
    gateBox.position.set(tx, 0.82, -17.6);
    world.add(gateBox);
  }

  // Station North Ramp (z: -19.0 -> -26.0, y: 0.35 -> 4.6) with positive rotation.x so NORTH (-Z) is UP
  const stationRampRun = PEDESTRIAN_BRIDGE.stationRampZStart - PEDESTRIAN_BRIDGE.stationRampZEnd; // 7.0
  const stationRampRise = PEDESTRIAN_BRIDGE.deckY - 0.35; // 4.25
  const stationRampLen = Math.hypot(stationRampRun, stationRampRise);
  const stationRamp = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, stationRampLen), bridgeConcreteMat);
  stationRamp.name = 'stationRamp';
  stationRamp.position.set(-38.0, 0.35 + stationRampRise / 2 - 0.12, -22.5);
  stationRamp.rotation.x = Math.atan2(stationRampRise, stationRampRun);
  stationRamp.castShadow = true;
  stationRamp.receiveShadow = true;
  world.add(stationRamp);

  const bridgeLanding = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 3.4), bridgeConcreteMat);
  bridgeLanding.position.set(-38.0, PEDESTRIAN_BRIDGE.deckY - 0.14, -27.5);
  world.add(bridgeLanding);

  // --- PUENTE PEATONAL METROPOLITANO OVER AV. TÚPAC AMARU (z = -27.5, y = 4.6m) ---
  const bridgeSpan = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.32, 3.4), bridgeConcreteMat);
  bridgeSpan.position.set(-32.2, PEDESTRIAN_BRIDGE.deckY - 0.16, -27.5);
  bridgeSpan.castShadow = true;
  bridgeSpan.receiveShadow = true;
  world.add(bridgeSpan);

  // Sidewalk Ramp parallel to perimeter wall (x: -29.3, z: -25.8 -> -17.8, y: 4.6 -> 0.0)
  // Positive rotation.x so NORTH (-Z) is UP (4.6m) and SOUTH (+Z) is DOWN (0.0m)
  const eastRampRun = PEDESTRIAN_BRIDGE.sidewalkRampZEnd - PEDESTRIAN_BRIDGE.sidewalkRampZStart; // 8.0
  const sidewalkRampLen = Math.hypot(eastRampRun, PEDESTRIAN_BRIDGE.deckY);
  const eastRamp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, sidewalkRampLen), bridgeConcreteMat);
  eastRamp.name = 'eastRamp';
  eastRamp.position.set(-29.3, PEDESTRIAN_BRIDGE.deckY / 2 - 0.14, -21.8);
  eastRamp.rotation.x = Math.atan2(PEDESTRIAN_BRIDGE.deckY, eastRampRun);
  eastRamp.castShadow = true;
  eastRamp.receiveShadow = true;
  world.add(eastRamp);

  // Paved UNI exterior sidewalk along Av. Túpac Amaru (x: -28.4..-26.0)
  const extSidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 146),
    createTilePbrMaterial(0xdcd7cc, 2, 48)
  );
  extSidewalk.rotation.x = -Math.PI / 2;
  extSidewalk.position.set(-27.2, 0.0, -22);
  extSidewalk.receiveShadow = true;
  world.add(extSidewalk);

  // Bridge piers (clear of BRT lanes x = -33.5 and -42.5)
  for (const px of [-36.2, -29.3]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.5, 0.65), bridgeConcreteMat);
    pier.position.set(px, 2.25, -27.5);
    world.add(pier);
  }

  // Bridge glass/steel safety railings:
  // North railing spans full bridge; south railing ONLY spans between the two ramps (x: -36.0..-30.3)
  // so both the Estación UNI ramp entry and the Puerta 4 exit ramp are 100% open.
  const railMetalMat = createMetalPbrMaterial(0x334155, 4, 1);
  const northRail = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.05, 0.08), glassBarrierMat);
  northRail.position.set(-33.8, 5.1, -29.05);
  const northTop = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.08, 0.12), railMetalMat);
  northTop.position.set(-33.8, 5.65, -29.05);

  const southRail = new THREE.Mesh(new THREE.BoxGeometry(5.7, 1.05, 0.08), glassBarrierMat);
  southRail.position.set(-33.15, 5.1, -25.95);
  const southTop = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.08, 0.12), railMetalMat);
  southTop.position.set(-33.15, 5.65, -25.95);
  world.add(northRail, northTop, southRail, southTop);

  // --- ESTACIÓN HONORIO DELGADO DEL METROPOLITANO (Puerta 5, x = -38, z = -93..-71) ---
  const honorioDeck = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.35, 22.0), stationTileMat);
  honorioDeck.position.set(-38.0, 0.175, -82.0);
  honorioDeck.receiveShadow = true;
  const honorioRoof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 22.4), stationMetalMat);
  honorioRoof.position.set(-38.0, 3.85, -82.0);
  const honorioSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 1.0),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('ESTACIÓN HONORIO DELGADO', 'Metropolitano · Conexión Puerta 5 UNI', '#1e3a8a', '#facc15'),
    })
  );
  honorioSign.position.set(-35.25, 3.85, -82.0);
  honorioSign.rotation.y = Math.PI / 2;
  const honorioSignInner = honorioSign.clone();
  honorioSignInner.position.set(-38.0, 3.5, -77.5);
  honorioSignInner.rotation.y = 0;
  world.add(honorioDeck, honorioRoof, honorioSign, honorioSignInner);

  for (const sx of [-40.3, -35.7]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 21.8), safetyStripMat);
    strip.position.set(sx, 0.36, -82.0);
    world.add(strip);
  }
  for (const sz of [-91, -84, -77, -72]) {
    for (const sx of [-40.1, -35.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), stationMetalMat);
      post.position.set(sx, 2.0, sz);
      world.add(post);
    }
  }
  addCollider(-40.8, -82.0, 0.35, 11.2);
  addCollider(-35.2, -82.0, 0.35, 11.2);
  addCollider(-38.0, -70.8, 2.8, 0.35);
  addCollider(-38.0, -93.2, 2.8, 0.35);

  // Colliders for station platform edges, bridge railings, and avenue bus lanes
  addCollider(-40.8, -22.0, 0.35, 11.2); // West edge of Estación UNI
  addCollider(-35.2, -18.5, 0.35, 7.2);  // East edge of Estación UNI (south of bridge)
  addCollider(-38.0, -10.7, 2.8, 0.35);  // South end of Estación UNI
  addCollider(-38.0, -33.2, 2.8, 0.35);  // North end of Estación UNI
  addCollider(-32.5, -29.35, 7.2, 0.25); // North bridge railing
  addCollider(-33.3, -25.65, 3.1, 0.25); // South bridge railing (stops before sidewalk ramp x=-30.2)
  addCollider(-31.5, -62.0, 3.8, 32.5);  // Avenue block north of bridge
  addCollider(-32.8, 12.0, 2.5, 37.5);   // Avenue lanes south of bridge (leaves sidewalk ramp x=-30.2..-28.6 clear)

  // Northbound Metropolitano BRT Bus (x = -42.5) + Avenue Cars (aligned with Z axis)
  function createBus(colorHex) {
    const g = new THREE.Group();
    const fallback = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 3.0, 13.5),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.25 })
    );
    body.position.y = 1.7;
    fallback.add(body);

    placeNormalizedGltf(g, '/assets/models/sketchfab-bus/scene.gltf', {
      targetLength: 13.0,
      rotationY: Math.PI / 2,
      fallbackGroup: fallback,
    });
    return g;
  }

  const busNorth = createBus(0xeab308);
  busNorth.rotation.y = Math.PI;
  busNorth.position.set(-42.5, 0, 40);
  world.add(busNorth);

  // Animated traffic cars on Av. Túpac Amaru outer lane (x = -30.2, native Z-aligned)
  const trafficCars = [
    { x: -30.2, z: -85, speed: 12.0, color: 0x3b82f6 },
    { x: -30.2, z: -20, speed: 11.0, color: 0xef4444 },
    { x: -30.2, z: 30, speed: 12.5, color: 0x10b981 },
  ].map((tc) => {
    const g = new THREE.Group();
    placeNormalizedGltf(g, '/assets/models/sketchfab-sedan/scene.gltf', {
      targetLength: 4.3,
      rotationY: 0,
      fallbackGroup: createCarMesh(tc.color),
    });
    g.position.set(tc.x, 0, tc.z);
    world.add(g);
    return { mesh: g, speed: tc.speed };
  });

  // Textured Campus Sidewalk, Central Plaza & Internal Campus Road Network
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 146),
    createTilePbrMaterial(0xe5dfd3, 6, 48)
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-17.2, -0.01, -22);
  plaza.receiveShadow = true;
  world.add(plaza);

  // Internal Campus Asphalt Boulevards & East-West Connectors with Concrete Curbs
  const campusRoadMat = createAsphaltPbrMaterial(2, 16);
  const campusRoadEWMat = createAsphaltPbrMaterial(10, 2);
  const curbMat = createSmoothConcretePbrMaterial(0xc8c5be, 8, 1);

  const addCampusRoad = (x, z, w, d, ew = false) => {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ew ? campusRoadEWMat : campusRoadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.005, z);
    road.receiveShadow = true;
    world.add(road);
  };
  // East-West Avenues: Puerta 4 -> Biblioteca -> Polideportivo (z=-27.5), Puerta 5 -> Estadio/FIGMM (z=-63), South Comedor/FAUA (z=26)
  addCampusRoad(12, -27.5, 76, 5.2, true);
  addCampusRoad(14, -63.0, 78, 5.0, true);
  addCampusRoad(16, 26.0, 74, 5.0, true);
  // North-South Connector behind Pabellón Central / Biblioteca (x = 44)
  addCampusRoad(44, -18.0, 5.0, 118, false);

  // Textured pedestrian plaza around Biblioteca Central & Estadio UNI
  const biblioPlaza = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    createTilePbrMaterial(0xe2ddd2, 6, 6)
  );
  biblioPlaza.rotation.x = -Math.PI / 2;
  biblioPlaza.position.set(14, 0.006, -36);
  biblioPlaza.receiveShadow = true;
  world.add(biblioPlaza);

  const p4Plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 15),
    createTilePbrMaterial(0xe6e0d4, 5, 4)
  );
  p4Plaza.rotation.x = -Math.PI / 2;
  p4Plaza.position.set(-16, 0.006, -27.5);
  p4Plaza.receiveShadow = true;
  world.add(p4Plaza);

  // Decorative Green Gardens along campus boulevards
  const gardenMat = createGrassPbrMaterial(4, 3);
  for (const [gx, gz, gw, gd] of [
    [2, -46, 12, 10],
    [2, -16, 10, 6],
    [2, 34, 10, 10],
    [-4, -76, 8, 18],
  ]) {
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), gardenMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(gx, 0.008, gz);
    lawn.receiveShadow = true;
    const border = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.3, 0.14, gd + 0.3), curbMat);
    border.position.set(gx, 0.02, gz);
    world.add(border, lawn);
  }

  // Yellow parking curbs + Parked Cars in front of Pabellón Central
  const yellowCurbMat = new THREE.MeshStandardMaterial({ color: 0xd9a926, roughness: 0.6 });
  for (const cz of [-6.5, 10]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.16, 11), yellowCurbMat);
    curb.position.set(-15.5, 0.08, cz);
    world.add(curb);
  }

  const parkedCars = [
    { x: -17.5, z: -8.5, rot: Math.PI / 2, color: 0x334155 },
    { x: -17.5, z: -5.0, rot: Math.PI / 2, color: 0x991b1b },
    { x: -17.5, z: 11.5, rot: Math.PI / 2, color: 0xe2e8f0 },
  ];
  for (const pc of parkedCars) {
    const fallbackCar = createCarMesh(pc.color);
    placeNormalizedGltf(world, '/assets/models/sketchfab-sedan/scene.gltf', {
      targetLength: 4.3,
      position: [pc.x, 0, pc.z],
      rotationY: pc.rot,
      fallbackGroup: fallbackCar,
    });
    addCollider(pc.x, pc.z, 2.2, 1.1);
  }

  // --- PERIMETER WALL & GATES (x = PERIMETER_WALL_X = -26.0) ---
  const wallTerracotta = createStuccoPbrMaterial(0x8e4741, 6, 1);
  const blackIron = new THREE.MeshStandardMaterial({ color: 0x1c1f26, metalness: 0.75, roughness: 0.35 });

  const addPerimeterSegment = (zStart, zEnd, isGate = false) => {
    const len = Math.abs(zEnd - zStart);
    const zMid = (zStart + zEnd) / 2;
    if (isGate) {
      for (const pz of [zStart, zEnd]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.4, 0.7), wallTerracotta);
        pillar.position.set(PERIMETER_WALL_X, 1.7, pz);
        world.add(pillar);
        addCollider(PERIMETER_WALL_X, pz, 0.5, 0.5);
      }
      for (const pz of [zStart + 0.9, zEnd - 0.9]) {
        for (let b = -0.5; b <= 0.5; b += 0.25) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 6), blackIron);
          bar.position.set(PERIMETER_WALL_X, 1.4, pz + b);
          world.add(bar);
        }
      }
    } else {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.9, len), wallTerracotta);
      seg.position.set(PERIMETER_WALL_X, 1.45, zMid);
      seg.castShadow = true;
      world.add(seg);
      addCollider(PERIMETER_WALL_X, zMid, 0.4, len / 2);
    }
  };

  addPerimeterSegment(-95, -82, false);
  addPerimeterSegment(-82, -75, true); // Puerta 5
  addPerimeterSegment(-75, -31, false);
  addPerimeterSegment(-31, -24, true); // Puerta 4
  addPerimeterSegment(-24, -2, false);
  addPerimeterSegment(-2, 6, true); // Puerta 4A
  addPerimeterSegment(6, 29, false);
  addPerimeterSegment(29, 36, true); // Puerta 3
  addPerimeterSegment(36, 48, false);

  const addGateSign = (title, sub, z) => {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.1),
      new THREE.MeshBasicMaterial({ map: createPlaqueTexture(title, sub, '#1e4631', '#e6e8ea') })
    );
    sign.position.set(PERIMETER_WALL_X + 0.2, 3.9, z);
    sign.rotation.y = Math.PI / 2;
    world.add(sign);

    const signBack = sign.clone();
    signBack.rotation.y = -Math.PI / 2;
    signBack.position.x = PERIMETER_WALL_X - 0.2;
    world.add(signBack);
  };
  for (const gate of CAMPUS_GATES) {
    addGateSign(gate.title, gate.sub, (gate.zStart + gate.zEnd) / 2);
  }

  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.7, 2.4), wallTerracotta);
  booth.position.set(-24.2, 1.35, 36.2);
  const boothWin = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.0),
    createArchitecturalWindowMaterial()
  );
  boothWin.position.set(-25.42, 1.65, 36.2);
  boothWin.rotation.y = -Math.PI / 2;
  world.add(booth, boothWin);
  addCollider(-24.2, 36.2, 1.3, 1.3);

  // --- CEPS-UNI (shifted north to z = -46 for spacious Puerta 4 plaza) & GRAN TEATRO UNI ---
  const cepsOchre = createStuccoPbrMaterial(0xc4ad77, 3, 3);
  const cepsGlass = createArchitecturalWindowMaterial();
  const cepsMain = new THREE.Mesh(new THREE.BoxGeometry(12, 13.5, 13), cepsOchre);
  cepsMain.position.set(-16, 6.75, -46);
  cepsMain.castShadow = true;
  world.add(cepsMain);

  const cepsEntry = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, 5.2), wallTerracotta);
  cepsEntry.position.set(-22.05, 2.1, -42.5);
  world.add(cepsEntry);

  for (let floor = 0; floor < 3; floor++) {
    const wy = 4.2 + floor * 3.1;
    for (const wz of [-49.5, -46.5, -43.5]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.8), cepsGlass);
      win.position.set(-22.04, wy, wz);
      win.rotation.y = -Math.PI / 2;
      world.add(win);
    }
    for (const wx of [-19.5, -16.0, -12.5]) {
      const winS = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.8), cepsGlass);
      winS.position.set(wx, wy, -39.46);
      world.add(winS);
    }
  }

  const cepsTower = new THREE.Mesh(new THREE.BoxGeometry(6.0, 14, 7.5), cepsGlass);
  cepsTower.position.set(-16, 7, -55.5);
  const cepsSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.4),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('CEPS - UNI', 'Centro de Extensión y Proyección Social', '#b8a26d', '#1e2024'),
    })
  );
  cepsSign.position.set(-22.06, 11.4, -46);
  cepsSign.rotation.y = -Math.PI / 2;
  world.add(cepsTower, cepsSign);
  addCollider(-16, -49, 6.5, 11);

  const teatroMat = createSmoothConcretePbrMaterial(0xdcd7cc, 3, 2);
  const teatro = new THREE.Mesh(new THREE.BoxGeometry(11, 10.0, 10), teatroMat);
  teatro.position.set(-15, 5.0, -15.5);
  teatro.castShadow = true;
  const teatroCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.5, 7.5),
    createStuccoPbrMaterial(0x741e1c, 2, 1)
  );
  teatroCanopy.position.set(-21.2, 3.8, -15.5);
  const teatroSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.4),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('GRAN TEATRO UNI', 'Centro Cultural de la UNI', '#741e1c', '#dfd7c2'),
    })
  );
  teatroSign.position.set(-20.55, 7.2, -15.5);
  teatroSign.rotation.y = -Math.PI / 2;
  world.add(teatro, teatroCanopy, teatroSign);
  addCollider(-15, -15.5, 5.8, 5.3);

  const infouniMat = createBrickPbrMaterial(0xc07a64, 3, 2);
  const infouni = new THREE.Mesh(new THREE.BoxGeometry(10, 7.5, 11), infouniMat);
  infouni.position.set(-14, 3.75, 41.0);
  infouni.castShadow = true;
  const infouniSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 1.1),
    new THREE.MeshBasicMaterial({ map: createPlaqueTexture('INFOUNI', 'Centro de Cómputo UNI', '#1e2c42', '#e2e8f0') })
  );
  infouniSign.position.set(-19.05, 5.2, 41.0);
  infouniSign.rotation.y = -Math.PI / 2;
  world.add(infouni, infouniSign);
  addCollider(-14, 41.0, 5.2, 5.7);

  // --- PABELLÓN CENTRAL ART DÉCO (1945) — 1K PBR STUCCO GUINDA & CREAM ---
  const guindaMat = createStuccoPbrMaterial(0x7d2320, 2, 2);
  const creamMat = createStuccoPbrMaterial(0xe6dec9, 3, 2);
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.8 });

  for (const side of [-1, 1]) {
    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.6, 5.4), guindaMat);
    frontWing.position.set(-10.2, 4.3, side * 4.9);
    frontWing.castShadow = true;
    world.add(frontWing);

    const fWin = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4.2), cepsGlass);
    fWin.position.set(-10.68, 4.8, side * 4.9);
    fWin.rotation.y = -Math.PI / 2;
    world.add(fWin);
  }

  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.4, 4.4), guindaMat);
  frontHeader.position.set(-10.2, 6.4, 0);
  world.add(frontHeader);

  for (const pz of [-6.6, -2.4, 2.4, 6.6]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.55, 9.2, 0.72), creamMat);
    pilaster.position.set(-10.75, 4.6, pz);
    pilaster.castShadow = true;
    world.add(pilaster);
  }

  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 8.2), guindaMat);
  porticoRoof.position.set(-12.0, 5.1, 0);
  porticoRoof.castShadow = true;
  world.add(porticoRoof);

  // Portico UNI Banner ("UNI · Sirviendo al Perú") matching real Pabellón Central
  const porticoBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.15),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('UNI · 1876 – 2026', 'Sirviendo al Perú · Pabellón Central', '#991b1b', '#f8fafc'),
    })
  );
  porticoBanner.position.set(-13.62, 5.15, 0);
  porticoBanner.rotation.y = -Math.PI / 2;
  world.add(porticoBanner);

  // Giant vertical Peruvian flags on both Art Déco wings + Central 3-flagpole plaza
  const flagRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });
  const flagWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  for (const fz of [-17.5, 17.5]) {
    for (const [offset, mat] of [[-0.85, flagRedMat], [0, flagWhiteMat], [0.85, flagRedMat]]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5.6, 0.85), mat);
      strip.position.set(-8.6, 4.4, fz + offset);
      world.add(strip);
    }
  }

  // Central Flagpole Monument & Circular Green Lawns in front of Pabellón Central
  const flagBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 5.2), stepMat);
  flagBase.position.set(-21.5, 0.12, 0);
  world.add(flagBase);
  for (const [pz, mat] of [[-1.6, flagRedMat], [0, flagRedMat], [1.6, flagWhiteMat]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 7.5, 8), blackIron);
    pole.position.set(-21.5, 3.8, pz);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 1.4), mat);
    flag.position.set(-21.5, 7.0, pz + 0.7);
    world.add(pole, flag);
  }
  const lawnCircleMat = createGrassPbrMaterial(2, 2);
  for (const lz of [-10.5, 10.5]) {
    const circleLawn = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.08, 20), lawnCircleMat);
    circleLawn.position.set(-15.5, 0.04, lz);
    circleLawn.receiveShadow = true;
    world.add(circleLawn);
  }

  for (const cz of [-3.5, -1.6, 1.6, 3.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.4, 0.55), creamMat);
    col.position.set(-13.3, 2.7, cz);
    col.castShadow = true;
    world.add(col);
  }

  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 8.2), guindaMat);
  porchDeck.position.set(-11.8, 0.45, 0);
  porchDeck.receiveShadow = true;
  world.add(porchDeck);

  for (let s = 0; s < 5; s++) {
    const stepH = 0.18 * (5 - s);
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.45, stepH, 4.6 + s * 0.25), stepMat);
    step.position.set(-13.8 - s * 0.42, stepH / 2, 0);
    step.receiveShadow = true;
    world.add(step);
  }

  const museumBaseSlab = new THREE.Mesh(new THREE.BoxGeometry(28, 0.9, 28), guindaMat);
  museumBaseSlab.position.set(4, 0.45, 0);
  museumBaseSlab.receiveShadow = true;
  world.add(museumBaseSlab);

  const addCreamWing = (x, z, w, d) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 7.6, d), creamMat);
    body.position.set(x, 3.8, z);
    body.castShadow = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 1.3, d + 0.1), guindaMat);
    base.position.set(x, 0.65, z);
    world.add(body, base);

    for (let row = 0; row < 2; row++) {
      const wy = 2.6 + row * 2.7;
      for (let wz = z - d / 2 + 1.5; wz <= z + d / 2 - 1.5; wz += 2.2) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.8), cepsGlass);
        win.position.set(x - w / 2 - 0.04, wy, wz);
        win.rotation.y = -Math.PI / 2;
        world.add(win);
      }
    }
    addCollider(x, z, w / 2 + 0.2, d / 2 + 0.2);
  };

  addCreamWing(-1.5, 19.5, 14, 12);
  addCreamWing(-1.0, -18.0, 14, 9);

  // Fire escape
  const fireGroup = new THREE.Group();
  for (const fx of [-11.5, -9.5]) {
    for (const fz of [-11.8, -9.2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 7.4, 0.12), blackIron);
      post.position.set(fx, 3.7, fz);
      fireGroup.add(post);
    }
  }
  for (const py of [2.4, 4.8, 7.2]) {
    const landing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 2.8), blackIron);
    landing.position.set(-10.5, py, -10.5);
    fireGroup.add(landing);
  }
  world.add(fireGroup);
  addCollider(-10.5, -10.5, 1.3, 1.6);

  // Flagpoles with Peruvian Flags
  const redFlagMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });
  const whiteFlagMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  for (const fz of [-5.5, 5.5]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.65, 8), stepMat);
    base.position.set(-16.2, 0.32, fz);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 9.5, 10),
      new THREE.MeshStandardMaterial({ color: 0xcbd2d9, metalness: 0.7, roughness: 0.3 })
    );
    pole.position.set(-16.2, 5.1, fz);

    const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.45), redFlagMat);
    f1.position.set(-16.2, 9.3, fz + 0.25);
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.45), whiteFlagMat);
    f2.position.set(-16.2, 9.3, fz + 0.7);
    const f3 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.45), redFlagMat);
    f3.position.set(-16.2, 9.3, fz + 1.15);

    world.add(base, pole, f1, f2, f3);
    addCollider(-16.2, fz, 0.5, 0.5);
  }

  const bushMat = new THREE.MeshStandardMaterial({ color: 0x28542d, roughness: 0.85 });
  for (const bz of [-7.5, 7.5]) {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 3.6), bushMat);
    hedge.position.set(-12.2, 0.55, bz);
    world.add(hedge);
  }

  const binColors = [0x2563eb, 0xf3f4f6, 0x1f2937, 0xdc2626];
  binColors.forEach((col, i) => {
    const bin = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.9, 0.5),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
    );
    bin.position.set(-15.5, 0.45, 7.5 + i * 0.62);
    world.add(bin);
  });

  // Mural de Ernest Malinowski
  const muralWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.2, 7.8), creamMat);
  muralWall.position.set(-11.2, 2.1, 29.0);
  muralWall.castShadow = true;
  const muralCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 3.6),
    new THREE.MeshBasicMaterial({ map: createMalinowskiMuralTexture() })
  );
  muralCanvas.position.set(-11.52, 2.15, 29.0);
  muralCanvas.rotation.y = -Math.PI / 2;
  world.add(muralWall, muralCanvas);
  addCollider(-11.2, 29.0, 0.8, 4.0);

  // --- PARQUE PETRÓLEO WITH 1K PBR GRASS, GLTF BENCHES, TREES & LAMPS ---
  const parkLawn = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 34),
    createGrassPbrMaterial(8, 10)
  );
  parkLawn.rotation.x = -Math.PI / 2;
  parkLawn.position.set(32, -0.01, -10);
  parkLawn.receiveShadow = true;
  world.add(parkLawn);

  const woodMat = createWoodPbrMaterial(0xa47449, 2, 1);
  for (const [bx, bz, bry] of [
    [27, -16, Math.PI / 2],
    [27, -4, Math.PI / 2],
    [-19.2, 6.5, 0],
    [-19.2, -3.5, 0],
  ]) {
    const fallbackBench = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 0.7), woodMat);
    fallbackBench.position.y = 0.25;
    placeNormalizedGltf(world, '/assets/models/polyhaven-painted_wooden_bench/painted_wooden_bench_1k.gltf', {
      targetLength: 2.0,
      position: [bx, 0, bz],
      rotationY: bry,
      fallbackGroup: fallbackBench,
    });
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2b5930, roughness: 0.82 });
  const treeCoords = [
    [-13.5, 11.5],
    [-19.5, -8.5],
    [-19.5, 12.5],
    [25, -20],
    [35, -16],
    [28, -4],
    [38, 2],
    [26, 5],
  ];
  for (const [tx, tz] of treeCoords) {
    const fallbackTree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.3, 8), trunkMat);
    trunk.position.y = 1.15;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), leafMat);
    crown.position.y = 3.2;
    crown.castShadow = true;
    fallbackTree.add(trunk, crown);

    placeNormalizedGltf(world, '/assets/models/sketchfab-tree-green/scene.gltf', {
      targetHeight: 5.4,
      position: [tx, 0, tz],
      rotationY: (tx + tz) * 0.4,
      fallbackGroup: fallbackTree,
    });
  }

  const lampPositions = [
    [-22.5, 22],
    [-22.5, 9],
    [-22.5, -9],
    [-22.5, -22],
    [26, -12],
    [36, -6],
  ];
  for (const [lx, lz] of lampPositions) {
    const fallbackLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.2, 8), blackIron);
    fallbackLamp.position.y = 2.1;
    placeNormalizedGltf(world, '/assets/models/polyhaven-street_lamp_02/street_lamp_02_1k.gltf', {
      targetHeight: 4.5,
      position: [lx, 0, lz],
      fallbackGroup: fallbackLamp,
    });

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff0c2,
      emissive: 0xffc966,
      emissiveIntensity: 0.15,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bulbMat);
    bulb.position.set(lx, 4.25, lz);
    const pt = new THREE.PointLight(0xffcf77, 0, 16, 1.4);
    pt.position.set(lx, 4.2, lz);
    world.add(bulb, pt);
    lampBulbs.push(bulbMat);
    nightLights.push(pt);
  }

  // --- FACULTIES & ARCHITECTURAL CAMPUS BUILDINGS (with plinths, cornices, pilasters & porticos) ---
  const fiqtMat = createSmoothConcretePbrMaterial(0xd0d4da, 4, 2);
  const fimMat = createBrickPbrMaterial(0xb87b64, 4, 2);
  const plinthMat = createSmoothConcretePbrMaterial(0x7c8088, 6, 1);
  const corniceMat = createSmoothConcretePbrMaterial(0xe5e2da, 6, 1);
  const canopyAccentMat = createStuccoPbrMaterial(0x741e1c, 2, 1);

  const addFacultyBlock = ({ x, z, w, h, d, mat, title, sub, signBg = '#1f2937', signFg = '#c9a24d', faceWest = true }) => {
    // Base architectural plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.9, d + 0.5), plinthMat);
    plinth.position.set(x, 0.45, z);
    plinth.receiveShadow = true;

    const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    block.position.set(x, h / 2, z);
    block.castShadow = true;
    block.receiveShadow = true;

    // Rooftop cornice parapet
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.5, d + 0.45), corniceMat);
    cornice.position.set(x, h + 0.2, z);
    world.add(plinth, block, cornice);

    const sideSign = faceWest ? -1 : 1;
    const winX = x + sideSign * (w / 2 + 0.04);
    const winRot = faceWest ? -Math.PI / 2 : Math.PI / 2;

    // Ground-floor entrance portico + glass doors
    const portico = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 4.4), canopyAccentMat);
    portico.position.set(x + sideSign * (w / 2 + 0.8), 3.3, z);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.8), cepsGlass);
    door.position.set(x + sideSign * (w / 2 + 0.06), 1.5, z);
    door.rotation.y = winRot;
    world.add(portico, door);

    // Framed glass windows + vertical pilasters
    for (let row = 0; row < 2; row++) {
      const wy = 2.8 + row * 2.8;
      for (let wz = z - d / 2 + 2.4; wz <= z + d / 2 - 2.4; wz += 3.2) {
        if (row === 0 && Math.abs(wz - z) < 2.2) continue;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.7), cepsGlass);
        win.position.set(winX, wy, wz);
        win.rotation.y = winRot;
        world.add(win);
      }
    }
    for (let pz = z - d / 2 + 0.8; pz <= z + d / 2 - 0.8; pz += 3.2) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, 0.35), corniceMat);
      pil.position.set(x + sideSign * (w / 2 + 0.08), h / 2, pz);
      world.add(pil);
    }

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 1.4),
      new THREE.MeshBasicMaterial({ map: createPlaqueTexture(title, sub, signBg, signFg) })
    );
    sign.position.set(x + sideSign * (w / 2 + 0.14), h - 1.3, z);
    sign.rotation.y = winRot;
    world.add(sign);
    addCollider(x, z, w / 2 + 0.25, d / 2 + 0.25);
  };

  addFacultyBlock({
    x: 60,
    z: -12,
    w: 16,
    h: 8.5,
    d: 20,
    mat: fiqtMat,
    title: 'FAC. ING. QUÍMICA Y TEXTIL',
    sub: 'FIQT — UNI',
  });
  addFacultyBlock({
    x: 60,
    z: 22,
    w: 16,
    h: 8.5,
    d: 20,
    mat: fimMat,
    title: 'FAC. ING. MECÁNICA / LAB 04',
    sub: 'FIM — UNI',
  });

  // --- ENTERABLE BIBLIOTECA CENTRAL UNI (BCUNI) at x = 18, z = -39 ---
  const bcuniMat = createSmoothConcretePbrMaterial(0xd5d2c9, 4, 2);
  const bibX = 18;
  const bibZ = -39;
  const bibW = 16;
  const bibD = 14;
  const bibH = 6.5;

  const bibFloor = new THREE.Mesh(new THREE.PlaneGeometry(bibW - 0.4, bibD - 0.4), createTilePbrMaterial(0xeae6dc, 5, 4));
  bibFloor.rotation.x = -Math.PI / 2;
  bibFloor.position.set(bibX, 0.03, bibZ);
  bibFloor.receiveShadow = true;
  const bibRoof = new THREE.Mesh(new THREE.BoxGeometry(bibW + 0.6, 0.5, bibD + 0.6), corniceMat);
  bibRoof.position.set(bibX, bibH + 0.25, bibZ);
  world.add(bibFloor, bibRoof);

  // Hollow perimeter walls (North, South, East, and West split with 3.6m open entrance)
  const addBibWall = (wx, wz, ww, wd) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ww, bibH, wd), bcuniMat);
    m.position.set(wx, bibH / 2, wz);
    m.castShadow = true;
    m.receiveShadow = true;
    world.add(m);
    addCollider(wx, wz, ww / 2 + 0.15, wd / 2 + 0.15);
  };
  addBibWall(bibX, bibZ - bibD / 2, bibW, 0.4); // North wall
  addBibWall(bibX, bibZ + bibD / 2, bibW, 0.4); // South wall
  addBibWall(bibX + bibW / 2, bibZ, 0.4, bibD); // East wall
  addBibWall(bibX - bibW / 2, bibZ - 4.4, 0.4, 5.2); // West wall north segment
  addBibWall(bibX - bibW / 2, bibZ + 4.4, 0.4, 5.2); // West wall south segment

  const bibHeader = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.8, 3.8), bcuniMat);
  bibHeader.position.set(bibX - bibW / 2, 5.1, bibZ);
  const bibCanopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 5.2), createMetalPbrMaterial(0x1e3a8a, 2, 1));
  bibCanopy.position.set(bibX - bibW / 2 - 1.1, 3.8, bibZ);
  const bibSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 1.35),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('BIBLIOTECA CENTRAL UNI', 'BCUNI · Ingreso Libre · Salas de Lectura', '#1e3a8a', '#f8fafc'),
    })
  );
  bibSign.position.set(bibX - bibW / 2 - 0.28, 5.5, bibZ);
  bibSign.rotation.y = -Math.PI / 2;
  world.add(bibHeader, bibCanopy, bibSign);

  // Biblioteca Interior: Wooden study tables, colorful bookshelves & warm ceiling lights
  const bibTableMat = createWoodPbrMaterial(0x9a6b44, 2, 1);
  const bookColors = [0x991b1b, 0x1e3a8a, 0x166534, 0xb45309, 0x4c1d95];
  for (const tz of [bibZ - 3.2, bibZ + 3.2]) {
    for (const tx of [bibX - 2.2, bibX + 2.4]) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.2), bibTableMat);
      top.position.set(tx, 0.78, tz);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.75, 0.8), plinthMat);
      leg.position.set(tx, 0.38, tz);
      world.add(top, leg);
    }
  }
  for (let b = 0; b < 3; b++) {
    const sx = bibX + 6.4;
    const sz = bibZ - 4.0 + b * 4.0;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.6, 2.8), bibTableMat);
    shelf.position.set(sx, 1.3, sz);
    world.add(shelf);
    for (let r = 0; r < 3; r++) {
      const bookRow = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.32, 2.4),
        new THREE.MeshStandardMaterial({ color: bookColors[(b + r) % bookColors.length], roughness: 0.7 })
      );
      bookRow.position.set(sx - 0.16, 0.65 + r * 0.7, sz);
      world.add(bookRow);
    }
  }
  const bibLight = new THREE.PointLight(0xfff4dc, 14, 18, 1.5);
  bibLight.position.set(bibX, 5.4, bibZ);
  world.add(bibLight);

  const comedorMat = createBrickPbrMaterial(0xb9745e, 4, 2);
  addFacultyBlock({
    x: 16,
    z: 36,
    w: 15,
    h: 6.5,
    d: 12,
    mat: comedorMat,
    title: 'COMEDOR UNIVERSITARIO',
    sub: 'Bienestar Universitario — UNI',
    signBg: '#741e1c',
    signFg: '#dfd7c2',
  });

  const fauaMat = createStuccoPbrMaterial(0xebe6dc, 4, 2);
  addFacultyBlock({
    x: 42,
    z: 40,
    w: 16,
    h: 9.0,
    d: 13,
    mat: fauaMat,
    title: 'FAUA — ARQUITECTURA UNI',
    sub: 'Facultad de Arquitectura, Urbanismo y Artes',
    signBg: '#1f2937',
    signFg: '#e2e8f0',
  });

  // Losa Deportiva / Polideportivo UNI (x = 58, z = -39, textured concrete court + lines + goals)
  const courtFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 14),
    createSmoothConcretePbrMaterial(0x2a7a4b, 4, 3)
  );
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.position.set(58, 0.01, -39);
  courtFloor.receiveShadow = true;
  world.add(courtFloor);

  const courtLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const courtBorderN = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 0.14), courtLineMat);
  courtBorderN.rotation.x = -Math.PI / 2;
  courtBorderN.position.set(58, 0.02, -45.8);
  const courtBorderS = courtBorderN.clone();
  courtBorderS.position.z = -32.2;
  const courtCenterLine = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 13.6), courtLineMat);
  courtCenterLine.rotation.x = -Math.PI / 2;
  courtCenterLine.position.set(58, 0.02, -39);
  world.add(courtBorderN, courtBorderS, courtCenterLine);

  const goalMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.4 });
  for (const gx of [47.4, 68.6]) {
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), goalMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(gx, 2.0, -39);
    world.add(crossbar);
    for (const gz of [-40.6, -37.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 8), goalMat);
      post.position.set(gx, 1.0, gz);
      world.add(post);
    }
  }

  // --- NORTH CAMPUS (PUERTA 5 → PUERTA 4): ESTADIO UNI, ADMISIÓN, FIGMM & FIA ---
  const admisionMat = createBrickPbrMaterial(0xb46d58, 3, 2);
  addFacultyBlock({
    x: -14,
    z: -68,
    w: 12,
    h: 7.0,
    d: 12,
    mat: admisionMat,
    title: 'ADMISIÓN UNI — OCAD',
    sub: 'Oficina Central de Admisión',
    signBg: '#741e1c',
    signFg: '#f8fafc',
  });

  const figmmMat = createSmoothConcretePbrMaterial(0xc8c5bc, 4, 2);
  addFacultyBlock({
    x: 42,
    z: -62,
    w: 18,
    h: 8.5,
    d: 15,
    mat: figmmMat,
    title: 'FIGMM — UNI',
    sub: 'Fac. Ing. Geológica, Minera y Metalúrgica',
  });

  const fiaMat = createStuccoPbrMaterial(0xdcd6c8, 3, 2);
  addFacultyBlock({
    x: 18,
    z: -18,
    w: 14,
    h: 7.5,
    d: 11,
    mat: fiaMat,
    title: 'FIA — ING. AMBIENTAL',
    sub: 'Facultad de Ingeniería Ambiental — UNI',
  });

  // --- ESTADIO UNI (x = 14, z = -78) WITH PBR GRASS, TRACK, STEPPED BLEACHERS, GOALS & FLOODLIGHTS ---
  const trackMat = createTrackPbrMaterial(0xb85234, 10, 8);
  const pitchMat = createGrassPbrMaterial(8, 5);
  const stadiumTrack = new THREE.Mesh(new THREE.BoxGeometry(34, 0.08, 22), trackMat);
  stadiumTrack.position.set(14, 0.04, -78);
  stadiumTrack.receiveShadow = true;
  const stadiumPitch = new THREE.Mesh(new THREE.BoxGeometry(26, 0.1, 15), pitchMat);
  stadiumPitch.position.set(14, 0.05, -78);
  stadiumPitch.receiveShadow = true;
  world.add(stadiumTrack, stadiumPitch);

  // Crisp white soccer field markings + center circle
  const pitchMarkY = 0.11;
  const mkLine = (w, d, x, z) => {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(w, d), courtLineMat);
    l.rotation.x = -Math.PI / 2;
    l.position.set(x, pitchMarkY, z);
    world.add(l);
  };
  mkLine(24.6, 0.16, 14, -85.0);
  mkLine(24.6, 0.16, 14, -71.0);
  mkLine(0.16, 14.0, 1.7, -78);
  mkLine(0.16, 14.0, 26.3, -78);
  mkLine(0.16, 14.0, 14, -78);
  const centerRing = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.48, 24), courtLineMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(14, pitchMarkY, -78);
  world.add(centerRing);

  // Stadium soccer goals
  for (const gx of [1.8, 26.2]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 8), goalMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(gx, 2.2, -78);
    world.add(bar);
    for (const gz of [-80.1, -75.9]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8), goalMat);
      p.position.set(gx, 1.1, gz);
      world.add(p);
    }
  }

  // 5-tier stepped concrete bleachers + blue metal canopy roof
  const standMat = createSmoothConcretePbrMaterial(0xc4c1b8, 6, 2);
  for (let tier = 0; tier < 5; tier++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(30, 0.72, 1.1), standMat);
    step.position.set(14, 0.36 + tier * 0.72, -89.6 - tier * 0.85);
    step.castShadow = true;
    step.receiveShadow = true;
    world.add(step);
  }
  const standBack = new THREE.Mesh(new THREE.BoxGeometry(30, 4.4, 0.5), standMat);
  standBack.position.set(14, 2.2, -93.6);
  const standCanopy = new THREE.Mesh(new THREE.BoxGeometry(30.6, 0.24, 5.2), stationMetalMat);
  standCanopy.position.set(14, 5.2, -91.4);
  const stadiumSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 1.4),
    new THREE.MeshBasicMaterial({ map: createPlaqueTexture('ESTADIO UNI', 'Puerta 5 · Atletismo y Fútbol', '#1e4631', '#facc15') })
  );
  stadiumSign.position.set(14, 5.9, -88.8);
  world.add(standBack, standCanopy, stadiumSign);
  addCollider(14, -91.6, 15.2, 2.6);

  // 4 Stadium Floodlight Towers
  for (const [fx, fz] of [[-2, -88], [30, -88], [-2, -68], [30, -68]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 9.5, 8), blackIron);
    pole.position.set(fx, 4.75, fz);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 0.4), corniceMat);
    head.position.set(fx, 9.5, fz);
    const pt = new THREE.PointLight(0xfff5d6, 0, 32, 1.3);
    pt.position.set(fx, 9.0, fz);
    world.add(pole, head, pt);
    nightLights.push(pt);
  }

  // Extra campus trees & benches around Puerta 4 Plaza, Biblioteca, Estadio & Comedor
  for (const [tx, tz] of [
    [-12, -24],
    [-12, -32],
    [4, -30],
    [4, -44],
    [-4, -84],
    [32, -74],
    [4, 30],
    [28, 34],
  ]) {
    placeNormalizedGltf(world, '/assets/models/sketchfab-tree-green/scene.gltf', {
      targetHeight: 5.2,
      position: [tx, 0, tz],
      rotationY: (tx + tz) * 0.3,
    });
  }
  for (const [bx, bz, ry] of [
    [-16, -24.5, 0],
    [6.5, -33, Math.PI / 2],
    [6.5, -41, Math.PI / 2],
    [6, 32, 0],
  ]) {
    placeNormalizedGltf(world, '/assets/models/polyhaven-painted_wooden_bench/painted_wooden_bench_1k.gltf', {
      targetLength: 2.0,
      position: [bx, 0, bz],
      rotationY: ry,
    });
  }

  // --- CERRO DE LA UNI (1K PBR Cliff Rock) ---
  const cerroMat = createRockPbrMaterial(5, 4);
  const cerroPeaks = [
    [94, 0, -45, 26, 26],
    [98, 0, -15, 32, 34],
    [96, 0, 18, 30, 30],
    [95, 0, 46, 25, 24],
    [114, 0, 0, 38, 42],
  ];
  for (const [cx, cy, cz, r, h] of cerroPeaks) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), cerroMat);
    peak.position.set(cx, cy + h / 2 - 2, cz);
    peak.rotation.y = cz * 0.13;
    world.add(peak);
  }

  // --- ANIMATED WALKING PEDESTRIANS (Campus Visitors & Students) ---
  const pedestrianRoutes = [
    { start: [-24, 30], end: [-24, 4], speed: 1.6, shirt: 0x2563eb, pants: 0x1e293b },
    { start: [-22, -26], end: [-22, -4], speed: 1.4, shirt: 0x741e1c, pants: 0x334155 },
    { start: [-19, 16], end: [-15, 2], speed: 1.3, shirt: 0xf8fafc, pants: 0x1e3a8a },
    { start: [24, -18], end: [36, -6], speed: 1.5, shirt: 0x0f766e, pants: 0x1f2937 },
    { start: [-25, 28], end: [-13, 28], speed: 1.2, shirt: 0xd97706, pants: 0x1e293b },
  ];

  const pedestrians = pedestrianRoutes.map((route, idx) => {
    const mesh = createPedestrian(route.shirt, route.pants);
    world.add(mesh);
    return { mesh, route, progress: (idx * 0.23) % 1, dir: 1 };
  });

  for (const uz of [-5, 0, 5]) {
    const uplight = new THREE.PointLight(0xffd79a, 0, 18, 1.4);
    uplight.position.set(-14.5, 2.2, uz);
    world.add(uplight);
    nightLights.push(uplight);
  }

  envController.registerNightLights((lampsOn) => {
    for (const light of nightLights) {
      light.intensity = lampsOn ? 20 : 0;
    }
    for (const mat of lampBulbs) {
      mat.emissiveIntensity = lampsOn ? 2.5 : 0.15;
    }
  });

  scene.add(world);

  let walkClock = 0;

  function update(delta) {
    walkClock += delta;

    // Animated Metropolitano northbound bus & avenue traffic
    busNorth.position.z -= delta * 10.5;
    if (busNorth.position.z < -98) busNorth.position.z = 62;

    for (const tc of trafficCars) {
      tc.mesh.position.z += delta * tc.speed;
      if (tc.mesh.position.z > 65) tc.mesh.position.z = -98;
    }

    // Animated pedestrians with leg/arm swing
    for (const p of pedestrians) {
      const dist = Math.hypot(
        p.route.end[0] - p.route.start[0],
        p.route.end[1] - p.route.start[1]
      );
      p.progress += (p.dir * p.route.speed * delta) / Math.max(dist, 1);
      if (p.progress >= 1) {
        p.progress = 1;
        p.dir = -1;
      } else if (p.progress <= 0) {
        p.progress = 0;
        p.dir = 1;
      }

      const px = THREE.MathUtils.lerp(p.route.start[0], p.route.end[0], p.progress);
      const pz = THREE.MathUtils.lerp(p.route.start[1], p.route.end[1], p.progress);
      p.mesh.position.set(px, 0, pz);

      const tx = p.dir > 0 ? p.route.end[0] : p.route.start[0];
      const tz = p.dir > 0 ? p.route.end[1] : p.route.start[1];
      p.mesh.lookAt(tx, 0, tz);

      const swing = Math.sin(walkClock * 7.5 + p.progress * 10) * 0.45;
      p.mesh.userData.leftLeg.rotation.x = swing;
      p.mesh.userData.rightLeg.rotation.x = -swing;
      p.mesh.userData.leftArm.rotation.x = -swing * 0.7;
      p.mesh.userData.rightArm.rotation.x = swing * 0.7;
    }
  }

  return { world, update };
}
