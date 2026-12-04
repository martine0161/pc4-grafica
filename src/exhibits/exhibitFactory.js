import * as THREE from 'three';
import {
  createArtworkTexture,
  createChancayJarTexture,
  createPlaqueTexture,
} from '../graphics/textures.js';
import { EXHIBITS } from './exhibitData.js';

function addBoxCollider(colliders, x, z, halfW, halfD) {
  colliders.push(
    new THREE.Box2(
      new THREE.Vector2(x - halfW, z - halfD),
      new THREE.Vector2(x + halfW, z + halfD)
    )
  );
}

function tagInteractive(root, exhibit) {
  root.traverse((child) => {
    if (child.isMesh) {
      child.userData.exhibit = exhibit;
    }
  });
}

export function createArtworkTextureStyle(styleKey) {
  return createArtworkTexture(styleKey);
}

function createPaintingExhibit(exhibit) {
  const group = new THREE.Group();
  group.position.set(...exhibit.position);
  group.rotation.y = exhibit.rotationY;

  const isTall =
    exhibit.styleKey === 'trabajador' ||
    exhibit.styleKey === 'procesion' ||
    exhibit.styleKey === 'bacaflor';
  const w = isTall ? 1.9 : 2.2;
  const h = isTall ? 2.25 : 1.65;

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.45, metalness: 0.2 })
  );
  frame.castShadow = true;
  group.add(frame);

  const canvas = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: createArtworkTexture(exhibit.styleKey), roughness: 0.55 })
  );
  canvas.position.z = 0.045;
  group.add(canvas);

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.32),
    new THREE.MeshBasicMaterial({ map: createPlaqueTexture(exhibit.title, exhibit.category) })
  );
  plaque.position.set(0, -(h / 2 + 0.32), 0.02);
  group.add(plaque);

  tagInteractive(group, exhibit);
  return group;
}

function createPedestalBase(title, subtitle, wide = false) {
  const group = new THREE.Group();
  const pw = wide ? 2.1 : 1.05;
  const pd = wide ? 1.3 : 1.05;

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(pw, 1.0, pd),
    new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.5 })
  );
  plinth.position.y = 0.5;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.3),
    new THREE.MeshBasicMaterial({ map: createPlaqueTexture(title, subtitle) })
  );
  plaque.position.set(0, 0.56, pd / 2 + 0.008);
  group.add(plaque);

  return group;
}

function createGlassCase(wide = false, themeLabel = '') {
  const group = new THREE.Group();
  const gw = wide ? 1.95 : 0.92;
  const gh = 0.98;
  const gd = wide ? 1.15 : 0.92;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    transparent: true,
    opacity: 0.2,
    roughness: 0.08,
    metalness: 0.08,
    depthWrite: false,
  });
  const box = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), glassMat);
  box.position.y = 1.0 + gh / 2;
  group.add(box);

  // Thin metallic corner edges so glass vitrine is clearly visible
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(gw, gh, gd)),
    new THREE.LineBasicMaterial({ color: 0x8b929c })
  );
  edges.position.y = 1.0 + gh / 2;
  group.add(edges);

  if (themeLabel) {
    const header = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.22),
      new THREE.MeshBasicMaterial({
        map: createPlaqueTexture(themeLabel, '', '#e9e6df', '#2c2925'),
      })
    );
    header.position.set(gw / 2 - 0.5, 1.0 + gh - 0.14, gd / 2 + 0.008);
    group.add(header);
  }

  return group;
}

