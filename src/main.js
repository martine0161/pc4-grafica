import * as THREE from 'three';
import { createEnvironmentController } from './graphics/environment.js';
import { createDebugOverlay } from './graphics/debugOverlay.js';
import { buildCampusWorld } from './scene/campusWorld.js';
import { buildMuseumInterior } from './scene/museumInterior.js';
import { MUSEUM_ZONES } from './scene/zones.js';
import { getZoneAtPosition } from './scene/campusBlueprint.js';
import { EXHIBITS } from './exhibits/exhibitData.js';
import { buildExhibits } from './exhibits/exhibitFactory.js';
import { createPlayerControls } from './controls/playerControls.js';
import { createMetropolitanoRide } from './controls/metropolitanoRide.js';
import { createExhibitRaycaster } from './controls/raycaster.js';
import { createGuidedTour } from './controls/guidedTour.js';
import { createInspectViewer } from './controls/inspectMode.js';
import { createSoundEffects } from './audio/soundEffects.js';
import { createMinimap } from './ui/minimap.js';
import { createTriviaController } from './ui/trivia.js';
import { createHud } from './ui/hud.js';

const canvas = document.getElementById('museum-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 240);

const envController = createEnvironmentController(scene, renderer);
const colliders = [];

const campus = buildCampusWorld(scene, colliders, envController);
const museum = buildMuseumInterior(scene, colliders);
const { interactiveObjects, animatedMeshes } = buildExhibits(scene, colliders);
const debugOverlay = createDebugOverlay(scene, colliders, camera);

envController.setTimeOfDay('day');

const player = createPlayerControls(camera, document.body, colliders);
player.teleportTo(MUSEUM_ZONES.honorio);

const raycaster = createExhibitRaycaster(camera, interactiveObjects, 8.5);
const sfx = createSoundEffects();
const metroPromptEl = document.getElementById('metro-prompt');
const metroRide = createMetropolitanoRide(scene, camera, player, sfx, (text) => {
  if (!metroPromptEl) return;
  if (text) {
    metroPromptEl.textContent = text;
    metroPromptEl.classList.remove('hidden');
  } else {
    metroPromptEl.classList.add('hidden');
  }
});
if (metroPromptEl) {
  metroPromptEl.addEventListener('click', () => {
    if (metroRide.isRiding()) metroRide.disembark();
    else metroRide.board();
  });
}
const inspectViewer = createInspectViewer(document.getElementById('inspect-canvas'));
const minimap = createMinimap(document.getElementById('minimap-canvas'));

const discoveredIds = new Set();

const trivia = createTriviaController(sfx, () => {
  hud.setLocked(player.isExploring() || player.controls.isLocked, tour.isActive(), false);
});

const tour = createGuidedTour(camera, (state) => {
  hud.updateTourState(state);
  if (!state.active) {
    hud.setLocked(player.isExploring() || player.controls.isLocked, false, trivia.isOpen());
  }
});

const hud = createHud({
  totalExhibits: EXHIBITS.length,
  onStart: () => {
    tour.stop();
    player.setExploring(true);
    hud.setLocked(true, false, false);
    try {
      player.controls.lock();
    } catch {
      // Fallback drag-to-look + WASD remains active
    }
  },
  onStartTour: () => {
    if (player.controls.isLocked) player.controls.unlock();
    sfx.playClick();
    tour.start();
  },
  onSelectZone: (zoneId) => {
    const zone = MUSEUM_ZONES[zoneId];
    if (!zone) return;
    if (metroRide.isRiding()) metroRide.disembark();
    tour.stop();
    sfx.playClick();
    player.setExploring(true);
    player.teleportTo(zone);
  },
  onSelectTime: (mode) => {
    sfx.playClick();
    envController.setTimeOfDay(mode);
  },
  onOpenTrivia: () => {
    tour.stop();
    if (player.controls.isLocked) player.controls.unlock();
    sfx.playClick();
    trivia.open();
  },
  onModalClose: () => {
    inspectViewer.hide();
    player.controls.lock();
  },
  onToggleInspectRotate: () => inspectViewer.toggleAutoRotate(),
  onToggleInspectLight: () => inspectViewer.toggleStudioLight(),
  tourCallbacks: {
    onPause: () => tour.togglePause(),
    onMute: () => tour.toggleMute(),
    onNext: () => tour.nextStop(),
    onExit: () => {
      tour.stop();
    },
  },
});

hud.setActiveZone('honorio');
hud.updatePassport(0);

player.controls.addEventListener('lock', () => {
  player.setExploring(true);
  hud.setLocked(true, tour.isActive(), trivia.isOpen());
});
player.controls.addEventListener('unlock', () => {
  // Keep WASD/drag-look active unless user presses ESC explicitly while not inspecting/trivia
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && !hud.isModalOpen() && !trivia.isOpen() && !tour.isActive()) {
    player.setExploring(false);
    hud.setLocked(false, false, false);
  }
});

