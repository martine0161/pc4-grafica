import * as THREE from 'three';
import { FLOOR_Y } from '../scene/museumInterior.js';

const TOUR_STOPS = [
  {
    title: '1. Estación UNI Metropolitano y Puerta 4',
    pos: new THREE.Vector3(-38.0, 2.3, -15.5),
    lookAt: new THREE.Vector3(-32.0, 3.8, -27.5),
    narration:
      'Bienvenido al campus virtual de la Universidad Nacional de Ingeniería. Llegamos en el Metropolitano hasta la Estación UNI, cruzamos el puente peatonal sobre la Avenida Túpac Amaru e ingresamos por la Puerta 4.',
    dwell: 8.0,
  },
  {
    title: '2. Mural de Ernest Malinowski',
    pos: new THREE.Vector3(-18.5, 2.3, 29.0),
    lookAt: new THREE.Vector3(-11.5, 2.2, 29.0),
    narration:
      'En la explanada sur encontramos el mural en honor a Ernest Malinowski, ingeniero del Ferrocarril Central del Perú y estrecho colaborador de Eduardo de Habich.',
    dwell: 7.0,
  },
  {
    title: '3. CEPS-UNI, Gran Teatro y Puerta 4',
    pos: new THREE.Vector3(-33.0, 4.5, -28.0),
    lookAt: new THREE.Vector3(-18.0, 6.0, -32.0),
    narration:
      'Hacia el norte se ubican el Gran Teatro UNI y el edificio ocre del Centro de Extensión y Proyección Social, CEPS-UNI, junto a la Puerta 4.',
    dwell: 7.5,
  },
  {
    title: '4. Pabellón Central Art Déco (1945)',
    pos: new THREE.Vector3(-23.5, 3.0, 0.0),
    lookAt: new THREE.Vector3(-10.5, 4.4, 0.0),
    narration:
      'Frente a la Puerta 4A se alza el Pabellón Central guinda y crema inaugurado en mil novecientos cuarenta y cinco. Subamos su escalinata curva para ingresar al Museo Eduardo de Habich.',
    dwell: 8.0,
  },
  {
    title: '5. Pinacoteca UNI — Arte Peruano',
    pos: new THREE.Vector3(-4.2, FLOOR_Y + 1.85, 2.2),
    lookAt: new THREE.Vector3(-6.5, FLOOR_Y + 2.0, 10.5),
    narration:
      'La Pinacoteca exhibe obras de pintura peruana del siglo veinte sobre muros blancos y piso de cemento pulido, dialogando con vitrinas de cerámica escultórica.',
    dwell: 8.5,
  },
  {
    title: '6. Sala de Arqueología Prehispánica',
    pos: new THREE.Vector3(3.2, FLOOR_Y + 1.85, -3.8),
    lookAt: new THREE.Vector3(3.2, FLOOR_Y + 1.5, -8.2),
    narration:
      'La Sala de Arqueología reúne vitrinas temáticas de Fertilidad, Flora y Fauna con piezas Chancay, Chimú y Moche declaradas Patrimonio Cultural de la Nación.',
    dwell: 8.5,
  },
  {
    title: '7. Sala Histórica Ing. Eduardo de Habich',
    pos: new THREE.Vector3(5.2, FLOOR_Y + 1.85, 5.5),
    lookAt: new THREE.Vector3(11.5, FLOOR_Y + 1.4, 5.5),
    narration:
      'En esta sala de alfombra azul marino se conserva la gran mesa histórica de sesiones, instrumentos científicos de latón del siglo diecinueve y el estante giratorio con libros antiguos.',
    dwell: 9.0,
  },
  {
    title: '8. Parque Petróleo, FIQT y Cerro de la UNI',
    pos: new THREE.Vector3(24.0, 4.5, -10.0),
    lookAt: new THREE.Vector3(65.0, 9.0, -5.0),
    narration:
      'Finalmente, detrás del Pabellón Central se extiende el Parque Petróleo, rodeado por las facultades de Química y Textil, Mecánica y el imponente Cerro de la UNI.',
    dwell: 8.5,
  },
];

export function createGuidedTour(camera, onStateChange) {
  let active = false;
  let paused = false;
  let muted = false;
  let stopIndex = 0;
  let phase = 'travel';
  let elapsed = 0;
  let travelCurve = null;
  let startLookAt = new THREE.Vector3();
  let currentLookAt = new THREE.Vector3();
  let segmentStartMs = 0;

  const TRAVEL_DURATION = 1.6;

  function speak(text) {
    if (muted || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-PE';
    utterance.rate = 1.04;
    window.speechSynthesis.speak(utterance);
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function beginSegment(targetIdx) {
    stopIndex = targetIdx;
    const stop = TOUR_STOPS[stopIndex];

    const fromPos = camera.position.clone();
    let midPos = fromPos.clone().lerp(stop.pos, 0.5);
    if (stopIndex === 2) {
      // Travel along Av. Túpac Amaru outside the perimeter so we never clip Gran Teatro
      midPos = new THREE.Vector3(-33.5, 4.2, 0);
    } else if (stopIndex === 4) {
      // Glide cleanly up Pabellón Central stairs and through the entrance doors
      midPos = new THREE.Vector3(-12.5, 2.5, 0);
    } else if (stopIndex === 7) {
      // Arc over the museum roof into Parque Petróleo
      midPos = new THREE.Vector3(18.0, 7.5, -4.0);
    } else {
      midPos.y = Math.max(midPos.y, 3.0);
    }

    travelCurve = new THREE.CatmullRomCurve3([fromPos, midPos, stop.pos.clone()]);

    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    startLookAt = camera.position.clone().add(dir.multiplyScalar(5));

    phase = 'travel';
    elapsed = 0;
    segmentStartMs = performance.now();
    notify();
  }

  function notify() {
    const stop = TOUR_STOPS[stopIndex];
    onStateChange({
      active,
      paused,
      muted,
      stepIndex: stopIndex,
      totalSteps: TOUR_STOPS.length,
      title: stop?.title || '',
      narration: stop?.narration || '',
    });
  }

  function start() {
    active = true;
    paused = false;
    beginSegment(0);
  }

  function stop() {
    active = false;
    paused = false;
    stopSpeech();
    notify();
  }

  function togglePause() {
    if (!active) return;
    paused = !paused;
    if (paused) stopSpeech();
    notify();
  }

  function toggleMute() {
    muted = !muted;
    if (muted) stopSpeech();
    notify();
  }

  function nextStop() {
    if (!active) return;
    stopSpeech();
    if (stopIndex + 1 < TOUR_STOPS.length) {
      beginSegment(stopIndex + 1);
    } else {
      stop();
    }
  }

  function update() {
    if (!active || paused) return;

    const stop = TOUR_STOPS[stopIndex];
    elapsed = (performance.now() - segmentStartMs) / 1000;

    if (phase === 'travel') {
      const t = Math.min(elapsed / TRAVEL_DURATION, 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      camera.position.copy(travelCurve.getPoint(eased));
      currentLookAt.copy(startLookAt).lerp(stop.lookAt, eased);
      camera.lookAt(currentLookAt);

      if (t >= 1) {
        phase = 'dwell';
        segmentStartMs = performance.now();
        speak(stop.narration);
      }
    } else {
      camera.lookAt(stop.lookAt);
      if (elapsed >= stop.dwell) {
        if (stopIndex + 1 < TOUR_STOPS.length) {
          beginSegment(stopIndex + 1);
        } else {
          stop();
        }
      }
    }
  }

  return {
    start,
    stop,
    togglePause,
    toggleMute,
    nextStop,
    update,
    isActive: () => active,
  };
}
