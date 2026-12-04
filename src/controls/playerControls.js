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
export function createPlayerControls(camera, domElement, colliders, avatar = null, fpHands = null) {
  const controls = new PointerLockControls(camera, domElement);
  const moveState = { forward: false, backward: false, left: false, right: false, sprint: false };
  const direction = new THREE.Vector3();
  const bodyPos = new THREE.Vector3(-37.6, 0.35, -82.0);
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  let exploring = false;
  let riding = false;
  let dragging = false;
  let thirdPerson = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let verticalVel = 0;
  let jumpOffset = 0;
  let bobPhase = 0;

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
      case 'ShiftLeft':
      case 'ShiftRight':
        moveState.sprint = pressed;
        break;
      case 'Space':
        if (pressed && jumpOffset <= 0.01 && !riding && (exploring || controls.isLocked)) {
          verticalVel = 4.6;
        }
        break;
      case 'KeyV':
        if (pressed && !riding) {
          thirdPerson = !thirdPerson;
        }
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
    if (avatar && active) avatar.root.visible = false;
    if (fpHands && active) fpHands.rig.visible = false;
  }

  function toggleCameraView() {
    thirdPerson = !thirdPerson;
    return thirdPerson;
  }

  function syncCameraToBody(delta, isMoving) {
    euler.setFromQuaternion(camera.quaternion);
    const yaw = euler.y;
    const groundY = getGroundHeight(bodyPos.x, bodyPos.z);
    bodyPos.y += (groundY - bodyPos.y) * Math.min(1, delta * 14);

    if (jumpOffset > 0 || verticalVel !== 0) {
      jumpOffset += verticalVel * delta;
      verticalVel -= 13.5 * delta;
      if (jumpOffset <= 0) {
        jumpOffset = 0;
        verticalVel = 0;
      }
    }

    if (isMoving) {
      bobPhase += delta * (moveState.sprint ? 12.0 : 8.0);
    }
    const bobY = isMoving ? Math.sin(bobPhase) * 0.045 : 0;

    if (avatar) {
      avatar.update(
        { x: bodyPos.x, y: bodyPos.y + jumpOffset, z: bodyPos.z },
        yaw,
        isMoving,
        moveState.sprint,
        delta,
        thirdPerson && !riding
      );
    }
    if (fpHands) {
      fpHands.update(isMoving, moveState.sprint, delta, !thirdPerson && !riding);
    }

    if (thirdPerson) {
      // Over-the-shoulder follow camera (pulls closer if blocked by a wall)
      const camDist = 2.6;
      const backX = Math.sin(yaw) * camDist;
      const backZ = Math.cos(yaw) * camDist;
      const desiredX = bodyPos.x + backX;
      const desiredZ = bodyPos.z + backZ;
      const useClose = isBlocked(desiredX, desiredZ);
      const dist = useClose ? 0.85 : camDist;
      camera.position.set(
        bodyPos.x + Math.sin(yaw) * dist,
        bodyPos.y + jumpOffset + 2.25 + bobY * 0.4,
        bodyPos.z + Math.cos(yaw) * dist
      );
    } else {
      camera.position.set(bodyPos.x, bodyPos.y + jumpOffset + 1.65 + bobY, bodyPos.z);
    }
  }

  function update(delta) {
    if (riding || (!controls.isLocked && !exploring)) return;

    const speed = moveState.sprint ? 11.5 : 6.8;
    direction.z = Number(moveState.forward) - Number(moveState.backward);
    direction.x = Number(moveState.right) - Number(moveState.left);
    const isMoving = direction.lengthSq() > 0;
    if (isMoving) direction.normalize();

    if (isMoving) {
      camera.getWorldDirection(forwardVec);
      forwardVec.y = 0;
      if (forwardVec.lengthSq() > 0.0001) forwardVec.normalize();
      rightVec.crossVectors(forwardVec, upVec).normalize();

      const stepX = (forwardVec.x * direction.z + rightVec.x * direction.x) * speed * delta;
      const stepZ = (forwardVec.z * direction.z + rightVec.z * direction.x) * speed * delta;

      if (!isBlocked(bodyPos.x + stepX, bodyPos.z)) {
        bodyPos.x += stepX;
      }
      if (!isBlocked(bodyPos.x, bodyPos.z + stepZ)) {
        bodyPos.z += stepZ;
      }
    }

    syncCameraToBody(delta, isMoving);
  }

  function teleportTo(zone) {
    const groundY = getGroundHeight(zone.position[0], zone.position[2]);
    bodyPos.set(zone.position[0], groundY, zone.position[2]);
    jumpOffset = 0;
    verticalVel = 0;
    camera.position.set(...zone.position);
    camera.lookAt(...zone.lookAt);
    syncCameraToBody(0.016, false);
  }

  return {
    controls,
    setExploring,
    setRiding,
    toggleCameraView,
    isThirdPerson: () => thirdPerson,
    getBodyPosition: () => bodyPos,
    isExploring: () => exploring,
    update,
    teleportTo,
  };
}