function createCeramicMesh(ceramicType) {
  if (ceramicType === 'cuchimilco') {
    const g = new THREE.Group();
    const clay = new THREE.MeshStandardMaterial({ color: 0x524842, roughness: 0.65 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.4, 0.16), clay);
    body.position.y = 0.3;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.16), cream);
    head.position.y = 0.6;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.16, 12), clay);
    crown.position.y = 0.76;

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.09), clay);
      arm.position.set(side * 0.22, 0.42, 0);
      arm.rotation.z = side * 0.45;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.1), clay);
      leg.position.set(side * 0.08, 0.08, 0);
      g.add(arm, leg);
    }
    g.add(body, head, crown);
    return g;
  }

  let points;
  let material;

  if (ceramicType === 'moche') {
    material = new THREE.MeshStandardMaterial({ color: 0xb45c3c, roughness: 0.42, metalness: 0.1 });
    points = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.15, 0.02),
      new THREE.Vector2(0.24, 0.16),
      new THREE.Vector2(0.22, 0.32),
      new THREE.Vector2(0.08, 0.44),
      new THREE.Vector2(0.09, 0.58),
    ];
  } else if (ceramicType === 'chimu') {
    material = new THREE.MeshStandardMaterial({ color: 0x26282e, roughness: 0.22, metalness: 0.18 });
    points = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.14, 0.03),
      new THREE.Vector2(0.24, 0.19),
      new THREE.Vector2(0.17, 0.34),
      new THREE.Vector2(0.06, 0.46),
      new THREE.Vector2(0.08, 0.58),
    ];
  } else {
    material = new THREE.MeshStandardMaterial({
      map: createChancayJarTexture(),
      roughness: 0.55,
      metalness: 0.08,
    });
    points = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.14, 0.02),
      new THREE.Vector2(0.28, 0.24),
      new THREE.Vector2(0.24, 0.44),
      new THREE.Vector2(0.11, 0.56),
      new THREE.Vector2(0.14, 0.68),
    ];
  }

  const vessel = new THREE.Mesh(new THREE.LatheGeometry(points, 28), material);
  vessel.castShadow = true;

  if (ceramicType === 'moche' || ceramicType === 'chimu') {
    const group = new THREE.Group();
    group.add(vessel);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 10, 24, Math.PI), material);
    handle.position.y = 0.44;
    group.add(handle);
    return group;
  }

  return vessel;
}

