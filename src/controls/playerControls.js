import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { WORLD_BOUNDS } from '../scene/campusWorld.js';
import { FLOOR_Y } from '../scene/museumInterior.js';
import { getBlueprintGroundHeight } from '../scene/campusBlueprint.js';

export function getGroundHeight(x, z) {
  return getBlueprintGroundHeight(x, z, FLOOR_Y);
}

/**
 * First-person controls supporting BOTH PointerLock (mouse look) AND
 * fallback drag-to-look + WASD movement when PointerLock is unavailable/unlocked.
 */
export function createPlayerControls(camera, domElement, colliders) {
  const controls = new PointerLockControls(camera, domElement);
  const moveState = { forward: false, backward: false, left: false, right: false };
  const velocity = new THREE.Vector3();
  const direction = new THREE.Vector3();

  let exploring = false;
  let riding = false;
  let dragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  const euler = new THREE.Euler(0, 0, 0, 'YXZ');

  const onKeyChange = (pressed) => (event) => {
    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp':
        moveState.forward = pressed;
        break;
      case 'KeyS':
      case 'ArrowDown':
        moveState.backward = pressed;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        moveState.left = pressed;
        break;
      case 'KeyD':
      case 'ArrowRight':
        moveState.right = pressed;
        break;
      default:
        break;
    }
  };

  window.addEventListener('keydown', onKeyChange(true));
  window.addEventListener('keyup', onKeyChange(false));

  // Fallback drag-to-look when PointerLock is not active
  domElement.addEventListener('mousedown', (e) => {
    if (!exploring || controls.isLocked) return;
    dragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  });

  window.addEventListener('mouseup', () => {
    dragging = false;
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging || controls.isLocked || !exploring) return;
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    euler.setFromQuaternion(camera.quaternion);
    euler.y -= dx * 0.003;
    euler.x = THREE.MathUtils.clamp(euler.x - dy * 0.003, -Math.PI / 2.2, Math.PI / 2.2);
    camera.quaternion.setFromEuler(euler);
  });

  function isBlocked(x, z) {
    if (
      x < WORLD_BOUNDS.minX ||
      x > WORLD_BOUNDS.maxX ||
      z < WORLD_BOUNDS.minZ ||
      z > WORLD_BOUNDS.maxZ
    ) {
      return true;
    }
    const point = new THREE.Vector2(x, z);
    return colliders.some((box) => box.containsPoint(point));
  }

  function setExploring(active) {
    exploring = active;
  }

  function setRiding(active) {
    riding = active;
  }

  function update(delta) {
    if (riding || (!controls.isLocked && !exploring)) return;

    const speed = 6.5;
    direction.z = Number(moveState.forward) - Number(moveState.backward);
    direction.x = Number(moveState.right) - Number(moveState.left);
    if (direction.lengthSq() > 0) direction.normalize();

    velocity.set(0, 0, 0);
    if (moveState.forward || moveState.backward) velocity.z = direction.z * speed * delta;
    if (moveState.left || moveState.right) velocity.x = direction.x * speed * delta;

    const prevX = camera.position.x;
    const prevZ = camera.position.z;

    controls.moveRight(velocity.x);
    if (isBlocked(camera.position.x, camera.position.z)) {
      camera.position.x = prevX;
      camera.position.z = prevZ;
    }

    const midX = camera.position.x;
    const midZ = camera.position.z;
    controls.moveForward(velocity.z);
    if (isBlocked(camera.position.x, camera.position.z)) {
      camera.position.x = midX;
      camera.position.z = midZ;
    }

    const targetY = getGroundHeight(camera.position.x, camera.position.z) + 1.65;
    camera.position.y += (targetY - camera.position.y) * Math.min(1, delta * 12);
  }

  function teleportTo(zone) {
    camera.position.set(...zone.position);
    camera.lookAt(...zone.lookAt);
  }

  return { controls, setExploring, setRiding, isExploring: () => exploring, update, teleportTo };
}
