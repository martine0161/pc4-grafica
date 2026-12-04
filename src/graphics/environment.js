import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

const TIME_PRESETS = {
  day: {
    label: 'Día',
    hdriPath: '/assets/hdri/polyhaven-kloofendal_43d_clear_puresky/kloofendal_43d_clear_puresky_1k.hdr',
    skyColor: 0x87b7e5,
    fogColor: 0xa9c8e6,
    sunColor: 0xfff5e0,
    sunIntensity: 2.2,
    sunPos: [18, 28, 22],
    hemiSky: 0xdceeff,
    hemiGround: 0x5c5346,
    hemiIntensity: 0.9,
    exposure: 1.0,
    envIntensity: 0.45,
    lampsOn: false,
    starsVisible: false,
  },
  sunset: {
    label: 'Atardecer',
    hdriPath: '/assets/hdri/polyhaven-belfast_sunset_puresky/belfast_sunset_puresky_1k.hdr',
    skyColor: 0xc96f4a,
    fogColor: 0x8c5442,
    sunColor: 0xff9a5c,
    sunIntensity: 1.7,
    sunPos: [-22, 10, 20],
    hemiSky: 0xffb88c,
    hemiGround: 0x3b2c2a,
    hemiIntensity: 0.7,
    exposure: 0.95,
    envIntensity: 0.4,
    lampsOn: true,
    starsVisible: false,
  },
  night: {
    label: 'Noche',
    hdriPath: '/assets/hdri/polyhaven-qwantani_moon_noon_puresky/qwantani_moon_noon_puresky_1k.hdr',
    skyColor: 0x0d1324,
    fogColor: 0x0e1424,
    sunColor: 0x7b96c4,
    sunIntensity: 0.55,
    sunPos: [-12, 24, -14],
    hemiSky: 0x2a3a5e,
    hemiGround: 0x161820,
    hemiIntensity: 0.45,
    exposure: 0.88,
    envIntensity: 0.25,
    lampsOn: true,
    starsVisible: true,
  },
};

function createStarfield() {
  const count = 600;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const phi = Math.acos(0.15 + ((i * 0.6180339) % 0.85));
    const r = 130;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 0.9,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.85,
    fog: false,
  });
  const stars = new THREE.Points(geo, mat);
  stars.visible = false;
  return stars;
}

/**
 * Controls Day / Sunset / Night lighting, starfield, and loads local CC0 HDRI maps
 * (from Poly Haven) for both PBR environment reflections and equirectangular sky background.
 */
export function createEnvironmentController(scene, renderer) {
  const sunLight = new THREE.DirectionalLight(0xfff5e0, 2.2);
  sunLight.position.set(18, 28, 22);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 70;
  sunLight.shadow.camera.left = -28;
  sunLight.shadow.camera.right = 28;
  sunLight.shadow.camera.top = 28;
  sunLight.shadow.camera.bottom = -28;
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight(0xdceeff, 0x5c5346, 0.9);
  scene.add(hemiLight);

  const starfield = createStarfield();
  scene.add(starfield);

  const rgbeLoader = new RGBELoader();
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const hdriCache = new Map();
  let nightLightCallbacks = [];
  let currentMode = 'day';

  function applyHdriTexture(entry, preset) {
    scene.environment = entry.envMap;
    scene.environmentIntensity = preset.envIntensity;
    scene.background = entry.bgMap;
    scene.backgroundBlurriness = 0.015;
  }

  function applyHdri(hdriPath, modeKey) {
    const preset = TIME_PRESETS[modeKey] || TIME_PRESETS.day;
    if (hdriCache.has(hdriPath)) {
      if (currentMode === modeKey) {
        applyHdriTexture(hdriCache.get(hdriPath), preset);
      }
      return;
    }

    rgbeLoader.load(
      hdriPath,
      (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        const envMap = pmremGenerator.fromEquirectangular(texture).texture;
        const entry = { bgMap: texture, envMap };
        hdriCache.set(hdriPath, entry);
        if (currentMode === modeKey) {
          applyHdriTexture(entry, preset);
        }
      },
      undefined,
      () => {
        // Fallback to solid skyColor already applied
      }
    );
  }

  function registerNightLights(callback) {
    nightLightCallbacks.push(callback);
  }

  function setTimeOfDay(modeKey) {
    const preset = TIME_PRESETS[modeKey] || TIME_PRESETS.day;
    currentMode = modeKey;

    scene.background = new THREE.Color(preset.skyColor);
    scene.fog = new THREE.Fog(preset.fogColor, 28, 88);
    starfield.visible = preset.starsVisible;

    sunLight.color.setHex(preset.sunColor);
    sunLight.intensity = preset.sunIntensity;
    sunLight.position.set(...preset.sunPos);

    hemiLight.color.setHex(preset.hemiSky);
    hemiLight.groundColor.setHex(preset.hemiGround);
    hemiLight.intensity = preset.hemiIntensity;

    renderer.toneMappingExposure = preset.exposure;

    for (const cb of nightLightCallbacks) {
      cb(preset.lampsOn);
    }

    applyHdri(preset.hdriPath, modeKey);
  }

  return {
    setTimeOfDay,
    registerNightLights,
    getMode: () => currentMode,
  };
}
