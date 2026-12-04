import * as THREE from 'three';
import { createPlaqueTexture, createWoodPbrMaterial } from '../graphics/textures.js';

const UNI_BOOKS = [
  { title: 'Cálculo y Mecánica — E. de Habich', color: 0x741e1c },
  { title: 'Arquitectura Moderna Peruana — FAUA', color: 0x1e3a8a },
  { title: 'Mineralogía Andina — FIGMM UNI', color: 0x166534 },
];

const DESK_POS = { x: 12.6, z: -35.6 };

/**
 * Adds a reception desk and librarian inside Biblioteca Central UNI (BCUNI)
 * allowing the player to borrow and return a holdable 3D book with [E].
 */
export function createLibraryLoan(scene, player, fpHands, playerAvatar, sfx, speakFn) {
  const group = new THREE.Group();
  const woodMat = createWoodPbrMaterial(0x8a5a36, 2, 1);
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdca580, roughness: 0.72 });
  const blazerMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x231812, roughness: 0.85 });

  // Reception desk
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 0.9), woodMat);
  counter.position.set(0, 0.52, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;

  // Desktop monitor + stack of books on counter
  const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.05), darkMat);
  monitor.position.set(-0.6, 1.24, -0.1);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), darkMat);
  stand.position.set(-0.6, 1.08, -0.1);
  const deskSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.36),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('PRÉSTAMO DE LIBROS', 'Presiona [E] · BCUNI', '#1e3a8a', '#facc15'),
    })
  );
  deskSign.position.set(0, 0.72, -0.46);
  deskSign.rotation.y = Math.PI;

  // Stack of loan books on the counter
  UNI_BOOKS.forEach((b, idx) => {
    const bm = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.05, 0.32),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.65 })
    );
    bm.position.set(0.65, 1.07 + idx * 0.052, 0.05);
    bm.rotation.y = idx * 0.14;
    group.add(bm);
  });

  // Librarian / Receptionist standing behind the desk (facing -Z toward the entrance)
  const librarian = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.24), blazerMat);
  torso.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
  head.position.y = 1.58;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
  hair.position.y = 1.6;
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.85, 0.2), darkMat);
  legs.position.y = 0.43;
  librarian.add(torso, head, hair, legs);
  librarian.position.set(0.1, 0, 0.65);

  group.add(counter, monitor, stand, deskSign, librarian);
  group.position.set(DESK_POS.x, 0.03, DESK_POS.z);
  scene.add(group);

  let heldBook = null;
  let nextBookIdx = 0;
  let idleClock = 0;

  function isNearDesk() {
    const pos = player.getBodyPosition();
    return Math.hypot(pos.x - DESK_POS.x, pos.z - DESK_POS.z) < 4.5;
  }

  function interact() {
    if (!isNearDesk()) return false;
    if (!heldBook) {
      heldBook = UNI_BOOKS[nextBookIdx % UNI_BOOKS.length];
      nextBookIdx++;
      fpHands.setHeldBook(heldBook);
      playerAvatar.setHeldBook(heldBook);
      sfx.playDiscover();
      if (speakFn) {
        speakFn(`Préstamo registrado: ${heldBook.title}. Puedes llevarlo y devolverlo aquí cuando termines.`);
      }
    } else {
      const returnedTitle = heldBook.title;
      heldBook = null;
      fpHands.setHeldBook(null);
      playerAvatar.setHeldBook(null);
      sfx.playClick();
      if (speakFn) {
        speakFn(`Gracias por devolver ${returnedTitle} a la Biblioteca Central de la UNI.`);
      }
    }
    return true;
  }

  function getPromptText() {
    if (isNearDesk()) {
      if (!heldBook) {
        const nextBook = UNI_BOOKS[nextBookIdx % UNI_BOOKS.length];
        return `📚 [E] Solicitar libro: "${nextBook.title}" (Recepción BCUNI)`;
      }
      return `📚 [E] Devolver libro: "${heldBook.title}" a la recepcionista`;
    }
    if (heldBook) {
      return `📖 Sosteniendo: ${heldBook.title} (Devuélvelo en Biblioteca Central)`;
    }
    return '';
  }

  function update(delta) {
    idleClock += delta;
    librarian.position.y = Math.sin(idleClock * 2.2) * 0.015;
  }

  return {
    canInteract: isNearDesk,
    interact,
    getPromptText,
    getHeldBook: () => heldBook,
    update,
  };
}