function createInstrumentMesh(modelType) {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xcfa446, metalness: 0.85, roughness: 0.25 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.55 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x1e1d20, roughness: 0.7 });

  if (modelType === 'historic_table') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.9), darkWood);
    top.position.y = 0.86;
    top.castShadow = true;
    group.add(top);

    for (const lx of [-1.6, 1.6]) {
      for (const lz of [-0.75, 0.75]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.84, 0.16), darkWood);
        leg.position.set(lx, 0.42, lz);
        group.add(leg);
      }
    }

    for (const cx of [-1.2, 0, 1.2]) {
      for (const cz of [-1.25, 1.25]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.48), leather);
        seat.position.set(cx, 0.48, cz);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.08), leather);
        back.position.set(cx, 0.84, cz + (cz > 0 ? 0.2 : -0.2));
        group.add(seat, back);
      }
    }

    const paperMat = new THREE.MeshBasicMaterial({ color: 0xe8e2d0 });
    for (const px of [-1.2, -0.5, 0.2]) {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), paperMat);
      sheet.rotation.x = -Math.PI / 2;
      sheet.position.set(px, 0.94, 0.35);
      group.add(sheet);
    }

    const compass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 20), brass);
    compass.position.set(0.65, 1.01, -0.2);
    const typewriter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.42), leather);
    typewriter.position.set(1.25, 1.07, -0.15);
    group.add(compass, typewriter);
    return group;
  }

  if (modelType === 'bookshelf') {
    // Open-frame revolving wooden bookcase (Photo 6)
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.8), darkWood);
    base.position.y = 0.08;
    const topCap = base.clone();
    topCap.position.y = 1.48;
    group.add(base, topCap);

    for (const px of [-0.36, 0.36]) {
      for (const pz of [-0.36, 0.36]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.4, 0.05), darkWood);
        post.position.set(px, 0.78, pz);
        group.add(post);
      }
    }

    const bookColors = [0x8c2323, 0x2a5c3a, 0x5c3a21, 0xa83232, 0x2f3b52];
    for (let shelf = 0; shelf < 3; shelf++) {
      const sy = 0.28 + shelf * 0.4;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.04, 0.74), darkWood);
      plank.position.y = sy;
      group.add(plank);
      for (let b = 0; b < 4; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.08, 0.22),
          new THREE.MeshStandardMaterial({
            color: bookColors[(shelf + b) % bookColors.length],
            roughness: 0.6,
          })
        );
        book.position.set(-0.14 + b * 0.09, sy + 0.07, 0.14);
        group.add(book);
      }
    }
    return group;
  }

  if (modelType === 'monument' || modelType === 'oil_monument') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.2, 20), darkWood);
    base.position.y = 0.1;
    const pillar = new THREE.Mesh(
      modelType === 'oil_monument'
        ? new THREE.CylinderGeometry(0.08, 0.26, 0.7, 4)
        : new THREE.CylinderGeometry(0.14, 0.16, 0.46, 20),
      brass
    );
    pillar.position.y = 0.45;
    const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), brass);
    globe.position.y = 0.8;
    group.add(base, pillar, globe);
    return group;
  }

  if (modelType === 'plaque_stand') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 12), brass);
    post.position.y = 0.55;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.06), darkWood);
    board.position.y = 1.15;
    board.rotation.x = -0.35;
    group.add(post, board);
    return group;
  }

  if (modelType === 'theodolite') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 16), darkWood);
    base.position.y = 0.04;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.34, 16), brass);
    col.position.y = 0.25;
    const dial = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 10, 24), brass);
    dial.position.y = 0.45;
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.44, 16), brass);
    scope.rotation.z = Math.PI / 2.3;
    scope.position.y = 0.48;
    group.add(base, col, dial, scope);
    return group;
  }

  if (modelType === 'minerals') {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.56), darkWood);
    tray.position.y = 0.025;
    group.add(tray);

    const mineralConfigs = [
      { pos: [-0.16, 0.14, 0.08], scale: 0.14, color: 0xd4af37, metalness: 0.9, roughness: 0.2 },
      { pos: [0.15, 0.16, -0.05], scale: 0.16, color: 0xa7d8f0, metalness: 0.15, roughness: 0.15 },
      { pos: [0.0, 0.18, 0.12], scale: 0.15, color: 0x3f8f6b, metalness: 0.25, roughness: 0.35 },
      { pos: [-0.02, 0.12, -0.14], scale: 0.12, color: 0x8b4536, metalness: 0.45, roughness: 0.4 },
    ];
    for (const m of mineralConfigs) {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(m.scale, 0),
        new THREE.MeshStandardMaterial({ color: m.color, metalness: m.metalness, roughness: m.roughness })
      );
      rock.position.set(...m.pos);
      rock.rotation.set(m.pos[0] * 3, m.pos[2] * 4, 0.4);
      group.add(rock);
    }
    return group;
  }

  // Scale
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.34), darkWood);
  board.position.y = 0.03;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.45, 14), brass);
  post.position.y = 0.28;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 0.025), brass);
  beam.position.y = 0.48;
  for (const side of [-0.24, 0.24]) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.02, 20), brass);
    pan.position.set(side, 0.22, 0);
    group.add(pan);
  }
  group.add(board, post, beam);
  return group;
}

