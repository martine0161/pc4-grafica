import * as THREE from 'three';

/**
 * Casts a ray from screen center to detect interactive museum exhibits within range.
 */
export function createExhibitRaycaster(camera, interactiveObjects, maxDistance = 6.5) {
  const raycaster = new THREE.Raycaster();
  raycaster.far = maxDistance;
  const center = new THREE.Vector2(0, 0);

  function getHoveredExhibit() {
    raycaster.setFromCamera(center, camera);
    const hits = raycaster.intersectObjects(interactiveObjects, true);
    for (const hit of hits) {
      if (hit.object.userData?.exhibit) {
        return hit.object.userData.exhibit;
      }
    }
    return null;
  }

  return { getHoveredExhibit };
}
