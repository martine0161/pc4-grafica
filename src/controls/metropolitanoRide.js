import * as THREE from 'three';
import { createPlaqueTexture } from '../graphics/textures.js';

const STATION_HONORIO_Z = -82.0;
const STATION_UNI_Z = -22.0;
const BUS_LANE_X = -33.6;

/**
 * Interactive Metropolitano BRT bus ride between Estación Honorio Delgado (Puerta 5)
 * and Estación UNI (Puerta 4). The player can board with [E], ride inside the cabin
 * looking out the windows, and disembark at the destination station.
 */
export function createMetropolitanoRide(scene, camera, player, sfx, onStatusChange) {
  const bus = new THREE.Group();

  // Exterior shell (lightweight, crisp Metropolitano yellow/navy livery with windows)
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.25 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.22,
    roughness: 0.1,
    side: THREE.DoubleSide,
  });

  // Floor & Roof
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 13.0), darkMetal);
  floor.position.y = 0.55;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.18, 13.0), yellowMat);
  roof.position.y = 3.15;

  // Lower side skirts (below windows)
  for (const sx of [-1.26, 1.26]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.05, 13.0), yellowMat);
    skirt.position.set(sx, 1.15, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 13.0), navyMat);
    stripe.position.set(sx, 1.45, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 13.0), yellowMat);
    upper.position.set(sx, 2.95, 0);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 1.15), glassMat);
    win.position.set(sx, 2.25, 0);
    win.rotation.y = Math.PI / 2;
    bus.add(skirt, stripe, upper, win);
  }

  // Front & Rear bulkheads + windshield
  const frontLower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 0.16), yellowMat);
  frontLower.position.set(0, 1.15, 6.45);
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.4), glassMat);
  frontGlass.position.set(0, 2.35, 6.46);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.16), yellowMat);
  backWall.position.set(0, 1.85, -6.45);

  const routeLed = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.36),
    new THREE.MeshBasicMaterial({
      map: createPlaqueTexture('METROPOLITANO · EXPRESO UNI', 'Est. Honorio Delgado ↔ Est. UNI', '#0f172a', '#facc15'),
    })
  );
  routeLed.position.set(0, 2.95, 6.55);

  // Wheels
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
  for (const wz of [-4.2, 4.2]) {
    for (const wx of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 12), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.45, wz);
      bus.add(wheel);
    }
  }

  // Interior passenger seats & yellow handrails
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.7 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.4 });
  for (let sz = -4.5; sz <= 3.5; sz += 1.6) {
    for (const sx of [-0.85, 0.85]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.5), seatMat);
      seat.position.set(sx, 0.9, sz);
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.1), seatMat);
      backrest.position.set(sx, 1.35, sz - 0.2);
      bus.add(seat, backrest);
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), poleMat);
    pole.position.set(sz % 3.2 === 0 ? -0.45 : 0.45, 1.85, sz);
    bus.add(pole);
  }

  bus.add(floor, roof, frontLower, frontGlass, backWall, routeLed);
  bus.position.set(BUS_LANE_X, 0, STATION_HONORIO_Z);
  scene.add(bus);

  let state = 'docked_honorio'; // 'docked_honorio' | 'riding_south' | 'docked_uni' | 'riding_north'
  let riding = false;
  let progress = 0;
  const RIDE_DURATION = 9.0;

  function isNearHonorioPlatform() {
    const pos = player.getBodyPosition ? player.getBodyPosition() : camera.position;
    return (
      pos.x >= -41.0 &&
      pos.x <= -34.5 &&
      pos.z >= -93.0 &&
      pos.z <= -71.0
    );
  }

  function isNearUniPlatform() {
    const pos = player.getBodyPosition ? player.getBodyPosition() : camera.position;
    return (
      pos.x >= -41.0 &&
      pos.x <= -34.5 &&
      pos.z >= -33.0 &&
      pos.z <= -11.0 &&
      pos.y < 3.5
    );
  }

  function canBoard() {
    if (riding) return false;
    if (state === 'docked_honorio' && isNearHonorioPlatform()) return true;
    if (state === 'docked_uni' && isNearUniPlatform()) return true;
    return false;
  }

  function board() {
    if (!canBoard()) return false;
    riding = true;
    progress = 0;
    player.setRiding(true);
    sfx.playClick();

    if (state === 'docked_honorio') {
      state = 'riding_south';
      bus.rotation.y = 0;
      camera.position.set(BUS_LANE_X + 0.35, 2.25, STATION_HONORIO_Z + 1.5);
      camera.lookAt(BUS_LANE_X + 2.0, 2.2, STATION_HONORIO_Z + 20);
    } else {
      state = 'riding_north';
      bus.rotation.y = Math.PI;
      camera.position.set(BUS_LANE_X - 0.35, 2.25, STATION_UNI_Z - 1.5);
      camera.lookAt(BUS_LANE_X + 2.0, 2.2, STATION_UNI_Z - 20);
    }
    if (onStatusChange) onStatusChange(getPromptText());
    return true;
  }

  function disembark() {
    riding = false;
    player.setRiding(false);
    sfx.playDiscover();
    if (state === 'riding_south') {
      state = 'docked_uni';
      bus.position.z = STATION_UNI_Z;
      bus.rotation.y = 0;
      player.teleportTo({
        position: [-37.6, 2.0, STATION_UNI_Z],
        lookAt: [-37.6, 2.4, -27.5],
      });
    } else {
      state = 'docked_honorio';
      bus.position.z = STATION_HONORIO_Z;
      bus.rotation.y = Math.PI;
      player.teleportTo({
        position: [-37.6, 2.0, STATION_HONORIO_Z],
        lookAt: [-26.0, 2.2, -78.5],
      });
    }
    if (onStatusChange) onStatusChange(getPromptText());
  }

  function getPromptText() {
    if (riding) {
      const dest = state === 'riding_south' ? 'Estación UNI (Puerta 4)' : 'Estación Honorio Delgado (Puerta 5)';
      return `🚌 Viajando en Metropolitano hacia ${dest}... [E] Bajar al llegar`;
    }
    if (state === 'docked_honorio' && isNearHonorioPlatform()) {
      return '🚌 [E] Subir al Metropolitano (Est. Honorio Delgado → Est. UNI / Puerta 4)';
    }
    if (state === 'docked_uni' && isNearUniPlatform()) {
      return '🚌 [E] Subir al Metropolitano (Est. UNI → Est. Honorio Delgado / Puerta 5)';
    }
    return '';
  }

  function update(delta) {
    if (!riding) return;
    progress = Math.min(1, progress + delta / RIDE_DURATION);
    // Smooth ease-in-out acceleration & braking
    const eased = progress < 0.5
      ? 2 * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 2) / 2;

    if (state === 'riding_south') {
      const z = THREE.MathUtils.lerp(STATION_HONORIO_Z, STATION_UNI_Z, eased);
      bus.position.z = z;
      camera.position.set(BUS_LANE_X + 0.35, 2.25, z + 1.5);
    } else if (state === 'riding_north') {
      const z = THREE.MathUtils.lerp(STATION_UNI_Z, STATION_HONORIO_Z, eased);
      bus.position.z = z;
      camera.position.set(BUS_LANE_X - 0.35, 2.25, z - 1.5);
    }

    if (progress >= 1) {
      disembark();
    }
  }

  return {
    board,
    disembark,
    canBoard,
    isRiding: () => riding,
    getPromptText,
    update,
  };
}
