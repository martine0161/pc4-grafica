import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
const modelCache = new Map();

/**
 * Loads and caches a GLTF/GLB scene so multiple instances share the initial fetch.
 * @param {string} url
 * @returns {Promise<THREE.Group>}
 */
export function loadCachedGltf(url) {
  if (!modelCache.has(url)) {
    const promise = new Promise((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => reject(err)
      );
    });
    modelCache.set(url, promise);
  }
  return modelCache.get(url).then((scene) => scene.clone(true));
}

/**
 * Loads a GLTF model asynchronously, normalizes its scale to fit targetHeight
 * (or targetLength), centers X/Z, rests its base at y = 0, and swaps out an
 * optional fallbackGroup once ready.
 */
export function placeNormalizedGltf(
  parent,
  url,
  {
    targetHeight = null,
    targetLength = null,
    position = [0, 0, 0],
    rotationY = 0,
    castShadow = false,
    receiveShadow = true,
    fallbackGroup = null,
    onLoaded = null,
  } = {}
) {
  const anchor = new THREE.Group();
  anchor.position.set(...position);
  anchor.rotation.y = rotationY;
  if (fallbackGroup) {
    anchor.add(fallbackGroup);
  }
  parent.add(anchor);

  loadCachedGltf(url)
    .then((model) => {
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);

      let scale = 1;
      if (targetHeight && size.y > 0.0001) {
        scale = targetHeight / size.y;
      } else if (targetLength) {
        const maxHoriz = Math.max(size.x, size.z);
        if (maxHoriz > 0.0001) {
          scale = targetLength / maxHoriz;
        }
      }
      model.scale.setScalar(scale);

      const scaledBox = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);

      model.position.x -= center.x;
      model.position.z -= center.z;
      model.position.y -= scaledBox.min.y;

      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = castShadow;
          child.receiveShadow = receiveShadow;
        }
      });

      if (fallbackGroup) {
        anchor.remove(fallbackGroup);
      }
      anchor.add(model);
      if (onLoaded) onLoaded(model, anchor);
    })
    .catch(() => {
      // Keep fallbackGroup visible if model fails to load
    });

  return anchor;
}
