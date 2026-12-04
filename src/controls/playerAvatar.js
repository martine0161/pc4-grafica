import * as THREE from 'three';

/**
 * Animated UNI student avatar (guinda jacket, backpack, swinging limbs)
 * so the player sees themselves walking in 3rd-person mode (toggle with [V]).
 */
export function createPlayerAvatar(scene) {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe0ac88, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.85 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x741e1c, roughness: 0.65 }); // UNI guinda
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdfd7c2, roughness: 0.6 }); // UNI cream
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });

  // Head & hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), skinMat);
  head.position.y = 1.54;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.178, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.y = 1.56;

  // Torso (UNI guinda jacket with cream stripe) + backpack
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.24), jacketMat);
  torso.position.y = 1.1;
  torso.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.25), stripeMat);
  stripe.position.y = 1.16;
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.16), packMat);
  backpack.position.set(0, 1.12, 0.18);

  // Pivoted arms & legs for smooth walking animation
  const makeLimb = (w, h, d, mat, pivotY, offsetY, x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, pivotY, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.y = offsetY;
    mesh.castShadow = true;
    pivot.add(mesh);
    return pivot;
  };

  const leftArm = makeLimb(0.12, 0.5, 0.12, jacketMat, 1.34, -0.22, -0.29);
  const rightArm = makeLimb(0.12, 0.5, 0.12, jacketMat, 1.34, -0.22, 0.29);
  const leftLeg = makeLimb(0.15, 0.68, 0.16, jeansMat, 0.82, -0.34, -0.11);
  const rightLeg = makeLimb(0.15, 0.68, 0.16, jeansMat, 0.82, -0.34, 0.11);

  for (const leg of [leftLeg, rightLeg]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.24), shoeMat);
    shoe.position.set(0, -0.72, -0.04);
    leg.add(shoe);
  }

  root.add(head, hair, torso, stripe, backpack, leftArm, rightArm, leftLeg, rightLeg);
  scene.add(root);

  let walkPhase = 0;
  let heldBookMesh = null;

  function setHeldBook(bookSpec) {
    if (heldBookMesh) {
      rightArm.remove(heldBookMesh);
      heldBookMesh = null;
    }
    if (!bookSpec) return;
    const book = new THREE.Group();
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.05),
      new THREE.MeshStandardMaterial({ color: bookSpec.color, roughness: 0.6 })
    );
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.22, 0.042),
      new THREE.MeshStandardMaterial({ color: 0xf8f5ec, roughness: 0.85 })
    );
    pages.position.x = 0.012;
    book.add(cover, pages);
    book.position.set(0, -0.48, -0.1);
    rightArm.add(book);
    heldBookMesh = book;
  }

  function update(position, yaw, isMoving, isSprinting, delta, visible) {
    root.visible = visible;
    root.position.set(position.x, position.y, position.z);
    root.rotation.y = yaw;

    if (isMoving) {
      walkPhase += delta * (isSprinting ? 13 : 8.5);
      const swing = Math.sin(walkPhase) * (isSprinting ? 0.65 : 0.45);
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.8;
      rightArm.rotation.x = swing * 0.8;
      torso.position.y = 1.1 + Math.abs(Math.sin(walkPhase)) * 0.035;
    } else {
      leftLeg.rotation.x *= 0.8;
      rightLeg.rotation.x *= 0.8;
      leftArm.rotation.x *= 0.8;
      rightArm.rotation.x *= 0.8;
      torso.position.y = 1.1;
    }
  }

  return { root, update, setHeldBook };
}

/**
 * First-person animated hands (UNI guinda sleeves + hands) attached to the camera,
 * Minecraft-style, bobbing naturally while walking in 1st-person mode.
 */
export function createFirstPersonHands(camera, scene) {
  if (!camera.parent) {
    scene.add(camera);
  }

  const rig = new THREE.Group();
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x741e1c, roughness: 0.65 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xdfd7c2, roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe0ac88, roughness: 0.72 });

  const buildArm = (side) => {
    const arm = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.34), sleeveMat);
    sleeve.position.set(0, 0, 0.12);
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.116, 0.04), cuffMat);
    cuff.position.set(0, 0, -0.05);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.15), skinMat);
    hand.position.set(0, 0, -0.14);
    arm.add(sleeve, cuff, hand);
    arm.position.set(side * 0.34, -0.29, -0.44);
    arm.rotation.set(0.24, side * -0.16, side * 0.08);
    return arm;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  rig.add(leftArm, rightArm);
  camera.add(rig);

  let phase = 0;
  let heldBookMesh = null;

  function setHeldBook(bookSpec) {
    if (heldBookMesh) {
      rightArm.remove(heldBookMesh);
      heldBookMesh = null;
    }
    if (!bookSpec) return;
    const book = new THREE.Group();
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.25, 0.05),
      new THREE.MeshStandardMaterial({ color: bookSpec.color, roughness: 0.55 })
    );
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.23, 0.044),
      new THREE.MeshStandardMaterial({ color: 0xf8f5ec, roughness: 0.85 })
    );
    pages.position.x = 0.012;
    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.252, 0.054),
      new THREE.MeshStandardMaterial({ color: 0xc9a24d, roughness: 0.4, metalness: 0.3 })
    );
    spine.position.x = -0.09;
    book.add(cover, pages, spine);
    book.position.set(-0.04, 0.07, -0.2);
    book.rotation.set(-0.35, -0.45, 0.15);
    rightArm.add(book);
    heldBookMesh = book;
  }

  function update(isMoving, isSprinting, delta, visible) {
    rig.visible = visible;
    if (!visible) return;
    if (isMoving) {
      phase += delta * (isSprinting ? 12.5 : 8.5);
      const bobY = Math.sin(phase * 2) * 0.018;
      const swingZ = Math.sin(phase) * 0.045;
      leftArm.position.y = -0.29 + bobY;
      rightArm.position.y = -0.29 - bobY;
      leftArm.position.z = -0.44 + swingZ;
      rightArm.position.z = -0.44 - swingZ;
    } else {
      leftArm.position.y += (-0.29 - leftArm.position.y) * 0.2;
      rightArm.position.y += (-0.29 - rightArm.position.y) * 0.2;
      leftArm.position.z += (-0.44 - leftArm.position.z) * 0.2;
      rightArm.position.z += (-0.44 - rightArm.position.z) * 0.2;
    }
  }

  return { rig, update, setHeldBook };
}
