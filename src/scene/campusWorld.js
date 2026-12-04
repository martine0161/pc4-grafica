import * as THREE from 'three';
import {
  createAsphaltPbrMaterial,
  createBrickPbrMaterial,
  createCobblestonePbrMaterial,
  createConcretePbrMaterial,
  createGrassPbrMaterial,
  createMalinowskiMuralTexture,
  createMetalPbrMaterial,
  createPlaqueTexture,
  createRockPbrMaterial,
  createStuccoPbrMaterial,
  createTilePbrMaterial,
  createWoodPbrMaterial,
} from '../graphics/textures.js';
import { placeNormalizedGltf } from '../graphics/modelLoader.js';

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
  const bridgeConcreteMat = createConcretePbrMaterial(0xc2c6cc, 4, 1);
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

  const stationRoof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 22.4), stationMetalMat);
  stationRoof.position.set(-38.0, 3.85, -22.0);
  stationRoof.castShadow = true;
  world.add(stationRoof);

  for (const sz of [-31, -24, -17, -12]) {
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
  stationSign.position.set(-35.25, 3.85, -18.0);
  stationSign.rotation.y = Math.PI / 2;
  const stationSignInner = stationSign.clone();
  stationSignInner.position.set(-38.0, 3.55, -22.8);
  stationSignInner.rotation.y = 0;
  world.add(stationSign, stationSignInner);

  // Turnstiles (molinetes) on station platform at z = -22.2 (with open center walkway)
  const turnstileMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 });
  for (const tx of [-39.6, -38.8, -37.2, -36.4]) {
    const gateBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.8), turnstileMat);
    gateBox.position.set(tx, 0.82, -22.2);
    world.add(gateBox);
  }

  // Station North Ramp (z: -24.0 -> -27.5, y: 0.35 -> 4.6) + Landing
  const stationRampLen = Math.hypot(3.5, 4.25);
  const stationRamp = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, stationRampLen), bridgeConcreteMat);
  stationRamp.position.set(-38.0, 2.38, -25.75);
  stationRamp.rotation.x = -Math.atan2(4.25, 3.5);
  stationRamp.castShadow = true;
  stationRamp.receiveShadow = true;
  world.add(stationRamp);

  const bridgeLanding = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 3.2), bridgeConcreteMat);
  bridgeLanding.position.set(-38.0, 4.46, -27.5);
  world.add(bridgeLanding);

  // --- PUENTE PEATONAL METROPOLITANO OVER AV. TÚPAC AMARU (z = -27.5, y = 4.6m) ---
  const bridgeSpan = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.32, 3.2), bridgeConcreteMat);
  bridgeSpan.position.set(-32.9, 4.44, -27.5);
  bridgeSpan.castShadow = true;
  bridgeSpan.receiveShadow = true;
  world.add(bridgeSpan);

  // Bridge East Ramp descending through Puerta 4 (x: -29.5 -> -25.5, y: 4.6 -> 0.0)
  const eastRampLen = Math.hypot(4.0, 4.6);
  const eastRamp = new THREE.Mesh(new THREE.BoxGeometry(eastRampLen, 0.28, 3.2), bridgeConcreteMat);
  eastRamp.position.set(-27.5, 2.2, -27.5);
  eastRamp.rotation.z = -Math.atan2(4.6, 4.0);
  eastRamp.castShadow = true;
  eastRamp.receiveShadow = true;
  world.add(eastRamp);

  // Bridge piers (clear of BRT lanes x = -33.5 and -42.5)
  for (const px of [-36.2, -29.5]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.5, 0.65), bridgeConcreteMat);
    pier.position.set(px, 2.25, -27.5);
    world.add(pier);
  }

  // Bridge glass/steel safety railings
  const railMetalMat = createMetalPbrMaterial(0x334155, 4, 1);
  for (const rz of [-29.05, -25.95]) {
    const spanRail = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.05, 0.08), glassBarrierMat);
    spanRail.position.set(-34.6, 5.1, rz);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.08, 0.12), railMetalMat);
    topBar.position.set(-34.6, 5.65, rz);
    world.add(spanRail, topBar);

    const eastRail = new THREE.Mesh(new THREE.BoxGeometry(eastRampLen, 1.0, 0.08), glassBarrierMat);
    eastRail.position.set(-27.5, 2.8, rz);
    eastRail.rotation.z = -Math.atan2(4.6, 4.0);
    world.add(eastRail);
  }

  const bridgeWelcomeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.85),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('PUENTE PEATONAL UNI', 'Ingreso Directo a Puerta N° 4', '#1e4631', '#facc15'),
    })
  );
  bridgeWelcomeSign.position.set(-29.5, 6.2, -27.5);
  bridgeWelcomeSign.rotation.y = -Math.PI / 2;
  world.add(bridgeWelcomeSign);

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
  addCollider(-32.5, -25.65, 7.2, 0.25); // South bridge railing
  addCollider(-31.5, -62.0, 3.8, 32.5);  // Avenue block north of bridge
  addCollider(-31.5, 12.0, 3.8, 37.5);   // Avenue block south of bridge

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

  // Textured Campus Sidewalk & Central Plaza (1K PBR Tiles)
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 146),
    createTilePbrMaterial(0xe5dfd3, 6, 48)
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-18.5, -0.01, -22);
  plaza.receiveShadow = true;
  world.add(plaza);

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

  // --- PERIMETER WALL & GATES (x = -27.2) ---
  const wallTerracotta = createStuccoPbrMaterial(0x8e4741, 6, 1);
  const blackIron = new THREE.MeshStandardMaterial({ color: 0x1c1f26, metalness: 0.75, roughness: 0.35 });

  const addPerimeterSegment = (zStart, zEnd, isGate = false) => {
    const len = Math.abs(zEnd - zStart);
    const zMid = (zStart + zEnd) / 2;
    if (isGate) {
      for (const pz of [zStart, zEnd]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.4, 0.7), wallTerracotta);
        pillar.position.set(-27.2, 1.7, pz);
        world.add(pillar);
        addCollider(-27.2, pz, 0.5, 0.5);
      }
      for (const pz of [zStart + 0.9, zEnd - 0.9]) {
        for (let b = -0.5; b <= 0.5; b += 0.25) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 6), blackIron);
          bar.position.set(-27.2, 1.4, pz + b);
          world.add(bar);
        }
      }
    } else {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.9, len), wallTerracotta);
      seg.position.set(-27.2, 1.45, zMid);
      seg.castShadow = true;
      world.add(seg);
      addCollider(-27.2, zMid, 0.4, len / 2);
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
    sign.position.set(-27.0, 3.9, z);
    sign.rotation.y = Math.PI / 2;
    world.add(sign);

    const signBack = sign.clone();
    signBack.rotation.y = -Math.PI / 2;
    signBack.position.x = -27.4;
    world.add(signBack);
  };
  addGateSign('PUERTA N° 5 — UNI', 'Estadio UNI · Admisión · Honorio Delgado', -78.5);
  addGateSign('PUERTA N° 4 — UNI', 'Puente Metropolitano · CEPS y Teatro', -27.5);
  addGateSign('PUERTA 4A — UNI', 'Acceso Pabellón Central y Museo', 2.0);
  addGateSign('PUERTA N° 3 — UNI', 'Av. Túpac Amaru · Ingreso Principal', 32.5);

  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.7, 2.4), wallTerracotta);
  booth.position.set(-25.5, 1.35, 36.2);
  const boothWin = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x22303c, metalness: 0.6, roughness: 0.2 })
  );
  boothWin.position.set(-26.72, 1.65, 36.2);
  boothWin.rotation.y = -Math.PI / 2;
  world.add(booth, boothWin);
  addCollider(-25.5, 36.2, 1.3, 1.3);

  // --- CEPS-UNI & GRAN TEATRO UNI & INFOUNI ---
  const cepsOchre = createStuccoPbrMaterial(0xc4ad77, 3, 3);
  const cepsGlass = new THREE.MeshStandardMaterial({ color: 0x2a3640, metalness: 0.6, roughness: 0.25 });
  const cepsMain = new THREE.Mesh(new THREE.BoxGeometry(12, 13.5, 13), cepsOchre);
  cepsMain.position.set(-18, 6.75, -40);
  cepsMain.castShadow = true;
  world.add(cepsMain);

  const cepsEntry = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, 5.2), wallTerracotta);
  cepsEntry.position.set(-24.05, 2.1, -36.5);
  world.add(cepsEntry);

  for (let floor = 0; floor < 3; floor++) {
    const wy = 4.2 + floor * 3.1;
    for (const wz of [-43.5, -40.5, -37.5]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.8), cepsGlass);
      win.position.set(-24.04, wy, wz);
      win.rotation.y = -Math.PI / 2;
      world.add(win);
    }
    for (const wx of [-21.5, -18.0, -14.5]) {
      const winS = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.8), cepsGlass);
      winS.position.set(wx, wy, -33.46);
      world.add(winS);
    }
  }

  const cepsTower = new THREE.Mesh(new THREE.BoxGeometry(6.0, 14, 7.5), cepsGlass);
  cepsTower.position.set(-18, 7, -49.5);
  const cepsSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.4),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('CEPS - UNI', 'Centro de Extensión y Proyección Social', '#b8a26d', '#1e2024'),
    })
  );
  cepsSign.position.set(-24.06, 11.4, -40);
  cepsSign.rotation.y = -Math.PI / 2;
  world.add(cepsTower, cepsSign);
  addCollider(-18, -43, 6.5, 11);

  const teatroMat = createConcretePbrMaterial(0xd5d0c5, 3, 2);
  const teatro = new THREE.Mesh(new THREE.BoxGeometry(13, 10.5, 14), teatroMat);
  teatro.position.set(-17, 5.25, -17.5);
  teatro.castShadow = true;
  const teatroCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.5, 10),
    new THREE.MeshStandardMaterial({ color: 0x741e1c, roughness: 0.5 })
  );
  teatroCanopy.position.set(-24.2, 3.8, -17.5);
  const teatroSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.4),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('GRAN TEATRO UNI', 'Centro Cultural de la UNI', '#741e1c', '#dfd7c2'),
    })
  );
  teatroSign.position.set(-23.55, 7.4, -17.5);
  teatroSign.rotation.y = -Math.PI / 2;
  world.add(teatro, teatroCanopy, teatroSign);
  addCollider(-17, -17.5, 6.8, 7.3);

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

  // --- FACULTIES FIQT & FIM WITH DISTINCT 1K PBR MATERIALS & WINDOWS ---
  const fiqtMat = createConcretePbrMaterial(0xcfd3d8, 4, 2);
  const fimMat = createBrickPbrMaterial(0xb87b64, 4, 2);

  const addFacultyBlock = ({ x, z, w, h, d, mat, title, sub, signBg = '#1f2937', signFg = '#c9a24d', faceWest = true }) => {
    const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    block.position.set(x, h / 2, z);
    block.castShadow = true;
    block.receiveShadow = true;
    world.add(block);

    const winX = faceWest ? x - w / 2 - 0.04 : x + w / 2 + 0.04;
    const winRot = faceWest ? -Math.PI / 2 : Math.PI / 2;
    for (let row = 0; row < 2; row++) {
      const wy = 2.6 + row * 2.8;
      for (let wz = z - d / 2 + 2.5; wz <= z + d / 2 - 2.5; wz += 3.2) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.6), cepsGlass);
        win.position.set(winX, wy, wz);
        win.rotation.y = winRot;
        world.add(win);
      }
    }

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 1.4),
      new THREE.MeshBasicMaterial({ map: createPlaqueTexture(title, sub, signBg, signFg) })
    );
    sign.position.set(faceWest ? x - w / 2 - 0.1 : x + w / 2 + 0.1, h - 1.6, z);
    sign.rotation.y = winRot;
    world.add(sign);
    addCollider(x, z, w / 2 + 0.2, d / 2 + 0.2);
  };

  addFacultyBlock({
    x: 57,
    z: -12,
    w: 18,
    h: 8.5,
    d: 22,
    mat: fiqtMat,
    title: 'FAC. ING. QUÍMICA Y TEXTIL',
    sub: 'FIQT — UNI',
  });
  addFacultyBlock({
    x: 57,
    z: 22,
    w: 18,
    h: 8.5,
    d: 22,
    mat: fimMat,
    title: 'FAC. ING. MECÁNICA / LAB 04',
    sub: 'FIM — UNI',
  });

  // --- EXPANDED UNI CAMPUS: BIBLIOTECA CENTRAL (BCUNI), COMEDOR, FAUA & POLIDEPORTIVO ---
  const bcuniMat = createConcretePbrMaterial(0xc5c2b8, 4, 2);
  addFacultyBlock({
    x: 18,
    z: -35,
    w: 16,
    h: 9.5,
    d: 14,
    mat: bcuniMat,
    title: 'BIBLIOTECA CENTRAL UNI',
    sub: 'BCUNI · Salas de Lectura e Investigación',
    signBg: '#1e3a8a',
    signFg: '#f8fafc',
  });

  const comedorMat = createBrickPbrMaterial(0xb9745e, 4, 2);
  addFacultyBlock({
    x: 16,
    z: 34,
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

  // Losa Deportiva / Polideportivo UNI (x = 46, z = -38)
  const courtFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 14),
    new THREE.MeshStandardMaterial({ color: 0x1d6f42, roughness: 0.85 })
  );
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.position.set(46, 0.01, -38);
  courtFloor.receiveShadow = true;
  world.add(courtFloor);

  const courtLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const courtBorderN = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 0.14), courtLineMat);
  courtBorderN.rotation.x = -Math.PI / 2;
  courtBorderN.position.set(46, 0.02, -44.8);
  const courtBorderS = courtBorderN.clone();
  courtBorderS.position.z = -31.2;
  const courtCenterLine = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 13.6), courtLineMat);
  courtCenterLine.rotation.x = -Math.PI / 2;
  courtCenterLine.position.set(46, 0.02, -38);
  world.add(courtBorderN, courtBorderS, courtCenterLine);

  const goalMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.4 });
  for (const gx of [35.4, 56.6]) {
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), goalMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(gx, 2.0, -38);
    world.add(crossbar);
    for (const gz of [-39.6, -36.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 8), goalMat);
      post.position.set(gx, 1.0, gz);
      world.add(post);
    }
  }

  // --- NORTH CAMPUS (PUERTA 5 → PUERTA 4): ESTADIO UNI, ADMISIÓN, FIGMM & FIA ---
  const admisionMat = createBrickPbrMaterial(0xb46d58, 3, 2, false);
  addFacultyBlock({
    x: -16,
    z: -64,
    w: 12,
    h: 7.0,
    d: 14,
    mat: admisionMat,
    title: 'ADMISIÓN UNI — OCAD',
    sub: 'Oficina Central de Admisión',
    signBg: '#741e1c',
    signFg: '#f8fafc',
  });

  const figmmMat = createConcretePbrMaterial(0xc8c5bc, 4, 2);
  addFacultyBlock({
    x: 36,
    z: -58,
    w: 18,
    h: 8.5,
    d: 16,
    mat: figmmMat,
    title: 'FIGMM — UNI',
    sub: 'Fac. Ing. Geológica, Minera y Metalúrgica',
  });

  const fiaMat = createStuccoPbrMaterial(0xdcd6c8, 3, 2);
  addFacultyBlock({
    x: 18,
    z: -19,
    w: 14,
    h: 7.5,
    d: 12,
    mat: fiaMat,
    title: 'FIA — ING. AMBIENTAL',
    sub: 'Facultad de Ingeniería Ambiental — UNI',
  });

  // Estadio UNI (x = 12, z = -76)
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 });
  const pitchMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.92 });
  const stadiumTrack = new THREE.Mesh(new THREE.BoxGeometry(32, 0.08, 22), trackMat);
  stadiumTrack.position.set(12, 0.04, -76);
  stadiumTrack.receiveShadow = true;
  const stadiumPitch = new THREE.Mesh(new THREE.BoxGeometry(24, 0.1, 15), pitchMat);
  stadiumPitch.position.set(12, 0.05, -76);
  stadiumPitch.receiveShadow = true;
  world.add(stadiumTrack, stadiumPitch);

  const standMat = createConcretePbrMaterial(0xb8b5ad, 4, 1);
  const stadiumStand = new THREE.Mesh(new THREE.BoxGeometry(28, 3.6, 4.5), standMat);
  stadiumStand.position.set(12, 1.8, -89.5);
  const stadiumSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.0, 1.4),
    new THREE.MeshBasicMaterial({ map: createPlaqueTexture('ESTADIO UNI', 'Puerta 5 · Atletismo y Fútbol', '#1e4631', '#facc15') })
  );
  stadiumSign.position.set(12, 4.4, -87.2);
  world.add(stadiumStand, stadiumSign);
  addCollider(12, -89.5, 14.2, 2.5);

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
