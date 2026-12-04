import * as THREE from 'three';
import {
  createCarpetTexture,
  createInfoPanelTexture,
  createPlaqueTexture,
  createPolishedConcreteTexture,
  createPreColumbianFriezeTexture,
  createStuccoPbrMaterial,
  createVintagePhotoTexture,
  createWoodPbrMaterial,
} from '../graphics/textures.js';
import { placeNormalizedGltf } from '../graphics/modelLoader.js';

export const FLOOR_Y = 0.9;

/**
 * Builds the 3 interconnected galleries inside the Pabellón Central (at y = 0.9m):
 * 1. Pinacoteca UNI (polished concrete + track lighting rails)
 * 2. Sala de Arqueología (tall grid windows + pre-Columbian friezes)
 * 3. Sala Histórica Eduardo de Habich (navy blue carpet + vintage photo)
 */
export function buildMuseumInterior(scene, colliders) {
  const interior = new THREE.Group();

  const minX = -9.8;
  const maxX = 17.5;
  const minZ = -13.5;
  const maxZ = 13.5;
  const height = 5.0; // relative to FLOOR_Y (ceiling at y = 5.9)

  const addCollider = (x1, z1, x2, z2) => {
    colliders.push(
      new THREE.Box2(
        new THREE.Vector2(Math.min(x1, x2), Math.min(z1, z2)),
        new THREE.Vector2(Math.max(x1, x2), Math.max(z1, z2))
      )
    );
  };

  // --- FLOORS ---
  const concreteMat = new THREE.MeshStandardMaterial({
    map: createPolishedConcreteTexture(),
    roughness: 0.35,
    metalness: 0.12,
  });

  // Main concrete floor covering Pinacoteca & Arqueología
  const concreteFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(maxX - minX, maxZ - minZ),
    concreteMat
  );
  concreteFloor.rotation.x = -Math.PI / 2;
  concreteFloor.position.set((minX + maxX) / 2, FLOOR_Y + 0.01, (minZ + maxZ) / 2);
  concreteFloor.receiveShadow = true;
  interior.add(concreteFloor);

  // Navy blue carpet in Sala Histórica Eduardo de Habich (x = 2.0..17.5, z = -2.0..13.5)
  const carpetMat = new THREE.MeshStandardMaterial({
    map: createCarpetTexture(),
    roughness: 0.88,
  });
  const carpetFloor = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 15.4), carpetMat);
  carpetFloor.rotation.x = -Math.PI / 2;
  carpetFloor.position.set(9.75, FLOOR_Y + 0.02, 5.75);
  carpetFloor.receiveShadow = true;
  interior.add(carpetFloor);

  // Ceiling
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(maxX - minX, maxZ - minZ),
    new THREE.MeshStandardMaterial({ color: 0xefefef, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set((minX + maxX) / 2, FLOOR_Y + height, (minZ + maxZ) / 2);
  interior.add(ceiling);

  // --- OUTER GALLERY WALLS (1K PBR Stucco) ---
  const wallMat = createStuccoPbrMaterial(0xf5f3ee, 5, 2);

  const addWall = (w, h, x, z, ry) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), wallMat);
    wall.position.set(x, FLOOR_Y + h / 2, z);
    wall.rotation.y = ry;
    wall.receiveShadow = true;
    interior.add(wall);
  };

  // North, East, South outer walls
  addWall(maxX - minX, height, (minX + maxX) / 2, minZ, 0);
  addWall(maxZ - minZ, height, maxX, (minZ + maxZ) / 2, Math.PI / 2);
  addWall(maxX - minX, height, (minX + maxX) / 2, maxZ, 0);

  // West wall with 4.4m doorway at z = -2.2..+2.2
  addWall(11.3, height, minX, -7.85, Math.PI / 2);
  addWall(11.3, height, minX, 7.85, Math.PI / 2);

  // Outer wall colliders
  addCollider(minX - 0.4, minZ - 0.4, maxX + 0.4, minZ + 0.3); // North
  addCollider(maxX - 0.3, minZ - 0.4, maxX + 0.4, maxZ + 0.4); // East
  addCollider(minX - 0.4, maxZ - 0.3, maxX + 0.4, maxZ + 0.4); // South
  addCollider(minX - 0.4, minZ, minX + 0.3, -2.3); // West-North
  addCollider(minX - 0.4, 2.3, minX + 0.3, maxZ); // West-South

  // --- INTERNAL PARTITION WALLS WITH ARCHWAYS ---
  // Partition between Arqueología (z < -2.0) and Pinacoteca/Habich (z > -2.0)
  // Leave wide openings at x = -5.5..-1.5 (to Pinacoteca) and x = 7.5..11.5 (to Sala Habich)
  addWall(4.3, height, -7.65, -2.0, 0);
  addCollider(-9.8, -2.2, -5.5, -1.8);

  addWall(9.0, height, 3.0, -2.0, 0);
  addCollider(-1.5, -2.2, 7.5, -1.8);

  addWall(6.0, height, 14.5, -2.0, 0);
  addCollider(11.5, -2.2, 17.5, -1.8);

  // Partition between Pinacoteca (x < 2.0) and Sala Habich (x > 2.0), with doorway at z = 3.5..7.5
  addWall(5.5, height, 2.0, 0.75, Math.PI / 2);
  addCollider(1.8, -2.0, 2.2, 3.5);

  addWall(6.0, height, 2.0, 10.5, Math.PI / 2);
  addCollider(1.8, 7.5, 2.2, 13.5);

  // --- AUTOMATIC SLIDING GLASS DOORS AT MUSEUM ENTRANCE (x = -9.95, z = 0) ---
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xaad8f0,
    transparent: true,
    opacity: 0.35,
    roughness: 0.1,
  });
  const doorFrameMat = new THREE.MeshStandardMaterial({
    color: 0x222630,
    metalness: 0.7,
    roughness: 0.3,
  });

  const makeDoor = () => {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.6, 2.15), doorGlassMat);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.2), doorFrameMat);
    frame.position.y = 1.8;
    g.add(glass, frame);
    return g;
  };
  const doorNorth = makeDoor();
  doorNorth.position.set(-9.95, FLOOR_Y + 1.8, -1.1);
  const doorSouth = makeDoor();
  doorSouth.position.set(-9.95, FLOOR_Y + 1.8, 1.1);
  interior.add(doorNorth, doorSouth);

  // --- TRACK LIGHTING RAILS & SPOTLIGHT FIXTURES ---
  const railMat = new THREE.MeshStandardMaterial({ color: 0xc2c6cc, metalness: 0.6, roughness: 0.4 });
  const spotBodyMat = new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.7, roughness: 0.35 });
  for (const rz of [-8, -4.5, 2.5, 8.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(24, 0.06, 0.08), railMat);
    rail.position.set(3.5, FLOOR_Y + height - 0.35, rz);
    interior.add(rail);

    for (const sx of [-6, 0, 6, 12]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10), spotBodyMat);
      can.position.set(sx, FLOOR_Y + height - 0.48, rz);
      interior.add(can);
    }
  }

  // --- MUSEUM GALLERY BENCHES (1K PBR Wood) ---
  const benchWood = createWoodPbrMaterial(0x7c5338, 2, 1);
  const benchLeather = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.7 });
  const addGalleryBench = (x, z, ry = 0) => {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.7), benchLeather);
    seat.position.y = 0.46;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.62), benchWood);
    legL.position.set(-0.9, 0.21, 0);
    const legR = legL.clone();
    legR.position.x = 0.9;
    g.add(seat, legL, legR);
    g.position.set(x, FLOOR_Y, z);
    g.rotation.y = ry;
    interior.add(g);
    addCollider(x - 1.1, z - 0.45, x + 1.1, z + 0.45);
  };
  addGalleryBench(-4.2, 10.5, 0);
  addGalleryBench(3.2, -5.2, 0);

  // --- GLTF MUSEUM PROPS (Bust, Ceramic Vases, Potted Plant) ---
  const pedestalMat = createStuccoPbrMaterial(0xeae6dc, 1, 1);
  const addGltfPedestal = (x, z, modelUrl, targetHeight, rotationY = 0) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.0, 0.85), pedestalMat);
    base.position.set(x, FLOOR_Y + 0.5, z);
    base.castShadow = true;
    base.receiveShadow = true;
    interior.add(base);
    placeNormalizedGltf(interior, modelUrl, {
      targetHeight,
      position: [x, FLOOR_Y + 1.0, z],
      rotationY,
    });
    addCollider(x - 0.5, z - 0.5, x + 0.5, z + 0.5);
  };

  addGltfPedestal(
    -5.8,
    5.0,
    '/assets/models/polyhaven-marble_bust_01/marble_bust_01_1k.gltf',
    0.85,
    Math.PI / 2
  );
  addGltfPedestal(
    -7.8,
    -11.2,
    '/assets/models/polyhaven-antique_ceramic_vase_01/antique_ceramic_vase_01_1k.gltf',
    0.65,
    0.4
  );
  addGltfPedestal(
    -4.8,
    -11.2,
    '/assets/models/polyhaven-ceramic_vase_02/ceramic_vase_02_1k.gltf',
    0.58,
    -0.3
  );
  placeNormalizedGltf(
    interior,
    '/assets/models/polyhaven-potted_plant_04/potted_plant_04_1k.gltf',
    {
      targetHeight: 0.95,
      position: [-8.6, FLOOR_Y, 2.2],
    }
  );

  // --- INFORMATIONAL WALL PANELS (Archaeology & UNI Timeline) ---
  const archPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 2.15),
    new THREE.MeshBasicMaterial({
      map: createInfoPanelTexture('CERÁMICA PREHISPÁNICA', [
        '• Culturas: Chancay, Chimú,',
        '  Moche, Huaura y Recuay.',
        '• Temáticas: Fertilidad,',
        '  Flora y Fauna ancestral.',
        '• Piezas declaradas',
        '  Patrimonio Cultural de la',
        '  Nación.',
      ]),
    })
  );
  archPanel.position.set(-9.62, FLOOR_Y + 2.2, -7.8);
  archPanel.rotation.y = Math.PI / 2;
  interior.add(archPanel);

  const timelinePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.5),
    new THREE.MeshBasicMaterial({
      map: createInfoPanelTexture(
        'HISTORIA UNI (1876 – 2026)',
        [
          '1876 · Fundación Escuela de',
          '       Ingenieros (Habich)',
          '1945 · Pabellón Central',
          '       Art Déco (Haaker Fort)',
          '1955 · Categoría de',
          '       Universidad (UNI)',
          '2016 · Inauguración del',
          '       Museo Eduardo de Habich',
        ],
        '#1b263b',
        '#f8fafc'
      ),
    })
  );
  timelinePanel.position.set(9.8, FLOOR_Y + 2.3, 13.34);
  timelinePanel.rotation.y = Math.PI;
  interior.add(timelinePanel);

  // --- TALL GRID WINDOWS IN ARCHAEOLOGY ROOM (North Wall, Photo 2 & 7) ---
  const windowFrameMat = new THREE.MeshStandardMaterial({ color: 0xd9d7d0, roughness: 0.5 });
  const windowGlassMat = new THREE.MeshBasicMaterial({ color: 0xeaf4ff });
  for (const wx of [-5.5, 0.5, 6.5, 12.5]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), windowGlassMat);
    pane.position.set(wx, FLOOR_Y + 2.9, minZ + 0.15);
    interior.add(pane);

    // Grid mullions
    for (let m = -1.1; m <= 1.2; m += 1.1) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.4, 0.05), windowFrameMat);
      vBar.position.set(wx + m, FLOOR_Y + 2.9, minZ + 0.17);
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.05), windowFrameMat);
      hBar.position.set(wx, FLOOR_Y + 2.9 + m, minZ + 0.17);
      interior.add(vBar, hBar);
    }
  }

  // Pre-Columbian wall friezes (Photo 7)
  const friezeTex = createPreColumbianFriezeTexture();
  for (const fx of [-2.5, 9.5]) {
    const frieze = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.05),
      new THREE.MeshBasicMaterial({ map: friezeTex })
    );
    frieze.position.set(fx, FLOOR_Y + 1.5, minZ + 0.16);
    interior.add(frieze);
  }

  // Framed vintage group photo in Sala Eduardo de Habich (Photo 3)
  const vintagePhoto = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 1.95),
    new THREE.MeshBasicMaterial({ map: createVintagePhotoTexture() })
  );
  vintagePhoto.position.set(maxX - 0.175, FLOOR_Y + 2.6, 5.5);
  vintagePhoto.rotation.y = -Math.PI / 2;
  const photoFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.15, 3.8),
    new THREE.MeshStandardMaterial({ color: 0x741e1c, roughness: 0.45 })
  );
  photoFrame.position.set(maxX - 0.12, FLOOR_Y + 2.6, 5.5);
  interior.add(vintagePhoto, photoFrame);

  // Room signage above archways
  const addSign = (title, sub, x, y, z, ry) => {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.85),
      new THREE.MeshBasicMaterial({ map: createPlaqueTexture(title, sub) })
    );
    s.position.set(x, y, z);
    s.rotation.y = ry;
    interior.add(s);
  };

  addSign('PINACOTECA UNI', 'Arte Peruano Siglos XIX–XX', -3.8, FLOOR_Y + 4.1, 13.34, Math.PI);
  addSign('SALA DE ARQUEOLOGÍA', 'Cerámica Prehispánica — Patrimonio UNI', -3.5, FLOOR_Y + 4.0, -1.84, 0);
  addSign('SALA EDUARDO DE HABICH', 'Instrumentos y Archivo Histórico', 2.16, FLOOR_Y + 4.0, 5.5, Math.PI / 2);

  // Interior gallery lighting
  const lightPositions = [
    [-4, FLOOR_Y + 4.3, 6],
    [-4, FLOOR_Y + 4.3, -8],
    [4, FLOOR_Y + 4.3, -8],
    [12, FLOOR_Y + 4.3, -8],
    [10, FLOOR_Y + 4.3, 5],
  ];
  for (const [lx, ly, lz] of lightPositions) {
    const pt = new THREE.PointLight(0xfff4e0, 14, 18, 1.3);
    pt.position.set(lx, ly, lz);
    interior.add(pt);
  }

  scene.add(interior);

  let doorOpen = 0;
  function update(delta, playerPos) {
    const dist = Math.hypot(playerPos.x - -9.95, playerPos.z);
    const target = dist < 5.0 ? 1 : 0;
    doorOpen += (target - doorOpen) * Math.min(1, delta * 5);
    doorNorth.position.z = -1.1 - doorOpen * 1.9;
    doorSouth.position.z = 1.1 + doorOpen * 1.9;
  }

  return { interior, update };
}
