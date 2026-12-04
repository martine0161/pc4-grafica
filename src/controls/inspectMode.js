import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createExhibitPreviewMesh } from '../exhibits/exhibitFactory.js';

/**
 * Isolated 360-degree OrbitControls 3D inspector rendered inside the Exhibit Modal.
 */
export function createInspectViewer(canvasEl) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 30);
  camera.position.set(0, 0.45, 3.6);

  const controls = new OrbitControls(camera, canvasEl);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 1.6;
  controls.maxDistance = 6.5;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.8;

  const ambient = new THREE.AmbientLight(0xffffff, 0.75);
  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
  keyLight.position.set(3, 4, 4);
  const rimLight = new THREE.DirectionalLight(0x88b4ff, 1.0);
  rimLight.position.set(-4, 2, -3);
  scene.add(ambient, keyLight, rimLight);

  let currentMesh = null;
  let active = false;
  let studioBright = true;

  function resize() {
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
  }

  function showExhibit(exhibit) {
    if (currentMesh) {
      scene.remove(currentMesh);
      currentMesh = null;
    }
    currentMesh = createExhibitPreviewMesh(exhibit);
    scene.add(currentMesh);

    camera.position.set(0, 0.35, exhibit.kind === 'painting' ? 3.4 : 3.2);
    controls.target.set(0, 0, 0);
    controls.update();
    active = true;
    requestAnimationFrame(resize);
  }

  function hide() {
    active = false;
  }

  function toggleAutoRotate() {
    controls.autoRotate = !controls.autoRotate;
    return controls.autoRotate;
  }

  function toggleStudioLight() {
    studioBright = !studioBright;
    keyLight.intensity = studioBright ? 2.2 : 0.7;
    rimLight.intensity = studioBright ? 1.0 : 2.2;
    return studioBright;
  }

  function update() {
    if (!active) return;
    controls.update();
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    if (active) resize();
  });

  return {
    showExhibit,
    hide,
    toggleAutoRotate,
    toggleStudioLight,
    update,
  };
}