let currentHovered = null;

window.addEventListener('click', () => {
  if (!player.controls.isLocked || hud.isModalOpen() || tour.isActive() || trivia.isOpen()) return;
  if (currentHovered) {
    player.controls.unlock();
    if (!discoveredIds.has(currentHovered.id)) {
      discoveredIds.add(currentHovered.id);
      hud.updatePassport(discoveredIds.size);
      sfx.playDiscover();
    } else {
      sfx.playClick();
    }
    hud.showExhibit(currentHovered);
    inspectViewer.showExhibit(currentHovered);
  }
});

// Keyboard shortcuts 1-8 for quick campus & gallery teleportation + [E] Metropolitano boarding
const zoneKeys = {
  Digit1: 'metropolitano',
  Digit2: 'puerta4',
  Digit3: 'pabellon',
  Digit4: 'pinacoteca',
  Digit5: 'arqueologia',
  Digit6: 'habich',
  Digit7: 'petroleo',
  Digit8: 'estadio',
};

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyE' && !hud.isModalOpen() && !trivia.isOpen() && !tour.isActive()) {
    if (metroRide.isRiding()) {
      metroRide.disembark();
    } else if (metroRide.canBoard()) {
      metroRide.board();
    }
    return;
  }
  const zoneId = zoneKeys[event.code];
  if (zoneId && !hud.isModalOpen() && !trivia.isOpen()) {
    if (metroRide.isRiding()) metroRide.disembark();
    tour.stop();
    player.teleportTo(MUSEUM_ZONES[zoneId]);
    hud.setActiveZone(zoneId);
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let lastActiveZone = 'honorio';

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.1);

  if (tour.isActive()) {
    tour.update(delta);
  } else {
    player.update(delta);
    metroRide.update(delta);
    const detectedZone = getZoneAtPosition(camera.position.x, camera.position.z);
    if (detectedZone && detectedZone !== lastActiveZone) {
      lastActiveZone = detectedZone;
      hud.setActiveZone(detectedZone);
    }
  }

  if (metroPromptEl) {
    const prompt = !tour.isActive() && !hud.isModalOpen() && !trivia.isOpen() ? metroRide.getPromptText() : '';
    if (prompt) {
      metroPromptEl.textContent = prompt;
      metroPromptEl.classList.remove('hidden');
    } else {
      metroPromptEl.classList.add('hidden');
    }
  }

  campus.update(delta);
  museum.update(delta, camera.position);

  for (const mesh of animatedMeshes) {
    mesh.rotation.y += delta * 0.28;
  }

  if (player.controls.isLocked && !hud.isModalOpen() && !tour.isActive() && !trivia.isOpen()) {
    currentHovered = raycaster.getHoveredExhibit();
    hud.setHoveredExhibit(currentHovered);
  } else {
    currentHovered = null;
    hud.setHoveredExhibit(null);
  }

  renderer.render(scene, camera);
  debugOverlay.update();
  inspectViewer.update();
  minimap.render(camera, discoveredIds);
}

animate();
