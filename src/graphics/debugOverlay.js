import * as THREE from 'three';
import { METRO_STATIONS, PEDESTRIAN_BRIDGE, getZoneAtPosition } from '../scene/campusBlueprint.js';
import { getGroundHeight } from '../controls/playerControls.js';

/**
 * Minecraft-style F3 / ?debug=1 spatial debug overlay:
 * visualizes Box2 colliders (red), elevated bridge/station zones (green),
 * and live player coordinates/elevation.
 */
export function createDebugOverlay(scene, colliders, camera) {
  const group = new THREE.Group();
  const initialOn = new URLSearchParams(window.location.search).get('debug') === '1';
  group.visible = initialOn;

  // Red collider wireframes
  for (const box of colliders) {
    const b3 = new THREE.Box3(
      new THREE.Vector3(box.min.x, 0.02, box.min.y),
      new THREE.Vector3(box.max.x, 2.4, box.max.y)
    );
    group.add(new THREE.Box3Helper(b3, 0xef4444));
  }

  // Green elevated platform/bridge zones
  const br = PEDESTRIAN_BRIDGE;
  group.add(
    new THREE.Box3Helper(
      new THREE.Box3(
        new THREE.Vector3(br.spanXMin, br.deckY, br.spanZMin),
        new THREE.Vector3(br.spanXMax, br.deckY + 0.3, br.spanZMax)
      ),
      0x22c55e
    )
  );
  for (const st of Object.values(METRO_STATIONS)) {
    group.add(
      new THREE.Box3Helper(
        new THREE.Box3(
          new THREE.Vector3(st.xMin, st.platformY, st.zMin),
          new THREE.Vector3(st.xMax, st.platformY + 0.25, st.zMax)
        ),
        0x38bdf8
      )
    );
  }

  scene.add(group);

  const badge = document.createElement('div');
  badge.id = 'debug-overlay-badge';
  badge.style.cssText =
    'position:fixed;top:64px;left:16px;background:rgba(15,23,42,0.88);color:#4ade80;' +
    'font:12px/1.4 monospace;padding:8px 12px;border-radius:8px;border:1px solid #22c55e;' +
    'z-index:30;pointer-events:none;display:' +
    (initialOn ? 'block' : 'none') +
    ';';
  document.body.appendChild(badge);

  let enabled = initialOn;

  function toggle() {
    enabled = !enabled;
    group.visible = enabled;
    badge.style.display = enabled ? 'block' : 'none';
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'F3') {
      e.preventDefault();
      toggle();
    }
  });

  function update(bodyPos = null) {
    if (!enabled) return;
    const pos = bodyPos || camera.position;
    const { x, y, z } = pos;
    const ground = getGroundHeight(x, z);
    const zone = getZoneAtPosition(x, z) || 'campus';
    badge.textContent = `DEBUG [F3] | X:${x.toFixed(1)} Y:${y.toFixed(2)} Z:${z.toFixed(1)} | Ground:${ground.toFixed(2)} | Zone:${zone}`;
  }

  return { toggle, update, isEnabled: () => enabled };
}