export function buildExhibits(scene, colliders) {
  const interactiveObjects = [];
  const animatedMeshes = [];

  for (const exhibit of EXHIBITS) {
    if (exhibit.kind === 'painting') {
      const painting = createPaintingExhibit(exhibit);
      scene.add(painting);
      interactiveObjects.push(painting);
      continue;
    }

    if (exhibit.kind === 'landmark') {
      const stand = createInstrumentMesh(exhibit.modelType);
      stand.position.set(...exhibit.position);
      stand.rotation.y = exhibit.rotationY;
      tagInteractive(stand, exhibit);
      scene.add(stand);
      interactiveObjects.push(stand);
      addBoxCollider(colliders, exhibit.position[0], exhibit.position[2], 0.7, 0.7);
      continue;
    }

    if (exhibit.modelType === 'historic_table' || exhibit.modelType === 'bookshelf') {
      const mesh = createInstrumentMesh(exhibit.modelType);
      mesh.position.set(...exhibit.position);
      mesh.rotation.y = exhibit.rotationY;
      tagInteractive(mesh, exhibit);
      scene.add(mesh);
      interactiveObjects.push(mesh);
      if (exhibit.modelType === 'historic_table') {
        addBoxCollider(colliders, exhibit.position[0], exhibit.position[2], 1.5, 2.3);
      } else {
        addBoxCollider(colliders, exhibit.position[0], exhibit.position[2], 0.65, 0.65);
      }
      continue;
    }

    const isWide = exhibit.kind === 'ceramic' && exhibit.position[2] < 0;
    const pedestal = createPedestalBase(exhibit.title, exhibit.category, isWide);
    pedestal.position.set(...exhibit.position);
    pedestal.rotation.y = exhibit.rotationY;

    const specimen =
      exhibit.kind === 'ceramic'
        ? createCeramicMesh(exhibit.ceramicType)
        : createInstrumentMesh(exhibit.modelType);

    specimen.position.y = 1.03;
    pedestal.add(specimen);
    animatedMeshes.push(specimen);

    // Add companion vessels inside wide archaeology vitrines (Photo 2 & 7)
    if (isWide) {
      const companionLeft = createCeramicMesh(exhibit.ceramicType === 'chancay' ? 'chimu' : 'moche');
      companionLeft.scale.setScalar(0.7);
      companionLeft.position.set(-0.62, 1.03, 0.1);
      const companionRight = createCeramicMesh('chimu');
      companionRight.scale.setScalar(0.65);
      companionRight.position.set(0.62, 1.03, -0.08);
      pedestal.add(companionLeft, companionRight);
    }

    const themeMap = {
      'arq-fertilidad': 'Fertilidad',
      'arq-flora': 'Flora',
      'arq-aves': 'Aves y Mamíferos',
    };
    pedestal.add(createGlassCase(isWide, themeMap[exhibit.id] || ''));

    const spot = new THREE.SpotLight(0xfff0d4, 12, 8, Math.PI / 5, 0.45, 1.2);
    spot.position.set(exhibit.position[0], exhibit.position[1] + 4.4, exhibit.position[2]);
    spot.target.position.set(exhibit.position[0], exhibit.position[1] + 1.3, exhibit.position[2]);
    scene.add(spot, spot.target);

    tagInteractive(pedestal, exhibit);
    scene.add(pedestal);
    interactiveObjects.push(pedestal);
    addBoxCollider(colliders, exhibit.position[0], exhibit.position[2], isWide ? 1.2 : 0.75, 0.85);
  }

  return { interactiveObjects, animatedMeshes };
}

export function createExhibitPreviewMesh(exhibit) {
  if (exhibit.kind === 'painting') {
    const group = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.36, 1.78, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.45 })
    );
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(2.14, 1.56),
      new THREE.MeshStandardMaterial({ map: createArtworkTexture(exhibit.styleKey), roughness: 0.5 })
    );
    canvas.position.z = 0.045;
    group.add(frame, canvas);
    return group;
  }

  const specimen =
    exhibit.kind === 'ceramic'
      ? createCeramicMesh(exhibit.ceramicType)
      : createInstrumentMesh(exhibit.modelType);

  const scale = exhibit.modelType === 'historic_table' ? 0.55 : 2.1;
  specimen.scale.setScalar(scale);
  specimen.position.y = exhibit.modelType === 'historic_table' ? -0.4 : -0.7;
  return specimen;
}
