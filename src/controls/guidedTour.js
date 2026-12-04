import * as THREE from 'three';
import { FLOOR_Y } from '../scene/museumInterior.js';

/**
 * Selects the most natural Spanish voice available in the browser
 * (preferring Google / Microsoft Online neural voices over robotic defaults).
 */
export function speakNaturalSpanish(text) {
  if (!('speechSynthesis' in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'es-PE';
  utterance.rate = 0.95;
  utterance.pitch = 1.01;

  const voices = window.speechSynthesis.getVoices();
  const preferred = [
    (v) => /google.*español/i.test(v.name),
    (v) => /natural|online/i.test(v.name) && /^es/i.test(v.lang),
    (v) => /camila|dalia|elena|paulina|sabina|helena|laura/i.test(v.name) && /^es/i.test(v.lang),
    (v) => /^es-PE/i.test(v.lang),
    (v) => /^es-419|^es-MX|^es-ES/i.test(v.lang),
    (v) => /^es/i.test(v.lang),
  ];
  for (const matcher of preferred) {
    const found = voices.find(matcher);
    if (found) {
      utterance.voice = found;
      break;
    }
  }
  window.speechSynthesis.speak(utterance);
}

const TOUR_STOPS = [
  {
    title: '1. Estación Honorio Delgado y Puerta 5',
    pos: new THREE.Vector3(-37.6, 2.5, -80.0),
    lookAt: new THREE.Vector3(-26.0, 2.8, -78.5),
    narration:
      'Bienvenido a la Universidad Nacional de Ingeniería. Comenzamos nuestro viaje en la Estación Honorio Delgado del Metropolitano, frente a la Puerta 5, puerta de entrada al sector deportivo y de admisión del campus.',
    dwell: 8.0,
  },
  {
    title: '2. Estadio UNI y Facultad FIGMM',
    pos: new THREE.Vector3(-4.0, 4.0, -76.0),
    lookAt: new THREE.Vector3(24.0, 3.0, -72.0),
    narration:
      'A pocos pasos de la Puerta 5 se extiende el Estadio UNI, con su cancha reglamentaria de césped, pista atlética, tribuna techada y torres de iluminación. Al fondo destaca la Facultad de Ingeniería Geológica, Minera y Metalúrgica.',
    dwell: 8.5,
  },
  {
    title: '3. Estación UNI, Puente Peatonal y Puerta 4',
    pos: new THREE.Vector3(-36.5, 5.4, -27.5),
    lookAt: new THREE.Vector3(-22.0, 3.2, -27.5),
    narration:
      'Al descender del Metropolitano en la Estación UNI, cruzamos el puente peatonal sobre la Avenida Túpac Amaru para bajar por la alameda e ingresar libremente por la Puerta 4 hacia el corazón cultural del campus.',
    dwell: 8.5,
  },
  {
    title: '4. CEPS-UNI y Gran Teatro UNI',
    pos: new THREE.Vector3(-21.0, 3.5, -31.0),
    lookAt: new THREE.Vector3(-15.5, 5.5, -44.0),
    narration:
      'Rodeando la plaza de ingreso de Puerta 4 se alzan el Centro de Extensión y Proyección Social CEPS-UNI y el Gran Teatro UNI, escenarios de conciertos sinfónicos, conferencias y ceremonias institucionales.',
    dwell: 8.0,
  },
  {
    title: '5. Biblioteca Central UNI (BCUNI)',
    pos: new THREE.Vector3(6.5, 2.2, -39.0),
    lookAt: new THREE.Vector3(18.0, 2.0, -39.0),
    narration:
      'Continuamos por la alameda central hasta la Biblioteca Central de la UNI. Puedes ingresar caminando a sus salas de lectura, mesas de estudio y estanterías especializadas en ingeniería y ciencias.',
    dwell: 8.0,
  },
  {
    title: '6. Pabellón Central Art Déco (1945)',
    pos: new THREE.Vector3(-23.0, 3.2, 0.0),
    lookAt: new THREE.Vector3(-10.5, 4.4, 0.0),
    narration:
      'Frente a la Puerta 4A se impone el Pabellón Central Art Déco inaugurado en mil novecientos cuarenta y cinco, con sus banderas monumentales, escalinata curva y colores guinda y crema. Subamos al Museo Eduardo de Habich.',
    dwell: 8.5,
  },
  {
    title: '7. Pinacoteca UNI — Arte Peruano',
    pos: new THREE.Vector3(-4.2, FLOOR_Y + 1.85, 2.2),
    lookAt: new THREE.Vector3(-6.5, FLOOR_Y + 2.0, 10.5),
    narration:
      'La Pinacoteca reúne obras maestras de la pintura peruana del siglo veinte junto a esculturas y piezas de cerámica sobre muros blancos y piso de cemento pulido.',
    dwell: 8.0,
  },
  {
    title: '8. Sala de Arqueología Prehispánica',
    pos: new THREE.Vector3(3.2, FLOOR_Y + 1.85, -3.8),
    lookAt: new THREE.Vector3(3.2, FLOOR_Y + 1.5, -8.2),
    narration:
      'En la Sala de Arqueología se conservan vitrinas temáticas de Fertilidad, Flora y Fauna con cerámicas Chancay, Chimú y Moche declaradas Patrimonio Cultural de la Nación.',
    dwell: 8.0,
  },
  {
    title: '9. Sala Histórica Ing. Eduardo de Habich',
    pos: new THREE.Vector3(5.2, FLOOR_Y + 1.85, 5.5),
    lookAt: new THREE.Vector3(11.5, FLOOR_Y + 1.4, 5.5),
    narration:
      'La Sala Histórica preserva la mesa de sesiones fundacional, instrumentos científicos de latón del siglo diecinueve y la colección mineralógica dedicada a Eduardo de Habich.',
    dwell: 8.5,
  },
  {
    title: '10. Parque Petróleo, Facultades y Cerro UNI',
    pos: new THREE.Vector3(26.0, 4.5, -8.0),
    lookAt: new THREE.Vector3(62.0, 8.0, 2.0),
    narration:
      'Cerramos nuestro recorrido en el Parque Petróleo, rodeado por FIQT, FIM, el Comedor Universitario, Arquitectura FAUA y el imponente Cerro de la UNI. ¡Gracias por visitar el campus virtual!',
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
    if (muted) return;
    speakNaturalSpanish(text);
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
